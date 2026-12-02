import React from 'react';

const PRESETS = [
  { label: '3-3-3-3', name: 'Gentle', values: { inhale: 3, hold1: 3, exhale: 3, hold2: 3 } },
  { label: '4-4-4-4', name: 'Classic Box', values: { inhale: 4, hold1: 4, exhale: 4, hold2: 4 } },
  { label: '5-5-5-5', name: 'Deep Calm', values: { inhale: 5, hold1: 5, exhale: 5, hold2: 5 } },
  { label: '6-6-6-6', name: 'Extended', values: { inhale: 6, hold1: 6, exhale: 6, hold2: 6 } },
];

const PHASE_FIELDS = [
  { key: 'inhale', label: '1. Inhale', color: '#38bdf8' },
  { key: 'hold1', label: '2. Hold', color: '#818cf8' },
  { key: 'exhale', label: '3. Exhale', color: '#2dd4bf' },
  { key: 'hold2', label: '4. Hold', color: '#a78bfa' },
];

const GOAL_OPTIONS = [
  { label: 'Unlimited', seconds: 0 },
  { label: '2 min', seconds: 120 },
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
];

export default function TimingControls({
  durations,
  uniformMode,
  onToggleUniformMode,
  onChangeDuration,
  onApplyPreset,
  goalSeconds,
  onChangeGoal,
  disabled,
}) {
  const uniformValue = durations.inhale;

  const clamp = (val) => Math.max(1, Math.min(30, val));

  const handleUniformStep = (delta) => {
    const next = clamp(uniformValue + delta);
    onApplyPreset({ inhale: next, hold1: next, exhale: next, hold2: next });
  };

  const handleUniformInput = (e) => {
    const parsed = parseInt(e.target.value, 10);
    if (Number.isNaN(parsed)) return;
    const next = clamp(parsed);
    onApplyPreset({ inhale: next, hold1: next, exhale: next, hold2: next });
  };

  const isPresetActive = (preset) =>
    preset.values.inhale === durations.inhale &&
    preset.values.hold1 === durations.hold1 &&
    preset.values.exhale === durations.exhale &&
    preset.values.hold2 === durations.hold2;

  return (
    <section className="panel controls-panel" aria-label="Timing Settings">
      <div className="panel-header">
        <h2>Custom Timing</h2>
        <div className="mode-toggle" role="group" aria-label="Timing mode">
          <button
            type="button"
            className={`mode-btn ${uniformMode ? 'is-active' : ''}`}
            onClick={() => onToggleUniformMode(true)}
            disabled={disabled}
          >
            Equal Sides
          </button>
          <button
            type="button"
            className={`mode-btn ${!uniformMode ? 'is-active' : ''}`}
            onClick={() => onToggleUniformMode(false)}
            disabled={disabled}
          >
            Custom Per Side
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="presets-row">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className={`preset-chip ${isPresetActive(preset) ? 'is-active' : ''}`}
            onClick={() => onApplyPreset(preset.values)}
            disabled={disabled}
          >
            <span className="preset-ratio">{preset.label}</span>
            <span className="preset-name">{preset.name}</span>
          </button>
        ))}
      </div>

      {/* Manual Timing Inputs */}
      {uniformMode ? (
        <div className="uniform-control">
          <div className="uniform-info">
            <span className="control-label">Seconds per side</span>
            <span className="control-sub">
              Each of the 4 lines runs for {uniformValue}s (total{' '}
              {uniformValue * 4}s/cycle)
            </span>
          </div>
          <div className="stepper">
            <button
              type="button"
              className="step-btn"
              onClick={() => handleUniformStep(-1)}
              disabled={disabled || uniformValue <= 1}
              aria-label="Decrease seconds per side"
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={30}
              value={uniformValue}
              onChange={handleUniformInput}
              disabled={disabled}
              className="step-input"
              aria-label="Seconds per side"
            />
            <button
              type="button"
              className="step-btn"
              onClick={() => handleUniformStep(1)}
              disabled={disabled || uniformValue >= 30}
              aria-label="Increase seconds per side"
            >
              +
            </button>
          </div>
        </div>
      ) : (
        <div className="custom-grid">
          {PHASE_FIELDS.map((field) => {
            const val = durations[field.key];
            return (
              <div
                key={field.key}
                className="custom-field"
                style={{ '--field-color': field.color }}
              >
                <span className="field-label">{field.label}</span>
                <div className="stepper stepper--compact">
                  <button
                    type="button"
                    className="step-btn"
                    onClick={() => onChangeDuration(field.key, clamp(val - 1))}
                    disabled={disabled || val <= 1}
                    aria-label={`Decrease ${field.label}`}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={val}
                    onChange={(e) => {
                      const p = parseInt(e.target.value, 10);
                      if (!Number.isNaN(p)) {
                        onChangeDuration(field.key, clamp(p));
                      }
                    }}
                    disabled={disabled}
                    className="step-input"
                    aria-label={`${field.label} seconds`}
                  />
                  <button
                    type="button"
                    className="step-btn"
                    onClick={() => onChangeDuration(field.key, clamp(val + 1))}
                    disabled={disabled || val >= 30}
                    aria-label={`Increase ${field.label}`}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Session Goal */}
      <div className="goal-row">
        <span className="control-label">Session Goal</span>
        <div className="goal-chips">
          {GOAL_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              className={`goal-chip ${goalSeconds === opt.seconds ? 'is-active' : ''}`}
              onClick={() => onChangeGoal(opt.seconds)}
              disabled={disabled}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {disabled && (
        <p className="locked-note">
          Pause or reset the active session to edit timings.
        </p>
      )}
    </section>
  );
}
