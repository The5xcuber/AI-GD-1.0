import test from 'node:test';
import assert from 'node:assert/strict';
import { FIXED_DT, PLAYER_SPEED, SHIP_DEFAULT_CEILING } from './constants';
import { OFFICIAL_1_0_LEVELS } from './levels';
import {
  calculateProgressPercent,
  createInitialPlayer,
  snapCubeRotation,
  stepPhysics,
} from './physics';
import type { InputState, LevelData } from './types';

function makeFlatLevel(objects: LevelData['objects'] = [], endX = 200): LevelData {
  return {
    id: 'test-level',
    name: 'Test Level',
    difficulty: 'easy',
    stars: 1,
    trackKey: 'StereoMadness',
    artist: 'ForeverBound',
    initialBgColor: '#0047e0',
    initialGroundColor: '#002580',
    endX,
    objects,
  };
}

test('constant horizontal speed matches Update 1.0 (~10.386 blocks/sec)', () => {
  const player = createInitialPlayer();
  const input: InputState = { held: false, justPressed: false, orbBuffered: false };
  const level = makeFlatLevel();

  for (let i = 0; i < 60; i++) {
    stepPhysics(player, input, level, FIXED_DT);
  }
  assert.ok(
    Math.abs(player.x - PLAYER_SPEED) < 0.02,
    `Expected ~${PLAYER_SPEED} blocks after 1s, got ${player.x}`
  );
  assert.equal(player.dead, false);
});

test('cube jump arc clears 2 blocks vertically, rotates ~90 deg clockwise, and snaps flat on landing', () => {
  const player = createInitialPlayer();
  const input: InputState = { held: true, justPressed: true, orbBuffered: false };
  const level = makeFlatLevel();

  let maxY = 0;
  let maxRotInAir = 0;
  let landed = false;

  for (let i = 0; i < 60; i++) {
    if (i === 2) input.held = false; // single tap
    const events = stepPhysics(player, input, level, FIXED_DT);
    if (player.y > maxY) maxY = player.y;
    if (!player.onGround && player.rotation > maxRotInAir) maxRotInAir = player.rotation;
    if (events.some((e) => e.type === 'land')) {
      landed = true;
      break;
    }
  }

  assert.equal(landed, true, 'Cube must land back on floor');
  assert.ok(maxY >= 1.95 && maxY <= 2.45, `Jump height ${maxY} should be ~2.15 blocks`);
  assert.ok(maxRotInAir >= 75 && maxRotInAir <= 115, `Air rotation ${maxRotInAir} should be ~90 deg`);
  assert.equal(player.rotation % 90, 0, 'Cube rotation must snap flat to multiple of 90° on landing');
  assert.equal(snapCubeRotation(94), 90);
});

test('holding jump continuously chains jumps on ground contact', () => {
  const player = createInitialPlayer();
  const input: InputState = { held: true, justPressed: true, orbBuffered: false };
  const level = makeFlatLevel();

  let jumpCount = 0;
  for (let i = 0; i < 90; i++) {
    const events = stepPhysics(player, input, level, FIXED_DT);
    jumpCount += events.filter((e) => e.type === 'jump').length;
  }
  assert.ok(jumpCount >= 3, `Expected >= 3 chained jumps in 1.5s while holding, got ${jumpCount}`);
});

test('yellow orb does NOT auto-trigger when holding jump from the ground, ONLY on fresh mid-air press', () => {
  // Place an orb along the cube jump trajectory at x = 2.6, y = 1.6
  const level = makeFlatLevel([
    { id: 'orb1', type: 'yellowOrb', x: 2.6, y: 1.6, rotation: 0 },
  ]);

  // Case A: Hold continuously from ground -> MUST NOT trigger orb!
  const playerHold = createInitialPlayer();
  const inputHold: InputState = { held: true, justPressed: true, orbBuffered: false };
  let orbFiredOnHold = false;
  for (let i = 0; i < 40; i++) {
    const events = stepPhysics(playerHold, inputHold, level, FIXED_DT);
    if (events.some((e) => e.type === 'orb')) orbFiredOnHold = true;
  }
  assert.equal(orbFiredOnHold, false, 'Holding jump from ground MUST NOT auto-trigger a Yellow Orb');

  // Case B: Jump, release in air, then tap fresh near orb -> MUST trigger orb!
  const playerTap = createInitialPlayer();
  const inputTap: InputState = { held: true, justPressed: true, orbBuffered: false };
  let orbFiredOnTap = false;
  for (let i = 0; i < 40; i++) {
    if (i === 3) {
      inputTap.held = false;
    }
    if (i === 12) {
      inputTap.held = true;
      inputTap.justPressed = true;
    }
    const events = stepPhysics(playerTap, inputTap, level, FIXED_DT);
    if (events.some((e) => e.type === 'orb')) orbFiredOnTap = true;
  }
  assert.equal(orbFiredOnTap, true, 'Fresh mid-air press overlapping a Yellow Orb MUST trigger it');
});

test('yellow jump pad automatically launches player higher than a normal cube jump', () => {
  const level = makeFlatLevel([
    { id: 'pad1', type: 'yellowPad', x: 2.0, y: 0, rotation: 0 },
  ]);
  const player = createInitialPlayer();
  const input: InputState = { held: false, justPressed: false, orbBuffered: false };

  let padFired = false;
  let maxY = 0;
  for (let i = 0; i < 60; i++) {
    const events = stepPhysics(player, input, level, FIXED_DT);
    if (events.some((e) => e.type === 'pad')) padFired = true;
    if (player.y > maxY) maxY = player.y;
  }
  assert.equal(padFired, true, 'Yellow pad must auto-trigger on contact without input');
  assert.ok(maxY >= 4.0, `Yellow pad height ${maxY} must clear 4+ blocks (exact Back On Track vault)`);
});

test('fakeBlock (ID 5) and 1.0 decorations are non-solid pass-through', () => {
  const level = makeFlatLevel([
    { id: 'f1', type: 'fakeBlock', x: 3, y: 0 },
    { id: 'r1', type: 'pulseRodTall', x: 4, y: 0 },
    { id: 'd1', type: 'decoSpikeLg', x: 5, y: 0 },
    { id: 'c1', type: 'chain', x: 6, y: 0 },
  ]);
  const player = createInitialPlayer();
  const idle: InputState = { held: false, justPressed: false, orbBuffered: false };
  for (let i = 0; i < 60; i++) {
    stepPhysics(player, idle, level, FIXED_DT);
  }
  assert.equal(player.dead, false, 'Player must pass safely through non-solid fake blocks and decorations');
});

test('solid block allows landing on top while killing on head-on front collision', () => {
  // Head-on collision into block at x=3, y=0
  const wallLevel = makeFlatLevel([{ id: 'b1', type: 'block', x: 3, y: 0 }]);
  const pCrash = createInitialPlayer();
  const idle: InputState = { held: false, justPressed: false, orbBuffered: false };
  for (let i = 0; i < 30; i++) {
    stepPhysics(pCrash, idle, wallLevel, FIXED_DT);
  }
  assert.equal(pCrash.dead, true, 'Running head-on into a solid block must kill player');

  // Landing cleanly on top of a row of blocks at y=0 (top surface y=1)
  const platLevel = makeFlatLevel([
    { id: 'p1', type: 'block', x: 3, y: 0 },
    { id: 'p2', type: 'block', x: 4, y: 0 },
    { id: 'p3', type: 'block', x: 5, y: 0 },
  ]);
  const pLand = createInitialPlayer();
  pLand.y = 1.6;
  pLand.x = 2.8;
  pLand.onGround = false;
  for (let i = 0; i < 15; i++) {
    stepPhysics(pLand, idle, platLevel, FIXED_DT);
  }
  assert.equal(pLand.dead, false, 'Landing on top of a block must not kill player');
  assert.equal(pLand.onGround, true);
  assert.ok(Math.abs(pLand.y - 1) < 0.001, `Expected player resting at y=1, got ${pLand.y}`);
});

test('spike kills player with forgiving inner hitbox', () => {
  const spikeLevel = makeFlatLevel([{ id: 's1', type: 'spike', x: 3, y: 0 }]);
  const player = createInitialPlayer();
  const idle: InputState = { held: false, justPressed: false, orbBuffered: false };
  for (let i = 0; i < 30; i++) {
    stepPhysics(player, idle, spikeLevel, FIXED_DT);
  }
  assert.equal(player.dead, true, 'Running straight into a spike must kill player');
});

test('ship portal transitions to ship flight bounded by floor and ceiling, cube portal reverts', () => {
  const level = makeFlatLevel([
    { id: 'sp', type: 'shipPortal', x: 1.5, y: 0 },
    { id: 'cp', type: 'cubePortal', x: 26, y: 0 },
  ]);
  const player = createInitialPlayer();
  const input: InputState = { held: false, justPressed: false, orbBuffered: false };

  // Enter ship portal
  for (let i = 0; i < 15; i++) stepPhysics(player, input, level, FIXED_DT);
  assert.equal(player.mode, 'ship');

  // Hold thrust to climb all the way to ship ceiling
  input.held = true;
  for (let i = 0; i < 80; i++) stepPhysics(player, input, level, FIXED_DT);
  assert.ok(player.y <= SHIP_DEFAULT_CEILING - 1 + 0.001, 'Ship must stay bounded by ceiling');
  assert.ok(player.y >= SHIP_DEFAULT_CEILING - 2, 'Ship must rise smoothly when holding thrust');
  assert.equal(player.dead, false);

  // Release to descend back to floor and pass through cube portal at x=26
  input.held = false;
  for (let i = 0; i < 80; i++) {
    stepPhysics(player, input, level, FIXED_DT);
    if ((player.mode as string) === 'cube') break;
  }
  assert.equal(player.mode, 'cube', 'Cube portal must revert ship back to cube');
});

test('gravity portals invert and restore gravity cleanly', () => {
  const level = makeFlatLevel([
    { id: 'gi', type: 'gravityInvert', x: 1.5, y: 0 },
    { id: 'ceil1', type: 'block', x: 3, y: 6 },
    { id: 'ceil2', type: 'block', x: 4, y: 6 },
    { id: 'ceil3', type: 'block', x: 5, y: 6 },
    { id: 'ceil4', type: 'block', x: 6, y: 6 },
    { id: 'ceil5', type: 'block', x: 7, y: 6 },
    { id: 'ceil6', type: 'block', x: 8, y: 6 },
    { id: 'gn', type: 'gravityNormal', x: 8.5, y: 3 },
  ]);
  const player = createInitialPlayer();
  const idle: InputState = { held: false, justPressed: false, orbBuffered: false };

  for (let i = 0; i < 35; i++) stepPhysics(player, idle, level, FIXED_DT);
  assert.equal(player.gravity, -1, 'Yellow gravity portal must invert gravity');
  assert.ok(player.y >= 4.9, `Inverted cube should rise onto ceiling underside (y=5), got ${player.y}`);

  for (let i = 0; i < 35; i++) stepPhysics(player, idle, level, FIXED_DT);
  assert.equal(player.gravity, 1, 'Blue gravity portal must restore normal gravity');
});

test('all 7 exact official 1.0 levels load with full authentic object data and safe initial runway', () => {
  assert.equal(OFFICIAL_1_0_LEVELS.length, 7);
  const seenIds = new Set<string>();

  for (const level of OFFICIAL_1_0_LEVELS) {
    assert.equal(seenIds.has(level.id), false, `Duplicate level id ${level.id}`);
    seenIds.add(level.id);
    assert.ok(
      level.objects.length >= 1400,
      `Level "${level.name}" should have full official 1.0 object count (>=1400), got ${level.objects.length}`
    );

    const player = createInitialPlayer();
    const idle: InputState = { held: false, justPressed: false, orbBuffered: false };
    // Can't Let Go's authentic first spike is at x=9.47 (~0.91s); all others are >=1.35s
    const safeTicks = level.id === 'cant-let-go' ? 48 : 72;
    for (let tick = 0; tick < safeTicks; tick++) {
      stepPhysics(player, idle, level, FIXED_DT);
    }
    assert.equal(
      player.dead,
      false,
      `Level "${level.name}" killed player unexpectedly during initial runway!`
    );
  }

  // Verify exact Stereo Madness first spike landmark at x = 17, y = 0
  const sm = OFFICIAL_1_0_LEVELS[0];
  assert.ok(
    sm.objects.some((o) => o.type === 'spike' && o.x === 17 && o.y === 0),
    'Stereo Madness must contain exact official first spike at (17, 0)'
  );
  assert.equal(calculateProgressPercent(50, 100), 50);
});
