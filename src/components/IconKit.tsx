import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  CUBE_1_0_NAMES,
  EXTERNAL_ASSETS,
  GD_1_0_COLORS,
  getColorHex,
} from '../game/constants';
import { drawFallbackCube, drawPlayerSprite } from '../game/assets';
import { drawGD10Background, drawGD10Ground, hexToRgb } from '../game/renderer';
import type { PlayerCustomization } from '../game/types';
import { audioManager } from '../game/audio';
import { GDIconButton } from './GDButton';

interface IconKitProps {
  customization: PlayerCustomization;
  onChange: (next: PlayerCustomization) => void;
  onBack: () => void;
}

/** Single cube slot thumbnail rendered crisply in live Primary & Secondary GD 1.0 colors */
const CubeThumb: React.FC<{
  cubeId: number;
  primaryColorId: number;
  secondaryColorId: number;
  selected: boolean;
  onSelect: () => void;
}> = ({ cubeId, primaryColorId, secondaryColorId, selected, onSelect }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    drawFallbackCube(
      ctx,
      canvas.width * 0.86,
      cubeId,
      getColorHex(primaryColorId),
      getColorHex(secondaryColorId)
    );
    ctx.restore();
  }, [cubeId, primaryColorId, secondaryColorId]);

  return (
    <button
      type="button"
      aria-label={`Select Cube ${cubeId}: ${CUBE_1_0_NAMES[cubeId - 1] ?? `Cube ${cubeId}`}`}
      aria-pressed={selected}
      onClick={() => {
        audioManager.playClick();
        onSelect();
      }}
      className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-[3px] flex items-center justify-center cursor-pointer transition-transform hover:scale-108 active:scale-95 ${
        selected
          ? 'border-yellow-300 bg-yellow-400/25 shadow-[0_0_0_2px_#000,0_4px_0_rgba(0,0,0,0.65)] scale-105'
          : 'border-black bg-black/45 hover:bg-black/60'
      }`}
    >
      <canvas ref={canvasRef} width={56} height={56} className="w-11 h-11 sm:w-12 sm:h-12 pointer-events-none" />
    </button>
  );
};

export const IconKit: React.FC<IconKitProps> = ({ customization, onChange, onBack }) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const customRef = useRef(customization);
  customRef.current = customization;

  const [colorTab, setColorTab] = useState<'primary' | 'secondary'>('primary');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        audioManager.playClick();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  // Live animated preview showing Cube + Ship #1 on a mini GD 1.0 tiled ground strip
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgRgb = hexToRgb('#1a2b6e');
    const groundRgb = hexToRgb('#0e1945');
    let rafId = 0;
    let t = 0;
    let last = performance.now();

    let timerId: number | null = null;
    const loop = (now: number) => {
      const frameStart = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;

      const w = canvas.width;
      const h = canvas.height;
      const groundY = h - 42;

      ctx.save();
      // Scale virtual GD background/ground cleanly into preview box
      ctx.scale(w / 1280, h / 720);
      drawGD10Background(ctx, t * 4.2, bgRgb);
      drawGD10Ground(ctx, t * 4.2, groundRgb, 530);
      ctx.restore();

      // Ground divider accent line cleanly aligned in preview coords
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, groundY, w, 2.5);

      // Cube preview (left side, resting on mini ground strip with gentle periodic hop)
      const hopPhase = t % 2.4;
      let cubeHopY = 0;
      let cubeRot = 0;
      if (hopPhase < 0.48) {
        const u = hopPhase / 0.48;
        cubeHopY = Math.sin(u * Math.PI) * 34;
        cubeRot = u * 90;
      }

      const cubeSize = 58;
      ctx.save();
      ctx.translate(w * 0.34, groundY - cubeSize / 2 - cubeHopY);
      ctx.rotate((cubeRot * Math.PI) / 180);
      drawPlayerSprite(ctx, cubeSize, 'cube', customRef.current, 1);
      ctx.restore();

      // Ship #1 preview (right side, smoothly hovering with gentle pitch)
      const shipBob = Math.sin(t * 3.4) * 10;
      const shipPitch = Math.cos(t * 3.4) * -7;
      ctx.save();
      ctx.translate(w * 0.68, groundY - 52 + shipBob);
      ctx.rotate((shipPitch * Math.PI) / 180);
      drawPlayerSprite(ctx, 56, 'ship', customRef.current, 1);
      ctx.restore();

      const drawMs = performance.now() - frameStart;
      if (drawMs > 12) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(loop);
        }, 16);
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, []);

  const activeColorId =
    colorTab === 'primary' ? customization.primaryColorId : customization.secondaryColorId;

  return (
    <div
      className="relative w-full h-full overflow-hidden flex flex-col justify-between"
      style={{
        background: 'linear-gradient(180deg, #1b2d7a 0%, #2d44a8 52%, #132059 100%)',
      }}
    >
      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
        <GDIconButton
          ariaLabel="Back to Main Menu"
          onClick={onBack}
          imageSrc={EXTERNAL_ASSETS.buttons.back}
          variant="green"
          sizeClass="w-13 h-13"
          fallbackIcon={<ArrowLeft className="w-7 h-7 text-white stroke-[3.5]" />}
        />
        <h1 className="gd-text-lg text-2xl sm:text-4xl tracking-wide">ICON KIT</h1>
        <div className="w-13" aria-hidden="true" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-5 flex flex-col items-center justify-center gap-4 max-w-4xl w-full mx-auto">
        {/* Live Preview Box showing customized Cube & Ship on mini ground strip */}
        <div className="w-full max-w-2xl rounded-2xl border-4 border-black overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.55)] bg-[#0e1945]">
          <div className="relative">
            <canvas
              ref={previewCanvasRef}
              width={640}
              height={165}
              data-testid="icon-preview-canvas"
              className="w-full h-36 sm:h-42 block"
            />
            <div className="absolute bottom-2 left-4 gd-text-sm text-xs sm:text-sm">
              Cube #{customization.cubeId} · {CUBE_1_0_NAMES[customization.cubeId - 1]}
            </div>
            <div className="absolute bottom-2 right-4 gd-text-sm text-xs sm:text-sm">
              Ship #1 (1.0 Original)
            </div>
          </div>
        </div>

        {/* Original 1.0 Roster: 13 Cubes Grid */}
        <div className="w-full max-w-3xl gd-panel rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="gd-text text-lg sm:text-xl">1.0 Cubes (1–13)</h2>
            <span className="text-xs sm:text-sm text-amber-100/90 font-aller">
              Original August 2013 Roster
            </span>
          </div>

          <div className="gd-panel-inner rounded-xl p-3 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            {Array.from({ length: 13 }, (_, idx) => idx + 1).map((id) => (
              <CubeThumb
                key={id}
                cubeId={id}
                primaryColorId={customization.primaryColorId}
                secondaryColorId={customization.secondaryColorId}
                selected={customization.cubeId === id}
                onSelect={() => onChange({ ...customization, cubeId: id })}
              />
            ))}
          </div>

          {/* Primary / Secondary Color Swatches */}
          <div className="mt-4">
            <div className="flex items-center gap-3 mb-2.5">
              <button
                type="button"
                onClick={() => {
                  audioManager.playClick();
                  setColorTab('primary');
                }}
                className={`gd-btn rounded-xl px-4 py-1.5 gd-text-sm text-sm sm:text-base whitespace-nowrap ${
                  colorTab === 'primary' ? 'gd-btn-green' : 'gd-btn-blue opacity-80'
                }`}
              >
                Col 1 (Primary)
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playClick();
                  setColorTab('secondary');
                }}
                className={`gd-btn rounded-xl px-4 py-1.5 gd-text-sm text-sm sm:text-base whitespace-nowrap ${
                  colorTab === 'secondary' ? 'gd-btn-green' : 'gd-btn-blue opacity-80'
                }`}
              >
                Col 2 (Secondary)
              </button>
            </div>

            <div className="gd-panel-inner rounded-xl p-3 grid grid-cols-9 sm:grid-cols-9 gap-2 justify-items-center">
              {GD_1_0_COLORS.map((swatch) => {
                const isSelected = activeColorId === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    aria-label={`${colorTab === 'primary' ? 'Primary' : 'Secondary'} color ${swatch.name}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      audioManager.playClick();
                      onChange({
                        ...customization,
                        primaryColorId:
                          colorTab === 'primary' ? swatch.id : customization.primaryColorId,
                        secondaryColorId:
                          colorTab === 'secondary' ? swatch.id : customization.secondaryColorId,
                      });
                    }}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg border-[3px] cursor-pointer transition-transform hover:scale-110 active:scale-92 ${
                      isSelected
                        ? 'border-white ring-2 ring-yellow-300 scale-110 shadow-[0_3px_0_#000]'
                        : 'border-black shadow-[inset_0_3px_0_rgba(255,255,255,0.38)]'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
