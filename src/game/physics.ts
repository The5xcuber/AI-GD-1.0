import {
  CUBE_GRAVITY,
  CUBE_JUMP_VEL,
  CUBE_MAX_FALL,
  FIXED_DT,
  HALF_SPIKE_HITBOX,
  PIT_SPIKE_HITBOX,
  PLAYER_INNER_INSET,
  PLAYER_SIZE,
  PLAYER_SPEED,
  SHIP_DECEL_GRAVITY,
  SHIP_DEFAULT_CEILING,
  SHIP_GRAVITY,
  SHIP_MAX_DOWN_VEL,
  SHIP_MAX_VEL,
  SHIP_THRUST_RECOVER,
  SHIP_THRUST_UP,
  SPIKE_HITBOX,
  YELLOW_ORB_VEL,
  YELLOW_PAD_VEL,
} from './constants';
import type {
  Checkpoint,
  InputState,
  LevelData,
  LevelObject,
  PlayerState,
  SimEvent,
} from './types';

/** 90 degrees clockwise per standard cube jump (~0.432s airtime -> ~94 deg, snaps cleanly to 90°) */
export const CUBE_ROTATION_DEG_PER_SEC = 216;

export function createInitialPlayer(): PlayerState {
  return {
    x: 0,
    y: 0,
    vx: PLAYER_SPEED,
    vy: 0,
    rotation: 0,
    mode: 'cube',
    gravity: 1,
    onGround: true,
    dead: false,
    completed: false,
    shipFloorY: 0,
    shipCeilingY: SHIP_DEFAULT_CEILING,
    triggeredIds: new Set<string>(),
    trailTimer: 0,
  };
}

export function createCheckpoint(
  player: PlayerState,
  bgColor: string,
  groundColor: string,
  musicTime: number
): Checkpoint {
  return {
    x: player.x,
    y: player.y,
    vy: player.vy,
    rotation: player.rotation,
    mode: player.mode,
    gravity: player.gravity,
    shipFloorY: player.shipFloorY,
    shipCeilingY: player.shipCeilingY,
    bgColor,
    groundColor,
    musicTime,
  };
}

export function restoreFromCheckpoint(cp: Checkpoint): PlayerState {
  return {
    x: cp.x,
    y: cp.y,
    vx: PLAYER_SPEED,
    vy: cp.vy,
    rotation: cp.rotation,
    mode: cp.mode,
    gravity: cp.gravity,
    onGround: cp.y <= 0.001 && cp.gravity === 1,
    dead: false,
    completed: false,
    shipFloorY: cp.shipFloorY ?? 0,
    shipCeilingY: cp.shipCeilingY,
    triggeredIds: new Set<string>(),
    trailTimer: 0,
  };
}

export interface AABB {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function overlaps(a: AABB, b: AABB): boolean {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
}

/** Transforms a local [0..1]x[0..1] hitbox around (0.5, 0.5) by flipX/flipY then clockwise rotation */
export function rotateLocalBox(
  box: AABB,
  rotationDeg = 0,
  flipX = false,
  flipY = false
): AABB {
  const rot = ((Math.round(rotationDeg / 90) * 90) % 360 + 360) % 360;
  const corners: Array<[number, number]> = [
    [box.x1, box.y1],
    [box.x2, box.y1],
    [box.x2, box.y2],
    [box.x1, box.y2],
  ];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const [cx, cy] of corners) {
    let dx = cx - 0.5;
    let dy = cy - 0.5;
    if (flipX) dx = -dx;
    if (flipY) dy = -dy;
    let rx = dx;
    let ry = dy;
    if (rot === 90) {
      // 90° clockwise in Y-up coordinate space: (dx, dy) -> (dy, -dx)
      rx = dy;
      ry = -dx;
    } else if (rot === 180) {
      rx = -dx;
      ry = -dy;
    } else if (rot === 270) {
      rx = -dy;
      ry = dx;
    }
    const nx = rx + 0.5;
    const ny = ry + 0.5;
    if (nx < minX) minX = nx;
    if (ny < minY) minY = ny;
    if (nx > maxX) maxX = nx;
    if (ny > maxY) maxY = ny;
  }
  return { x1: minX, y1: minY, x2: maxX, y2: maxY };
}

export function isSolidBlockType(type: LevelObject['type']): boolean {
  return (
    type === 'block' ||
    type === 'gridBlock' ||
    type === 'gridCorner' ||
    type === 'gridPillarCap' ||
    type === 'gridSideWall' ||
    type === 'gridFill' ||
    type === 'halfBlock'
  );
}

export function getSolidBlockBox(obj: LevelObject): AABB {
  if (obj.type === 'halfBlock') {
    const local = rotateLocalBox(
      { x1: 0, y1: 0.5, x2: 1, y2: 1 },
      obj.rotation ?? 0,
      Boolean(obj.flipX),
      Boolean(obj.flipY)
    );
    return {
      x1: obj.x + local.x1,
      y1: obj.y + local.y1,
      x2: obj.x + local.x2,
      y2: obj.y + local.y2,
    };
  }
  return {
    x1: obj.x,
    y1: obj.y,
    x2: obj.x + 1,
    y2: obj.y + 1,
  };
}

export function getSpikeBox(obj: LevelObject): AABB {
  const spec =
    obj.type === 'halfSpike'
      ? HALF_SPIKE_HITBOX
      : obj.type === 'pitSpike'
        ? PIT_SPIKE_HITBOX
        : SPIKE_HITBOX;
  const local = rotateLocalBox(
    {
      x1: spec.xInset,
      y1: spec.yBottom,
      x2: 1 - spec.xInset,
      y2: spec.yTop,
    },
    obj.rotation ?? 0,
    Boolean(obj.flipX),
    Boolean(obj.flipY)
  );
  return {
    x1: obj.x + local.x1,
    y1: obj.y + local.y1,
    x2: obj.x + local.x2,
    y2: obj.y + local.y2,
  };
}

export function getPadBox(obj: LevelObject): AABB {
  const local = rotateLocalBox(
    { x1: 0.08, y1: 0, x2: 0.92, y2: 0.28 },
    obj.rotation ?? 0,
    Boolean(obj.flipX),
    Boolean(obj.flipY)
  );
  return {
    x1: obj.x + local.x1,
    y1: obj.y + local.y1,
    x2: obj.x + local.x2,
    y2: obj.y + local.y2,
  };
}

export function getOrbBox(obj: LevelObject): AABB {
  // Exact GD 1.5x1.5 block trigger region around yellow ring center
  return {
    x1: obj.x - 0.25,
    y1: obj.y - 0.25,
    x2: obj.x + 1.25,
    y2: obj.y + 1.25,
  };
}

export function getPortalBox(obj: LevelObject): AABB {
  // GD 1.0 portals are 3 blocks tall and ~1 block wide (anchored at bottom y)
  return {
    x1: obj.x + 0.05,
    y1: obj.y - 0.15,
    x2: obj.x + 0.95,
    y2: obj.y + 3.15,
  };
}

export function computeShipBounds(portalBottomY: number): {
  shipFloorY: number;
  shipCeilingY: number;
} {
  // Official RobTop formula: center = portalBottomY + 1.5; floor = max(0, floor(center - 5)); ceiling = floor + 10
  const portalCenterY = portalBottomY + 1.5;
  const floorY = Math.max(0, Math.floor(portalCenterY - 5));
  return {
    shipFloorY: floorY,
    shipCeilingY: floorY + SHIP_DEFAULT_CEILING,
  };
}

export function snapCubeRotation(rot: number): number {
  return Math.round(rot / 90) * 90;
}

export function calculateProgressPercent(playerX: number, endX: number): number {
  if (endX <= 0) return 0;
  return Math.max(0, Math.min(100, Math.floor((playerX / endX) * 100)));
}

/** Binary search lower bound for X-sorted official levels */
function findStartIndex(objects: LevelObject[], targetX: number): number {
  let lo = 0;
  let hi = objects.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (objects[mid].x < targetX) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/**
 * Pure deterministic 60Hz fixed-step physics update for Geometry Dash 1.0.
 * Mutates `player` and consumes edge flags on `input` (`justPressed`, `orbBuffered`),
 * returning all discrete gameplay events emitted on this tick.
 */
export function stepPhysics(
  player: PlayerState,
  input: InputState,
  level: LevelData,
  dt: number = FIXED_DT
): SimEvent[] {
  const events: SimEvent[] = [];
  if (player.dead || player.completed) {
    input.justPressed = false;
    return events;
  }

  // Register a fresh press for mid-air orb buffering
  if (input.justPressed) {
    input.orbBuffered = true;
  }
  if (!input.held) {
    input.orbBuffered = false;
  }

  const prevX = player.x;
  const prevY = player.y;
  const wasOnGround = player.onGround;

  // 1. Check for cube jump on ground BEFORE horizontal move (chaining while held)
  if (player.mode === 'cube' && player.onGround && input.held) {
    player.vy = CUBE_JUMP_VEL * player.gravity;
    player.onGround = false;
    // CRITICAL 1.0 RULE: Jumping from the ground consumes any buffered orb press
    // so holding from the ground NEVER auto-triggers a mid-air yellow orb!
    input.orbBuffered = false;
    events.push({ type: 'jump', x: player.x, y: player.y });
  }

  // 2. Apply vertical acceleration & velocity integration
  if (player.mode === 'cube') {
    player.vy -= CUBE_GRAVITY * player.gravity * dt;
    if (player.gravity === 1 && player.vy < -CUBE_MAX_FALL) {
      player.vy = -CUBE_MAX_FALL;
    } else if (player.gravity === -1 && player.vy > CUBE_MAX_FALL) {
      player.vy = CUBE_MAX_FALL;
    }
  } else {
    // Official RobTop 1.0 Ship mode differential thrust/gravity
    const falling = player.gravity === 1 ? player.vy < 0 : player.vy > 0;
    let ay: number;
    if (input.held) {
      ay = (falling ? SHIP_THRUST_RECOVER : SHIP_THRUST_UP) * player.gravity;
    } else {
      ay = -(falling ? SHIP_GRAVITY : SHIP_DECEL_GRAVITY) * player.gravity;
    }
    player.vy += ay * dt;
    if (player.gravity === 1) {
      if (player.vy > SHIP_MAX_VEL) player.vy = SHIP_MAX_VEL;
      if (player.vy < -SHIP_MAX_DOWN_VEL) player.vy = -SHIP_MAX_DOWN_VEL;
    } else {
      if (player.vy < -SHIP_MAX_VEL) player.vy = -SHIP_MAX_VEL;
      if (player.vy > SHIP_MAX_DOWN_VEL) player.vy = SHIP_MAX_DOWN_VEL;
    }
  }

  // 3. Advance position
  player.vx = PLAYER_SPEED;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.onGround = false;

  // 4. Floor & ceiling boundaries
  const minFloorY = player.mode === 'ship' ? player.shipFloorY : 0;
  if (player.y <= minFloorY) {
    player.y = minFloorY;
    if (player.gravity === 1) {
      if (player.vy < 0) player.vy = 0;
      player.onGround = true;
      if (!wasOnGround && player.mode === 'cube') {
        events.push({ type: 'land', x: player.x, y: player.y });
      }
    } else {
      if (player.vy < 0) player.vy = 0;
    }
  }

  if (player.mode === 'ship') {
    const maxShipY = player.shipCeilingY - PLAYER_SIZE;
    if (player.y >= maxShipY) {
      player.y = maxShipY;
      if (player.vy > 0) player.vy = 0;
      if (player.gravity === -1) {
        player.onGround = true;
      }
    }
  } else {
    // Cube out-of-bounds ceiling check (Can't Let Go reaches y = 22.5!)
    if (player.y > 28) {
      player.dead = true;
      events.push({ type: 'death', x: player.x, y: player.y });
      input.justPressed = false;
      return events;
    }
  }

  // 5. Gather nearby level objects (fast binary search on sorted official levels)
  const minCheckX = player.x - 2.0;
  const maxCheckX = player.x + 2.5;

  const solidBlocks: LevelObject[] = [];
  const hazards: LevelObject[] = [];
  const pads: LevelObject[] = [];
  const orbs: LevelObject[] = [];
  const portals: LevelObject[] = [];

  const isSorted = !level.isCustom;
  const startIdx = isSorted ? findStartIndex(level.objects, Math.min(prevX, minCheckX)) : 0;

  for (let i = startIdx; i < level.objects.length; i++) {
    const obj = level.objects[i];
    if (isSorted && obj.x > maxCheckX) break;

    // Triggers fire strictly on X crossing regardless of Y
    if (obj.type === 'bgColorTrigger' || obj.type === 'groundColorTrigger') {
      if (
        prevX <= obj.x &&
        player.x >= obj.x &&
        !player.triggeredIds.has(obj.id)
      ) {
        player.triggeredIds.add(obj.id);
        events.push({
          type: obj.type === 'bgColorTrigger' ? 'bgColor' : 'groundColor',
          x: obj.x,
          y: obj.y,
          color: obj.targetColor,
          duration: obj.duration ?? 0.5,
        });
      }
      continue;
    }

    if (obj.x < minCheckX || obj.x > maxCheckX) continue;

    switch (obj.type) {
      case 'block':
      case 'gridBlock':
      case 'gridCorner':
      case 'gridPillarCap':
      case 'gridSideWall':
      case 'gridFill':
      case 'halfBlock':
        solidBlocks.push(obj);
        break;
      case 'spike':
      case 'halfSpike':
      case 'pitSpike':
        hazards.push(obj);
        break;
      case 'yellowPad':
        pads.push(obj);
        break;
      case 'yellowOrb':
        orbs.push(obj);
        break;
      case 'cubePortal':
      case 'shipPortal':
      case 'gravityNormal':
      case 'gravityInvert':
        portals.push(obj);
        break;
      // Non-solid 1.0 decorations (fakeBlock, pulseRod*, decoSpike*, chain) have no collision!
    }
  }

  // 6. Portals (Gamemode & Gravity)
  const playerOuterBox: AABB = {
    x1: player.x + 0.08,
    y1: player.y + 0.08,
    x2: player.x + PLAYER_SIZE - 0.08,
    y2: player.y + PLAYER_SIZE - 0.08,
  };

  for (const portal of portals) {
    if (player.triggeredIds.has(portal.id)) continue;
    if (!overlaps(playerOuterBox, getPortalBox(portal))) continue;

    player.triggeredIds.add(portal.id);
    if (portal.type === 'shipPortal' && player.mode !== 'ship') {
      player.mode = 'ship';
      const bounds = computeShipBounds(portal.y);
      player.shipFloorY = bounds.shipFloorY;
      player.shipCeilingY = bounds.shipCeilingY;
      player.vy *= 0.5;
      events.push({ type: 'portal', x: portal.x, y: portal.y });
    } else if (portal.type === 'cubePortal' && player.mode !== 'cube') {
      player.mode = 'cube';
      player.shipFloorY = 0;
      player.shipCeilingY = SHIP_DEFAULT_CEILING;
      player.rotation = snapCubeRotation(player.rotation);
      events.push({ type: 'portal', x: portal.x, y: portal.y });
    } else if (portal.type === 'gravityInvert' && player.gravity !== -1) {
      player.gravity = -1;
      player.onGround = false;
      player.vy = player.vy * 0.5;
      events.push({ type: 'portal', x: portal.x, y: portal.y });
    } else if (portal.type === 'gravityNormal' && player.gravity !== 1) {
      player.gravity = 1;
      player.onGround = false;
      player.vy = player.vy * 0.5;
      events.push({ type: 'portal', x: portal.x, y: portal.y });
    }
  }

  // 7. Solid block collision (resolve safe surface landings first, then lethal inner core)
  const snapMargin = player.mode === 'ship' ? 0.24 : 0.34;
  for (const blk of solidBlocks) {
    const box = getSolidBlockBox(blk);
    const pBox: AABB = {
      x1: player.x + 0.04,
      y1: player.y,
      x2: player.x + PLAYER_SIZE - 0.04,
      y2: player.y + PLAYER_SIZE,
    };
    if (!overlaps(pBox, box)) continue;

    if (player.mode === 'cube') {
      if (player.gravity === 1) {
        // Safe landing on top surface
        if (prevY >= box.y2 - snapMargin && player.vy <= 0.5) {
          player.y = box.y2;
          player.vy = 0;
          player.onGround = true;
          if (!wasOnGround) {
            events.push({ type: 'land', x: player.x, y: player.y });
          }
          continue;
        }
      } else {
        // Inverted gravity cube: safe landing on underside of overhead block
        if (prevY + PLAYER_SIZE <= box.y1 + snapMargin && player.vy >= -0.5) {
          player.y = box.y1 - PLAYER_SIZE;
          player.vy = 0;
          player.onGround = true;
          if (!wasOnGround) {
            events.push({ type: 'land', x: player.x, y: player.y });
          }
          continue;
        }
      }
    } else {
      // Ship mode: safe sliding on BOTH top and bottom faces of blocks!
      if (prevY >= box.y2 - snapMargin && player.vy <= 0.5) {
        player.y = box.y2;
        player.vy = 0;
        if (player.gravity === 1) player.onGround = true;
        continue;
      }
      if (prevY + PLAYER_SIZE <= box.y1 + snapMargin && player.vy >= -0.5) {
        player.y = box.y1 - PLAYER_SIZE;
        player.vy = 0;
        if (player.gravity === -1) player.onGround = true;
        continue;
      }
    }
  }

  // Re-check inner lethal collision against solid blocks after safe surface snaps
  const innerBox: AABB = {
    x1: player.x + PLAYER_INNER_INSET,
    y1: player.y + PLAYER_INNER_INSET,
    x2: player.x + PLAYER_SIZE - PLAYER_INNER_INSET,
    y2: player.y + PLAYER_SIZE - PLAYER_INNER_INSET,
  };

  for (const blk of solidBlocks) {
    const box = getSolidBlockBox(blk);
    if (overlaps(innerBox, box)) {
      player.dead = true;
      events.push({ type: 'death', x: player.x, y: player.y });
      input.justPressed = false;
      return events;
    }
  }

  // 8. Yellow Jump Pads (automatic high bounce on contact)
  const padPlayerBox: AABB = {
    x1: player.x + 0.08,
    y1: player.y,
    x2: player.x + PLAYER_SIZE - 0.08,
    y2: player.y + PLAYER_SIZE,
  };
  for (const pad of pads) {
    if (player.triggeredIds.has(pad.id)) continue;
    if (overlaps(padPlayerBox, getPadBox(pad))) {
      player.triggeredIds.add(pad.id);
      const normRot = (((pad.rotation ?? 0) % 360) + 360) % 360;
      const isInvertedPad = Boolean(pad.flipY) || normRot === 180;
      const padDir = isInvertedPad ? -1 : 1;
      player.vy = YELLOW_PAD_VEL * padDir;
      player.onGround = false;
      input.orbBuffered = false;
      events.push({ type: 'pad', x: pad.x, y: pad.y });
    }
  }

  // 9. Yellow Jump Orbs (ONLY triggers on fresh press/buffer while overlapping — NEVER held from ground!)
  if (input.orbBuffered) {
    const orbPlayerBox: AABB = {
      x1: player.x,
      y1: player.y,
      x2: player.x + PLAYER_SIZE,
      y2: player.y + PLAYER_SIZE,
    };
    for (const orb of orbs) {
      if (player.triggeredIds.has(orb.id)) continue;
      if (overlaps(orbPlayerBox, getOrbBox(orb))) {
        player.triggeredIds.add(orb.id);
        player.vy = YELLOW_ORB_VEL * player.gravity;
        player.onGround = false;
        input.orbBuffered = false; // Consume! Must tap again for next orb
        events.push({ type: 'orb', x: orb.x, y: orb.y });
        break;
      }
    }
  }

  // 10. Spike Hazards (exact GD forgiving inner hitbox)
  const hazardPlayerBox: AABB = {
    x1: player.x + 0.14,
    y1: player.y + 0.10,
    x2: player.x + PLAYER_SIZE - 0.14,
    y2: player.y + PLAYER_SIZE - 0.10,
  };
  for (const spike of hazards) {
    if (overlaps(hazardPlayerBox, getSpikeBox(spike))) {
      player.dead = true;
      events.push({ type: 'death', x: player.x, y: player.y });
      input.justPressed = false;
      return events;
    }
  }

  // 11. Rotation & Visual Orientation
  if (player.mode === 'cube') {
    if (player.onGround) {
      player.rotation = snapCubeRotation(player.rotation);
    } else {
      player.rotation += CUBE_ROTATION_DEG_PER_SEC * player.gravity * dt;
    }
  } else {
    // Ship pitch smoothly tracks vertical velocity (exact atan2 angle)
    const targetRad = Math.atan2(-player.vy, PLAYER_SPEED);
    const targetPitch = Math.max(-42, Math.min(42, (targetRad * 180) / Math.PI));
    const lerp = Math.min(1, dt * 12);
    player.rotation += (targetPitch - player.rotation) * lerp;
  }

  // 12. Level Complete check
  if (player.x >= level.endX) {
    player.completed = true;
    events.push({ type: 'complete', x: player.x, y: player.y });
  }

  // Clear one-shot edge trigger after processing tick
  input.justPressed = false;
  return events;
}
