import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import SavePanel from '@/components/SavePanel';
import DisplayControls from '@/components/DisplayControls';
import { useDisplay } from '@/hooks/useDisplay';
import { useFullscreen } from '@/hooks/useFullscreen';
import { useIsLightUi } from '@/lib/uiTheme';
import { LightFrame, LightProgress, LIGHT } from '@/components/light/LightFrame';

const FONT_SIZES = ['text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl'];

// Light theme (2026-12-01): passage / sentence sizes, indexed by the Display panel's size.
const L_TEXT = ['text-[17px]', 'text-[19px] sm:text-[21px]', 'text-[21px] sm:text-[24px]', 'text-[24px] sm:text-[28px]', 'text-[27px] sm:text-[32px]'];

// Cambridge-style Open Cloze: a connected passage with single-word gaps and no
// word bank. Teacher clicks a gap to reveal the answer. Same presentation model
// as ClozeActivity, without the word bank.
export default function OpenClozeActivity({ activity, onClose, onComplete, hideSave }) {
    const [revealed, setRevealed]      = useState(new Set());
    const [bgUrl, setBgUrl]            = useState(null);
    const [showSave, setShowSave]      = useState(false);
    const { sizeIdx: fontSizeIdx, textColor } = useDisplay();
    const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();
    const light = useIsLightUi();

    const processedParts = useMemo(() => {
        let counter = 0;
        return (activity.parts ?? []).map(part =>
            part.blank !== undefined ? { ...part, blankIndex: counter++ } : part
        );
    }, [activity]);

    const totalBlanks = processedParts.filter(p => p.blank !== undefined).length;

    useEffect(() => {
        if (light) return;
        axios.get('/api/background', { params: { topic: activity.keyword || activity.topic } })
            .then(({ data }) => setBgUrl(data.url))
            .catch(() => null);
    }, []);

    useEffect(() => {
        function onKey(e) { if (e.code === 'KeyF') toggleFullscreen(); }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    // Student app (Phase S4): reveal-only — completion once every blank is revealed.
    const complete = totalBlanks > 0 && revealed.size === totalBlanks;
    useEffect(() => {
        if (complete) onComplete?.({});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [complete]);

    function revealBlank(idx) { setRevealed(r => new Set([...r, idx])); }
    function revealAll() { setRevealed(new Set(Array.from({ length: totalBlanks }, (_, i) => i))); }

    if (light) return (
        <LightPassage eyebrow="Open cloze" activity={activity} parts={processedParts} total={totalBlanks} revealed={revealed}
            onReveal={revealBlank} onRevealAll={revealAll} size={L_TEXT[fontSizeIdx]} hideSave={hideSave} showSave={showSave} setShowSave={setShowSave}
            isFullscreen={isFullscreen} onFullscreen={toggleFullscreen} onClose={onClose}
            gap={(part, isRev) => isRev ? part.blank : <span className="text-[#8A90A0]">{part.blankIndex + 1}</span>} />
    );

    const bgStyle = bgUrl
        ? { backgroundImage: `url(${bgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
        : { background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2027 100%)' };

    return (
        <div className="fixed inset-0 flex flex-col z-50" style={bgStyle}>
            <div className="absolute inset-0 bg-black/55" />

            {!hideSave && showSave && <SavePanel activity={activity} onDone={() => setShowSave(false)} />}

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between px-8 py-4">
                <span className="text-white/70 text-sm font-medium">{revealed.size} / {totalBlanks} revealed</span>
                <div className="flex items-center gap-5">
                    <DisplayControls />
                    {!hideSave && <button onClick={() => setShowSave(true)} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer">Save</button>}
                    <button onClick={toggleFullscreen} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer" title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}>
                        {isFullscreen ? '⊡' : '⛶'}
                    </button>
                    <button onClick={onClose} className="text-white/40 hover:text-white text-sm transition-colors cursor-pointer">✕</button>
                </div>
            </div>

            {/* Main content */}
            {/* items-center is fine (horizontal); justify-center + overflow-y-auto
                on the same axis is the trap — dropped so a long passage can't
                trap its own top out of scroll range. */}
            <div className="relative z-10 flex-1 flex flex-col items-center px-8 gap-6 overflow-y-auto py-6">

                {activity.instruction && (
                    <p className="text-white/50 text-sm uppercase tracking-widest text-center">{activity.instruction}</p>
                )}

                <div className="max-w-4xl w-full rounded-2xl bg-black/30 backdrop-blur-sm border border-white/15 px-8 py-6">
                    <p className={`${textColor} ${FONT_SIZES[fontSizeIdx]} leading-loose`}>
                        {processedParts.map((part, i) => {
                            if (part.text !== undefined) return <span key={i}>{part.text}</span>;
                            const isRev = revealed.has(part.blankIndex);
                            return isRev ? (
                                <mark key={i} className="bg-yellow-400/25 text-yellow-300 font-bold rounded px-1 not-italic">{part.blank}</mark>
                            ) : (
                                <button key={i} onClick={() => revealBlank(part.blankIndex)}
                                    className="inline-block border-b-2 border-white/50 hover:border-white text-white/40 hover:text-white/70 min-w-[64px] text-center transition-colors cursor-pointer mx-0.5"
                                    title="Click to reveal">({part.blankIndex + 1})</button>
                            );
                        })}
                    </p>
                </div>

                {revealed.size < totalBlanks && (
                    <button onClick={revealAll} className="bg-white/20 hover:bg-white/30 text-white font-semibold px-8 py-3 rounded-xl text-base transition-colors cursor-pointer">Reveal All</button>
                )}
                {totalBlanks > 0 && revealed.size === totalBlanks && (
                    <button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-xl text-base transition-colors cursor-pointer">Close</button>
                )}
            </div>
        </div>
    );
}

/**
 * The light-theme passage with gaps the teacher reveals one by one (2026-12-01), shared by Open Cloze and Read &
 * Complete. `gap(part, revealed)` draws a gap's face; the rest — frame, counter, Reveal all, the done card — is here.
 */
export function LightPassage({ eyebrow, activity, parts, total, revealed, onReveal, onRevealAll, size, gap, hideSave, showSave, setShowSave, isFullscreen, onFullscreen, onClose }) {
    const done = total > 0 && revealed.size === total;
    return (
        <LightFrame eyebrow={eyebrow} title={activity.topic || eyebrow}
            extra={<span className="text-[14px] sm:text-[16px] text-[#4A5163] font-medium whitespace-nowrap" data-testid="revealed-count">{revealed.size} of {total} revealed</span>}
            onSave={hideSave ? undefined : () => setShowSave(true)}
            isFullscreen={isFullscreen} onFullscreen={onFullscreen} onClose={onClose}
            overlay={!hideSave && showSave ? <SavePanel activity={activity} onDone={() => setShowSave(false)} /> : null}>
            <div className="max-w-4xl mx-auto px-4 sm:px-8 py-4 sm:py-8 flex flex-col gap-4 sm:gap-5">
                <section aria-label="Text" className={`${LIGHT.card} p-5 sm:p-8 flex flex-col gap-4`}>
                    <p className={LIGHT.chip}>{activity.instruction || 'Tap a gap to show the word'}</p>
                    <p className={`${size} leading-loose`}>
                        {parts.map((part, i) => {
                            if (part.text !== undefined) return <span key={i}>{part.text}</span>;
                            const isRev = revealed.has(part.blankIndex);
                            return isRev
                                ? <span key={i} data-gap-revealed className="font-bold mx-1 px-1.5 rounded text-[#1E7A4C] bg-[#E5F4EC]">{gap(part, true)}</span>
                                : (
                                    <button key={i} type="button" onClick={() => onReveal(part.blankIndex)} data-gap={part.blankIndex + 1} title="Show the word"
                                        className="inline-block min-w-[72px] text-center mx-1 px-2 rounded-md font-semibold align-baseline border-b-2 border-[#C9CED8] hover:border-[color:var(--tone)] hover:bg-[color:var(--tone-soft)] cursor-pointer">
                                        {gap(part, false)}
                                    </button>
                                );
                        })}
                    </p>
                </section>
                {done ? (
                    <section aria-label="Done" className={`${LIGHT.glowCard} p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4`}>
                        <div className="flex-1"><p className={LIGHT.chip}>All gaps shown</p>
                            <h2 className="font-display text-[22px] sm:text-[26px] font-semibold leading-tight mt-1">{total} gaps, all revealed</h2></div>
                        {onClose && <button type="button" onClick={onClose} className={LIGHT.primary}>Close</button>}
                    </section>
                ) : (
                    <div className="flex justify-end"><button type="button" onClick={onRevealAll} className={LIGHT.secondary}>Reveal all</button></div>
                )}
            </div>
        </LightFrame>
    );
}
