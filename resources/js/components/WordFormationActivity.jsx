import { useEffect, useState } from 'react';
import axios from 'axios';
import SavePanel from '@/components/SavePanel';
import DisplayControls from '@/components/DisplayControls';
import { useDisplay } from '@/hooks/useDisplay';
import { useFullscreen } from '@/hooks/useFullscreen';
import { useIsLightUi } from '@/lib/uiTheme';
import { LIGHT } from '@/components/light/LightFrame';
import { LightItemFrame } from '@/components/SentenceTransformationActivity';

const ROOT_SIZES     = ['text-3xl', 'text-4xl', 'text-5xl', 'text-6xl', 'text-7xl'];
const SENTENCE_SIZES = ['text-lg',  'text-xl',   'text-2xl', 'text-3xl', 'text-4xl'];
const FORM_SIZES     = ['text-sm',  'text-base', 'text-lg',  'text-xl',  'text-2xl'];
const LABEL_SIZES    = ['text-[10px]', 'text-xs', 'text-sm', 'text-base', 'text-lg'];
// Light theme (2026-12-01)
const L_TEXT = ['text-[18px] sm:text-[20px]', 'text-[20px] sm:text-[23px]', 'text-[23px] sm:text-[27px]', 'text-[26px] sm:text-[31px]', 'text-[29px] sm:text-[35px]'];
const L_ROOT = ['text-[28px] sm:text-[32px]', 'text-[32px] sm:text-[38px]', 'text-[38px] sm:text-[46px]', 'text-[44px] sm:text-[54px]', 'text-[50px] sm:text-[62px]'];

export default function WordFormationActivity({ activity, onClose, onComplete, hideSave }) {
    const [index, setIndex]         = useState(0);
    const [revealed, setRevealed]   = useState(false);
    const [bgUrl, setBgUrl]         = useState(null);
    const [showSave, setShowSave]   = useState(false);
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

    function renderSentence(sentence, answer, isRevealed) {
        const parts = sentence.split('___');
        if (parts.length < 2) return <span>{sentence}</span>;
        return (
            <>
                {parts[0]}
                {isRevealed
                    ? <mark className="bg-green-400/25 text-green-300 font-bold rounded px-2 not-italic mx-0.5">{answer}</mark>
                    : <span className="inline-block border-b-2 border-white/50 min-w-[100px] mx-1 text-center text-white/20">___</span>
                }
                {parts.slice(1).join('___')}
            </>
        );
    }

    if (light) {
        const parts = item.sentence.split('___');
        return (
            <LightItemFrame eyebrow="Word formation" activity={activity} index={index} total={total} revealed={revealed}
                onReveal={() => setRevealed(true)} onNext={handleNext} onPrev={handlePrev}
                hideSave={hideSave} showSave={showSave} setShowSave={setShowSave} isFullscreen={isFullscreen} onFullscreen={toggleFullscreen} onClose={onClose}>
                <div className="flex justify-center">
                    <span className={`${L_ROOT[fontSizeIdx]} font-display font-bold tracking-[0.08em] uppercase px-6 py-2 ${LIGHT.glowCard}`} data-testid="root-word">{item.root}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                    <span className={LIGHT.eyebrow}>Complete the sentence</span>
                    <p className={`${L_TEXT[fontSizeIdx]} leading-relaxed`}>
                        {parts.length < 2 ? item.sentence : <>
                            {parts[0]}
                            {revealed
                                ? <span className="font-bold mx-1 px-1.5 rounded text-[#1E7A4C] bg-[#E5F4EC]" data-testid="answer">{item.answer}</span>
                                : <span className="inline-block min-w-[110px] mx-1 border-b-2 border-[#C9CED8] align-baseline">&nbsp;</span>}
                            {parts.slice(1).join('___')}
                        </>}
                    </p>
                </div>
                {revealed && item.form && (
                    <div className="flex items-center gap-3 border-t border-[color:var(--line-warm)] pt-4">
                        <span className={LIGHT.eyebrow}>Word class</span>
                        <span className="font-semibold text-[17px] sm:text-[19px]">{item.form}</span>
                    </div>
                )}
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
            {/* Top-aligned + scrollable, not centered — a long sentence/root
                word can't push Prev/Next off-screen on a phone. */}
            <div className="relative z-10 flex-1 flex flex-col items-center px-8 gap-6 overflow-y-auto py-8">
                <div className="max-w-2xl w-full flex flex-col gap-5">

                    <p className={`text-white/45 ${LABEL_SIZES[fontSizeIdx]} uppercase tracking-widest text-center`}>{activity.instruction}</p>

                    <div className="rounded-2xl bg-black/30 backdrop-blur-sm border border-white/15 overflow-hidden">

                        {/* Root word */}
                        <div className="px-8 py-6 flex items-center justify-center border-b border-white/10">
                            <span className={`${ROOT_SIZES[fontSizeIdx]} font-black tracking-widest ${textColor}`}>{item.root}</span>
                        </div>

                        {/* Sentence */}
                        <div className="px-8 py-6">
                            <p className={`text-white/45 ${LABEL_SIZES[fontSizeIdx]} uppercase tracking-widest mb-3`}>Complete the sentence</p>
                            <p className={`${textColor} ${SENTENCE_SIZES[fontSizeIdx]} leading-relaxed`}>
                                {renderSentence(item.sentence, item.answer, revealed)}
                            </p>
                        </div>

                        {/* Word class after reveal */}
                        {revealed && (
                            <div className="px-8 py-4 border-t border-white/10 bg-white/5 flex items-center gap-3">
                                <span className={`text-white/40 ${LABEL_SIZES[fontSizeIdx]} uppercase tracking-widest`}>Word class</span>
                                <span className={`${FORM_SIZES[fontSizeIdx]} ${textColor} font-semibold`}>{item.form}</span>
                            </div>
                        )}
                    </div>

                    {/* Buttons */}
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
