export const PLAYER_CONFIG = {
  width: 22,
  height: 16,
  baseSpeed: 152,
  spawnX: 298,
  spawnY: 254,
  interactPadding: 20,
  interactCooldown: 0.35,
};

export function createPlayer() {
  return {
    x: PLAYER_CONFIG.spawnX,
    y: PLAYER_CONFIG.spawnY,
    width: PLAYER_CONFIG.width,
    height: PLAYER_CONFIG.height,
    facing: 'down',
    isMoving: false,
    pose: 'idle', // 'idle' | 'walk' | 'sleep' | 'study' | 'cook' | 'eat_maggi' | 'eat_chai'
    animTime: 0,
    actionTimer: 0,
    interactCooldown: 0,
  };
}

export function getPlayerSpeed(energy) {
  if (energy < 15) return PLAYER_CONFIG.baseSpeed * 0.74;
  if (energy < 35) return PLAYER_CONFIG.baseSpeed * 0.88;
  return PLAYER_CONFIG.baseSpeed;
}
