<?php

namespace App\Http\Controllers;

use App\Models\StoryRead;
use App\Services\FoundationStories;
use App\Services\StudyActivity;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/** English Foundations reading: graded stories with tap-to-translate. */
class StoryController extends Controller
{
    public function __construct(
        private FoundationStories $stories,
        private StudyActivity $activity,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $finished = StoryRead::where('user_id', $request->user()->id)->whereNotNull('finished_at')->pluck('slug')->flip();

        return response()->json([
            'stories' => $this->stories->all()->values()->map(fn ($story) => $this->stories->summary($story) + [
                'finished' => $finished->has($story['slug']),
            ]),
        ]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $story = $this->stories->find($slug);
        abort_unless($story, 404, 'Story not found.');

        $finished = StoryRead::where('user_id', $request->user()->id)->where('slug', $slug)->whereNotNull('finished_at')->exists();

        return response()->json($this->stories->summary($story) + [
            'paragraphs' => $story['paragraphs'],
            // Only the words, so the story can mark them in bold; meanings come from a lookup.
            'boldWords'  => array_keys($story['glossary']),
            'finished'   => $finished,
        ]);
    }

    public function lookup(Request $request, string $slug): JsonResponse
    {
        $story = $this->stories->find($slug);
        abort_unless($story, 404, 'Story not found.');
        $data = $request->validate(['word' => 'required|string|max:60']);

        try {
            $entry = $this->stories->lookup($story, $data['word'], $request->user()->effectiveApiKey());
        } catch (\Throwable $e) {
            Log::warning('Story word lookup failed: ' . $e->getMessage());
            return response()->json(['message' => 'Could not find the meaning right now. Please try again.'], 503);
        }

        abort_if($entry === null, 422, 'This word is not in the story.');

        return response()->json($entry);
    }

    public function finish(Request $request, string $slug): JsonResponse
    {
        abort_unless($this->stories->find($slug), 404, 'Story not found.');
        $user = $request->user();

        try {
            StoryRead::updateOrCreate(['user_id' => $user->id, 'slug' => $slug], ['finished_at' => now()]);
        } catch (UniqueConstraintViolationException) {
            // A double tap created the row a moment ago; it is already marked as read.
        }
        $this->activity->touchStreak($user);

        return response()->json(['slug' => $slug, 'finished' => true]);
    }
}
