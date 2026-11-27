import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Hammer,
  Play,
  Settings,
  Trophy,
} from 'lucide-react';
import {
  BLOCK_PX,
  EXTERNAL_ASSETS,
  FIXED_DT,
  GROUND_Y_PX,
  PLAYER_SCREEN_X,
  PLAYER_SPEED,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from '../game/constants';
import { drawPlayerSprite, drawWorldObject, preloadCoreAssets } from '../game/assets';
import {
  drawGD10Background,
  drawGD10Ground,
  hexToRgb,
  ParticlePool,
} from '../game/renderer';
import { CUBE_ROTATION_DEG_PER_SEC, snapCubeRotation } from '../game/physics';
import type { GameSettings, LevelObject, PlayerCustomization, SaveData } from '../game/types';
import { GDIconButton, GDImage } from './GDButton';
import { AchievementsModal, SettingsModal, StatsModal } from './Modals';

interface MainMenuProps {
  save: SaveData;
  onPlay: () => void;
  onIconKit: () => void;
  onEditor: () => void;
  onUpdateSettings: (next: GameSettings) => void;
}

/** Endless decorative 1.0 obstacle pattern for the Main Menu auto-playing cube */
const DEMO_LOOP_LEN = 38;
const DEMO_OBJECTS: LevelObject[] = [
  { id: 'd1', type: 'spike', x: 8, y: 0 },
  { id: 'd2', type: 'block', x: 15, y: 0 },
  { id: 'd3', type: 'block', x: 16, y: 0 },
  { id: 'd4', type: 'spike', x: 17, y: 0 },
  { id: 'd5', type: 'spike', x: 24, y: 0 },
  { id: 'd6', type: 'spike', x: 25, y: 0 },
  { id: 'd7', type: 'block', x: 31, y: 0 },
  { id: 'd8', type: 'block', x: 32, y: 0 },
  { id: 'd9', type: 'block', x: 32, y: 1 },
  { id: 'd10', type: 'block', x: 33, y: 1 },
];

/** Exact jump trigger X positions within the 38-block loop so the demo cube never misses */
const DEMO_JUMP_XS = [6.3, 13.4, 22.4, 29.4];

export const MainMenu: React.FC<MainMenuProps> = ({
  save,
  onPlay,
  onIconKit,
  onEditor,
  onUpdateSettings,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const customRef = useRef<PlayerCustomization>(save.customization);
  customRef.current = save.customization;

  const [activeModal, setActiveModal] = useState<'none' | 'achievements' | 'stats' | 'settings'>(
    'none'
  );

  // Keyboard Enter/Space opens Level Select directly (matching Game Shell handshake)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeModal !== 'none') {
        if (e.key === 'Escape') setActiveModal('none');
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, onPlay]);

  // Live auto-playing GD 1.0 demo loop behind the menu
  useEffect(() => {
    preloadCoreAssets(customRef.current);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgRgb = hexToRgb('#0049e6');
    const groundRgb = hexToRgb('#002482');
    const particles = new ParticlePool(60);

    let rafId = 0;
    let lastTs = performance.now();
    let acc = 0;
    let timeSec = 0;
    let worldX = 0;
    let cubeY = 0;
    let cubeVy = 0;
    let cubeRot = 0;
    let onGround = true;
    let trailTimer = 0;

    const stepDemo = (dt: number) => {
      timeSec += dt;
      worldX += PLAYER_SPEED * dt;
      const modX = worldX % DEMO_LOOP_LEN;

      // Auto-jump right before obstacles
      if (onGround) {
        for (const jx of DEMO_JUMP_XS) {
          if (Math.abs(modX - jx) < 0.45) {
            cubeVy = 19.2;
            onGround = false;
            break;
          }
        }
      }

      cubeVy -= 86.0 * dt;
      cubeY += cubeVy * dt;

      // Simple surface checks for demo platforms
      let floorY = 0;
      if (modX >= 14.5 && modX <= 16.9 && cubeY >= 0.65) floorY = 1;
      if (modX >= 30.5 && modX <= 31.8 && cubeY >= 0.65) floorY = 1;
      if (modX >= 31.5 && modX <= 33.9 && cubeY >= 1.65) floorY = 2;

      if (cubeY <= floorY) {
        cubeY = floorY;
        cubeVy = 0;
        onGround = true;
        cubeRot = snapCubeRotation(cubeRot);
      } else {
        onGround = false;
        cubeRot += CUBE_ROTATION_DEG_PER_SEC * dt;
      }

      if (onGround) {
        trailTimer += dt;
        if (trailTimer >= 0.045) {
          trailTimer = 0;
          particles.spawnTrail(worldX, cubeY, '#9dff38');
        }
      }
      particles.update(dt);
    };

    const draw = () => {
      drawGD10Background(ctx, worldX, bgRgb);

      // Render repeating demo obstacles across visible screen
      const baseLoop = Math.floor((worldX - 8) / DEMO_LOOP_LEN);
      for (let loopIdx = baseLoop; loopIdx <= baseLoop + 2; loopIdx++) {
        for (const obj of DEMO_OBJECTS) {
          const wx = loopIdx * DEMO_LOOP_LEN + obj.x;
          const sx = PLAYER_SCREEN_X + (wx - worldX) * BLOCK_PX;
          if (sx < -BLOCK_PX * 2 || sx > VIEW_WIDTH + BLOCK_PX * 2) continue;
          const sy = GROUND_Y_PX - (obj.y + 1) * BLOCK_PX;
          drawWorldObject(ctx, obj.type, sx, sy, BLOCK_PX, obj.rotation ?? 0, timeSec);
        }
      }

      particles.render(ctx, worldX, 0);

      // Auto-playing demo cube
      const px = PLAYER_SCREEN_X + 0.5 * BLOCK_PX;
      const py = GROUND_Y_PX - (cubeY + 0.5) * BLOCK_PX;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate((cubeRot * Math.PI) / 180);
      drawPlayerSprite(ctx, BLOCK_PX, 'cube', customRef.current, 1);
      ctx.restore();

      drawGD10Ground(ctx, worldX, groundRgb, GROUND_Y_PX);
    };

    let timerId: number | null = null;
    const tick = (now: number) => {
      const frameStart = performance.now();
      const rawDt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      acc += rawDt;
      while (acc >= FIXED_DT) {
        stepDemo(FIXED_DT);
        acc -= FIXED_DT;
      }
      draw();
      const drawMs = performance.now() - frameStart;
      if (drawMs > 12) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 16);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#002482]">
      {/* Live Scrolling GD 1.0 World Canvas */}
      <canvas
        ref={canvasRef}
        width={VIEW_WIDTH}
        height={VIEW_HEIGHT}
        data-testid="menu-demo-canvas"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Interactive Main Menu Overlay */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-between py-6 sm:py-9 px-4">
        {/* Top-Center GEOMETRY DASH Logo */}
        <div className="flex flex-col items-center mt-1 sm:mt-2">
          <GDImage
            src={EXTERNAL_ASSETS.logo}
            alt="Geometry Dash"
            className="w-[min(86vw,640px)] h-auto max-h-28 sm:max-h-36 object-contain"
            fallback={
              <h1 className="gd-logo-text text-5xl sm:text-7xl md:text-8xl tracking-wide text-center leading-none">
                GEOMETRY DASH
              </h1>
            }
          />
        </div>

        {/* Center Three Glossy Circular Buttons: Icon Kit | PLAY | Create */}
        <div className="flex items-center justify-center gap-6 sm:gap-12 md:gap-16 -mt-4">
          <div className="flex flex-col items-center gap-1.5">
            <GDIconButton
              ariaLabel="Icon Kit"
              onClick={onIconKit}
              variant="yellow"
              sizeClass="w-22 h-22 sm:w-28 sm:h-28"
              fallbackIcon={
                <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-16 sm:h-16">
                  <rect x="8" y="8" width="48" height="48" rx="4" fill="#7DFF00" stroke="#000" strokeWidth="5" />
                  <rect x="16" y="16" width="12" height="12" fill="#00FFFF" stroke="#000" strokeWidth="3.5" />
                  <rect x="36" y="16" width="12" height="12" fill="#00FFFF" stroke="#000" strokeWidth="3.5" />
                  <rect x="16" y="38" width="32" height="9" fill="#00FFFF" stroke="#000" strokeWidth="3.5" />
                </svg>
              }
            />
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <GDIconButton
              ariaLabel="Play"
              dataStart
              onClick={onPlay}
              imageSrc={EXTERNAL_ASSETS.buttons.play}
              variant="green"
              sizeClass="w-30 h-30 sm:w-40 sm:h-40"
              fallbackIcon={<Play className="w-16 h-16 sm:w-20 sm:h-20 text-white fill-white ml-1.5" />}
            />
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <GDIconButton
              ariaLabel="Create Level"
              onClick={onEditor}
              variant="blue"
              sizeClass="w-22 h-22 sm:w-28 sm:h-28"
              fallbackIcon={<Hammer className="w-11 h-11 sm:w-14 sm:h-14 text-white stroke-[2.6]" />}
            />
          </div>
        </div>

        {/* Bottom Utility Row: Achievements, Stats, Settings */}
        <div className="flex flex-col items-center gap-2.5 mb-1">
          <div className="flex items-center justify-center gap-5 sm:gap-7">
            <GDIconButton
              ariaLabel="Achievements"
              onClick={() => setActiveModal('achievements')}
              imageSrc={EXTERNAL_ASSETS.buttons.achievements}
              variant="blue"
              sizeClass="w-14 h-14 sm:w-16 sm:h-16"
              fallbackIcon={<Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-yellow-200 stroke-[2.5]" />}
            />
            <GDIconButton
              ariaLabel="Stats"
              onClick={() => setActiveModal('stats')}
              imageSrc={EXTERNAL_ASSETS.buttons.scores}
              variant="blue"
              sizeClass="w-14 h-14 sm:w-16 sm:h-16"
              fallbackIcon={<BarChart3 className="w-7 h-7 sm:w-8 sm:h-8 text-cyan-100 stroke-[2.5]" />}
            />
            <GDIconButton
              ariaLabel="Settings"
              onClick={() => setActiveModal('settings')}
              imageSrc={EXTERNAL_ASSETS.buttons.settings}
              variant="blue"
              sizeClass="w-14 h-14 sm:w-16 sm:h-16"
              fallbackIcon={<Settings className="w-7 h-7 sm:w-8 sm:h-8 text-white stroke-[2.5]" />}
            />
          </div>
          <div className="gd-text-sm text-xs sm:text-sm text-white/95 tracking-wide">
            Space / Click to Jump · Esc to Pause
          </div>
        </div>
      </div>

      {/* Modals */}
      {activeModal === 'achievements' && (
        <AchievementsModal save={save} onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'stats' && (
        <StatsModal save={save} onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          onChange={onUpdateSettings}
          onClose={() => setActiveModal('none')}
        />
      )}
    </div>
  );
};
