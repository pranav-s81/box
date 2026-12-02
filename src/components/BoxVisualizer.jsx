import React from 'react';

const SIZE = 400;
const PAD = 72;
const MIN = PAD;
const MAX = SIZE - PAD;
const SIDE_LEN = MAX - MIN;

const SIDES = [
  {
    key: 'inhale',
    label: 'Inhale',
    hint: 'Breathe in slowly through your nose',
    x1: MAX,
    y1: MAX,
    x2: MAX,
    y2: MIN,
    labelX: MAX + 22,
    labelY: SIZE / 2,
    anchor: 'start',
    rotate: 90,
    color: '#38bdf8', // sky-400
  },
  {
    key: 'hold1',
    label: 'Hold',
    hint: 'Hold your breath gently',
    x1: MAX,
    y1: MIN,
    x2: MIN,
    y2: MIN,
    labelX: SIZE / 2,
    labelY: MIN - 24,
    anchor: 'middle',
    color: '#818cf8', // indigo-400
  },
  {
    key: 'exhale',
    label: 'Exhale',
    hint: 'Release air slowly and completely',
    x1: MIN,
    y1: MIN,
    x2: MIN,
    y2: MAX,
    labelX: MIN - 22,
    labelY: SIZE / 2,
    anchor: 'end',
    rotate: -90,
    color: '#2dd4bf', // teal-400
  },
  {
    key: 'hold2',
    label: 'Hold',
    hint: 'Rest with empty lungs',
    x1: MIN,
    y1: MAX,
    x2: MAX,
    y2: MAX,
    labelX: SIZE / 2,
    labelY: MAX + 32,
    anchor: 'middle',
    color: '#a78bfa', // violet-400
  },
];

function getAuraScale(status, phaseIndex, progress) {
  if (status === 'idle') return 0.72;
  switch (phaseIndex) {
    case 0: // inhale
      return 0.56 + 0.44 * progress;
    case 1: // hold full
      return 1.0;
    case 2: // exhale
      return 1.0 - 0.44 * progress;
    case 3: // hold empty
      return 0.56;
    default:
      return 0.72;
  }
}

export default function BoxVisualizer({
  durations,
  status,
  phaseIndex,
  phaseProgress,
  secondsLeft,
  onMinimize,
}) {
  const activeSide = SIDES[phaseIndex] || SIDES[0];
  const isIdle = status === 'idle';
  const activeColor = isIdle ? '#38bdf8' : activeSide.color;

  // Compute orb position along the active side (starts at bottom-right: MAX, MAX)
  const orbX = isIdle
    ? MAX
    : activeSide.x1 + (activeSide.x2 - activeSide.x1) * phaseProgress;
  const orbY = isIdle
    ? MAX
    : activeSide.y1 + (activeSide.y2 - activeSide.y1) * phaseProgress;

  const auraScale = getAuraScale(status, phaseIndex, phaseProgress);

  return (
    <div className="visualizer-card" style={{ '--phase-color': activeColor }}>
      {onMinimize && (
        <button
          type="button"
          className="minimize-btn"
          onClick={onMinimize}
          title="Minimize to bottom-right corner"
          aria-label="Minimize to bottom-right corner"
        >
          <span aria-hidden="true">↘</span> Minimize
        </button>
      )}
      <div className="svg-wrapper">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="box-svg"
          role="img"
          aria-label={`Box breathing square. Current phase: ${activeSide.label}`}
        >
          <defs>
            <radialGradient id="auraGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={activeColor} stopOpacity="0.32" />
              <stop offset="65%" stopColor={activeColor} stopOpacity="0.09" />
              <stop offset="100%" stopColor={activeColor} stopOpacity="0" />
            </radialGradient>
            <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Inner breathing aura */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={95 * auraScale}
            fill="url(#auraGrad)"
            className="aura-circle"
          />

          {/* Base square track */}
          <rect
            x={MIN}
            y={MIN}
            width={SIDE_LEN}
            height={SIDE_LEN}
            rx="4"
            fill="rgba(10, 10, 10, 0.75)"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="3"
          />

          {/* Four sides: completed & active progress */}
          {SIDES.map((side, idx) => {
            const isCompleted = !isIdle && idx < phaseIndex;
            const isActive = !isIdle && idx === phaseIndex;
            const dur = durations[side.key];

            let progressLen = 0;
            if (isCompleted) progressLen = SIDE_LEN;
            else if (isActive) progressLen = SIDE_LEN * phaseProgress;

            const curX2 =
              side.x1 + (side.x2 - side.x1) * (progressLen / SIDE_LEN);
            const curY2 =
              side.y1 + (side.y2 - side.y1) * (progressLen / SIDE_LEN);

            return (
              <g key={side.key}>
                {/* Progress line */}
                {progressLen > 0 && (
                  <line
                    x1={side.x1}
                    y1={side.y1}
                    x2={curX2}
                    y2={curY2}
                    stroke={side.color}
                    strokeWidth={isActive ? '5' : '3.5'}
                    strokeLinecap="round"
                    opacity={isActive ? 1 : 0.55}
                    filter={isActive ? 'url(#glow)' : undefined}
                  />
                )}

                {/* Corner node */}
                <circle
                  cx={side.x1}
                  cy={side.y1}
                  r={isActive ? 5.5 : 4}
                  fill={
                    isCompleted || isActive
                      ? side.color
                      : 'rgba(255, 255, 255, 0.25)'
                  }
                />

                {/* Side label */}
                <text
                  x={side.labelX}
                  y={side.labelY}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={
                    side.rotate
                      ? `rotate(${side.rotate} ${side.labelX} ${side.labelY})`
                      : undefined
                  }
                  className={`side-label ${isActive ? 'side-label--active' : ''}`}
                  fill={isActive ? side.color : 'rgba(161, 161, 170, 0.78)'}
                >
                  {`${idx + 1}. ${side.label.toUpperCase()} · ${dur}s`}
                </text>
              </g>
            );
          })}

          {/* Traveling orb */}
          <circle
            cx={orbX}
            cy={orbY}
            r="12"
            fill={activeColor}
            opacity="0.25"
          />
          <circle
            cx={orbX}
            cy={orbY}
            r="7"
            fill="#f8fafc"
            stroke={activeColor}
            strokeWidth="3"
            filter="url(#glow)"
          />
        </svg>

        {/* Center overlay text */}
        <div className="center-readout">
          <span className="phase-badge" style={{ color: activeColor }}>
            {isIdle
              ? 'Ready'
              : status === 'paused'
                ? `${activeSide.label} · Paused`
                : activeSide.label}
          </span>
          <div className="countdown-number">
            {isIdle ? durations.inhale : secondsLeft}
            <span className="countdown-unit">s</span>
          </div>
          <p className="phase-hint">
            {isIdle
              ? 'Press Start to trace the 4-sided breath'
              : activeSide.hint}
          </p>
        </div>
      </div>
    </div>
  );
}
