import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';

// The public Aurora Business placement test (2026-12-01; plan: docs/aurora-business/beginner-prep-plan.md §2).
// No login. Four levels of 16 questions (grammar · vocabulary · what do you say · reading); the server says at the
// end of each level whether to go on, so the person never sees a score. Then a short writing task sized to the
// highest level passed (a beginner skips it), and "we'll be in touch". Answers survive a reload (localStorage).

const KIND = { g: 'Grammar', v: 'Work vocabulary', s: 'What do you say?', r: 'Reading' };
const SAVE = 'aurora.placement';
const words = t => (t.trim().match(/\S+/g) || []).length;
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || null; } catch { return null; } };

export default function PlacementTestPage() {
    const [test, setTest] = useState(null);
    const [loadErr, setLoadErr] = useState('');
    const saved = useMemo(load, []);
    const [s, setS] = useState(saved ?? { stage: 'intro', name: '', contact: '', job: '', l: 0, i: 0, answers: {}, passed: [], writing: '', startedAt: null });
    const [pick, setPick] = useState(null);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const [doneMsg, setDoneMsg] = useState('');
    const website = useRef(null);
    const top = useRef(null);

    useEffect(() => {
        document.title = 'Placement test · Aurora Business';
        axios.get('/api/placement').then(r => setTest(r.data)).catch(() => setLoadErr('The test didn’t load. Please check your internet and reload the page.'));
    }, []);
    useEffect(() => { try { s.stage === 'done' ? localStorage.removeItem(SAVE) : localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* private window */ } }, [s]);
    useEffect(() => { top.current?.scrollIntoView({ block: 'start' }); }, [s.stage, s.l, s.i]);

    const up = patch => setS(prev => ({ ...prev, ...patch }));
    const highest = s.passed[s.passed.length - 1] ?? null;

    async function submit(state) {
        setBusy(true); setErr('');
        try {
            await axios.post('/api/placement', {
                name: state.name, contact: state.contact, job: state.job, answers: state.answers,
                writing: state.writing, seconds: state.startedAt ? Math.round((Date.now() - state.startedAt) / 1000) : null,
                website: state.hp ?? '',
            });
            setS({ ...state, stage: 'done' });
        } catch (e) {
            if (e.response?.status === 409) { setDoneMsg(e.response.data.message); setS({ ...state, stage: 'done' }); }
            else setErr(e.response?.status === 429 ? 'Too many tries. Please wait a minute and press the button again.' : 'Your answers weren’t sent. Please check your internet and try again.');
        } finally { setBusy(false); }
    }

    async function answer(id) {
        const L = test.levels[s.l];
        const list = [...(s.answers[L.level] ?? [])];
        list[s.i] = id;
        const answers = { ...s.answers, [L.level]: list };
        setPick(null);
        if (s.i < L.items.length - 1) { up({ answers, i: s.i + 1 }); return; }
        setBusy(true); setErr('');
        try {
            const { data } = await axios.post('/api/placement/check', { level: L.level, answers: list });
            const passed = data.next ? [...s.passed, L.level] : s.passed;
            if (data.next && s.l < test.levels.length - 1) up({ answers, passed, l: s.l + 1, i: 0 });
            else if (passed.length) up({ answers, passed, stage: 'writing' });
            else await submit({ ...s, answers, passed });               // a real beginner: no writing
        } catch {
            setErr('Something went wrong. Please check your internet and press the button again.');
            up({ answers });
            setPick(id ?? 'idk');
        } finally { setBusy(false); }
    }

    const brand = (
        <div className="flex items-center gap-3 mb-5">
            <img src="/brand/aurora-symbol.png" alt="" className="w-9 h-9 object-contain" />
            <div className="leading-tight"><div className="font-display font-semibold text-[#2A2320]">Aurora Business</div><div className="text-xs text-[#6E625A]">Placement test</div></div>
        </div>
    );
    const card = 'bg-white border border-[#E9E1D6] rounded-[18px] p-5 sm:p-7 shadow-[0_10px_30px_-18px_rgba(184,64,143,.35)]';
    const btn = 'rounded-xl px-5 py-3 font-semibold bg-[#E0521F] text-white hover:bg-[#c9461a] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer';
    const chip = 'inline-block text-[11px] font-semibold tracking-[.06em] uppercase text-[#B83E12] bg-gradient-to-r from-[#B8408F]/10 to-[#E0521F]/12 px-2.5 py-1 rounded-full';
    const input = 'w-full border border-[#E9E1D6] rounded-[10px] px-3 py-2.5 bg-white text-[#2A2320] focus:outline-none focus:ring-2 focus:ring-[#E0521F]/40';

    let body;
    if (loadErr) body = <div className={card}><p className="text-[#B23A2E]">{loadErr}</p></div>;
    else if (!test) body = <div className={card}><p className="text-[#6E625A]">Loading…</p></div>;
    else if (s.stage === 'intro') {
        const ok = s.name.trim() && s.contact.trim();
        body = (
            <form className={card} data-testid="placement-intro" onSubmit={e => { e.preventDefault(); if (ok) up({ stage: 'q', l: 0, i: 0, answers: {}, passed: [], startedAt: Date.now(), hp: website.current?.value ?? '' }); }}>
                <span className={chip}>Free · 10 to 40 minutes</span>
                <h1 className="font-display text-[26px] sm:text-[32px] leading-tight font-semibold text-[#2A2320] mt-3 text-balance">Find your level in English for work</h1>
                <p className="text-[#6E625A] mt-2 mb-5">Answer at your own pace. When the questions get too hard, they stop, so nobody gets stuck. Then a teacher talks with you about the right course.</p>
                <ol className="grid gap-2 mb-6">
                    {[['Questions about work situations', 'Grammar, vocabulary, what to say, and short texts to read. They get harder as you go.', '5–35 min'],
                      ['Writing', 'A short message or email. A teacher reads it.', '5–10 min'],
                      ['A video chat with a teacher', 'About 15 minutes. We talk, and you can ask anything about the course.', 'later']].map(([t, d, m], k) => (
                        <li key={t} className="grid grid-cols-[26px_1fr_auto] gap-3 items-start bg-[#F7F2EC] rounded-xl px-3 py-2.5">
                            <span className="w-6 h-6 rounded-full bg-white border border-[#E9E1D6] grid place-items-center text-xs font-semibold text-[#B83E12]">{k + 1}</span>
                            <div className="min-w-0"><b className="font-semibold text-[#2A2320]">{t}</b><p className="text-[13px] text-[#6E625A]">{d}</p></div>
                            <span className="text-[13px] text-[#6E625A] whitespace-nowrap">{m}</span>
                        </li>
                    ))}
                </ol>
                <div className="grid gap-3 mb-5">
                    <label className="grid gap-1 text-[13px] font-semibold text-[#2A2320]">Your name
                        <input className={input} value={s.name} onChange={e => up({ name: e.target.value })} maxLength={120} autoComplete="name" required /></label>
                    <label className="grid gap-1 text-[13px] font-semibold text-[#2A2320]">WhatsApp or email <span className="font-normal text-[#6E625A]">So we can book the video chat with you</span>
                        <input className={input} value={s.contact} onChange={e => up({ contact: e.target.value })} maxLength={120} required /></label>
                    <label className="grid gap-1 text-[13px] font-semibold text-[#2A2320]">Your job <span className="font-normal text-[#6E625A]">Optional</span>
                        <input className={input} value={s.job} onChange={e => up({ job: e.target.value })} maxLength={120} /></label>
                    {/* bots fill every field; people never see this one */}
                    <input ref={website} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
                </div>
                <button className={btn} disabled={!ok}>Start the test</button>
                <p className="text-[13px] text-[#6E625A] mt-3">Please don’t use a translator. It’s fine not to know an answer: choose “I don’t know”.</p>
            </form>
        );
    } else if (s.stage === 'q') {
        const L = test.levels[s.l], it = L.items[s.i];
        const n = test.levels.slice(0, s.l).reduce((a, x) => a + x.items.length, 0) + s.i + 1;
        const parts = it.q.split('___');
        body = (
            <div className={card} data-testid="placement-question">
                <div className="flex gap-1.5 mb-4" aria-hidden="true"><div className="flex-1 h-1.5 rounded-full bg-gradient-to-r from-[#B8408F] to-[#E0521F]" /><div className="flex-1 h-1.5 rounded-full bg-[#E9E1D6]" /></div>
                <div className="flex flex-wrap justify-between items-baseline gap-2 mb-3"><span className={chip}>{KIND[it.kind]}</span><span className="text-xs text-[#6E625A]">Question {n}</span></div>
                {it.kind === 'r' && (
                    <div className="bg-[#F7F2EC] rounded-xl px-4 py-3 mb-4 text-[14px] text-[#2A2320]" data-testid="placement-text">
                        <div className="text-xs font-semibold text-[#6E625A] mb-1.5">{L.text.title}</div>
                        {L.text.paragraphs.map((p, k) => <p key={k} className="mb-1.5 last:mb-0">{p}</p>)}
                    </div>
                )}
                <p className={`font-display font-medium leading-snug text-[#2A2320] mb-4 ${it.kind === 'g' || it.kind === 'v' ? 'text-xl' : 'text-lg'}`}>
                    {parts.map((p, k) => <span key={k}>{p}{k < parts.length - 1 && <span className="inline-block min-w-16 border-b-2 border-[#E0521F] mx-1 align-baseline">&nbsp;</span>}</span>)}
                </p>
                <div className="grid gap-2">
                    {it.options.map(o => (
                        <button key={o.id} type="button" aria-pressed={pick === o.id} onClick={() => setPick(o.id)}
                            className={`text-left rounded-xl border px-4 py-3 text-[#2A2320] cursor-pointer ${pick === o.id ? 'border-[#E0521F] bg-[#FFF3EE]' : 'border-[#E9E1D6] bg-white hover:bg-[#F7F2EC]'}`}>{o.text}</button>
                    ))}
                </div>
                {err && <p className="text-[#B23A2E] text-sm mt-3">{err}</p>}
                <div className="flex flex-wrap justify-between items-center gap-3 mt-5">
                    <button type="button" className="text-[#6E625A] underline cursor-pointer disabled:opacity-40" disabled={busy} onClick={() => answer(null)}>I don’t know</button>
                    <button type="button" className={btn} disabled={pick === null || busy} onClick={() => answer(pick === 'idk' ? null : pick)}>{busy ? 'One moment…' : 'Next'}</button>
                </div>
            </div>
        );
    } else if (s.stage === 'writing') {
        const W = test.writing[highest], w = words(s.writing), min = highest === 'A1' ? 3 : 10;
        body = (
            <div className={card} data-testid="placement-writing">
                <div className="flex gap-1.5 mb-4" aria-hidden="true"><div className="flex-1 h-1.5 rounded-full bg-gradient-to-r from-[#B8408F] to-[#E0521F]" /><div className="flex-1 h-1.5 rounded-full bg-gradient-to-r from-[#B8408F] to-[#E0521F]" /></div>
                <div className="flex flex-wrap justify-between items-baseline gap-2 mb-3"><span className={chip}>Writing</span><span className="text-xs text-[#6E625A]">Last part</span></div>
                <p className="font-display font-medium text-lg leading-snug text-[#2A2320] mb-4">{W.task}</p>
                <label className="grid gap-1 text-[13px] font-semibold text-[#2A2320]">Your text <span className="font-normal text-[#6E625A]">{W.range}. A teacher reads it.</span>
                    <textarea className={`${input} min-h-[200px] leading-relaxed`} spellCheck={false} value={s.writing} onChange={e => up({ writing: e.target.value })} maxLength={5000} placeholder="Hi everyone," /></label>
                <div className="flex justify-between text-[13px] text-[#6E625A] mt-1.5"><span data-testid="placement-words">{w} words</span><span>{W.range}</span></div>
                {err && <p className="text-[#B23A2E] text-sm mt-3">{err}</p>}
                <div className="flex flex-wrap justify-between items-center gap-3 mt-5">
                    <span className="text-xs text-[#6E625A]">No timer. Take your time.</span>
                    <button type="button" className={btn} disabled={w < min || busy} onClick={() => submit(s)}>{busy ? 'Sending…' : 'Hand in'}</button>
                </div>
            </div>
        );
    } else {
        body = (
            <div className={card} data-testid="placement-done">
                <span className={chip}>All done</span>
                <h1 className="font-display text-2xl font-semibold text-[#2A2320] mt-3 text-balance">Thank you{s.name ? `, ${s.name.trim().split(/\s+/)[0]}` : ''}! We’ll be in touch soon.</h1>
                {doneMsg
                    ? <p className="text-[#6E625A] mt-2">{doneMsg}</p>
                    : <p className="text-[#6E625A] mt-2 mb-4">A teacher is looking at your answers. The next step is a short video chat.</p>}
                {!doneMsg && (
                    <ol className="list-decimal pl-5 grid gap-1.5 text-[#2A2320]">
                        <li>We send you a WhatsApp message to book a video chat of about 15 minutes.</li>
                        <li>In the chat, we talk a little in English, and you can ask anything about the course.</li>
                        <li>Then we tell you the right course for you and when the next group starts.</li>
                    </ol>
                )}
                <div className="grid gap-2.5 sm:grid-cols-3 border-t border-[#E9E1D6] mt-6 pt-5 text-[13px] text-[#6E625A]">
                    {[['Groups of 3–4', 'People from other offices, at your level.'], ['60 minutes, twice a week', 'Online classes with an Aurora teacher.'], ['Practice on your phone', 'Short activities between classes, in the Aurora app.']].map(([t, d]) => (
                        <div key={t} className="bg-[#F7F2EC] rounded-xl p-3"><b className="block font-display text-[15px] text-[#2A2320]">{t}</b>{d}</div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen text-[15px] text-[#2A2320]" style={{ background: 'radial-gradient(900px 400px at 85% -10%, rgba(184,64,143,.10), transparent 70%), radial-gradient(700px 360px at 0% 0%, rgba(224,82,31,.07), transparent 70%) #FAF6F0' }}>
            <div ref={top} className="max-w-[640px] mx-auto px-4 py-6 sm:py-10">
                {brand}
                {body}
            </div>
        </div>
    );
}
