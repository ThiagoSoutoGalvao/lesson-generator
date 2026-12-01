import { Fragment, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import ActivityRenderer from '@/components/ActivityRenderer';
import StageSelect from '@/components/StageSelect';
import Spinner from '@/components/Spinner';
import { TRILHAS, TRILHA_NAMES, TRILHA_TOC, LESSON_SLOTS, TEACHERS, TYPE_LABELS as NAME_TYPE_LABELS, composeActivityName } from '@/lib/trilhas';
import { tidyText, tidyFocus, focusHints, suggestName, wordCount, MAX_FOCUS_WORDS } from '@/lib/naming';
import { STAGES } from '@/lib/stages';
import { useLightUi, isLightCourse, toneOf } from '@/lib/uiTheme';

const TYPE_LABELS = {
    quiz:                     'Quiz',
    flashcards:               'Flashcards',
    unjumble:                 'Unjumble',
    dialog_gap_fill:          'Dialog',
    word_categorisation:      'Categorise',
    true_false:               'True / False',
    listening:                'Listening',
    mc_reading:               'Reading (MC)',
    read_complete:            'Read & Complete',
    image_vocab_match:        'Image Match',
    word_formation:           'Word Formation',
    odd_one_out:              'Odd One Out',
    cloze:                    'Cloze',
    open_cloze:               'Open Cloze',
    mc_cloze:                 'MC Cloze',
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
const TYPE_COLORS = {
    quiz:                    'bg-blue-100 text-blue-800',
    flashcards:              'bg-purple-100 text-purple-800',
    unjumble:                'bg-orange-100 text-orange-800',
    dialog_gap_fill:         'bg-teal-100 text-teal-800',
    word_categorisation:     'bg-pink-100 text-pink-800',
    true_false:              'bg-indigo-100 text-indigo-800',
    listening:               'bg-orange-100 text-orange-800',
    mc_reading:              'bg-indigo-100 text-indigo-800',
    read_complete:           'bg-teal-100 text-teal-800',
    image_vocab_match:       'bg-cyan-100 text-cyan-800',
    word_formation:          'bg-lime-100 text-lime-800',
    odd_one_out:             'bg-rose-100 text-rose-800',
    cloze:                   'bg-amber-100 text-amber-800',
    open_cloze:              'bg-amber-100 text-amber-800',
    mc_cloze:                'bg-yellow-100 text-yellow-800',
    discussion_questions:    'bg-sky-100 text-sky-800',
    sentence_transformation: 'bg-violet-100 text-violet-800',
    error_correction:        'bg-red-100 text-red-800',
    match_pairs:             'bg-cyan-100 text-cyan-800',
    signs_notices:           'bg-orange-100 text-orange-800',
    picture_prompts:         'bg-sky-100 text-sky-800',
    role_play:               'bg-emerald-100 text-emerald-800',
    story_builder:           'bg-emerald-100 text-emerald-800',
    debate:                  'bg-teal-100 text-teal-800',
    mini_presentation:       'bg-green-100 text-green-800',
    grammar_explainer:       'bg-emerald-100 text-emerald-800',
    presentation:            'bg-indigo-100 text-indigo-800',
    reading_text:            'bg-green-100 text-green-800',
    essay_feedback:          'bg-fuchsia-100 text-fuchsia-800',
};
const TYPE_FILTERS = [
    'all', 'quiz', 'flashcards', 'unjumble', 'dialog_gap_fill',
    'word_categorisation', 'true_false', 'mc_reading', 'read_complete', 'image_vocab_match',
    'word_formation', 'odd_one_out', 'cloze', 'open_cloze', 'mc_cloze', 'discussion_questions',
    'sentence_transformation', 'error_correction', 'match_pairs', 'signs_notices', 'picture_prompts',
    'role_play', 'story_builder', 'debate', 'mini_presentation',
    'grammar_explainer', 'presentation', 'reading_text', 'essay_feedback',
];

const filterBtnCls = (active) =>
    `px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer border ${
        active ? 'bg-[color:var(--tone-soft)] border-[color:var(--tone)] text-[color:var(--tone-ink)] font-semibold' : 'ui-chip ui-chip-hover text-ui-muted hover:text-ui-ink'
    }`;

const briefFieldCls = 'bg-ui-well border border-ui-line text-ui-ink placeholder:text-ui-faint rounded-lg px-3 py-2 text-xs w-full resize-y focus:outline-none focus:ring-2 focus:ring-[color:var(--tone)]';

const BRIEF_FIELDS = [
    ['target_language', 'Target language', 'e.g. Present continuous — form + one model sentence'],
    ['vocabulary',      'Vocabulary',      '8–15 words/phrases the lesson introduces or recycles'],
    ['level_notes',     'Level notes',     "What students already know; common Portuguese-speaker errors to watch for"],
    ['source',          'Source',          'Coursebook + page range, or "topic prompt only"'],
];

function hasBriefContent(brief) {
    return !!brief && BRIEF_FIELDS.some(([key]) => (brief[key] ?? '').trim() !== '');
}

// Inline editable form for one lesson's brief — expands below its row in the coverage grid.
function LessonBriefEditor({ trilhaName, lessonNum, brief, onSave, onCancel }) {
    const [fields, setFields] = useState(() =>
        Object.fromEntries(BRIEF_FIELDS.map(([key]) => [key, brief?.[key] ?? ''])),
    );
    const [updatedBy, setUpdatedBy] = useState(brief?.updated_by ?? '');
    const [saving, setSaving] = useState(false);
    const toc = TRILHA_TOC[trilhaName]?.[lessonNum] ?? [];

    async function handleSave() {
        setSaving(true);
        try {
            await onSave({ trilha: trilhaName, trilha_lesson: lessonNum, updated_by: updatedBy || null, ...fields });
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="flex flex-col gap-3 bg-ui-well rounded-xl p-3 mt-1">
            {toc.length > 0 && (
                <div className="bg-ui-well border border-ui-line rounded-lg p-3">
                    <div className="text-ui-faint text-[11px] font-semibold uppercase tracking-wide mb-1.5">
                        From the trilha ToC — {trilhaName} · Lesson {lessonNum}
                    </div>
                    <ul className="list-disc list-inside space-y-1 text-ui-muted text-xs leading-snug">
                        {toc.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                    <p className="text-ui-faint text-[10px] mt-2">
                        Reference only — fill in the target language and vocabulary below.
                    </p>
                </div>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
                {BRIEF_FIELDS.map(([key, label, placeholder]) => (
                    <div key={key} className="flex flex-col gap-1">
                        <label className="text-ui-faint text-[11px] font-medium">{label}</label>
                        <textarea
                            value={fields[key]}
                            onChange={e => setFields(f => ({ ...f, [key]: e.target.value }))}
                            placeholder={placeholder}
                            rows={key === 'source' ? 2 : 3}
                            className={briefFieldCls}
                        />
                    </div>
                ))}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
                <label className="text-ui-faint text-[11px] font-medium">Updated by</label>
                <select
                    value={updatedBy}
                    onChange={e => setUpdatedBy(e.target.value)}
                    className="bg-ui-well border border-ui-line text-ui-ink text-xs rounded-lg px-2 py-1.5 cursor-pointer"
                >
                    <option value="" className="bg-gray-900">—</option>
                    {TEACHERS.map(t => (
                        <option key={t} value={t} className="bg-gray-900">{t}</option>
                    ))}
                </select>
                <div className="flex-1" />
                <button
                    onClick={onCancel}
                    className="text-ui-muted hover:text-ui-ink text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                    Close
                </button>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-[color:var(--tone)] hover:bg-[color:var(--tone-hover)] disabled:bg-[color:var(--tone)]/30 text-white text-xs font-semibold px-4 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                    {saving ? 'Saving…' : 'Save brief'}
                </button>
            </div>
        </div>
    );
}

// Lessons × the 5 baseline slots for one trilha — which slots already have a saved activity,
// plus an inline-editable pedagogical brief per lesson (target language, vocabulary, etc.)
function TrilhaCoverageGrid({ trilhaName, activities, lessonFilter, onSelectLesson, briefs, onSaveBrief }) {
    const meta = TRILHAS[trilhaName];
    const lessons = Array.from({ length: meta.lessons }, (_, i) => i + 1);
    const trilhaActivities = activities.filter(a => a.trilha === trilhaName);
    const [expandedLesson, setExpandedLesson] = useState(null);

    const isFilled = (lessonNum, slot) =>
        trilhaActivities.some(a => a.trilha_lesson === lessonNum && slot.types.includes(a.type));

    const briefFor = (lessonNum) =>
        briefs.find(b => b.trilha === trilhaName && b.trilha_lesson === lessonNum);

    const totalSlots = lessons.length * LESSON_SLOTS.length;
    const filledSlots = lessons.reduce(
        (sum, n) => sum + LESSON_SLOTS.filter(s => isFilled(n, s)).length,
        0,
    );

    return (
        <div className="ui-card border rounded-2xl p-4 overflow-x-auto">
            <div className="flex items-center justify-between mb-3 gap-3">
                <h3 className="font-display text-ui-ink font-bold text-sm">{meta.label} coverage</h3>
                <span className="text-ui-muted text-xs shrink-0">{filledSlots} / {totalSlots} slots filled</span>
            </div>
            <table className="w-full text-xs border-separate border-spacing-1 min-w-[480px]">
                <thead>
                    <tr>
                        <th className="text-left text-ui-faint font-medium pr-2">Lesson</th>
                        {LESSON_SLOTS.map(s => (
                            <th key={s.key} className="text-ui-faint font-medium px-1 py-1">{s.label}</th>
                        ))}
                        <th className="text-ui-faint font-medium px-1 py-1">Brief</th>
                        <th className="text-ui-faint font-medium px-1 py-1">Pack</th>
                    </tr>
                </thead>
                <tbody>
                    {lessons.map(n => {
                        const active = String(n) === lessonFilter;
                        const expanded = expandedLesson === n;
                        const brief = briefFor(n);
                        return (
                            <Fragment key={n}>
                                <tr>
                                    <td>
                                        <button
                                            onClick={() => onSelectLesson(active ? 'all' : String(n))}
                                            className={`text-left font-semibold px-2 py-1 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                                                active ? 'bg-[color:var(--tone-soft)] text-[color:var(--tone-ink)] font-semibold' : 'text-ui-muted hover:bg-ui-well'
                                            }`}
                                        >
                                            L{String(n).padStart(2, '0')}
                                        </button>
                                    </td>
                                    {LESSON_SLOTS.map(s => {
                                        const filled = isFilled(n, s);
                                        return (
                                            <td key={s.key} className="text-center">
                                                <span
                                                    title={s.label}
                                                    className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-sm ${
                                                        filled ? `${meta.accent} text-white` : 'bg-ui-well text-ui-faint border border-ui-line'
                                                    }`}
                                                >
                                                    {filled ? '✓' : '·'}
                                                </span>
                                            </td>
                                        );
                                    })}
                                    <td className="text-center">
                                        <button
                                            onClick={() => setExpandedLesson(expanded ? null : n)}
                                            title={hasBriefContent(brief) ? 'Brief started' : 'No brief yet'}
                                            className={`relative inline-flex items-center justify-center w-7 h-7 rounded-md text-sm cursor-pointer transition-colors ${
                                                expanded ? 'bg-[color:var(--tone-soft)] text-[color:var(--tone-ink)] border border-[color:var(--tone)]' : 'bg-ui-well text-ui-muted hover:bg-ui-well border border-ui-line'
                                            }`}
                                        >
                                            📝
                                            {hasBriefContent(brief) && !expanded && (
                                                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400" />
                                            )}
                                        </button>
                                    </td>
                                    <td className="text-center">
                                        <Link
                                            to={`/lessons/${trilhaName.toLowerCase()}/${n}`}
                                            aria-label={`Open the lesson pack for lesson ${n}`}
                                            className="inline-flex items-center justify-center h-7 px-2 rounded-md bg-ui-well text-ui-muted hover:bg-ui-well border border-ui-line whitespace-nowrap"
                                        >
                                            Open →
                                        </Link>
                                    </td>
                                </tr>
                                {expanded && (
                                    <tr>
                                        <td colSpan={LESSON_SLOTS.length + 3}>
                                            <LessonBriefEditor
                                                trilhaName={trilhaName}
                                                lessonNum={n}
                                                brief={brief}
                                                onCancel={() => setExpandedLesson(null)}
                                                onSave={onSaveBrief}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </Fragment>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

// Inline rename for one Library card. A trilha activity only edits its Focus — the `LIGHTS L03 · Type ·` part is rebuilt from
// the activity's real trilha / lesson / type, so its name can't drift out of step with where students see it (and an old
// name that broke the standard is brought back to it). A one-off edits the whole name. The box opens pre-filled with a
// SUGGESTED tidy-up of the old name (camelCase split, underscores → spaces) that the teacher checks — nothing is applied silently.
function RenameActivity({ activity: a, onSaved, onCancel }) {
    const structured = Boolean(a.trilha);
    const prefix = structured ? composeActivityName({ trilha: a.trilha, lesson: a.trilha_lesson, part: a.trilha_part, type: a.type, focus: '' }) : '';
    const original = structured && a.name.startsWith(`${prefix} · `) ? a.name.slice(prefix.length + 3) : a.name;
    const suggested = suggestName(original, { sentence: structured });

    const [value, setValue] = useState(suggested);
    const [busy, setBusy]   = useState(false);
    const [err, setErr]     = useState('');

    const clean     = structured ? tidyFocus(value) : tidyText(value);
    const finalName = structured ? composeActivityName({ trilha: a.trilha, lesson: a.trilha_lesson, part: a.trilha_part, type: a.type, focus: clean }) : clean;
    const hints     = structured ? focusHints(value, { typeLabel: NAME_TYPE_LABELS[a.type] ?? a.type }) : [];
    const changed   = clean && finalName !== a.name;

    async function submit(e) {
        e.preventDefault();
        if (!changed) return;
        setBusy(true); setErr('');
        try {
            const { data } = await axios.patch(`/api/activities/${a.id}`, { name: finalName });
            onSaved(data);
        } catch (e2) {
            setErr(Object.values(e2.response?.data?.errors ?? {})[0]?.[0] ?? e2.response?.data?.message ?? 'Could not rename. Please try again.');
            setBusy(false);
        }
    }

    return (
        <form onSubmit={submit} className="flex flex-col gap-2 min-w-0 flex-1" aria-label={`Rename ${a.name}`}>
            {structured && <p className="text-ui-faint text-xs font-mono break-words">{prefix} ·</p>}
            <input
                value={value}
                onChange={e => setValue(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') onCancel(); }}
                autoFocus
                onFocus={e => e.target.select()}
                autoComplete="off"
                maxLength={structured ? 60 : 255}
                aria-label={structured ? 'Focus' : 'Activity name'}
                placeholder={structured ? 'Focus — the specific language point' : 'Activity name'}
                className="w-full bg-ui-well border border-ui-line text-ui-ink placeholder:text-ui-faint rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--tone)]"
            />
            {structured && (
                <p className={`text-[11px] tabular-nums ${wordCount(clean) > MAX_FOCUS_WORDS ? 'text-amber-300' : 'text-ui-faint'}`}>
                    {wordCount(clean)} / {MAX_FOCUS_WORDS} words
                </p>
            )}
            {hints.length > 0 && (
                <ul data-testid="rename-hints" className="text-amber-300 text-[11px] leading-snug list-disc pl-4 space-y-0.5">
                    {hints.map(h => <li key={h}>{h}</li>)}
                </ul>
            )}
            {suggested !== original && value === suggested && (
                <p className="text-ui-faint text-[11px]">Suggested from the old name — read it through and fix anything I couldn’t split.</p>
            )}
            {clean && (
                <p className="text-ui-faint text-[11px] break-words">Saves as: <span data-testid="rename-preview" className="font-mono text-ui-muted">{finalName}</span></p>
            )}
            {err && <p className="text-ui-danger text-xs">{err}</p>}
            <div className="flex gap-2">
                <button type="submit" disabled={busy || !changed} className="text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-[color:var(--tone)] hover:bg-[color:var(--tone-hover)] disabled:opacity-40 text-white transition-colors cursor-pointer">
                    {busy ? 'Saving…' : 'Save name'}
                </button>
                <button type="button" onClick={onCancel} disabled={busy} className="text-xs font-semibold px-3.5 py-1.5 rounded-lg border border-ui-line text-ui-muted hover:text-ui-ink hover:bg-ui-well transition-colors cursor-pointer">
                    Cancel
                </button>
            </div>
        </form>
    );
}

// Loads a file written by `php artisan activities:export` (e.g. made on the local site) into THIS
// account's library. Whatever owner the file came from, the activities land under whoever is signed in.
function ImportActivities({ onDone }) {
    const inputRef = useRef(null);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg]   = useState(null);   // { ok, text }

    async function pick(e) {
        const file = e.target.files?.[0];
        e.target.value = '';                  // so choosing the same file again still fires
        if (!file) return;
        setBusy(true); setMsg(null);
        try {
            let json;
            try { json = JSON.parse(await file.text()); }
            catch { throw new Error("That file isn't a Lesson Generator export (it isn't valid JSON)."); }
            const list = Array.isArray(json) ? json : json?.activities;
            if (!Array.isArray(list) || list.length === 0) throw new Error('That file has no activities in it.');

            const { data } = await axios.post('/api/activities/import', { activities: list });
            await onDone();
            setMsg({
                ok: true,
                text: data.imported === 0
                    ? `Nothing new — all ${data.skipped} were already in your library.`
                    : `Imported ${data.imported} ${data.imported === 1 ? 'activity' : 'activities'}${data.skipped ? ` (${data.skipped} already there)` : ''}.`,
            });
        } catch (err) {
            const first = Object.values(err.response?.data?.errors ?? {})[0]?.[0];
            setMsg({ ok: false, text: first ?? err.response?.data?.message ?? err.message ?? 'Could not import that file.' });
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="flex flex-col items-start sm:items-end gap-1.5">
            <input ref={inputRef} type="file" accept=".json,application/json" onChange={pick} className="hidden" aria-label="Choose an activities file to import" />
            <button
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="text-xs font-semibold px-3.5 py-2 rounded-lg border border-ui-line text-ui-ink hover:text-ui-ink hover:bg-ui-well disabled:opacity-40 transition-colors cursor-pointer"
            >
                {busy ? 'Importing…' : 'Import from file'}
            </button>
            {msg && <p className={`text-xs max-w-xs sm:text-right ${msg.ok ? 'text-ui-good' : 'text-ui-danger'}`}>{msg.text}</p>}
        </div>
    );
}

export default function LibraryPage() {
    const [activities, setActivities] = useState([]);
    const [folders, setFolders]       = useState([]);
    const [briefs, setBriefs]         = useState([]);
    const [typeFilter, setTypeFilter] = useState('all');
    const [folderFilter, setFolderFilter] = useState('all');
    const [trilhaFilter, setTrilhaFilter] = useState('all'); // 'all' | 'Lights' | 'Glow' | 'Radiant' | '__none__'
    const [lessonFilter, setLessonFilter] = useState('all'); // lesson number as string, or 'all'
    const [launched, setLaunched]     = useState(null);
    const [launchedId, setLaunchedId] = useState(null);
    const [launchedTrilha, setLaunchedTrilha] = useState(null);
    // An Aurora Business activity opens in the light theme, as it does from its lesson pack.
    useLightUi(Boolean(launched) && isLightCourse(launchedTrilha), toneOf(launchedTrilha));
    const [renamingId, setRenamingId] = useState(null);
    const [stageFilter, setStageFilter] = useState('all'); // a stage key, '__none__' (not tagged yet) or 'all'
    const [loading, setLoading]       = useState(true);
    const [error, setError]           = useState(null);

    useEffect(() => {
        Promise.all([
            axios.get('/api/activities'),
            axios.get('/api/folders'),
            axios.get('/api/trilha-briefs'),
        ])
            .then(([acts, fols, briefsRes]) => {
                setActivities(acts.data);
                setFolders(fols.data);
                setBriefs(briefsRes.data);
            })
            .catch(err => {
                setError(err.response?.data?.message ?? err.message ?? 'Failed to load activities');
            })
            .finally(() => setLoading(false));
    }, []);

    async function reloadLists() {
        const [acts, fols] = await Promise.all([axios.get('/api/activities'), axios.get('/api/folders')]);
        setActivities(acts.data);
        setFolders(fols.data);
    }

    async function handleSaveBrief(payload) {
        const { data } = await axios.put('/api/trilha-briefs', payload);
        setBriefs(prev => {
            const rest = prev.filter(b => !(b.trilha === data.trilha && b.trilha_lesson === data.trilha_lesson));
            return [...rest, data];
        });
    }

    function handleDelete(id) {
        if (!confirm('Delete this activity?')) return;
        axios.delete(`/api/activities/${id}`)
            .then(() => setActivities(prev => prev.filter(a => a.id !== id)))
            .catch(() => alert('Could not delete the activity. Please try again.'));
    }

    if (launched) {
        return (
            <ActivityRenderer
                content={launched}
                savedId={launchedId}
                name={activities.find(x => x.id === launchedId)?.name}
                onClose={() => setLaunched(null)}
                // Ticks and target edits save against this Library id; keep the local copy current too.
                onTargetsChange={targets => setActivities(prev => prev.map(x => (x.id === launchedId ? { ...x, content: { ...x.content, targets } } : x)))}
                onContentChange={content => setActivities(prev => prev.map(x => (x.id === launchedId ? { ...x, content } : x)))}
                // An activity derived from a Reading Text is a new, unsaved one — it must not inherit the reading's id.
                onDerive={derived => { setLaunched(derived); setLaunchedId(null); }}
            />
        );
    }

    const hasTrilhaActivities = activities.some(a => a.trilha);
    const typeCounts = activities.reduce((n, a) => ({ ...n, [a.type]: (n[a.type] ?? 0) + 1 }), {});

    function selectTrilha(t) {
        setTrilhaFilter(t);
        setLessonFilter('all');
    }

    const filtered = activities.filter(a => {
        if (typeFilter !== 'all' && a.type !== typeFilter) return false;
        if (folderFilter !== 'all') {
            if (folderFilter === '__none__') return !a.folder;
            if (a.folder !== folderFilter) return false;
        }
        if (trilhaFilter !== 'all') {
            if (trilhaFilter === '__none__') {
                if (a.trilha) return false;
            } else {
                if (a.trilha !== trilhaFilter) return false;
                if (lessonFilter !== 'all' && String(a.trilha_lesson) !== lessonFilter) return false;
            }
        }
        if (stageFilter !== 'all') {
            if (stageFilter === '__none__' ? a.stage : a.stage !== stageFilter) return false;
        }
        return true;
    });

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-display ui-shell-text text-3xl font-bold text-ui-ink">Activity Library</h2>
                    <p className="ui-shell-text text-ui-muted mt-1 text-sm">Your saved activities — relaunch them any time.</p>
                </div>
                <ImportActivities onDone={reloadLists} />
            </div>

            {/* Type filter — a dropdown of only the types this library actually holds (it used to be a row of
                ~30 buttons for every type, which crowded the top of the page). */}
            <div className="flex items-center gap-2">
                <label htmlFor="type-filter" className="text-ui-faint text-xs">Type:</label>
                <select
                    id="type-filter"
                    value={typeFilter}
                    onChange={e => setTypeFilter(e.target.value)}
                    className="ui-chip text-ui-ink text-sm rounded-lg px-3 py-1.5 border cursor-pointer"
                >
                    <option value="all" className="text-black bg-white">{loading ? 'All types' : `All types (${activities.length})`}</option>
                    {TYPE_FILTERS.filter(f => f !== 'all' && typeCounts[f]).map(f => (
                        <option key={f} value={f} className="text-black bg-white">{TYPE_LABELS[f] ?? f} ({typeCounts[f]})</option>
                    ))}
                </select>
            </div>

            {/* Trilha filter — only shown once at least one trilha activity has been saved */}
            {hasTrilhaActivities && (
                <div className="flex flex-wrap gap-2 border-t border-ui-line pt-4">
                    <span className="text-ui-faint text-xs self-center mr-1">Trilha:</span>
                    <button onClick={() => selectTrilha('all')} className={filterBtnCls(trilhaFilter === 'all')}>
                        All
                    </button>
                    {TRILHA_NAMES.map(t => (
                        <button key={t} onClick={() => selectTrilha(t)} className={filterBtnCls(trilhaFilter === t)}>
                            {TRILHAS[t].label}
                        </button>
                    ))}
                    <button onClick={() => selectTrilha('__none__')} className={filterBtnCls(trilhaFilter === '__none__')}>
                        One-off
                    </button>
                </div>
            )}

            {/* Coverage grid — which of the trilha's lessons already have each of the 5 baseline activities */}
            {trilhaFilter !== 'all' && trilhaFilter !== '__none__' && (
                <TrilhaCoverageGrid
                    trilhaName={trilhaFilter}
                    activities={activities}
                    lessonFilter={lessonFilter}
                    onSelectLesson={setLessonFilter}
                    briefs={briefs}
                    onSaveBrief={handleSaveBrief}
                />
            )}

            {/* Stage filter — for tagging a trilha's activities with their lesson-pack stage */}
            {trilhaFilter !== 'all' && trilhaFilter !== '__none__' && (
                <div className="flex flex-wrap gap-2 border-t border-ui-line pt-4">
                    <span className="text-ui-faint text-xs self-center mr-1">Stage:</span>
                    <button onClick={() => setStageFilter('all')} className={filterBtnCls(stageFilter === 'all')}>
                        All
                    </button>
                    {STAGES.map(s => (
                        <button key={s.key} onClick={() => setStageFilter(s.key)} className={filterBtnCls(stageFilter === s.key)}>
                            {s.label}
                        </button>
                    ))}
                    <button onClick={() => setStageFilter('__none__')} className={filterBtnCls(stageFilter === '__none__')}>
                        Not set ({activities.filter(a => a.trilha === trilhaFilter && !a.stage).length})
                    </button>
                </div>
            )}

            {/* Folder filter — only shown if there are any folders */}
            {folders.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-ui-line pt-4">
                    <span className="text-ui-faint text-xs self-center mr-1">Folder:</span>
                    <button onClick={() => setFolderFilter('all')} className={filterBtnCls(folderFilter === 'all')}>
                        All
                    </button>
                    {folders.map(f => (
                        <button key={f} onClick={() => setFolderFilter(f)} className={filterBtnCls(folderFilter === f)}>
                            {f}
                        </button>
                    ))}
                    <button onClick={() => setFolderFilter('__none__')} className={filterBtnCls(folderFilter === '__none__')}>
                        No folder
                    </button>
                </div>
            )}

            {loading && (
                <div className="flex justify-center py-12">
                    <Spinner message="Loading activities…" color="text-ui-muted" textColor="text-ui-faint" />
                </div>
            )}

            {error && (
                <div className="rounded-xl bg-ui-danger-bg border border-ui-danger-line backdrop-blur-md px-4 py-3 text-sm text-ui-danger">
                    {error}
                </div>
            )}

            {!loading && !error && filtered.length === 0 && (
                <div className="ui-shell-text text-center py-20 text-ui-muted">
                    <p className="text-lg">No saved activities yet.</p>
                    <p className="text-sm mt-1">Generate an activity and click Save to add it here.</p>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filtered.map(a => (
                    <div
                        key={a.id}
                        className="ui-card ui-chip-hover border rounded-2xl p-5 flex flex-col gap-3 transition-colors"
                    >
                        <div className="flex items-start justify-between gap-2">
                            {renamingId === a.id
                                ? <RenameActivity
                                    activity={a}
                                    onCancel={() => setRenamingId(null)}
                                    onSaved={updated => {
                                        setActivities(prev => prev.map(x => (x.id === updated.id ? { ...x, name: updated.name } : x)));
                                        setRenamingId(null);
                                    }}
                                  />
                                : <h3 className="font-display text-xl font-bold text-ui-ink leading-snug min-w-0 break-words">{a.name}</h3>}
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${TYPE_COLORS[a.type]}`}>
                                {TYPE_LABELS[a.type]}
                            </span>
                        </div>

                        {(a.trilha || a.book || a.lesson) && (
                            <div className="flex gap-2 flex-wrap">
                                {a.trilha && (
                                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${TRILHAS[a.trilha]?.badge ?? 'bg-ui-well'}`}>
                                        {TRILHAS[a.trilha]?.label ?? a.trilha}{a.trilha_lesson ? ` · L${String(a.trilha_lesson).padStart(2, '0')}${a.trilha_part ?? ''}` : ''}
                                    </span>
                                )}
                                {a.book && (
                                    <span className="text-xs bg-ui-well text-ui-ink px-2.5 py-1 rounded-full border border-ui-line">
                                        {a.book}
                                    </span>
                                )}
                                {a.lesson && (
                                    <span className="text-xs bg-ui-well text-ui-ink px-2.5 py-1 rounded-full border border-ui-line">
                                        {a.lesson}
                                    </span>
                                )}
                            </div>
                        )}

                        {a.trilha && a.student_visible === false && (
                            <p className="text-xs text-amber-200">Hidden from students — approve it in its lesson pack.</p>
                        )}

                        {a.trilha && (
                            <StageSelect
                                activity={a}
                                onSaved={updated => setActivities(prev => prev.map(x => (x.id === updated.id ? { ...x, stage: updated.stage } : x)))}
                            />
                        )}

                        {a.folder && (
                            <p className="text-xs text-ui-muted">📁 {a.folder}</p>
                        )}

                        {a.built_by && (
                            <p className="text-xs text-ui-muted">👤 Built by {a.built_by}</p>
                        )}

                        <p className="text-xs text-ui-muted mt-auto">
                            {new Date(a.created_at).toLocaleDateString('en-GB', {
                                day: 'numeric', month: 'short', year: 'numeric',
                            })}
                        </p>

                        <div className="flex gap-2 pt-1">
                            <button
                                onClick={() => { setLaunched(a.content); setLaunchedId(a.id); setLaunchedTrilha(a.trilha); }}
                                className="flex-1 bg-[color:var(--tone-soft)] hover:bg-[color:var(--tone)] text-[color:var(--tone-ink)] hover:text-white border border-[color:var(--glow-line)] text-sm font-semibold py-2.5 rounded-xl transition-colors cursor-pointer border border-[color:var(--tone)]"
                            >
                                Launch
                            </button>
                            <button
                                onClick={() => setRenamingId(id => (id === a.id ? null : a.id))}
                                className="bg-ui-well hover:bg-ui-well text-ui-muted hover:text-ui-ink text-sm px-3 py-2.5 rounded-xl transition-colors cursor-pointer border border-ui-line"
                            >
                                Rename
                            </button>
                            <button
                                onClick={() => handleDelete(a.id)}
                                className="bg-ui-well hover:bg-red-600 text-ui-muted hover:text-white text-sm px-3 py-2.5 rounded-xl transition-colors cursor-pointer border border-ui-line"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
