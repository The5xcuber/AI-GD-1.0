import { EXTERNAL_ASSETS, getColorHex } from './constants';
import type { ObjectType, PlayerCustomization } from './types';

interface CachedImage {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
}

const imageCache = new Map<string, CachedImage>();

export function getCachedImage(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined' || !url) return null;
  let entry = imageCache.get(url);
  if (!entry) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    entry = { img, loaded: false, failed: false };
    imageCache.set(url, entry);
    img.onload = () => {
      if (img.naturalWidth > 0) {
        entry!.loaded = true;
      } else {
        entry!.failed = true;
      }
    };
    img.onerror = () => {
      entry!.failed = true;
    };
    img.src = url;
  }
  return entry.loaded && !entry.failed ? entry.img : null;
}

/** Preloads core Update 1.0 object sprites and player icons */
export function preloadCoreAssets(custom: PlayerCustomization): void {
  Object.values(EXTERNAL_ASSETS.objects).forEach((url) => getCachedImage(url));
  getCachedImage(
    EXTERNAL_ASSETS.cubeIconUrl(custom.cubeId, custom.primaryColorId, custom.secondaryColorId)
  );
  getCachedImage(
    EXTERNAL_ASSETS.shipIconUrl(custom.primaryColorId, custom.secondaryColorId)
  );
}

/** Draws an authentic GD 1.0 glossy beveled cube icon (1..13) */
export function drawFallbackCube(
  ctx: CanvasRenderingContext2D,
  size: number,
  cubeId: number,
  primaryHex: string,
  secondaryHex: string
): void {
  const half = size / 2;
  const stroke = Math.max(2.5, size * 0.065);

  ctx.save();
  ctx.fillStyle = primaryHex;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = stroke;
  ctx.lineJoin = 'miter';
  ctx.fillRect(-half + stroke / 2, -half + stroke / 2, size - stroke, size - stroke);

  // Signature GD 1.0 top gloss & bottom shade
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-half + stroke, -half + stroke, size - stroke * 2, size * 0.22);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(-half + stroke, half - stroke - size * 0.16, size - stroke * 2, size * 0.16);
  ctx.strokeRect(-half + stroke / 2, -half + stroke / 2, size - stroke, size - stroke);

  ctx.fillStyle = secondaryHex;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(2, size * 0.05);

  const id = ((cubeId - 1) % 13) + 1;
  switch (id) {
    case 1: {
      const eye = size * 0.19;
      ctx.fillRect(-size * 0.26, -size * 0.24, eye, eye);
      ctx.strokeRect(-size * 0.26, -size * 0.24, eye, eye);
      ctx.fillRect(size * 0.07, -size * 0.24, eye, eye);
      ctx.strokeRect(size * 0.07, -size * 0.24, eye, eye);
      ctx.fillRect(-size * 0.28, size * 0.08, size * 0.56, size * 0.15);
      ctx.strokeRect(-size * 0.28, size * 0.08, size * 0.56, size * 0.15);
      break;
    }
    case 2: {
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, -size * 0.25);
      ctx.lineTo(-size * 0.05, -size * 0.12);
      ctx.lineTo(-size * 0.3, -size * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size * 0.3, -size * 0.25);
      ctx.lineTo(size * 0.05, -size * 0.12);
      ctx.lineTo(size * 0.3, -size * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillRect(-size * 0.24, size * 0.12, size * 0.48, size * 0.13);
      ctx.strokeRect(-size * 0.24, size * 0.12, size * 0.48, size * 0.13);
      break;
    }
    case 3: {
      ctx.fillRect(-size * 0.25, -size * 0.26, size * 0.16, size * 0.22);
      ctx.strokeRect(-size * 0.25, -size * 0.26, size * 0.16, size * 0.22);
      ctx.fillRect(size * 0.09, -size * 0.26, size * 0.16, size * 0.22);
      ctx.strokeRect(size * 0.09, -size * 0.26, size * 0.16, size * 0.22);
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, size * 0.05);
      ctx.lineTo(size * 0.3, size * 0.05);
      ctx.lineTo(size * 0.22, size * 0.26);
      ctx.lineTo(-size * 0.22, size * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 4: {
      ctx.fillRect(-size * 0.3, -size * 0.3, size * 0.6, size * 0.6);
      ctx.strokeRect(-size * 0.3, -size * 0.3, size * 0.6, size * 0.6);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(-size * 0.15, -size * 0.15, size * 0.3, size * 0.3);
      ctx.strokeRect(-size * 0.15, -size * 0.15, size * 0.3, size * 0.3);
      break;
    }
    case 5: {
      const q = size * 0.2;
      for (const sx of [-0.28, 0.08]) {
        for (const sy of [-0.28, 0.08]) {
          ctx.fillRect(size * sx, size * sy, q, q);
          ctx.strokeRect(size * sx, size * sy, q, q);
        }
      }
      break;
    }
    case 6: {
      ctx.beginPath();
      ctx.arc(0, -size * 0.04, size * 0.23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(0, -size * 0.04, size * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 7: {
      ctx.beginPath();
      ctx.moveTo(-size * 0.32, size * 0.18);
      ctx.lineTo(0, -size * 0.26);
      ctx.lineTo(size * 0.32, size * 0.18);
      ctx.lineTo(size * 0.15, size * 0.18);
      ctx.lineTo(0, -size * 0.04);
      ctx.lineTo(-size * 0.15, size * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 8: {
      ctx.fillRect(-size * 0.34, -size * 0.24, size * 0.68, size * 0.15);
      ctx.strokeRect(-size * 0.34, -size * 0.24, size * 0.68, size * 0.15);
      ctx.fillRect(-size * 0.34, size * 0.09, size * 0.68, size * 0.15);
      ctx.strokeRect(-size * 0.34, size * 0.09, size * 0.68, size * 0.15);
      break;
    }
    case 9: {
      ctx.fillRect(-size * 0.34, -size * 0.08, size * 0.68, size * 0.16);
      ctx.strokeRect(-size * 0.34, -size * 0.08, size * 0.68, size * 0.16);
      ctx.fillRect(-size * 0.08, -size * 0.34, size * 0.16, size * 0.68);
      ctx.strokeRect(-size * 0.08, -size * 0.34, size * 0.16, size * 0.68);
      break;
    }
    case 10: {
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.3);
      ctx.lineTo(size * 0.3, 0);
      ctx.lineTo(0, size * 0.3);
      ctx.lineTo(-size * 0.3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = primaryHex;
      ctx.fillRect(-size * 0.1, -size * 0.1, size * 0.2, size * 0.2);
      ctx.strokeRect(-size * 0.1, -size * 0.1, size * 0.2, size * 0.2);
      break;
    }
    case 11: {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = primaryHex;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 12: {
      ctx.fillStyle = '#111111';
      ctx.fillRect(-size * 0.34, -size * 0.16, size * 0.68, size * 0.22);
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(-size * 0.24, -size * 0.11, size * 0.16, size * 0.12);
      ctx.fillRect(size * 0.08, -size * 0.11, size * 0.16, size * 0.12);
      break;
    }
    default: {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-size * 0.32, -size * 0.32, size * 0.64, size * 0.64);
      ctx.strokeRect(-size * 0.32, -size * 0.32, size * 0.64, size * 0.64);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.ellipse(-size * 0.14, -size * 0.08, size * 0.08, size * 0.12, 0, 0, Math.PI * 2);
      ctx.ellipse(size * 0.14, -size * 0.08, size * 0.08, size * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, size * 0.14, size * 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/** Draws authentic GD 1.0 Ship #1 with mini cube pilot inside */
export function drawFallbackShip(
  ctx: CanvasRenderingContext2D,
  size: number,
  cubeId: number,
  primaryHex: string,
  secondaryHex: string
): void {
  ctx.save();
  ctx.save();
  ctx.translate(0, -size * 0.18);
  drawFallbackCube(ctx, size * 0.52, cubeId, primaryHex, secondaryHex);
  ctx.restore();

  const stroke = Math.max(2.5, size * 0.06);
  ctx.lineWidth = stroke;
  ctx.strokeStyle = '#000000';
  ctx.lineJoin = 'round';

  ctx.fillStyle = secondaryHex;
  ctx.beginPath();
  ctx.rect(-size * 0.64, size * 0.02, size * 0.24, size * 0.32);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = primaryHex;
  ctx.beginPath();
  ctx.moveTo(-size * 0.52, size * 0.02);
  ctx.lineTo(size * 0.12, size * 0.02);
  ctx.lineTo(size * 0.68, size * 0.16);
  ctx.lineTo(size * 0.45, size * 0.42);
  ctx.lineTo(-size * 0.48, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = secondaryHex;
  ctx.fillRect(-size * 0.32, size * 0.14, size * 0.62, size * 0.13);
  ctx.strokeRect(-size * 0.32, size * 0.14, size * 0.62, size * 0.13);

  ctx.restore();
}

/** Draws the player (Cube 1..13 or Ship 1) in vibrant customized GD 1.0 glossy beveled style */
export function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  size: number,
  mode: 'cube' | 'ship',
  custom: PlayerCustomization,
  gravity: 1 | -1
): void {
  const primaryHex = getColorHex(custom.primaryColorId);
  const secondaryHex = getColorHex(custom.secondaryColorId);

  ctx.save();
  if (mode === 'ship' && gravity === -1) {
    ctx.scale(1, -1);
  }

  if (mode === 'cube') {
    drawFallbackCube(ctx, size, custom.cubeId, primaryHex, secondaryHex);
  } else {
    drawFallbackShip(ctx, size, custom.cubeId, primaryHex, secondaryHex);
  }
  ctx.restore();
}

export function isDecorationType(type: ObjectType): boolean {
  return (
    type === 'fakeBlock' ||
    type === 'pulseRodTall' ||
    type === 'pulseRodMed' ||
    type === 'pulseRodShort' ||
    type === 'decoSpikeLg' ||
    type === 'decoSpikeMd' ||
    type === 'decoSpikeSm' ||
    type === 'decoSpikeXs' ||
    type === 'chain'
  );
}

/** Draws an authentic GD 1.0 world object scaled to exact official proportions */
export function drawWorldObject(
  ctx: CanvasRenderingContext2D,
  type: ObjectType,
  xPx: number,
  yPx: number,
  blockPx: number,
  rotationDeg: number,
  timeSec: number,
  isEditor = false,
  targetColor?: string,
  flipX = false,
  flipY = false
): void {
  const cx = xPx + blockPx / 2;
  const cy = yPx + blockPx / 2;
  const h = blockPx / 2;

  // Color triggers are only visible inside the Level Editor
  if (type === 'bgColorTrigger' || type === 'groundColorTrigger') {
    if (!isEditor) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = targetColor ?? '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, blockPx * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(blockPx * 0.24)}px Pusab, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(type === 'bgColorTrigger' ? 'BG' : 'GRD', 0, 1);
    ctx.fillText(type === 'bgColorTrigger' ? 'BG' : 'GRD', 0, 1);
    ctx.restore();
    return;
  }

  // Portals are 3 blocks tall (anchored at bottom grid cell yPx -> extends 2 blocks upward)
  if (
    type === 'cubePortal' ||
    type === 'shipPortal' ||
    type === 'gravityNormal' ||
    type === 'gravityInvert'
  ) {
    const portalW = blockPx * 1.15;
    const portalH = blockPx * 3.0;
    const pCx = xPx + blockPx * 0.5;
    const pCy = yPx - blockPx * 1.0;

    const palette: Record<string, { outer: string; inner: string; glow: string }> = {
      cubePortal: { outer: '#2dff38', inner: '#b3ff9c', glow: 'rgba(60,255,75,0.42)' },
      shipPortal: { outer: '#ff3bd8', inner: '#ffb8f2', glow: 'rgba(255,60,215,0.42)' },
      gravityNormal: { outer: '#24b0ff', inner: '#b5e8ff', glow: 'rgba(40,180,255,0.42)' },
      gravityInvert: { outer: '#ffdf24', inner: '#fff7ad', glow: 'rgba(255,220,36,0.42)' },
    };
    const p = palette[type];
    const pulse = 1 + Math.sin(timeSec * 7) * 0.04;

    ctx.save();
    ctx.translate(pCx, pCy);

    ctx.fillStyle = p.glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, portalW * 0.58 * pulse, portalH * 0.52 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.outer;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, portalW * 0.42, portalH * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.inner;
    ctx.beginPath();
    ctx.ellipse(0, 0, portalW * 0.24, portalH * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090918';
    ctx.beginPath();
    ctx.ellipse(0, 0, portalW * 0.14, portalH * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(cx, cy);
  if (rotationDeg) {
    ctx.rotate((rotationDeg * Math.PI) / 180);
  }
  if (flipX || flipY) {
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  }

  const lineW = Math.max(2.4, blockPx * 0.045);

  if (type === 'block') {
    // ID 1 (square_01): Iconic GD 1.0 glossy black square with crisp 4-side white border & inner square bevel
    const grad = ctx.createLinearGradient(0, -h, 0, h);
    grad.addColorStop(0, '#2a2a38');
    grad.addColorStop(0.45, '#0b0b12');
    grad.addColorStop(1, '#020205');
    ctx.fillStyle = grad;
    ctx.fillRect(-h, -h, blockPx, blockPx);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = lineW;
    ctx.strokeRect(-h + lineW / 2, -h + lineW / 2, blockPx - lineW, blockPx - lineW);

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-h + blockPx * 0.12, -h + blockPx * 0.12, blockPx * 0.76, blockPx * 0.76);
  } else if (
    type === 'gridBlock' ||
    type === 'gridCorner' ||
    type === 'gridPillarCap' ||
    type === 'gridSideWall' ||
    type === 'gridFill' ||
    type === 'fakeBlock'
  ) {
    // Seamless GD 1.0 black structure tiles (IDs 2, 3, 4, 5, 6, 7)
    // Slight +0.8px overlap eliminates hairline subpixel seams between adjacent tiles!
    ctx.fillStyle = '#05050a';
    ctx.fillRect(-h - 0.5, -h - 0.5, blockPx + 1, blockPx + 1);

    // Subtle 1.0 inner checkerboard sheen on grid blocks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(-h + 4, -h + 4, h - 5, h - 5);
    ctx.fillRect(1, 1, h - 5, h - 5);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = lineW;
    ctx.lineCap = 'square';

    const edge = h - lineW / 2;
    if (type === 'gridBlock') {
      // ID 2 (square_02): Top white edge only
      ctx.beginPath();
      ctx.moveTo(-h, -edge);
      ctx.lineTo(h, -edge);
      ctx.stroke();
    } else if (type === 'gridCorner') {
      // ID 3 (square_03): Top + Left white corner border
      ctx.beginPath();
      ctx.moveTo(-edge, h);
      ctx.lineTo(-edge, -edge);
      ctx.lineTo(h, -edge);
      ctx.stroke();
    } else if (type === 'gridPillarCap') {
      // ID 4 (square_04): Top + Left + Right U-border cap
      ctx.beginPath();
      ctx.moveTo(-edge, h);
      ctx.lineTo(-edge, -edge);
      ctx.lineTo(edge, -edge);
      ctx.lineTo(edge, h);
      ctx.stroke();
    } else if (type === 'gridSideWall') {
      // ID 6 (square_06): Left + Right side walls
      ctx.beginPath();
      ctx.moveTo(-edge, -h);
      ctx.lineTo(-edge, h);
      ctx.moveTo(edge, -h);
      ctx.lineTo(edge, h);
      ctx.stroke();
    }
    // gridFill (ID 7) and fakeBlock (ID 5) have no outer white edge (pure interior fill)
  } else if (type === 'halfBlock') {
    // ID 40 (plank_01): Top-half platform slab with GD 1.0 white border & interior accent strip
    const slabH = blockPx * 0.5;
    ctx.fillStyle = '#090912';
    ctx.fillRect(-h, -h, blockPx, slabH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(-h + 3, -h + 3, blockPx - 6, slabH * 0.28);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = lineW;
    ctx.strokeRect(-h + lineW / 2, -h + lineW / 2, blockPx - lineW, slabH - lineW);
  } else if (type === 'spike' || type === 'halfSpike') {
    // ID 8 (spike_01) & ID 39 (spike_02): Authentic black triangle spike with crisp white outline
    const isHalf = type === 'halfSpike';
    const topY = isHalf ? 0 : -h + 2;
    const grad = ctx.createLinearGradient(0, topY, 0, h);
    grad.addColorStop(0, '#2a2a38');
    grad.addColorStop(1, '#040409');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.lineTo(h - 1.5, h - 1.5);
    ctx.lineTo(-h + 1.5, h - 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'pitSpike') {
    // ID 9 (pit_01): Iconic GD 1.0 3-tooth jagged black floor spike bed with crisp white outline
    ctx.fillStyle = '#040408';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.8, blockPx * 0.032);
    ctx.lineJoin = 'miter';
    const baseY = h;
    const w3 = blockPx / 3;
    ctx.beginPath();
    ctx.moveTo(-h, baseY);
    ctx.lineTo(-h + w3 * 0.5, baseY - blockPx * 0.42);
    ctx.lineTo(-h + w3, baseY - blockPx * 0.14);
    ctx.lineTo(0, baseY - blockPx * 0.48);
    ctx.lineTo(h - w3, baseY - blockPx * 0.14);
    ctx.lineTo(h - w3 * 0.5, baseY - blockPx * 0.40);
    ctx.lineTo(h, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'yellowPad') {
    // ID 35 (bump_01): Glowing yellow jump pad resting flush on surface
    const glowPulse = 0.38 + Math.sin(timeSec * 8) * 0.12;
    ctx.fillStyle = `rgba(255, 232, 40, ${glowPulse})`;
    ctx.beginPath();
    ctx.ellipse(0, h - 3, h * 0.92, h * 0.34, 0, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#ffea28';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, h - 1.5, h * 0.84, h * 0.28, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, h - 4, h * 0.46, h * 0.12, 0, Math.PI, 0);
    ctx.fill();
  } else if (type === 'yellowOrb') {
    // ID 36 (ring_01): Iconic GD 1.0 glowing pulsing yellow jump ring
    const pulse = 1 + Math.sin(timeSec * 10) * 0.08;
    const r = blockPx * 0.36;

    ctx.strokeStyle = 'rgba(255, 245, 110, 0.85)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffe91f';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55 * pulse, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    type === 'pulseRodTall' ||
    type === 'pulseRodMed' ||
    type === 'pulseRodShort'
  ) {
    // IDs 15, 16, 17 (rod_01/02/03): Iconic GD 1.0 Music Pulse Rods with beat-pulsing glowing tip!
    const rodLen =
      type === 'pulseRodTall'
        ? blockPx * 1.55
        : type === 'pulseRodMed'
          ? blockPx * 1.05
          : blockPx * 0.68;
    const beatPulse = 0.85 + Math.abs(Math.sin(timeSec * 6.5)) * 0.45;
    const baseY = h;
    const tipY = baseY - rodLen;

    // White stem with thin black outline
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.lineWidth = 1.6;
    const stemW = blockPx * 0.11;
    ctx.fillRect(-stemW / 2, tipY, stemW, rodLen);
    ctx.strokeRect(-stemW / 2, tipY, stemW, rodLen);

    // Glowing music-reactive orb at tip
    const orbR = blockPx * 0.16 * beatPulse;
    ctx.fillStyle = 'rgba(130, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.arc(0, tipY, orbR * 1.85, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, tipY, orbR, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    type === 'decoSpikeLg' ||
    type === 'decoSpikeMd' ||
    type === 'decoSpikeSm' ||
    type === 'decoSpikeXs'
  ) {
    // IDs 18, 19, 20, 21 (d_spikes_01..04): Translucent additive background spike clusters!
    const scale =
      type === 'decoSpikeLg'
        ? 1.05
        : type === 'decoSpikeMd'
          ? 0.82
          : type === 'decoSpikeSm'
            ? 0.62
            : 0.42;
    const w = blockPx * scale;
    const sh = blockPx * scale;
    const baseY = h;

    ctx.fillStyle = 'rgba(120, 255, 255, 0.22)';
    ctx.strokeStyle = 'rgba(200, 255, 255, 0.42)';
    ctx.lineWidth = 1.6;

    // 3-peak crystalline bush/spike silhouette
    ctx.beginPath();
    ctx.moveTo(-w * 0.55, baseY);
    ctx.lineTo(-w * 0.34, baseY - sh * 0.62);
    ctx.lineTo(-w * 0.16, baseY - sh * 0.28);
    ctx.lineTo(0, baseY - sh);
    ctx.lineTo(w * 0.16, baseY - sh * 0.28);
    ctx.lineTo(w * 0.34, baseY - sh * 0.62);
    ctx.lineTo(w * 0.55, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'chain') {
    // ID 41 (chain_01): Hanging translucent metallic chain links
    ctx.strokeStyle = 'rgba(215, 240, 255, 0.58)';
    ctx.lineWidth = 3;
    const linkH = blockPx * 0.36;
    const linkW = blockPx * 0.16;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.ellipse(0, k * linkH * 0.85, linkW * 0.55, linkH * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}
