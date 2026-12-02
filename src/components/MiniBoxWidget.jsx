import React from 'react';

const MINI_SIZE = 72;
const MINI_PAD = 10;
const MINI_MIN = MINI_PAD;
const MINI_MAX = MINI_SIZE - MINI_PAD;
const MINI_LEN = MINI_MAX - MINI_MIN;

// Same counter-clockwise path starting from bottom-right going up
const MINI_SIDES = [
  { key: 'inhale', label: 'Inhale', x1: MINI_MAX, y1: MINI_MAX, x2: MINI_MAX, y2: MINI_MIN, color: '#38bdf8' },
  { key: 'hold1', label: 'Hold', x1: MINI_MAX, y1: MINI_MIN, x2: MINI_MIN, y2: MINI_MIN, color: '#818cf8' },
  { key: 'exhale', label: 'Exhale', x1: MINI_MIN, y1: MINI_MIN, x2: MINI_MIN, y2: MINI_MAX, color: '#2dd4bf' },
  { key: 'hold2', label: 'Hold', x1: MINI_MIN, y1: MINI_MAX, x2: MINI_MAX, y2: MINI_MAX, color: '#a78bfa' },
];

export default function MiniBoxWidget({
  durations,
  status,
  phaseIndex,
  phaseProgress,
  secondsLeft,
  onStart,
  onPause,
  onExpand,
}) {
  const isIdle = status === 'idle' || status === 'completed';
  const activeSide = MINI_SIDES[phaseIndex] || MINI_SIDES[0];
  const activeColor = isIdle ? '#38bdf8' : activeSide.color;

  const orbX = isIdle
    ? MINI_MAX
    : activeSide.x1 + (activeSide.x2 - activeSide.x1) * phaseProgress;
  const orbY = isIdle
    ? MINI_MAX
    : activeSide.y1 + (activeSide.y2 - activeSide.y1) * phaseProgress;

  return (
    <aside className="mini-widget" aria-label="Minimized Box Breathing">
      <div className="mini-svg-box">
        <svg viewBox={`0 0 ${MINI_SIZE} ${MINI_SIZE}`} className="mini-svg">
          <rect
            x={MINI_MIN}
            y={MINI_MIN}
            width={MINI_LEN}
            height={MINI_LEN}
            rx="3"
            fill="rgba(10, 10, 10, 0.85)"
            stroke="rgba(255, 255, 255, 0.18)"
            strokeWidth="2.5"
          />
          {MINI_SIDES.map((side, idx) => {
            const isCompleted = !isIdle && idx < phaseIndex;
            const isActive = !isIdle && idx === phaseIndex;
            const ratio = isCompleted ? 1 : isActive ? phaseProgress : 0;
            if (ratio <= 0) return null;

            return (
              <line
                key={side.key}
                x1={side.x1}
                y1={side.y1}
                x2={side.x1 + (side.x2 - side.x1) * ratio}
                y2={side.y1 + (side.y2 - side.y1) * ratio}
                stroke={side.color}
                strokeWidth={isActive ? '3.5' : '2.5'}
                strokeLinecap="round"
                opacity={isActive ? 1 : 0.55}
              />
            );
          })}
          <circle
            cx={orbX}
            cy={orbY}
            r="4"
            fill="#f8fafc"
            stroke={activeColor}
            strokeWidth="2"
          />
        </svg>
        <span className="mini-count">
          {isIdle ? durations.inhale : secondsLeft}
        </span>
      </div>

      <div className="mini-info">
        <span className="mini-phase" style={{ color: activeColor }}>
          {isIdle ? 'Ready' : activeSide.label}
        </span>
        <span className="mini-sub">
          {status === 'running'
            ? 'Breathing...'
            : status === 'paused'
              ? 'Paused'
              : 'Box Breath'}
        </span>
      </div>

      <div className="mini-actions">
        <button
          type="button"
          className="mini-btn mini-btn--play"
          onClick={status === 'running' ? onPause : onStart}
          title={status === 'running' ? 'Pause' : 'Start / Resume'}
          aria-label={status === 'running' ? 'Pause' : 'Start or Resume'}
        >
          {status === 'running' ? '⏸' : '▶'}
        </button>
        <button
          type="button"
          className="mini-btn"
          onClick={onExpand}
          title="Expand to full view"
          aria-label="Expand to full view"
        >
          ⤢
        </button>
      </div>
    </aside>
  );
}
