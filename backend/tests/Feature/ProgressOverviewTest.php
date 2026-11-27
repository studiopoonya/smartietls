<?php

namespace Tests\Feature;

use App\Models\CurriculumDrill;
use App\Models\DiagnosticResult;
use App\Models\DrillAttempt;
use App\Models\LessonCompletion;
use App\Models\User;
use Database\Seeders\CurriculumSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProgressOverviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_progress_and_dashboard_count_course_work_and_the_placement_baseline(): void
    {
        $this->seed(CurriculumSeeder::class);
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        foreach (['writing' => 5.5, 'reading' => 6.5, 'listening' => 7, 'speaking' => 6] as $skill => $band) {
            DiagnosticResult::create(['user_id' => $user->id, 'skill' => $skill, 'band' => $band]);
        }
        LessonCompletion::create(['user_id' => $user->id, 'lesson_id' => 'reading_skimming', 'completed_at' => now()]);
        $readingDrill = CurriculumDrill::where('slug', 'reading_skimming_drill')->value('id');
        DrillAttempt::create(['user_id' => $user->id, 'drill_id' => $readingDrill, 'passed' => true, 'score' => 80, 'submitted_at' => now()]);
        DrillAttempt::create(['user_id' => $user->id, 'drill_id' => $readingDrill]); // still open, not counted

        $progress = $this->getJson('/api/progress')->assertOk();
        // Same rounding as a real snapshot: (5.5 + 6.5 + 7 + 6) / 4 = 6.25, rounded to one decimal.
        $progress->assertJsonPath('latest_snapshot.overall_band', 6.3)
            ->assertJsonPath('total_sessions', 1)
            ->assertJsonPath('module_stats.reading.sessions', 1)
            ->assertJsonPath('module_stats.writing.latest_band', 5.5)
            ->assertJsonPath('lessons_completed', 1);
        $this->assertGreaterThan(1, $progress->json('lessons_total'));

        // Dashboard and Progress count practice the same way.
        $this->getJson('/api/dashboard')->assertOk()
            ->assertJsonPath('stats.total_sessions', $progress->json('total_sessions'))
            ->assertJsonPath('stats.lessons_completed', 1);
    }

    public function test_a_learner_with_no_placement_still_gets_an_empty_overview(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/progress')->assertOk()->assertJsonPath('latest_snapshot', null)->assertJsonPath('total_sessions', 0);
        $this->getJson('/api/dashboard')->assertOk()->assertJsonPath('latest_bands', null)->assertJsonPath('stats.total_sessions', 0);
    }
}
