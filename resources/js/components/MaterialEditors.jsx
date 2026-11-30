import { useState } from 'react';
import axios from 'axios';

// Edit a lesson's Reading or Presentation inside the activity (2026-11-29, a teacher asked). Saved with
// PATCH /api/activities/{id}/text (ActivityTextController). Activities made from the material are NOT remade here —
// the lesson card's "Write a new version" does that.

const field = 'w-full rounded-xl border border-[color:var(--line-warm)] bg-white text-[#271D62] text-[16px] px-3 py-2 mt-1 font-normal focus:outline-none focus:border-[color:var(--tone)]';
const label = 'block text-[14px] font-semibold text-[#4A5163]';
const primary = 'bg-[color:var(--tone)] hover:bg-[color:var(--tone-hover)] text-white font-semibold px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-50';
const quiet = 'bg-white border border-[color:var(--line-warm)] hover:bg-[color:var(--well-warm)] text-[#271D62] font-semibold px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-50';
const card = 'bg-white border border-[color:var(--line-warm)] rounded-2xl';

/** Saves the material's text and returns the saved content (throws an Error with the server's message). */
export async function saveMaterial(id, content) {
    try {
        const { data } = await axios.patch(`/api/activities/${id}/text`, { content });
        return data.activity.content;
    } catch (e) {
        const errs = e.response?.data?.errors;
        throw new Error(errs ? Object.values(errs).flat()[0] : (e.response?.data?.message ?? 'Could not save it. Please try again.'));
    }
}

const squash = s => String(s ?? '').toLowerCase().replace(/[*_]/g, '').replace(/\s+/g, ' ');
const sentenceIn = (text, paragraphs) => {
    const t = squash(text).replace(/[“”"]/g, '').trim();
    return t !== '' && paragraphs.some(p => squash(p).replace(/[“”"]/g, '').includes(t));
};

/**
 * The whole reading in one form: title, intro line, byline, every paragraph, the pulled quote and "Words in this text".
 * On Save, any word of the list that is no longer in the text is listed — remove it, keep it, or go back and fix the text.
 */
export function ReadingEditor({ activity, onSave, onCancel }) {
    const [f, setF] = useState(() => ({
        topic: activity.topic ?? '',
        dek: activity.dek ?? '',
        byline: { name: activity.byline?.name ?? '', role: activity.byline?.role ?? '', company: activity.byline?.company ?? '' },
        paragraphs: [...(activity.paragraphs ?? [])],
        vocabulary: (activity.vocabulary ?? []).map(v => ({ word: v.word ?? '', definition: v.definition ?? '' })),
        pull: { after: activity.pull?.after ?? 0, text: activity.pull?.text ?? '' },
    }));
    const [missing, setMissing] = useState(null); // words no longer in the text, while asking
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const set = patch => setF(prev => ({ ...prev, ...patch }));
    const n = f.paragraphs.length;
    const pullLost = f.pull.text.trim() !== '' && !sentenceIn(f.pull.text, f.paragraphs);

    async function send(vocabulary) {
        setBusy(true); setError('');
        try {
            await onSave({ ...f, vocabulary, pull: f.pull.text.trim() ? f.pull : null, byline: f.byline.name.trim() ? f.byline : null });
        } catch (e) { setError(e.message); setBusy(false); setMissing(null); }
    }
    function save() {
        if (!f.topic.trim()) { setError('The title needs some text.'); return; }
        if (f.paragraphs.some(p => !p.trim())) { setError('A paragraph can’t be empty.'); return; }
        const vocab = f.vocabulary.filter(v => v.word.trim() || v.definition.trim());
        if (vocab.some(v => !v.word.trim() || !v.definition.trim())) { setError('Every word in the list needs the word and its definition.'); return; }
        const text = squash(f.paragraphs.join('\n'));
        const gone = vocab.filter(v => !text.includes(squash(v.word).trim()));
        if (gone.length) { setMissing(gone.map(v => v.word)); return; }
        send(vocab);
    }

    if (missing) {
        const vocab = f.vocabulary.filter(v => v.word.trim() || v.definition.trim());
        return (
            <section className={`${card} p-5 sm:p-8 flex flex-col gap-4`} aria-label="Words no longer in the text" data-testid="glossary-check">
                <h2 className="font-display text-[22px] font-semibold">{missing.length === 1 ? 'One word is' : `${missing.length} words are`} no longer in the text</h2>
                <ul className="flex flex-wrap gap-2">{missing.map(w => <li key={w} className="rounded-full bg-[color:var(--tone-soft)] text-[color:var(--tone-ink)] font-semibold px-3 py-1">{w}</li>)}</ul>
                <p className="text-[#4A5163]">“Words in this text” lists {missing.length === 1 ? 'it' : 'them'}, but the reading doesn’t use {missing.length === 1 ? 'it' : 'them'} any more, so {missing.length === 1 ? 'it' : 'they'} can’t be underlined.</p>
                {error && <p className="text-[#B42318]" role="alert">{error}</p>}
                <div className="flex flex-wrap gap-3">
                    <button type="button" disabled={busy} className={primary} onClick={() => send(vocab.filter(v => !missing.includes(v.word)))}>{busy ? 'Saving…' : `Remove ${missing.length === 1 ? 'it' : 'them'} from the list and save`}</button>
                    <button type="button" disabled={busy} className={quiet} onClick={() => send(vocab)}>Keep {missing.length === 1 ? 'it' : 'them'} and save</button>
                    <button type="button" disabled={busy} className={quiet} onClick={() => setMissing(null)}>Go back to the text</button>
                </div>
            </section>
        );
    }

    return (
        <section className={`${card} p-5 sm:p-8 flex flex-col gap-5`} aria-label="Edit the reading" data-testid="reading-editor">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-[22px] font-semibold">Edit the reading</h2>
                <p className="text-[14px] text-[#4A5163]">Activities made from it are not changed.</p>
            </div>
            <label className={label}>Title<input value={f.topic} maxLength={200} onChange={e => set({ topic: e.target.value })} className={field} /></label>
            <label className={label}>Intro line (optional)<input value={f.dek} maxLength={300} onChange={e => set({ dek: e.target.value })} className={field} /></label>
            <fieldset className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <legend className={`${label} mb-1`}>Name line (optional)</legend>
                {[['name', 'Name'], ['role', 'Job'], ['company', 'Company, city']].map(([k, l]) => (
                    <label key={k} className={label}>{l}<input value={f.byline[k]} maxLength={120} onChange={e => set({ byline: { ...f.byline, [k]: e.target.value } })} className={field} /></label>
                ))}
            </fieldset>
            {f.paragraphs.map((p, i) => (
                <label key={i} className={label}>Paragraph {i + 1}
                    <textarea rows={Math.min(12, Math.max(4, Math.ceil(p.length / 90)))} value={p} onChange={e => set({ paragraphs: f.paragraphs.map((x, j) => (j === i ? e.target.value : x)) })} className={`${field} leading-relaxed`} />
                </label>
            ))}
            <fieldset className="flex flex-col gap-2">
                <legend className={`${label} mb-1`}>Pulled quote (optional — a sentence copied from the text)</legend>
                <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-3 items-end">
                    <label className={label}>Sentence<input value={f.pull.text} maxLength={300} onChange={e => set({ pull: { ...f.pull, text: e.target.value } })} className={field} /></label>
                    <label className={label}>After paragraph
                        <select value={f.pull.after} onChange={e => set({ pull: { ...f.pull, after: Number(e.target.value) } })} className={field}>
                            {Array.from({ length: Math.max(1, n - 1) }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}
                        </select>
                    </label>
                </div>
                {pullLost && <p className="text-[14px] text-[#92400E]" data-testid="pull-lost">This sentence is no longer in the text, so the quote will be removed when you save.</p>}
            </fieldset>
            <fieldset className="flex flex-col gap-2" data-testid="vocab-editor">
                <legend className={`${label} mb-1`}>Words in this text</legend>
                {f.vocabulary.map((v, i) => (
                    <div key={i} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] gap-2 items-start">
                        <input aria-label={`Word ${i + 1}`} value={v.word} maxLength={80} onChange={e => set({ vocabulary: f.vocabulary.map((x, j) => (j === i ? { ...x, word: e.target.value } : x)) })} className={`${field} mt-0`} />
                        <input aria-label={`Definition ${i + 1}`} value={v.definition} maxLength={300} onChange={e => set({ vocabulary: f.vocabulary.map((x, j) => (j === i ? { ...x, definition: e.target.value } : x)) })} className={`${field} mt-0`} />
                        <button type="button" onClick={() => set({ vocabulary: f.vocabulary.filter((_, j) => j !== i) })} className="text-[#B42318] font-semibold underline px-2 py-2 cursor-pointer">Remove</button>
                    </div>
                ))}
                {f.vocabulary.length < 20 && <button type="button" onClick={() => set({ vocabulary: [...f.vocabulary, { word: '', definition: '' }] })} className="self-start text-[color:var(--tone-ink)] font-semibold underline cursor-pointer">+ Add a word</button>}
            </fieldset>
            {error && <p className="text-[#B42318]" role="alert">{error}</p>}
            <div className="flex flex-wrap justify-end gap-3">
                <button type="button" disabled={busy} onClick={onCancel} className={quiet}>Cancel</button>
                <button type="button" disabled={busy} onClick={save} className={primary}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
        </section>
    );
}

/** One slide of a presentation: title, rule, form, examples (one per line; **bold** works as on the slide). */
export function SlideEditor({ slide, index, onSave, onCancel }) {
    const [f, setF] = useState(() => ({ title: slide.title ?? '', rule: slide.rule ?? '', form: slide.form ?? '', examples: (slide.examples ?? []).join('\n') }));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    async function save() {
        if (!f.title.trim()) { setError('The slide needs a title.'); return; }
        setBusy(true); setError('');
        try { await onSave({ title: f.title, rule: f.rule, form: f.form, examples: f.examples.split('\n') }); }
        catch (e) { setError(e.message); setBusy(false); }
    }
    return (
        <section className={`${card} p-5 sm:p-8 flex flex-col gap-4`} aria-label="Edit the slide" data-testid="slide-editor">
            <h2 className="font-display text-[22px] font-semibold">Edit slide {index + 1}</h2>
            <label className={label}>Title<input value={f.title} maxLength={300} onChange={e => setF({ ...f, title: e.target.value })} className={field} /></label>
            <label className={label}>The rule (optional)<textarea rows={4} value={f.rule} onChange={e => setF({ ...f, rule: e.target.value })} className={field} /></label>
            <label className={label}>Form (optional)<textarea rows={2} value={f.form} onChange={e => setF({ ...f, form: e.target.value })} className={field} /></label>
            <label className={label}>Examples, one per line (**word** makes it bold)<textarea rows={5} value={f.examples} onChange={e => setF({ ...f, examples: e.target.value })} className={field} /></label>
            {error && <p className="text-[#B42318]" role="alert">{error}</p>}
            <div className="flex flex-wrap justify-end gap-3">
                <button type="button" disabled={busy} onClick={onCancel} className={quiet}>Cancel</button>
                <button type="button" disabled={busy} onClick={save} className={primary}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
        </section>
    );
}
