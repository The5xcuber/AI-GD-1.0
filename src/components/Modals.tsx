import React from 'react';
import { Check, Trophy, X } from 'lucide-react';
import { EXTERNAL_ASSETS } from '../game/constants';
import { OFFICIAL_1_0_LEVELS } from '../game/levels';
import { ACHIEVEMENTS_1_0, computeTotalStars } from '../game/storage';
import type { GameSettings, SaveData } from '../game/types';
import { audioManager } from '../game/audio';
import { GDImage } from './GDButton';

interface ModalFrameProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const ModalFrame: React.FC<ModalFrameProps> = ({
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audioManager.playClick();
          onClose();
        }
      }}
    >
      <div className={`gd-panel relative w-full ${maxWidthClass} rounded-2xl p-5 text-white`}>
        <button
          type="button"
          aria-label={`Close ${title}`}
          onClick={() => {
            audioManager.playClick();
            onClose();
          }}
          className="gd-btn gd-btn-red absolute -top-4 -right-4 w-11 h-11 rounded-full flex items-center justify-center z-20"
        >
          <X className="w-6 h-6 text-white stroke-[3.5]" />
        </button>

        <h2 className="gd-text-lg text-center text-2xl sm:text-3xl mb-4 tracking-wide">
          {title}
        </h2>

        <div className="gd-panel-inner rounded-xl p-4 max-h-[66vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const toggle = (key: keyof GameSettings) => {
    audioManager.playClick();
    onChange({ ...settings, [key]: !settings[key] });
  };

  const items: Array<{ key: keyof GameSettings; label: string; desc: string }> = [
    { key: 'musicEnabled', label: 'Music', desc: 'Official 1.0 level & menu tracks' },
    { key: 'sfxEnabled', label: 'Sound FX', desc: 'Explosion, portals, pads, and clicks' },
    { key: 'autoRetry', label: 'Auto-Retry', desc: 'Instantly respawn after crashing (~0.5s)' },
    { key: 'autoCheckpoints', label: 'Auto-Checkpoints', desc: 'Auto-drop gems in Practice Mode' },
  ];

  return (
    <ModalFrame title="Options" onClose={onClose} maxWidthClass="max-w-md">
      <div className="flex flex-col gap-3">
        {items.map((item) => {
          const on = settings[item.key];
          return (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 bg-black/30 rounded-lg px-3.5 py-2.5 border-2 border-black/50"
            >
              <div>
                <div className="gd-text-sm text-lg leading-tight">{item.label}</div>
                <div className="text-xs text-amber-100/80 font-aller mt-0.5">{item.desc}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`Toggle ${item.label}`}
                onClick={() => toggle(item.key)}
                className="cursor-pointer shrink-0 w-11 h-11 flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
              >
                <GDImage
                  src={on ? EXTERNAL_ASSETS.buttons.checkOn : EXTERNAL_ASSETS.buttons.checkOff}
                  alt={on ? 'Enabled' : 'Disabled'}
                  className="w-10 h-10 object-contain"
                  fallback={
                    <span
                      className={`gd-btn w-10 h-10 rounded-lg flex items-center justify-center ${
                        on ? 'gd-btn-green' : 'gd-btn-red'
                      }`}
                    >
                      {on ? <Check className="w-6 h-6 stroke-[3.5]" /> : <X className="w-6 h-6 stroke-[3.5]" />}
                    </span>
                  }
                />
              </button>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
};

interface AchievementsModalProps {
  save: SaveData;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ save, onClose }) => {
  const unlockedCount = ACHIEVEMENTS_1_0.filter((a) => a.check(save)).length;

  return (
    <ModalFrame
      title={`Achievements (${unlockedCount}/${ACHIEVEMENTS_1_0.length})`}
      onClose={onClose}
      maxWidthClass="max-w-xl"
    >
      <div className="flex flex-col gap-2.5">
        {ACHIEVEMENTS_1_0.map((ach) => {
          const unlocked = ach.check(save);
          return (
            <div
              key={ach.id}
              className={`flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 border-2 border-black/60 ${
                unlocked ? 'bg-emerald-950/60' : 'bg-black/35'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg border-2 border-black flex items-center justify-center shrink-0 ${
                    unlocked ? 'bg-yellow-400 text-black' : 'bg-zinc-800 text-zinc-500'
                  }`}
                >
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="gd-text-sm text-base truncate">{ach.title}</div>
                  <div className="text-xs text-amber-100/80 font-aller">{ach.description}</div>
                </div>
              </div>
              <div
                className={`gd-text-sm text-sm shrink-0 ${
                  unlocked ? 'text-lime-300' : 'text-zinc-400'
                }`}
              >
                {unlocked ? 'DONE' : ach.rewardText}
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
};

interface StatsModalProps {
  save: SaveData;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({ save, onClose }) => {
  const totalStars = computeTotalStars(save);
  const completedOfficial = OFFICIAL_1_0_LEVELS.filter(
    (l) => save.progress[l.id]?.completedNormal
  ).length;

  const rows = [
    { label: 'Total Stars', value: `${totalStars} / 28` },
    { label: 'Official Levels Cleared', value: `${completedOfficial} / 7` },
    { label: 'Total Jumps', value: save.totalJumps.toLocaleString() },
    { label: 'Total Attempts', value: save.totalAttempts.toLocaleString() },
    { label: 'Custom Levels Saved', value: `${save.customLevels.length}` },
  ];

  return (
    <ModalFrame title="Player Stats" onClose={onClose} maxWidthClass="max-w-md">
      <div className="flex flex-col gap-2.5">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex items-center justify-between bg-black/35 rounded-lg px-4 py-2.5 border-2 border-black/55"
          >
            <span className="text-sm text-amber-100 font-aller">{r.label}</span>
            <span className="gd-text-sm text-lg tabular-nums">{r.value}</span>
          </div>
        ))}
      </div>
    </ModalFrame>
  );
};
