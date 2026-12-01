import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Spinner from '@/components/Spinner';
import { A2_PARTS } from '@/lib/cambridgeLevels';
import { LEVELS, DEFAULT_LEVEL } from '@/lib/levels';
import { TRILHAS, TRILHA_LEVEL } from '@/lib/trilhas';
import { STAGE_LABELS } from '@/lib/stages';
import { getLessonSession, clearLessonSession } from '@/lib/lessonSession';
import { useLightUi, useIsLightUi, isLightCourse, isBusinessCourse, toneOf } from '@/lib/uiTheme';
import { LF } from '@/lib/lightForm';

// ─── Presentation Tab ─────────────────────────────────────────────────────────

const SLIDE_OPTIONS = [4, 5, 6, 7, 8, 10];

function PresentationGenerator() {
    const navigate = useNavigate();
    const [topic, setTopic]       = useState('');
    const [extra, setExtra]       = useState('');
    const [slides, setSlides]     = useState(6);
    const [status, setStatus]     = useState('idle');
    const [errorMsg, setErrorMsg] = useState('');

    async function generate() {
        if (!topic.trim()) return;
        setStatus('loading');
        setErrorMsg('');
        try {
            const { data } = await axios.post('/api/presentation/generate', {
                topic:  topic.trim(),
                extra:  extra.trim() || undefined,
                slides,
            });
            navigate('/generate', { state: { activity: data } });
        } catch (err) {
            setErrorMsg(err.response?.data?.message ?? 'Something went wrong. Please try again.');
            setStatus('error');
        }
    }

    const L = useIsLightUi();
    const inputCls = L ? LF.input : 'w-full ui-chip border rounded-xl px-4 py-2.5 text-sm text-ui-ink placeholder-ui-faint focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-colors';
    const labelCls = L ? LF.label : 'text-sm font-medium text-ui-muted';
    const hintCls  = L ? LF.hint : 'text-ui-faint font-normal ml-1';

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
                <label className={labelCls}>Topic</label>
                <input
                    type="text"
                    value={topic}
                    onChange={e => setTopic(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && generate()}
                    placeholder="e.g. Present Perfect, Travel vocabulary, IELTS writing tips…"
                    className={inputCls}
                    disabled={status === 'loading'}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <label className={labelCls}>
                    Extra instructions
                    <span className={hintCls}>— optional</span>
                </label>
                <textarea
                    value={extra}
                    onChange={e => setExtra(e.target.value)}
                    placeholder="e.g. Focus on common mistakes, include exam tips, suitable for business English…"
                    rows={5}
                    className={`${inputCls} resize-y`}
                    disabled={status === 'loading'}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <label className={labelCls}>Number of slides</label>
                <div className="flex gap-2 flex-wrap">
                    {SLIDE_OPTIONS.map(n => (
                        <button
                            key={n}
                            onClick={() => setSlides(n)}
                            disabled={status === 'loading'}
                            aria-pressed={slides === n}
                            className={`px-4 py-1.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer disabled:opacity-40 ${
                                slides === n
                                    ? (L ? LF.fillOn : 'bg-indigo-500 border-indigo-400 text-white')
                                    : (L ? LF.chip : 'ui-chip ui-chip-hover border text-ui-muted hover:text-ui-ink')
                            }`}
                        >
                            {n}
                        </button>
                    ))}
                </div>
            </div>

            <button
                onClick={generate}
                disabled={!topic.trim() || status === 'loading'}
                className={`self-start ${L ? LF.primary : 'bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-500/40 disabled:cursor-not-allowed text-white'} text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors cursor-pointer`}
            >
                Generate Presentation
            </button>

            {status === 'loading' && (
                <div className="flex justify-center py-6">
                    <Spinner message="Building your presentation… this takes about 20 seconds" color={L ? LF.spin : 'text-indigo-400'} textColor={L ? LF.spinText : 'text-ui-muted'} />
                </div>
            )}

            {status === 'error' && (
                <div className={L ? LF.error : 'rounded-xl bg-ui-danger-bg border border-ui-danger-line backdrop-blur-md px-4 py-3 text-sm text-ui-danger'}>
                    {errorMsg}
                </div>
            )}
        </div>
    );
}

// ─── Reading Text Tab ─────────────────────────────────────────────────────────

const PARAGRAPH_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function ReadingTextGenerator() {
    const navigate = useNavigate();
    const [topic, setTopic]           = useState('');
    const [vocabulary, setVocabulary] = useState('');
    const [extra, setExtra]           = useState('');
    const [paragraphs, setParagraphs] = useState(3);
    // Starts from the course's level while working on a lesson (First Steps → A2), like the Generate page.
    const [level, setLevel]           = useState(() => TRILHA_LEVEL[getLessonSession()?.trilha] ?? DEFAULT_LEVEL);
    const [status, setStatus]         = useState('idle');
    const [errorMsg, setErrorMsg]     = useState('');

    async function generate() {
        if (!topic.trim()) return;
        setStatus('loading');
        setErrorMsg('');
        try {
            const { data } = await axios.post('/api/reading/generate', {
                topic:      topic.trim(),
                vocabulary: vocabulary.trim() || undefined,
                extra:      extra.trim() || undefined,
                paragraphs,
                level,
                group: L || undefined, // a light-theme lesson (Business, Radiant…): the magazine extras (dek, byline, pull)
            });
            navigate('/generate', { state: { activity: data } });
        } catch (err) {
            setErrorMsg(err.response?.data?.message ?? 'Something went wrong. Please try again.');
            setStatus('error');
        }
    }

    const L = useIsLightUi();
    const inputCls = L ? LF.input : 'w-full ui-chip border rounded-xl px-4 py-2.5 text-sm text-ui-ink placeholder-ui-faint focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition-colors';
    const labelCls = L ? LF.label : 'text-sm font-medium text-ui-muted';
    const hintCls  = L ? LF.hint : 'text-ui-faint font-normal ml-1';
    const noteCls  = L ? LF.note : 'text-ui-faint text-xs';
    const pickCls  = on => on
        ? (L ? LF.fillOn : 'bg-emerald-500 border-emerald-400 text-white')
        : (L ? LF.chip : 'ui-chip ui-chip-hover border text-ui-muted hover:text-ui-ink');

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
                <label className={labelCls}>Topic</label>
                <input
                    type="text"
                    value={topic}
                    onChange={e => setTopic(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && generate()}
                    placeholder="e.g. City life vs country life, A trip to Japan, Climate change…"
                    className={inputCls}
                    disabled={status === 'loading'}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <label className={labelCls}>
                    Target vocabulary
                    <span className={hintCls}>— optional, comma-separated</span>
                </label>
                <input
                    type="text"
                    value={vocabulary}
                    onChange={e => setVocabulary(e.target.value)}
                    placeholder="e.g. sustainable, commute, pollution, renewable energy"
                    className={inputCls}
                    disabled={status === 'loading'}
                />
                <p className={noteCls}>Leave blank and Claude will pick useful vocabulary from the text itself.</p>
            </div>

            <div className="flex flex-col gap-1.5">
                <span id="reading-level-label" className={labelCls}>
                    Level <span className={hintCls}>— how simple to keep the language</span>
                </span>
                <div className="grid grid-cols-4 gap-1.5 max-w-md" role="group" aria-labelledby="reading-level-label">
                    {LEVELS.map(l => (
                        <button
                            key={l.id}
                            type="button"
                            onClick={() => setLevel(l.id)}
                            disabled={status === 'loading'}
                            aria-pressed={level === l.id}
                            className={`flex flex-col items-center gap-0.5 py-2 rounded-xl border transition-colors cursor-pointer disabled:opacity-40 ${pickCls(level === l.id)}`}
                        >
                            <span className="text-sm font-semibold">{l.label}</span>
                            <span className={`text-[10px] ${level === l.id ? 'text-ui-ink' : (L ? 'text-ui-faint' : 'text-ui-faint')}`}>{l.name}</span>
                        </button>
                    ))}
                </div>
                <p className={noteCls}>{LEVELS.find(l => l.id === level)?.say}</p>
            </div>

            <div className="flex flex-col gap-1.5">
                <label className={labelCls}>Number of paragraphs</label>
                <div className="flex gap-2 flex-wrap">
                    {PARAGRAPH_OPTIONS.map(n => (
                        <button
                            key={n}
                            onClick={() => setParagraphs(n)}
                            disabled={status === 'loading'}
                            aria-pressed={paragraphs === n}
                            className={`px-4 py-1.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer disabled:opacity-40 ${pickCls(paragraphs === n)}`}
                        >
                            {n}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex flex-col gap-1.5">
                <label className={labelCls}>
                    Extra instructions
                    <span className={hintCls}>— optional</span>
                </label>
                <textarea
                    value={extra}
                    onChange={e => setExtra(e.target.value)}
                    placeholder="e.g. Write in the first person, suitable for a business English student…"
                    rows={3}
                    className={`${inputCls} resize-y`}
                    disabled={status === 'loading'}
                />
            </div>

            <button
                onClick={generate}
                disabled={!topic.trim() || status === 'loading'}
                className={`self-start ${L ? LF.primary : 'bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/40 disabled:cursor-not-allowed text-white'} text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors cursor-pointer`}
            >
                Generate Reading Text
            </button>

            {status === 'loading' && (
                <div className="flex justify-center py-6">
                    <Spinner message="Writing your reading text… this takes about 20 seconds" color={L ? LF.spin : 'text-emerald-400'} textColor={L ? LF.spinText : 'text-ui-muted'} />
                </div>
            )}

            {status === 'error' && (
                <div className={L ? LF.error : 'rounded-xl bg-ui-danger-bg border border-ui-danger-line backdrop-blur-md px-4 py-3 text-sm text-ui-danger'}>
                    {errorMsg}
                </div>
            )}
        </div>
    );
}

// ─── Essay Feedback Tab ────────────────────────────────────────────────────────

function EssayFeedbackGenerator() {
    const navigate = useNavigate();
    const [essayText, setEssayText]   = useState('');
    const [studentName, setStudentName] = useState('');
    const [extra, setExtra]           = useState('');
    const [status, setStatus]         = useState('idle');
    const [errorMsg, setErrorMsg]     = useState('');

    async function generate() {
        if (!essayText.trim()) return;
        setStatus('loading');
        setErrorMsg('');
        try {
            const { data } = await axios.post('/api/essay-feedback/generate', {
                essay_text:   essayText.trim(),
                student_name: studentName.trim() || undefined,
                extra:        extra.trim() || undefined,
            });
            navigate('/generate', { state: { activity: data } });
        } catch (err) {
            setErrorMsg(err.response?.data?.message ?? 'Something went wrong. Please try again.');
            setStatus('error');
        }
    }

    const inputCls = 'w-full ui-chip border rounded-xl px-4 py-2.5 text-sm text-ui-ink placeholder-ui-faint focus:outline-none focus:ring-2 focus:ring-fuchsia-400 focus:border-transparent transition-colors';

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-ui-muted">
                    Student's essay
                    <span className="text-ui-faint font-normal ml-1">— paste the full text</span>
                </label>
                <textarea
                    value={essayText}
                    onChange={e => setEssayText(e.target.value)}
                    placeholder="Paste the essay here…"
                    rows={10}
                    className={`${inputCls} resize-y`}
                    disabled={status === 'loading'}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-ui-muted">
                    Student's name
                    <span className="text-ui-faint font-normal ml-1">— optional</span>
                </label>
                <input
                    type="text"
                    value={studentName}
                    onChange={e => setStudentName(e.target.value)}
                    placeholder="e.g. João"
                    className={inputCls}
                    disabled={status === 'loading'}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-ui-muted">
                    Extra instructions
                    <span className="text-ui-faint font-normal ml-1">— optional</span>
                </label>
                <textarea
                    value={extra}
                    onChange={e => setExtra(e.target.value)}
                    placeholder="e.g. Focus on articles and word choice, keep it very encouraging…"
                    rows={3}
                    className={`${inputCls} resize-y`}
                    disabled={status === 'loading'}
                />
            </div>

            <button
                onClick={generate}
                disabled={!essayText.trim() || status === 'loading'}
                className="self-start bg-fuchsia-500 hover:bg-fuchsia-600 disabled:bg-fuchsia-500/40 disabled:cursor-not-allowed text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
                Generate Feedback
            </button>

            {status === 'loading' && (
                <div className="flex justify-center py-6">
                    <Spinner message="Reading the essay and preparing feedback… this takes about 20 seconds" color="text-fuchsia-400" textColor="text-ui-muted" />
                </div>
            )}

            {status === 'error' && (
                <div className="rounded-xl bg-ui-danger-bg border border-ui-danger-line backdrop-blur-md px-4 py-3 text-sm text-ui-danger">
                    {errorMsg}
                </div>
            )}
        </div>
    );
}

// ─── PDF Tab ────────────────────────────────────────────────────────────────

function PdfUploader() {
    const [dragging, setDragging]   = useState(false);
    const [status, setStatus]       = useState('idle');
    const [result, setResult]       = useState(null);
    const [errorMsg, setErrorMsg]   = useState('');
    const [tooLarge, setTooLarge]   = useState(false);
    const inputRef = useRef(null);

    const MAX_MB = 500;

    async function upload(file) {
        if (!file || file.type !== 'application/pdf') {
            setErrorMsg('Please select a PDF file.');
            setTooLarge(false);
            setStatus('error');
            return;
        }
        if (file.size > MAX_MB * 1024 * 1024) {
            setTooLarge(true);
            setStatus('error');
            return;
        }
        setTooLarge(false);
        setStatus('uploading');
        setErrorMsg('');
        setResult(null);

        const form = new FormData();
        form.append('pdf', file);

        try {
            const { data } = await axios.post('/api/documents', form, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setResult(data);
            setStatus('success');
        } catch (err) {
            setErrorMsg(err.response?.data?.message ?? 'Upload failed. Please try again.');
            setStatus('error');
        }
    }

    function onDrop(e) {
        e.preventDefault();
        setDragging(false);
        upload(e.dataTransfer.files[0]);
    }

    function onFileChange(e) {
        upload(e.target.files[0]);
        e.target.value = '';
    }

    function reset() {
        setStatus('idle');
        setResult(null);
        setErrorMsg('');
        setTooLarge(false);
    }

    return (
        <>
            {status !== 'success' && (
                <div
                    onClick={() => inputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                    className={[
                        'border-2 border-dashed rounded-2xl p-14 flex flex-col items-center gap-3 cursor-pointer transition-all duration-200',
                        dragging
                            ? 'border-[#fc6840] bg-[#fc6840]/15 backdrop-blur-md'
                            : 'ui-card ui-chip-hover border',
                    ].join(' ')}
                >
                    <svg className={`w-12 h-12 transition-colors ${dragging ? 'text-ui-accent' : 'text-ui-faint'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                            d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    {status === 'uploading' ? (
                        <Spinner message="Uploading and extracting text…" color="text-ui-accent" textColor="text-ui-muted" />
                    ) : (
                        <>
                            <p className="text-sm text-ui-muted font-medium">Drop your PDF here or click to browse</p>
                            <p className="text-xs text-ui-faint">PDF only · max 500 MB</p>
                        </>
                    )}
                    <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={onFileChange} />
                </div>
            )}

            {status === 'error' && tooLarge && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 backdrop-blur-md px-4 py-4 flex flex-col gap-2">
                    <p className="text-sm font-semibold text-amber-300">File too large (max {MAX_MB} MB)</p>
                    <p className="text-xs text-amber-300">Split your PDF into smaller parts first, then upload each part separately:</p>
                    <div className="flex gap-3 mt-1">
                        <a href="https://www.ilovepdf.com/split_pdf" target="_blank" rel="noreferrer"
                            className="text-xs font-semibold text-amber-900 bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 px-3 py-1.5 rounded-lg transition-colors">
                            ilovepdf.com →
                        </a>
                        <a href="https://smallpdf.com/split-pdf" target="_blank" rel="noreferrer"
                            className="text-xs font-semibold text-amber-900 bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 px-3 py-1.5 rounded-lg transition-colors">
                            smallpdf.com →
                        </a>
                    </div>
                </div>
            )}

            {status === 'error' && !tooLarge && (
                <div className="rounded-xl bg-ui-danger-bg border border-ui-danger-line backdrop-blur-md px-4 py-3 text-sm text-ui-danger">
                    {errorMsg}
                </div>
            )}

            {status === 'success' && result && (
                <div className="rounded-2xl border border-green-400/30 bg-green-500/10 backdrop-blur-md p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-semibold text-green-300">{result.original_name}</p>
                            <p className="text-xs text-green-400 mt-0.5">{result.char_count.toLocaleString()} characters extracted</p>
                        </div>
                        <button onClick={reset} className="text-xs text-green-400 underline hover:text-green-200 transition-colors cursor-pointer">
                            Upload another
                        </button>
                    </div>
                    <div>
                        <p className="text-xs font-medium text-green-400 mb-2">Text preview</p>
                        <pre className="text-xs text-ui-muted bg-ui-well border border-ui-line rounded-xl p-3 whitespace-pre-wrap max-h-48 overflow-y-auto font-sans">
                            {result.preview}…
                        </pre>
                    </div>
                </div>
            )}
        </>
    );
}

// ─── Audio Tab ───────────────────────────────────────────────────────────────

const AUDIO_MAX_MB = 25;
const ACCEPTED_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/webm', 'audio/ogg'];

function AudioUploader() {
    const navigate = useNavigate();
    const [dragging, setDragging]     = useState(false);
    const [status, setStatus]         = useState('idle');  // idle | uploading | processing | ready | failed
    const [documentId, setDocumentId] = useState(null);
    const [transcription, setTranscription] = useState('');
    const [editText, setEditText]     = useState('');
    const [editing, setEditing]       = useState(false);
    const [saving, setSaving]         = useState(false);
    const [fileName, setFileName]     = useState('');
    const [errorMsg, setErrorMsg]     = useState('');
    const pollRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => () => clearInterval(pollRef.current), []);

    async function upload(file) {
        if (!file) return;

        if (!ACCEPTED_TYPES.includes(file.type)) {
            setErrorMsg('Please select an audio file (mp3, mp4, m4a, wav, or webm).');
            setStatus('failed');
            return;
        }
        if (file.size > AUDIO_MAX_MB * 1024 * 1024) {
            setErrorMsg(`File too large. Whisper API limit is ${AUDIO_MAX_MB} MB.`);
            setStatus('failed');
            return;
        }

        setFileName(file.name);
        setStatus('uploading');
        setErrorMsg('');

        const form = new FormData();
        form.append('audio', file);

        try {
            const { data } = await axios.post('/api/audio/upload', form, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setDocumentId(data.document_id);
            setStatus('processing');
            startPolling(data.document_id);

        } catch (err) {
            setErrorMsg(err.response?.data?.message ?? 'Upload failed. Please try again.');
            setStatus('failed');
        }
    }

    function startPolling(id) {
        clearInterval(pollRef.current);
        pollRef.current = setInterval(async () => {
            try {
                const { data } = await axios.get(`/api/audio/status/${id}`);
                if (data.status === 'ready') {
                    clearInterval(pollRef.current);
                    const text = data.transcription_text ?? '';
                    setTranscription(text);
                    setEditText(text);
                    setStatus('ready');
                } else if (data.status === 'failed') {
                    clearInterval(pollRef.current);
                    setErrorMsg('Transcription failed. Please try again.');
                    setStatus('failed');
                }
            } catch {
                clearInterval(pollRef.current);
                setErrorMsg('Could not reach the server. Please try again.');
                setStatus('failed');
            }
        }, 3000);
    }

    function onDrop(e) {
        e.preventDefault();
        setDragging(false);
        upload(e.dataTransfer.files[0]);
    }

    function onFileChange(e) {
        upload(e.target.files[0]);
        e.target.value = '';
    }

    async function saveEdit() {
        setSaving(true);
        try {
            await axios.patch(`/api/documents/${documentId}`, { extracted_text: editText });
            setTranscription(editText);
            setEditing(false);
        } finally {
            setSaving(false);
        }
    }

    function reset() {
        clearInterval(pollRef.current);
        setStatus('idle');
        setDocumentId(null);
        setTranscription('');
        setEditText('');
        setEditing(false);
        setFileName('');
        setErrorMsg('');
    }

    if (status === 'ready') {
        const wordCount = transcription.trim().split(/\s+/).length;
        return (
            <div className="rounded-2xl border border-green-400/30 bg-green-500/10 backdrop-blur-md p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="font-semibold text-green-300">🎧 {fileName}</p>
                        <p className="text-xs text-green-400 mt-0.5">{wordCount.toLocaleString()} words transcribed</p>
                    </div>
                    <button onClick={reset} className="text-xs text-green-400 underline hover:text-green-200 transition-colors cursor-pointer">
                        Upload another
                    </button>
                </div>

                <div>
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-medium text-green-400">Transcription</p>
                        <button
                            onClick={() => { setEditing(e => !e); setEditText(transcription); }}
                            className="text-xs text-ui-faint hover:text-ui-muted transition-colors cursor-pointer"
                        >
                            {editing ? 'Cancel' : 'Edit'}
                        </button>
                    </div>
                    {editing ? (
                        <div className="flex flex-col gap-2">
                            <textarea
                                value={editText}
                                onChange={e => setEditText(e.target.value)}
                                rows={8}
                                className="w-full text-xs text-ui-muted bg-ui-well border border-ui-line rounded-xl p-3 font-sans resize-y focus:outline-none focus:ring-2 focus:ring-green-400"
                            />
                            <button
                                onClick={saveEdit}
                                disabled={saving}
                                className="self-end text-xs font-semibold text-white bg-green-600 hover:bg-green-700 border border-green-500 px-4 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {saving ? 'Saving…' : 'Save changes'}
                            </button>
                        </div>
                    ) : (
                        <pre className="text-xs text-ui-muted bg-ui-well border border-ui-line rounded-xl p-3 whitespace-pre-wrap max-h-48 overflow-y-auto font-sans">
                            {transcription}
                        </pre>
                    )}
                </div>

                <button
                    onClick={() => navigate(`/generate?doc=${documentId}`)}
                    className="w-full py-3 rounded-xl bg-[color:var(--tone)] hover:bg-[color:var(--tone-hover)] border border-[color:var(--tone)] text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                    Generate Activity →
                </button>
            </div>
        );
    }

    return (
        <>
            {(status === 'idle' || status === 'uploading' || status === 'processing') && (
                <div
                    onClick={() => status === 'idle' && inputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); if (status === 'idle') setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={status === 'idle' ? onDrop : undefined}
                    className={[
                        'border-2 border-dashed rounded-2xl p-14 flex flex-col items-center gap-3 transition-all duration-200',
                        status === 'idle'
                            ? dragging
                                ? 'border-purple-400 bg-purple-500/20 backdrop-blur-md cursor-pointer'
                                : 'ui-card ui-chip-hover border cursor-pointer'
                            : 'ui-card border cursor-default',
                    ].join(' ')}
                >
                    {status === 'processing' ? (
                        <>
                            <Spinner message="" color="text-purple-400" />
                            <p className="text-sm text-ui-muted font-medium">Transcribing audio…</p>
                            <p className="text-xs text-ui-faint">This takes about 20–30 seconds · {fileName}</p>
                        </>
                    ) : status === 'uploading' ? (
                        <Spinner message="Uploading…" color="text-purple-400" textColor="text-ui-muted" />
                    ) : (
                        <>
                            <svg className={`w-12 h-12 transition-colors ${dragging ? 'text-purple-300' : 'text-ui-faint'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                    d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                            </svg>
                            <p className="text-sm text-ui-muted font-medium">Drop your audio file here or click to browse</p>
                            <p className="text-xs text-ui-faint">mp3, mp4, m4a, wav · max 25 MB</p>
                        </>
                    )}
                    <input ref={inputRef} type="file" accept="audio/*" className="hidden" onChange={onFileChange} />
                </div>
            )}

            {status === 'failed' && (
                <div className="rounded-xl bg-ui-danger-bg border border-ui-danger-line backdrop-blur-md px-4 py-4 flex flex-col gap-3">
                    <p className="text-sm text-ui-danger">{errorMsg}</p>
                    <button onClick={reset} className="self-start text-xs font-semibold text-ui-danger bg-ui-danger-bg hover:bg-red-500/20 border border-red-400/40 px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
                        Try again
                    </button>
                </div>
            )}
        </>
    );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function UploadPage() {
    const location = useLocation();
    // Old links (and bookmarks) to the practice tabs now land on the Practice page.
    const practiceTab = ['pronunciation', 'det', 'cambridge'].includes(location.state?.tab) ? location.state.tab : null;
    const [tab, setTab] = useState(practiceTab ? 'presentation' : (location.state?.tab ?? 'presentation'));

    // Working on a lesson (a pack's "+ Add", or the last save): say which, and turn light for an Aurora Business course.
    const [session, setSession] = useState(() => getLessonSession());
    const L = useIsLightUi();   // the whole teacher app is light (2026-12-01)
    useLightUi(isLightCourse(session?.trilha), toneOf(session?.trilha));

    if (practiceTab) return <Navigate to="/practice" state={{ tab: practiceTab }} replace />;

    // Materials (2026-10-08): the lesson's core material first. Audio transcription is hidden — nobody used it
    // and it confused first-time users; `AudioUploader` stays below so it can come back as one line here.
    // Pronunciation / DET / Cambridge moved to their own Practice page (PracticeHubPage).
    const tabs = [
        { id: 'presentation', label: '🎞 Presentation',      active: 'bg-indigo-500/30 border-indigo-400/60 text-indigo-100' },
        { id: 'reading',      label: '📖 Reading Text',      active: 'bg-emerald-500/30 border-emerald-400/60 text-emerald-100' },
        { id: 'pdf',          label: '📄 Course book (PDF)', active: 'bg-[#fc6840]/30 border-[#fc6840]/60 text-[#ffd9c4]' },
        { id: 'essay',        label: '✍️ Essay Feedback',    active: 'bg-fuchsia-500/30 border-fuchsia-400/60 text-fuchsia-100' },
    ];

    return (
        <div className="max-w-2xl mx-auto mt-4 flex flex-col gap-6">
            <div>
                <h2 className={L ? LF.title : 'font-display ui-shell-text text-3xl font-bold text-ui-ink'}>Materials</h2>
                <p className={L ? LF.sub : 'ui-shell-text text-ui-muted mt-1 text-sm'}>Make a lesson’s presentation or reading text, upload a course book, or get feedback on a student’s essay.</p>
            </div>

            {session && (
                <div className={`flex items-center gap-2 text-sm rounded-xl px-4 py-2.5 ${L ? LF.banner : 'bg-[#fc6840]/15 border border-[#fc6840]/35 text-[#fdb08a]'}`}>
                    <span>
                        Making it for: <span className={`font-semibold ${L ? 'text-ui-ink' : 'text-ui-ink'}`}>
                            {TRILHAS[session.trilha]?.label ?? session.trilha} · Lesson {session.lesson}{session.part ?? ''}
                            {session.stage && ` · ${STAGE_LABELS[session.stage]}`}
                        </span>
                    </span>
                    <button type="button" onClick={() => { clearLessonSession(); setSession(null); }}
                        className={`ml-auto text-xs underline cursor-pointer ${L ? 'hover:text-ui-ink' : 'text-[#fdb08a]/80 hover:text-ui-ink'}`}>
                        Change
                    </button>
                </div>
            )}

            <div className="flex flex-wrap gap-2">
                {tabs.map(t => (
                    <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        aria-pressed={tab === t.id}
                        className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                            tab === t.id
                                ? (L ? LF.chipOn : t.active)
                                : (L ? LF.chip : 'ui-chip ui-chip-hover text-ui-muted hover:text-ui-ink')
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === 'presentation' && <PresentationGenerator />}
            {tab === 'reading'      && <ReadingTextGenerator />}
            {tab === 'pdf'          && <PdfUploader />}
            {tab === 'essay'        && <EssayFeedbackGenerator />}
            {tab === 'audio'        && <AudioUploader />}
        </div>
    );
}
