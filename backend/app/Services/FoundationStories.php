<?php

namespace App\Services;

use App\Models\AiCache;
use Illuminate\Support\Collection;

/**
 * English Foundations reading: graded stories with tap-to-translate. Glossary words answer
 * straight from the story data; any other word in the story is looked up once with Claude
 * (in the sentence it appears in) and cached, so every learner after that gets it instantly.
 */
class FoundationStories
{
    public const LEVELS = ['beginner', 'intermediate', 'advanced'];
    private const WORDS_PER_MINUTE = 110;

    private ?Collection $stories = null;

    public function __construct(private ClaudeService $claude) {}

    public function all(): Collection
    {
        return $this->stories ??= collect(require database_path('seeders/data/stories.php'))->keyBy('slug');
    }

    public function find(string $slug): ?array
    {
        return $this->all()->get($slug);
    }

    /** Lowercase, straight apostrophes, no surrounding punctuation, no possessive "'s". Kept in sync with the web app. */
    public static function normalize(string $word): string
    {
        $word = mb_strtolower(str_replace(["\u{2019}", "\u{2018}"], "'", $word));
        $word = preg_replace("/^[^\\p{L}]+|[^\\p{L}]+$/u", '', $word);
        return preg_replace("/'s?$/u", '', $word);
    }

    /** Every word in the story, normalised. */
    public function wordsIn(array $story): array
    {
        $words = [];
        foreach ($story['paragraphs'] as $paragraph) {
            foreach (preg_split('/\s+/u', $paragraph) as $token) {
                foreach (explode('-', $token) as $part) {
                    $word = self::normalize($part);
                    if ($word !== '') $words[$word] = true;
                }
                $whole = self::normalize($token);
                if ($whole !== '') $words[$whole] = true;
            }
        }
        return $words;
    }

    public function summary(array $story): array
    {
        $wordCount = str_word_count(implode(' ', $story['paragraphs']));

        return [
            'slug'      => $story['slug'],
            'title'     => $story['title'],
            'titleId'   => $story['titleId'],
            'author'    => $story['author'],
            'level'     => $story['level'],
            'topic'     => $story['topic'],
            'words'     => $wordCount,
            'minutes'   => max(1, (int) ceil($wordCount / self::WORDS_PER_MINUTE)),
            'keyWords'  => count($story['glossary']),
        ];
    }

    /** The sentence the word first appears in, which Claude uses to choose the right meaning. */
    private function sentenceWith(array $story, string $word): string
    {
        foreach ($story['paragraphs'] as $paragraph) {
            foreach (preg_split('/(?<=[.!?])\s+|(?<=[.!?]["\x{201D}])\s+/u', $paragraph) as $sentence) {
                foreach (preg_split('/\s+/u', $sentence) as $token) {
                    if (self::normalize($token) === $word) return $sentence;
                    foreach (explode('-', $token) as $part) {
                        if (self::normalize($part) === $word) return $sentence;
                    }
                }
            }
        }
        return '';
    }

    /**
     * The meaning of a word as it is used in this story. Returns null when the word is not in
     * the story. Throws when Claude cannot be reached.
     */
    public function lookup(array $story, string $rawWord, ?string $apiKey): ?array
    {
        $word = self::normalize($rawWord);
        if ($word === '' || !isset($this->wordsIn($story)[$word])) return null;

        foreach ($story['glossary'] as $key => [$pos, $meaning, $definition]) {
            if (self::normalize($key) === $word) {
                return ['word' => $key, 'partOfSpeech' => $pos, 'meaningId' => $meaning, 'definition' => $definition, 'source' => 'glossary'];
            }
        }

        $cacheKey = $story['slug'] . ':' . $word;
        if ($cached = AiCache::getCached('story_word', $cacheKey)) {
            return $cached + ['source' => 'cache'];
        }

        if (!$apiKey) throw new \RuntimeException('No API key configured.');

        $sentence = $this->sentenceWith($story, $word);
        $result = $this->claude->getJson($apiKey, Prompts::STORY_WORD, "Word: {$word}\nSentence: {$sentence}", 300);

        $meaning = trim((string) ($result['meaningId'] ?? ''));
        if ($meaning === '') throw new \RuntimeException('Claude did not return a meaning.');

        $entry = [
            'word'         => mb_substr(trim((string) ($result['word'] ?? $word)) ?: $word, 0, 60),
            'partOfSpeech' => mb_substr(trim((string) ($result['partOfSpeech'] ?? '')), 0, 30),
            'meaningId'    => mb_substr($meaning, 0, 80),
            'definition'   => mb_substr(trim((string) ($result['definition'] ?? '')), 0, 160),
        ];
        AiCache::putCache('story_word', $cacheKey, $entry, 1);

        return $entry + ['source' => 'ai'];
    }
}
