/**
 * Occasional visiting hostel friends (Kabir & Arjun).
 * They enter through Room 204's door, interact with Rahul, sometimes approach
 * the player with social distractions, and leave after a short visit.
 * Zero blocking collision against the player or furniture.
 */

const DOOR_ENTRY = { x: 309, y: 392 };

export const FRIEND_PROFILES = [
  {
    id: 'kabir',
    name: 'Kabir',
    shirtMain: '#479458',
    shirtHi: '#6cc27d',
    shirtShade: '#2d6339',
    pantsMain: '#383d4a',
    pantsHi: '#535a6e',
    hairMain: '#241815',
    hairHi: '#4a322c',
    skin: '#dfaa80',
    events: [
      {
        title: 'FIFA Tournament in 207',
        situation: 'Kabir grins from the doorway holding an extra controller.',
        dialogue: 'Bro, Room 207 started a knockout cup! Rahul is hyping it — come play one match!',
        choices: [
          {
            id: 'play_match',
            label: 'Play one quick match',
            description: 'Big mood boost, eats serious time & focus',
            outcome: 'You scored a 90th-minute screamer and yelled down the corridor! Worth the chaos?',
            effects: { energy: -6, focus: -14, mood: 22, productivity: 0, time: -26 },
          },
          {
            id: 'chat_briefly',
            label: 'Hang out for 2 minutes',
            description: 'Friendly laugh, moderate time & focus cost',
            outcome: 'Quick banter with Kabir & Rahul loosened your stress before returning.',
            effects: { energy: -2, focus: -8, mood: 14, productivity: 0, time: -12 },
          },
          {
            id: 'ignore_friend',
            label: 'Keep studying & wave him off',
            description: 'Protects focus & clock, slight mood dip',
            outcome: 'Kabir salutes your dedication and heads back to Room 207.',
            effects: { energy: 0, focus: 3, mood: -5, productivity: 2, time: -3 },
          },
        ],
      },
    ],
  },
  {
    id: 'arjun',
    name: 'Arjun',
    shirtMain: '#6a53a3',
    shirtHi: '#8f78cc',
    shirtShade: '#44336e',
    pantsMain: '#2d3b42',
    pantsHi: '#465b66',
    hairMain: '#1f1614',
    hairHi: '#3d2c28',
    skin: '#e8b68e',
    events: [
      {
        title: 'Midnight Terrace Walk',
        situation: 'Arjun leans near Rahul’s bed sipping cold coffee.',
        dialogue: 'Everyone is chilling on the terrace after the rain! Come get fresh air for ten mins.',
        choices: [
          {
            id: 'go_terrace',
            label: 'Step out to the terrace',
            description: 'Huge mood lift, costs time & focus drift',
            outcome: 'Cool breeze and campus gossip reset your vibe completely!',
            effects: { energy: 6, focus: -10, mood: 24, productivity: 0, time: -24 },
          },
          {
            id: 'talk_in_room',
            label: 'Chat briefly inside',
            description: 'Small mood pick-me-up, small time hit',
            outcome: 'Short laugh with Arjun and Rahul before getting back to your laptop.',
            effects: { energy: 0, focus: -6, mood: 12, productivity: 0, time: -10 },
          },
          {
            id: 'decline_stay',
            label: 'Decline & stay locked in',
            description: 'Saves precious deadline time',
            outcome: 'Arjun laughs and tells Rahul to leave you alone for a while.',
            effects: { energy: 0, focus: 4, mood: -4, productivity: 2, time: -3 },
          },
        ],
      },
    ],
  },
];

export function createVisitingFriend(profileIndex = null) {
  const idx = profileIndex !== null
    ? profileIndex % FRIEND_PROFILES.length
    : Math.floor(Math.random() * FRIEND_PROFILES.length);
  const profile = FRIEND_PROFILES[idx];

  return {
    id: `friend_${profile.id}`,
    profileId: profile.id,
    type: 'friend',
    label: profile.name,
    colors: {
      shirtMain: profile.shirtMain,
      shirtHi: profile.shirtHi,
      shirtShade: profile.shirtShade,
      pantsMain: profile.pantsMain,
      pantsHi: profile.pantsHi,
      hairMain: profile.hairMain,
      hairHi: profile.hairHi,
      skin: profile.skin,
    },
    x: DOOR_ENTRY.x,
    y: DOOR_ENTRY.y,
    width: 22,
    height: 16,
    speed: 74,
    facing: 'up',
    isMoving: true,
    animTime: 0,
    // 'entering' -> 'visit_rahul' -> 'approach_player' | 'hangout' -> 'leaving' -> 'gone'
    mode: 'entering',
    stayTimer: 20 + Math.random() * 8,
    rahulChatTimer: 4.5,
    approachedPlayer: false,
    bubbleText: `Yo! Anyone in 204?`,
    bubbleTimer: 2.8,
    eventTemplate: profile.events[0],
  };
}

function stepToward(npc, tx, ty, speed, dt) {
  const dx = tx - npc.x;
  const dy = ty - npc.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 4) {
    npc.x = tx;
    npc.y = ty;
    npc.isMoving = false;
    return true;
  }
  const step = speed * dt;
  npc.x += (dx / dist) * Math.min(step, dist);
  npc.y += (dy / dist) * Math.min(step, dist);
  npc.isMoving = true;
  npc.facing = Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? 'right' : 'left')
    : (dy > 0 ? 'down' : 'up');
  return false;
}

export function updateVisitingFriend(friend, rahul, player, dt, allowInterrupt) {
  if (!friend) return { leftRoom: false, arrivedAtPlayer: false };

  friend.animTime += dt * (friend.isMoving ? 7 : 2.2);
  if (friend.bubbleTimer > 0) {
    friend.bubbleTimer = Math.max(0, friend.bubbleTimer - dt);
    if (friend.bubbleTimer <= 0) friend.bubbleText = null;
  }

  if (friend.mode === 'talking') {
    friend.isMoving = false;
    return { leftRoom: false, arrivedAtPlayer: false };
  }

  if (friend.mode === 'entering') {
    // Walk up toward Rahul's side / center rug
    const tx = rahul.mode === 'sleeping' || rahul.mode === 'on_phone_bed'
      ? 472
      : Math.max(220, Math.min(440, rahul.x - 32));
    const ty = rahul.mode === 'sleeping' || rahul.mode === 'on_phone_bed'
      ? 318
      : Math.max(190, Math.min(340, rahul.y));

    if (stepToward(friend, tx, ty, friend.speed, dt)) {
      friend.mode = 'visit_rahul';
      friend.rahulChatTimer = 4.2;
      if (rahul.mode === 'sleeping') {
        friend.bubbleText = 'Rahul crashed again...';
        friend.bubbleTimer = 3.0;
      } else {
        rahul.bubbleText = `Yo ${friend.label}!`;
        rahul.bubbleTimer = 2.6;
        friend.bubbleText = 'Free for a bit?';
        friend.bubbleTimer = 2.6;
        if (rahul.mode === 'idle' || rahul.mode === 'wander') {
          rahul.mode = 'chatting_friend';
        }
      }
    }
    return { leftRoom: false, arrivedAtPlayer: false };
  }

  if (friend.mode === 'visit_rahul') {
    friend.isMoving = false;
    friend.rahulChatTimer -= dt;
    if (friend.rahulChatTimer <= 0) {
      if (rahul.mode === 'chatting_friend') {
        rahul.mode = 'idle';
        rahul.waitTimer = 1.6;
      }
      if (!friend.approachedPlayer && allowInterrupt) {
        friend.mode = 'approach_player';
        friend.bubbleText = 'Hey! Quick break?';
        friend.bubbleTimer = 2.8;
      } else {
        friend.mode = 'hangout';
      }
    }
    return { leftRoom: false, arrivedAtPlayer: false };
  }

  if (friend.mode === 'approach_player') {
    const dx = player.x - friend.x;
    const dy = player.y - friend.y;
    if (Math.hypot(dx, dy) <= 46) {
      friend.isMoving = false;
      friend.approachedPlayer = true;
      friend.facing = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? 'right' : 'left')
        : (dy > 0 ? 'down' : 'up');
      return { leftRoom: false, arrivedAtPlayer: true };
    }
    stepToward(friend, player.x, player.y, friend.speed * 1.1, dt);
    return { leftRoom: false, arrivedAtPlayer: false };
  }

  if (friend.mode === 'hangout') {
    friend.isMoving = false;
    friend.stayTimer -= dt;
    if (friend.stayTimer <= 0) {
      friend.mode = 'leaving';
      friend.bubbleText = 'Later bros!';
      friend.bubbleTimer = 2.5;
    }
    return { leftRoom: false, arrivedAtPlayer: false };
  }

  if (friend.mode === 'leaving') {
    if (stepToward(friend, DOOR_ENTRY.x, DOOR_ENTRY.y, friend.speed, dt)) {
      if (rahul.mode === 'chatting_friend') {
        rahul.mode = 'idle';
      }
      return { leftRoom: true, arrivedAtPlayer: false };
    }
  }

  return { leftRoom: false, arrivedAtPlayer: false };
}
