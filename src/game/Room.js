import { ROOM_BOUNDS, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from './GameState.js';

/**
 * Outer walls of Room 204 as solid AABB colliders.
 */
export const WALL_COLLIDERS = [
  { id: 'wall-top', x: 0, y: 0, width: WORLD_WIDTH, height: ROOM_BOUNDS.top },
  { id: 'wall-bottom', x: 0, y: ROOM_BOUNDS.bottom, width: WORLD_WIDTH, height: TILE_SIZE },
  { id: 'wall-left', x: 0, y: 0, width: ROOM_BOUNDS.left, height: WORLD_HEIGHT },
  { id: 'wall-right', x: ROOM_BOUNDS.right, y: 0, width: TILE_SIZE, height: WORLD_HEIGHT },
];

/**
 * Decorative non-blocking floor props.
 */
export const FLOOR_PROPS = {
  rug: { x: 212, y: 204, width: 196, height: 118 },
  doormat: { x: 278, y: 386, width: 84, height: 28 },
  shoes: { x: 146, y: 164, width: 26, height: 18 },
  hallwayShoes: { x: 374, y: 392, width: 26, height: 18 },
};

/**
 * Room 204 Furniture Layout:
 * - Player Bed: top-left
 * - Phone Stand: mid-left
 * - Food & Cooking Table: bottom-left
 * - Window: top wall center-left
 * - Cupboard: top wall between window and study desk
 * - Study Table + CENTRED Chair: top-right
 * - Dustbin: beside study desk right edge
 * - Backpack: tucked against right wall below desk
 * - Rahul's Bed: lower-right wall (teal/navy bedding)
 * - Door: bottom wall center (corridor peek ONLY — does NOT trigger Rahul!)
 */
export const ROOM_OBJECTS = [
  {
    id: 'bed',
    type: 'bed',
    label: 'Your Bed',
    prompt: 'Press E to sleep',
    hint: 'Restore Energy & Mood (-22s)',
    interactive: true,
    bounds: { x: 42, y: 76, width: 98, height: 132 },
    collider: { x: 42, y: 82, width: 98, height: 126 },
    interactZone: { x: 42, y: 82, width: 106, height: 130 },
    sortY: 208,
  },
  {
    id: 'phone',
    type: 'phone',
    label: 'Phone',
    prompt: 'Press E to check phone',
    hint: 'Reels, girlfriend, or ignore',
    interactive: true,
    bounds: { x: 44, y: 216, width: 52, height: 48 },
    collider: { x: 44, y: 222, width: 52, height: 42 },
    interactZone: { x: 44, y: 218, width: 64, height: 52 },
    sortY: 264,
  },
  {
    id: 'food_table',
    type: 'food_table',
    label: 'Food & Cooking Table',
    prompt: 'Press E to cook / eat',
    hint: 'Cook Maggi or Chai, then eat',
    interactive: true,
    bounds: { x: 46, y: 318, width: 138, height: 70 },
    collider: { x: 46, y: 326, width: 138, height: 62 },
    interactZone: { x: 46, y: 320, width: 146, height: 72 },
    sortY: 388,
  },
  {
    id: 'window',
    type: 'window',
    label: 'Window',
    prompt: null,
    hint: null,
    interactive: false,
    bounds: { x: 186, y: 10, width: 146, height: 50 },
    collider: null,
    interactZone: null,
    sortY: 58,
  },
  {
    id: 'cupboard',
    type: 'cupboard',
    label: 'Cupboard',
    prompt: null,
    hint: null,
    interactive: false,
    bounds: { x: 342, y: 66, width: 54, height: 76 },
    collider: { x: 342, y: 74, width: 54, height: 68 },
    interactZone: null,
    sortY: 142,
  },
  {
    id: 'study_table',
    type: 'study_table',
    label: 'Study Table',
    prompt: 'Press E to study',
    hint: 'Work on assignment (condition affects speed)',
    interactive: true,
    bounds: { x: 404, y: 74, width: 164, height: 68 },
    collider: { x: 404, y: 80, width: 164, height: 62 },
    interactZone: { x: 404, y: 82, width: 164, height: 74 },
    sortY: 142,
  },
  {
    id: 'chair',
    type: 'chair',
    label: 'Chair',
    prompt: null,
    hint: null,
    interactive: false,
    // Properly centred directly under Study Table (center x = 486)
    bounds: { x: 467, y: 146, width: 38, height: 38 },
    collider: { x: 469, y: 156, width: 34, height: 26 },
    interactZone: null,
    sortY: 184,
  },
  {
    id: 'dustbin',
    type: 'dustbin',
    label: 'Dustbin',
    prompt: null,
    hint: null,
    interactive: false,
    bounds: { x: 574, y: 102, width: 26, height: 32 },
    collider: { x: 576, y: 112, width: 24, height: 22 },
    interactZone: null,
    sortY: 134,
  },
  {
    id: 'backpack',
    type: 'backpack',
    label: 'Backpack',
    prompt: null,
    hint: null,
    interactive: false,
    bounds: { x: 558, y: 158, width: 42, height: 46 },
    collider: { x: 560, y: 174, width: 36, height: 28 },
    interactZone: null,
    sortY: 204,
  },
  {
    id: 'rahul_bed',
    type: 'rahul_bed',
    label: "Rahul's Bed",
    prompt: null,
    hint: null,
    interactive: false,
    bounds: { x: 506, y: 262, width: 96, height: 132 },
    collider: { x: 506, y: 268, width: 96, height: 126 },
    interactZone: null,
    sortY: 394,
  },
  {
    id: 'door',
    type: 'door',
    label: 'Room Door',
    prompt: 'Press E to check hallway',
    hint: 'Step into the breeze (+Focus, -6s)',
    interactive: true,
    bounds: { x: 274, y: 414, width: 92, height: 34 },
    collider: null,
    interactZone: { x: 276, y: 386, width: 88, height: 34 },
    sortY: 448,
  },
];

export const INTERACTABLE_OBJECTS = ROOM_OBJECTS.filter((obj) => obj.interactive);

export const ALL_COLLIDERS = [
  ...WALL_COLLIDERS,
  ...ROOM_OBJECTS.filter((obj) => obj.collider !== null).map((obj) => ({
    id: obj.id,
    ...obj.collider,
  })),
];
