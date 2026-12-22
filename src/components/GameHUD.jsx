import { LOW_STAT_THRESHOLD, TOTAL_TIME_SECONDS } from '../game/GameState.js';

function PixelIcon({ type }) {
  if (type === 'energy') {
    return (
      <svg width="13" height="13" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
        <path d="M4 0H6L4 3H7L3 8L4 4H1L4 0Z" fill="#d98218" stroke="#291812" strokeWidth="0.6" />
      </svg>
    );
  }
  if (type === 'focus') {
    return (
      <svg width="13" height="13" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="6" height="6" fill="#3f84c9" stroke="#291812" strokeWidth="0.8" />
        <rect x="3" y="3" width="2" height="2" fill="#fff5e3" />
      </svg>
    );
  }
  if (type === 'mood') {
    return (
      <svg width="13" height="13" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
        <path d="M1 2H3V3H5V2H7V4L4 7L1 4V2Z" fill="#d45a44" stroke="#291812" strokeWidth="0.6" />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="1" width="6" height="6" fill="#4e9e4c" stroke="#291812" strokeWidth="0.8" />
      <path d="M2 4L3.5 5.5L6 2.5" stroke="#fff5e3" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

function HudBar({ label, value, variant, warnWhenLow = false }) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  const isLow = warnWhenLow && safe <= LOW_STAT_THRESHOLD;

  return (
    <div className={`hud-stat${isLow ? ' hud-stat--low' : ''}`}>
      <div className="hud-stat-top">
        <span className="hud-label">
          <PixelIcon type={variant} />
          {label}
        </span>
        <span className="hud-value">{safe}</span>
      </div>
      <div
        className="hud-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safe}
      >
        <div className={`hud-fill hud-fill--${variant}`} style={{ width: `${safe}%` }} />
        <div className="hud-ticks" />
      </div>
    </div>
  );
}

function formatTimer(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatHostelClock(remainingSeconds) {
  const ratio = Math.max(0, Math.min(1, 1 - remainingSeconds / TOTAL_TIME_SECONDS));
  const minsElapsed = Math.round(ratio * 240);
  const hour24 = 20 + Math.floor(minsElapsed / 60);
  const mins = minsElapsed % 60;
  if (hour24 >= 24) return '12:00 AM';
  const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
  return `${hour12}:${String(mins).padStart(2, '0')} PM`;
}

export default function GameHUD({
  stats,
  studyEfficiency,
  remainingTime,
  objective,
  unreadPhoneAlerts,
  preparedFood,
  currentActionLabel,
  visitorName,
  rahulStatus,
  emergencyStatus,
  rahulBond,
  aiLoading,
}) {
  const urgent = remainingTime <= TOTAL_TIME_SECONDS * 0.15;
  const effColor = studyEfficiency >= 70 ? '#4e9e4c' : studyEfficiency >= 45 ? '#d9822b' : '#d45a44';

  return (
    <section className="hud-shell" aria-label="Game HUD">
      <div className="hud-grid hud-grid--five">
        <HudBar label="Energy" value={stats.energy} variant="energy" warnWhenLow />
        <HudBar label="Focus" value={stats.focus} variant="focus" warnWhenLow />
        <HudBar label="Mood" value={stats.mood ?? 70} variant="mood" warnWhenLow />
        <HudBar label="Work" value={stats.productivity} variant="productivity" />
        <div className={`hud-timer${urgent ? ' hud-timer--urgent' : ''}`}>
          <span className="hud-timer-label">Time Left</span>
          <span className="hud-timer-value">{formatTimer(remainingTime)}</span>
          <span className="hud-timer-clock">{formatHostelClock(remainingTime)}</span>
        </div>
      </div>

      <div className="objective-strip">
        <div className="objective-left">
          <span className="obj-tag">Objective</span>
          <span>{objective}</span>
        </div>
        <div className="obj-badges">
          <span
            className="status-pill"
            style={{ background: effColor, color: '#fff5e3' }}
            title="Current assignment study speed based on Energy, Focus & Mood"
          >
            Study Eff: {studyEfficiency}%
          </span>
          {currentActionLabel && (
            <span className="status-pill status-pill--action">{currentActionLabel}</span>
          )}
          {preparedFood?.maggi && (
            <span className="status-pill status-pill--food">Maggi Ready</span>
          )}
          {preparedFood?.chai && (
            <span className="status-pill status-pill--food">Chai Ready</span>
          )}
          {unreadPhoneAlerts > 0 && (
            <span className="status-pill status-pill--phone">
              Phone: {unreadPhoneAlerts} New
            </span>
          )}
          {rahulStatus && (
            <span className="status-pill" style={{ background: '#2e7d78', color: '#fff5e3' }}>
              Rahul: {rahulStatus}
            </span>
          )}
          {rahulBond !== undefined && (
            <span className="status-pill status-pill--bond">Rahul Bond: {rahulBond}</span>
          )}
          {emergencyStatus !== 'inactive' && (
            <span
              className={`status-pill status-pill--emergency${emergencyStatus === 'active' ? ' status-pill--emergency-active' : ''}`}
            >
              Emergency: {emergencyStatus === 'active' ? 'Active' : 'Resolved'}
            </span>
          )}
          {visitorName && (
            <span className="status-pill" style={{ background: '#479458', color: '#fff5e3' }}>
              Visitor: {visitorName}
            </span>
          )}
          {aiLoading && (
            <span className="status-pill status-pill--loading">Rahul thinking · ESC cancels</span>
          )}
        </div>
      </div>
    </section>
  );
}
