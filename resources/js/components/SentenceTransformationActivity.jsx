import { useEffect, useState } from 'react';
import axios from 'axios';
import SavePanel from '@/components/SavePanel';
import DisplayControls from '@/components/DisplayControls';
import { useDisplay } from '@/hooks/useDisplay';
import { useFullscreen } from '@/hooks/useFullscreen';
import { useIsLightUi } from '@/lib/uiTheme';
import { LightFrame, LightProgress, LIGHT } from '@/components/light/LightFrame';

const FONT_SIZES = ['text-lg', 'text-xl', 'text-2xl', 'text-3xl', 'text-4xl'];
// Light theme (2026-12-01): sentence sizes, indexed by the Display panel's size.
const L_TEXT = ['text-[18px] sm:text-[20px]', 'text-[20px] sm:text-[23px]', 'text-[23px] sm:text-[27px]', 'text-[26px] sm:text-[31px]', 'text-[29px] sm:text-[35px]'];

export default function SentenceTransformationActivity({ activity, onClose, onComplete, hideSave }) {
    const [index, setIndex]             = useState(0);
    const [revealed, setRevealed]       = useState(false);
    const [bgUrl, setBgUrl]             = useState(null);
    const [showSave, setShowSave]       = useState(false);
    const { sizeIdx: fontSizeIdx, textColor } = useDisplay();
    const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();
    const light = useIsLightUi();

    const items = activity.items;
    const item  = items[index];
    const total = items.length;

    useEffect(() => {
        if (light) return;
        axios.get('/api/background', { params: { topic: activity.keyword || activity.topic } })
            .then(({ data }) => setBgUrl(data.url))
            .catch(() => null);
    }, []);

    useEffect(() => {
        function onKey(e) {
            if (e.code === 'Space') { e.preventDefault(); revealed ? handleNext() : setRevealed(true); }
            if (e.code === 'KeyF') toggleFullscreen();
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [index, revealed]);

    function handleNext() {
        if (index < total - 1) { setIndex(i => i + 1); setRevealed(false); }
    }

    function handlePrev() {
        if (index > 0) { setIndex(i => i - 1); setRevealed(false); }
    }

    // Student app (Phase S4): reveal-only, no end screen — completion fires when
    // the student reveals the answer on the last item.
    useEffect(() => {
        if (index === total - 1 && revealed) onComplete?.({});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [index, revealed]);

    if (light) {
        const t = L_TEXT[fontSizeIdx];
        return (
            <LightItemFrame eyebrow="Key word transformation" activity={activity} index={index} total={total} revealed={revealed}
                onReveal={() => setRevealed(true)} onNext={handleNext} onPrev={handlePrev}
                hideSave={hideSave} showSave={showSave} setShowSave={setShowSave} isFullscreen={isFullscreen} onFullscreen={toggleFullscreen} onClose={onClose}>
                <div className="flex flex-col gap-1.5">
                    <span className={LIGHT.eyebrow}>Original</span>
                    <p className={`${t} leading-snug`}>{item.original}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <span className={LIGHT.eyebrow}>Key word</span>
                    <span className="rounded-lg px-3 py-1 font-bold tracking-[0.12em] text-white bg-[color:var(--tone)] text-[18px] sm:text-[20px]" data-testid="key-word">{item.key_word}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                    <span className={LIGHT.eyebrow}>Complete</span>
                    {revealed
                        ? <p className={`${t} leading-snug font-semibold text-[#1E7A4C] bg-[#E5F4EC] rounded-xl px-4 py-3`} data-testid="answer">{item.answer}</p>
                        : <p className={`${t} leading-snug`}>{item.stem} <span className="inline-block min-w-[140px] border-b-2 border-[#C9CED8] align-baseline">&nbsp;</span></p>}
                </div>
            </LightItemFrame>
        );
    }

    const bgStyle = bgUrl
        ? { backgroundImage: `url(${bgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
        : { background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2027 100%)' };

    return (
        <div className="fixed inset-0 flex flex-col z-50" style={bgStyle}>
            <div className="absolute inset-0 bg-black/50" />

            {!hideSave && showSave && <SavePanel activity={activity} onDone={() => setShowSave(false)} />}

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between px-8 py-4">
                <span className="text-white/70 text-sm font-medium">Item {index + 1} / {total}</span>
                <div className="flex items-center gap-5">
                    <DisplayControls />
                    {!hideSave && <button onClick={() => setShowSave(true)} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer">Save</button>}
                    <button onClick={toggleFullscreen} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer" title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}>
                        {isFullscreen ? '⊡' : '⛶'}
                    </button>
                    <button onClick={onClose} className="text-white/40 hover:text-white text-sm transition-colors cursor-pointer">✕</button>
                </div>
            </div>

            {/* Progress bar */}
            <div className="relative z-10 px-8">
                <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                    <div className="h-1 bg-blue-400 rounded-full transition-all duration-500" style={{ width: `${((index + 1) / total) * 100}%` }} />
                </div>
            </div>

            {/* Main content */}
            {/* Top-aligned + scrollable, not centered — a long original/answer
                sentence can't push Prev/Next off-screen on a phone. */}
            <div className="relative z-10 flex-1 flex flex-col items-center px-8 gap-6 overflow-y-auto py-8">
                <div className="max-w-2xl w-full flex flex-col gap-5">

                    <p className="text-white/45 text-xs uppercase tracking-widest text-center">{activity.instruction}</p>

                    <div className="rounded-2xl bg-black/30 backdrop-blur-sm border border-white/15 overflow-hidden">

                        {/* Original sentence */}
                        <div className="px-8 py-6 border-b border-white/10">
                            <p className="text-white/45 text-xs uppercase tracking-widest mb-3">Original</p>
                            <p className={`${textColor} ${FONT_SIZES[fontSizeIdx]} leading-snug`}>{item.original}</p>
                        </div>

                        {/* Key word */}
                        <div className="px-8 py-4 border-b border-white/10 flex items-center gap-3">
                            <p className="text-white/45 text-xs uppercase tracking-widest">Key word</p>
                            <span className="text-yellow-300 font-bold text-lg tracking-widest">{item.key_word}</span>
                        </div>

                        {/* Stem + answer */}
                        <div className="px-8 py-6">
                            <p className="text-white/45 text-xs uppercase tracking-widest mb-3">Complete</p>
                            {revealed ? (
                                <p className={`text-green-300 ${FONT_SIZES[fontSizeIdx]} leading-snug font-medium`}>{item.answer}</p>
                            ) : (
                                <p className={`${textColor} ${FONT_SIZES[fontSizeIdx]} leading-snug`}>
                                    {item.stem}{' '}
                                    <span className="border-b-2 border-white/40 text-white/20 pl-2 pr-16">&nbsp;</span>
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-center gap-4">
                        <button onClick={handlePrev} disabled={index === 0}
                            className="bg-white/20 hover:bg-white/30 disabled:opacity-30 disabled:cursor-default text-white font-semibold px-6 py-3 rounded-xl text-base transition-colors cursor-pointer">← Prev</button>
                        {!revealed ? (
                            <button onClick={() => setRevealed(true)}
                                className="bg-white/20 hover:bg-white/30 text-white font-semibold px-8 py-3 rounded-xl text-base transition-colors cursor-pointer">Reveal</button>
                        ) : (
                            <button onClick={handleNext} disabled={index === total - 1}
                                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-30 disabled:cursor-default text-white font-semibold px-8 py-3 rounded-xl text-base transition-colors cursor-pointer">Next →</button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

/**
 * The light-theme screen for one item at a time with Reveal → Next (2026-12-01), shared by Key Word Transformation and
 * Word Formation: frame, progress, the item card (the template draws its rows inside) and the buttons.
 */
export function LightItemFrame({ eyebrow, activity, index, total, revealed, onReveal, onNext, onPrev, children, hideSave, showSave, setShowSave, isFullscreen, onFullscreen, onClose }) {
    const last = index === total - 1;
    return (
        <LightFrame eyebrow={eyebrow} title={activity.topic || eyebrow}
            extra={<span className="hidden sm:flex"><LightProgress index={index} total={total} label="Item" /></span>}
            onSave={hideSave ? undefined : () => setShowSave(true)}
            isFullscreen={isFullscreen} onFullscreen={onFullscreen} onClose={onClose}
            overlay={!hideSave && showSave ? <SavePanel activity={activity} onDone={() => setShowSave(false)} /> : null}>
            <div className="max-w-3xl mx-auto px-4 sm:px-8 py-4 sm:py-8 flex flex-col gap-4 sm:gap-5">
                <section aria-label="Item" className={`${LIGHT.card} p-5 sm:p-8 flex flex-col gap-5`} data-testid="light-item">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={LIGHT.chip}>{activity.instruction || eyebrow}</p>
                        <span className="sm:hidden text-[14px] text-[#4A5163] font-medium">Item {index + 1} of {total}</span>
                    </div>
                    {children}
                </section>
                {revealed && last && (
                    <section aria-label="Done" className={`${LIGHT.glowCard} p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4`}>
                        <div className="flex-1"><p className={LIGHT.chip}>Last item</p>
                            <h2 className="font-display text-[22px] sm:text-[26px] font-semibold leading-tight mt-1">All {total} items done</h2></div>
                        {onClose && <button type="button" onClick={onClose} className={LIGHT.primary}>Close</button>}
                    </section>
                )}
                <div className="flex flex-wrap justify-between gap-3">
                    <button type="button" onClick={onPrev} disabled={index === 0} className={`${LIGHT.secondary} disabled:opacity-40 disabled:cursor-default`}>← Previous</button>
                    {!revealed
                        ? <button type="button" onClick={onReveal} className={LIGHT.primary}>Reveal</button>
                        : !last && <button type="button" onClick={onNext} className={LIGHT.primary}>Next →</button>}
                </div>
            </div>
        </LightFrame>
    );
}
