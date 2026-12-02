import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import BoxVisualizer from './components/BoxVisualizer';
import TimingControls from './components/TimingControls';
import MiniBoxWidget from './components/MiniBoxWidget';

const PHASE_KEYS = ['inhale', 'hold1', 'exhale', 'hold2'];

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const [durations, setDurations] = useState({
    inhale: 4,
    hold1: 4,
    exhale: 4,
    hold2: 4,
  });
  const [uniformMode, setUniformMode] = useState(true);
  const [goalSeconds, setGoalSeconds] = useState(0); // 0 = unlimited
  const [isMinimized, setIsMinimized] = useState(false);
  const [pipContainer, setPipContainer] = useState(null);
  const pipWindowRef = useRef(null);

  // Session state: 'idle' | 'running' | 'paused' | 'completed'
  const [status, setStatus] = useState('idle');
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycles, setCycles] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Refs for accurate requestAnimationFrame timing
  const rafRef = useRef(null);
  const lastFrameRef = useRef(null);
  const phaseElapsedRef = useRef(0);
  const phaseIdxRef = useRef(0);
  const totalElapsedRef = useRef(0);
  const cyclesRef = useRef(0);

  const stopLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastFrameRef.current = null;
  }, []);

  const handleReset = useCallback(() => {
    stopLoop();
    setStatus('idle');
    phaseIdxRef.current = 0;
    phaseElapsedRef.current = 0;
    totalElapsedRef.current = 0;
    cyclesRef.current = 0;
    setPhaseIndex(0);
    setPhaseProgress(0);
    setSecondsLeft(durations.inhale);
    setCycles(0);
    setElapsedSeconds(0);
  }, [durations.inhale, stopLoop]);

  const handleStart = () => {
    if (status === 'idle' || status === 'completed') {
      phaseIdxRef.current = 0;
      phaseElapsedRef.current = 0;
      totalElapsedRef.current = 0;
      cyclesRef.current = 0;
      setPhaseIndex(0);
      setPhaseProgress(0);
      setSecondsLeft(durations.inhale);
      setCycles(0);
      setElapsedSeconds(0);
    }
    setStatus('running');
  };

  const handlePause = () => {
    stopLoop();
    setStatus('paused');
  };

  const closePipWindow = useCallback(() => {
    if (pipWindowRef.current) {
      try {
        pipWindowRef.current.close();
      } catch {
        // Ignore if already closed
      }
      pipWindowRef.current = null;
    }
    setPipContainer(null);
    setIsMinimized(false);
  }, []);

  const handleMinimize = async () => {
    // Use Document Picture-in-Picture API so the mini widget stays on top across other apps
    if ('documentPictureInPicture' in window) {
      try {
        const pipWin = await window.documentPictureInPicture.requestWindow({
          width: 290,
          height: 110,
        });

        // Copy styles into the PiP window
        [...document.styleSheets].forEach((sheet) => {
          try {
            const cssRules = [...sheet.cssRules].map((r) => r.cssText).join('\n');
            const style = pipWin.document.createElement('style');
            style.textContent = cssRules;
            pipWin.document.head.appendChild(style);
          } catch {
            if (sheet.href) {
              const link = pipWin.document.createElement('link');
              link.rel = 'stylesheet';
              link.href = sheet.href;
              pipWin.document.head.appendChild(link);
            }
          }
        });

        pipWin.document.body.className = 'pip-body';
        const mountNode = pipWin.document.createElement('div');
        mountNode.className = 'pip-mount';
        pipWin.document.body.appendChild(mountNode);

        pipWin.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          setPipContainer(null);
          setIsMinimized(false);
        });

        pipWindowRef.current = pipWin;
        setPipContainer(mountNode);
        setIsMinimized(true);
        return;
      } catch {
        // Fall back to in-page bottom-right widget if PiP is blocked/unavailable
      }
    }

    setIsMinimized(true);
  };

  useEffect(() => {
    return () => {
      if (pipWindowRef.current) {
        try {
          pipWindowRef.current.close();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  useEffect(() => {
    if (status !== 'running') {
      stopLoop();
      return;
    }

    const tick = (now) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;

      phaseElapsedRef.current += dt;
      totalElapsedRef.current += dt;

      // Check session goal completion
      if (goalSeconds > 0 && totalElapsedRef.current >= goalSeconds) {
        setElapsedSeconds(goalSeconds);
        setStatus('completed');
        return;
      }

      // Advance phase if current phase duration elapsed
      let currentIdx = phaseIdxRef.current;
      let currentKey = PHASE_KEYS[currentIdx];
      let currentDur = durations[currentKey];

      while (phaseElapsedRef.current >= currentDur) {
        phaseElapsedRef.current -= currentDur;
        currentIdx = (currentIdx + 1) % 4;
        if (currentIdx === 0) {
          cyclesRef.current += 1;
          setCycles(cyclesRef.current);
        }
        phaseIdxRef.current = currentIdx;
        currentKey = PHASE_KEYS[currentIdx];
        currentDur = durations[currentKey];
        setPhaseIndex(currentIdx);
      }

      const progress = Math.min(1, phaseElapsedRef.current / currentDur);
      const remaining = Math.max(1, Math.ceil(currentDur - phaseElapsedRef.current));

      setPhaseProgress(progress);
      setSecondsLeft(remaining);
      setElapsedSeconds(Math.floor(totalElapsedRef.current));

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => stopLoop();
  }, [status, durations, goalSeconds, stopLoop]);

  const handleToggleUniformMode = (isUniform) => {
    setUniformMode(isUniform);
    if (isUniform) {
      const val = durations.inhale;
      setDurations({ inhale: val, hold1: val, exhale: val, hold2: val });
    }
  };

  const handleApplyPreset = (values) => {
    setDurations(values);
    if (status === 'idle') {
      setSecondsLeft(values.inhale);
    }
  };

  const handleChangeDuration = (key, val) => {
    setDurations((prev) => {
      const next = { ...prev, [key]: val };
      if (status === 'idle' && key === 'inhale') {
        setSecondsLeft(val);
      }
      return next;
    });
  };

  const isEditingLocked = status === 'running';

  const miniWidgetNode = (
    <MiniBoxWidget
      durations={durations}
      status={status}
      phaseIndex={phaseIndex}
      phaseProgress={phaseProgress}
      secondsLeft={secondsLeft}
      onStart={handleStart}
      onPause={handlePause}
      onExpand={closePipWindow}
    />
  );

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-square" aria-hidden="true" />
          <div>
            <h1>Box Breathing</h1>
            <p className="subtitle">
              {durations.inhale}s · {durations.hold1}s · {durations.exhale}s ·{' '}
              {durations.hold2}s
            </p>
          </div>
        </div>
      </header>

      <main className="main-grid">
        <div className="left-column">
          <BoxVisualizer
            durations={durations}
            status={status === 'completed' ? 'idle' : status}
            phaseIndex={phaseIndex}
            phaseProgress={phaseProgress}
            secondsLeft={secondsLeft}
            onMinimize={handleMinimize}
          />

          {/* Session Stats & Transport Controls */}
          <div className="transport-bar">
            <div className="stats-group">
              <div className="stat-item">
                <span className="stat-label">Cycles</span>
                <span className="stat-value">{cycles}</span>
              </div>
              <div className="stat-divider" />
              <div className="stat-item">
                <span className="stat-label">
                  {goalSeconds > 0 ? 'Elapsed / Goal' : 'Elapsed'}
                </span>
                <span className="stat-value">
                  {formatTime(elapsedSeconds)}
                  {goalSeconds > 0 && (
                    <span className="stat-goal"> / {formatTime(goalSeconds)}</span>
                  )}
                </span>
              </div>
            </div>

            <div className="action-buttons">
              {status === 'running' ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handlePause}
                >
                  Pause
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleStart}
                >
                  {status === 'paused'
                    ? 'Resume'
                    : status === 'completed'
                      ? 'Start Again'
                      : 'Start Breathing'}
                </button>
              )}

              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleReset}
                disabled={status === 'idle' && elapsedSeconds === 0}
              >
                Reset
              </button>
            </div>
          </div>

          {status === 'completed' && (
            <div className="completion-banner" role="status">
              Session complete — {cycles} {cycles === 1 ? 'cycle' : 'cycles'} in{' '}
              {formatTime(goalSeconds)}.
            </div>
          )}
        </div>

        <div className="right-column">
          <TimingControls
            durations={durations}
            uniformMode={uniformMode}
            onToggleUniformMode={handleToggleUniformMode}
            onChangeDuration={handleChangeDuration}
            onApplyPreset={handleApplyPreset}
            goalSeconds={goalSeconds}
            onChangeGoal={setGoalSeconds}
            disabled={isEditingLocked}
          />
        </div>
      </main>

      {/* Always-on-top Picture-in-Picture window portal or in-page fallback */}
      {isMinimized &&
        (pipContainer
          ? createPortal(miniWidgetNode, pipContainer)
          : miniWidgetNode)}
    </div>
  );
}
