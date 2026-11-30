<?php

namespace App\Support;

use App\Models\User;

/**
 * The Aurora Business placement test (docs/aurora-business/beginner-prep-plan.md §2). Questions live in
 * resources/data/placement.json, server-side only: the first option of each item is the right one. The public
 * page gets the options shuffled, each with an id that doesn't give the answer away, and scoring happens here.
 */
class Placement
{
    public const LEVELS = ['A1', 'A2', 'B1', 'B2'];
    public const KINDS  = ['g', 'v', 's', 'r'];   // grammar · vocabulary · what do you say · reading
    public const COURSES = ['BusinessStarter' => 'Business Starter', 'FirstSteps' => 'First Steps', 'EverydayBusiness' => 'Everyday Business', 'TakeTheLead' => 'Take the Lead'];

    private static ?array $data = null;

    public static function data(): array
    {
        return self::$data ??= json_decode(file_get_contents(resource_path('data/placement.json')), true);
    }

    public static function pass(): int
    {
        return (int) self::data()['pass'];
    }

    public static function optionId(string $level, int $item, string $text): string
    {
        return substr(sha1("aurora-placement|$level|$item|$text"), 0, 10);
    }

    /** What the public page needs: questions with shuffled, anonymous options, and the writing tasks. */
    public static function publicTest(): array
    {
        $levels = [];
        foreach (self::data()['levels'] as $L) {
            $items = [];
            foreach ($L['items'] as $i => $it) {
                $opts = array_map(fn ($t) => ['id' => self::optionId($L['level'], $i, $t), 'text' => $t], $it['o']);
                shuffle($opts);
                $items[] = ['kind' => $it['kind'], 'q' => $it['q'], 'options' => $opts];
            }
            $levels[] = ['level' => $L['level'], 'text' => $L['text'], 'items' => $items];
        }
        return ['pass' => self::pass(), 'levels' => $levels, 'writing' => self::data()['writing']];
    }

    /** Right answers per kind for one level: ['g' => 5, 'v' => 3, 's' => 2, 'r' => 2]. Missing / "I don't know" = wrong. */
    public static function score(string $level, array $answers): array
    {
        $L = collect(self::data()['levels'])->firstWhere('level', $level);
        $out = array_fill_keys(self::KINDS, 0);
        foreach ($L['items'] ?? [] as $i => $it) {
            if (($answers[$i] ?? null) === self::optionId($level, $i, $it['o'][0])) $out[$it['kind']]++;
        }
        return $out;
    }

    public static function passed(array $score): bool
    {
        return array_sum($score) >= self::pass();
    }

    /** Level by level, stopping at the first level that isn't passed (later answers are ignored). */
    public static function evaluate(array $answersByLevel): array
    {
        $scores = []; $highest = null;
        foreach (self::LEVELS as $lvl) {
            if (! isset($answersByLevel[$lvl]) || ! is_array($answersByLevel[$lvl])) break;
            $s = self::score($lvl, array_values($answersByLevel[$lvl]));
            $scores[$lvl] = $s;
            if (! self::passed($s)) break;
            $highest = $lvl;
        }
        return ['scores' => $scores, 'highest' => $highest];
    }

    /** The course a result points to (the teacher confirms it after the video chat). */
    public static function suggested(?string $highest): string
    {
        return match ($highest) {
            'A2' => 'FirstSteps', 'B1' => 'EverydayBusiness', 'B2' => 'TakeTheLead',
            default => 'BusinessStarter',
        };
    }

    /** Results are for the Aurora shared login only (decided 2026-12-01). */
    public static function canSee(?User $user): bool
    {
        if (! $user || $user->role === 'student') return false;
        $list = array_filter(array_map('trim', explode(',', (string) config('services.aurora.shared_logins'))));
        return in_array(strtolower($user->email), array_map('strtolower', $list), true);
    }

    /** One test per WhatsApp number or email: digits for a phone, lower-case for an email. */
    public static function contactKey(string $contact): string
    {
        $c = strtolower(trim($contact));
        if (str_contains($c, '@')) return $c;
        $digits = preg_replace('/\D+/', '', $c);
        return $digits !== '' ? $digits : $c;
    }
}
