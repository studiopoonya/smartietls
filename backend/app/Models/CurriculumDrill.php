<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CurriculumDrill extends Model
{
    protected $fillable = ['lesson_id', 'slug', 'type', 'evaluator', 'title', 'instructions', 'payload', 'answer_key', 'sort_order'];

    protected $hidden = ['answer_key'];

    protected function casts(): array
    {
        return ['payload' => 'array', 'answer_key' => 'array'];
    }

    /**
     * The payload as one learner sees it. A drill with prompt variants gives each learner one of
     * them, picked from their id, so the prompt stays the same for them on every visit and when
     * graded, while different learners get different prompts.
     */
    public function payloadFor(User $user): array
    {
        $payload = $this->payload ?? [];
        $variants = $payload['variants'] ?? [];
        unset($payload['variants']);

        if (!$variants) return $payload;

        $index = crc32("{$user->id}:{$this->slug}") % count($variants);

        return array_merge($payload, $variants[$index]);
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(CurriculumLesson::class, 'lesson_id');
    }
}
