import { useEffect, useState } from 'react';

function useAnimatedValue(value, duration = 850) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let frameId;
    const start = performance.now();

    const animate = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplayValue(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frameId = window.requestAnimationFrame(animate);
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [duration, value]);

  return displayValue;
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function PixelIcon({ type }) {
  const colors = {
    study: '#3f84c9',
    phone: '#2e807a',
    rest: '#8e6ab8',
    eating: '#d45842',
  };

  return (
    <svg
      className="daily-activity-icon"
      viewBox="0 0 16 16"
      width="24"
      height="24"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {type === 'study' && (
        <>
          <path d="M1 3h6v10H1zM9 3h6v10H9z" fill={colors.study} />
          <path d="M7 4h2v10H7zM3 5h2v1H3zM11 5h2v1h-2zM3 8h2v1H3zM11 8h2v1h-2z" fill="#fff5e3" />
          <path d="M1 13h6v1H1zM9 13h6v1H9z" fill="#291812" />
        </>
      )}
      {type === 'phone' && (
        <>
          <path d="M4 1h8v14H4z" fill="#291812" />
          <path d="M5 3h6v9H5z" fill={colors.phone} />
          <path d="M7 2h2v1H7zM7 13h2v1H7zM6 5h1v1H6zM9 8h1v1H9z" fill="#fff5e3" />
        </>
      )}
      {type === 'rest' && (
        <>
          <path d="M1 10h14v4H1zM2 7h4v3H2zM7 8h8v2H7zM1 14h2v1H1zM13 14h2v1h-2z" fill={colors.rest} />
          <path d="M2 6h4v1H2zM1 9h1v5H1z" fill="#fff5e3" />
        </>
      )}
      {type === 'eating' && (
        <>
          <path d="M2 8h12l-2 5H4z" fill={colors.eating} />
          <path d="M1 7h14v2H1zM5 5h1v2H5zM8 3h1v4H8zM11 5h1v2h-1z" fill="#fff5e3" />
          <path d="M4 13h8v1H4z" fill="#291812" />
        </>
      )}
    </svg>
  );
}

function ActivityRow({ type, label, seconds }) {
  const animatedSeconds = useAnimatedValue(seconds);
  return (
    <div className="daily-activity-row">
      <span className="daily-activity-icon-wrap"><PixelIcon type={type} /></span>
      <span className="daily-activity-label">{label}</span>
      <strong className="daily-activity-time">{formatDuration(animatedSeconds)}</strong>
    </div>
  );
}

function StatBar({ label, value, color }) {
  return (
    <div className="daily-final-stat">
      <div className="daily-final-stat-heading">
        <span>{label}</span>
        <strong><AnimatedNumber value={value} suffix="%" /></strong>
      </div>
      <div className="daily-final-stat-track">
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
      </div>
    </div>
  );
}

function AnimatedNumber({ value, suffix = '' }) {
  const animatedValue = useAnimatedValue(value);
  return <>{animatedValue}{suffix}</>;
}

export default function GameOver({ ending, onRestart, onMenu }) {
  const [progressReady, setProgressReady] = useState(false);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => setProgressReady(true));
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  if (!ending) return null;

  const kickerMod =
    ending.tone === 'win'
      ? 'menu-kicker--win'
      : ending.tone === 'mixed'
        ? 'menu-kicker--mixed'
        : 'menu-kicker--lose';
  const activities = [
    { type: 'study', label: 'Studying', seconds: ending.studySeconds || 0 },
    { type: 'phone', label: 'On the phone', seconds: ending.phoneSeconds || 0 },
    { type: 'rest', label: 'Sleeping / resting', seconds: ending.restingSeconds || 0 },
    { type: 'eating', label: 'Eating', seconds: ending.eatingSeconds || 0 },
  ];

  return (
    <div className="overlay-backdrop daily-report-backdrop">
      <div className="daily-report-card" role="dialog" aria-modal="true" aria-label="Hostel Hustle daily report">
        <div className="daily-report-scroll">
          <header className="daily-report-header">
            <span className={`menu-kicker ${kickerMod}`}>{ending.kicker}</span>
            <h2 className="daily-report-title">HOSTEL HUSTLE</h2>
            <p className="daily-report-heading">— DAILY REPORT —</p>
            <h3 className="daily-performance-title">{ending.title}</h3>
            <p className="daily-performance-subtitle">{ending.subtitle}</p>
          </header>

          <section className="daily-report-section daily-progress-section" aria-label="Assignment progress">
            <div className="daily-section-heading">
              <span>Assignment completion</span>
              <strong><AnimatedNumber value={ending.finalProductivity} suffix="%" /></strong>
            </div>
            <div
              className="daily-progress-track"
              role="progressbar"
              aria-label="Assignment completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={ending.finalProductivity}
            >
              <span
                className="daily-progress-fill"
                style={{
                  width: `${progressReady ? Math.max(0, Math.min(100, ending.finalProductivity)) : 0}%`,
                }}
              />
            </div>
            <p className="daily-deadline-result">
              {ending.assignmentCompletedBeforeDeadline ? '✓ Completed before the deadline' : '✕ Not completed before the deadline'}
            </p>
          </section>

          <section className="daily-report-section">
            <h4 className="daily-section-title">Activity breakdown <span>PLAY TIME</span></h4>
            <div className="daily-activity-list">
              {activities.map((activity) => (
                <ActivityRow key={activity.type} {...activity} />
              ))}
            </div>
          </section>

          <section className="daily-report-section">
            <h4 className="daily-section-title">Room 204 recap</h4>
            <div className="daily-recap-grid">
              <div className="daily-recap-stat">
                <span>Rahul interactions</span>
                <strong><AnimatedNumber value={ending.rahulInteractions || 0} /></strong>
              </div>
              <div className="daily-recap-stat">
                <span>Emergencies handled</span>
                <strong><AnimatedNumber value={ending.emergenciesHandled || 0} /></strong>
              </div>
              <div className="daily-recap-stat">
                <span>Distractions accepted</span>
                <strong><AnimatedNumber value={ending.distractionsAccepted || 0} /></strong>
              </div>
            </div>
          </section>

          <section className="daily-report-section">
            <h4 className="daily-section-title">Final player stats</h4>
            <div className="daily-final-stats">
              <StatBar label="Energy" value={ending.remainingEnergy} color="#e6a335" />
              <StatBar label="Focus" value={ending.remainingFocus} color="#3f84c9" />
              <StatBar label="Mood" value={ending.remainingMood} color="#d45842" />
            </div>
          </section>

          <blockquote className="daily-rahul-comment">
            <span>RAHUL SAYS</span>
            <p>“{ending.rahulComment || ending.flavor}”</p>
          </blockquote>
          <p className="daily-score">FINAL SCORE <strong><AnimatedNumber value={ending.finalScore} /></strong></p>
        </div>

        <footer className="menu-actions menu-actions--row daily-report-actions">
          <button type="button" className="pixel-btn pixel-btn--primary" onClick={onRestart}>
            Play Again
          </button>
          <button type="button" className="pixel-btn" onClick={onMenu}>
            Main Menu
          </button>
        </footer>
      </div>
    </div>
  );
}
