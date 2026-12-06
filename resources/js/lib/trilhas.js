import BUSINESS_TOC from '../data/businessToc.json';
import GENERAL_TOC from '../data/trilhaToc.json';
// Shared config for the Aurora trilha workflow — used by SavePanel, LibraryPage and the lesson packs.

// Each numbered unit is taught over three lessons, 1A / 1B / 1C (2026-10-18). An activity saved
// before the split has no part and counts as lesson A, so a finished course keeps everything where
// it was; B and C fill up when a teacher gets to them. Drop `parts` from a course to go back to one
// lesson per unit (the server-side list is SavedActivityController::PARTS).
const PARTS = ['A', 'B', 'C'];

export const TRILHAS = {
    Lights:  { label: 'LIGHTS',  lessons: 8,  parts: PARTS, accent: 'bg-sky-500/80', badge: 'bg-sky-100 text-sky-800', theme: 'light', tone: 'lights' },
    Glow:    { label: 'GLOW',    lessons: 8,  parts: PARTS, accent: 'bg-amber-500/80', badge: 'bg-amber-100 text-amber-800', theme: 'light', tone: 'glow' },
    // All three trilhas use the light theme (2026-12-01), each with its own palette (app.css, data-tone): Lights blue, Glow amber, Radiant rose.
    Radiant: { label: 'RADIANT', lessons: 12, parts: PARTS, accent: 'bg-rose-500/80', badge: 'bg-rose-100 text-rose-800', theme: 'light', tone: 'radiant' },
    // Aurora Business (AuroraBusiness.md, 2026-11-10): three 6-month modules for small groups, 16 units each.
    // The four flex days per module (review days, final day) are not lessons here yet. Keep the keys in step
    // with App\Support\Trilhas::NAMES on the server.
    FirstSteps:       { label: 'FIRST STEPS',       lessons: 16, parts: PARTS, accent: 'bg-orange-600/80', badge: 'bg-orange-100 text-orange-800', program: 'business' },
    EverydayBusiness: { label: 'EVERYDAY BUSINESS', lessons: 16, parts: PARTS, accent: 'bg-orange-700/80', badge: 'bg-orange-100 text-orange-800', program: 'business' },
    TakeTheLead:      { label: 'TAKE THE LEAD',     lessons: 16, parts: PARTS, accent: 'bg-red-700/80', badge: 'bg-red-100 text-red-800',    program: 'business' },
    // Personal courses (2026-12-02): a course on one teacher's own login. `owner` hides it from every other login's
    // menus (TRILHA_NAMES); its activities are that login's anyway. SpeakoutB1 (renamed from LayraneB1 on 2026-12-03 so
    // Thiago can use it with several students): Speakout B1 3rd ed., 8 units, the book's D lessons (video) left out.
    SpeakoutB1: { label: 'SPEAKOUT B1', lessons: 8, parts: PARTS, accent: 'bg-teal-600/80', badge: 'bg-teal-100 text-teal-800', theme: 'light', tone: 'teal', owner: 't.soutogalvao@gmail.com' },
};

const signedInEmail = (typeof window !== 'undefined' ? window.__AURORA_USER__?.email : '') ?? '';

/** Whether this login sees the course in its menus: shared courses for everyone, a personal one for its owner. */
export function courseVisible(trilha) {
    const owner = TRILHAS[trilha]?.owner;
    return !owner || owner.toLowerCase() === String(signedInEmail).toLowerCase();
}

export const TRILHA_NAMES = Object.keys(TRILHAS).filter(courseVisible);

/** The lessons of one unit for a course: ['A', 'B', 'C'], or [] when it has one lesson per unit. */
export function trilhaParts(trilha) {
    return TRILHAS[trilha]?.parts ?? [];
}

/** Which lesson of its unit an activity is in — saved before the split (no part) means A. */
export function partOf(activity) {
    return activity.trilha_part ?? 'A';
}

// The level /generate pre-selects while a teacher is adding to a trilha lesson (see
// `lib/levels.js`). Lights is for real beginners (confirmed by its teachers); Glow and
// Radiant sit close to B1 and B2 (Thiago, 2026-09-21) — approximate, and the teacher
// can change the level for any single activity.
export const TRILHA_LEVEL = {
    Lights: 'A1', Glow: 'B1', Radiant: 'B2',
    FirstSteps: 'A2', EverydayBusiness: 'B1', TakeTheLead: 'B2',
    SpeakoutB1: 'B1',
};

// Verbatim table-of-contents per lesson, taken from the PDFs in `trilhas/`.
// Shown read-only in the Library coverage-grid brief panel so teachers don't
// have to open the PDF in another tab. Wording is unchanged from the source —
// only split into bullet items and OCR artefacts cleaned. Teachers still define
// target language / vocabulary / common errors themselves in the brief fields.
// The syllabus lives in data/businessToc.json (Business) and data/trilhaToc.json (the rest, moved 2026-12-07), which the server reads too (lessons:build).
export const TRILHA_TOC = {
    ...BUSINESS_TOC,
    ...GENERAL_TOC,
};

// Aurora teachers — used for the "Built by" field on a shared login.
export const TEACHERS = ['Fernando', 'Sapulha', 'Daniel', 'Hianna', 'Thiago'];

// Friendly activity-type labels (kept in sync with LibraryPage's own list).
export const TYPE_LABELS = {
    quiz:                     'Quiz',
    flashcards:               'Flashcards',
    unjumble:                 'Unjumble',
    dialog_gap_fill:          'Dialog',
    word_categorisation:      'Categorise',
    true_false:               'True / False',
    listening:                'Listening',
    image_vocab_match:        'Image Match',
    word_formation:           'Word Formation',
    odd_one_out:              'Odd One Out',
    cloze:                    'Cloze',
    open_cloze:               'Open Cloze',
    mc_cloze:                 'MC Cloze',
    mc_reading:               'Reading (MC)',
    read_complete:            'Read & Complete',
    discussion_questions:     'Discussion',
    sentence_transformation:  'Transform',
    error_correction:         'Error Correction',
    match_pairs:              'Match Pairs',
    signs_notices:            'Signs & Notices',
    picture_prompts:          'Picture Prompts',
    role_play:                'Role-play',
    story_builder:            'Story Builder',
    debate:                   'Debate',
    mini_presentation:        'Mini Presentation',
    grammar_explainer:        'Grammar',
    presentation:             'Presentation',
    reading_text:             'Reading Text',
    essay_feedback:           'Essay Feedback',
};

// The five activities every lesson should have (see trilhas/README.md).
// Each slot lists the activity types that satisfy it.
export const LESSON_SLOTS = [
    { key: 'presentation', label: 'Presentation', types: ['presentation', 'grammar_explainer'] },
    { key: 'reading',      label: 'Reading Text', types: ['reading_text'] },
    { key: 'vocabulary',   label: 'Vocabulary',   types: ['flashcards', 'image_vocab_match', 'word_categorisation', 'match_pairs'] },
    { key: 'grammar',      label: 'Grammar',      types: ['quiz', 'sentence_transformation', 'error_correction', 'cloze', 'word_formation'] },
    { key: 'speaking',     label: 'Speaking',     types: ['discussion_questions', 'picture_prompts', 'role_play', 'story_builder', 'debate', 'mini_presentation'] },
];

// "LIGHTS L03 · Quiz · Present continuous & everyday verbs"; with a part, "RADIANT L01B · Cloze · …".
export function composeActivityName({ trilha, lesson, part, type, focus }) {
    const t = TRILHAS[trilha]?.label ?? (trilha ?? '').toUpperCase();
    const l = lesson ? `L${String(lesson).padStart(2, '0')}${part ?? ''}` : '';
    const typeLabel = TYPE_LABELS[type] ?? type;
    const f = (focus ?? '').trim();
    return [`${t} ${l}`.trim(), typeLabel, f].filter(Boolean).join(' · ');
}

// The Focus of a standard name ("RADIANT L01B · Cloze · Have you ever" → "Have you ever"); any other name comes back whole.
// A course label can be several words ("FIRST STEPS L01A · Quiz · …").
export function focusFromName(name) {
    return String(name ?? '').replace(/^[A-Z]+(?: [A-Z]+)* L\d{2}[A-Z]? · [^·]+ · /, '');
}
