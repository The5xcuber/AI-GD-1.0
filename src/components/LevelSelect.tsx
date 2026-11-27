import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Music, Star } from 'lucide-react';
import { EXTERNAL_ASSETS } from '../game/constants';
import { OFFICIAL_1_0_LEVELS } from '../game/levels';
import { getLevelProgress } from '../game/storage';
import type { Difficulty, LevelData, SaveData } from '../game/types';
import { audioManager } from '../game/audio';
import { GDIconButton, GDImage } from './GDButton';

interface LevelSelectProps {
  save: SaveData;
  initialIndex: number;
  onSelectLevel: (level: LevelData, index: number) => void;
  onBack: () => void;
}

/** Crisp beveled fallback difficulty face matching GD 1.0 faces */
const DifficultyFaceFallback: React.FC<{ difficulty: Difficulty }> = ({ difficulty }) => {
  const styles: Record<Difficulty, { bg: string; mouth: string }> = {
    easy: { bg: '#28a9ff', mouth: 'M 15 29 Q 24 37 33 29' },
    normal: { bg: '#30e62e', mouth: 'M 16 30 Q 24 35 32 30' },
    hard: { bg: '#ffbb1c', mouth: 'M 16 32 L 32 32' },
    harder: { bg: '#ff4238', mouth: 'M 15 35 Q 24 27 33 35' },
  };
  const s = styles[difficulty];
  return (
    <svg viewBox="0 0 48 48" className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_3px_0_rgba(0,0,0,0.75)]">
      <circle cx="24" cy="24" r="21" fill={s.bg} stroke="#000" strokeWidth="3.5" />
      <ellipse cx="17" cy="18" rx="3.2" ry="4" fill="#000" />
      <ellipse cx="31" cy="18" rx="3.2" ry="4" fill="#000" />
      <path d={s.mouth} fill="none" stroke="#000" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
};

export const LevelSelect: React.FC<LevelSelectProps> = ({
  save,
  initialIndex,
  onSelectLevel,
  onBack,
}) => {
  const [index, setIndex] = useState(
    Math.max(0, Math.min(OFFICIAL_1_0_LEVELS.length - 1, initialIndex))
  );

  const level = OFFICIAL_1_0_LEVELS[index];
  const progress = getLevelProgress(save, level.id);

  const goPrev = () => {
    setIndex((i) => (i - 1 + OFFICIAL_1_0_LEVELS.length) % OFFICIAL_1_0_LEVELS.length);
  };

  const goNext = () => {
    setIndex((i) => (i + 1) % OFFICIAL_1_0_LEVELS.length);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        audioManager.playClick();
        goPrev();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        audioManager.playClick();
        goNext();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        audioManager.playClick();
        onSelectLevel(OFFICIAL_1_0_LEVELS[index], index);
      } else if (e.key === 'Escape') {
        audioManager.playClick();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, onBack, onSelectLevel]);

  return (
    <div
      className="relative w-full h-full overflow-hidden flex flex-col justify-between transition-colors duration-500"
      style={{
        background: `linear-gradient(180deg, #00000088 0%, ${level.initialBgColor} 58%, ${level.initialBgColor} 100%)`,
        backgroundColor: level.initialBgColor,
      }}
    >
      {/* Subtle tiled GD 1.0 background pattern overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,0,0,0.4) 3px, transparent 3px), linear-gradient(90deg, rgba(0,0,0,0.4) 3px, transparent 3px)',
          backgroundSize: '120px 120px',
        }}
      />

      {/* Top Bar: Back Button + Page Indicator Dots */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-5">
        <GDIconButton
          ariaLabel="Back to Main Menu"
          onClick={onBack}
          imageSrc={EXTERNAL_ASSETS.buttons.back}
          variant="green"
          sizeClass="w-13 h-13 sm:w-14 sm:h-14"
          fallbackIcon={<ArrowLeft className="w-7 h-7 text-white stroke-[3.5]" />}
        />

        <div className="gd-text text-xl sm:text-2xl tracking-wider">
          SELECT LEVEL
        </div>

        <div className="w-14" aria-hidden="true" />
      </div>

      {/* Center Carousel Stage */}
      <div className="relative z-10 flex items-center justify-center gap-3 sm:gap-8 px-4 flex-1">
        {/* Left Carousel Arrow */}
        <GDIconButton
          ariaLabel="Previous Level"
          onClick={goPrev}
          imageSrc={EXTERNAL_ASSETS.buttons.arrowLeft}
          variant="blue"
          sizeClass="w-14 h-14 sm:w-16 sm:h-16"
          fallbackIcon={<ChevronLeft className="w-9 h-9 text-white stroke-[3.5]" />}
        />

        {/* Center Level Card */}
        <div className="flex flex-col items-center w-full max-w-xl">
          <button
            type="button"
            data-start="true"
            aria-label={`Play ${level.name}`}
            onClick={() => {
              audioManager.playClick();
              onSelectLevel(level, index);
            }}
            className="gd-level-card w-full rounded-2xl px-6 py-6 sm:px-8 sm:py-7 cursor-pointer transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-4 focus-visible:outline-yellow-300 text-left"
          >
            {/* Header Row: Difficulty Face + Title + Star Count */}
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-4 min-w-0">
                <div className="shrink-0">
                  <GDImage
                    src={EXTERNAL_ASSETS.difficulties[level.difficulty]}
                    alt={`${level.difficulty} difficulty`}
                    className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-[0_4px_0_rgba(0,0,0,0.7)]"
                    fallback={<DifficultyFaceFallback difficulty={level.difficulty} />}
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="gd-text-lg text-2xl sm:text-4xl truncate leading-tight">
                    {level.name}
                  </h2>
                  <div className="flex items-center gap-2 mt-1 text-xs sm:text-sm text-white/90 font-aller">
                    <Music className="w-3.5 h-3.5 shrink-0 text-yellow-300" />
                    <span className="truncate">
                      {level.artist} · {level.difficulty.charAt(0).toUpperCase() + level.difficulty.slice(1)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Star Count */}
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="gd-text text-2xl sm:text-3xl tabular-nums">
                  {level.stars}
                </span>
                <GDImage
                  src={EXTERNAL_ASSETS.star}
                  alt="Stars"
                  className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-[0_3px_0_rgba(0,0,0,0.75)]"
                  fallback={<Star className="w-8 h-8 text-yellow-300 fill-yellow-300 stroke-black stroke-[2.5]" />}
                />
              </div>
            </div>

            {/* Normal Mode Progress Bar (Green Fill) */}
            <div className="mb-3.5">
              <div className="flex items-center justify-between mb-1">
                <span className="gd-text-sm text-sm sm:text-base">Normal Mode</span>
                <span className="gd-text-sm text-sm sm:text-base tabular-nums">
                  {progress.normalBest}%
                </span>
              </div>
              <div className="gd-progress-track h-6 sm:h-7 rounded-full w-full relative">
                <div
                  className="gd-progress-normal h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(progress.normalBest, 0)}%` }}
                />
              </div>
            </div>

            {/* Practice Mode Progress Bar (Cyan Fill) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="gd-text-sm text-sm sm:text-base">Practice Mode</span>
                <span className="gd-text-sm text-sm sm:text-base tabular-nums">
                  {progress.practiceBest}%
                </span>
              </div>
              <div className="gd-progress-track h-6 sm:h-7 rounded-full w-full relative">
                <div
                  className="gd-progress-practice h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(progress.practiceBest, 0)}%` }}
                />
              </div>
            </div>
          </button>

          {/* Carousel Page Selector Dots */}
          <div className="flex items-center gap-2.5 mt-5">
            {OFFICIAL_1_0_LEVELS.map((lvl, idx) => (
              <button
                key={lvl.id}
                type="button"
                aria-label={`Select ${lvl.name}`}
                onClick={() => {
                  audioManager.playClick();
                  setIndex(idx);
                }}
                className={`rounded-full border-2 border-black transition-all cursor-pointer ${
                  idx === index
                    ? 'w-4 h-4 bg-white scale-115 shadow-[0_2px_0_#000]'
                    : 'w-3 h-3 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right Carousel Arrow */}
        <GDIconButton
          ariaLabel="Next Level"
          onClick={goNext}
          imageSrc={EXTERNAL_ASSETS.buttons.arrowRight}
          variant="blue"
          sizeClass="w-14 h-14 sm:w-16 sm:h-16"
          fallbackIcon={<ChevronRight className="w-9 h-9 text-white stroke-[3.5]" />}
        />
      </div>

      {/* Bottom Ground Strip matching active level's ground color + crisp white divider */}
      <div
        className="relative z-10 h-14 sm:h-16 w-full border-t-[3px] border-white transition-colors duration-500 flex items-center justify-center"
        style={{ backgroundColor: level.initialGroundColor }}
      >
        <span className="gd-text-sm text-sm sm:text-base tracking-wide">
          Click Level Card or Press Enter to Start
        </span>
      </div>
    </div>
  );
};
