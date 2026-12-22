import { ACTION_CONFIG } from '../game/GameState.js';

function EffectChips({ effects }) {
  if (!effects) return null;
  const items = [];
  if (effects.productivity) items.push(['Work', effects.productivity, '%']);
  if (effects.energy) items.push(['Energy', effects.energy, '']);
  if (effects.focus) items.push(['Focus', effects.focus, '']);
  if (effects.mood) items.push(['Mood', effects.mood, '']);
  if (effects.relationship) items.push(['Rahul Bond', effects.relationship, '']);
  if (effects.time) items.push(['Time', effects.time, 's']);

  if (!items.length) return null;

  return (
    <div className="effect-chips">
      {items.map(([label, val, unit]) => {
        const isPos = val > 0;
        const sign = val > 0 ? '+' : '';
        return (
          <span
            key={label}
            className={`effect-chip ${isPos ? 'effect-chip--pos' : 'effect-chip--neg'}`}
          >
            {label} {sign}{val}{unit}
          </span>
        );
      })}
    </div>
  );
}

function StudentAvatar({ shirtMain, shirtHi, skin = '#e6b085', hair = '#2d1b14' }) {
  return (
    <div className="dialog-avatar" style={{ background: shirtHi }} aria-hidden="true">
      <svg width="38" height="38" viewBox="0 0 12 12" shapeRendering="crispEdges">
        <rect x="2" y="1" width="8" height="3" fill={hair} />
        <rect x="2" y="3" width="8" height="5" fill={skin} />
        <rect x="4" y="5" width="1" height="1" fill="#241512" />
        <rect x="7" y="5" width="1" height="1" fill="#241512" />
        <rect x="4" y="7" width="4" height="1" fill="#7a352a" />
        <rect x="1" y="8" width="10" height="4" fill={shirtMain} />
        <rect x="4" y="8" width="4" height="4" fill="#f7ebd4" />
      </svg>
    </div>
  );
}

function PhoneAvatar() {
  return (
    <div className="dialog-avatar dialog-avatar--phone" aria-hidden="true">
      <svg width="34" height="38" viewBox="0 0 10 12" shapeRendering="crispEdges">
        <rect x="2" y="1" width="6" height="10" fill="#181f29" />
        <rect x="3" y="2" width="4" height="7" fill="#63b5f0" />
        <rect x="4" y="3" width="2" height="1" fill="#ffffff" />
        <rect x="4" y="5" width="3" height="1" fill="#d4eeff" />
        <rect x="4" y="10" width="2" height="1" fill="#9fb0c2" />
      </svg>
    </div>
  );
}

function KitchenAvatar() {
  return (
    <div className="dialog-avatar dialog-avatar--kitchen" aria-hidden="true">
      <svg width="38" height="38" viewBox="0 0 12 12" shapeRendering="crispEdges">
        <rect x="2" y="6" width="8" height="4" fill="#367d8f" />
        <rect x="3" y="5" width="6" height="3" fill="#f5c34b" />
        <rect x="4" y="2" width="1" height="2" fill="#fff4d6" />
        <rect x="7" y="1" width="1" height="3" fill="#fff4d6" />
        <rect x="1" y="9" width="10" height="2" fill="#2a3038" />
      </svg>
    </div>
  );
}

export default function RoommateDialog({
  dialog,
  preparedFood,
  onChoose,
  onKitchenAction,
  onCancel,
  onClose,
}) {
  if (!dialog) return null;

  // 1) Phone Choice Menu
  if (dialog.type === 'phone') {
    const { alert, choices, selectedChoice } = dialog;
    return (
      <div className="overlay-backdrop">
        <div className="dialog-card" role="dialog" aria-modal="true" aria-label="Phone menu">
          <div className="dialog-head">
            <PhoneAvatar />
            <div>
              <div className="dialog-meta">
                <span className="dialog-source">Smartphone</span>
                <span className="dialog-situation">Press ESC to cancel</span>
              </div>
              <h3 className="dialog-title">Check Your Phone</h3>
            </div>
          </div>

          {alert && (
            <div className="dialog-bubble" style={{ background: '#e5f3ff', borderColor: '#316896' }}>
              <strong>{alert.app} — {alert.title}:</strong> {alert.message}
              <div style={{ marginTop: 5 }}>
                <EffectChips effects={alert.bonus} />
              </div>
            </div>
          )}

          {!selectedChoice ? (
            <>
              <div className="choice-list">
                {choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className="choice-btn"
                    onClick={() => onChoose(choice.id)}
                  >
                    <span className="choice-top">{choice.label}</span>
                    <span className="choice-desc">{choice.description}</span>
                    <EffectChips effects={choice.effects} />
                  </button>
                ))}
              </div>
              <div className="menu-actions menu-actions--row">
                <button type="button" className="pixel-btn pixel-btn--sm" onClick={onCancel}>
                  Cancel (ESC)
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="dialog-bubble" style={{ background: '#e8f5e6', borderColor: '#2f5b33' }}>
                {selectedChoice.outcome}
              </div>
              <EffectChips effects={selectedChoice.effects} />
              <div className="menu-actions menu-actions--row">
                <button type="button" className="pixel-btn pixel-btn--primary" onClick={onClose}>
                  Put Phone Away
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // 2) Maggi & Chai Cooking Menu
  if (dialog.type === 'kitchen') {
    const hasMaggi = Boolean(preparedFood?.maggi);
    const hasChai = Boolean(preparedFood?.chai);
    return (
      <div className="overlay-backdrop">
        <div className="dialog-card" role="dialog" aria-modal="true" aria-label="Cooking table menu">
          <div className="dialog-head">
            <KitchenAvatar />
            <div>
              <div className="dialog-meta">
                <span className="dialog-source dialog-source--kitchen">Induction Corner</span>
                <span className="dialog-situation">Press ESC to cancel</span>
              </div>
              <h3 className="dialog-title">Maggi &amp; Chai Station</h3>
            </div>
          </div>

          <p className="dialog-situation">
            Cooking keeps you at the stove until done. Eating recovers Energy, Focus &amp; Mood gradually.
          </p>

          <div className="kitchen-grid">
            <button
              type="button"
              className="choice-btn"
              disabled={hasMaggi}
              onClick={() => onKitchenAction('cook_maggi')}
            >
              <span className="choice-top">
                <span>Cook Maggi</span>
                <span>{hasMaggi ? 'READY' : ''}</span>
              </span>
              <span className="choice-desc">Boil double-masala noodles on the stove.</span>
              <EffectChips
                effects={{
                  energy: -ACTION_CONFIG.cook_maggi.energyCost,
                  time: -ACTION_CONFIG.cook_maggi.gameTimeCost,
                }}
              />
            </button>

            <button
              type="button"
              className="choice-btn"
              disabled={hasChai}
              onClick={() => onKitchenAction('cook_chai')}
            >
              <span className="choice-top">
                <span>Brew Chai</span>
                <span>{hasChai ? 'READY' : ''}</span>
              </span>
              <span className="choice-desc">Simmer warm hostel masala chai.</span>
              <EffectChips
                effects={{
                  energy: -ACTION_CONFIG.cook_chai.energyCost,
                  time: -ACTION_CONFIG.cook_chai.gameTimeCost,
                }}
              />
            </button>

            <button
              type="button"
              className="choice-btn choice-btn--eat"
              disabled={!hasMaggi}
              onClick={() => onKitchenAction('eat_maggi')}
            >
              <span className="choice-top">Eat Prepared Maggi</span>
              <span className="choice-desc">
                {hasMaggi ? 'Hot & steaming on the table!' : 'Cook Maggi first.'}
              </span>
              <EffectChips
                effects={{
                  energy: ACTION_CONFIG.eat_maggi.energyGain,
                  focus: ACTION_CONFIG.eat_maggi.focusGain,
                  mood: ACTION_CONFIG.eat_maggi.moodGain,
                  time: -ACTION_CONFIG.eat_maggi.gameTimeCost,
                }}
              />
            </button>

            <button
              type="button"
              className="choice-btn choice-btn--eat"
              disabled={!hasChai}
              onClick={() => onKitchenAction('eat_chai')}
            >
              <span className="choice-top">Drink Prepared Chai</span>
              <span className="choice-desc">
                {hasChai ? 'Freshly brewed & fragrant!' : 'Brew chai first.'}
              </span>
              <EffectChips
                effects={{
                  energy: ACTION_CONFIG.eat_chai.energyGain,
                  focus: ACTION_CONFIG.eat_chai.focusGain,
                  mood: ACTION_CONFIG.eat_chai.moodGain,
                  time: -ACTION_CONFIG.eat_chai.gameTimeCost,
                }}
              />
            </button>
          </div>

          <div className="menu-actions menu-actions--row">
            <button type="button" className="pixel-btn pixel-btn--sm" onClick={onCancel}>
              Cancel (ESC)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3) Visiting Friend Social Dialog (Kabir / Arjun)
  if (dialog.type === 'friend') {
    const { friendName, friendColors, event, selectedChoice } = dialog;
    return (
      <div className="overlay-backdrop">
        <div className="dialog-card" role="dialog" aria-modal="true" aria-label={`Talk to ${friendName}`}>
          <div className="dialog-head">
            <StudentAvatar
              shirtMain={friendColors.shirtMain}
              shirtHi={friendColors.shirtShade}
              skin={friendColors.skin}
              hair={friendColors.hairMain}
            />
            <div>
              <div className="dialog-meta">
                <span className="dialog-source" style={{ background: '#479458' }}>
                  Visiting Friend
                </span>
                <span className="dialog-situation">Press ESC to cancel</span>
              </div>
              <h3 className="dialog-title">{friendName} — {event.title}</h3>
            </div>
          </div>

          <p className="dialog-situation">{event.situation}</p>
          <div className="dialog-bubble">&ldquo;{event.dialogue}&rdquo;</div>

          {!selectedChoice ? (
            <>
              <div className="choice-list">
                {event.choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className="choice-btn"
                    onClick={() => onChoose(choice.id)}
                  >
                    <span className="choice-top">{choice.label}</span>
                    <span className="choice-desc">{choice.description}</span>
                    <EffectChips effects={choice.effects} />
                  </button>
                ))}
              </div>
              <div className="menu-actions menu-actions--row">
                <button type="button" className="pixel-btn pixel-btn--sm" onClick={onCancel}>
                  Ignore (ESC)
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="dialog-bubble" style={{ background: '#e8f5e6', borderColor: '#2f5b33' }}>
                {selectedChoice.outcome}
              </div>
              <EffectChips effects={selectedChoice.effects} />
              <div className="menu-actions menu-actions--row">
                <button type="button" className="pixel-btn pixel-btn--primary" onClick={onClose}>
                  Back To Room
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (dialog.type === 'emergency') {
    const { event, selectedChoice } = dialog;
    return (
      <div className="overlay-backdrop">
        <div className="dialog-card dialog-card--emergency" role="dialog" aria-modal="true" aria-label="Hostel emergency">
          <div className="dialog-head">
            <StudentAvatar shirtMain="#d45a44" shirtHi="#3d6385" skin="#e6b085" hair="#2d1b14" />
            <div>
              <div className="dialog-meta">
                <span className="dialog-source dialog-source--emergency">Urgent · Hostel Emergency</span>
                <span className="dialog-situation">Press ESC to close</span>
              </div>
              <h3 className="dialog-title">Rahul needs your help</h3>
            </div>
          </div>

          <div className="emergency-alert">
            His friend is locked out late in the evening and urgently needs the hostel warden.
          </div>
          <div className="dialog-bubble dialog-bubble--emergency">&ldquo;{event.dialogue}&rdquo;</div>

          {!selectedChoice ? (
            <>
              <div className="choice-list">
                {event.choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className="choice-btn"
                    onClick={() => onChoose(choice.id)}
                  >
                    <span className="choice-top">{choice.label}</span>
                    <span className="choice-desc">{choice.description}</span>
                    <EffectChips effects={choice.effects} />
                  </button>
                ))}
              </div>
              <div className="menu-actions menu-actions--row">
                <button type="button" className="pixel-btn pixel-btn--sm" onClick={onCancel}>
                  Close (ESC)
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="dialog-bubble">{selectedChoice.outcome}</div>
              <EffectChips effects={selectedChoice.effects} />
              <div className="menu-actions menu-actions--row">
                <button type="button" className="pixel-btn pixel-btn--primary" onClick={onClose}>
                  {selectedChoice.id === 'ignore_emergency'
                    ? 'Leave Rahul waiting'
                    : 'Back to Work'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // 4) Rahul AI / Fallback Roommate Event Dialog
  const { event, selectedChoice } = dialog;

  return (
    <div className="overlay-backdrop">
      <div className="dialog-card" role="dialog" aria-modal="true" aria-label="Roommate Rahul">
        <div className="dialog-head">
          <StudentAvatar shirtMain="#d45a44" shirtHi="#3d6385" skin="#e6b085" hair="#2d1b14" />
          <div>
            <div className="dialog-meta">
              <span className={`dialog-source ${event.source === 'fallback' ? 'dialog-source--fallback' : ''}`}>
                {event.source === 'ai' ? 'AI Rahul · Gemini' : 'Rahul · Roommate'}
              </span>
              <span className="dialog-situation">Press ESC to cancel</span>
            </div>
            <h3 className="dialog-title">Rahul — {event.title}</h3>
          </div>
        </div>

        <p className="dialog-situation">{event.situation}</p>
        <div className="dialog-bubble">&ldquo;{event.dialogue}&rdquo;</div>

        {!selectedChoice ? (
          <>
            <div className="choice-list">
              {event.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  className="choice-btn"
                  onClick={() => onChoose(choice.id)}
                >
                  <span className="choice-top">{choice.label}</span>
                  <span className="choice-desc">{choice.description}</span>
                  <EffectChips effects={choice.effects} />
                </button>
              ))}
            </div>
            <div className="menu-actions menu-actions--row">
              <button type="button" className="pixel-btn pixel-btn--sm" onClick={onCancel}>
                Cancel (ESC)
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="dialog-bubble" style={{ background: '#e8f5e6', borderColor: '#2f5b33' }}>
              {selectedChoice.outcome}
            </div>
            <EffectChips effects={selectedChoice.effects} />
            <div className="menu-actions menu-actions--row">
              <button type="button" className="pixel-btn pixel-btn--primary" onClick={onClose}>
                Back To Work
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
