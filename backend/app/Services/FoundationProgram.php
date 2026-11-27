<?php

namespace App\Services;

use App\Http\Controllers\StudyPlanController;
use App\Models\FoundationDay;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;

/**
 * The 30-day English Foundations programme: one short session a day, made of a few steps.
 * The next day opens on the learner's next calendar day, so the programme is spread out
 * the way spaced practice works best. Missing a day pauses the programme; it never resets.
 */
class FoundationProgram
{
    public const DAYS = 30;
    public const STEPS = ['words', 'listen', 'speak', 'grammar'];
    /** Each 20-word pack is studied for five days, four new words a day: 120 words in 30 days. */
    public const DAYS_PER_PACK = 5;
    public const NEW_PER_DAY = 4;

    public function __construct(private FoundationVocabulary $vocabulary) {}

    private function zone(User $user): string
    {
        return $user->timezone && in_array($user->timezone, timezone_identifiers_list(\DateTimeZone::ALL_WITH_BC), true)
            ? $user->timezone
            : StudyPlanController::DEFAULT_TIMEZONE;
    }

    /** The word pack studied on a programme day. */
    public function packFor(int $day): array
    {
        $packs = $this->vocabulary->packs()->values();
        $pack = $packs[min(intdiv($day - 1, self::DAYS_PER_PACK), $packs->count() - 1)];

        return ['slug' => $pack['slug'], 'title' => $pack['title']];
    }

    /**
     * Where the learner is: the day to do now ("active"), today's finished day ("done_today"),
     * or the whole programme finished ("finished").
     */
    public function state(User $user): array
    {
        $rows = FoundationDay::where('user_id', $user->id)->orderBy('day')->get()->keyBy('day');
        $completed = $rows->filter(fn ($row) => $row->completed_at !== null);
        $lastDone = (int) ($completed->keys()->max() ?? 0);
        $zone = $this->zone($user);
        $today = now($zone)->toDateString();
        $doneToday = $completed->contains(fn ($row) => $row->completed_at->copy()->setTimezone($zone)->toDateString() === $today);

        if ($lastDone >= self::DAYS) {
            $status = 'finished';
            $day = self::DAYS;
        } elseif ($doneToday) {
            $status = 'done_today';
            $day = $lastDone;
        } else {
            $status = 'active';
            $day = $lastDone + 1;
        }

        $steps = $rows[$day]->steps ?? [];

        return [
            'status'        => $status,
            'day'           => $day,
            'totalDays'     => self::DAYS,
            'completedDays' => $completed->count(),
            'pack'          => $this->packFor($day),
            'steps'         => collect(self::STEPS)->map(fn ($id) => ['id' => $id, 'done' => in_array($id, $steps, true)])->all(),
            'days'          => collect(range(1, self::DAYS))->map(fn ($d) => [
                'day'  => $d,
                'done' => isset($completed[$d]),
            ])->all(),
            'started'       => $rows->isNotEmpty(),
        ];
    }

    /**
     * Marks one step of the current day as done, and the day itself once every step is done.
     * Returns null when there is no open day (already done today, or the programme is finished).
     */
    public function completeStep(User $user, string $step): ?array
    {
        $state = $this->state($user);
        if ($state['status'] !== 'active') return null;

        try {
            $row = FoundationDay::firstOrCreate(['user_id' => $user->id, 'day' => $state['day']], ['steps' => []]);
        } catch (UniqueConstraintViolationException) {
            // A second request created the row a moment ago; use that one.
            $row = FoundationDay::where('user_id', $user->id)->where('day', $state['day'])->firstOrFail();
        }

        $steps = array_values(array_unique([...($row->steps ?? []), $step]));
        $row->steps = $steps;
        if ($row->completed_at === null && !array_diff(self::STEPS, $steps)) {
            $row->completed_at = now();
        }
        $row->save();

        return $this->state($user);
    }

    /** Today's word practice: every review that is due, plus four new words from the day's pack. */
    public function wordSession(User $user): array
    {
        $state = $this->state($user);
        $review = $this->vocabulary->session($user)['review'];

        // Once today's words step is done, opening it again is review only, so the programme
        // keeps its pace of four new words a day.
        $wordsDone = collect($state['steps'])->firstWhere('id', 'words')['done'] ?? false;
        if ($state['status'] !== 'active' || $wordsDone) {
            return ['review' => $review, 'new' => []];
        }

        // Today's pack first; when its words were already learned, the next pack that still has new ones.
        $slugs = $this->vocabulary->packs()->pluck('slug');
        $start = $slugs->search($state['pack']['slug']);
        $new = [];
        foreach ([...$slugs->slice($start), ...$slugs->take($start)] as $slug) {
            $new = $this->vocabulary->session($user, $slug, self::NEW_PER_DAY)['new'];
            if ($new) break;
        }

        return ['review' => $review, 'new' => $new];
    }
}
