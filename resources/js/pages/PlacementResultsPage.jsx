import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useLightUi } from '@/lib/uiTheme';

// The Placement tab (2026-12-01): only on the Aurora shared login (window.__AURORA_PLACEMENT__). The public link to
// share, every result with its scores per level and kind, the email they wrote, the video-chat checklist and notes,
// and the decision: Confirm course / Create student account (opens the New student form on Students, filled in).

const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const KINDS = [['g', 'Grammar', 6], ['v', 'Vocabulary', 4], ['s', 'What to say', 3], ['r', 'Reading', 3]];
const CHECKS = ['Introduces themself and their job', 'Answers questions about their workday', 'Asks a question back', 'Follows when the teacher speaks at normal speed'];
const IN_APP = ['FirstSteps', 'EverydayBusiness', 'TakeTheLead'];   // Business Starter isn't a course in the app yet
const total = sc => sc ? Object.values(sc).reduce((a, b) => a + b, 0) : null;
const when = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function PlacementResultsPage() {
    useLightUi(true);
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [sel, setSel] = useState(null);
    const [copied, setCopied] = useState(false);
    const link = `${window.location.origin}/placement`;

    useEffect(() => {
        axios.get('/api/placement-results')
            .then(r => { setData(r.data); setSel(r.data.results[0]?.id ?? null); })
            .catch(e => setError(e.response?.status === 403 ? 'Placement results are on the Aurora shared login.' : 'Could not load the results.'));
    }, []);

    const replace = row => setData(d => ({ ...d, results: d.results.map(r => r.id === row.id ? row : r) }));
    const copy = () => navigator.clipboard?.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }, () => {});

    if (error) return <p className="text-[#B23A2E]">{error}</p>;
    if (!data) return <p className="text-[#6E625A]">Loading…</p>;
    const cur = data.results.find(r => r.id === sel);

    return (
        <div className="flex flex-col gap-4 text-[#2A2320]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="font-display text-2xl font-semibold">Placement</h1>
                <span className="text-sm text-[#6E625A]">{data.results.length} {data.results.length === 1 ? 'result' : 'results'}</span>
            </div>
            <div className="bg-white border border-[#E9E1D6] rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0"><b className="font-display">Placement test link</b><div className="text-[13px] text-[#6E625A]">Send it on WhatsApp or Instagram. No login needed.</div></div>
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <code className="bg-[#F7F2EC] border border-[#E9E1D6] rounded-lg px-2.5 py-1.5 text-[13px] break-all" data-testid="placement-link">{link}</code>
                    <button onClick={copy} className="border border-[#E9E1D6] rounded-lg px-3.5 py-1.5 font-semibold hover:bg-[#F7F2EC] cursor-pointer">{copied ? 'Copied' : 'Copy'}</button>
                    <a href="/placement" target="_blank" rel="noreferrer" className="text-[13px] text-[#B83E12] underline">Open it</a>
                </div>
            </div>

            {data.results.length === 0
                ? <div className="bg-white border border-[#E9E1D6] rounded-2xl p-6 text-[#6E625A]">No one has taken the test yet. Share the link above; results appear here.</div>
                : (
                    <div className="grid gap-4 min-[860px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start">
                        <div className="grid gap-2" role="list">
                            {data.results.map(r => (
                                <button key={r.id} role="listitem" onClick={() => setSel(r.id)} data-testid="placement-row"
                                    className={`text-left grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-1 bg-white border rounded-2xl px-3.5 py-3 cursor-pointer ${r.id === sel ? 'border-[#E0521F] shadow-[0_8px_24px_-16px_rgba(224,82,31,.6)]' : 'border-[#E9E1D6]'}`}>
                                    <b className="font-semibold truncate">{r.name}</b>
                                    <StatusPill r={r} courses={data.courses} />
                                    <small className="col-span-2 text-xs text-[#6E625A]">{[r.job, when(r.created_at), `suggested ${data.courses[r.suggested]}`].filter(Boolean).join(' · ')}</small>
                                </button>
                            ))}
                        </div>
                        {cur && <Detail key={cur.id} r={cur} data={data} onSaved={replace} onDeleted={id => { setData(d => ({ ...d, results: d.results.filter(x => x.id !== id) })); setSel(null); }} />}
                    </div>
                )}
        </div>
    );
}

function StatusPill({ r, courses }) {
    const [cls, label] = r.status === 'confirmed' ? ['bg-[#E6F3EA] text-[#2F7D4F]', `Confirmed: ${courses[r.course] ?? ''}`]
        : r.status === 'chat' ? ['bg-[#EEE8FB] text-[#5B3FA8]', 'Chat booked'] : ['bg-[#FBF1DA] text-[#9A6A00]', 'Book the chat'];
    return <span className={`self-start text-[11px] font-semibold rounded-full px-2.5 py-0.5 whitespace-nowrap ${cls}`}>{label}</span>;
}

function Detail({ r, data, onSaved, onDeleted }) {
    const navigate = useNavigate();
    const [notes, setNotes] = useState(r.notes ?? '');
    const [course, setCourse] = useState(r.course ?? r.suggested);
    const [msg, setMsg] = useState('');
    const [sure, setSure] = useState(false);
    const [checks, setChecks] = useState(r.chat_checks);   // ticks show at once; the save follows
    const pass = data.pass;

    const save = async patch => {
        setMsg('');
        try { const { data: row } = await axios.patch(`/api/placement-results/${r.id}`, patch); onSaved(row); return true; }
        catch { setMsg('Not saved. Please try again.'); return false; }
    };
    const borderline = LEVELS.filter(l => r.scores[l] && total(r.scores[l]) >= pass - 2 && total(r.scores[l]) <= pass + 1);
    const sec = 'border-t border-[#E9E1D6] pt-3.5 mt-3.5';
    const h3 = 'text-xs font-semibold tracking-[.06em] uppercase text-[#6E625A] mb-2.5';
    const mins = r.seconds_used ? Math.max(1, Math.round(r.seconds_used / 60)) : null;
    const createAccount = () => {
        const q = new URLSearchParams({ new: '1', name: r.name, trilha: course, placement: String(r.id) });
        navigate(`/students?${q}`);
    };

    return (
        <div className="bg-white border border-[#E9E1D6] rounded-[18px] p-5 sm:p-6 min-w-0" data-testid="placement-detail">
            <h2 className="font-display text-[22px] font-semibold">{r.name}</h2>
            <div className="text-[13px] text-[#6E625A] mb-4 break-words">{[r.job, r.contact, `finished ${when(r.created_at)}`, mins && `took ${mins} min`].filter(Boolean).join(' · ')}</div>
            <div className="flex flex-wrap items-center gap-2.5 bg-[#F7F2EC] rounded-xl px-3.5 py-3">
                <span className="text-[11px] font-semibold tracking-[.06em] uppercase text-[#B83E12] bg-gradient-to-r from-[#B8408F]/10 to-[#E0521F]/12 px-2.5 py-1 rounded-full">Suggested</span>
                <b className="font-display" data-testid="placement-suggested">{data.courses[r.suggested]}</b>
                <span className="text-[13px] text-[#6E625A]">{r.highest_level ? `highest level passed: ${r.highest_level} (a level needs ${pass} of 16)` : 'stopped in A1: a real beginner'}</span>
            </div>

            <div className={sec}><h3 className={h3}>Questions by level</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-[13px] tabular-nums border-collapse">
                        <thead><tr className="text-[#6E625A] text-xs">{['Level', ...KINDS.map(k => k[1]), 'Total'].map(t => <th key={t} className="font-semibold py-1.5 px-2 text-center first:text-left whitespace-nowrap border-b border-[#E9E1D6]">{t}</th>)}</tr></thead>
                        <tbody>{LEVELS.map(l => {
                            const sc = r.scores[l], t = total(sc);
                            if (!sc) return <tr key={l} className="text-[#B8ACA2]"><td className="py-1.5 px-2 font-semibold">{l}</td>{KINDS.map(k => <td key={k[0]} className="text-center">–</td>)}<td className="text-center">not reached</td></tr>;
                            const col = t >= pass ? (t <= pass + 1 ? 'text-[#9A6A00]' : 'text-[#2F7D4F]') : (t >= pass - 2 ? 'text-[#9A6A00]' : 'text-[#B23A2E]');
                            return <tr key={l} className="border-b border-[#E9E1D6]"><td className="py-1.5 px-2 font-semibold">{l}</td>{KINDS.map(([k, , max]) => <td key={k} className="text-center">{sc[k]} / {max}</td>)}<td className={`text-center font-semibold ${col}`}>{t} / 16</td></tr>;
                        })}</tbody>
                    </table>
                </div>
                {borderline.length > 0 && (
                    <div className="mt-2.5 bg-[#FBF1DA] text-[#9A6A00] rounded-[10px] px-3 py-2.5 text-[13px]" data-testid="placement-flag">
                        <b>Check in the chat:</b> {borderline.map(l => `${l} is borderline (${total(r.scores[l])} of 16)`).join('; ')}.
                    </div>
                )}
            </div>

            <div className={sec}><h3 className={h3}>Writing{r.writing && <span className="normal-case tracking-normal font-normal"> · {(r.writing.trim().match(/\S+/g) || []).length} words</span>}</h3>
                {r.writing
                    ? <>{r.writing_task && <p className="text-[13px] text-[#6E625A] mb-2">Task ({r.writing_level}): {r.writing_task}</p>}<div className="bg-[#F7F2EC] rounded-xl p-3.5 text-sm whitespace-pre-wrap break-words">{r.writing}</div></>
                    : <span className="text-[13px] text-[#6E625A]">{r.highest_level ? 'Nothing written.' : 'Not asked: stopped in A1 (real beginner).'}</span>}
            </div>

            <div className={sec}><h3 className={h3}>Video chat with a teacher</h3>
                <div className="grid gap-1.5 text-sm">
                    {CHECKS.map((c, k) => (
                        <label key={c} className="flex gap-2 items-center cursor-pointer">
                            <input type="checkbox" className="accent-[#E0521F]" checked={!!checks[k]} onChange={e => { const next = [...checks]; next[k] = e.target.checked; setChecks(next); save({ chat_checks: next }); }} /> {c}
                        </label>
                    ))}
                </div>
                <label className="grid gap-1 text-[13px] font-semibold mt-3">Notes <span className="font-normal text-[#6E625A]">Only teachers see this. Saved when you click outside the box.</span>
                    <textarea className="w-full border border-[#E9E1D6] rounded-[10px] px-3 py-2 min-h-[70px] font-normal text-sm" value={notes} onChange={e => setNotes(e.target.value)} onBlur={() => notes !== (r.notes ?? '') && save({ notes })} placeholder="Pronunciation good; past simple not yet. Asked about class times." />
                </label>
            </div>

            <div className={sec}><h3 className={h3}>Decision</h3>
                <div className="flex flex-wrap items-center gap-2.5">
                    {r.status === 'new' && <button onClick={() => save({ status: 'chat' })} className="border border-[#E9E1D6] rounded-xl px-4 py-2.5 font-semibold hover:bg-[#F7F2EC] cursor-pointer">Chat booked</button>}
                    <select value={course} onChange={e => setCourse(e.target.value)} className="border border-[#E9E1D6] rounded-xl px-3 py-2.5 bg-white" aria-label="Course">
                        {Object.entries(data.courses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <button onClick={async () => { if (await save({ status: 'confirmed', course })) setMsg(`Confirmed: ${data.courses[course]}.`); }} className="rounded-xl px-4 py-2.5 font-semibold bg-[#E0521F] text-white hover:bg-[#c9461a] cursor-pointer">Confirm course</button>
                    {r.student_id
                        ? <span className="text-[13px] text-[#2F7D4F] font-semibold">Student account created</span>
                        : <button onClick={createAccount} disabled={!IN_APP.includes(course)} className="border border-[#E9E1D6] rounded-xl px-4 py-2.5 font-semibold hover:bg-[#F7F2EC] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">Create student account</button>}
                </div>
                <p className="text-[13px] text-[#6E625A] mt-2.5">
                    {msg || (IN_APP.includes(course) ? 'Create student account opens the New student form on Students, with the name and course filled in.' : 'Business Starter isn’t in the app yet, so there’s no account to create for it.')}
                </p>
                <div className="mt-4 text-[13px]">
                    {sure
                        ? <span className="flex flex-wrap items-center gap-2">Delete this result for good? <button onClick={async () => { await axios.delete(`/api/placement-results/${r.id}`); onDeleted(r.id); }} className="text-[#B23A2E] font-semibold underline cursor-pointer">Delete</button><button onClick={() => setSure(false)} className="underline cursor-pointer">Keep it</button></span>
                        : <button onClick={() => setSure(true)} className="text-[#6E625A] underline cursor-pointer">Delete this result (junk or a test)</button>}
                </div>
            </div>
        </div>
    );
}
