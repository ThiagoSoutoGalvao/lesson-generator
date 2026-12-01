import { useEffect, useState } from 'react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';
import { TRILHA_NAMES, TRILHAS } from '@/lib/trilhas';
import { relativeTime } from '@/lib/time';
import { activityMeta } from '@/student/lib/activityMeta';
import { IS_LOCAL } from '@/components/EnvBadge';

const inputCls = 'w-full bg-ui-well border border-ui-line rounded-xl px-3.5 py-2.5 text-sm text-ui-ink placeholder-ui-faint focus:outline-none focus:ring-2 focus:ring-[#fc6840]';

// Same edge-stripping the server applies (App\Support\Credentials): whitespace, Unicode spaces
// and zero-width characters — so the hand-over card shows the password that was really saved.
const cleanSecret = s => s.replace(/^[\s\p{Z}​-‍⁠﻿]+|[\s\p{Z}​-‍⁠﻿]+$/gu, '');

// Fields whose text a phone keyboard or browser must not "help" with. Also tells password-manager
// extensions (1Password, LastPass, Bitwarden, Dashlane) to leave this field alone — it isn't the
// teacher's own password, it's one they're setting for someone else, and those extensions grabbing
// it (auto-filling their own suggestion, or eating keystrokes while their icon is focused) is exactly
// what made typing — and deleting — unreliable here.
const plainText = {
    autoComplete: 'off', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false,
    'data-1p-ignore': 'true', 'data-lpignore': 'true', 'data-bwignore': 'true', 'data-form-type': 'other',
};

const EyeIcon = ({ off }) => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {off
            ? <><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-5 0-9.27-3.11-11-8 .74-2.06 2.03-3.89 3.68-5.27M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.11 11 8a13.16 13.16 0 0 1-1.67 2.94M14.12 14.12a3 3 0 1 1-4.24-4.24" /><path d="M1 1l22 22" /></>
            : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" /><circle cx="12" cy="12" r="3" /></>}
    </svg>
);

// Masked by default (a screen-share or a glance over the shoulder shouldn't show it), one click reveals
// it — the "show password" a teacher needs to check they typed it right, without it being on by default.
function PasswordField({ value, onChange, placeholder, autoFocus }) {
    const [shown, setShown] = useState(false);
    return (
        <div className="relative flex-1 min-w-[12rem]">
            <input
                className={`${inputCls} pr-9`}
                type={shown ? 'text' : 'password'}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                minLength={8}
                required
                autoFocus={autoFocus}
                {...plainText}
            />
            <button
                type="button"
                onClick={() => setShown(s => !s)}
                aria-label={shown ? 'Hide password' : 'Show password'}
                title={shown ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ui-faint hover:text-ui-ink transition-colors cursor-pointer"
            >
                <EyeIcon off={shown} />
            </button>
        </div>
    );
}

// One value + its own "copy just this" button. Relying on a teacher (or student) to manually select
// the password text was the actual problem — a browser recognises an email or a URL as one tappable
// unit, but a plain string like a password doesn't get that treatment, so a tap/click-drag grabs only
// part of it. A dedicated button removes selection from the picture entirely.
function CopyRow({ label, value, mono }) {
    const [copied, setCopied] = useState(false);

    async function copy() {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch { /* clipboard blocked — the value is still on screen to select by hand */ }
    }

    return (
        <>
            <dt className="text-ui-faint self-center">{label}</dt>
            <dd className="flex items-center gap-2 min-w-0">
                <span className={`min-w-0 break-all ${mono ? 'font-mono' : ''}`}>{value}</span>
                <button
                    type="button"
                    onClick={copy}
                    className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-md border border-ui-line text-ui-muted hover:text-ui-ink hover:bg-ui-well transition-colors cursor-pointer"
                >
                    {copied ? 'Copied ✓' : 'Copy'}
                </button>
            </dd>
        </>
    );
}

function Handover({ info, onClose }) {
    const [copied, setCopied] = useState(false);
    const loginUrl = `${window.location.origin}/login`;

    async function copy() {
        try {
            await navigator.clipboard.writeText(`Login: ${loginUrl}\nEmail: ${info.email}\nPassword: ${info.password}`);
            setCopied(true);
        } catch { /* clipboard blocked — the details are on screen to copy by hand */ }
    }

    return (
        <div className="rounded-2xl border border-ui-good-line bg-ui-good-bg p-4 flex flex-col gap-2">
            <p className="text-ui-good text-sm font-display font-semibold">{info.heading}</p>
            <dl className="text-sm text-ui-ink grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
                <CopyRow label="Login" value={loginUrl} />
                <CopyRow label="Email" value={info.email} />
                <CopyRow label="Password" value={info.password} mono />
            </dl>
            {IS_LOCAL && (
                <p className="text-ui-warn text-xs font-semibold">
                    ⚠ You are on your LOCAL test site. This account does not exist on the live site — a student can't use it. Create it on the Railway address instead.
                </p>
            )}
            <p className="text-ui-faint text-xs">This is exactly what was saved — no spaces before or after. It won't be shown again.</p>
            <div className="flex gap-2">
                <button onClick={copy} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[color:var(--tone)] hover:bg-[color:var(--tone-hover)] text-white transition-colors cursor-pointer">
                    {copied ? 'Copied ✓' : 'Copy details'}
                </button>
                <button onClick={onClose} className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-ui-line text-ui-muted hover:text-ui-ink hover:bg-ui-well transition-colors cursor-pointer">
                    Done
                </button>
            </div>
        </div>
    );
}

function NewStudentForm({ onCreated }) {
    // From the Placement tab's "Create student account" (2026-12-01): ?new=1&name=…&trilha=…&placement=<result id>
    const [params, setParams]     = useSearchParams();
    const placementId             = params.get('new') === '1' ? params.get('placement') : null;
    const [name, setName]         = useState(placementId ? (params.get('name') ?? '') : '');
    const [email, setEmail]       = useState('');
    const [trilha, setTrilha]     = useState(placementId && TRILHAS[params.get('trilha')] ? params.get('trilha') : 'Lights');
    const [password, setPassword] = useState('');
    const [busy, setBusy]         = useState(false);
    const [err, setErr]           = useState('');
    const [handover, setHandover] = useState(null);

    async function submit(e) {
        e.preventDefault();
        setBusy(true); setErr(''); setHandover(null);
        try {
            const { data } = await axios.post('/api/students', { name, email, trilha, password });
            onCreated(data);
            if (placementId) {
                axios.patch(`/api/placement-results/${placementId}`, { student_id: data.id }).catch(() => {});
                setParams({}, { replace: true });
            }
            setHandover({ heading: `${data.name} is ready to log in`, email: data.email, password: cleanSecret(password) });
            setName(''); setEmail(''); setPassword(''); setTrilha('Lights');
        } catch (e2) {
            setErr(e2.response?.data?.message ?? Object.values(e2.response?.data?.errors ?? {})[0]?.[0] ?? 'Could not create the student.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="flex flex-col gap-3">
            <form onSubmit={submit} className="ui-card border rounded-2xl p-5 flex flex-col gap-3">
                <h3 className="font-display text-ui-ink font-bold text-sm">New student</h3>
                {placementId && <p className="text-ui-accent text-xs" data-testid="from-placement">From the placement test: check the name, add their email and a password.</p>}
                <div className="grid sm:grid-cols-2 gap-3">
                    <input className={inputCls} placeholder="Full name" value={name} onChange={e => setName(e.target.value)} required />
                    <input className={inputCls} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required {...plainText} />
                    <select className={`${inputCls} cursor-pointer`} value={trilha} onChange={e => setTrilha(e.target.value)}>
                        {TRILHA_NAMES.map(t => <option key={t} value={t} className="bg-white text-[#271D62]">{TRILHAS[t].label}</option>)}
                    </select>
                    <PasswordField placeholder="Password (min 8 chars)" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                {err && <p className="text-ui-danger text-xs">{err}</p>}
                <button disabled={busy} className="self-start bg-[color:var(--tone)]/80 hover:bg-[color:var(--tone)] disabled:opacity-40 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer">
                    {busy ? 'Creating…' : 'Create student'}
                </button>
                <p className="text-ui-faint text-xs">You set the password and hand it over. The student logs in at the same page you do.</p>
            </form>
            {handover && <Handover info={handover} onClose={() => setHandover(null)} />}
        </div>
    );
}

function ProgressScoreBadge({ item }) {
    const hasScore = item.score != null && item.max_score;
    return (
        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-ui-good-bg text-ui-good px-2 py-0.5 text-[11px] font-display font-bold">
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2"><path d="M5 13l4 4L19 7" /></svg>
            {hasScore && `${item.score}/${item.max_score}`}
        </span>
    );
}

// Fetched lazily — only when a teacher actually expands a student's row, so
// the page doesn't fire N progress queries just to render the student list.
function StudentProgressPanel({ studentId }) {
    const [data, setData]   = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        let alive = true;
        axios.get(`/api/students/${studentId}/progress`)
            .then(({ data }) => { if (alive) setData(data); })
            .catch(() => { if (alive) setError('Could not load progress.'); });
        return () => { alive = false; };
    }, [studentId]);

    if (error) return <p className="text-ui-danger text-xs px-1">{error}</p>;
    if (!data) return <p className="text-ui-faint text-xs px-1">Loading…</p>;

    const pct = data.activities_total > 0 ? Math.round((data.activities_done / data.activities_total) * 100) : 0;

    // Every lesson the trilha actually has (not just every *existing* activity)
    // must be fully done — same rule as the student's own Progress page, so the
    // two sides never disagree about what "complete" means.
    const lessonsTotal = TRILHAS[data.trilha]?.lessons ?? 0;
    const allLessonsDone = lessonsTotal > 0 && Array.from({ length: lessonsTotal }, (_, i) => i + 1)
        .every(n => {
            const l = data.lessons.find(x => x.lesson === n);
            return l && l.total > 0 && l.done === l.total;
        });

    return (
        <div className="flex flex-col gap-4">
            {allLessonsDone && (
                <p className="text-sm font-display font-semibold text-ui-accent">
                    🎉 Every lesson complete — consider moving them to the next trilha (dropdown above).
                </p>
            )}
            <div className="flex items-center gap-4">
                <p className="font-display font-bold text-ui-ink text-lg shrink-0">
                    {data.activities_done}<span className="text-ui-faint text-sm">/{data.activities_total} done</span>
                </p>
                <div className="h-1.5 flex-1 bg-ui-well rounded-full overflow-hidden">
                    <div className="h-full bg-[color:var(--tone)] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-ui-faint text-xs shrink-0">{pct}%</p>
            </div>

            {data.lessons.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {data.lessons.map(l => (
                        <span
                            key={l.lesson}
                            title={`Lesson ${l.lesson}: ${l.done}/${l.total}`}
                            className={`text-[11px] font-display font-bold rounded-lg px-2 py-1 ${
                                l.done === l.total ? 'bg-ui-good-bg text-ui-good' : 'bg-ui-well text-ui-muted'
                            }`}
                        >
                            L{l.lesson} · {l.done}/{l.total}
                        </span>
                    ))}
                </div>
            )}

            {data.recent.length === 0 ? (
                <p className="text-ui-faint text-xs">No activities completed yet.</p>
            ) : (
                <div className="flex flex-col gap-1.5">
                    {data.recent.slice(0, 8).map(item => {
                        const meta = activityMeta(item.type);
                        return (
                            <div key={item.id} className="flex items-center gap-2.5 bg-ui-well rounded-xl px-3 py-2">
                                <span className="shrink-0 text-sm">{meta.icon}</span>
                                <span className="flex-1 min-w-0 text-ui-ink text-xs truncate">{item.name}</span>
                                <span className="text-ui-faint text-[11px] shrink-0">{relativeTime(item.completed_at)}</span>
                                <ProgressScoreBadge item={item} />
                            </div>
                        );
                    })}
                </div>
            )}

            {data.speaking?.length > 0 && (
                <div className="flex flex-col gap-1.5" aria-label="Speaking in class">
                    <p className="font-display font-semibold text-[11px] tracking-wide uppercase text-ui-faint mt-1">Speaking in class — “Use it!” ticks</p>
                    {data.speaking.slice(0, 8).map(item => {
                        const meta = activityMeta(item.type);
                        const used = item.targets.filter(t => t.used).map(t => t.label);
                        return (
                            <div key={item.id} className="flex items-start gap-2.5 bg-ui-well rounded-xl px-3 py-2">
                                <span className="shrink-0 text-sm">{meta.icon}</span>
                                <span className="flex-1 min-w-0">
                                    <span className="block text-ui-ink text-xs truncate">{item.name}</span>
                                    {used.length > 0 && <span className="block text-ui-good text-[11px] mt-0.5">✓ {used.join(' · ')}</span>}
                                </span>
                                <span className="text-ui-faint text-[11px] shrink-0">{relativeTime(item.completed_at)}</span>
                                <span className="text-[11px] font-display font-bold rounded-lg px-2 py-0.5 shrink-0 bg-ui-good-bg text-ui-good">{item.used}/{item.total} used</span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// Assigned activities for one student (Aurora Homework Phase H2) — deliberately
// its own panel, not folded into StudentProgressPanel above: trilha progress is
// "how they're doing on the shared curriculum," homework is "stuff I personally
// handed them," and mixing the two lists would blur that distinction for the
// teacher exactly the way we're avoiding on the student side too.
function HomeworkPanel({ studentId }) {
    const [homework, setHomework] = useState(null);
    const [error, setError]       = useState(null);
    const [library, setLibrary]   = useState(null);
    const [activityId, setActivityId] = useState('');
    const [note, setNote]         = useState('');
    const [busy, setBusy]         = useState(false);
    const [assignErr, setAssignErr] = useState('');

    useEffect(() => {
        let alive = true;
        axios.get(`/api/students/${studentId}/assignments`)
            .then(({ data }) => { if (alive) setHomework(data.homework); })
            .catch(() => { if (alive) setError('Could not load homework.'); });
        axios.get('/api/activities')
            .then(({ data }) => { if (alive) setLibrary(data); })
            .catch(() => {});
        return () => { alive = false; };
    }, [studentId]);

    async function assign(e) {
        e.preventDefault();
        if (!activityId) return;
        setBusy(true); setAssignErr('');
        try {
            const { data } = await axios.post(`/api/students/${studentId}/assignments`, {
                activity_id: Number(activityId),
                note: note || null,
            });
            const activity = library.find(a => a.id === Number(activityId));
            setHomework(prev => [
                { id: data.id, activity_id: activity.id, name: activity.name, type: activity.type, note: data.note, done: false },
                ...(prev ?? []).filter(h => h.activity_id !== activity.id),
            ]);
            setActivityId(''); setNote('');
        } catch {
            setAssignErr('Could not assign that activity.');
        } finally {
            setBusy(false);
        }
    }

    async function unassign(assignmentId) {
        setHomework(prev => prev.filter(h => h.id !== assignmentId));
        axios.delete(`/api/students/${studentId}/assignments/${assignmentId}`).catch(() => {});
    }

    // Grouped by folder — a teacher building a per-student folder (e.g. the way "Ketlin" was set
    // up) can find everything in it here instead of hunting through every activity by name.
    // Un-foldered activities are listed first, under no group.
    const grouped = [];
    for (const a of library ?? []) {
        const key = a.folder || '';
        let g = grouped.find(g => g.folder === key);
        if (!g) { g = { folder: key, items: [] }; grouped.push(g); }
        g.items.push(a);
    }
    grouped.sort((a, b) => (a.folder === '' ? -1 : b.folder === '' ? 1 : a.folder.localeCompare(b.folder)));

    return (
        <div className="flex flex-col gap-4">
            <form onSubmit={assign} className="flex flex-col sm:flex-row gap-2">
                <select
                    value={activityId}
                    onChange={e => setActivityId(e.target.value)}
                    className="flex-1 min-w-0 bg-ui-well border border-ui-line text-ui-ink text-xs rounded-lg px-2.5 py-2 cursor-pointer"
                >
                    <option value="" className="bg-white text-[#271D62]">
                        {library === null ? 'Loading your library…' : 'Choose an activity to assign…'}
                    </option>
                    {grouped.map(g => g.folder
                        ? (
                            <optgroup key={g.folder} label={`📁 ${g.folder}`} className="bg-white text-[#271D62] text-ui-muted">
                                {g.items.map(a => <option key={a.id} value={a.id} className="bg-white text-[#271D62]">{a.name}</option>)}
                            </optgroup>
                        )
                        : g.items.map(a => <option key={a.id} value={a.id} className="bg-white text-[#271D62]">{a.name}</option>))}
                </select>
                <input
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    placeholder="Note (optional)"
                    maxLength={255}
                    className="sm:w-40 bg-ui-well border border-ui-line text-ui-ink text-xs rounded-lg px-2.5 py-2 placeholder-ui-faint"
                />
                <button
                    disabled={busy || !activityId}
                    className="text-xs font-semibold px-3 py-2 rounded-lg bg-[color:var(--tone)] hover:bg-[color:var(--tone-hover)] disabled:opacity-40 text-white transition-colors cursor-pointer shrink-0"
                >
                    Assign
                </button>
            </form>
            {assignErr && <p className="text-ui-danger text-xs">{assignErr}</p>}

            {error && <p className="text-ui-danger text-xs px-1">{error}</p>}
            {!error && homework === null && <p className="text-ui-faint text-xs px-1">Loading…</p>}
            {homework?.length === 0 && <p className="text-ui-faint text-xs">Nothing assigned yet.</p>}
            {homework?.length > 0 && (
                <div className="flex flex-col gap-1.5">
                    {homework.map(item => {
                        const meta = activityMeta(item.type);
                        return (
                            <div key={item.id} className="flex items-center gap-2.5 bg-ui-well rounded-xl px-3 py-2">
                                <span className="shrink-0 text-sm">{meta.icon}</span>
                                <span className="flex-1 min-w-0">
                                    <span className="block text-ui-ink text-xs truncate">{item.name}</span>
                                    {item.note && <span className="block text-ui-faint text-[11px] truncate mt-0.5">{item.note}</span>}
                                </span>
                                <span className={`shrink-0 text-[11px] font-display font-bold rounded-full px-2 py-0.5 ${
                                    item.done ? 'bg-ui-good-bg text-ui-good' : 'bg-ui-well text-ui-faint'
                                }`}>
                                    {item.done ? 'Done' : 'Not done'}
                                </span>
                                <button
                                    onClick={() => unassign(item.id)}
                                    className="shrink-0 text-ui-faint hover:text-ui-danger text-xs transition-colors cursor-pointer"
                                    title="Unassign"
                                >
                                    ✕
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// Cambridge Writing exam mode (2026-11-28): what the student handed in, to read and correct together in class.
// Read-only and never marked by AI — the teacher's call.
function WritingPanel({ studentId }) {
    const [items, setItems] = useState(null);
    const [error, setError] = useState('');
    const [open, setOpen] = useState(null);
    useEffect(() => {
        let alive = true;
        axios.get(`/api/students/${studentId}/writing`)
            .then(({ data }) => { if (alive) setItems(data.writing ?? []); })
            .catch(() => { if (alive) setError('Could not load the writing.'); });
        return () => { alive = false; };
    }, [studentId]);
    const mins = s => (s == null ? '' : `${Math.floor(s / 60)} min`);
    if (error) return <p className="text-ui-faint text-sm">{error}</p>;
    if (!items) return <p className="text-ui-faint text-sm">Loading…</p>;
    if (items.length === 0) return <p className="text-ui-faint text-sm">Nothing handed in yet. Practice → Cambridge → Writing → Exam mode.</p>;
    return (
        <ul className="flex flex-col gap-2" data-testid="writing-list">
            {items.map(w => (
                <li key={w.id} className="rounded-xl bg-ui-well border border-ui-line">
                    <button type="button" onClick={() => setOpen(open === w.id ? null : w.id)} className="w-full text-left px-3 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ui-ink cursor-pointer">
                        <span className="font-semibold">{new Date(w.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                        <span className="text-ui-muted">{w.parts.map(p => `${p.genre} ${p.words}w`).join(' · ')}</span>
                        <span className="text-ui-faint">{mins(w.seconds_used)}{w.timed_out ? ' · time ran out' : ''}</span>
                        <span className="ml-auto text-ui-faint">{open === w.id ? 'Hide' : 'Read'}</span>
                    </button>
                    {open === w.id && (
                        <div className="px-3 pb-3 flex flex-col gap-3">
                            {w.parts.map(p => (
                                <div key={p.part} className="rounded-lg bg-white text-[#1c1540] px-4 py-3" data-testid="writing-part">
                                    <p className="text-xs font-bold uppercase tracking-wide text-[color:var(--tone-ink)]">Part {p.part} · {p.genre} · {p.words} words</p>
                                    <details className="mt-1"><summary className="text-xs text-[#4A5163] cursor-pointer">The task</summary><p className="text-sm text-[#4A5163] whitespace-pre-line mt-1">{p.prompt}</p></details>
                                    <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[15px]">{p.text || '(nothing written)'}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </li>
            ))}
        </ul>
    );
}

function StudentRow({ s, onChange, onRemoved }) {
    const [busy, setBusy]       = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [resetErr, setResetErr] = useState('');
    const [handover, setHandover] = useState(null);
    const [confirmingRemove, setConfirmingRemove] = useState(false);
    const [removeErr, setRemoveErr] = useState('');

    async function remove() {
        setBusy(true); setRemoveErr('');
        try {
            await axios.delete(`/api/students/${s.id}`);
            onRemoved(s.id);
        } catch (e2) {
            setRemoveErr(e2.response?.data?.message ?? 'Could not remove the student.');
            setBusy(false);
        }
    }

    async function patch(payload) {
        setBusy(true);
        try {
            const { data } = await axios.patch(`/api/students/${s.id}`, payload);
            onChange(data);
        } finally {
            setBusy(false);
        }
    }

    async function resetPassword(e) {
        e.preventDefault();
        setResetErr('');
        try {
            await patch({ password: newPassword });
            setHandover({ heading: `New password saved for ${s.name}`, email: s.email, password: cleanSecret(newPassword) });
            setResetting(false); setNewPassword('');
        } catch (e2) {
            setResetErr(Object.values(e2.response?.data?.errors ?? {})[0]?.[0] ?? e2.response?.data?.message ?? 'Could not change the password.');
        }
    }

    return (
        <div className={`ui-card border rounded-2xl overflow-hidden ${s.is_active ? '' : 'opacity-55'}`}>
            <div className="p-4 flex flex-wrap items-center gap-3">
                {/* Its own full-width line: with five buttons on the row a flex-1 name shrank to a couple of letters. */}
                <div className="min-w-0 basis-full">
                    <p className="font-display font-semibold text-ui-ink text-sm break-words">{s.name}</p>
                    {/* wraps instead of "…": the email is exactly what the student has to type, so show all of it */}
                    <p className="text-ui-faint text-xs break-all">{s.email}</p>
                </div>
                <select
                    value={s.trilha}
                    disabled={busy}
                    onChange={e => patch({ trilha: e.target.value })}
                    className="bg-ui-well border border-ui-line text-ui-ink text-xs rounded-lg px-2 py-1.5 cursor-pointer"
                >
                    {TRILHA_NAMES.map(t => <option key={t} value={t} className="bg-white text-[#271D62]">{TRILHAS[t].label}</option>)}
                </select>
                {/* Aurora Business: the student app opens lessons up to this one (normally moved with "Mark 4B as
                    taught" on the lesson page; set here to fix one student or go back). */}
                {TRILHAS[s.trilha] && (   /* every course since 2026-12-01 */
                    <label className="flex items-center gap-1.5 text-ui-muted text-xs">
                        Taught up to
                        <select
                            value={`${s.taught_lesson ?? 1}${s.taught_part ?? 'A'}`}
                            disabled={busy}
                            onChange={e => patch({ taught: e.target.value })}
                            aria-label="Taught up to"
                            className="bg-ui-well border border-ui-line text-ui-ink text-xs rounded-lg px-2 py-1.5 cursor-pointer"
                        >
                            {Array.from({ length: TRILHAS[s.trilha].lessons }, (_, i) => i + 1).flatMap(n =>
                                (TRILHAS[s.trilha].parts ?? ['A']).map(p => <option key={`${n}${p}`} value={`${n}${p}`} className="bg-white text-[#271D62]">{n}{p}</option>))}
                        </select>
                    </label>
                )}
                <button
                    onClick={() => setExpanded(e => !e)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-ui-line text-ui-muted hover:text-ui-ink hover:bg-ui-well transition-colors cursor-pointer"
                >
                    {expanded ? 'Hide progress & homework' : 'Progress & Homework'}
                </button>
                <button
                    disabled={busy}
                    onClick={() => patch({ is_active: !s.is_active })}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-ui-line text-ui-muted hover:text-ui-ink hover:bg-ui-well transition-colors cursor-pointer"
                >
                    {s.is_active ? 'Deactivate' : 'Reactivate'}
                </button>
                <button
                    disabled={busy}
                    onClick={() => { setResetting(r => !r); setResetErr(''); setHandover(null); }}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-ui-line text-ui-muted hover:text-ui-ink hover:bg-ui-well transition-colors cursor-pointer"
                >
                    Reset password
                </button>
                <button
                    disabled={busy}
                    onClick={() => { setConfirmingRemove(c => !c); setRemoveErr(''); }}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-ui-danger-line text-ui-danger hover:text-ui-danger hover:bg-ui-danger-bg transition-colors cursor-pointer"
                >
                    Remove
                </button>
            </div>
            {confirmingRemove && (
                <div className="border-t border-ui-danger-line bg-ui-danger-bg px-4 py-3 flex flex-col gap-2">
                    <p className="text-ui-danger text-xs leading-relaxed">
                        Remove <strong>{s.name}</strong> for good? Their login, progress and assigned homework are deleted and this can't be undone.
                        Your activities are not touched. (To just pause the login and keep the history, use <em>Deactivate</em>.)
                    </p>
                    <div className="flex gap-2">
                        <button disabled={busy} onClick={remove} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white transition-colors cursor-pointer">
                            {busy ? 'Removing…' : 'Yes, remove'}
                        </button>
                        <button disabled={busy} onClick={() => setConfirmingRemove(false)} className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-ui-line text-ui-muted hover:text-ui-ink hover:bg-ui-well transition-colors cursor-pointer">
                            Cancel
                        </button>
                    </div>
                    {removeErr && <p className="text-ui-danger text-xs">{removeErr}</p>}
                </div>
            )}
            {resetting && (
                <form onSubmit={resetPassword} className="border-t border-ui-line bg-ui-well px-4 py-3 flex flex-col gap-2">
                    <div className="flex flex-wrap gap-2">
                        <PasswordField placeholder="New password (min 8 chars)" value={newPassword} onChange={e => setNewPassword(e.target.value)} autoFocus />
                        <button disabled={busy} className="text-xs font-semibold px-4 py-2 rounded-lg bg-[color:var(--tone)] hover:bg-[color:var(--tone-hover)] disabled:opacity-40 text-white transition-colors cursor-pointer">
                            Save password
                        </button>
                    </div>
                    {resetErr && <p className="text-ui-danger text-xs">{resetErr}</p>}
                </form>
            )}
            {handover && (
                <div className="border-t border-ui-line bg-ui-well px-4 py-3">
                    <Handover info={handover} onClose={() => setHandover(null)} />
                </div>
            )}
            {expanded && (
                <div className="border-t border-ui-line bg-ui-well px-4 py-4 flex flex-col gap-5">
                    <div>
                        <p className="font-display font-semibold text-[11px] tracking-wide uppercase text-ui-faint mb-2.5">Trilha progress</p>
                        <StudentProgressPanel studentId={s.id} />
                    </div>
                    <div className="border-t border-ui-line pt-4">
                        <p className="font-display font-semibold text-[11px] tracking-wide uppercase text-ui-faint mb-2.5">Homework — assigned directly, outside the trilha</p>
                        <HomeworkPanel studentId={s.id} />
                    </div>
                    <div className="border-t border-ui-line pt-4">
                        <p className="font-display font-semibold text-[11px] tracking-wide uppercase text-ui-faint mb-2.5">Writing — handed in from Cambridge exam mode</p>
                        <WritingPanel studentId={s.id} />
                    </div>
                </div>
            )}
        </div>
    );
}

export default function StudentsPage() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading]   = useState(true);
    const [error, setError]       = useState(null);

    useEffect(() => {
        axios.get('/api/students')
            .then(({ data }) => setStudents(data))
            .catch(e => setError(e.response?.status === 403 ? 'Only teacher accounts can manage students.' : 'Failed to load students.'))
            .finally(() => setLoading(false));
    }, []);

    function upsert(s) {
        setStudents(prev => {
            const rest = prev.filter(p => p.id !== s.id);
            return [...rest, s].sort((a, b) => a.name.localeCompare(b.name));
        });
    }

    function removeStudent(id) {
        setStudents(prev => prev.filter(p => p.id !== id));
    }

    return (
        <div className="max-w-2xl mx-auto flex flex-col gap-6">
            <div>
                <h2 className="font-display ui-shell-text text-3xl font-bold text-ui-ink">Students</h2>
                <p className="ui-shell-text text-ui-muted mt-1 text-sm">
                    Create logins for your students and put each one on a trilha. They practise its activities from home.
                </p>
            </div>

            <NewStudentForm onCreated={upsert} />

            {loading && <p className="text-ui-faint text-sm">Loading…</p>}
            {error && <div className="rounded-xl bg-ui-danger-bg border border-ui-danger-line px-4 py-3 text-sm text-ui-danger">{error}</div>}

            {!loading && !error && (
                students.length === 0
                    ? <p className="ui-shell-text text-ui-muted text-sm">No students yet — create one above.</p>
                    : <div className="flex flex-col gap-2.5">
                        {students.map(s => <StudentRow key={s.id} s={s} onChange={upsert} onRemoved={removeStudent} />)}
                      </div>
            )}
        </div>
    );
}
