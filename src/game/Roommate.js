/**
 * Rahul — live in-room roommate entity with his own bed!
 * Independently wanders, walks to his bed, sleeps under the blanket,
 * scrolls his phone in bed, gets back up, interacts with visiting friends,
 * and occasionally approaches the player without blocking movement.
 */

export const RAHUL_BED_SPOTS = {
  entryX: 478,
  entryY: 318,
  bedX: 546,
  bedY: 318,
};

export const RAHUL_WAYPOINTS = [
  { x: 248, y: 226 },
  { x: 368, y: 220 },
  { x: 248, y: 332 },
  { x: 420, y: 292 },
  { x: 266, y: 152 },
  { x: 344, y: 348 },
  { x: 418, y: 214 },
];

export const RAHUL_AMBIENT_LINES = [
  'Need chai?',
  'Wi-Fi feels slow...',
  'Just 1 match bro?',
  'My notes are missing',
  'Maggi smells elite',
  'Deadline = adrenaline',
  'Charger anywhere?',
];

export const RAHUL_PHONE_LINES = [
  'HAHA watch this reel!',
  'Bro meme alert',
  'Canteen group popping',
  'Reply fast pls',
];

export function createRoommate() {
  return {
    id: 'rahul',
    type: 'roommate',
    label: 'Rahul',
    x: 364,
    y: 236,
    width: 22,
    height: 16,
    speed: 60,
    approachSpeed: 88,
    facing: 'left',
    isMoving: false,
    animTime: 0,
    // 'idle' | 'wander' | 'to_bed' | 'sleeping' | 'on_phone_bed' | 'getting_up' | 'approach' | 'talking' | 'chatting_friend'
    mode: 'idle',
    pendingBedActivity: null, // 'sleeping' | 'on_phone_bed'
    waitTimer: 2.5,
    bedTimer: 0,
    nextBedCycleTimer: 16,
    target: { x: 248, y: 226 },
    bubbleText: null,
    bubbleTimer: 0,
    nextAmbientTimer: 10,
  };
}

export function pickNextWaypoint(current) {
  const candidates = RAHUL_WAYPOINTS.filter(
    (wp) => Math.hypot(wp.x - current.x, wp.y - current.y) > 48
  );
  const pool = candidates.length > 0 ? candidates : RAHUL_WAYPOINTS;
  return { ...pool[Math.floor(Math.random() * pool.length)] };
}

function setFacing(rahul, dx, dy) {
  rahul.facing = Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? 'right' : 'left')
    : (dy > 0 ? 'down' : 'up');
}

function moveToward(rahul, tx, ty, speed, dt) {
  const dx = tx - rahul.x;
  const dy = ty - rahul.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 3) {
    rahul.x = tx;
    rahul.y = ty;
    rahul.isMoving = false;
    return true;
  }
  const step = speed * dt;
  rahul.x += (dx / dist) * Math.min(step, dist);
  rahul.y += (dy / dist) * Math.min(step, dist);
  rahul.isMoving = true;
  setFacing(rahul, dx, dy);
  return false;
}

export function wakeRahulIfNeeded(rahul) {
  if (rahul.mode === 'sleeping' || rahul.mode === 'on_phone_bed') {
    rahul.x = RAHUL_BED_SPOTS.entryX;
    rahul.y = RAHUL_BED_SPOTS.entryY;
    rahul.facing = 'left';
  }
}

export function updateRoommateMovement(rahul, player, dt, shouldApproach, allowAmbient) {
  rahul.animTime += dt * (rahul.isMoving ? 6.5 : 2.2);

  if (rahul.bubbleTimer > 0) {
    rahul.bubbleTimer = Math.max(0, rahul.bubbleTimer - dt);
    if (rahul.bubbleTimer <= 0) rahul.bubbleText = null;
  }

  // Talking / chatting with visiting friend holds position
  if (rahul.mode === 'talking' || rahul.mode === 'chatting_friend' || rahul.mode === 'worried') {
    rahul.isMoving = false;
    return { arrivedAtPlayer: false };
  }

  // Occasional non-blocking ambient chatter while wandering/idle
  if (allowAmbient && (rahul.mode === 'idle' || rahul.mode === 'wander')) {
    rahul.nextAmbientTimer -= dt;
    if (rahul.nextAmbientTimer <= 0) {
      rahul.nextAmbientTimer = 14 + Math.random() * 10;
      rahul.bubbleText =
        RAHUL_AMBIENT_LINES[Math.floor(Math.random() * RAHUL_AMBIENT_LINES.length)];
      rahul.bubbleTimer = 3.2;
    }
  }

  // Independent bed routine (sleep or phone in bed!)
  if (rahul.mode === 'sleeping' || rahul.mode === 'on_phone_bed') {
    rahul.isMoving = false;
    rahul.bedTimer -= dt;

    if (allowAmbient && rahul.mode === 'on_phone_bed' && rahul.bubbleTimer <= 0 && Math.random() < 0.008) {
      rahul.bubbleText =
        RAHUL_PHONE_LINES[Math.floor(Math.random() * RAHUL_PHONE_LINES.length)];
      rahul.bubbleTimer = 2.6;
    }

    if (rahul.bedTimer <= 0) {
      rahul.mode = 'getting_up';
      rahul.bubbleText = rahul.pendingBedActivity === 'sleeping' ? '*yawn* Back up!' : 'Okay, phone break done';
      rahul.bubbleTimer = 2.4;
    }
    return { arrivedAtPlayer: false };
  }

  if (rahul.mode === 'getting_up') {
    if (moveToward(rahul, RAHUL_BED_SPOTS.entryX, RAHUL_BED_SPOTS.entryY, rahul.speed, dt)) {
      rahul.mode = 'idle';
      rahul.waitTimer = 2.2;
      rahul.nextBedCycleTimer = 24 + Math.random() * 14;
      rahul.pendingBedActivity = null;
    }
    return { arrivedAtPlayer: false };
  }

  if (rahul.mode === 'to_bed') {
    if (moveToward(rahul, RAHUL_BED_SPOTS.entryX, RAHUL_BED_SPOTS.entryY, rahul.speed, dt)) {
      rahul.x = RAHUL_BED_SPOTS.bedX;
      rahul.y = RAHUL_BED_SPOTS.bedY;
      rahul.facing = 'down';
      rahul.isMoving = false;
      rahul.mode = rahul.pendingBedActivity || 'sleeping';
      rahul.bedTimer = rahul.mode === 'sleeping' ? 12 + Math.random() * 5 : 10 + Math.random() * 4;
      rahul.bubbleText = rahul.mode === 'sleeping' ? '5 min nap...' : 'Checking reels...';
      rahul.bubbleTimer = 2.4;
    }
    return { arrivedAtPlayer: false };
  }

  // Trigger approaching player for distraction
  if (shouldApproach && rahul.mode !== 'approach') {
    rahul.mode = 'approach';
    rahul.bubbleText = 'Yo bro, got a sec?';
    rahul.bubbleTimer = 3.2;
  }

  if (rahul.mode === 'approach') {
    const dx = player.x - rahul.x;
    const dy = player.y - rahul.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= 44) {
      rahul.isMoving = false;
      setFacing(rahul, dx, dy);
      return { arrivedAtPlayer: true };
    }

    moveToward(rahul, player.x, player.y, rahul.approachSpeed, dt);
    return { arrivedAtPlayer: false };
  }

  // Decide to autonomously go lie down / use phone on his own bed
  if (allowAmbient && (rahul.mode === 'idle' || rahul.mode === 'wander')) {
    rahul.nextBedCycleTimer -= dt;
    if (rahul.nextBedCycleTimer <= 0) {
      rahul.mode = 'to_bed';
      rahul.pendingBedActivity = Math.random() < 0.55 ? 'sleeping' : 'on_phone_bed';
      rahul.bubbleText =
        rahul.pendingBedActivity === 'sleeping' ? 'Gonna crash a bit...' : 'Phone time on bed';
      rahul.bubbleTimer = 2.4;
      return { arrivedAtPlayer: false };
    }
  }

  // Calm idle / wander cycle
  if (rahul.mode === 'idle') {
    rahul.isMoving = false;
    rahul.waitTimer -= dt;
    if (rahul.waitTimer <= 0) {
      rahul.target = pickNextWaypoint(rahul);
      rahul.mode = 'wander';
    }
    return { arrivedAtPlayer: false };
  }

  if (moveToward(rahul, rahul.target.x, rahul.target.y, rahul.speed, dt)) {
    rahul.mode = 'idle';
    rahul.waitTimer = 2.4 + Math.random() * 2.8;
  }

  return { arrivedAtPlayer: false };
}
