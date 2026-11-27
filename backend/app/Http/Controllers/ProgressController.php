<?php

namespace App\Http\Controllers;

use App\Models\DrillAttempt;
use App\Services\CurriculumProgress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProgressController extends Controller
{
    public function __construct(private CurriculumProgress $progress) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $snapshots = $user->progressSnapshots()->latest()->limit(30)->get();
        $latest = $snapshots->first() ?? $this->progress->diagnosticSnapshot($user);

        // Work done in the curriculum counts too, not only free-practice sessions.
        $drillsBySkill = DrillAttempt::where('drill_attempts.user_id', $user->id)
            ->whereNotNull('submitted_at')
            ->join('curriculum_drills', 'curriculum_drills.id', '=', 'drill_attempts.drill_id')
            ->join('curriculum_lessons', 'curriculum_lessons.id', '=', 'curriculum_drills.lesson_id')
            ->join('curriculum_modules', 'curriculum_modules.id', '=', 'curriculum_lessons.module_id')
            ->selectRaw('curriculum_modules.skill as skill, count(*) as total')
            ->groupBy('curriculum_modules.skill')
            ->pluck('total', 'skill');

        $moduleStats = [];
        foreach (['writing', 'speaking', 'reading', 'listening'] as $module) {
            $sessions = $user->learningSessions()
                ->where('module', $module)
                ->whereNotNull('band_score')
                ->orderBy('created_at')
                ->get(['band_score', 'created_at']);

            $moduleStats[$module] = [
                'sessions'    => $sessions->count() + (int) ($drillsBySkill[$module] ?? 0),
                // Without free-practice scores, the latest band from the course (diagnostic, exam) is shown.
                'latest_band' => $sessions->last()?->band_score ?? $latest?->{$module . '_band'},
                'avg_band'    => $sessions->count() ? round($sessions->avg('band_score'), 1) : null,
                'history'     => $sessions->map(fn ($s) => [
                    'band' => $s->band_score,
                    'date' => $s->created_at->format('Y-m-d'),
                ]),
            ];
        }

        return response()->json([
            'latest_snapshot'   => $latest,
            'module_stats'      => $moduleStats,
            'total_sessions'    => $this->progress->practiceSessionCount($user),
            'streak_days'       => $user->streak_days,
            'lessons_completed' => $this->progress->completedLessons($user),
            'lessons_total'     => $this->progress->totalLessons(),
        ]);
    }

    public function chartData(Request $request): JsonResponse
    {
        $user = $request->user();
        $days = $request->integer('days', 30);

        $snapshots = $user->progressSnapshots()
            ->where('created_at', '>=', now()->subDays($days))
            ->orderBy('created_at')
            ->get();

        return response()->json($snapshots->map(fn($s) => [
            'date' => $s->created_at->format('M d'),
            'overall' => (float) $s->overall_band,
            'writing' => $s->writing_band ? (float) $s->writing_band : null,
            'speaking' => $s->speaking_band ? (float) $s->speaking_band : null,
            'reading' => $s->reading_band ? (float) $s->reading_band : null,
            'listening' => $s->listening_band ? (float) $s->listening_band : null,
        ]));
    }
}
