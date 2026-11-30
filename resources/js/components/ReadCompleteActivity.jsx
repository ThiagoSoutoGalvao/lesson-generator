import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import SavePanel from '@/components/SavePanel';
import DisplayControls from '@/components/DisplayControls';
import { useDisplay } from '@/hooks/useDisplay';
import { useFullscreen } from '@/hooks/useFullscreen';
import { useIsLightUi } from '@/lib/uiTheme';
import { LightPassage } from '@/components/OpenClozeActivity';

const FONT_SIZES = ['text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl'];

// Light theme (2026-12-01): passage / sentence sizes, indexed by the Display panel's size.
const L_TEXT = ['text-[17px]', 'text-[19px] sm:text-[21px]', 'text-[21px] sm:text-[24px]', 'text-[24px] sm:text-[28px]', 'text-[27px] sm:text-[32px]'];

// DET-style Read and Complete: a passage where each gapped word shows its first
// letters, the rest as underscores. Teacher clicks a gap to reveal the whole
// word. Same reveal model as OpenClozeActivity.
//
// The gap span carries its own horizontal margin so it reads as a separate word
// even though Laravel's global TrimStrings middleware strips the edge spaces the
// text parts carried when the activity is saved (same reason ClozeActivity's
// blanks use mx-0.5).
export default function ReadCompleteActivity({ activity, onClose, onComplete, hideSave }) {
    const [revealed, setRevealed]      = useState(new Set());
    const [bgUrl, setBgUrl]            = useState(null);
    const [showSave, setShowSave]      = useState(false);
    const { sizeIdx: fontSizeIdx, textColor } = useDisplay();
    const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();
    const light = useIsLightUi();

    const processedParts = useMemo(() => {
        let counter = 0;
        return (activity.parts ?? []).map(part =>
            part.answer !== undefined ? { ...part, blankIndex: counter++ } : part
        );
    }, [activity]);

    const totalBlanks = processedParts.filter(p => p.answer !== undefined).length;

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
        <LightPassage eyebrow="Read and complete" activity={activity} parts={processedParts} total={totalBlanks} revealed={revealed}
            onReveal={revealBlank} onRevealAll={revealAll} size={L_TEXT[fontSizeIdx]} hideSave={hideSave} showSave={showSave} setShowSave={setShowSave}
            isFullscreen={isFullscreen} onFullscreen={toggleFullscreen} onClose={onClose}
            gap={(part, isRev) => isRev ? part.answer : <>{part.given}<span className="text-[#8A90A0] tracking-widest">{'_'.repeat(Math.max(1, part.answer.length - part.given.length))}</span></>} />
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
                            if (isRev) {
                                return <mark key={i} className="mx-1 bg-yellow-400/25 text-yellow-300 font-bold rounded px-1 not-italic">{part.answer}</mark>;
                            }
                            const missing = Math.max(1, part.answer.length - part.given.length);
                            return (
                                <span key={i} onClick={() => revealBlank(part.blankIndex)}
                                    className="inline-block mx-1 font-bold text-white/85 hover:text-white transition-colors cursor-pointer"
                                    title="Click to reveal">
                                    {part.given}<span className="text-white/40 tracking-widest">{'_'.repeat(missing)}</span>
                                </span>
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
