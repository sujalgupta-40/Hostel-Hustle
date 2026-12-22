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

export const TOTAL_TIME_SECONDS = 600; // 10:00 minutes

// Slower passive drains leave room for active recovery and focused study.
export const PASSIVE_DRAIN = {
  energyPerSec: 0.30,
  focusPerSec: 0.40,
  moodPerSec: 0.22,
  stressMoodExtraPerSec: 0.18, // Added when Energy or Focus < 30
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
    energyCost: 3,
    label: 'Cooking Maggi...',
  },
  cook_chai: {
    realDuration: 2.2,
    gameTimeCost: 10,
    energyCost: 2,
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
  PROFESSIONAL_PROCRASTINATOR: 'PROFESSIONAL_PROCRASTINATOR',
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
    kicker: 'DEADLINE REPORT · CLOSE CALL',
    title: 'BARELY SURVIVED',
    subtitle: 'So close. The deadline arrived before the final paragraph.',
    flavor: 'The draft had potential, the clock had other plans. Rahul recommends fewer side quests next time.',
    tone: 'mixed',
  },
  [ENDING_TYPES.PROFESSIONAL_PROCRASTINATOR]: {
    kicker: 'DEADLINE MISSED',
    title: 'PROFESSIONAL PROCRASTINATOR',
    subtitle: 'The deadline arrived while the assignment was still warming up.',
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
    nextPhonePingTimer: 58,
    preparedFood: {
      maggi: false,
      chai: false,
    },
    currentAction: null,
    studyEfficiency: 1,
    roommateApproachTimer: 68,
    roommateCooldown: 0,
    studyStarted: false,
    emergencyTriggerTimer: null,
    emergencyTriggered: false,
    emergencyStatus: 'inactive',
    emergencyIgnored: false,
    rahulBond: 50,
    rahulMemory: {
      interactions: 0,
      emergenciesHelped: 0,
      emergencyIgnores: 0,
      invitationsAccepted: 0,
      invitationsDeclined: 0,
      gamingSessions: 0,
      socialSessions: 0,
      helpAccepted: 0,
      studySessions: 0,
    },
    activityStats: {
      studySeconds: 0,
      phoneSeconds: 0,
      restingSeconds: 0,
      eatingSeconds: 0,
      distractionsAccepted: 0,
    },
    phoneDialogStartedAt: null,
    assignmentCompletedBeforeDeadline: null,
    friendVisitTimer: 58,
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

  const type = completed
    ? ENDING_TYPES.ACADEMIC_WEAPON
    : stats.productivity >= 70
      ? ENDING_TYPES.BARELY_SURVIVED
      : ENDING_TYPES.PROFESSIONAL_PROCRASTINATOR;
  const completedBeforeDeadline = completed
    ? state.assignmentCompletedBeforeDeadline ?? remainingTime > 0
    : false;
  const endingMeta = { ...ENDING_META[type] };
  if (completed && !completedBeforeDeadline) {
    endingMeta.subtitle = 'Assignment completed as the clock ran out.';
    endingMeta.flavor = 'A buzzer-beater finish. The assignment is done, but there was no time left to celebrate.';
  }
  const rahulMemory = state.rahulMemory || {};
  const activityStats = state.activityStats || {};
  const ignoredRahul =
    (rahulMemory.invitationsDeclined || 0) + (rahulMemory.emergencyIgnores || 0);
  const rahulComment = getRahulFinalComment(state, rahulMemory, ignoredRahul);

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
    ...endingMeta,
    finalProductivity: Math.round(stats.productivity),
    assignmentCompletedBeforeDeadline: completedBeforeDeadline,
    studySeconds: Math.round(activityStats.studySeconds || 0),
    phoneSeconds: Math.round(activityStats.phoneSeconds || 0),
    restingSeconds: Math.round(activityStats.restingSeconds || 0),
    eatingSeconds: Math.round(activityStats.eatingSeconds || 0),
    rahulInteractions: rahulMemory.interactions || 0,
    emergenciesHandled: rahulMemory.emergenciesHelped || 0,
    distractionsAccepted: activityStats.distractionsAccepted || 0,
    rahulComment,
    remainingEnergy: Math.round(stats.energy),
    remainingFocus: Math.round(stats.focus),
    remainingMood: Math.round(stats.mood ?? 50),
    remainingTime: Math.max(0, Math.ceil(remainingTime)),
    totalInteractions,
    interruptions,
    finalScore,
  };
}

function getRahulFinalComment(state, memory, ignoredRahul) {
  if ((memory.emergenciesHelped || 0) > 0) {
    return 'You had my back when my friend was locked out. I owe you one, bro.';
  }
  if (ignoredRahul >= 2) {
    return 'I got the hint after a few tries. Good luck with that assignment, bro.';
  }
  if ((memory.invitationsAccepted || 0) >= 2) {
    return 'Those canteen and hangout breaks were legendary. Same time next run?';
  }
  if ((memory.studySessions || 0) >= 4) {
    return 'You put in serious work today. I knew you could pull it off, bro.';
  }
  if (state.stats.energy < 28 || state.stats.focus < 28) {
    return 'You were running on fumes by the end. Next time, let me convince you to take a break.';
  }
  if ((memory.interactions || 0) > 0) {
    return 'Room 204 was more fun with you around. Now please submit that assignment, bro.';
  }
  return 'Quiet run, bro. Next time, say hi before the deadline panic starts.';
}
