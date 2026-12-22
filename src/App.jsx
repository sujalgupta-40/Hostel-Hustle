import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import GameHUD from './components/GameHUD.jsx';
import GameOver from './components/GameOver.jsx';
import InteractionPrompt from './components/InteractionPrompt.jsx';
import MainMenu from './components/MainMenu.jsx';
import PauseMenu from './components/PauseMenu.jsx';
import RoommateDialog from './components/RoommateDialog.jsx';
import { GameEngine } from './game/GameEngine.js';
import {
  INITIAL_STATS,
  OBJECTIVE_TEXT,
  TOTAL_TIME_SECONDS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './game/GameState.js';
import { createPixelRenderer } from './game/PixelArt.js';
import { audioService } from './services/audioService.js';

export default function App() {
  const canvasRef = useRef(null);
  const canvasAreaRef = useRef(null);
  const engineRef = useRef(null);

  const [muted, setMuted] = useState(false);
  const [canvasSize, setCanvasSize] = useState(null);
  const [hud, setHud] = useState({
    phase: 'menu',
    stats: { ...INITIAL_STATS },
    studyEfficiency: 100,
    remainingTime: TOTAL_TIME_SECONDS,
    objective: OBJECTIVE_TEXT,
    unreadPhoneAlerts: 1,
    preparedFood: { maggi: false, chai: false },
    currentActionLabel: null,
    visitorName: null,
    rahulStatus: null,
    emergencyStatus: 'inactive',
    rahulBond: 50,
    aiLoading: false,
    activeDialog: null,
    ending: null,
    nearby: null,
    toast: null,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const render = createPixelRenderer(canvas);
    const engine = new GameEngine({
      onRender: render,
      onHudUpdate: (snapshot) => setHud(snapshot),
    });

    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const area = canvasAreaRef.current;
    if (!area) return undefined;

    const updateCanvasSize = () => {
      const { width, height } = area.getBoundingClientRect();
      const scale = Math.max(
        0,
        Math.min((width - 8) / WORLD_WIDTH, (height - 8) / WORLD_HEIGHT)
      );
      const nextSize = {
        width: WORLD_WIDTH * scale + 8,
        height: WORLD_HEIGHT * scale + 8,
      };

      setCanvasSize((current) => (
        current &&
        Math.abs(current.width - nextSize.width) < 0.25 &&
        Math.abs(current.height - nextSize.height) < 0.25
          ? current
          : nextSize
      ));
    };

    updateCanvasSize();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateCanvasSize);
      return () => window.removeEventListener('resize', updateCanvasSize);
    }

    const observer = new ResizeObserver(updateCanvasSize);
    observer.observe(area);
    return () => observer.disconnect();
  }, [hud.phase]);

  const handleToggleMute = () => {
    const nextMuted = audioService.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) audioService.play('button');
  };

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div className="brand-row">
          <div className="brand-crest" aria-hidden="true">HH</div>
          <div>
            <h1 className="brand-title">Hostel Hustle</h1>
            <p className="brand-sub">Room 204 · One assignment. Infinite distractions.</p>
          </div>
        </div>

        <div className="top-actions">
          <button
            type="button"
            className="pixel-btn pixel-btn--sm"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute game audio' : 'Mute game audio'}
          >
            {muted ? 'Audio: Off' : 'Audio: On'}
          </button>
          {(hud.phase === 'playing' || hud.phase === 'paused') && (
            <button
              type="button"
              className="pixel-btn pixel-btn--sm"
              onClick={() => engineRef.current?.togglePause()}
            >
              {hud.phase === 'paused' ? 'Resume' : 'Pause'}
            </button>
          )}
          {hud.phase !== 'menu' && (
            <button
              type="button"
              className="pixel-btn pixel-btn--sm"
              onClick={() => engineRef.current?.startNewGame()}
            >
              Restart
            </button>
          )}
        </div>
      </header>

      <section className={`stage-wrap${hud.phase === 'menu' ? ' stage-wrap--menu' : ''}`}>
        {hud.phase !== 'menu' && (
          <GameHUD
            stats={hud.stats}
            studyEfficiency={hud.studyEfficiency}
            remainingTime={hud.remainingTime}
            objective={hud.objective}
            unreadPhoneAlerts={hud.unreadPhoneAlerts}
            preparedFood={hud.preparedFood}
            currentActionLabel={hud.currentActionLabel}
            visitorName={hud.visitorName}
            rahulStatus={hud.rahulStatus}
            emergencyStatus={hud.emergencyStatus}
            rahulBond={hud.rahulBond}
            aiLoading={hud.aiLoading}
          />
        )}

        <div className="canvas-area" ref={canvasAreaRef}>
          <div
            className="canvas-frame"
            style={canvasSize ? { width: `${canvasSize.width}px`, height: `${canvasSize.height}px` } : undefined}
          >
            <canvas
              ref={canvasRef}
              className="game-canvas"
              aria-label="Hostel Hustle top-down pixel-art hostel room"
            />

            {hud.phase === 'menu' && (
              <MainMenu onPlay={() => engineRef.current?.startNewGame()} />
            )}

            {hud.phase === 'paused' && (
              <PauseMenu
                onResume={() => engineRef.current?.togglePause()}
                onRestart={() => engineRef.current?.startNewGame()}
                onMenu={() => engineRef.current?.returnToMenu()}
              />
            )}

            {hud.phase === 'dialog' && (
              <RoommateDialog
                dialog={hud.activeDialog}
                preparedFood={hud.preparedFood}
                onChoose={(choiceId) => engineRef.current?.selectDialogChoice(choiceId)}
                onKitchenAction={(actionType) => engineRef.current?.selectKitchenAction(actionType)}
                onCancel={() => engineRef.current?.closeDialog(true)}
                onClose={() => engineRef.current?.closeDialog(false)}
              />
            )}

            {hud.phase === 'gameover' && (
              <GameOver
                ending={hud.ending}
                onRestart={() => engineRef.current?.startNewGame()}
                onMenu={() => engineRef.current?.returnToMenu()}
              />
            )}
          </div>
        </div>
      </section>

      {hud.phase !== 'menu' && (
        <InteractionPrompt nearby={hud.nearby} toast={hud.toast} phase={hud.phase} />
      )}
    </main>
  );
}
