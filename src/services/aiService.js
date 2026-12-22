/**
 * Client-side service for Rahul (the AI roommate).
 * - Calls our server-side Vercel endpoint (/api/roommate) so keys stay hidden.
 * - Uses a fast timeout so slow APIs never freeze gameplay.
 * - Seamlessly falls back to rich, context-aware local roommate events.
 */
import { TOTAL_TIME_SECONDS } from '../game/GameState.js';

const AI_TIMEOUT_MS = 4500;

const LOCAL_EVENTS = [
  {
    id: 'canteen_run',
    tags: ['general', 'hungry', 'low_energy', 'invitation'],
    title: 'Canteen Expedition',
    situation: 'Rahul bursts in wearing flip-flops and holding his hostel keys.',
    dialogue: 'Bro! Everyone is going to the canteen for samosas and chai. Come with us!',
    choices: [
      {
        id: 'go_canteen',
        label: 'Go to the canteen',
        description: 'Big energy & mood boost, costs serious time',
        outcome: 'You inhaled hot samosas with the wing. Full belly, lighter clock!',
        effects: { energy: 22, focus: 6, productivity: 0, time: -28 },
      },
      {
        id: 'refuse_politely',
        label: 'Politely refuse',
        description: 'Protect your deadline, stay locked in',
        outcome: 'Rahul sighs dramatically like a Bollywood hero, then lets you study.',
        effects: { energy: -2, focus: 8, productivity: 4, time: -5 },
      },
      {
        id: 'ask_food',
        label: 'Ask him to bring food',
        description: 'Modest snack boost, small time cost',
        outcome: 'Rahul agrees—only if you pay for his extra bun maska. Worth it!',
        effects: { energy: 14, focus: 4, productivity: 0, time: -10 },
      },
    ],
  },
  {
    id: 'borrow_laptop',
    tags: ['general', 'high_progress'],
    title: 'The 10-Minute Request',
    situation: 'Rahul hovers near the desk with suspiciously hopeful eyes.',
    dialogue: 'Bro, can I borrow your laptop? Just for 10 minutes to submit a form. Promise!',
    choices: [
      {
        id: 'give_laptop',
        label: 'Give him the laptop',
        description: 'Huge time drain & risk, Rahul owes you later',
        outcome: '"10 minutes" turned into a YouTube rabbit hole, though he fixed your formatting.',
        effects: { energy: 4, focus: -10, productivity: 4, time: -26 },
      },
      {
        id: 'refuse_laptop',
        label: 'Refuse firmly',
        description: 'Keep typing uninterrupted',
        outcome: 'He calls you a "heartless topper" and immediately goes to bother Room 205.',
        effects: { energy: -2, focus: 6, productivity: 5, time: -5 },
      },
      {
        id: 'wait_turn',
        label: 'Ask him to wait',
        description: 'Quick compromise, slight focus dip',
        outcome: 'You promised him after midnight. Rahul sets a 20-minute alarm on his phone.',
        effects: { energy: 0, focus: -3, productivity: 2, time: -8 },
      },
    ],
  },
  {
    id: 'gaming_invite',
    tags: ['general', 'low_focus', 'invitation'],
    title: 'Rank Push Emergency',
    situation: 'Rahul holds up two earphones and whispers urgently from the doorway.',
    dialogue: 'Why are you studying so much? Our squad needs ONE more player. Come play!',
    choices: [
      {
        id: 'join_match',
        label: 'Join one quick match',
        description: 'Refreshes focus, burns precious time',
        outcome: 'You clutched one round and yelled too loud. Weirdly refreshing, very risky.',
        effects: { energy: -4, focus: 16, productivity: 0, time: -25 },
      },
      {
        id: 'ignore_him',
        label: 'Ignore him',
        description: 'Stay focused, minimal time loss',
        outcome: 'Rahul watches you type in silence for 5 awkward seconds, then leaves.',
        effects: { energy: -2, focus: 4, productivity: 4, time: -6 },
      },
      {
        id: 'explain_deadline',
        label: 'Tell him your deadline',
        description: 'He turns surprisingly supportive',
        outcome: 'Rahul actually brings you water and tells the corridor to keep it down!',
        effects: { energy: 8, focus: 10, productivity: 3, time: -9 },
      },
    ],
  },
  {
    id: 'wifi_crisis',
    tags: ['urgent', 'general'],
    title: 'Hostel Wi-Fi Drama',
    situation: 'Rahul knocks holding his phone high in the air like a radar dish.',
    dialogue: 'BRO, hostel Wi-Fi just died in our wing! Are you getting signal near the window?',
    choices: [
      {
        id: 'hotspot_share',
        label: 'Offer your mobile hotspot',
        description: 'Good karma & he shares class notes back',
        outcome: 'Rahul sends you his neat lecture screenshots in gratitude!',
        effects: { energy: -4, focus: 4, productivity: 10, time: -12 },
      },
      {
        id: 'offline_mode',
        label: 'Stay offline and write',
        description: 'Zero distractions, solid focus boost',
        outcome: 'With no Wi-Fi temptations, you actually cranked out strong paragraphs.',
        effects: { energy: -3, focus: 10, productivity: 7, time: -7 },
      },
      {
        id: 'troubleshoot_router',
        label: 'Restart the corridor router',
        description: 'Takes time, helps everyone',
        outcome: 'The classic unplug-wait-10-seconds trick worked. Wing B cheers your name!',
        effects: { energy: -8, focus: 6, productivity: 2, time: -18 },
      },
    ],
  },
  {
    id: 'helpful_notes',
    tags: ['low_focus', 'high_progress', 'urgent'],
    title: 'Rare Useful Rahul',
    situation: 'Rahul waves a crumpled printout at you with a proud grin.',
    dialogue: 'Wait, don’t kick me out! I actually got last year’s solved assignment from a senior.',
    choices: [
      {
        id: 'review_together',
        label: 'Review it together',
        description: 'Big productivity jump, costs moderate time',
        outcome: 'Jackpot! That clarified the hardest section in minutes.',
        effects: { energy: -5, focus: 4, productivity: 14, time: -15 },
      },
      {
        id: 'snap_photo',
        label: 'Snap a photo & skim',
        description: 'Fast productivity boost',
        outcome: 'Blurry photos, decent clues. Enough to speed up your draft!',
        effects: { energy: -2, focus: 2, productivity: 9, time: -8 },
      },
      {
        id: 'trust_own_work',
        label: 'Trust your own draft',
        description: 'Small focus confidence boost',
        outcome: 'You stick to your own logic. Clean, original, zero panic.',
        effects: { energy: 0, focus: 9, productivity: 3, time: -5 },
      },
    ],
  },
  {
    id: 'midnight_playlist',
    tags: ['low_energy', 'general', 'invitation'],
    title: 'Speaker Check Incident',
    situation: 'A bass-heavy hostel remix faintly vibrates through the door.',
    dialogue: 'Rate this playlist out of 10 bro! Also should I keep playing it or grab headphones?',
    choices: [
      {
        id: 'ask_headphones',
        label: 'Ask him to use headphones',
        description: 'Instant calm & better focus',
        outcome: 'Peace returns to Room 204. Your brain immediately thanks you.',
        effects: { energy: 2, focus: 12, productivity: 3, time: -6 },
      },
      {
        id: 'jam_one_song',
        label: 'Vibe to one song',
        description: 'Wakes you up when tired',
        outcome: 'One terrible dance move later, you somehow feel way more awake.',
        effects: { energy: 12, focus: 6, productivity: 0, time: -12 },
      },
      {
        id: 'recommend_lofi',
        label: 'Request chill lo-fi instead',
        description: 'Balanced energy & study flow',
        outcome: 'Even Rahul admits the lo-fi beat hits nicely at midnight.',
        effects: { energy: 4, focus: 10, productivity: 5, time: -9 },
      },
    ],
  },
  {
    id: 'maggi_negotiation',
    tags: ['low_energy', 'urgent'],
    title: 'The Maggi Kettle Deal',
    situation: 'You smell unmistakable double-masala Maggi drifting under the door.',
    dialogue: 'Bro, I made an extra packet by "accident". Trade you half for checking my intro?',
    choices: [
      {
        id: 'take_deal',
        label: 'Read intro for Maggi',
        description: 'Great energy boost, costs a little time',
        outcome: 'Warm noodles restored your soul. Rahul’s intro had 3 hilarious typos.',
        effects: { energy: 18, focus: 6, productivity: 2, time: -14 },
      },
      {
        id: 'just_tea',
        label: 'Steal a sip of chai',
        description: 'Fast energy kick',
        outcome: 'Quick chai refill and straight back to your desk!',
        effects: { energy: 10, focus: 4, productivity: 0, time: -7 },
      },
      {
        id: 'decline_maggi',
        label: 'Decline heroically',
        description: 'Strongest willpower moment of college',
        outcome: 'You somehow turned down free Maggi. Focus skyrocketed out of pure discipline.',
        effects: { energy: -3, focus: 12, productivity: 5, time: -4 },
      },
    ],
  },
];

function selectContextualFallback(context, usedIds) {
  const candidates = LOCAL_EVENTS.filter((event) => !usedIds.has(event.id));
  const pool = candidates.length > 0 ? candidates : LOCAL_EVENTS;
  const memory = context.rahulMemory || {};

  const scored = pool.map((event) => {
    let score = Math.random() * 2;
    if (context.energy < 35 && event.tags.includes('low_energy')) score += 4;
    if (context.focus < 35 && event.tags.includes('low_focus')) score += 4;
    if (context.remainingTime < TOTAL_TIME_SECONDS / 3 && event.tags.includes('urgent')) score += 4;
    if (context.productivity > 55 && event.tags.includes('high_progress')) score += 3;
    if (memory.invitationsAccepted >= 2 && event.tags.includes('invitation')) score += 3;
    return { event, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen = scored[0].event;

  const result = {
    ...chosen,
    source: 'fallback',
    choices: chosen.choices.map((c) => ({ ...c, effects: { ...c.effects } })),
  };

  const ignoredRahul = memory.ignoredRahul || 0;
  let memoryLine = '';
  if (ignoredRahul >= 2) {
    memoryLine = ' No pressure if you are busy again, bro.';
  } else if (memory.emergenciesHelped > 0) {
    memoryLine = ' I still owe you for helping me out earlier.';
  } else if (memory.invitationsAccepted >= 2) {
    memoryLine = ' I know you are always up for a quick hangout.';
  } else if (memory.studySessions >= 4) {
    memoryLine = ' You have been putting in serious work lately.';
  } else if (context.energy < 28 || context.focus < 28) {
    memoryLine = ' You look exhausted — maybe take a breather.';
  }

  if (memoryLine) result.dialogue = `${result.dialogue}${memoryLine}`;
  return result;
}

function isValidEvent(data) {
  return (
    data &&
    typeof data === 'object' &&
    typeof data.title === 'string' &&
    typeof data.dialogue === 'string' &&
    Array.isArray(data.choices) &&
    data.choices.length === 3 &&
    data.choices.every(
      (c) => c && typeof c.label === 'string' && c.effects && typeof c.effects === 'object'
    )
  );
}

const usedFallbackIds = new Set();

export function resetRoommateHistory() {
  usedFallbackIds.clear();
}

export async function fetchRoommateEvent(context, signal) {
  const controller = new AbortController();
  const abortRequest = () => controller.abort();
  if (signal?.aborted) {
    controller.abort();
  } else {
    signal?.addEventListener('abort', abortRequest, { once: true });
  }
  const timeoutId = window.setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const response = await fetch('/api/roommate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(context),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`AI endpoint returned ${response.status}`);
    }

    const data = await response.json();
    if (!isValidEvent(data)) {
      throw new Error('Malformed AI payload');
    }

    return data;
  } catch {
    const fallback = selectContextualFallback(context, usedFallbackIds);
    usedFallbackIds.add(fallback.id);
    if (usedFallbackIds.size >= LOCAL_EVENTS.length) {
      usedFallbackIds.clear();
    }
    return fallback;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortRequest);
  }
}
