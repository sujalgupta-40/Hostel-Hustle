import { fetchRoommateEvent, resetRoommateHistory } from '../services/aiService.js';
import { audioService } from '../services/audioService.js';
import { moveWithCollisions } from './Collision.js';
import { createVisitingFriend, updateVisitingFriend } from './Friends.js';
import {
  ACTION_CONFIG,
  createInitialGameData,
  evaluateEnding,
  OBJECTIVE_TEXT,
  PASSIVE_DRAIN,
  STAT_LIMITS,
  TOTAL_TIME_SECONDS,
} from './GameState.js';
import {
  applyStatEffects,
  canStartAction,
  computeStudyOutcome,
  findNearbyInteractable,
  getActionTimeCost,
  getStudyEfficiency,
  PHONE_CHOICES,
  pickPhoneAlert,
} from './Interactions.js';
import { createPlayer, getPlayerSpeed, PLAYER_CONFIG } from './Player.js';
import { ALL_COLLIDERS, INTERACTABLE_OBJECTS } from './Room.js';
import { createRoommate, updateRoommateMovement, wakeRahulIfNeeded } from './Roommate.js';

const MOVE_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

const ROOMMATE_EVENT_CUTOFF_SECONDS = TOTAL_TIME_SECONDS * 0.08;
const FRIEND_EVENT_CUTOFF_SECONDS = TOTAL_TIME_SECONDS * 0.1;

const ROOMMATE_MEMORY_ACTIONS = new Set([
  'accept_invitation',
  'decline_invitation',
  'accept_help',
  'socialise',
  'game',
]);

const FALLBACK_MEMORY_ACTIONS = {
  go_canteen: 'socialise',
  refuse_politely: 'decline_invitation',
  ask_food: 'accept_help',
  refuse_laptop: 'decline_invitation',
  join_match: 'game',
  ignore_him: 'decline_invitation',
  explain_deadline: 'accept_help',
  review_together: 'accept_help',
  snap_photo: 'accept_help',
  jam_one_song: 'game',
  take_deal: 'accept_help',
  just_tea: 'accept_help',
  decline_maggi: 'decline_invitation',
};

const FRIEND_DISTRACTION_CHOICES = new Set([
  'play_match',
  'chat_briefly',
  'go_terrace',
  'talk_in_room',
]);

function getRoommateMemoryAction(event, choice) {
  if (ROOMMATE_MEMORY_ACTIONS.has(choice.memoryAction) && choice.memoryAction !== 'other') {
    return choice.memoryAction;
  }
  if (FALLBACK_MEMORY_ACTIONS[choice.id]) return FALLBACK_MEMORY_ACTIONS[choice.id];

  const choiceText = `${event.title} ${event.dialogue} ${choice.label}`.toLowerCase();
  if (/\b(no thanks|decline|refuse|ignore|stay focused|keep studying)\b/.test(choiceText)) {
    return 'decline_invitation';
  }
  return 'other';
}

const AI_ROOMMATE_EFFECTS = [
  { energy: -2, focus: 4, mood: 1, productivity: 3, time: -8 },
  { energy: 2, focus: -2, mood: 1, productivity: 0, time: -12 },
  { energy: 0, focus: 6, mood: 2, productivity: 1, time: -5 },
];

const HOSTEL_EMERGENCY_CHOICES = [
  {
    id: 'contact_warden',
    label: 'Help Rahul contact the warden',
    description: 'Call the warden together. Takes a little time and earns Rahul’s trust.',
    outcome: 'You helped Rahul reach the warden, who arranged to let his friend back in. Rahul is grateful.',
    effects: { focus: -2, mood: 4, relationship: 10, time: -18 },
  },
  {
    id: 'go_to_security',
    label: 'Go with Rahul to the security desk',
    description: 'Resolve it in person. This takes longer, but gets help directly.',
    outcome: 'You and Rahul found the guard and got his friend safely back inside.',
    effects: { energy: -4, mood: 2, time: -32 },
  },
  {
    id: 'ignore_emergency',
    label: 'Ignore Rahul and continue studying',
    description: 'Rahul is disappointed. The emergency stays unresolved and studying remains blocked.',
    outcome: 'Rahul looks disappointed. His friend is still locked out, and he will ask you again.',
    effects: { mood: -12, relationship: -8 },
  },
];

// Action stage target & return coordinates (Chair centered directly under Study Table!)
const ACTION_SPOTS = {
  sleep: {
    targetX: 82,
    targetY: 132,
    returnX: 150,
    returnY: 142,
    facing: 'down',
  },
  study: {
    targetX: 475, // Dead-center on chair (467..505 -> center 486)
    targetY: 148,
    returnX: 430, // Clean open left side clear of desk & chair
    returnY: 162,
    facing: 'up',
  },
  kitchen: {
    targetX: 192,
    targetY: 344,
    returnX: 192,
    returnY: 344,
    facing: 'left',
  },
};

export class GameEngine {
  constructor({ onRender, onHudUpdate }) {
    this.onRender = onRender || (() => {});
    this.onHudUpdate = onHudUpdate || (() => {});

    this.state = {
      ...createInitialGameData('menu'),
      player: createPlayer(),
      roommate: createRoommate(),
      friend: null,
      nearbyObject: null,
    };

    this.keys = new Set();
    this.rafId = null;
    this.lastTime = 0;
    this.hudSyncAccum = 0;
    this.running = false;
    this.requestToken = 0;
    this.roommateRequestController = null;
    this.friendSpawnCount = 0;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onBlur = this.onBlur.bind(this);
    this.tick = this.tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    this.emitHud(true);
    this.onRender(this.state);
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  destroy() {
    this.running = false;
    this.invalidateRoommateRequest();
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.keys.clear();
  }

  startNewGame() {
    audioService.unlockAndStartAmbience();
    audioService.play('button');
    resetRoommateHistory();
    this.invalidateRoommateRequest();
    this.friendSpawnCount = 0;
    this.keys.clear();

    this.state = {
      ...createInitialGameData('playing'),
      player: createPlayer(),
      roommate: createRoommate(),
      friend: null,
      nearbyObject: null,
    };
    this.state.studyEfficiency = getStudyEfficiency(this.state.stats, this.state.studyStreak);
    this.setToast(
      'Stats drop fast — manage Energy, Focus & Mood! Press E near objects or Rahul. ESC cancels menus.',
      'hint',
      5.5
    );
    this.updateNearby();
    this.emitHud(true);
  }

  returnToMenu() {
    audioService.play('button');
    this.invalidateRoommateRequest();
    this.keys.clear();
    this.state = {
      ...createInitialGameData('menu'),
      player: createPlayer(),
      roommate: createRoommate(),
      friend: null,
      nearbyObject: null,
    };
    this.emitHud(true);
  }

  togglePause() {
    if (this.state.phase === 'playing') {
      if (this.state.aiLoading) this.cancelRoommateRequest();
      audioService.play('button');
      this.state.phase = 'paused';
      this.keys.clear();
      this.state.player.isMoving = false;
      this.emitHud(true);
    } else if (this.state.phase === 'paused') {
      audioService.play('button');
      this.state.phase = 'playing';
      this.lastTime = performance.now();
      this.emitHud(true);
    }
  }

  interact() {
    if (this.state.phase !== 'playing') return;

    if (this.state.currentAction) {
      audioService.play('warn');
      this.setToast('Finish your current action first!', 'warn', 1.8);
      this.emitHud(true);
      return;
    }

    const { player, nearbyObject } = this.state;
    if (!nearbyObject || player.interactCooldown > 0) return;

    player.interactCooldown = PLAYER_CONFIG.interactCooldown;
    player.actionTimer = 0.24;

    if (nearbyObject.type === 'phone') {
      this.openPhoneMenu();
      return;
    }

    if (nearbyObject.type === 'food_table') {
      this.openKitchenMenu();
      return;
    }

    // Door strictly checks hallway breeze — NEVER triggers Rahul!
    if (nearbyObject.type === 'door') {
      this.handleCorridorCheck();
      return;
    }

    // Rahul dialogue ONLY triggers when standing close to Rahul!
    if (nearbyObject.type === 'rahul') {
      if (this.state.emergencyStatus === 'active') {
        this.openHostelEmergencyDialog();
        return;
      }
      if (this.state.aiLoading) return;
      this.triggerRoommateEvent(false);
      return;
    }

    if (nearbyObject.type === 'friend' && this.state.friend) {
      this.openFriendDialog(false);
      return;
    }

    if (nearbyObject.type === 'study_table') {
      this.beginAnimatedAction('study');
      return;
    }

    if (nearbyObject.type === 'bed') {
      this.beginAnimatedAction('sleep');
    }
  }

  handleCorridorCheck() {
    if (this.state.corridorCooldown > 0) {
      audioService.play('warn');
      this.setToast('Already stepped out a moment ago — back to Room 204!', 'warn', 2.2);
      this.emitHud(true);
      return;
    }

    audioService.play('button');
    applyStatEffects(this.state, { focus: 6, mood: 4, time: -6 });
    this.state.corridorCooldown = 14;
    this.state.totalInteractions += 1;
    this.recordHistory('Checked corridor breeze');
    this.spawnPopup(320, 382, '+6 Focus +4 Mood', '#78c7ff');
    const note = this.state.friend
      ? `Cool corridor breeze! ${this.state.friend.label} is hanging inside.`
      : 'Stepped into the hallway breeze for a second. Focus +6, Mood +4 (-6s).';
    this.setToast(note, 'toast', 3.0);
    this.checkEndConditions();
    this.emitHud(true);
  }

  openPhoneMenu() {
    audioService.play('notify');
    let alert = null;
    if (this.state.unreadPhoneAlerts > 0) {
      alert = pickPhoneAlert();
      this.state.unreadPhoneAlerts -= 1;
      applyStatEffects(this.state, alert.bonus);
      this.recordHistory(`Saw alert: ${alert.title}`);
    }

    this.state.activeDialog = {
      type: 'phone',
      alert,
      choices: PHONE_CHOICES,
      selectedChoice: null,
    };
    this.state.phoneDialogStartedAt = this.state.elapsed;
    this.state.phase = 'dialog';
    this.keys.clear();
    this.state.player.isMoving = false;
    this.emitHud(true);
  }

  openKitchenMenu() {
    audioService.play('button');
    this.state.activeDialog = {
      type: 'kitchen',
    };
    this.state.phase = 'dialog';
    this.keys.clear();
    this.state.player.isMoving = false;
    this.emitHud(true);
  }

  openFriendDialog(isInterruption) {
    const friend = this.state.friend;
    if (!friend) return;

    audioService.play('notify');
    friend.mode = 'talking';
    if (isInterruption) {
      this.state.interruptions += 1;
      // Interruption slightly breaks focus & adds a bit of stress
      applyStatEffects(this.state, { focus: -5, mood: -2, time: 0 });
      this.spawnPopup(this.state.player.x + 11, this.state.player.y - 16, '-5 Focus', '#ff8a75');
    }

    this.state.activeDialog = {
      type: 'friend',
      friendName: friend.label,
      friendColors: friend.colors,
      event: friend.eventTemplate,
      selectedChoice: null,
    };
    this.state.phase = 'dialog';
    this.keys.clear();
    this.state.player.isMoving = false;
    this.emitHud(true);
  }

  selectKitchenAction(actionType) {
    const check = canStartAction(actionType, this.state);
    if (!check.ok) {
      audioService.play('warn');
      this.setToast(check.message, 'warn', 2.4);
      this.emitHud(true);
      return;
    }

    this.state.activeDialog = null;
    this.state.phase = 'playing';
    this.lastTime = performance.now();
    this.beginAnimatedAction(actionType);
  }

  beginAnimatedAction(type) {
    const check = canStartAction(type, this.state);
    if (!check.ok) {
      audioService.play('warn');
      this.setToast(check.message, 'warn', 2.6);
      if (check.popup) {
        this.spawnPopup(this.state.player.x + 11, this.state.player.y - 10, check.popup, '#ffd166');
      }
      this.emitHud(true);
      return;
    }

    const spot =
      type === 'sleep'
        ? ACTION_SPOTS.sleep
        : type === 'study'
          ? ACTION_SPOTS.study
          : ACTION_SPOTS.kitchen;

    const studyOutcome = type === 'study' ? computeStudyOutcome(this.state) : null;
    const cfg = ACTION_CONFIG[type];
    const duration = studyOutcome ? studyOutcome.realDuration : cfg.realDuration;
    const gameTimeCost = studyOutcome ? studyOutcome.gameTimeCost : getActionTimeCost(type);

    this.keys.clear();
    this.state.player.isMoving = false;

    this.state.currentAction = {
      type,
      phase: 'moving',
      timer: 0,
      duration,
      completingDuration: 0.25,
      targetX: spot.targetX,
      targetY: spot.targetY,
      returnX: spot.returnX,
      returnY: spot.returnY,
      facing: spot.facing,
      label: studyOutcome
        ? `Studying (${Math.round(studyOutcome.efficiency * 100)}% Eff)`
        : cfg.label,
      gameTimeCost,
      studyOutcome,
      typeSoundAccum: 0,
    };

    if (type === 'study' && !this.state.studyStarted) {
      this.state.studyStarted = true;
      this.state.emergencyTriggerTimer = 55 + Math.random() * 55;
    }

    this.state.totalInteractions += 1;

    if (type === 'study') {
      audioService.play('type');
      const effPct = Math.round(studyOutcome.efficiency * 100);
      this.setToast(
        effPct >= 75
          ? `Sharp mind! Studying at ${effPct}% efficiency.`
          : `Low stats slowing study speed (${effPct}% efficiency) — rest or eat soon!`,
        effPct >= 75 ? 'hint' : 'warn',
        2.8
      );
    } else if (type === 'sleep') {
      audioService.play('sleep');
      this.setToast('Lying down on your bed for a power nap...', 'hint', 2.2);
    } else if (type === 'cook_maggi') {
      audioService.play('button');
      this.setToast('Cooking Maggi noodles on the stove...', 'hint', 2.4);
    } else if (type === 'cook_chai') {
      audioService.play('button');
      this.setToast('Brewing hot masala chai...', 'hint', 2.2);
    } else if (type === 'eat_maggi') {
      audioService.play('eat');
      this.setToast('Eating hot Maggi slowly to recover...', 'hint', 2.2);
    } else if (type === 'eat_chai') {
      audioService.play('eat');
      this.setToast('Sipping warm chai to recharge...', 'hint', 2.0);
    }

    this.emitHud(true);
  }

  updateCurrentAction(dt) {
    const action = this.state.currentAction;
    if (!action) return;
    const p = this.state.player;

    if (action.phase === 'moving') {
      const dx = action.targetX - p.x;
      const dy = action.targetY - p.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= 4) {
        p.x = action.targetX;
        p.y = action.targetY;
        p.facing = action.facing;
        p.isMoving = false;
        action.phase = 'active';
        action.timer = 0;
        this.state.activeEffect = {
          objectId:
            action.type === 'sleep'
              ? 'bed'
              : action.type === 'study'
                ? 'study_table'
                : 'food_table',
          timer: action.duration,
        };
      } else {
        const moveStep = 185 * dt;
        p.x += (dx / dist) * Math.min(moveStep, dist);
        p.y += (dy / dist) * Math.min(moveStep, dist);
        p.isMoving = true;
        p.animTime += dt * 9;
        p.facing = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? 'right' : 'left')
          : (dy > 0 ? 'down' : 'up');
      }
      return;
    }

    if (action.phase === 'active') {
      const stepDt = Math.min(dt, action.duration - action.timer);
      const frac = stepDt / action.duration;
      action.timer += stepDt;

      // Consume in-game time smoothly
      this.state.remainingTime = Math.max(0, this.state.remainingTime - action.gameTimeCost * frac);

      if (action.type === 'study') {
        this.state.activityStats.studySeconds += stepDt;
        const out = action.studyOutcome;
        // Gradually advance productivity AND drain stats so progress visibly reflects condition!
        applyStatEffects(this.state, {
          productivity: out.productivityGain * frac,
          energy: out.costs.energy * frac,
          focus: out.costs.focus * frac,
          mood: out.costs.mood * frac,
          time: 0,
        });
        action.typeSoundAccum += dt;
        if (action.typeSoundAccum >= 0.45) {
          action.typeSoundAccum = 0;
          audioService.play('type');
        }
      } else if (action.type === 'sleep') {
        this.state.activityStats.restingSeconds += stepDt;
        const cfg = ACTION_CONFIG.sleep;
        applyStatEffects(this.state, {
          energy: cfg.energyGain * frac,
          mood: cfg.moodGain * frac,
          time: 0,
        });
        this.state.screenTint = 0.28;
        this.state.screenTintColor = '#1e1938';
      } else if (action.type === 'eat_maggi') {
        this.state.activityStats.eatingSeconds += stepDt;
        const cfg = ACTION_CONFIG.eat_maggi;
        applyStatEffects(this.state, {
          energy: cfg.energyGain * frac,
          focus: cfg.focusGain * frac,
          mood: cfg.moodGain * frac,
          time: 0,
        });
      } else if (action.type === 'eat_chai') {
        this.state.activityStats.eatingSeconds += stepDt;
        const cfg = ACTION_CONFIG.eat_chai;
        applyStatEffects(this.state, {
          energy: cfg.energyGain * frac,
          focus: cfg.focusGain * frac,
          mood: cfg.moodGain * frac,
          time: 0,
        });
      } else if (action.type === 'cook_maggi') {
        applyStatEffects(this.state, { energy: -ACTION_CONFIG.cook_maggi.energyCost * frac, time: 0 });
      } else if (action.type === 'cook_chai') {
        applyStatEffects(this.state, { energy: -ACTION_CONFIG.cook_chai.energyCost * frac, time: 0 });
      }

      if (action.timer >= action.duration) {
        this.completeAction(action);
      }
      return;
    }

    if (action.phase === 'completing') {
      action.timer += dt;
      const dx = action.returnX - p.x;
      const dy = action.returnY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const moveStep = 185 * dt;
        p.x += (dx / dist) * Math.min(moveStep, dist);
        p.y += (dy / dist) * Math.min(moveStep, dist);
      } else {
        p.x = action.returnX;
        p.y = action.returnY;
      }

      if (action.timer >= action.completingDuration && dist <= 2) {
        p.x = action.returnX;
        p.y = action.returnY;
        p.isMoving = false;
        p.pose = 'idle';
        this.state.currentAction = null;
        this.updateNearby();
        this.checkEndConditions();
        this.emitHud(true);
      }
    }
  }

  completeAction(action) {
    action.phase = 'completing';
    action.timer = 0;
    const s = this.state;

    switch (action.type) {
      case 'study': {
        const out = action.studyOutcome;
        const effPct = Math.round(out.efficiency * 100);
        s.studyStreak += 1;
        s.rahulMemory.studySessions += 1;
        this.recordHistory(`Studied (+${out.productivityGain}% at ${effPct}% eff)`);
        this.spawnPopup(486, 118, `+${out.productivityGain}% Work`, out.efficiency >= 0.65 ? '#7de372' : '#ffd166');
        this.setToast(
          `Study session done (+${out.productivityGain}% Work at ${effPct}% eff, -${out.gameTimeCost}s).`,
          out.efficiency >= 0.65 ? 'toast' : 'warn',
          3.4
        );
        break;
      }
      case 'sleep': {
        s.studyStreak = 0;
        s.sleepCooldown = 14;
        this.recordHistory('Slept in bed (+energy)');
        this.spawnPopup(96, 106, '+Energy +Mood', '#ffd166');
        this.setToast('Refreshed from your nap! Study efficiency restored.', 'toast', 3);
        break;
      }
      case 'cook_maggi': {
        s.preparedFood.maggi = true;
        audioService.play('notify');
        this.recordHistory('Cooked hot Maggi');
        this.spawnPopup(118, 304, 'Maggi Ready!', '#ffd166');
        this.setToast('Hot Maggi is ready on the table! Press E there to eat.', 'toast', 3.4);
        break;
      }
      case 'cook_chai': {
        s.preparedFood.chai = true;
        audioService.play('notify');
        this.recordHistory('Brewed masala chai');
        this.spawnPopup(118, 304, 'Chai Ready!', '#ffd166');
        this.setToast('Masala chai is brewed! Press E at the table to sip.', 'toast', 3.4);
        break;
      }
      case 'eat_maggi': {
        s.preparedFood.maggi = false;
        s.studyStreak = Math.max(0, s.studyStreak - 1);
        this.recordHistory('Ate prepared Maggi');
        this.spawnPopup(s.player.x + 11, s.player.y - 12, '+30 Energy +15 Mood', '#7de372');
        this.setToast('Finished Maggi! Energy, focus, and mood restored.', 'toast', 3.2);
        break;
      }
      case 'eat_chai': {
        s.preparedFood.chai = false;
        s.studyStreak = Math.max(0, s.studyStreak - 1);
        this.recordHistory('Drank masala chai');
        this.spawnPopup(s.player.x + 11, s.player.y - 12, '+18 Focus +18 Energy', '#78c7ff');
        this.setToast('Warm chai hit the spot! Focus and energy boosted.', 'toast', 3.2);
        break;
      }
      default:
        break;
    }

    s.studyEfficiency = getStudyEfficiency(s.stats, s.studyStreak);
    this.checkEndConditions();
    this.emitHud(true);
  }

  async triggerRoommateEvent(isInterruption) {
    if (this.state.aiLoading || this.state.emergencyStatus === 'active') return;

    if (!isInterruption && this.state.roommateCooldown > 0) {
      audioService.play('warn');
      this.setToast('Rahul just talked your ear off — give him a moment!', 'warn', 2.4);
      this.emitHud(true);
      return;
    }

    audioService.play('knock');
    this.state.aiLoading = true;
    wakeRahulIfNeeded(this.state.roommate);
    this.state.roommate.mode = 'talking';
    this.state.roommate.bubbleText = 'Hmm... wait a sec!';
    this.state.roommate.bubbleTimer = 4.5;

    if (isInterruption) {
      this.state.interruptions += 1;
      applyStatEffects(this.state, { focus: -4, mood: -2, time: 0 });
      this.spawnPopup(this.state.player.x + 11, this.state.player.y - 16, '-4 Focus', '#ff8a75');
    }

    this.setToast(
      isInterruption
        ? 'Rahul walked over to distract you!'
        : 'Talking to Rahul...',
      'hint',
      4.5
    );
    this.emitHud(true);

    const token = ++this.requestToken;
    const controller = new AbortController();
    this.roommateRequestController = controller;
    const historyExtras = [...this.state.interactionHistory.slice(-5)];
    if (this.state.friend) {
      historyExtras.push(`Friend ${this.state.friend.label} is currently visiting Room 204.`);
    }

    const context = {
      energy: Math.round(this.state.stats.energy),
      focus: Math.round(this.state.stats.focus),
      mood: Math.round(this.state.stats.mood),
      productivity: Math.round(this.state.stats.productivity),
      remainingTime: Math.round(this.state.remainingTime),
      objective: this.state.objective,
      previousInteractions: historyExtras,
      rahulMemory: {
        interactions: this.state.rahulMemory.interactions,
        emergenciesHelped: this.state.rahulMemory.emergenciesHelped,
        ignoredRahul:
          this.state.rahulMemory.invitationsDeclined + this.state.rahulMemory.emergencyIgnores,
        invitationsAccepted: this.state.rahulMemory.invitationsAccepted,
        gamingSessions: this.state.rahulMemory.gamingSessions,
        socialSessions: this.state.rahulMemory.socialSessions,
        helpAccepted: this.state.rahulMemory.helpAccepted,
        studySessions: this.state.rahulMemory.studySessions,
      },
    };

    const event = await fetchRoommateEvent(context, controller.signal);

    if (
      !this.running ||
      token !== this.requestToken ||
      this.state.phase === 'menu' ||
      this.state.phase === 'gameover'
    ) {
      return;
    }

    this.state.aiLoading = false;
    this.roommateRequestController = null;
    this.state.roommateCooldown = 20;
    this.state.roommateApproachTimer = 78 + Math.random() * 25;
    this.state.rahulMemory.interactions += 1;

    this.state.activeDialog = {
      type: 'roommate',
      event: {
        ...event,
        choices: event.choices.map((choice, index) => ({
          ...choice,
          effects: event.source === 'ai'
            ? AI_ROOMMATE_EFFECTS[index]
            : { ...choice.effects, mood: choice.effects.mood ?? 1 },
        })),
      },
      selectedChoice: null,
    };
    this.state.phase = 'dialog';
    this.keys.clear();
    this.state.player.isMoving = false;
    audioService.play('notify');
    this.emitHud(true);
  }

  invalidateRoommateRequest() {
    this.requestToken += 1;
    this.roommateRequestController?.abort();
    this.roommateRequestController = null;
    if (this.state) this.state.aiLoading = false;
  }

  cancelRoommateRequest() {
    if (!this.state.aiLoading) return;

    this.invalidateRoommateRequest();
    this.state.roommate.mode = 'idle';
    this.state.roommate.waitTimer = 1.5;
    this.state.roommate.bubbleText = null;
    this.state.roommate.bubbleTimer = 0;
    this.setToast('Rahul conversation cancelled. You can keep playing.', 'hint', 2);
    this.updateNearby();
    this.emitHud(true);
  }

  triggerHostelEmergency() {
    const s = this.state;
    if (s.emergencyTriggered || !s.studyStarted) return;

    s.emergencyTriggered = true;
    s.emergencyTriggerTimer = null;
    s.emergencyStatus = 'active';
    s.objective = 'URGENT: Help Rahul resolve the hostel emergency.';
    s.roommateCooldown = 0;
    s.roommateApproachTimer = 0;
    wakeRahulIfNeeded(s.roommate);
    s.roommate.mode = 'approach';
    s.roommate.bubbleText = 'Bro... I need your help!';
    s.roommate.bubbleTimer = 4;
    audioService.play('knock');
    audioService.play('warn');
    this.setToast('HOSTEL EMERGENCY — Rahul needs help contacting the warden!', 'warn', 5);
    this.updateNearby();
    this.emitHud(true);
  }

  openHostelEmergencyDialog() {
    const isReminder = this.state.emergencyIgnored;
    this.state.rahulMemory.interactions += 1;
    audioService.play('notify');
    this.state.roommate.mode = 'worried';
    this.state.roommate.bubbleText = isReminder ? 'Please, it is still unresolved!' : 'I am really worried...';
    this.state.roommate.bubbleTimer = 4;
    this.state.activeDialog = {
      type: 'emergency',
      event: {
        title: 'Hostel Emergency',
        situation: 'Rahul looks worried: his friend is locked out of the hostel late in the evening and urgently needs the warden.',
        dialogue: isReminder
          ? 'I know you are busy, but my friend is still locked out. Can you help me reach the warden?'
          : 'Bro, my friend got locked out late tonight. We need to contact the hostel warden urgently.',
        choices: HOSTEL_EMERGENCY_CHOICES,
      },
      selectedChoice: null,
    };
    this.state.phase = 'dialog';
    this.keys.clear();
    this.state.player.isMoving = false;
    this.emitHud(true);
  }

  selectDialogChoice(choiceId) {
    const dialog = this.state.activeDialog;
    if (!dialog || dialog.selectedChoice) return;

    if (dialog.type === 'phone') {
      const choice = dialog.choices.find((c) => c.id === choiceId);
      if (!choice) return;

      audioService.play('button');
      applyStatEffects(this.state, choice.effects);
      this.state.totalInteractions += 1;
      this.state.phoneChecks += 1;
      if (choice.id === 'scroll_reels' || choice.id === 'talk_girlfriend') {
        this.state.activityStats.distractionsAccepted += 1;
      }
      this.recordHistory(`Phone: ${choice.label}`);

      this.spawnPopup(
        this.state.player.x + 11,
        this.state.player.y - 12,
        choice.id === 'talk_girlfriend'
          ? `+${choice.effects.mood} Mood`
          : choice.id === 'scroll_reels'
            ? `${choice.effects.focus} Focus`
            : 'Locked In!',
        choice.id === 'scroll_reels' ? '#ff8a75' : '#7de372'
      );

      dialog.selectedChoice = choice;
      this.checkEndConditions();
      this.emitHud(true);
      return;
    }

    if (dialog.type === 'friend') {
      const choice = dialog.event.choices.find((c) => c.id === choiceId);
      if (!choice) return;

      audioService.play('button');
      applyStatEffects(this.state, choice.effects);
      this.state.totalInteractions += 1;
      if (FRIEND_DISTRACTION_CHOICES.has(choice.id)) {
        this.state.activityStats.distractionsAccepted += 1;
        if (choice.id === 'play_match') this.state.rahulMemory.gamingSessions += 1;
        if (choice.id === 'play_match' || choice.id === 'chat_briefly' || choice.id === 'talk_in_room') {
          this.state.rahulMemory.socialSessions += 1;
        }
      }
      this.recordHistory(`Friend ${dialog.friendName}: ${choice.label}`);

      const fx = choice.effects;
      this.spawnPopup(
        this.state.player.x + 11,
        this.state.player.y - 12,
        fx.mood > 0 ? `+${fx.mood} Mood` : 'Stayed Focused!',
        fx.mood > 0 ? '#ffd166' : '#7de372'
      );

      dialog.selectedChoice = choice;
      this.checkEndConditions();
      this.emitHud(true);
      return;
    }

    if (dialog.type === 'emergency') {
      const choice = dialog.event.choices.find((c) => c.id === choiceId);
      if (!choice) return;

      audioService.play('button');
      applyStatEffects(this.state, choice.effects);
      this.state.totalInteractions += 1;
      this.recordHistory(`Hostel Emergency: ${choice.label}`);

      if (choice.id === 'ignore_emergency') {
        this.state.rahulMemory.emergencyIgnores += 1;
        this.state.emergencyIgnored = true;
        this.state.rahulBond = Math.max(0, this.state.rahulBond - 8);
        this.state.roommate.bubbleText = 'He is still locked out...';
        this.state.roommate.bubbleTimer = 4;
      } else {
        this.state.rahulMemory.emergenciesHelped += 1;
        this.state.emergencyStatus = 'resolved';
        this.state.objective = OBJECTIVE_TEXT;
        this.state.roommate.mode = 'talking';
        this.state.roommate.bubbleText =
          choice.id === 'contact_warden' ? 'Thanks for helping, bro.' : 'Glad we got him inside.';
        this.state.roommate.bubbleTimer = 4;
        if (choice.id === 'contact_warden') {
          this.state.rahulBond = Math.min(100, this.state.rahulBond + 10);
        }
        audioService.play('notify');
      }

      dialog.selectedChoice = choice;
      this.spawnPopup(
        this.state.player.x + 11,
        this.state.player.y - 10,
        choice.id === 'ignore_emergency' ? '-12 Mood' : 'Emergency Resolved',
        choice.id === 'ignore_emergency' ? '#ff8a75' : '#7de372'
      );
      this.emitHud(true);
      return;
    }

    if (dialog.type === 'roommate') {
      const choice = dialog.event.choices.find((c) => c.id === choiceId);
      if (!choice) return;

      audioService.play('button');
      applyStatEffects(this.state, choice.effects);
      this.state.totalInteractions += 1;
      this.recordRahulMemoryChoice(dialog.event, choice);
      this.recordHistory(`Rahul (${dialog.event.title}): ${choice.label}`);

      const fx = choice.effects;
      const summary = [];
      if (fx.productivity) summary.push(`${fx.productivity > 0 ? '+' : ''}${fx.productivity}% Work`);
      if (fx.energy) summary.push(`${fx.energy > 0 ? '+' : ''}${fx.energy} Energy`);
      if (fx.focus) summary.push(`${fx.focus > 0 ? '+' : ''}${fx.focus} Focus`);

      this.spawnPopup(
        this.state.player.x + 11,
        this.state.player.y - 10,
        summary.slice(0, 2).join('  ') || 'Done!',
        fx.productivity > 0 ? '#7de372' : '#ffd166'
      );

      dialog.selectedChoice = choice;
      this.checkEndConditions();
      this.emitHud(true);
    }
  }

  /**
   * Closes or cancels ANY active interaction menu cleanly.
   * When cancelled with ESC, no unchosen option effects are applied.
   */
  closeDialog(cancelled = false) {
    audioService.play('button');
    const dialog = this.state.activeDialog;

    if (dialog?.type === 'phone' && this.state.phoneDialogStartedAt !== null) {
      this.state.activityStats.phoneSeconds += Math.max(
        0,
        this.state.elapsed - this.state.phoneDialogStartedAt
      );
      this.state.phoneDialogStartedAt = null;
    }

    if (dialog?.type === 'roommate') {
      this.state.roommate.mode = 'idle';
      this.state.roommate.waitTimer = 2.0;
    } else if (dialog?.type === 'emergency') {
      if (this.state.emergencyStatus === 'active') {
        this.state.roommate.mode = 'approach';
        this.state.roommate.bubbleText = 'Please, it is still unresolved!';
        this.state.roommate.bubbleTimer = 4;
      } else {
        this.state.roommate.mode = 'idle';
        this.state.roommate.waitTimer = 2;
      }
    } else if (dialog?.type === 'friend' && this.state.friend) {
      this.state.friend.mode = 'hangout';
      this.state.friend.stayTimer = Math.min(this.state.friend.stayTimer, 9);
    }

    if (cancelled) {
      this.setToast('Interaction cancelled.', 'hint', 1.6);
    }

    this.state.activeDialog = null;
    if (this.state.phase === 'dialog') {
      this.state.phase = 'playing';
      this.lastTime = performance.now();
    }
    this.state.studyEfficiency = getStudyEfficiency(this.state.stats, this.state.studyStreak);
    this.checkEndConditions();
    this.emitHud(true);
  }

  recordHistory(entry) {
    this.state.interactionHistory.push(entry);
    if (this.state.interactionHistory.length > 10) {
      this.state.interactionHistory.shift();
    }
  }

  recordRahulMemoryChoice(event, choice) {
    const memory = this.state.rahulMemory;
    const action = getRoommateMemoryAction(event, choice);

    if (action === 'accept_invitation' || action === 'socialise' || action === 'game') {
      memory.invitationsAccepted += 1;
      this.state.activityStats.distractionsAccepted += 1;
    }
    if (action === 'decline_invitation') memory.invitationsDeclined += 1;
    if (action === 'accept_help') memory.helpAccepted += 1;
    if (action === 'game') memory.gamingSessions += 1;
    if (action === 'socialise' || action === 'game') memory.socialSessions += 1;
  }

  spawnPopup(x, y, text, color) {
    this.state.popups.push({
      id: this.state.nextPopupId++,
      x,
      y,
      vy: -28,
      text,
      color,
      life: 1.4,
      maxLife: 1.4,
    });
  }

  setToast(text, tone = 'toast', duration = 3) {
    this.state.toast = { text, tone, timer: duration };
  }

  onKeyDown(e) {
    const code = e.code;
    if (MOVE_KEYS.has(code) || code === 'Space') {
      e.preventDefault();
    }

    if (e.repeat && (code === 'KeyE' || code === 'Escape')) return;

    // Universal ESC cancellation for ALL open interaction menus/dialogs!
    if (code === 'Escape') {
      if (this.state.aiLoading) {
        this.cancelRoommateRequest();
        return;
      }
      if (this.state.phase === 'dialog') {
        this.closeDialog(!this.state.activeDialog?.selectedChoice);
        return;
      }
      if (this.state.phase === 'playing' || this.state.phase === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (this.state.phase !== 'playing') return;

    if (code === 'KeyE') {
      this.interact();
      return;
    }

    this.keys.add(code);
  }

  onKeyUp(e) {
    this.keys.delete(e.code);
  }

  onBlur() {
    this.keys.clear();
    this.state.player.isMoving = false;
  }

  tick(timestamp) {
    if (!this.running) return;
    const rawDt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.update(dt);
    this.onRender(this.state);

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.1) {
      this.hudSyncAccum = 0;
      this.emitHud(false);
    }

    this.rafId = window.requestAnimationFrame(this.tick);
  }

  update(dt) {
    this.state.elapsed += dt;
    this.updateVisualEffects(dt);

    // Keep Rahul gently animated (including his own bed routine!) on the main menu too
    if (this.state.phase === 'menu') {
      updateRoommateMovement(this.state.roommate, this.state.player, dt, false, true);
      return;
    }

    if (this.state.phase !== 'playing') return;

    // Active animated player action locks free player movement,
    // while Rahul & visiting friends continue living independently!
    if (this.state.currentAction) {
      this.updateCurrentAction(dt);
      updateRoommateMovement(this.state.roommate, this.state.player, dt, false, true);
      if (this.state.friend) {
        const fr = updateVisitingFriend(
          this.state.friend,
          this.state.roommate,
          this.state.player,
          dt,
          false
        );
        if (fr.leftRoom) {
          this.state.friend = null;
          this.state.friendVisitTimer = 88 + Math.random() * 24;
        }
      }
      this.checkEndConditions();
      return;
    }

    this.updatePlayer(dt);
    this.updateTimersAndStats(dt);

    // Rahul AI movement (never interrupts when a friend is actively talking!)
    const canRahulApproach =
      this.state.emergencyStatus !== 'active' &&
      !this.state.aiLoading &&
      !this.state.friend &&
      this.state.roommateCooldown <= 0 &&
      this.state.remainingTime > ROOMMATE_EVENT_CUTOFF_SECONDS &&
      this.state.roommateApproachTimer <= 0 &&
      this.state.roommate.mode !== 'sleeping' &&
      this.state.roommate.mode !== 'on_phone_bed';

    const emergencyApproach =
      this.state.emergencyStatus === 'active' &&
      this.state.roommate.mode !== 'approach' &&
      this.state.roommate.mode !== 'worried';
    const rahulStatus = updateRoommateMovement(
      this.state.roommate,
      this.state.player,
      dt,
      this.state.emergencyStatus === 'active' ? emergencyApproach : canRahulApproach,
      true
    );

    if (rahulStatus.arrivedAtPlayer && this.state.emergencyStatus === 'active') {
      this.state.roommate.mode = 'worried';
      this.state.roommate.bubbleText = 'Please, I need your help!';
      this.state.roommate.bubbleTimer = 4;
    } else if (rahulStatus.arrivedAtPlayer && !this.state.aiLoading) {
      this.triggerRoommateEvent(true);
    }

    // Occasional visiting friend spawning & lifecycle
    if (!this.state.friend && this.state.remainingTime > FRIEND_EVENT_CUTOFF_SECONDS) {
      this.state.friendVisitTimer -= dt;
      if (this.state.friendVisitTimer <= 0) {
        this.state.friend = createVisitingFriend(this.friendSpawnCount++);
        audioService.play('knock');
        this.setToast(
          `${this.state.friend.label} dropped by Room 204 to see Rahul!`,
          'hint',
          3.4
        );
      }
    } else if (this.state.friend) {
      const fr = updateVisitingFriend(
        this.state.friend,
        this.state.roommate,
        this.state.player,
        dt,
        !this.state.aiLoading &&
          this.state.emergencyStatus !== 'active' &&
          this.state.remainingTime > ROOMMATE_EVENT_CUTOFF_SECONDS
      );
      if (
        fr.arrivedAtPlayer &&
        !this.state.aiLoading &&
        this.state.emergencyStatus !== 'active'
      ) {
        this.openFriendDialog(true);
      } else if (fr.leftRoom) {
        this.setToast(`${this.state.friend.label} left Room 204.`, 'hint', 2.4);
        this.state.friend = null;
        this.state.friendVisitTimer = 88 + Math.random() * 24;
      }
    }

    this.updateNearby();
    this.state.studyEfficiency = getStudyEfficiency(this.state.stats, this.state.studyStreak);
    this.checkEndConditions();
  }

  updatePlayer(dt) {
    const { player } = this.state;
    let mx = 0;
    let my = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;

    if (mx !== 0 || my !== 0) {
      if (Math.abs(mx) > Math.abs(my)) {
        player.facing = mx > 0 ? 'right' : 'left';
      } else {
        player.facing = my > 0 ? 'down' : 'up';
      }

      const len = Math.hypot(mx, my);
      const speed = getPlayerSpeed(this.state.stats.energy);
      const resolved = moveWithCollisions(
        player,
        (mx / len) * speed * dt,
        (my / len) * speed * dt,
        ALL_COLLIDERS
      );

      player.x = resolved.x;
      player.y = resolved.y;
      player.isMoving = resolved.moved;
      player.animTime += dt * 8.5;
    } else {
      player.isMoving = false;
      player.animTime += dt * 2.2;
    }

    player.interactCooldown = Math.max(0, player.interactCooldown - dt);
    player.actionTimer = Math.max(0, player.actionTimer - dt);
  }

  updateTimersAndStats(dt) {
    const s = this.state;
    s.remainingTime = Math.max(0, s.remainingTime - dt);
    s.stats.energy = Math.max(0, s.stats.energy - PASSIVE_DRAIN.energyPerSec * dt);
    s.stats.focus = Math.max(0, s.stats.focus - PASSIVE_DRAIN.focusPerSec * dt);

    const stressExtra =
      s.stats.energy < 30 || s.stats.focus < 30 ? PASSIVE_DRAIN.stressMoodExtraPerSec : 0;
    s.stats.mood = Math.max(0, s.stats.mood - (PASSIVE_DRAIN.moodPerSec + stressExtra) * dt);

    s.sleepCooldown = Math.max(0, s.sleepCooldown - dt);
    s.corridorCooldown = Math.max(0, s.corridorCooldown - dt);
    s.roommateCooldown = Math.max(0, s.roommateCooldown - dt);
    if (s.roommateCooldown <= 0) {
      s.roommateApproachTimer = Math.max(0, s.roommateApproachTimer - dt);
    }

    if (s.studyStarted && !s.emergencyTriggered && s.emergencyTriggerTimer !== null) {
      s.emergencyTriggerTimer = Math.max(0, s.emergencyTriggerTimer - dt);
      if (s.emergencyTriggerTimer <= 0 && !s.aiLoading) {
        this.triggerHostelEmergency();
      }
    }

    s.nextPhonePingTimer -= dt;
    if (s.nextPhonePingTimer <= 0) {
      s.nextPhonePingTimer = 56 + Math.random() * 20;
      if (s.unreadPhoneAlerts < 3) {
        s.unreadPhoneAlerts += 1;
        audioService.play('notify');
        this.setToast('Buzz! New notification on your Phone by the bed.', 'hint', 3);
      }
    }
  }

  updateNearby() {
    this.state.nearbyObject = findNearbyInteractable(
      this.state.player,
      INTERACTABLE_OBJECTS,
      this.state.roommate,
      this.state.friend
    );
    if (this.state.emergencyStatus === 'active' && this.state.nearbyObject?.type === 'rahul') {
      this.state.nearbyObject.prompt = 'Press E to hear about the emergency';
      this.state.nearbyObject.hint = 'Rahul needs your help';
    }
  }

  updateVisualEffects(dt) {
    if (this.state.screenTint > 0) {
      this.state.screenTint = Math.max(0, this.state.screenTint - dt * 1.15);
    }
    if (this.state.activeEffect) {
      this.state.activeEffect.timer -= dt;
      if (this.state.activeEffect.timer <= 0) this.state.activeEffect = null;
    }
    if (this.state.toast) {
      this.state.toast.timer -= dt;
      if (this.state.toast.timer <= 0) this.state.toast = null;
    }
    if (this.state.popups.length) {
      this.state.popups = this.state.popups.filter((p) => {
        p.y += p.vy * dt;
        p.vy *= 0.96;
        p.life -= dt;
        return p.life > 0;
      });
    }
  }

  checkEndConditions() {
    if (this.state.phase === 'gameover' || this.state.phase === 'menu') return;
    const completed = this.state.stats.productivity >= STAT_LIMITS.max;
    const outOfTime = this.state.remainingTime <= 0;

    if (completed && this.state.assignmentCompletedBeforeDeadline === null) {
      this.state.assignmentCompletedBeforeDeadline = this.state.remainingTime > 0;
    } else if (outOfTime && this.state.assignmentCompletedBeforeDeadline === null) {
      this.state.assignmentCompletedBeforeDeadline = false;
    }

    if (completed && this.state.studyStarted && !this.state.emergencyTriggered) {
      this.triggerHostelEmergency();
      return;
    }
    if (completed && this.state.emergencyStatus === 'active') return;

    if (completed || outOfTime) {
      if (this.state.phoneDialogStartedAt !== null) {
        this.state.activityStats.phoneSeconds += Math.max(
          0,
          this.state.elapsed - this.state.phoneDialogStartedAt
        );
        this.state.phoneDialogStartedAt = null;
      }
      const ending = evaluateEnding(this.state);
      this.state.ending = ending;
      this.state.currentAction = null;
      this.state.activeDialog = null;
      this.invalidateRoommateRequest();
      this.state.phase = 'gameover';
      this.keys.clear();
      this.state.player.isMoving = false;
      audioService.play(completed ? 'win' : 'lose');
      this.emitHud(true);
    }
  }

  emitHud(force) {
    if (!force && this.state.phase === 'menu') return;
    const s = this.state;
    this.onHudUpdate({
      phase: s.phase,
      stats: {
        energy: Math.round(s.stats.energy),
        focus: Math.round(s.stats.focus),
        mood: Math.round(s.stats.mood),
        productivity: Math.round(s.stats.productivity),
      },
      studyEfficiency: Math.round((s.studyEfficiency ?? 1) * 100),
      remainingTime: s.remainingTime,
      objective: s.objective,
      unreadPhoneAlerts: s.unreadPhoneAlerts,
      preparedFood: { ...s.preparedFood },
      currentActionLabel: s.currentAction?.label || null,
      visitorName: s.friend?.label || null,
      rahulStatus: s.roommate?.mode === 'sleeping'
        ? 'Sleeping'
        : s.roommate?.mode === 'on_phone_bed'
          ? 'On Phone'
          : null,
      aiLoading: s.aiLoading,
      emergencyStatus: s.emergencyStatus,
      rahulBond: s.rahulBond,
      activeDialog: s.activeDialog,
      ending: s.ending,
      nearby: s.nearbyObject
        ? {
            id: s.nearbyObject.id,
            label: s.nearbyObject.label,
            prompt: s.nearbyObject.prompt,
            hint: s.nearbyObject.hint,
          }
        : null,
      toast: s.toast ? { text: s.toast.text, tone: s.toast.tone } : null,
    });
  }
}
