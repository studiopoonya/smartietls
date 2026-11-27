<?php

namespace App\Http\Controllers;

use App\Models\DrillAttempt;
use App\Models\FoundationDay;
use App\Models\GrammarCheck;
use App\Models\LearningSession;
use App\Models\LessonCompletion;
use App\Models\User;
use App\Services\CurriculumProgress;
use Illuminate\Support\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(private CurriculumProgress $progress) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $recentSessions = $user->learningSessions()
            ->latest()
            ->limit(5)
            ->get(['id', 'module', 'band_score', 'duration_seconds', 'created_at']);

        $latestSnapshot = $user->progressSnapshots()->latest()->first();

        $sessionCounts = $user->learningSessions()
            ->selectRaw('module, count(*) as count')
            ->groupBy('module')
            ->pluck('count', 'module');

        $avgBandByModule = $user->learningSessions()
            ->selectRaw('module, avg(band_score) as avg_band')
            ->whereNotNull('band_score')
            ->groupBy('module')
            ->pluck('avg_band', 'module')
            ->map(fn($v) => round($v, 1));

        $this->updateStreak($user);

        return response()->json([
            'user' => [
                'name' => $user->name,
                'target_band' => $user->target_band,
                'streak_days' => $user->streak_days,
                'exam_date' => $user->exam_date?->toDateString(),
                'is_admin' => $user->is_admin,
                'has_api_key' => $user->hasApiKey(),
                'ai_ready' => $user->aiReady(),
            ],
            'stats' => [
                'total_sessions' => $this->progress->practiceSessionCount($user),
                'lessons_completed' => $this->progress->completedLessons($user),
                'lessons_total' => $this->progress->totalLessons(),
                'vocab_saved' => $user->vocabularies()->count(),
                'session_counts' => $sessionCounts,
                'avg_bands' => $avgBandByModule,
            ],
            'latest_bands' => $latestSnapshot,
            'recent_sessions' => $recentSessions,
            'activity' => $this->activity($user),
        ]);
    }

    /**
     * How much the learner studied on each of the last 14 days, in their own timezone: practice
     * sessions, finished lessons, submitted drills, grammar checks and finished Foundations days.
     */
    private function activity(User $user, int $days = 14): array
    {
        $zone = $user->timezone && in_array($user->timezone, timezone_identifiers_list(\DateTimeZone::ALL_WITH_BC), true)
            ? $user->timezone
            : StudyPlanController::DEFAULT_TIMEZONE;
        $start = now($zone)->startOfDay()->subDays($days - 1);
        $since = $start->copy()->utc();

        $times = collect()
            ->merge(LearningSession::where('user_id', $user->id)->where('created_at', '>=', $since)->pluck('created_at'))
            ->merge(LessonCompletion::where('user_id', $user->id)->where('created_at', '>=', $since)->pluck('created_at'))
            ->merge(DrillAttempt::where('user_id', $user->id)->where('submitted_at', '>=', $since)->pluck('submitted_at'))
            ->merge(GrammarCheck::where('user_id', $user->id)->where('created_at', '>=', $since)->pluck('created_at'))
            ->merge(FoundationDay::where('user_id', $user->id)->where('completed_at', '>=', $since)->pluck('completed_at'));

        $counts = $times->filter()->countBy(fn ($time) => Carbon::parse($time)->setTimezone($zone)->toDateString());

        return collect(range(0, $days - 1))->map(function ($offset) use ($start, $counts) {
            $date = $start->copy()->addDays($offset)->toDateString();
            return ['date' => $date, 'count' => (int) ($counts[$date] ?? 0)];
        })->all();
    }

    private function updateStreak($user): void
    {
        $today = now()->toDateString();
        $lastActive = $user->last_active_date?->toDateString();

        if ($lastActive === $today) return;

        $yesterday = now()->subDay()->toDateString();
        $newStreak = ($lastActive === $yesterday) ? $user->streak_days + 1 : 1;

        $user->update(['streak_days' => $newStreak, 'last_active_date' => $today]);
    }
}
