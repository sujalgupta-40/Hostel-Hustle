export default function InteractionPrompt({ nearby, toast, phase }) {
  let barClass = 'prompt-bar';
  let tag = 'Room 204';
  let content = 'Walk to Study Table, Bed, Food Table, Phone, or Door to interact.';

  if (toast) {
    barClass +=
      toast.tone === 'warn'
        ? ' prompt-bar--warn'
        : toast.tone === 'hint'
          ? ' prompt-bar--hint'
          : ' prompt-bar--toast';
    tag = toast.tone === 'warn' ? 'Alert' : toast.tone === 'hint' ? 'Event' : 'Log';
    content = toast.text;
  } else if (phase === 'playing' && nearby) {
    barClass += ' prompt-bar--hint';
    tag = 'Press E';
    content = `${nearby.prompt} (${nearby.hint})`;
  }

  return (
    <footer className="bottom-strip">
      <div className={barClass} role="status" aria-live="polite">
        <span className="prompt-tag">{tag}</span>
        <span>{content}</span>
      </div>
      <div className="keys-legend" aria-label="Controls legend">
        <span className="key-item">
          <kbd className="keycap">W</kbd>
          <kbd className="keycap">A</kbd>
          <kbd className="keycap">S</kbd>
          <kbd className="keycap">D</kbd>
          <span>Move</span>
        </span>
        <span className="key-item">
          <kbd className="keycap">E</kbd>
          <span>Interact</span>
        </span>
        <span className="key-item">
          <kbd className="keycap">ESC</kbd>
          <span>Cancel / Pause</span>
        </span>
      </div>
    </footer>
  );
}
