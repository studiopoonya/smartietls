<?php

namespace Tests\Feature;

use App\Models\FoundationWord;
use App\Models\User;
use App\Services\FoundationVocabulary;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FoundationVocabularyTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        Sanctum::actingAs($this->user);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_every_word_can_be_blanked_out_of_its_example(): void
    {
        $vocabulary = app(FoundationVocabulary::class);
        $words = $vocabulary->packs()->flatMap(fn ($pack) => $pack['words']);

        $this->assertCount(6, $vocabulary->packs());
        $this->assertCount(120, $words);
        $this->assertSame($words->count(), $words->pluck('key')->unique()->count(), 'Word keys must be unique.');

        foreach ($words as $word) {
            $pattern = '/\b' . preg_quote($word['word'], '/') . '\b/i';
            $this->assertMatchesRegularExpression($pattern, $word['example'], "\"{$word['word']}\" must appear in its example.");
            $this->assertNotSame('', trim($word['meaning']));
        }
    }

    public function test_a_pack_session_offers_new_words_and_answers_move_through_the_boxes(): void
    {
        $session = $this->getJson('/api/foundation/session?pack=education')->assertOk();
        $session->assertJsonCount(5, 'new')->assertJsonCount(0, 'review');
        $first = $session->json('new.0');
        $this->assertSame('curriculum', $first['key']);
        $this->assertSame('kurikulum', $first['meaning']);

        // Correct: box 1, back tomorrow. Correct again: box 2, three days later.
        $this->postJson('/api/foundation/answer', ['key' => 'curriculum', 'correct' => true])->assertOk()->assertJsonPath('box', 1);
        $this->assertSame(1, (int) round(now()->diffInDays(FoundationWord::first()->due_at)));
        $this->postJson('/api/foundation/answer', ['key' => 'curriculum', 'correct' => true])->assertJsonPath('box', 2);

        // The learned word is no longer offered as new.
        $this->assertNotContains('curriculum', array_column($this->getJson('/api/foundation/session?pack=education')->json('new'), 'key'));

        // A wrong answer sends it back to box 1.
        $this->postJson('/api/foundation/answer', ['key' => 'curriculum', 'correct' => false])->assertJsonPath('box', 1);
        $this->assertSame(1, FoundationWord::first()->wrong);
    }

    public function test_due_reviews_appear_when_their_day_comes(): void
    {
        $this->postJson('/api/foundation/answer', ['key' => 'habit', 'correct' => true]);
        $this->postJson('/api/foundation/answer', ['key' => 'salary', 'correct' => true]);

        $this->getJson('/api/foundation/session')->assertJsonCount(0, 'review');
        $this->getJson('/api/foundation/packs')->assertJsonPath('due', 0)->assertJsonPath('learned', 2);

        Carbon::setTestNow(now()->addDay()->addMinute());
        $this->assertEqualsCanonicalizing(['habit', 'salary'], array_column($this->getJson('/api/foundation/session')->json('review'), 'key'));
        $this->assertSame(['habit'], array_column($this->getJson('/api/foundation/session?pack=everyday')->json('review'), 'key'));
        $this->getJson('/api/foundation/packs')->assertJsonPath('due', 2);
    }

    public function test_a_word_is_mastered_after_four_correct_reviews(): void
    {
        foreach (range(1, 4) as $i) {
            $last = $this->postJson('/api/foundation/answer', ['key' => 'pollution', 'correct' => true]);
        }
        $last->assertJsonPath('box', 4)->assertJsonPath('mastered', true);

        $environment = collect($this->getJson('/api/foundation/packs')->json('packs'))->firstWhere('slug', 'environment');
        $this->assertSame([20, 1, 1], [$environment['total'], $environment['learned'], $environment['mastered']]);
    }

    public function test_input_is_validated_and_progress_is_private(): void
    {
        $this->getJson('/api/foundation/session?pack=nope')->assertStatus(422);
        $this->postJson('/api/foundation/answer', ['key' => 'not-a-word', 'correct' => true])->assertStatus(422);
        $this->postJson('/api/foundation/answer', ['key' => 'habit'])->assertStatus(422);

        $this->postJson('/api/foundation/answer', ['key' => 'habit', 'correct' => true]);
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/foundation/packs')->assertJsonPath('learned', 0);
    }
}
