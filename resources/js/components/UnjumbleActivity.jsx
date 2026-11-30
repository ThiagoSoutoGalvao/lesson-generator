import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import SavePanel from '@/components/SavePanel';
import DisplayControls from '@/components/DisplayControls';
import { useDisplay } from '@/hooks/useDisplay';
import { useFullscreen } from '@/hooks/useFullscreen';
import { useIsLightUi } from '@/lib/uiTheme';
import { LightFrame, LightPhoto, LIGHT } from '@/components/light/LightFrame';
import { useItemEdit } from '@/lib/itemEdit';

const FONT_SIZES = ['text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl'];
const L_SIZES = ['text-[15px]', 'text-base sm:text-[17px]', 'text-[17px] sm:text-xl', 'text-lg sm:text-2xl', 'text-xl sm:text-[28px]'];

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function toTiles(words) {
    return words.map((word, i) => ({ word, id: i }));
}

export default function UnjumbleActivity({ activity, onClose, onComplete, hideSave, onEditItems }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [available, setAvailable] = useState(() => shuffle(toTiles(activity.sentences[0].words)));
    const [placed, setPlaced] = useState([]);
    const [checkStatus, setCheckStatus] = useState('idle');
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const [backgrounds, setBackgrounds] = useState([]);
    const [showSave, setShowSave] = useState(false);
    const { sizeIdx: fontSizeIdx } = useDisplay();
    const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();

    const dragRef = useRef(null);
    const light = useIsLightUi(); // Aurora Business: the light layout below

    const sentence = activity.sentences[currentIndex];
    const total = activity.sentences.length;
    const allPlaced = available.length === 0;
    // ✎ Edit inside the activity (teacher, saved activity); the tiles are dealt again from the edited sentence.
    const ed = useItemEdit('unjumble', activity, onEditItems, currentIndex, {
        onRemoved: n => setCurrentIndex(i => Math.min(i, n - 1)),
    });
    const sentenceKey = sentence?.words?.join(' ');
    const firstDeal = useRef(true);
    useEffect(() => {
        if (firstDeal.current) { firstDeal.current = false; return; }
        if (!sentence) return;
        setAvailable(shuffle(toTiles(sentence.words)));
        setPlaced([]);
        setCheckStatus('idle');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sentenceKey, currentIndex]);

    useEffect(() => {
        Promise.all(
            activity.sentences.map(s =>
                axios.get('/api/background', { params: { topic: s.keyword || activity.topic } })
                    .then(({ data }) => data.url)
                    .catch(() => null)
            )
        ).then(urls => setBackgrounds(urls));
    }, []);

    const bgUrl = backgrounds[currentIndex] || null;
    const bgStyle = bgUrl
        ? { backgroundImage: `url(${bgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
        : { background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2027 100%)' };

    useEffect(() => {
        function onKey(e) {
            if (e.code === 'Space') { e.preventDefault(); if (checkStatus === 'correct' || checkStatus === 'revealed') handleNext(); }
            if (e.code === 'KeyR' && checkStatus === 'idle') handleReveal();
            if (e.code === 'KeyF') toggleFullscreen();
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [checkStatus, currentIndex]);

    function handlePlace(tile) {
        if (checkStatus !== 'idle') return;
        setAvailable(prev => prev.filter(t => t.id !== tile.id));
        setPlaced(prev => [...prev, tile]);
    }

    function handleUnplace(tile) {
        if (checkStatus !== 'idle') return;
        setPlaced(prev => prev.filter(t => t.id !== tile.id));
        setAvailable(prev => [...prev, tile]);
    }

    function onDragStart(tile, from) {
        if (checkStatus !== 'idle') return;
        dragRef.current = { tile, from };
    }

    function onDropIntoPlaced(e) {
        e.preventDefault();
        if (!dragRef.current || dragRef.current.from !== 'available') return;
        handlePlace(dragRef.current.tile);
        dragRef.current = null;
    }

    function onDropIntoAvailable(e) {
        e.preventDefault();
        if (!dragRef.current || dragRef.current.from !== 'placed') return;
        handleUnplace(dragRef.current.tile);
        dragRef.current = null;
    }

    function onDragEnd() { dragRef.current = null; }

    function handleCheck() {
        const userSentence = placed.map(t => t.word).join(' ');
        if (userSentence === sentence.sentence) { setCheckStatus('correct'); setScore(s => s + 1); }
        else setCheckStatus('wrong');
    }

    function handleReveal() {
        setPlaced(toTiles(sentence.words));
        setAvailable([]);
        setCheckStatus('revealed');
    }

    function handleTryAgain() {
        setAvailable(shuffle(toTiles(sentence.words)));
        setPlaced([]);
        setCheckStatus('idle');
    }

    function handleNext() {
        const next = currentIndex + 1;
        if (next >= total) {
            setFinished(true);
        } else {
            setCurrentIndex(next);
            setAvailable(shuffle(toTiles(activity.sentences[next].words)));
            setPlaced([]);
            setCheckStatus('idle');
        }
    }

    function handleRestart() {
        setCurrentIndex(0);
        setAvailable(shuffle(toTiles(activity.sentences[0].words)));
        setPlaced([]);
        setCheckStatus('idle');
        setScore(0);
        setFinished(false);
    }

    // Student app (Phase S4): Unjumble does track a real score (correct-on-first-
    // check, not incremented by Reveal) — same treatment as the S3 scored group.
    useEffect(() => {
        if (finished) onComplete?.({ score, maxScore: total });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [finished]);

    function placedTileClass() {
        if (checkStatus === 'correct')  return 'bg-green-500 border-green-400 cursor-default';
        if (checkStatus === 'wrong')    return 'bg-red-500 border-red-400 cursor-grab';
        if (checkStatus === 'revealed') return 'bg-yellow-500 border-yellow-400 cursor-default';
        return 'bg-white/25 border-white/35 hover:bg-white/35 cursor-grab';
    }

    // Aurora Business light layout (2026-11-12): split screen like Flashcards — the sentence's photo on the left in its
    // own panel (never behind the words), the task on the right: answer box, word bank, buttons. Same logic, scoring,
    // drag-or-tap and keys (Space next, R reveal) as the dark one.
    if (light) {
        const frame = children => (
            <LightFrame
                eyebrow={finished ? 'Unjumble' : `Unjumble · sentence ${currentIndex + 1} of ${total} · score ${score}`} title={activity.topic}
                onSave={hideSave ? null : () => setShowSave(true)} isFullscreen={isFullscreen} onFullscreen={toggleFullscreen} onClose={onClose}
                overlay={!hideSave && showSave ? <SavePanel activity={activity} onDone={() => setShowSave(false)} /> : null}
            >
                {children}
            </LightFrame>
        );
        if (finished) {
            return frame(
                <div className="max-w-[720px] mx-auto px-4 sm:px-8 py-8 sm:py-12 flex flex-col gap-5">
                    <div className={`${LIGHT.glowCard} px-6 py-8 text-center`} aria-label="Results">
                        <h2 className="font-display text-3xl sm:text-4xl font-semibold">Well done!</h2>
                        <p className={`${LIGHT.muted} text-lg mt-2`}>{score} of {total} correct</p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-3">
                        <button type="button" onClick={handleRestart} className={LIGHT.secondary}>Play again</button>
                        <button type="button" onClick={onClose} className={LIGHT.primary}>Close</button>
                    </div>
                </div>
            );
        }
        const placedCls = {
            correct:  `${LIGHT.right} cursor-default`,
            wrong:    `${LIGHT.wrong} cursor-grab`,
            revealed: 'border-2 border-[#B7791F] bg-[#FFF7E6] font-semibold cursor-default',
            idle:     'border-2 border-[#8E88B8] bg-[#F1F0F9] hover:bg-[#E6E4F3] cursor-grab',
        }[checkStatus];
        const status = {
            idle:     ['Tap or drag the words into the right order', LIGHT.muted],
            correct:  ['✓ Correct!', 'text-[#1E7A4C]'],
            wrong:    ['✗ Not quite — try again or reveal the answer', 'text-[#B42318]'],
            revealed: ['Here is the right sentence', 'text-[#92400E]'],
        }[checkStatus];
        const tile = 'px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl font-semibold select-none transition-colors';
        return frame(
            <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-4 sm:py-6 grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 sm:gap-6">
                <LightPhoto url={bgUrl} className="h-[150px] sm:h-[220px] md:h-auto md:min-h-[360px]" />
                <div className="flex flex-col gap-4 sm:gap-5 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                        <p className={`${LIGHT.eyebrow} !normal-case !tracking-normal ${status[1]}`} role="status">{status[0]}</p>
                        {ed.button}
                    </div>
                    {ed.editor ? <section aria-label="Edit" className={`${LIGHT.card} p-5 sm:p-6`}>{ed.editor}</section> : <>
                    <div onDragOver={(e) => e.preventDefault()} onDrop={onDropIntoPlaced}
                        className="min-h-[96px] bg-white border-2 border-dashed border-[#C6CCD6] rounded-2xl px-4 sm:px-5 py-4 flex flex-wrap gap-2.5 sm:gap-3 items-center" aria-label="Your sentence">
                        {placed.length === 0 && <span className={`${LIGHT.muted} text-[17px]`}>Your sentence goes here…</span>}
                        {placed.map(t => (
                            <button key={t.id} type="button" draggable={checkStatus === 'idle' || checkStatus === 'wrong'}
                                onDragStart={() => onDragStart(t, 'placed')} onDragEnd={onDragEnd} onClick={() => handleUnplace(t)}
                                className={`${tile} ${L_SIZES[fontSizeIdx]} ${placedCls}`}>{t.word}</button>
                        ))}
                    </div>
                    <div onDragOver={(e) => e.preventDefault()} onDrop={onDropIntoAvailable}
                        className="min-h-[56px] flex flex-wrap gap-2.5 sm:gap-3" aria-label="Word bank">
                        {available.map(t => (
                            <button key={t.id} type="button" draggable
                                onDragStart={() => onDragStart(t, 'available')} onDragEnd={onDragEnd} onClick={() => handlePlace(t)}
                                className={`${tile} ${L_SIZES[fontSizeIdx]} bg-white border border-[#DDE1E8] hover:border-[color:var(--tone)] hover:bg-[#FFF8F5] cursor-grab`}>{t.word}</button>
                        ))}
                    </div>
                    <div className="flex flex-wrap justify-end gap-3 mt-auto pt-2">
                        {checkStatus === 'idle' && (<>
                            <button type="button" onClick={handleReveal} className={LIGHT.secondary}>Reveal answer</button>
                            <button type="button" onClick={handleCheck} disabled={!allPlaced} className={LIGHT.primary}>Check</button>
                        </>)}
                        {checkStatus === 'wrong' && (<>
                            <button type="button" onClick={handleReveal} className={LIGHT.secondary}>Reveal</button>
                            <button type="button" onClick={handleTryAgain} className={LIGHT.primary}>Try again</button>
                        </>)}
                        {(checkStatus === 'correct' || checkStatus === 'revealed') && (
                            <button type="button" onClick={handleNext} className={LIGHT.primary}>{currentIndex + 1 >= total ? 'See results' : 'Next sentence'}</button>
                        )}
                    </div>
                    </>}
                </div>
            </div>
        );
    }

    if (finished) {
        return (
            <div className="fixed inset-0 flex items-center justify-center z-50"
                style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2027 100%)' }}>
                <div className="text-center text-white flex flex-col items-center gap-6 px-8">
                    <h2 className="text-5xl font-bold">Well done!</h2>
                    <p className="text-2xl">You got <span className="text-yellow-400 font-bold">{score}</span> out of <span className="font-bold">{total}</span> correct</p>
                    <div className="flex gap-4 mt-2">
                        <button onClick={handleRestart} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-xl text-lg transition-colors cursor-pointer">Play Again</button>
                        <button onClick={onClose} className="bg-white/20 hover:bg-white/30 text-white font-semibold px-8 py-3 rounded-xl text-lg transition-colors cursor-pointer">Close</button>
                    </div>
                </div>
            </div>
        );
    }

    const statusLabel = {
        idle:     'Drag or click the words into the correct order',
        correct:  '✓ Correct!',
        wrong:    '✗ Not quite — try again or reveal the answer',
        revealed: 'Here is the correct sentence',
    }[checkStatus];

    return (
        <div className="fixed inset-0 flex flex-col z-50" style={bgStyle}>
            <div className="absolute inset-0 bg-black/60" />

            {!hideSave && showSave && <SavePanel activity={activity} onDone={() => setShowSave(false)} />}

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between px-8 py-4">
                <span className="text-white/70 text-sm font-medium">Sentence {currentIndex + 1} / {total}</span>
                <div className="flex items-center gap-5">
                    <span className="text-white/70 text-sm">Score: <span className="text-yellow-400 font-semibold">{score}</span></span>
                    <DisplayControls />
                    {!hideSave && <button onClick={() => setShowSave(true)} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer">Save</button>}
                    <button onClick={toggleFullscreen} className="text-white/50 hover:text-white text-sm transition-colors cursor-pointer" title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}>
                        {isFullscreen ? '⊡' : '⛶'}
                    </button>
                    <button onClick={onClose} className="text-white/40 hover:text-white text-sm transition-colors cursor-pointer">✕</button>
                </div>
            </div>

            {/* Main */}
            {/* Top-aligned + scrollable, not centered — the answer area, word
                bank, and action buttons can't get pushed off-screen on a
                short phone viewport. */}
            <div className="relative z-10 flex-1 flex flex-col items-center px-8 gap-6 overflow-y-auto py-8">
                <p className={`text-sm uppercase tracking-widest font-medium ${
                    checkStatus === 'correct'  ? 'text-green-400' :
                    checkStatus === 'wrong'    ? 'text-red-400'   :
                    checkStatus === 'revealed' ? 'text-yellow-400' :
                    'text-white/50'
                }`}>{statusLabel}</p>

                {/* Answer area */}
                <div onDragOver={(e) => e.preventDefault()} onDrop={onDropIntoPlaced}
                    className="w-full max-w-3xl min-h-[88px] bg-white/10 border-2 border-dashed border-white/30 rounded-2xl px-5 py-4 flex flex-wrap gap-3 items-center">
                    {placed.length === 0 && <span className="text-white/30 text-lg">Drag or click words here…</span>}
                    {placed.map(tile => (
                        <button key={tile.id}
                            draggable={checkStatus === 'idle' || checkStatus === 'wrong'}
                            onDragStart={() => onDragStart(tile, 'placed')}
                            onDragEnd={onDragEnd}
                            onClick={() => handleUnplace(tile)}
                            className={`${placedTileClass()} text-white font-semibold px-5 py-3 rounded-xl border ${FONT_SIZES[fontSizeIdx]} transition-colors select-none`}>
                            {tile.word}
                        </button>
                    ))}
                </div>

                {/* Word bank */}
                <div onDragOver={(e) => e.preventDefault()} onDrop={onDropIntoAvailable}
                    className="w-full max-w-3xl flex flex-wrap gap-3 justify-center min-h-[56px]">
                    {available.map(tile => (
                        <button key={tile.id} draggable
                            onDragStart={() => onDragStart(tile, 'available')}
                            onDragEnd={onDragEnd}
                            onClick={() => handlePlace(tile)}
                            className={`bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold px-5 py-3 rounded-xl ${FONT_SIZES[fontSizeIdx]} transition-colors cursor-grab select-none`}>
                            {tile.word}
                        </button>
                    ))}
                </div>

                {/* Action buttons */}
                <div className="flex gap-3 mt-2">
                    {checkStatus === 'idle' && (
                        <>
                            <button onClick={handleReveal} className="bg-white/20 hover:bg-white/30 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors cursor-pointer">Reveal Answer</button>
                            <button onClick={handleCheck} disabled={!allPlaced} className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400/40 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors cursor-pointer">Check</button>
                        </>
                    )}
                    {checkStatus === 'wrong' && (
                        <>
                            <button onClick={handleTryAgain} className="bg-white/20 hover:bg-white/30 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors cursor-pointer">Try Again</button>
                            <button onClick={handleReveal} className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors cursor-pointer">Reveal</button>
                        </>
                    )}
                    {(checkStatus === 'correct' || checkStatus === 'revealed') && (
                        <button onClick={handleNext} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-2.5 rounded-xl text-sm transition-colors cursor-pointer">
                            {currentIndex + 1 >= total ? 'See Results' : 'Next →'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
