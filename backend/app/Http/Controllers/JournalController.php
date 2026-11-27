<?php

namespace App\Http\Controllers;

use App\Models\JournalRead;
use App\Services\JournalLibrary;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class JournalController extends Controller
{
    public function __construct(private JournalLibrary $library) {}

    public function search(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q'      => 'required|string|min:2|max:120',
            'cursor' => 'nullable|string|max:200',
            'sort'   => 'nullable|in:' . implode(',', JournalLibrary::SORTS),
        ]);

        // The query goes into a Europe PMC search, so its field syntax is removed.
        $query = trim(preg_replace('/[^\p{L}\p{N}\s\'-]/u', ' ', $data['q']));
        if (mb_strlen($query) < 2) {
            return response()->json(['message' => 'Please type a topic to search for.'], 422);
        }

        // A slow Europe PMC plus a fallback match can pass PHP's default 30-second limit, which would end
        // in a fatal error the friendly 502 below cannot catch.
        set_time_limit(90);

        try {
            $result = $this->library->search($query, $data['cursor'] ?? '*', $data['sort'] ?? 'relevant');
        } catch (\Exception $e) {
            Log::warning('Journal search failed: ' . $e->getMessage());
            return response()->json(['message' => 'The journal library is not responding. Please try again in a moment.'], 502);
        }

        // Search results are cached for everyone, so this learner's stars and reads are added afterwards.
        $mine = JournalRead::where('user_id', $request->user()->id)
            ->whereIn('pmcid', array_column($result['results'], 'id'))
            ->get(['pmcid', 'starred', 'last_read_at'])
            ->keyBy('pmcid');
        $result['results'] = array_map(fn ($article) => $article + [
            'starred' => (bool) ($mine[$article['id']]->starred ?? false),
            'read'    => isset($mine[$article['id']]) && $mine[$article['id']]->last_read_at !== null,
        ], $result['results']);

        return response()->json($result);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        abort_unless(preg_match('/^PMC\d{1,10}$/', $id), 404);
        set_time_limit(90);

        try {
            $article = $this->library->article($id);
        } catch (\Exception $e) {
            Log::warning('Journal article failed: ' . $e->getMessage());
            return response()->json(['message' => 'The journal library is not responding. Please try again in a moment.'], 502);
        }

        if (!$article) {
            return response()->json(['message' => 'This article is not available under an open licence.'], 404);
        }

        // Opening an article puts it in the learner's reading history.
        $read = JournalRead::updateOrCreate(
            ['user_id' => $request->user()->id, 'pmcid' => $id],
            self::metadata($article) + ['last_read_at' => now()],
        );

        return response()->json($article + ['starred' => (bool) $read->starred]);
    }

    /** Starred articles and the reading history, for the Journals home screen. */
    public function library(Request $request): JsonResponse
    {
        $rows = JournalRead::where('user_id', $request->user()->id);

        return response()->json([
            'starred' => (clone $rows)->where('starred', true)->latest('starred_at')->limit(50)->get()->map->toCard(),
            'recent'  => (clone $rows)->whereNotNull('last_read_at')->latest('last_read_at')->limit(20)->get()->map->toCard(),
        ]);
    }

    /** Stars or unstars an article. A search card can star an article that was never opened, so it sends its details. */
    public function star(Request $request, string $id): JsonResponse
    {
        abort_unless(preg_match('/^PMC\d{1,10}$/', $id), 404);
        $data = $request->validate([
            'starred' => 'required|boolean',
            'title'   => 'nullable|string|max:1000',
            'journal' => 'nullable|string|max:500',
            'year'    => 'nullable|integer|min:1900|max:2100',
            'authors' => 'nullable|string|max:500',
        ]);

        $user = $request->user();
        $existing = JournalRead::where('user_id', $user->id)->where('pmcid', $id)->first();

        if (!$existing && !$data['starred']) {
            return response()->json(['id' => $id, 'starred' => false]);
        }
        if (!$existing && empty($data['title'])) {
            return response()->json(['message' => 'Open the article once before starring it.'], 422);
        }

        $state = ['starred' => $data['starred'], 'starred_at' => $data['starred'] ? now() : null];

        try {
            $read = $existing ?? JournalRead::create(['user_id' => $user->id, 'pmcid' => $id] + self::metadata($data) + $state);
        } catch (UniqueConstraintViolationException) {
            // Another request created the row a moment ago (a double tap); update that row instead.
            $read = JournalRead::where('user_id', $user->id)->where('pmcid', $id)->firstOrFail();
        }
        $read->fill($state)->save();

        return response()->json(['id' => $id, 'starred' => (bool) $read->starred]);
    }

    /** Only what the history list needs, trimmed to the column sizes. */
    private static function metadata(array $article): array
    {
        return [
            'title'   => mb_substr((string) ($article['title'] ?? ''), 0, 500),
            'journal' => isset($article['journal']) ? mb_substr((string) $article['journal'], 0, 255) : null,
            'year'    => isset($article['year']) ? (int) $article['year'] : null,
            'authors' => isset($article['authors']) ? mb_substr((string) $article['authors'], 0, 255) : null,
        ];
    }
}
