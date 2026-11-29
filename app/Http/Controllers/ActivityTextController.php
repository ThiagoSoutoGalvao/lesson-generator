<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use Illuminate\Http\Request;

/**
 * "Edit text" on an activity in the lesson pack (2026-11-27). The teacher fixes the WORDS of an activity by hand —
 * e.g. a Picture Prompts question that doesn't match its photo. Only text fields are taken from the request; everything
 * else (photos, credits, item count, type) is kept from the saved activity, so an edit can never break the screen.
 * Types so far: picture_prompts, discussion_questions.
 */
class ActivityTextController extends Controller
{
    public const TYPES = ['picture_prompts', 'discussion_questions', 'story_builder', 'reading_text', 'presentation'];

    public function update(Request $request, Activity $activity)
    {
        abort_if($activity->user_id !== auth()->id(), 403);
        abort_unless(in_array($activity->type, self::TYPES, true), 422, 'This activity type cannot be edited here yet.');
        if ($activity->type === 'story_builder') return $this->updateStories($request, $activity);
        if ($activity->type === 'reading_text') return $this->updateReading($request, $activity);
        if ($activity->type === 'presentation') return $this->updateSlides($request, $activity);

        $items = $activity->type === 'picture_prompts' ? 'prompts' : 'questions';
        $lines = $activity->type === 'picture_prompts' ? 'starters' : 'follow_ups';
        $saved = (array) ($activity->content[$items] ?? []);

        $request->validate([
            'content'                         => ['required', 'array'],
            'content.topic'                   => ['nullable', 'string', 'max:200'],
            'content.targets'                 => ['sometimes', 'array', 'max:12'],
            'content.targets.*'               => ['nullable', 'string', 'max:80'],
            "content.{$items}"                => ['required', 'array', 'size:' . count($saved)],
            "content.{$items}.*.question"     => ['required', 'string', 'max:600'],
            "content.{$items}.*.{$lines}"     => ['sometimes', 'array', 'max:8'],
            "content.{$items}.*.{$lines}.*"   => ['nullable', 'string', 'max:300'],
        ], [
            "content.{$items}.*.question.required" => 'Every question needs some text.',
            "content.{$items}.size"                => 'The number of items cannot change here.',
        ]);

        $in = $request->input('content');
        $tidy = fn ($list) => array_values(array_filter(array_map(fn ($s) => trim((string) $s), (array) $list), fn ($s) => $s !== ''));
        $content = $activity->content;
        foreach ($saved as $i => $item) {
            $item['question'] = trim($in[$items][$i]['question']);
            if (array_key_exists($lines, $in[$items][$i])) $item[$lines] = $tidy($in[$items][$i][$lines]);
            $content[$items][$i] = $item;
        }
        if (trim((string) ($in['topic'] ?? '')) !== '') $content['topic'] = trim($in['topic']);
        if (array_key_exists('targets', $in)) $content['targets'] = $tidy($in['targets']);

        $activity->update(['content' => $content]);
        return response()->json(['activity' => $activity->fresh()]);
    }

    /**
     * Reading, edited inside the activity (2026-11-29): title, intro line, byline, each paragraph (same number of
     * paragraphs), the glossary (words can be fixed, removed or added) and the pulled quote. The screen warns about a
     * glossary word that is no longer in the text before saving; here a pulled quote whose sentence is gone is dropped
     * (ClaudeService::tidyMagazineExtras). Activities made from the reading are not remade (the card's
     * "Write a new version" does that).
     */
    private function updateReading(Request $request, Activity $activity)
    {
        $saved = (array) ($activity->content['paragraphs'] ?? []);
        $request->validate([
            'content'                         => ['required', 'array'],
            'content.topic'                   => ['required', 'string', 'max:200'],
            'content.dek'                     => ['nullable', 'string', 'max:300'],
            'content.byline'                  => ['nullable', 'array'],
            'content.byline.name'             => ['nullable', 'string', 'max:80'],
            'content.byline.role'             => ['nullable', 'string', 'max:80'],
            'content.byline.company'          => ['nullable', 'string', 'max:120'],
            'content.paragraphs'              => ['required', 'array', 'size:' . count($saved)],
            'content.paragraphs.*'            => ['required', 'string', 'max:4000'],
            'content.vocabulary'              => ['present', 'array', 'max:20'],
            'content.vocabulary.*.word'       => ['required', 'string', 'max:80'],
            'content.vocabulary.*.definition' => ['required', 'string', 'max:300'],
            'content.pull'                    => ['nullable', 'array'],
            'content.pull.after'              => ['nullable', 'integer', 'min:0'],
            'content.pull.text'               => ['nullable', 'string', 'max:300'],
        ], [
            'content.paragraphs.*.required'       => 'A paragraph can’t be empty.',
            'content.paragraphs.size'             => 'The number of paragraphs cannot change here.',
            'content.vocabulary.*.word.required'  => 'Every word in the list needs some text.',
            'content.vocabulary.*.definition.required' => 'Every word in the list needs a definition.',
        ]);

        $in = $request->input('content');
        $c = $activity->content;
        $c['topic'] = trim($in['topic']);
        // Paragraphs keep their own line breaks (emails, dialogues), only the edges are trimmed.
        $c['paragraphs'] = array_map(fn ($p) => trim(str_replace("\r", '', $p)), $in['paragraphs']);
        $c['vocabulary'] = array_values(array_map(fn ($v) => ['word' => trim($v['word']), 'definition' => trim($v['definition'])], $in['vocabulary']));

        $dek = trim((string) ($in['dek'] ?? ''));
        if ($dek === '') unset($c['dek']); else $c['dek'] = $dek;
        $b = array_filter(array_map(fn ($v) => trim((string) $v), (array) ($in['byline'] ?? [])), fn ($v) => $v !== '');
        if (empty($b['name'])) unset($c['byline']); else $c['byline'] = array_intersect_key($b, array_flip(['name', 'role', 'company']));
        $pull = (array) ($in['pull'] ?? []);
        if (trim((string) ($pull['text'] ?? '')) === '') unset($c['pull']); else $c['pull'] = ['after' => (int) ($pull['after'] ?? 0), 'text' => $pull['text']];
        if (isset($c['pull'])) {
            // the quote must still be a sentence of the text, after a paragraph that isn't the last
            $tidy = \App\Services\ClaudeService::tidyMagazineExtras(['paragraphs' => $c['paragraphs'], 'pull' => $c['pull']]);
            if (isset($tidy['pull'])) $c['pull'] = $tidy['pull']; else unset($c['pull']);
        }

        $activity->update(['content' => $c]);
        return response()->json(['activity' => $activity->fresh()]);
    }

    /** Presentation, edited inside the activity (2026-11-29): each slide's title, rule, form and examples; same slides. */
    private function updateSlides(Request $request, Activity $activity)
    {
        $saved = (array) ($activity->content['slides'] ?? []);
        $request->validate([
            'content'                   => ['required', 'array'],
            'content.slides'            => ['required', 'array', 'size:' . count($saved)],
            'content.slides.*.title'    => ['required', 'string', 'max:300'],
            'content.slides.*.rule'     => ['nullable', 'string', 'max:2000'],
            'content.slides.*.form'     => ['nullable', 'string', 'max:1000'],
            'content.slides.*.examples' => ['present', 'array', 'max:10'],
            'content.slides.*.examples.*' => ['nullable', 'string', 'max:500'],
        ], [
            'content.slides.*.title.required' => 'Every slide needs a title.',
            'content.slides.size'             => 'The number of slides cannot change here.',
        ]);

        $in = $request->input('content.slides');
        $c = $activity->content;
        foreach ($saved as $i => $slide) {
            $slide['title'] = trim($in[$i]['title']);
            $rule = trim((string) ($in[$i]['rule'] ?? ''));
            $form = trim((string) ($in[$i]['form'] ?? ''));
            if ($rule === '') unset($slide['rule']); else $slide['rule'] = $rule;
            if ($form === '') unset($slide['form']); else $slide['form'] = $form;
            $slide['examples'] = array_values(array_filter(array_map(fn ($e) => trim((string) $e), $in[$i]['examples']), fn ($e) => $e !== ''));
            $c['slides'][$i] = $slide;
        }
        $activity->update(['content' => $c]);
        return response()->json(['activity' => $activity->fresh()]);
    }

    /**
     * Story Builder (2026-11-28): each step's "ask" (what is on screen — a question, or cues at B1+), its optional "full"
     * question (behind "Show the question") and the "word" the answer must use. Stories and steps can't be added or
     * removed here; old-style stories (`prompts`, no steps) are kept as they are.
     */
    private function updateStories(Request $request, Activity $activity)
    {
        $saved = (array) ($activity->content['stories'] ?? []);
        $request->validate([
            'content'                         => ['required', 'array'],
            'content.stories'                 => ['required', 'array', 'size:' . count($saved)],
            'content.stories.*.steps'         => ['sometimes', 'array', 'max:20'],
            'content.stories.*.steps.*.ask'   => ['required', 'string', 'max:300'],
            'content.stories.*.steps.*.full'  => ['nullable', 'string', 'max:300'],
            'content.stories.*.steps.*.word'  => ['nullable', 'string', 'max:60'],
        ], [
            'content.stories.*.steps.*.ask.required' => 'Every question needs some text.',
            'content.stories.size'                   => 'The number of stories cannot change here.',
        ]);

        $in = $request->input('content.stories');
        $content = $activity->content;
        foreach ($saved as $i => $story) {
            if (! isset($story['steps']) || ! is_array($story['steps'])) continue; // old-style story
            $steps = $in[$i]['steps'] ?? null;
            if (! is_array($steps) || count($steps) !== count($story['steps'])) {
                return response()->json(['message' => 'The number of questions cannot change here.', 'errors' => ['content.stories' => ['The number of questions cannot change here.']]], 422);
            }
            foreach ($story['steps'] as $j => $step) {
                $step['ask'] = trim($steps[$j]['ask']);
                $full = trim((string) ($steps[$j]['full'] ?? ''));
                if ($full === '') unset($step['full']); else $step['full'] = $full;
                $word = trim((string) ($steps[$j]['word'] ?? ''));
                if ($word === '') unset($step['word']); else $step['word'] = $word;
                $content['stories'][$i]['steps'][$j] = $step;
            }
        }

        $activity->update(['content' => $content]);
        return response()->json(['activity' => $activity->fresh()]);
    }
}
