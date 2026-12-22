import { useState } from 'react';
import { audioService } from '../services/audioService.js';

export default function MainMenu({ onPlay }) {
  const [subView, setSubView] = useState('home'); // 'home' | 'howto' | 'about'

  const openView = (next) => {
    audioService.play('button');
    setSubView(next);
  };

  if (subView === 'howto') {
    return (
      <div className="overlay-backdrop">
        <div className="menu-card">
          <span className="menu-kicker">How To Play</span>
          <h2 className="menu-title" style={{ fontSize: 24 }}>Controls &amp; Stations</h2>
          <div className="howto-grid">
            <div className="howto-box">
              <strong>Move &amp; Interact</strong>
              WASD / Arrow Keys to walk. Press E near highlighted objects. ESC to pause.
            </div>
            <div className="howto-box">
              <strong>Study Table</strong>
              Boosts Productivity (0 to 100%), but uses Energy, Focus, Mood &amp; time. Low stats slow progress.
            </div>
            <div className="howto-box">
              <strong>Bed &amp; Food Table</strong>
              Sleep restores Energy &amp; Mood. Chai and Maggi recover Energy, Focus &amp; Mood.
            </div>
            <div className="howto-box">
              <strong>Phone &amp; Door</strong>
              Phone gives helpful tips or distracting reels. Door summons Rahul!
            </div>
          </div>
          <p className="menu-copy">
            Reach <strong>100% Productivity</strong> before the 10:00 timer hits zero.
            Keep Energy ≥ 25 and Focus ≥ 20 to earn the <strong>Academic Weapon</strong> ending.
          </p>
          <div className="menu-actions menu-actions--row">
            <button type="button" className="pixel-btn pixel-btn--primary" onClick={onPlay}>
              Play Game
            </button>
            <button type="button" className="pixel-btn" onClick={() => openView('home')}>
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'about') {
    return (
      <div className="overlay-backdrop">
        <div className="menu-card">
          <span className="menu-kicker">About</span>
          <h2 className="menu-title" style={{ fontSize: 24 }}>Hostel Hustle</h2>
          <p className="menu-copy">
            &ldquo;Surviving college isn&rsquo;t just about studying. It&rsquo;s about managing
            everything happening around you.&rdquo;
          </p>
          <p className="menu-copy">
            Built with React, Vite, HTML5 Canvas pixel art, Web Audio synthesis, and
            an optional server-side Gemini AI endpoint powering Rahul&rsquo;s hostel chaos
            (with instant local fallback events if offline).
          </p>
          <div className="menu-actions menu-actions--row">
            <button type="button" className="pixel-btn pixel-btn--primary" onClick={onPlay}>
              Play Game
            </button>
            <button type="button" className="pixel-btn" onClick={() => openView('home')}>
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overlay-backdrop">
      <div className="menu-card">
        <span className="menu-kicker">Room 204 · Night Deadline</span>
        <h2 className="menu-title">Hostel Hustle</h2>
        <p className="menu-subtitle">&ldquo;One assignment. Infinite distractions.&rdquo;</p>
        <p className="menu-copy">
          Survive Rahul&rsquo;s interruptions, resist phone reels, fuel up on Maggi &amp; chai,
          and hit 100% Productivity before midnight.
        </p>
        <div className="menu-actions">
          <button type="button" className="pixel-btn pixel-btn--primary" onClick={onPlay}>
            Play Game
          </button>
          <button type="button" className="pixel-btn pixel-btn--teal" onClick={() => openView('howto')}>
            How To Play
          </button>
          <button type="button" className="pixel-btn" onClick={() => openView('about')}>
            About
          </button>
        </div>
      </div>
    </div>
  );
}
