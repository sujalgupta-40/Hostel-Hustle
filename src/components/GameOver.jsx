export default function GameOver({ ending, onRestart, onMenu }) {
  if (!ending) return null;

  const kickerMod =
    ending.tone === 'win'
      ? 'menu-kicker--win'
      : ending.tone === 'mixed'
        ? 'menu-kicker--mixed'
        : 'menu-kicker--lose';

  return (
    <div className="overlay-backdrop">
      <div className="menu-card" role="dialog" aria-modal="true" aria-label={ending.title}>
        <span className={`menu-kicker ${kickerMod}`}>{ending.kicker}</span>
        <h2 className="menu-title">{ending.title}</h2>
        <p className="menu-subtitle">{ending.subtitle}</p>
        <p className="menu-copy">{ending.flavor}</p>

        <div className="ending-stats">
          <div className="ending-stat">
            <div className="ending-stat-label">Final Productivity</div>
            <div className="ending-stat-val">{ending.finalProductivity}%</div>
          </div>
          <div className="ending-stat">
            <div className="ending-stat-label">Remaining Energy</div>
            <div className="ending-stat-val">{ending.remainingEnergy}%</div>
          </div>
          <div className="ending-stat">
            <div className="ending-stat-label">Total Interactions</div>
            <div className="ending-stat-val">{ending.totalInteractions}</div>
          </div>
          <div className="ending-stat">
            <div className="ending-stat-label">Interruptions</div>
            <div className="ending-stat-val">{ending.interruptions}</div>
          </div>
          <div className="ending-stat ending-stat--wide">
            <div className="ending-stat-label">Final Score</div>
            <div className="ending-stat-val">{ending.finalScore}</div>
          </div>
        </div>

        <div className="menu-actions menu-actions--row">
          <button type="button" className="pixel-btn pixel-btn--primary" onClick={onRestart}>
            Restart
          </button>
          <button type="button" className="pixel-btn" onClick={onMenu}>
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
