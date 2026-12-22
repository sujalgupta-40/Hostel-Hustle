import { clamp, expandRect, pointToRectDistance, rectCenter, rectsOverlap } from './Collision.js';
import { ACTION_CONFIG, STAT_LIMITS } from './GameState.js';
import { PLAYER_CONFIG } from './Player.js';

const FACING_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const PHONE_CHOICES = [
  {
    id: 'scroll_reels',
    label: 'Scroll Reels',
    description: 'Just "two quick videos" — famous last words.',
    outcome: 'Four cat reels and a Maggi hack later... you lost track of time and focus.',
    effects: { energy: -4, focus: -15, mood: 6, productivity: 0, time: -18 },
  },
  {
    id: 'talk_girlfriend',
    label: 'Talk to Girlfriend',
    description: 'Quick comforting call before midnight.',
    outcome: 'She cheered you up and reminded you to breathe. Mood and focus boosted!',
    effects: { energy: 5, focus: 8, mood: 20, productivity: 0, time: -15 },
  },
  {
    id: 'ignore_notifications',
    label: 'Ignore Notifications & Put Away',
    description: 'Swipe clear, lock screen, back to grinding.',
    outcome: 'Self-control level 100! Back at your assignment in seconds.',
    effects: { energy: 0, focus: 5, mood: -2, productivity: 2, time: -3 },
  },
];

export const PHONE_ALERTS = [
  {
    app: 'Class Portal',
    title: 'Rubric Update',
    message: 'Focus on the conclusion & citations — extra formatting is bonus only.',
    bonus: { productivity: 5, focus: 4, mood: 2, energy: 0, time: 0 },
  },
  {
    app: 'Study Group',
    title: 'Reference PDF Dropped',
    message: 'Ananya pinned a clean summary sheet for tonight’s assignment!',
    bonus: { productivity: 7, focus: 2, mood: 3, energy: 0, time: 0 },
  },
  {
    app: 'Email · CR',
    title: 'Filename Reminder',
    message: 'Export as RollNo_Assign3.pdf before 12:00 AM sharp.',
    bonus: { productivity: 4, focus: 5, mood: 2, energy: 0, time: 0 },
  },
];

/**
 * Finds the closest interactive station or NPC.
 * - "Press E to talk to Rahul" appears ONLY when close to Rahul (never at the door!).
 * - Visiting friends can also be talked to when standing close to them.
 */
export function findNearbyInteractable(player, interactables, rahul = null, friend = null) {
  const playerBox = {
    x: player.x,
    y: player.y,
    width: player.width,
    height: player.height,
  };
  const pCenter = rectCenter(playerBox);
  const facing = FACING_VECTORS[player.facing] || FACING_VECTORS.down;

  let best = null;
  let bestScore = Infinity;

  // Check static room objects
  for (let i = 0; i < interactables.length; i += 1) {
    const obj = interactables[i];
    if (!obj.interactZone) continue;

    const expanded = expandRect(obj.interactZone, PLAYER_CONFIG.interactPadding);
    if (!rectsOverlap(playerBox, expanded)) continue;

    const dist = pointToRectDistance(pCenter.x, pCenter.y, obj.interactZone);
    const oCenter = rectCenter(obj.interactZone);
    const vx = oCenter.x - pCenter.x;
    const vy = oCenter.y - pCenter.y;
    const mag = Math.hypot(vx, vy) || 1;
    const alignment = (vx / mag) * facing.x + (vy / mag) * facing.y;

    const score = dist - alignment * 8;
    if (score < bestScore) {
      bestScore = score;
      best = obj;
    }
  }

  // Check Rahul ONLY when standing close to him (awake or scrolling phone on bed!)
  if (rahul && rahul.mode !== 'sleeping') {
    const rCenter = rectCenter(rahul);
    const distToRahul = Math.hypot(pCenter.x - rCenter.x, pCenter.y - rCenter.y);
    if (distToRahul <= 48) {
      const score = distToRahul - 6;
      if (score < bestScore) {
        bestScore = score;
        best = {
          id: 'rahul',
          type: 'rahul',
          label: 'Rahul',
          prompt: 'Press E to talk to Rahul',
          hint: 'Chat with your roommate',
          bounds: { x: rahul.x - 4, y: rahul.y - 24, width: 30, height: 42 },
        };
      }
    }
  }

  // Check visiting friend when standing close
  if (friend && friend.mode !== 'leaving') {
    const fCenter = rectCenter(friend);
    const distToFriend = Math.hypot(pCenter.x - fCenter.x, pCenter.y - fCenter.y);
    if (distToFriend <= 48) {
      const score = distToFriend - 5;
      if (score < bestScore) {
        best = {
          id: friend.id,
          type: 'friend',
          label: friend.label,
          prompt: `Press E to talk to ${friend.label}`,
          hint: 'Visiting hostel friend',
          bounds: { x: friend.x - 4, y: friend.y - 24, width: 30, height: 42 },
        };
      }
    }
  }

  return best;
}

export function applyStatEffects(state, effects) {
  const delta = {
    energy: effects.energy || 0,
    focus: effects.focus || 0,
    mood: effects.mood || 0,
    productivity: effects.productivity || 0,
    time: effects.time || 0,
  };

  state.stats.energy = clamp(state.stats.energy + delta.energy, STAT_LIMITS.min, STAT_LIMITS.max);
  state.stats.focus = clamp(state.stats.focus + delta.focus, STAT_LIMITS.min, STAT_LIMITS.max);
  state.stats.mood = clamp((state.stats.mood ?? 55) + delta.mood, STAT_LIMITS.min, STAT_LIMITS.max);
  state.stats.productivity = clamp(
    state.stats.productivity + delta.productivity,
    STAT_LIMITS.min,
    STAT_LIMITS.max
  );

  state.remainingTime = Math.max(0, state.remainingTime + delta.time);
  return delta;
}

export function pickPhoneAlert() {
  return { ...PHONE_ALERTS[Math.floor(Math.random() * PHONE_ALERTS.length)] };
}

/**
 * Dynamic condition-dependent study efficiency (0.20 .. 1.00).
 * Lower Energy, Focus, or Mood slows study speed and increases time required!
 */
export function getStudyEfficiency(stats, studyStreak = 0) {
  const e = stats.energy;
  const f = stats.focus;
  const m = stats.mood ?? 55;

  const eFactor = e >= 65 ? 1.0 : e >= 40 ? 0.8 : e >= 20 ? 0.56 : 0.35;
  const fFactor = f >= 65 ? 1.0 : f >= 40 ? 0.76 : f >= 20 ? 0.52 : 0.30;
  const mFactor = m >= 60 ? 1.0 : m >= 35 ? 0.82 : m >= 18 ? 0.62 : 0.44;
  const streakFactor = Math.max(0.68, 1 - Math.max(0, studyStreak - 1) * 0.08);

  return clamp(eFactor * fFactor * mFactor * streakFactor, 0.2, 1.0);
}

/**
 * Computes dynamic study outcome: poor condition = less progress AND longer time!
 */
export function computeStudyOutcome(state) {
  const efficiency = getStudyEfficiency(state.stats, state.studyStreak);
  const cfg = ACTION_CONFIG.study;

  const productivityGain = Math.max(4, Math.round(cfg.baseGain * efficiency));
  // Lower efficiency stretches both real duration and in-game time cost
  const durationScale = clamp(1 / Math.max(0.52, efficiency), 1.0, 1.85);
  const realDuration = Number((cfg.baseDuration * durationScale).toFixed(2));
  const gameTimeCost = Math.round(cfg.baseGameTimeCost * durationScale);

  const energyCost = state.stats.focus < 30 ? 12 : 10;
  const focusCost = state.studyStreak >= 2 ? 11 : 9;
  const moodCost = state.stats.energy < 30 ? 5 : 3;

  return {
    efficiency,
    productivityGain,
    realDuration,
    gameTimeCost,
    costs: {
      energy: -energyCost,
      focus: -focusCost,
      mood: -moodCost,
      productivity: 0,
      time: 0,
    },
  };
}

export function canStartAction(type, state) {
  if (state.currentAction) {
    return { ok: false, message: 'Finish your current action first!' };
  }

  if (type === 'study') {
    if (state.emergencyStatus === 'active') {
      return {
        ok: false,
        message: 'Rahul needs your help first. Resolve the hostel emergency before studying.',
        popup: 'Emergency Active',
      };
    }

    if (state.stats.energy < 8) {
      return {
        ok: false,
        message: 'Too exhausted to study! Sleep on your bed or cook Maggi/Chai first.',
        popup: 'Too Tired!',
      };
    }
    return { ok: true };
  }

  if (type === 'sleep') {
    if (state.sleepCooldown > 0) {
      return {
        ok: false,
        message: 'You just napped! Study a bit before lying back down.',
        popup: 'Not Sleepy',
      };
    }
    if (state.stats.energy >= 95) {
      return {
        ok: false,
        message: 'Already full of energy! Back to the Study Table.',
        popup: 'Full Energy',
      };
    }
    return { ok: true };
  }

  if (type === 'cook_maggi') {
    if (state.preparedFood.maggi) {
      return { ok: false, message: 'A bowl of Maggi is already cooked and waiting!' };
    }
    return { ok: true };
  }

  if (type === 'cook_chai') {
    if (state.preparedFood.chai) {
      return { ok: false, message: 'Hot chai is already brewed and ready!' };
    }
    return { ok: true };
  }

  if (type === 'eat_maggi') {
    if (!state.preparedFood.maggi) {
      return { ok: false, message: 'Cook Maggi first before eating it!' };
    }
    return { ok: true };
  }

  if (type === 'eat_chai') {
    if (!state.preparedFood.chai) {
      return { ok: false, message: 'Brew chai first before drinking it!' };
    }
    return { ok: true };
  }

  return { ok: false, message: 'Action unavailable.' };
}

export function getActionTimeCost(type) {
  return ACTION_CONFIG[type]?.gameTimeCost || ACTION_CONFIG[type]?.baseGameTimeCost || 0;
}
