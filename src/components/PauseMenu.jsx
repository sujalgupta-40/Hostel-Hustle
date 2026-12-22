export default function PauseMenu({ onResume, onRestart, onMenu }) {
  return (
    <div className="overlay-backdrop">
      <div className="menu-card" role="dialog" aria-modal="true" aria-label="Game Paused">
        <span className="menu-kicker menu-kicker--mixed">Paused</span>
        <h2 className="menu-title">Chai Break</h2>
        <p className="menu-copy">
          The deadline clock is paused. Take a breath, then jump back into Room 204!
        </p>
        <div className="menu-actions">
          <button type="button" className="pixel-btn pixel-btn--primary" onClick={onResume}>
            Resume Game
          </button>
          <button type="button" className="pixel-btn pixel-btn--teal" onClick={onRestart}>
            Restart Run
          </button>
          <button type="button" className="pixel-btn" onClick={onMenu}>
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
