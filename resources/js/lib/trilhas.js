import BUSINESS_TOC from '../data/businessToc.json';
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
// The Aurora Business syllabus lives in data/businessToc.json, which the server reads too (lessons:build, 2026-11-25).
export const TRILHA_TOC = {
    ...BUSINESS_TOC,
    Lights: {
        1: [
            'Personal pronouns (I and you)',
            'Verb to be (affirmative, negative and interrogative forms for I and you)',
            'Alphabet',
            'Numbers (age)',
            'Countries and nationalities',
            'Possessive adjectives (my and your)',
            'Favorite things',
            'Class instructions / important expressions (nothing crazy)',
        ],
        2: [
            'Personal info: email address, phone number, occupation (jobs)',
            'Personal pronouns 2 (he, she, it)',
            "Verb to be 2 ('is' in affirmative, negative and interrogative sentences)",
            'Possessive adjectives 2 (his, her, its)',
            'Essential interactions: "how are you?" + adjectives to express feelings regarding it',
            'Class instructions / important expressions (nothing crazy)',
        ],
        3: [
            'Base form of essential verbs related to everyday life (e.g. eat, work, live, study, watch, read, wear)',
            'Present continuous',
            'Depending on Ss questions, it might be necessary to talk about state verbs',
            'Clothes and accessories (nothing crazy!)',
        ],
        4: [
            'Verbs related to routine',
            'Days of the week',
            'Time',
            'Food and drinks',
            'Simple present (no 3rd person yet!)',
            'Adverbs and expressions of frequency',
        ],
        5: [
            'Simple present (focus on 3rd person)',
            'Object pronouns',
            'Adjectives of personality',
        ],
        6: [
            'Can (all forms)',
            'Vocabulary expansion regarding verbs',
            'Adverbs of manner (nothing crazy!)',
            'Rules and regulation',
        ],
        7: [
            'There be (all forms)',
            'Parts of a house',
            "Places in a city + prepositions of place related to them (e.g. there's a gym near my house; there are 2 supermarkets on my street)",
            'Describe what and where people are doing things (e.g. my sister is working out at the gym; my son is playing football at school; they are studying in the library)',
        ],
        8: [
            'Future time expressions',
            'Free time activities focusing on next weekend/holiday',
            'Be going to (all forms)',
            'Will (all forms)',
        ],
    },
    Glow: {
        1: [
            'To be in the past',
            'There be in the past',
            'Adjectives to describe places/events',
            'Dates & years / prepositions of time (in, on)',
        ],
        2: [
            'Past continuous',
            'Past time expressions',
            'Adverbs of manner',
        ],
        3: [
            'Simple past: regular and irregular',
        ],
        4: [
            'Simple past: negative and questions',
            'Sequencers and connectors (then, suddenly, when...)',
            'Prepositions of movement',
        ],
        5: [
            'Seasons and weather',
            'Animals',
            'Comparative sentences',
        ],
        6: [
            'Superlative adjectives',
            'Kitchen vocabulary',
        ],
        7: [
            'Modals of obligation/permission: can, have to, must, should',
            'Parts of the body',
        ],
        8: [
            'Passive voice: present',
            'Passive voice: past (spend some time working on participles)',
        ],
    },
    Radiant: {
        1: [
            'Present perfect (ever and never)',
        ],
        2: [
            'Present perfect (for and since) + yet / just / already — overview',
            'Simple present and simple past to make present perfect more "obvious" to students',
        ],
        3: [
            'The uses of -ing: gerund, present participle and verb patterns',
        ],
        4: [
            'Conditional sentences: zero, first and second',
        ],
        5: [
            'Word building: derivation (prefixes, suffixes and compound words)',
        ],
        6: [
            'Narrative tenses + adverbs of manner',
        ],
        7: [
            'Collocations: commonly confused verbs and verbs + prepositions',
        ],
        8: [
            'Reported speech',
        ],
        9: [
            'Indefinite pronouns (something, everywhere...) + another topic',
        ],
        10: [
            'Phrasal verbs (separable and non-separable) + include phrasal verbs in the other 2 levels',
        ],
        11: [
            'Minimal pairs (fonetics and spelling)',
        ],
        12: [
            'Project management: how to analyze material, gather information, make and deliver a presentation',
        ],
    },
    // Speakout B1 3rd ed. contents, as a reference (the lessons are our own). A/B/C = the book's A/B/C lessons.
    SpeakoutB1: {
        1: [
            'People: "How would your friends describe you?"',
            'A Who are you? Present simple and present continuous; state verbs; adverbs of frequency. People and relationships; personality adjectives. Connected speech: do you',
            'B Good people: verb patterns. Jobs; work. Syllable stress. Reading: people making a difference',
            'C Let’s talk! How to start and end a conversation and keep it going. Conversation topics. Rhythm and intonation',
        ],
        2: [
            'Tale tellers: "Tell me about a happy memory."',
            'A What happened? Narrative tenses. Adjectives for feelings; -ed/-ing adjectives. Weak forms of was, were and had',
            'B Storytelling: past simple and present perfect. Story words; types of film. Contracted have in the present perfect',
            'C A likely story: how to apologise and give reasons. Collocations with get and make. Intonation for apologising',
        ],
        3: [
            'Questions: "What things are you curious about and why?"',
            'A Facts and figures: question forms. Knowledge; verbs and nouns. Stressed words in questions',
            'B Decisions: future plans and intentions. Decisions. Weak forms of are you and going to',
            'C Can I ask you…? How to make polite inquiries. Facilities; places in a city. Polite intonation',
        ],
        5: [
            'News: "How do you get your news?"',
            'A Fake news: relative clauses. News and social media. Pronunciation of wh-. Reading: real and fake news',
            'B Newsmakers: reported speech. Social issues; the environment. Silent letters',
            'C Good news: how to give and respond to personal news. Events and occasions. Intonation to exaggerate feelings',
        ],
    },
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
