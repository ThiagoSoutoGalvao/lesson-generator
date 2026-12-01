import { useEffect, useSyncExternalStore } from 'react';
import { TRILHAS } from '@/lib/trilhas';

// The Aurora Business light theme (AuroraBusiness.md §4). A screen that belongs to a business course calls
// useLightUi(true); while it is mounted, <html data-ui="light"> is set, so every `ui-*` token in app.css turns
// light — the page frame (Layout reads useIsLightUi), the screen itself, and any activity launched inside it.
// Every other screen keeps the "Aurora Night" look. Moving the whole app to light later = set it everywhere.

// 2026-12-01: other trilhas can use the light theme too (TRILHAS[t].theme = 'light'), each with its own palette
// (TRILHAS[t].tone → <html data-tone="…">, colours in app.css). Business keeps coral (no tone). Business-only
// behaviour (group wording, taught marker, magazine extras, light-only formats) asks isBusinessCourse instead.

// 2026-12-01: the whole teacher app is light — Layout holds the theme with the neutral BASE tone, and a course page
// on top of it wins with its own tone (null = Business coral), whatever order the effects run in.
export const BASE_TONE = 'aurora';

let holders = 0;
const tones = [];   // the tone of each mounted holder; the last course tone wins, BASE only when there is none
const listeners = new Set();
const apply = () => {
    const on = holders > 0;
    const course = tones.filter(t => t !== BASE_TONE);
    const tone = !on ? null : course.length ? course[course.length - 1] : BASE_TONE;
    if (on) document.documentElement.dataset.ui = 'light';
    else delete document.documentElement.dataset.ui;
    if (tone) document.documentElement.dataset.tone = tone;
    else delete document.documentElement.dataset.tone;
    listeners.forEach(fn => fn());
};

/** Is this course part of Aurora Business (group course: group wording, taught marker, the business grids…)? */
export function isBusinessCourse(trilha) {
    return TRILHAS[trilha]?.program === 'business';
}

/** The light palette a course uses (null = the Business coral). */
export function toneOf(trilha) {
    return TRILHAS[trilha]?.tone ?? null;
}

/** Is this course drawn in the light theme (every Business course, and trilhas moved to it)? */
export function isLightCourse(trilha) {
    return isBusinessCourse(trilha) || TRILHAS[trilha]?.theme === 'light';
}

// Activity types whose screen has a light version (2026-11-18). On a business course only these can be made, so
// no dark screen ends up in a light lesson. A type joins this list when its light screen ships.
export const LIGHT_TYPES = new Set([
    'quiz', 'flashcards', 'unjumble', 'match_pairs', 'dialog_gap_fill', 'error_correction', 'true_false', 'odd_one_out', 'word_categorisation', 'cloze', 'signs_notices', 'mc_reading', 'mc_cloze', 'image_vocab_match', 'picture_prompts', 'discussion_questions',
    'role_play', 'story_builder', 'debate', 'mini_presentation', 'listening',
    'open_cloze', 'read_complete', 'sentence_transformation', 'word_formation',   // light screens 2026-12-01
]);

/** Switch the light theme on while the calling component is mounted (and `on` is true), in `tone`'s palette. */
export function useLightUi(on, tone = null) {
    useEffect(() => {
        if (!on) return undefined;
        holders += 1;
        tones.push(tone);
        apply();
        return () => { holders -= 1; tones.splice(tones.lastIndexOf(tone), 1); apply(); };
    }, [on, tone]);
}

/** Whether the light theme is on right now — for the few places that pick an image or a class by theme. */
export function useIsLightUi() {
    return useSyncExternalStore(
        fn => { listeners.add(fn); return () => listeners.delete(fn); },
        () => holders > 0,
        () => false,
    );
}

/** The Display panel's text colour (white, yellow…) on the dark theme; Aurora indigo on the light one. */
export function useInkColor(textColor) {
    return useIsLightUi() ? 'text-ui-ink' : textColor;
}
