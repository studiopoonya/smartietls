<?php

namespace App\Services;

use App\Models\FoundationWord;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * English Foundations vocabulary: topic word packs with Leitner spaced repetition.
 * A correct answer moves a word up a box, so it comes back later; a wrong one sends it back to box 1.
 */
class FoundationVocabulary
{
    /** Days until the next review for each box. Box 0 means not learned yet. */
    public const INTERVALS = [0, 1, 3, 7, 14, 30];
    public const MASTERED_BOX = 4;
    public const NEW_PER_SESSION = 5;
    public const REVIEWS_PER_SESSION = 15;

    private ?Collection $packs = null;

    /** The word packs, each word with a stable key used to store progress. */
    public function packs(): Collection
    {
        return $this->packs ??= collect(require database_path('seeders/data/foundation_words.php'))
            ->map(fn ($pack) => [
                'slug'        => $pack[0],
                'title'       => $pack[1],
                'description' => $pack[2],
                'words'       => collect($pack[3])->map(fn ($w) => [
                    'key'     => Str::slug($w[0]),
                    'word'    => $w[0],
                    'pos'     => $w[1],
                    'meaning' => $w[2],
                    'example' => $w[3],
                    'pack'    => $pack[0],
                ])->all(),
            ]);
    }

    public function words(): Collection
    {
        return $this->packs()->flatMap(fn ($pack) => $pack['words'])->keyBy('key');
    }

    private function progress(User $user): Collection
    {
        return FoundationWord::where('user_id', $user->id)->get()->keyBy('word_key');
    }

    /** Each pack with how many of its words are learned and mastered, plus how many reviews are due today. */
    public function overview(User $user): array
    {
        $progress = $this->progress($user);

        $packs = $this->packs()->map(function ($pack) use ($progress) {
            $rows = collect($pack['words'])->map(fn ($w) => $progress[$w['key']] ?? null)->filter();
            return [
                'slug'        => $pack['slug'],
                'title'       => $pack['title'],
                'description' => $pack['description'],
                'total'       => count($pack['words']),
                'learned'     => $rows->where('box', '>=', 1)->count(),
                'mastered'    => $rows->where('box', '>=', self::MASTERED_BOX)->count(),
                'due'         => $rows->filter(fn ($r) => $this->isDue($r))->count(),
                // The words themselves, for shadowing practice and the word list.
                'words'       => collect($pack['words'])->map(fn ($w) => [
                    'key'     => $w['key'],
                    'word'    => $w['word'],
                    'pos'     => $w['pos'],
                    'meaning' => $w['meaning'],
                    'example' => $w['example'],
                    'box'     => $progress[$w['key']]->box ?? 0,
                ])->all(),
            ];
        })->values();

        return [
            'packs'    => $packs,
            'due'      => $packs->sum('due'),
            'learned'  => $packs->sum('learned'),
            'mastered' => $packs->sum('mastered'),
            'total'    => $packs->sum('total'),
        ];
    }

    private function isDue(FoundationWord $row): bool
    {
        return $row->box >= 1 && ($row->due_at === null || !$row->due_at->isFuture());
    }

    /**
     * A practice session: the reviews that are due (from one pack, or from all packs), and, for a
     * pack, the next words the learner has not met yet.
     */
    public function session(User $user, ?string $pack = null, int $newCount = self::NEW_PER_SESSION): array
    {
        $progress = $this->progress($user);
        $words = $this->words();

        $review = $progress->filter(fn ($row) => $this->isDue($row) && isset($words[$row->word_key]))
            ->filter(fn ($row) => $pack === null || $words[$row->word_key]['pack'] === $pack)
            ->sortBy('due_at')
            ->take(self::REVIEWS_PER_SESSION)
            ->map(fn ($row) => $words[$row->word_key] + ['box' => $row->box])
            ->values();

        $new = $pack === null ? collect() : collect($this->packs()->firstWhere('slug', $pack)['words'] ?? [])
            ->filter(fn ($w) => !isset($progress[$w['key']]) || $progress[$w['key']]->box === 0)
            ->take($newCount)
            ->map(fn ($w) => $w + ['box' => 0])
            ->values();

        return ['review' => $review->all(), 'new' => $new->all()];
    }

    /** Records one answer and schedules the next review. */
    public function answer(User $user, string $key, bool $correct): FoundationWord
    {
        $row = FoundationWord::firstOrNew(['user_id' => $user->id, 'word_key' => $key]);

        $box = $correct ? min(($row->box ?? 0) + 1, count(self::INTERVALS) - 1) : 1;
        $row->fill([
            'box'     => $box,
            'due_at'  => now()->addDays(self::INTERVALS[$box]),
            'correct' => ($row->correct ?? 0) + ($correct ? 1 : 0),
            'wrong'   => ($row->wrong ?? 0) + ($correct ? 0 : 1),
        ])->save();

        return $row;
    }
}
