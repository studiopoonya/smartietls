<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\FoundationStories;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FoundationStoriesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(User::factory()->create(['anthropic_api_key' => 'test-key']));
    }

    private function fakeClaude(array $json): void
    {
        // Each call replaces the previous fake; stacked fakes would keep answering with the first one.
        Http::swap(new \Illuminate\Http\Client\Factory);
        Http::fake(['api.anthropic.com/*' => Http::response(['content' => [['type' => 'text', 'text' => json_encode($json)]]])]);
    }

    public function test_every_story_is_complete_and_every_glossary_word_is_in_its_story(): void
    {
        $stories = app(FoundationStories::class);
        $this->assertCount(9, $stories->all());

        foreach ($stories->all() as $story) {
            $this->assertContains($story['level'], FoundationStories::LEVELS);
            $this->assertNotEmpty($story['paragraphs']);
            $words = $stories->wordsIn($story);
            foreach ($story['glossary'] as $word => $entry) {
                $this->assertArrayHasKey(FoundationStories::normalize($word), $words, "\"{$word}\" is not in {$story['slug']}.");
                $this->assertCount(3, $entry);
            }
        }

        foreach (FoundationStories::LEVELS as $level) {
            $this->assertCount(3, $stories->all()->where('level', $level), "Three stories for {$level}.");
        }
    }

    public function test_the_list_and_a_story_can_be_read(): void
    {
        $list = $this->getJson('/api/foundation/stories')->assertOk()->json('stories');
        $this->assertCount(9, $list);
        $this->assertSame('lion-and-mouse', $list[0]['slug']);
        $this->assertFalse($list[0]['finished']);
        $this->assertGreaterThan(0, $list[0]['minutes']);

        $this->getJson('/api/foundation/stories/lion-and-mouse')->assertOk()
            ->assertJsonPath('title', 'The Lion and the Mouse')
            ->assertJsonPath('titleId', 'Singa dan Tikus')
            ->assertJsonCount(5, 'paragraphs')
            ->assertJsonFragment(['boldWords' => ['caught', 'paw', 'tiny', 'hunters', 'net', 'escape', 'roared', 'bite', 'ropes', 'free']]);

        $this->getJson('/api/foundation/stories/nope')->assertNotFound();
    }

    public function test_glossary_words_answer_without_claude(): void
    {
        Http::fake();

        $this->postJson('/api/foundation/stories/lion-and-mouse/lookup', ['word' => 'Roared,'])->assertOk()
            ->assertJson(['word' => 'roared', 'meaningId' => 'mengaum', 'partOfSpeech' => 'verb', 'source' => 'glossary']);

        Http::assertNothingSent();
    }

    public function test_other_words_are_asked_once_in_context_and_then_cached_for_everyone(): void
    {
        $this->fakeClaude(['word' => 'afternoon', 'partOfSpeech' => 'noun', 'meaningId' => 'sore hari', 'definition' => 'the time between midday and evening']);

        $this->postJson('/api/foundation/stories/lion-and-mouse/lookup', ['word' => 'afternoon,'])->assertOk()
            ->assertJson(['meaningId' => 'sore hari', 'source' => 'ai']);

        Http::assertSent(fn ($request) => str_contains($request->data()['messages'][0]['content'], 'Sentence: One hot afternoon, a big lion was sleeping under a tree.'));

        // Another learner gets the stored answer, with no new request.
        Sanctum::actingAs(User::factory()->create());
        Http::fake();
        $this->postJson('/api/foundation/stories/lion-and-mouse/lookup', ['word' => 'Afternoon'])->assertOk()
            ->assertJson(['meaningId' => 'sore hari', 'source' => 'cache']);
        Http::assertNothingSent();
    }

    public function test_possessives_and_hyphenated_words_can_be_looked_up(): void
    {
        $this->fakeClaude(['word' => 'lion', 'partOfSpeech' => 'noun', 'meaningId' => 'singa', 'definition' => 'a large wild cat']);
        $this->postJson('/api/foundation/stories/lion-and-mouse/lookup', ['word' => "lion\u{2019}s"])->assertOk()->assertJsonPath('meaningId', 'singa');

        $this->fakeClaude(['word' => 'twenty-two', 'partOfSpeech' => 'number', 'meaningId' => 'dua puluh dua', 'definition' => 'the number 22']);
        $this->postJson('/api/foundation/stories/rinas-first-day/lookup', ['word' => 'twenty-two'])->assertOk()->assertJsonPath('meaningId', 'dua puluh dua');
    }

    public function test_words_not_in_the_story_are_refused_and_failures_are_reported(): void
    {
        Http::fake();
        $this->postJson('/api/foundation/stories/lion-and-mouse/lookup', ['word' => 'spaceship'])->assertStatus(422);
        $this->postJson('/api/foundation/stories/lion-and-mouse/lookup', ['word' => '...'])->assertStatus(422);
        Http::assertNothingSent();

        Http::fake(['api.anthropic.com/*' => Http::response('overloaded', 529)]);
        $this->postJson('/api/foundation/stories/lion-and-mouse/lookup', ['word' => 'grass'])->assertStatus(503)->assertJsonStructure(['message']);
    }

    public function test_finishing_a_story_is_remembered_for_that_learner_only(): void
    {
        $this->postJson('/api/foundation/stories/tell-tale-heart/finish')->assertOk();
        $this->postJson('/api/foundation/stories/tell-tale-heart/finish')->assertOk();

        $finished = collect($this->getJson('/api/foundation/stories')->json('stories'))->where('finished', true)->pluck('slug')->all();
        $this->assertSame(['tell-tale-heart'], $finished);
        $this->getJson('/api/foundation/stories/tell-tale-heart')->assertJsonPath('finished', true);

        Sanctum::actingAs(User::factory()->create());
        $this->assertEmpty(collect($this->getJson('/api/foundation/stories')->json('stories'))->where('finished', true));
        $this->postJson('/api/foundation/stories/nope/finish')->assertNotFound();
    }
}
