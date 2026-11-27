<?php

namespace Tests\Feature;

use App\Models\FoundationDay;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FoundationProgramTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create(['timezone' => 'Asia/Jakarta']);
        Sanctum::actingAs($this->user);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function finishDay(): void
    {
        foreach (['words', 'listen', 'speak', 'grammar'] as $step) {
            $this->postJson('/api/foundation/program/step', ['step' => $step])->assertOk();
        }
    }

    public function test_a_new_learner_starts_on_day_one_with_the_first_pack(): void
    {
        $this->getJson('/api/foundation/program')->assertOk()
            ->assertJsonPath('status', 'active')
            ->assertJsonPath('day', 1)
            ->assertJsonPath('totalDays', 30)
            ->assertJsonPath('pack.slug', 'everyday')
            ->assertJsonPath('started', false)
            ->assertJsonCount(4, 'steps')
            ->assertJsonCount(30, 'days');

        $session = $this->getJson('/api/foundation/program/session')->assertOk();
        $session->assertJsonCount(4, 'new')->assertJsonCount(0, 'review');
        $this->assertSame('everyday', $session->json('new.0.pack'));
    }

    public function test_steps_complete_the_day_and_the_next_day_opens_tomorrow(): void
    {
        Carbon::setTestNow('2026-11-27 09:00:00', 'Asia/Jakarta');

        $this->postJson('/api/foundation/program/step', ['step' => 'words'])->assertOk()
            ->assertJsonPath('status', 'active')
            ->assertJsonPath('steps.0.done', true)
            ->assertJsonPath('steps.1.done', false);
        // Repeating a step does not count twice.
        $this->postJson('/api/foundation/program/step', ['step' => 'words'])->assertOk();
        $this->assertSame(['words'], FoundationDay::first()->steps);

        foreach (['listen', 'speak', 'grammar'] as $step) {
            $last = $this->postJson('/api/foundation/program/step', ['step' => $step])->assertOk();
        }
        $last->assertJsonPath('status', 'done_today')->assertJsonPath('day', 1)->assertJsonPath('completedDays', 1)->assertJsonPath('days.0.done', true);

        // Nothing more to do today.
        $this->postJson('/api/foundation/program/step', ['step' => 'words'])->assertStatus(409);

        // Late the same evening in Jakarta it is still the same local day.
        Carbon::setTestNow(Carbon::parse('2026-11-27 23:30:00', 'Asia/Jakarta'));
        $this->getJson('/api/foundation/program')->assertJsonPath('status', 'done_today');

        // After local midnight, day 2 opens.
        Carbon::setTestNow(Carbon::parse('2026-11-28 00:10:00', 'Asia/Jakarta'));
        $this->getJson('/api/foundation/program')->assertJsonPath('status', 'active')->assertJsonPath('day', 2)->assertJsonPath('steps.0.done', false);
    }

    public function test_missing_days_pauses_instead_of_resetting(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-01 10:00:00', 'Asia/Jakarta'));
        $this->finishDay();

        Carbon::setTestNow(Carbon::parse('2026-11-20 10:00:00', 'Asia/Jakarta'));
        $this->getJson('/api/foundation/program')->assertJsonPath('day', 2)->assertJsonPath('completedDays', 1);
    }

    public function test_packs_change_every_five_days_and_the_programme_finishes(): void
    {
        $start = Carbon::parse('2026-10-01 10:00:00', 'Asia/Jakarta');
        for ($day = 1; $day <= 30; $day++) {
            Carbon::setTestNow($start->copy()->addDays($day - 1));
            $state = $this->getJson('/api/foundation/program')->assertJsonPath('day', $day);
            $expected = ['everyday', 'education', 'technology', 'environment', 'health', 'work'][intdiv($day - 1, 5)];
            $this->assertSame($expected, $state->json('pack.slug'), "Day {$day}");
            $this->finishDay();
        }

        Carbon::setTestNow($start->copy()->addDays(31));
        $this->getJson('/api/foundation/program')->assertJsonPath('status', 'finished')->assertJsonPath('completedDays', 30);
        $this->postJson('/api/foundation/program/step', ['step' => 'words'])->assertStatus(409);
    }

    public function test_daily_words_include_all_due_reviews_and_move_on_when_a_pack_is_known(): void
    {
        // Learn the whole first pack early, outside the programme.
        $words = $this->getJson('/api/foundation/packs')->json('packs.0.words');
        foreach ($words as $word) {
            $this->postJson('/api/foundation/answer', ['key' => $word['key'], 'correct' => true])->assertOk();
        }

        // Nothing new left in "everyday", so the new words come from the next pack.
        $session = $this->getJson('/api/foundation/program/session')->assertOk();
        $this->assertSame('education', $session->json('new.0.pack'));
        $this->assertCount(0, $session->json('review'));

        // A day later all twenty are due; the review list is capped.
        Carbon::setTestNow(now()->addDays(2));
        $this->assertCount(15, $this->getJson('/api/foundation/program/session')->json('review'));
    }

    public function test_reopening_a_finished_words_step_is_review_only(): void
    {
        foreach ($this->getJson('/api/foundation/program/session')->json('new') as $word) {
            $this->postJson('/api/foundation/answer', ['key' => $word['key'], 'correct' => false])->assertOk();
        }
        $this->postJson('/api/foundation/program/step', ['step' => 'words'])->assertOk();

        // Same day: nothing new is added, and the missed words are not due until tomorrow.
        $this->getJson('/api/foundation/program/session')->assertOk()->assertJsonCount(0, 'new')->assertJsonCount(0, 'review');

        // Next day, day 1 is still open (three steps left): still no extra new words, but the reviews are due.
        Carbon::setTestNow(now()->addDay());
        $again = $this->getJson('/api/foundation/program/session')->assertOk();
        $again->assertJsonCount(0, 'new');
        $this->assertCount(4, $again->json('review'));
    }

    public function test_validation_and_privacy(): void
    {
        $this->postJson('/api/foundation/program/step', ['step' => 'dance'])->assertStatus(422);
        $this->postJson('/api/foundation/program/step', ['step' => 'words'])->assertOk();

        $other = User::factory()->create();
        Sanctum::actingAs($other);
        $this->getJson('/api/foundation/program')->assertJsonPath('steps.0.done', false)->assertJsonPath('started', false);
    }

    public function test_the_dashboard_counts_study_activity_per_local_day(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-27 06:00:00', 'Asia/Jakarta'));
        $this->finishDay();

        $activity = $this->getJson('/api/dashboard')->assertOk()->json('activity');
        $this->assertCount(14, $activity);
        $this->assertSame(['date' => '2026-11-27', 'count' => 1], end($activity));
        $this->assertSame('2026-11-14', $activity[0]['date']);
    }
}
