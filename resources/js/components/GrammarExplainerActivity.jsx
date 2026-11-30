import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import SavePanel from '@/components/SavePanel';
import DisplayControls from '@/components/DisplayControls';
import { useDisplay } from '@/hooks/useDisplay';
import { useFullscreen } from '@/hooks/useFullscreen';
import { useIsLightUi } from '@/lib/uiTheme';
import { LightFrame, LightPhoto, LIGHT } from '@/components/light/LightFrame';
import { SlideEditor } from '@/components/MaterialEditors';

const TITLE_SIZES   = ['text-3xl',  'text-4xl',  'text-5xl',  'text-6xl',  'text-7xl'];
const LIGHT_TITLE_SIZES = ['text-2xl', 'text-[26px] sm:text-3xl', 'text-[28px] sm:text-[40px]', 'text-[32px] sm:text-[48px]', 'text-[36px] sm:text-[56px]'];
const RULE_SIZES    = ['text-base', 'text-lg',   'text-xl',   'text-2xl',  'text-3xl'];
const FORM_SIZES    = ['text-sm',   'text-base', 'text-lg',   'text-xl',   'text-2xl'];
const EXAMPLE_SIZES = ['text-sm',   'text-base', 'text-lg',   'text-xl',   'text-2xl'];
const FONT_SIZE_MAX = TITLE_SIZES.length - 1;


const ACCENT = {
    blue:   { text: 'text-blue-300',   bg: 'bg-blue-500/15',   border: 'border-blue-400/25',   dot: 'bg-blue-400',   bar: 'bg-blue-400',   btn: 'bg-blue-600 hover:bg-blue-700'   },
    purple: { text: 'text-purple-300', bg: 'bg-purple-500/15', border: 'border-purple-400/25', dot: 'bg-purple-400', bar: 'bg-purple-400', btn: 'bg-purple-600 hover:bg-purple-700' },
    green:  { text: 'text-green-300',  bg: 'bg-green-500/15',  border: 'border-green-400/25',  dot: 'bg-green-400',  bar: 'bg-green-400',  btn: 'bg-green-600 hover:bg-green-700'  },
    orange: { text: 'text-orange-300', bg: 'bg-orange-500/15', border: 'border-orange-400/25', dot: 'bg-orange-400', bar: 'bg-orange-400', btn: 'bg-orange-600 hover:bg-orange-700' },
    teal:   { text: 'text-teal-300',   bg: 'bg-teal-500/15',   border: 'border-teal-400/25',   dot: 'bg-teal-400',   bar: 'bg-teal-400',   btn: 'bg-teal-600 hover:bg-teal-700'   },
    rose:   { text: 'text-rose-300',   bg: 'bg-rose-500/15',   border: 'border-rose-400/25',   dot: 'bg-rose-400',   bar: 'bg-rose-400',   btn: 'bg-rose-600 hover:bg-rose-700'   },
};

function parseText(text, accentClass) {
    return text.split('**').map((part, i) =>
        i % 2 === 1
            ? <strong key={i} className={`font-bold ${accentClass}`}>{part}</strong>
            : part
    );
}

// hideSave / onComplete: this became reachable by a student (2026-09-24, a teacher can hand one
// over as a take-home reference via Homework) — the Save button and "+ Add activity" 403 for a
// student, same as every other template's hideSave, and there was previously no finish signal at
// all (nothing to record for a teacher's own use). Completion, no score — like the other
// slide/reveal-through templates, it fires once the last slide is reached.
export default function GrammarExplainerActivity({ activity, onClose, onComplete, hideSave, onSaveMaterial }) {
    const [editing, setEditing] = useState(false); // ✎ Edit this slide inside the activity (teacher, saved presentation; 2026-11-29)
    const navigate = useNavigate();
    const [slideIdx, setSlideIdx]         = useState(0);
    const [direction, setDirection]       = useState('next');
    const [bgUrl, setBgUrl]               = useState(null);
    const [showSave, setShowSave]         = useState(false);
    const { sizeIdx: fontSizeIdx, textColor } = useDisplay();
    const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();
    const light = useIsLightUi(); // Aurora Business: the light layout below

    const slides = activity.slides;
    const slide  = slides[slideIdx];
    const total  = slides.length;
    const accent = ACCENT[slide?.color] ?? ACCENT.blue;

    useEffect(() => {
        axios.get('/api/background', { params: { topic: activity.keyword || activity.topic } })
            .then(({ data }) => setBgUrl(data.url))
            .catch(() => null);
    }, []);

    useEffect(() => {
        if (slideIdx === total - 1) onComplete?.({});
    }, [slideIdx, total]);

    useEffect(() => {
        function onKey(e) {
            if (e.code === 'Space' || e.code === 'ArrowRight') {
                e.preventDefault();
                if (slideIdx < total - 1) { setDirection('next'); setSlideIdx(i => i + 1); }
            }
            if (e.code === 'ArrowLeft') {
                e.preventDefault();
                if (slideIdx > 0) { setDirection('prev'); setSlideIdx(i => i - 1); }
            }
            if (e.code === 'KeyF') toggleFullscreen();
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [slideIdx, total]);

    function handleNext() {
        if (slideIdx < total - 1) { setDirection('next'); setSlideIdx(i => i + 1); }
    }
    function handlePrev() {
        if (slideIdx > 0) { setDirection('prev'); setSlideIdx(i => i - 1); }
    }
    function goTo(i) {
        setDirection(i > slideIdx ? 'next' : 'prev');
        setSlideIdx(i);
    }

    const bgStyle = bgUrl
        ? { backgroundImage: `url(${bgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
        : { background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' };

    // Print-only view — all slides rendered, one per page (both themes).
    const printView = (
        <div className="pres-print-root" style={{ display: 'none' }}>
            {slides.map((s, i) => {
                const a = ACCENT[s.color] ?? ACCENT.blue;
                return (
                    <div key={i} className="pres-print-slide">
                        <p className="pres-print-meta">{activity.topic} · slide {i + 1} of {total}</p>
                        <h2 className={`pres-print-title ${a.text}`}>{s.title}</h2>
                        <div className="pres-print-rule">{parseText(s.rule, a.text)}</div>
                        {s.form && (
                            <div className="pres-print-form">
                                <p className="pres-print-form-label">Form</p>
                                <p className="pres-print-form-text">{parseText(s.form, a.text)}</p>
                            </div>
                        )}
                        <div className="pres-print-examples">
                            {s.examples.map((ex, j) => (
                                <div key={j} className="pres-print-example">
                                    <span className={`pres-print-example-num ${a.text}`}>{j + 1}.</span>
                                    <span className="pres-print-example-text">{parseText(ex, a.text)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );

    // Aurora Business light layout: one accent (coral) instead of a colour per slide; the rule on a tinted card,
    // the form on grey, examples on white cards; the photo sits top-left above the rule, never behind the text.
    if (light) {
        const strong = 'text-[color:var(--tone-ink)]';
        return (
            <>
                <div className="print:hidden">
                    <LightFrame
                        eyebrow={`Presentation · slide ${slideIdx + 1} of ${total}`} title={activity.topic}
                        extra={<>
                            {onSaveMaterial && !editing && <button type="button" onClick={() => setEditing(true)} className={LIGHT.iconBtn} title="Edit this slide" data-testid="slide-edit">✎ Edit slide</button>}
                            <button type="button" onClick={() => window.print()} className={`${LIGHT.iconBtn} hidden md:grid`} title="Download as PDF">PDF</button>
                        </>}
                        onSave={hideSave ? null : () => setShowSave(true)} isFullscreen={isFullscreen} onFullscreen={toggleFullscreen} onClose={onClose}
                        overlay={!hideSave && showSave ? <SavePanel activity={activity} onDone={() => setShowSave(false)} /> : null}
                    >
                        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-4 sm:py-7 flex flex-col gap-5">
                            <nav className="flex flex-wrap items-center gap-1.5" aria-label="Slides">
                                {slides.map((s, i) => (
                                    <button key={i} type="button" onClick={() => goTo(i)} aria-label={`Slide ${i + 1}: ${s.title}`} aria-current={i === slideIdx ? 'step' : undefined}
                                        className="h-6 grid place-items-center cursor-pointer px-0.5">
                                        <span className={`block h-2 rounded-full transition-all duration-300 ${i === slideIdx ? 'w-7 bg-[color:var(--tone)]' : i < slideIdx ? 'w-2.5 bg-[#F4A98C]' : 'w-2.5 bg-[#C6CCD6] hover:bg-[#9AA3B2]'}`} />
                                    </button>
                                ))}
                            </nav>
                            {editing ? (
                                <SlideEditor key={slideIdx} slide={slide} index={slideIdx} onCancel={() => setEditing(false)}
                                    onSave={async changed => {
                                        await onSaveMaterial({ slides: slides.map((sl, i) => (i === slideIdx ? changed : { title: sl.title, rule: sl.rule ?? '', form: sl.form ?? '', examples: sl.examples ?? [] })) });
                                        setEditing(false);
                                    }} />
                            ) : <>
                            <div key={`${slideIdx}-${direction}`} className={`slide-content flex flex-col gap-4 sm:gap-5 ${direction === 'next' ? 'pres-enter-right' : 'pres-enter-left'}`}>
                                <h1 className={`stagger-block font-display ${LIGHT_TITLE_SIZES[fontSizeIdx]} font-semibold leading-tight`}>{slide.title}</h1>
                                {/* Photo top-left, growing to fill the height beside the examples, so neither column ends in
                                    a block of empty space (2026-11-12, Thiago: the old photo-above-examples layout left the
                                    left side empty while the examples ran down the right). */}
                                <div className="flex flex-col md:flex-row gap-5 sm:gap-7">
                                    <div className="md:w-[48%] shrink-0 flex flex-col gap-4 sm:gap-5">
                                        <LightPhoto url={bgUrl} className="stagger-block h-[140px] sm:h-[190px] md:h-auto md:flex-1 md:min-h-[190px] shrink-0" />
                                        <div className="stagger-block rounded-2xl bg-[color:var(--tone-soft)] border border-[#F4C3AE] px-5 sm:px-7 py-5">
                                            <p className={`${RULE_SIZES[fontSizeIdx]} leading-relaxed`}>{parseText(slide.rule, strong)}</p>
                                        </div>
                                        {slide.form && (
                                            <div className="stagger-block rounded-2xl bg-white border border-[#DDE1E8] px-5 sm:px-7 py-4">
                                                <p className={`${LIGHT.eyebrow} mb-2`}>Form</p>
                                                <p className={`${FORM_SIZES[fontSizeIdx]} font-mono leading-relaxed`}>{parseText(slide.form, strong)}</p>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0 flex flex-col gap-3">
                                        <p className={`stagger-block ${LIGHT.eyebrow}`}>Examples</p>
                                        {slide.examples.map((ex, i) => (
                                            <div key={i} className="stagger-block rounded-2xl bg-white border border-[#DDE1E8] px-5 sm:px-6 py-4 flex items-baseline gap-3">
                                                <span className="text-[color:var(--tone-ink)] font-bold text-[15px] shrink-0">{i + 1}.</span>
                                                <p className={`${EXAMPLE_SIZES[fontSizeIdx]} leading-relaxed`}>{parseText(ex, strong)}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-wrap justify-end gap-3">
                                <button type="button" onClick={handlePrev} disabled={slideIdx === 0} className={`${LIGHT.secondary} disabled:opacity-40 disabled:cursor-default`}>← Previous</button>
                                <button type="button" onClick={handleNext} disabled={slideIdx === total - 1} className={LIGHT.primary}>{slideIdx === total - 1 ? 'Last slide' : 'Next slide'}</button>
                            </div>
                            </>}
                        </div>
                    </LightFrame>
                </div>
                {printView}
            </>
        );
    }

    return (
      <>
        <div className="fixed inset-0 flex flex-col z-50 print:hidden" style={bgStyle}>
            <div className="absolute inset-0 bg-black/55" />

            {!hideSave && showSave && <SavePanel activity={activity} onDone={() => setShowSave(false)} />}

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between px-8 py-4">
                <div className="flex items-center gap-3">
                    <span className="text-white/60 text-sm font-medium">{slideIdx + 1} / {total}</span>
                    <div className="flex items-center gap-1.5">
                        {slides.map((s, i) => {
                            const a = ACCENT[s.color] ?? ACCENT.blue;
                            return (
                                <button key={i} onClick={() => goTo(i)}
                                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${a.dot} ${i === slideIdx ? 'w-6 opacity-100' : 'w-2 opacity-30 hover:opacity-70'}`}
                                />
                            );
                        })}
                    </div>
                </div>
                <div className="flex items-center gap-5">
                    <DisplayControls />
                    {!hideSave && <button onClick={() => setShowSave(true)} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer">Save</button>}
                    {!hideSave && <button onClick={() => navigate('/generate')} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer" title="Generate another activity">+ Add activity</button>}
                    <button onClick={() => window.print()} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer" title="Download as PDF">⬇ PDF</button>
                    <button onClick={toggleFullscreen} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer" title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}>
                        {isFullscreen ? '⊡' : '⛶'}
                    </button>
                    <button onClick={onClose} className="text-white/40 hover:text-white text-sm transition-colors cursor-pointer">✕</button>
                </div>
            </div>

            {/* Progress bar */}
            <div className="relative z-10 px-8">
                <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                    <div className={`h-1 ${accent.bar} rounded-full transition-all duration-500`}
                        style={{ width: `${((slideIdx + 1) / total) * 100}%` }} />
                </div>
            </div>

            {/* Slide content — split-screen, CSS-driven stagger. On a phone the panels stack (flex-col)
                instead of sitting side by side, so this needs to scroll like any other stacked split-
                screen (True/False, MC Reading) — overflow-hidden here trapped the Prev/Next buttons
                below the fold with no way to reach them whenever the left panel (title + rule) ran tall,
                which is most slides. md:overflow-hidden keeps the desktop split exactly as it was. */}
            <div className="relative z-10 flex-1 flex px-4 md:px-12 py-6 overflow-y-auto md:overflow-hidden">
                <div
                    key={`${slideIdx}-${direction}`}
                    className={`slide-content w-full h-auto min-h-full md:h-full flex flex-col md:flex-row gap-8 ${direction === 'next' ? 'pres-enter-right' : 'pres-enter-left'}`}
                >
                    {/* Left panel — title, rule, form */}
                    <div className="md:w-[56%] shrink-0 flex flex-col justify-center gap-5 min-h-0">
                        <div className="stagger-block">
                            <p className="text-white/40 text-xs uppercase tracking-widest mb-1">{activity.topic}</p>
                            <h2 className={`${TITLE_SIZES[fontSizeIdx]} font-bold ${textColor} leading-tight`}>
                                {slide.title}
                            </h2>
                        </div>

                        <div className={`stagger-block rounded-xl ${accent.bg} ${accent.border} border px-6 py-5`}>
                            <p className={`${RULE_SIZES[fontSizeIdx]} ${textColor} leading-relaxed`}>
                                {parseText(slide.rule, accent.text)}
                            </p>
                        </div>

                        {slide.form && (
                            <div className="stagger-block rounded-xl bg-black/35 border border-white/12 px-6 py-4">
                                <p className="text-white/35 text-xs uppercase tracking-widest mb-2">Form</p>
                                <p className={`${FORM_SIZES[fontSizeIdx]} font-mono ${textColor} leading-relaxed`}>
                                    {parseText(slide.form, accent.text)}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Right panel — examples (scrollable) + navigation pinned at bottom. flex-1/min-h-0/
                        overflow-y-auto only make sense once the desktop split gives this column a fixed
                        height to scroll within (md:) — on mobile the page itself scrolls instead, so the
                        examples just flow naturally and the buttons sit right after them. */}
                    <div className="flex flex-col md:flex-1 md:min-h-0">
                        <div className="stagger-block flex flex-col gap-3 pr-2 md:flex-1 md:min-h-0 md:overflow-y-auto">
                            {slide.examples.map((ex, i) => (
                                <div key={i} className="rounded-xl bg-black/25 border border-white/10 px-6 py-4 flex items-baseline gap-3 shrink-0">
                                    <span className={`${accent.text} font-bold text-sm shrink-0`}>{i + 1}.</span>
                                    <p className={`${EXAMPLE_SIZES[fontSizeIdx]} ${textColor} leading-relaxed`}>
                                        {parseText(ex, accent.text)}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="stagger-block flex justify-center gap-3 pt-4 shrink-0">
                            <button onClick={handlePrev} disabled={slideIdx === 0}
                                className="bg-white/15 hover:bg-white/25 disabled:opacity-25 disabled:cursor-default text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer">
                                ← Prev
                            </button>
                            <button onClick={handleNext} disabled={slideIdx === total - 1}
                                className={`${accent.btn} disabled:opacity-25 disabled:cursor-default text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer`}>
                                Next →
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {printView}
      </>
    );
}
