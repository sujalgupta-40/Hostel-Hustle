/**
 * Pure Axis-Aligned Bounding Box (AABB) collision helpers.
 * Zero DOM/Canvas dependencies.
 */

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function expandRect(rect, padding) {
  return {
    x: rect.x - padding,
    y: rect.y - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

export function rectCenter(rect) {
  return {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
  };
}

export function pointToRectDistance(px, py, rect) {
  const nearestX = clamp(px, rect.x, rect.x + rect.width);
  const nearestY = clamp(py, rect.y, rect.y + rect.height);
  return Math.hypot(px - nearestX, py - nearestY);
}

/**
 * Axis-separated movement sweep (X then Y) so the player smoothly slides
 * along walls and furniture edges instead of getting stuck on corners.
 */
export function moveWithCollisions(entity, dx, dy, colliders) {
  let nextX = entity.x;
  let nextY = entity.y;

  if (dx !== 0) {
    nextX += dx;
    const boxX = { x: nextX, y: nextY, width: entity.width, height: entity.height };
    for (let i = 0; i < colliders.length; i += 1) {
      const solid = colliders[i];
      if (rectsOverlap(boxX, solid)) {
        if (dx > 0) {
          nextX = solid.x - entity.width;
        } else {
          nextX = solid.x + solid.width;
        }
        boxX.x = nextX;
      }
    }
  }

  if (dy !== 0) {
    nextY += dy;
    const boxY = { x: nextX, y: nextY, width: entity.width, height: entity.height };
    for (let i = 0; i < colliders.length; i += 1) {
      const solid = colliders[i];
      if (rectsOverlap(boxY, solid)) {
        if (dy > 0) {
          nextY = solid.y - entity.height;
        } else {
          nextY = solid.y + solid.height;
        }
        boxY.y = nextY;
      }
    }
  }

  return {
    x: nextX,
    y: nextY,
    moved: nextX !== entity.x || nextY !== entity.y,
  };
}
