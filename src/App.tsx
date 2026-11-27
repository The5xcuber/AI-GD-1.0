import { useCallback, useEffect, useState } from 'react';
import { audioManager } from './game/audio';
import { createBlankCustomLevel, OFFICIAL_1_0_LEVELS } from './game/levels';
import {
  deleteCustomLevel,
  loadSaveData,
  recordAttemptAndProgress,
  saveCustomLevel,
  updateCustomization,
  updateSettings,
} from './game/storage';
import type {
  AppScreen,
  GameSettings,
  LevelData,
  PlayerCustomization,
  SaveData,
} from './game/types';
import { GameView } from './components/GameView';
import { IconKit } from './components/IconKit';
import { EditorHub, LevelEditor } from './components/LevelEditor';
import { LevelSelect } from './components/LevelSelect';
import { MainMenu } from './components/MainMenu';

function hasAutostartParam(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<AppScreen>(() =>
    hasAutostartParam() ? 'playing' : 'menu'
  );
  const [levelSelectIndex, setLevelSelectIndex] = useState(0);
  const [activeLevel, setActiveLevel] = useState<LevelData>(OFFICIAL_1_0_LEVELS[0]);
  const [editingLevel, setEditingLevel] = useState<LevelData | null>(null);
  const [playtestOrigin, setPlaytestOrigin] = useState<'levelSelect' | 'editorHub' | 'editor'>(
    'levelSelect'
  );

  // Sync audio preferences from save
  useEffect(() => {
    audioManager.setPreferences(save.settings.musicEnabled, save.settings.sfxEnabled);
  }, [save.settings.musicEnabled, save.settings.sfxEnabled]);

  // Sync body state attribute & menu loop music across non-gameplay screens
  useEffect(() => {
    if (screen !== 'playing') {
      document.body.dataset.state = screen === 'menu' ? 'title' : screen;
      audioManager.playMusic('menuLoop', true, 0);
    }
  }, [screen]);

  // Unlock browser audio on first pointer or key interaction
  useEffect(() => {
    const unlock = () => {
      if (screen !== 'playing') {
        audioManager.playMusic('menuLoop', true, 0);
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [screen]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSave((prev) => updateSettings(prev, next));
  }, []);

  const handleUpdateCustomization = useCallback((next: PlayerCustomization) => {
    setSave((prev) => updateCustomization(prev, next));
  }, []);

  const handleRecordProgress = useCallback(
    (
      levelId: string,
      percent: number,
      isPractice: boolean,
      completed: boolean,
      jumpsDelta: number,
      attemptsDelta: number
    ) => {
      setSave((prev) =>
        recordAttemptAndProgress(
          prev,
          levelId,
          percent,
          isPractice,
          completed,
          jumpsDelta,
          attemptsDelta
        )
      );
    },
    []
  );

  const handleSaveCustomLevel = useCallback((lvl: LevelData) => {
    setSave((prev) => saveCustomLevel(prev, lvl));
    setEditingLevel(lvl);
  }, []);

  const handleDeleteCustomLevel = useCallback((levelId: string) => {
    setSave((prev) => deleteCustomLevel(prev, levelId));
  }, []);

  return (
    <main className="w-screen h-screen overflow-hidden bg-black">
      {screen === 'menu' && (
        <MainMenu
          save={save}
          onPlay={() => setScreen('levelSelect')}
          onIconKit={() => setScreen('iconKit')}
          onEditor={() => setScreen('editorHub')}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {screen === 'levelSelect' && (
        <LevelSelect
          save={save}
          initialIndex={levelSelectIndex}
          onSelectLevel={(lvl, idx) => {
            setLevelSelectIndex(idx);
            setActiveLevel(lvl);
            setPlaytestOrigin('levelSelect');
            setScreen('playing');
          }}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'iconKit' && (
        <IconKit
          customization={save.customization}
          onChange={handleUpdateCustomization}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'editorHub' && (
        <EditorHub
          customLevels={save.customLevels}
          onCreateNew={() => {
            const blank = createBlankCustomLevel(`My Level ${save.customLevels.length + 1}`);
            setSave((prev) => saveCustomLevel(prev, blank));
            setEditingLevel(blank);
            setScreen('editor');
          }}
          onEditLevel={(lvl) => {
            setEditingLevel(lvl);
            setScreen('editor');
          }}
          onPlayLevel={(lvl) => {
            setActiveLevel(lvl);
            setPlaytestOrigin('editorHub');
            setScreen('playing');
          }}
          onDeleteLevel={handleDeleteCustomLevel}
          onImportLevel={(lvl) => {
            setSave((prev) => saveCustomLevel(prev, lvl));
          }}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'editor' && editingLevel && (
        <LevelEditor
          initialLevel={editingLevel}
          onSave={handleSaveCustomLevel}
          onPlaytest={(lvl) => {
            setEditingLevel(lvl);
            setActiveLevel(lvl);
            setPlaytestOrigin('editor');
            setScreen('playing');
          }}
          onBack={() => setScreen('editorHub')}
        />
      )}

      {screen === 'playing' && (
        <GameView
          level={activeLevel}
          save={save}
          isPlaytest={playtestOrigin === 'editor'}
          onRecordProgress={handleRecordProgress}
          onUpdateSettings={handleUpdateSettings}
          onExit={() => setScreen(playtestOrigin)}
        />
      )}
    </main>
  );
}
