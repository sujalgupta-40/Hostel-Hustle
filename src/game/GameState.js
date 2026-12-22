export const TILE_SIZE = 32;
export const GRID_COLS = 20;
export const GRID_ROWS = 14;

export const WORLD_WIDTH = GRID_COLS * TILE_SIZE;   // 640
export const WORLD_HEIGHT = GRID_ROWS * TILE_SIZE; // 448

export const ROOM_BOUNDS = {
  left: TILE_SIZE,                  // 32
  top: 68,                          // Tall 3/4 RPG plaster wall
  right: WORLD_WIDTH - TILE_SIZE,   // 608
  bottom: WORLD_HEIGHT - TILE_SIZE, // 416
};

// More challenging starting values so survival management begins immediately
export const INITIAL_STATS = {
  energy: 60,
  focus: 58,
  mood: 55,
  productivity: 0,
};

export const TOTAL_TIME_SECONDS = 300; // 5:00 minutes

// Faster, balanced survival drains
export const PASSIVE_DRAIN = {
  energyPerSec: 0.42,
  focusPerSec: 0.55,
  moodPerSec: 0.30,
  stressMoodExtraPerSec: 0.25, // Added when Energy or Focus < 30
};

export const OBJECTIVE_TEXT = 'Complete your assignment before the deadline.';

export const LOW_STAT_THRESHOLD = 28;

export const STAT_LIMITS = {
  min: 0,
  max: 100,
};

export const ACTION_CONFIG = {
  study: {
    baseDuration: 2.1,
    baseGameTimeCost: 12,
    baseGain: 21, // Maximum productivity gain at 100% condition efficiency
    label: 'Studying...',
  },
  sleep: {
    realDuration: 2.5,
    gameTimeCost: 22,
    energyGain: 38,
    moodGain: 8,
    label: 'Sleeping...',
  },
  cook_maggi: {
    realDuration: 2.8,
    gameTimeCost: 16,
    energyCost: 4,
    label: 'Cooking Maggi...',
  },
  cook_chai: {
    realDuration: 2.2,
    gameTimeCost: 10,
    energyCost: 3,
    label: 'Brewing Chai...',
  },
  eat_maggi: {
    realDuration: 2.1,
    gameTimeCost: 14,
    energyGain: 30,
    focusGain: 10,
    moodGain: 15,
    label: 'Eating Maggi...',
  },
  eat_chai: {
    realDuration: 1.6,
    gameTimeCost: 9,
    energyGain: 18,
    focusGain: 18,
    moodGain: 9,
    label: 'Sipping Chai...',
  },
};

export const ENDING_TYPES = {
  ACADEMIC_WEAPON: 'ACADEMIC_WEAPON',
  BARELY_SURVIVED: 'BARELY_SURVIVED',
  HOSTEL_DISASTER: 'HOSTEL_DISASTER',
};

export const ENDING_META = {
  [ENDING_TYPES.ACADEMIC_WEAPON]: {
    kicker: 'VICTORY · TOP OF THE WING',
    title: 'ACADEMIC WEAPON',
    subtitle: 'Submitted on time, hydrated, and somehow still functioning.',
    flavor: 'Even Rahul paused his phone scrolling when you pressed Submit with energy to spare. Legend status unlocked in Block B.',
    tone: 'win',
  },
  [ENDING_TYPES.BARELY_SURVIVED]: {
    kicker: 'SUBMITTED · ZERO SLEEP',
    title: 'BARELY SURVIVED',
    subtitle: 'Assignment uploaded at the buzzer on fumes and Maggi broth.',
    flavor: 'You hit 100% with twitching eyes and a warm laptop. Nobody asks how clean the citations are — it is IN.',
    tone: 'mixed',
  },
  [ENDING_TYPES.HOSTEL_DISASTER]: {
    kicker: 'DEADLINE MISSED',
    title: 'HOSTEL DISASTER',
    subtitle: 'Midnight struck before the final paragraph existed.',
    flavor: 'The portal locked. Rahul leans back on his bed and asks: "Bro... Maggi round two?" College strikes again.',
    tone: 'lose',
  },
};

export function createInitialGameData(phase = 'menu') {
  return {
    phase, // 'menu' | 'playing' | 'paused' | 'dialog' | 'gameover'
    elapsed: 0,
    remainingTime: TOTAL_TIME_SECONDS,
    stats: { ...INITIAL_STATS },
    objective: OBJECTIVE_TEXT,
    totalInteractions: 0,
    interruptions: 0,
    phoneChecks: 0,
    unreadPhoneAlerts: 1,
    nextPhonePingTimer: 32,
    preparedFood: {
      maggi: false,
      chai: false,
    },
    currentAction: null,
    studyEfficiency: 1,
    roommateApproachTimer: 44,
    roommateCooldown: 0,
    friendVisitTimer: 36,
    aiLoading: false,
    activeDialog: null, // { type: 'roommate' | 'phone' | 'kitchen' | 'friend', ... }
    interactionHistory: [],
    studyStreak: 0,
    sleepCooldown: 0,
    corridorCooldown: 0,
    ending: null,
    toast: null,
    activeEffect: null,
    popups: [],
    screenTint: 0,
    screenTintColor: '#ffe082',
    nextPopupId: 1,
  };
}

/**
 * Computes final ending type & score from current run state.
 */
export function evaluateEnding(state) {
  const { stats, remainingTime, totalInteractions, interruptions } = state;
  const completed = stats.productivity >= STAT_LIMITS.max;

  let type = ENDING_TYPES.HOSTEL_DISASTER;
  if (completed) {
    if (stats.energy >= 25 && stats.focus >= 20) {
      type = ENDING_TYPES.ACADEMIC_WEAPON;
    } else {
      type = ENDING_TYPES.BARELY_SURVIVED;
    }
  }

  const productivityScore = Math.round(stats.productivity * 10);
  const timeBonus = Math.round(remainingTime * 4);
  const wellnessBonus = Math.round((stats.energy + stats.focus + (stats.mood ?? 50)) * 2.5);
  const interactionBonus = totalInteractions * 15;
  const interruptionPenalty = interruptions * 20;
  const finalScore = Math.max(
    0,
    productivityScore + timeBonus + wellnessBonus + interactionBonus - interruptionPenalty
  );

  return {
    type,
    ...ENDING_META[type],
    finalProductivity: Math.round(stats.productivity),
    remainingEnergy: Math.round(stats.energy),
    remainingFocus: Math.round(stats.focus),
    remainingMood: Math.round(stats.mood ?? 50),
    remainingTime: Math.max(0, Math.ceil(remainingTime)),
    totalInteractions,
    interruptions,
    finalScore,
  };
}
