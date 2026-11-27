import { DEFAULT_CUSTOMIZATION, DEFAULT_SETTINGS } from './constants';
import { OFFICIAL_1_0_LEVELS } from './levels';
import type {
  GameSettings,
  LevelData,
  LevelProgress,
  PlayerCustomization,
  SaveData,
} from './types';

const STORAGE_KEY = 'gd_1_0_save_v1';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardText: string;
  check: (save: SaveData) => boolean;
}

export const ACHIEVEMENTS_1_0: AchievementDef[] = [
  {
    id: 'stereo-normal',
    title: 'Stereo Madness!',
    description: 'Complete Stereo Madness in Normal Mode',
    rewardText: '1★',
    check: (s) => !!s.progress['stereo-madness']?.completedNormal,
  },
  {
    id: 'stereo-practice',
    title: 'Stereo Practice',
    description: 'Complete Stereo Madness in Practice Mode',
    rewardText: 'Cube #2',
    check: (s) => !!s.progress['stereo-madness']?.completedPractice,
  },
  {
    id: 'back-on-track',
    title: 'Back On Track!',
    description: 'Complete Back On Track in Normal Mode',
    rewardText: '2★',
    check: (s) => !!s.progress['back-on-track']?.completedNormal,
  },
  {
    id: 'polargeist',
    title: 'Polargeist!',
    description: 'Complete Polargeist in Normal Mode',
    rewardText: '3★',
    check: (s) => !!s.progress['polargeist']?.completedNormal,
  },
  {
    id: 'dry-out',
    title: 'Dry Out!',
    description: 'Complete Dry Out in Normal Mode',
    rewardText: '4★',
    check: (s) => !!s.progress['dry-out']?.completedNormal,
  },
  {
    id: 'base-after-base',
    title: 'Base After Base!',
    description: 'Complete Base After Base in Normal Mode',
    rewardText: '5★',
    check: (s) => !!s.progress['base-after-base']?.completedNormal,
  },
  {
    id: 'cant-let-go',
    title: "Can't Let Go!",
    description: "Complete Can't Let Go in Normal Mode",
    rewardText: '6★',
    check: (s) => !!s.progress['cant-let-go']?.completedNormal,
  },
  {
    id: 'jumper',
    title: 'Jumper!',
    description: 'Complete Jumper in Normal Mode',
    rewardText: '7★',
    check: (s) => !!s.progress['jumper']?.completedNormal,
  },
  {
    id: 'jump-100',
    title: 'Hopper',
    description: 'Jump 100 times across all levels',
    rewardText: 'Milestone',
    check: (s) => s.totalJumps >= 100,
  },
  {
    id: 'attempt-50',
    title: 'Persistent',
    description: 'Reach 50 total attempts',
    rewardText: 'Milestone',
    check: (s) => s.totalAttempts >= 50,
  },
  {
    id: 'creator-1',
    title: 'Level Architect',
    description: 'Create and save a custom 1.0 level',
    rewardText: 'Creator',
    check: (s) => s.customLevels.length > 0,
  },
];

export function createDefaultSave(): SaveData {
  return {
    customization: { ...DEFAULT_CUSTOMIZATION },
    settings: { ...DEFAULT_SETTINGS },
    progress: {},
    totalAttempts: 0,
    totalJumps: 0,
    customLevels: [],
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      customization: {
        ...DEFAULT_CUSTOMIZATION,
        ...(parsed.customization ?? {}),
      },
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      progress: parsed.progress ?? {},
      totalAttempts: parsed.totalAttempts ?? 0,
      totalJumps: parsed.totalJumps ?? 0,
      customLevels: Array.isArray(parsed.customLevels) ? parsed.customLevels : [],
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function getLevelProgress(save: SaveData, levelId: string): LevelProgress {
  return (
    save.progress[levelId] ?? {
      normalBest: 0,
      practiceBest: 0,
      attempts: 0,
      jumps: 0,
      completedNormal: false,
      completedPractice: false,
    }
  );
}

export function recordAttemptAndProgress(
  save: SaveData,
  levelId: string,
  percent: number,
  isPractice: boolean,
  completed: boolean,
  jumpsDelta: number,
  attemptsDelta: number
): SaveData {
  const prev = getLevelProgress(save, levelId);
  const clamped = Math.max(0, Math.min(100, Math.floor(percent)));
  const next: LevelProgress = {
    normalBest: isPractice ? prev.normalBest : Math.max(prev.normalBest, completed ? 100 : clamped),
    practiceBest: isPractice
      ? Math.max(prev.practiceBest, completed ? 100 : clamped)
      : prev.practiceBest,
    attempts: prev.attempts + attemptsDelta,
    jumps: prev.jumps + jumpsDelta,
    completedNormal: prev.completedNormal || (!isPractice && completed),
    completedPractice: prev.completedPractice || (isPractice && completed),
  };

  const updated: SaveData = {
    ...save,
    totalAttempts: save.totalAttempts + attemptsDelta,
    totalJumps: save.totalJumps + jumpsDelta,
    progress: {
      ...save.progress,
      [levelId]: next,
    },
  };
  persistSaveData(updated);
  return updated;
}

export function updateCustomization(
  save: SaveData,
  customization: PlayerCustomization
): SaveData {
  const updated: SaveData = { ...save, customization };
  persistSaveData(updated);
  return updated;
}

export function updateSettings(save: SaveData, settings: GameSettings): SaveData {
  const updated: SaveData = { ...save, settings };
  persistSaveData(updated);
  return updated;
}

export function saveCustomLevel(save: SaveData, level: LevelData): SaveData {
  const idx = save.customLevels.findIndex((l) => l.id === level.id);
  const nextLevel: LevelData = { ...level, isCustom: true, updatedAt: Date.now() };
  const customLevels =
    idx >= 0
      ? save.customLevels.map((l, i) => (i === idx ? nextLevel : l))
      : [nextLevel, ...save.customLevels];
  const updated: SaveData = { ...save, customLevels };
  persistSaveData(updated);
  return updated;
}

export function deleteCustomLevel(save: SaveData, levelId: string): SaveData {
  const updated: SaveData = {
    ...save,
    customLevels: save.customLevels.filter((l) => l.id !== levelId),
  };
  persistSaveData(updated);
  return updated;
}

export function computeTotalStars(save: SaveData): number {
  let stars = 0;
  for (const lvl of OFFICIAL_1_0_LEVELS) {
    if (save.progress[lvl.id]?.completedNormal) {
      stars += lvl.stars;
    }
  }
  return stars;
}
