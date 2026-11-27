<?php

namespace App\Http\Controllers;

use App\Services\FoundationProgram;
use App\Services\FoundationVocabulary;
use App\Services\StudyActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** English Foundations: everyday vocabulary with spaced repetition, before the IELTS path. */
class FoundationController extends Controller
{
    public function __construct(
        private FoundationVocabulary $vocabulary,
        private StudyActivity $activity,
        private FoundationProgram $program,
    ) {}

    /** The 30-day programme: today's day, its steps, and which days are done. */
    public function program(Request $request): JsonResponse
    {
        return response()->json($this->program->state($request->user()));
    }

    /** Today's word practice inside the programme. */
    public function daySession(Request $request): JsonResponse
    {
        return response()->json($this->program->wordSession($request->user()));
    }

    public function completeStep(Request $request): JsonResponse
    {
        $data = $request->validate(['step' => 'required|string|in:' . implode(',', FoundationProgram::STEPS)]);

        $state = $this->program->completeStep($request->user(), $data['step']);
        abort_if($state === null, 409, "Today's session is already done. The next day opens tomorrow.");
        $this->activity->touchStreak($request->user());

        return response()->json($state);
    }

    public function packs(Request $request): JsonResponse
    {
        return response()->json($this->vocabulary->overview($request->user()));
    }

    public function session(Request $request): JsonResponse
    {
        $data = $request->validate([
            'pack' => 'nullable|string|in:' . $this->vocabulary->packs()->pluck('slug')->implode(','),
        ]);

        return response()->json($this->vocabulary->session($request->user(), $data['pack'] ?? null));
    }

    public function answer(Request $request): JsonResponse
    {
        $data = $request->validate([
            'key'     => 'required|string|max:60',
            'correct' => 'required|boolean',
        ]);
        abort_unless($this->vocabulary->words()->has($data['key']), 422, 'Unknown word.');

        $row = $this->vocabulary->answer($request->user(), $data['key'], $data['correct']);
        $this->activity->touchStreak($request->user());

        return response()->json([
            'key'      => $row->word_key,
            'box'      => $row->box,
            'dueAt'    => $row->due_at->toIso8601String(),
            'mastered' => $row->box >= FoundationVocabulary::MASTERED_BOX,
        ]);
    }
}
