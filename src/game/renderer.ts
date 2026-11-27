import { drawPlayerSprite, drawWorldObject, isDecorationType } from './assets';
import {
  BLOCK_PX,
  getColorHex,
  GROUND_Y_PX,
  PLAYER_SCREEN_X,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './constants';
import type {
  Checkpoint,
  LevelData,
  PlayerCustomization,
  PlayerState,
} from './types';

export interface ColorTransition {
  from: [number, number, number];
  to: [number, number, number];
  elapsed: number;
  duration: number;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToCss(rgb: [number, number, number], factor = 1): string {
  const r = Math.max(0, Math.min(255, Math.round(rgb[0] * factor)));
  const g = Math.max(0, Math.min(255, Math.round(rgb[1] * factor)));
  const b = Math.max(0, Math.min(255, Math.round(rgb[2] * factor)));
  return `rgb(${r},${g},${b})`;
}

export function rgbToHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function sampleTransition(tr: ColorTransition): [number, number, number] {
  const t = tr.duration <= 0 ? 1 : Math.max(0, Math.min(1, tr.elapsed / tr.duration));
  return [
    tr.from[0] + (tr.to[0] - tr.from[0]) * t,
    tr.from[1] + (tr.to[1] - tr.from[1]) * t,
    tr.from[2] + (tr.to[2] - tr.from[2]) * t,
  ];
}

/** Zero-GC fixed-capacity square particle pool (GD 1.0 shatter + trails) */
interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rot: number;
  vrot: number;
}

export class ParticlePool {
  private pool: Particle[];
  private cursor = 0;

  constructor(capacity = 180) {
    this.pool = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 8,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      rot: 0,
      vrot: 0,
    }));
  }

  clear(): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
  }

  private spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string,
    vrot = 0
  ): void {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % this.pool.length;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color = color;
    p.rot = Math.random() * Math.PI * 2;
    p.vrot = vrot;
  }

  /** Instant GD 1.0 square-particle shatter burst on death */
  spawnDeathBurst(worldX: number, worldY: number, primaryHex: string, secondaryHex: string): void {
    for (let i = 0; i < 34; i++) {
      const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.35;
      const speed = 3.5 + Math.random() * 14.5;
      const color = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? primaryHex : secondaryHex;
      this.spawn(
        worldX + 0.5 + (Math.random() - 0.5) * 0.4,
        worldY + 0.5 + (Math.random() - 0.5) * 0.4,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        7 + Math.random() * 14,
        0.38 + Math.random() * 0.25,
        color,
        (Math.random() - 0.5) * 14
      );
    }
  }

  spawnActionBurst(worldX: number, worldY: number, color: string, count = 10): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 6.5;
      this.spawn(
        worldX + 0.5,
        worldY + 0.5,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        6 + Math.random() * 8,
        0.24 + Math.random() * 0.16,
        color,
        (Math.random() - 0.5) * 10
      );
    }
  }

  spawnTrail(worldX: number, worldY: number, color: string): void {
    this.spawn(
      worldX + 0.05,
      worldY + 0.08 + Math.random() * 0.18,
      -2.2 - Math.random() * 2.5,
      0.6 + Math.random() * 2.0,
      6 + Math.random() * 6,
      0.18 + Math.random() * 0.1,
      color,
      (Math.random() - 0.5) * 6
    );
  }

  update(dt: number): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rot += p.vrot * dt;
    }
  }

  render(ctx: CanvasRenderingContext2D, cameraX: number, cameraY: number): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const sx = PLAYER_SCREEN_X + (p.x - cameraX) * BLOCK_PX;
      const sy = GROUND_Y_PX - (p.y - cameraY) * BLOCK_PX;
      const alpha = Math.max(0, p.life / p.maxLife);
      const sz = p.size * (0.4 + 0.6 * alpha);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sx, sy);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
  }
}

let cachedBgTile: HTMLCanvasElement | null = null;
let cachedGroundTile: HTMLCanvasElement | null = null;

function getBgTileCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedBgTile) {
    const tile = 256;
    const c = document.createElement('canvas');
    c.width = tile;
    c.height = tile;
    const g = c.getContext('2d');
    if (g) {
      g.fillStyle = 'rgba(0, 0, 0, 0.14)';
      g.fillRect(8, 8, tile - 16, tile - 16);
      g.fillStyle = 'rgba(0, 0, 0, 0.10)';
      g.fillRect(36, 36, tile - 72, tile - 72);
      g.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      g.lineWidth = 3;
      g.strokeRect(8, 8, tile - 16, tile - 16);
    }
    cachedBgTile = c;
  }
  return cachedBgTile;
}

function getGroundTileCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedGroundTile) {
    const tile = BLOCK_PX * 2;
    const c = document.createElement('canvas');
    c.width = tile;
    c.height = tile;
    const g = c.getContext('2d');
    if (g) {
      g.fillStyle = 'rgba(0, 0, 0, 0.24)';
      g.fillRect(6, 6, tile - 12, tile - 12);
      const sub = (tile - 28) / 2;
      g.fillStyle = 'rgba(255, 255, 255, 0.09)';
      g.fillRect(11, 11, sub, sub);
      g.fillRect(17 + sub, 11, sub, sub);
      g.fillRect(11, 17 + sub, sub, sub);
      g.fillRect(17 + sub, 17 + sub, sub, sub);
      g.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      g.lineWidth = 2;
      g.strokeRect(6, 6, tile - 12, tile - 12);
    }
    cachedGroundTile = c;
  }
  return cachedGroundTile;
}

/** Renders the signature GD 1.0 saturated gradient + giant square-tile parallax background */
export function drawGD10Background(
  ctx: CanvasRenderingContext2D,
  scrollWorldX: number,
  bgRgb: [number, number, number]
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y_PX);
  grad.addColorStop(0, rgbToCss(bgRgb, 0.52));
  grad.addColorStop(0.55, rgbToCss(bgRgb, 0.95));
  grad.addColorStop(1, rgbToCss(bgRgb, 1.15));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Authentic GD 1.0 BG-01 large beveled square grid moving at 18% parallax speed
  const tile = 256;
  const offsetX = -((scrollWorldX * BLOCK_PX * 0.18) % tile + tile) % tile;
  const tileImg = getBgTileCanvas();

  if (tileImg) {
    for (let x = offsetX - tile; x < VIEW_WIDTH + tile; x += tile) {
      for (let y = -40; y < GROUND_Y_PX + tile; y += tile) {
        ctx.drawImage(tileImg, x, y);
      }
    }
  }
}

/** Renders the iconic GD 1.0 tiled square-grid ground with bright white top divider line */
export function drawGD10Ground(
  ctx: CanvasRenderingContext2D,
  scrollWorldX: number,
  groundRgb: [number, number, number],
  groundTopPx: number = GROUND_Y_PX
): void {
  if (groundTopPx >= VIEW_HEIGHT) return;
  const groundH = VIEW_HEIGHT - groundTopPx;

  // Deep saturated vertical gradient for ground plane
  const grad = ctx.createLinearGradient(0, groundTopPx, 0, VIEW_HEIGHT);
  grad.addColorStop(0, rgbToCss(groundRgb, 1.05));
  grad.addColorStop(1, rgbToCss(groundRgb, 0.42));
  ctx.fillStyle = grad;
  ctx.fillRect(0, groundTopPx, VIEW_WIDTH, groundH);

  // Tiled GD 1.0 square-grid ground pattern (1:1 world scroll speed)
  const tile = BLOCK_PX * 2;
  const offsetX = -((scrollWorldX * BLOCK_PX) % tile + tile) % tile;
  const tileImg = getGroundTileCanvas();

  if (tileImg) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, groundTopPx, VIEW_WIDTH, groundH);
    ctx.clip();
    for (let x = offsetX - tile; x < VIEW_WIDTH + tile; x += tile) {
      for (let y = groundTopPx; y < VIEW_HEIGHT + tile; y += tile) {
        ctx.drawImage(tileImg, x, y);
      }
    }
    ctx.restore();
  }

  // Signature bright white horizontal divider line with soft glow
  const lineGrad = ctx.createLinearGradient(0, 0, VIEW_WIDTH, 0);
  lineGrad.addColorStop(0, 'rgba(255,255,255,0.18)');
  lineGrad.addColorStop(0.15, '#ffffff');
  lineGrad.addColorStop(0.85, '#ffffff');
  lineGrad.addColorStop(1, 'rgba(255,255,255,0.18)');

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, groundTopPx - 2, VIEW_WIDTH, 7);
  ctx.fillStyle = lineGrad;
  ctx.fillRect(0, groundTopPx, VIEW_WIDTH, 3);
}

/** Draws the ship ceiling plane when in Ship Mode */
export function drawShipCeiling(
  ctx: CanvasRenderingContext2D,
  scrollWorldX: number,
  groundRgb: [number, number, number],
  ceilingWorldY: number,
  cameraY: number
): void {
  const ceilBottomPx = GROUND_Y_PX - (ceilingWorldY - cameraY) * BLOCK_PX;
  if (ceilBottomPx <= 0) return;

  const grad = ctx.createLinearGradient(0, 0, 0, ceilBottomPx);
  grad.addColorStop(0, rgbToCss(groundRgb, 0.42));
  grad.addColorStop(1, rgbToCss(groundRgb, 1.0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, ceilBottomPx);

  // Subtle tile line
  const tile = BLOCK_PX * 2;
  const offsetX = -((scrollWorldX * BLOCK_PX) % tile + tile) % tile;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_WIDTH, ceilBottomPx);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let x = offsetX - tile; x < VIEW_WIDTH + tile; x += tile) {
    ctx.strokeRect(x + 6, ceilBottomPx - tile + 6, tile - 12, tile - 12);
  }
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, ceilBottomPx - 3, VIEW_WIDTH, 3);
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  level: LevelData;
  player: PlayerState;
  custom: PlayerCustomization;
  cameraX: number;
  cameraY: number;
  bgRgb: [number, number, number];
  groundRgb: [number, number, number];
  particles: ParticlePool;
  checkpoints: Checkpoint[];
  attemptNumber: number;
  timeSec: number;
  deathFlash: number;
}

export function renderGameplayFrame(params: RenderFrameParams): void {
  const {
    ctx,
    level,
    player,
    custom,
    cameraX,
    cameraY,
    bgRgb,
    groundRgb,
    particles,
    checkpoints,
    attemptNumber,
    timeSec,
    deathFlash,
  } = params;

  ctx.save();

  // 1. Saturated 1.0 Background
  drawGD10Background(ctx, cameraX, bgRgb);

  // 2. World-space "Attempt X" floating text near start (authentic GD 1.0!)
  const attemptScreenX = PLAYER_SCREEN_X + (8.5 - cameraX) * BLOCK_PX;
  if (attemptScreenX > -350 && attemptScreenX < VIEW_WIDTH + 350) {
    const attemptScreenY = GROUND_Y_PX - (4.2 - cameraY) * BLOCK_PX;
    ctx.save();
    ctx.font = 'bold 58px Pusab, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#ffffff';
    const label = `Attempt ${attemptNumber}`;
    ctx.strokeText(label, attemptScreenX, attemptScreenY);
    ctx.fillText(label, attemptScreenX, attemptScreenY);
    ctx.restore();
  }

  // 3. Level End Wall (vertical radiant finish gate at level.endX)
  const endWallX = PLAYER_SCREEN_X + (level.endX - cameraX) * BLOCK_PX;
  if (endWallX > -120 && endWallX < VIEW_WIDTH + 200) {
    const wallGrad = ctx.createLinearGradient(endWallX - 60, 0, endWallX + 40, 0);
    wallGrad.addColorStop(0, 'rgba(255,255,255,0)');
    wallGrad.addColorStop(0.65, 'rgba(130, 255, 255, 0.55)');
    wallGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(endWallX - 60, 0, 100, VIEW_HEIGHT);
  }

  // 4. Visible Level Objects (fast binary-search frustum cull + authentic GD 1.0 Z-layering)
  const leftWorldX = cameraX - PLAYER_SCREEN_X / BLOCK_PX - 2.5;
  const rightWorldX = cameraX + (VIEW_WIDTH - PLAYER_SCREEN_X) / BLOCK_PX + 2.5;
  const objects = level.objects;
  let startIdx = 0;
  if (!level.isCustom && objects.length > 64) {
    let lo = 0;
    let hi = objects.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (objects[mid].x < leftWorldX) lo = mid + 1;
      else hi = mid;
    }
    startIdx = lo;
  }

  // Pass 4A: Non-solid 1.0 decorations (pulse rods, background spikes, chains, interior fake blocks)
  for (let i = startIdx; i < objects.length; i++) {
    const obj = objects[i];
    if (!level.isCustom && obj.x > rightWorldX) break;
    if (obj.x < leftWorldX || obj.x > rightWorldX) continue;
    if (!isDecorationType(obj.type)) continue;
    const oxPx = PLAYER_SCREEN_X + (obj.x - cameraX) * BLOCK_PX;
    const oyPx = GROUND_Y_PX - (obj.y + 1 - cameraY) * BLOCK_PX;
    drawWorldObject(
      ctx,
      obj.type,
      oxPx,
      oyPx,
      BLOCK_PX,
      obj.rotation ?? 0,
      timeSec,
      false,
      obj.targetColor,
      Boolean(obj.flipX),
      Boolean(obj.flipY)
    );
  }

  // Pass 4B: Solid blocks, spikes, pads, orbs, and portals
  for (let i = startIdx; i < objects.length; i++) {
    const obj = objects[i];
    if (!level.isCustom && obj.x > rightWorldX) break;
    if (obj.x < leftWorldX || obj.x > rightWorldX) continue;
    if (isDecorationType(obj.type)) continue;
    const oxPx = PLAYER_SCREEN_X + (obj.x - cameraX) * BLOCK_PX;
    const oyPx = GROUND_Y_PX - (obj.y + 1 - cameraY) * BLOCK_PX;
    drawWorldObject(
      ctx,
      obj.type,
      oxPx,
      oyPx,
      BLOCK_PX,
      obj.rotation ?? 0,
      timeSec,
      false,
      obj.targetColor,
      Boolean(obj.flipX),
      Boolean(obj.flipY)
    );
  }

  // 5. Practice Mode Green Diamond Checkpoints
  for (let i = 0; i < checkpoints.length; i++) {
    const cp = checkpoints[i];
    if (cp.x < leftWorldX || cp.x > rightWorldX) continue;
    const cx = PLAYER_SCREEN_X + (cp.x + 0.5 - cameraX) * BLOCK_PX;
    const cy = GROUND_Y_PX - (cp.y + 0.5 - cameraY) * BLOCK_PX;
    const pulse = 1 + Math.sin(timeSec * 6 + i) * 0.08;
    const r = 17 * pulse;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#38ff5a';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25);
    ctx.lineTo(r * 0.9, 0);
    ctx.lineTo(0, r * 1.25);
    ctx.lineTo(-r * 0.9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    ctx.lineTo(r * 0.45, -r * 0.05);
    ctx.lineTo(0, r * 0.1);
    ctx.lineTo(-r * 0.45, -r * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 6. Pooled Particles (behind & around player)
  particles.render(ctx, cameraX, cameraY);

  // 7. Player Sprite (hidden while shattered during respawn)
  if (!player.dead) {
    const px = PLAYER_SCREEN_X + (player.x + 0.5 - cameraX) * BLOCK_PX;
    const py = GROUND_Y_PX - (player.y + 0.5 - cameraY) * BLOCK_PX;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((player.rotation * Math.PI) / 180);
    drawPlayerSprite(ctx, BLOCK_PX, player.mode, custom, player.gravity);
    ctx.restore();
  }

  // 8. Ground & Ship Ceiling (drawn over bottom/top edges cleanly matching exact GD 1.0 bounds)
  const floorWorldY = player.mode === 'ship' ? player.shipFloorY : 0;
  const groundTopPx = GROUND_Y_PX - (floorWorldY - cameraY) * BLOCK_PX;
  drawGD10Ground(ctx, cameraX, groundRgb, groundTopPx);
  if (player.mode === 'ship') {
    drawShipCeiling(ctx, cameraX, groundRgb, player.shipCeilingY, cameraY);
  }

  // 9. Brief impact flash on death (GD 1.0 signature crisp flash)
  if (deathFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${deathFlash * 0.45})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  ctx.restore();
}

/** Convenience helper to emit primary color hex for particles */
export function getPlayerColors(custom: PlayerCustomization): [string, string] {
  return [getColorHex(custom.primaryColorId), getColorHex(custom.secondaryColorId)];
}
