import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Diamond,
  LogOut,
  Music,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  EXTERNAL_ASSETS,
  FIXED_DT,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from '../game/constants';
import { preloadCoreAssets } from '../game/assets';
import { audioManager } from '../game/audio';
import {
  calculateProgressPercent,
  createCheckpoint,
  createInitialPlayer,
  restoreFromCheckpoint,
  stepPhysics,
} from '../game/physics';
import {
  ColorTransition,
  getPlayerColors,
  hexToRgb,
  ParticlePool,
  renderGameplayFrame,
  rgbToHex,
  sampleTransition,
} from '../game/renderer';
import { getLevelProgress } from '../game/storage';
import type {
  Checkpoint,
  GameSettings,
  InputState,
  LevelData,
  PlayerState,
  SaveData,
} from '../game/types';
import { GDIconButton } from './GDButton';

interface GameViewProps {
  level: LevelData;
  save: SaveData;
  isPlaytest?: boolean;
  onRecordProgress: (
    levelId: string,
    percent: number,
    isPractice: boolean,
    completed: boolean,
    jumpsDelta: number,
    attemptsDelta: number
  ) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onExit: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  level,
  save,
  isPlaytest = false,
  onRecordProgress,
  onUpdateSettings,
  onExit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressPctRef = useRef<HTMLSpanElement | null>(null);

  const [paused, setPaused] = useState(false);
  const [practiceMode, setPracticeMode] = useState(false);
  const [completedSnapshot, setCompletedSnapshot] = useState<{
    attempts: number;
    jumps: number;
    isPractice: boolean;
  } | null>(null);
  const [checkpointCount, setCheckpointCount] = useState(0);

  // Refs synced for 60Hz loop without tearing down canvas
  const levelRef = useRef(level);
  levelRef.current = level;
  const saveRef = useRef(save);
  saveRef.current = save;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const practiceRef = useRef(practiceMode);
  practiceRef.current = practiceMode;
  const completedRef = useRef(completedSnapshot !== null);
  completedRef.current = completedSnapshot !== null;
  const onRecordRef = useRef(onRecordProgress);
  onRecordRef.current = onRecordProgress;

  // Mutable simulation state held cleanly in refs
  const playerRef = useRef<PlayerState>(createInitialPlayer());
  const inputRef = useRef<InputState>({ held: false, justPressed: false, orbBuffered: false });
  const checkpointsRef = useRef<Checkpoint[]>([]);
  const particlesRef = useRef<ParticlePool>(new ParticlePool(200));
  const bgTransRef = useRef<ColorTransition>({
    from: hexToRgb(level.initialBgColor),
    to: hexToRgb(level.initialBgColor),
    elapsed: 1,
    duration: 1,
  });
  const groundTransRef = useRef<ColorTransition>({
    from: hexToRgb(level.initialGroundColor),
    to: hexToRgb(level.initialGroundColor),
    elapsed: 1,
    duration: 1,
  });

  const attemptRef = useRef(1);
  const sessionJumpsRef = useRef(0);
  const unsavedJumpsRef = useRef(0);
  const respawnTimerRef = useRef(0);
  const deathFlashRef = useRef(0);
  const cameraYRef = useRef(0);
  const autoCpCooldownRef = useRef(0);

  // Sync document.body.dataset.state for testability
  useEffect(() => {
    if (completedSnapshot) {
      document.body.dataset.state = 'gameover';
    } else if (paused) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [paused, completedSnapshot]);

  const startMusicForRun = useCallback((isPractice: boolean, startTimeSec = 0) => {
    if (isPractice) {
      audioManager.playMusic('StayInsideMe', true, 0);
    } else {
      audioManager.playMusic(levelRef.current.trackKey, false, startTimeSec);
    }
  }, []);

  const resetAttempt = useCallback(
    (fullReset = false) => {
      const lvl = levelRef.current;
      const usePractice = practiceRef.current && !fullReset;
      const cps = checkpointsRef.current;

      if (usePractice && cps.length > 0) {
        const lastCp = cps[cps.length - 1];
        playerRef.current = restoreFromCheckpoint(lastCp);
        bgTransRef.current = {
          from: hexToRgb(lastCp.bgColor),
          to: hexToRgb(lastCp.bgColor),
          elapsed: 1,
          duration: 1,
        };
        groundTransRef.current = {
          from: hexToRgb(lastCp.groundColor),
          to: hexToRgb(lastCp.groundColor),
          elapsed: 1,
          duration: 1,
        };
        cameraYRef.current = Math.max(0, lastCp.y - 3.2);
      } else {
        playerRef.current = createInitialPlayer();
        bgTransRef.current = {
          from: hexToRgb(lvl.initialBgColor),
          to: hexToRgb(lvl.initialBgColor),
          elapsed: 1,
          duration: 1,
        };
        groundTransRef.current = {
          from: hexToRgb(lvl.initialGroundColor),
          to: hexToRgb(lvl.initialGroundColor),
          elapsed: 1,
          duration: 1,
        };
        cameraYRef.current = 0;
        if (!usePractice) {
          startMusicForRun(false, 0);
        }
      }

      inputRef.current.justPressed = false;
      inputRef.current.orbBuffered = false;
      particlesRef.current.clear();
      respawnTimerRef.current = 0;
      deathFlashRef.current = 0;
      autoCpCooldownRef.current = 1.6;
    },
    [startMusicForRun]
  );

  const placeCheckpoint = useCallback(() => {
    if (!practiceRef.current || pausedRef.current || completedRef.current) return;
    const p = playerRef.current;
    if (p.dead) return;
    const bgHex = rgbToHex(sampleTransition(bgTransRef.current));
    const grdHex = rgbToHex(sampleTransition(groundTransRef.current));
    const cp = createCheckpoint(p, bgHex, grdHex, audioManager.getCurrentMusicTime());
    checkpointsRef.current = [...checkpointsRef.current, cp];
    setCheckpointCount(checkpointsRef.current.length);
    audioManager.playCheckpoint();
    particlesRef.current.spawnActionBurst(p.x, p.y, '#45ff6b', 10);
  }, []);

  const removeLastCheckpoint = useCallback(() => {
    if (!practiceRef.current || checkpointsRef.current.length === 0) return;
    checkpointsRef.current = checkpointsRef.current.slice(0, -1);
    setCheckpointCount(checkpointsRef.current.length);
    audioManager.playClick();
  }, []);

  const togglePracticeMode = useCallback(() => {
    const next = !practiceRef.current;
    practiceRef.current = next;
    setPracticeMode(next);
    checkpointsRef.current = [];
    setCheckpointCount(0);
    setPaused(false);
    pausedRef.current = false;
    setCompletedSnapshot(null);
    attemptRef.current = 1;
    startMusicForRun(next, 0);
    resetAttempt(true);
  }, [resetAttempt, startMusicForRun]);

  const handleRestartFull = useCallback(() => {
    checkpointsRef.current = [];
    setCheckpointCount(0);
    setCompletedSnapshot(null);
    setPaused(false);
    pausedRef.current = false;
    attemptRef.current = 1;
    sessionJumpsRef.current = 0;
    startMusicForRun(practiceRef.current, 0);
    resetAttempt(true);
  }, [resetAttempt, startMusicForRun]);

  const handlePauseToggle = useCallback(() => {
    if (completedRef.current) return;
    setPaused((prev) => {
      const next = !prev;
      if (next) {
        audioManager.pauseMusic();
        inputRef.current.held = false;
        inputRef.current.justPressed = false;
        inputRef.current.orbBuffered = false;
      } else {
        audioManager.resumeMusic();
      }
      return next;
    });
  }, []);

  // Initialize run & audio on mount
  useEffect(() => {
    preloadCoreAssets(saveRef.current.customization);
    attemptRef.current = 1;
    sessionJumpsRef.current = 0;
    unsavedJumpsRef.current = 0;
    checkpointsRef.current = [];
    setCheckpointCount(0);
    resetAttempt(true);
    startMusicForRun(false, 0);

    // Record first attempt cleanly (skip saving stats in editor playtest)
    if (!isPlaytest) {
      onRecordRef.current(levelRef.current.id, 0, false, false, 0, 1);
    }

    return () => {
      audioManager.stopMusic();
    };
  }, [isPlaytest, resetAttempt, startMusicForRun]);

  // Unified Keyboard & Focus-Loss Input Hygiene
  useEffect(() => {
    const pressJump = () => {
      if (pausedRef.current || completedRef.current) return;
      if (!inputRef.current.held) {
        inputRef.current.justPressed = true;
      }
      inputRef.current.held = true;
      // Ensure audio unlocks on first gameplay input
      audioManager.resumeMusic();
    };

    const releaseJump = () => {
      inputRef.current.held = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        handlePauseToggle();
        return;
      }
      if (e.code === 'KeyR' && !pausedRef.current) {
        e.preventDefault();
        handleRestartFull();
        return;
      }
      if (e.code === 'KeyZ' && practiceRef.current && !pausedRef.current) {
        e.preventDefault();
        placeCheckpoint();
        return;
      }
      if (e.code === 'KeyX' && practiceRef.current && !pausedRef.current) {
        e.preventDefault();
        removeLastCheckpoint();
        return;
      }
      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'KeyW'
      ) {
        e.preventDefault();
        if (!e.repeat) {
          pressJump();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        releaseJump();
      }
    };

    const clearInputs = () => {
      inputRef.current.held = false;
      inputRef.current.justPressed = false;
      inputRef.current.orbBuffered = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [handlePauseToggle, handleRestartFull, placeCheckpoint, removeLastCheckpoint]);

  // Fixed 60Hz Simulation & Rendering Loop (mounted once, zero React setState inside RAF)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let accumulator = 0;
    let timeSec = 0;

    const tickSim = (dt: number) => {
      timeSec += dt;
      const lvl = levelRef.current;
      const player = playerRef.current;
      const [primaryHex, secondaryHex] = getPlayerColors(saveRef.current.customization);

      // Update color transitions
      bgTransRef.current.elapsed += dt;
      groundTransRef.current.elapsed += dt;
      particlesRef.current.update(dt);
      if (deathFlashRef.current > 0) {
        deathFlashRef.current = Math.max(0, deathFlashRef.current - dt * 5.2);
      }

      // Handle post-death respawn delay (~0.52s matching Update 1.0!)
      if (player.dead) {
        respawnTimerRef.current -= dt;
        if (respawnTimerRef.current <= 0) {
          attemptRef.current += 1;
          if (!isPlaytest) {
            onRecordRef.current(
              lvl.id,
              calculateProgressPercent(player.x, lvl.endX),
              practiceRef.current,
              false,
              unsavedJumpsRef.current,
              1
            );
            unsavedJumpsRef.current = 0;
          }
          resetAttempt(false);
        }
        return;
      }

      if (player.completed) return;

      // Step 60Hz deterministic 1.0 physics
      const events = stepPhysics(player, inputRef.current, lvl, dt);

      // Process discrete events
      for (const ev of events) {
        if (ev.type === 'jump') {
          sessionJumpsRef.current += 1;
          unsavedJumpsRef.current += 1;
          particlesRef.current.spawnActionBurst(ev.x, ev.y, primaryHex, 5);
        } else if (ev.type === 'pad') {
          audioManager.playPad();
          particlesRef.current.spawnActionBurst(ev.x, ev.y, '#ffee33', 14);
        } else if (ev.type === 'orb') {
          audioManager.playOrb();
          sessionJumpsRef.current += 1;
          unsavedJumpsRef.current += 1;
          particlesRef.current.spawnActionBurst(ev.x, ev.y, '#ffee33', 14);
        } else if (ev.type === 'portal') {
          audioManager.playPortal();
          particlesRef.current.spawnActionBurst(ev.x, ev.y + 1, '#ffffff', 16);
        } else if (ev.type === 'bgColor' && ev.color) {
          bgTransRef.current = {
            from: sampleTransition(bgTransRef.current),
            to: hexToRgb(ev.color),
            elapsed: 0,
            duration: ev.duration ?? 0.6,
          };
        } else if (ev.type === 'groundColor' && ev.color) {
          groundTransRef.current = {
            from: sampleTransition(groundTransRef.current),
            to: hexToRgb(ev.color),
            elapsed: 0,
            duration: ev.duration ?? 0.6,
          };
        } else if (ev.type === 'death') {
          audioManager.playDeath();
          if (!practiceRef.current) {
            audioManager.pauseMusic();
          }
          particlesRef.current.spawnDeathBurst(ev.x, ev.y, primaryHex, secondaryHex);
          deathFlashRef.current = 1.0;
          respawnTimerRef.current = saveRef.current.settings.autoRetry ? 0.52 : 0.85;
          if (!isPlaytest) {
            onRecordRef.current(
              lvl.id,
              calculateProgressPercent(player.x, lvl.endX),
              practiceRef.current,
              false,
              unsavedJumpsRef.current,
              0
            );
            unsavedJumpsRef.current = 0;
          }
        } else if (ev.type === 'complete') {
          audioManager.stopMusic();
          audioManager.playComplete();
          particlesRef.current.spawnDeathBurst(ev.x, ev.y, '#9dff38', '#00ffff');
          if (!isPlaytest) {
            onRecordRef.current(
              lvl.id,
              100,
              practiceRef.current,
              true,
              unsavedJumpsRef.current,
              0
            );
            unsavedJumpsRef.current = 0;
          }
          setCompletedSnapshot({
            attempts: attemptRef.current,
            jumps: sessionJumpsRef.current,
            isPractice: practiceRef.current,
          });
        }
      }

      // Ground slide / ship thrust trails
      player.trailTimer += dt;
      if (player.mode === 'cube' && player.onGround && player.trailTimer >= 0.04) {
        player.trailTimer = 0;
        particlesRef.current.spawnTrail(player.x, player.y, primaryHex);
      } else if (player.mode === 'ship' && player.trailTimer >= 0.03) {
        player.trailTimer = 0;
        particlesRef.current.spawnTrail(
          player.x - 0.15,
          player.y + 0.3,
          inputRef.current.held ? '#ffe84d' : secondaryHex
        );
      }

      // Practice Mode Auto-Checkpoints on safe flat ground / platforms
      if (
        practiceRef.current &&
        saveRef.current.settings.autoCheckpoints &&
        player.onGround &&
        player.mode === 'cube' &&
        !player.dead
      ) {
        autoCpCooldownRef.current -= dt;
        if (autoCpCooldownRef.current <= 0) {
          const lastCp = checkpointsRef.current[checkpointsRef.current.length - 1];
          if (!lastCp || player.x - lastCp.x >= 18) {
            autoCpCooldownRef.current = 2.6;
            const bgHex = rgbToHex(sampleTransition(bgTransRef.current));
            const grdHex = rgbToHex(sampleTransition(groundTransRef.current));
            checkpointsRef.current = [
              ...checkpointsRef.current,
              createCheckpoint(player, bgHex, grdHex, audioManager.getCurrentMusicTime()),
            ];
            setCheckpointCount(checkpointsRef.current.length);
          }
        }
      }

      // Smooth vertical camera follow (exact official GD 16:9 Ship corridor & Cube tower framing)
      let targetCamY = 0;
      if (player.mode === 'ship') {
        targetCamY = Math.max(0, player.shipFloorY + 2.667);
      } else if (player.y > 3.6) {
        targetCamY = player.y - 3.6;
      }
      cameraYRef.current += (targetCamY - cameraYRef.current) * Math.min(1, dt * 6.5);

      // Update top-center progress bar DOM directly (zero React re-renders!)
      const pct = calculateProgressPercent(player.x, lvl.endX);
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${pct}%`;
      }
      if (progressPctRef.current) {
        progressPctRef.current.textContent = `${pct}%`;
      }
    };

    let timerId: number | null = null;
    const frame = (now: number) => {
      const frameStart = performance.now();
      const rawDt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      if (!pausedRef.current && !completedRef.current) {
        accumulator += rawDt;
        while (accumulator >= FIXED_DT) {
          tickSim(FIXED_DT);
          accumulator -= FIXED_DT;
        }
      }

      renderGameplayFrame({
        ctx,
        level: levelRef.current,
        player: playerRef.current,
        custom: saveRef.current.customization,
        cameraX: playerRef.current.x,
        cameraY: cameraYRef.current,
        bgRgb: sampleTransition(bgTransRef.current),
        groundRgb: sampleTransition(groundTransRef.current),
        particles: particlesRef.current,
        checkpoints: checkpointsRef.current,
        attemptNumber: attemptRef.current,
        timeSec,
        deathFlash: deathFlashRef.current,
      });

      const drawMs = performance.now() - frameStart;
      if (drawMs > 12) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(frame);
        }, 16);
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [isPlaytest, resetAttempt]);

  // Pointer/Touch input directly on the playfield wrapper
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pausedRef.current || completedRef.current) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (!inputRef.current.held) {
      inputRef.current.justPressed = true;
    }
    inputRef.current.held = true;
    audioManager.resumeMusic();
  };

  const handlePointerUp = () => {
    inputRef.current.held = false;
  };

  const savedProg = getLevelProgress(save, level.id);

  return (
    <div
      className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden touch-none"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Dynamic 16:9 Scaled Viewport Container */}
      <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] aspect-video overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={VIEW_WIDTH}
          height={VIEW_HEIGHT}
          data-testid="gameplay-canvas"
          className="w-full h-full block"
        />

        {/* In-Game HUD Layer (pointer-events-none wrapper) */}
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
          {/* Top Row: Center Progress Bar + Top-Right Pause Button */}
          <div className="flex items-center justify-between gap-4">
            <div className="w-11 shrink-0" aria-hidden="true" />

            {/* Top-Center Thin GD 1.0 Progress Bar */}
            <div className="flex items-center gap-2.5 w-full max-w-md mx-auto">
              <div className="gd-progress-track h-3.5 sm:h-4 rounded-full flex-1">
                <div
                  ref={progressBarRef}
                  className={`h-full rounded-full ${
                    practiceMode ? 'gd-progress-practice' : 'gd-progress-normal'
                  }`}
                  style={{ width: '0%' }}
                />
              </div>
              <span
                ref={progressPctRef}
                className="gd-text-sm text-xs sm:text-sm tabular-nums min-w-[3ch]"
              >
                0%
              </span>
            </div>

            {/* Top-Right Pause Button (||) */}
            <div className="pointer-events-auto shrink-0">
              <GDIconButton
                ariaLabel="Pause Game"
                tabIndex={-1}
                onClick={handlePauseToggle}
                imageSrc={EXTERNAL_ASSETS.buttons.pause}
                variant="blue"
                sizeClass="w-11 h-11 sm:w-12 sm:h-12"
                fallbackIcon={<Pause className="w-6 h-6 text-white fill-white" />}
              />
            </div>
          </div>

          {/* Practice Mode Bottom-Center Green Diamond Checkpoint HUD */}
          {practiceMode && !paused && !completedSnapshot && (
            <div className="pointer-events-auto flex items-center justify-center gap-4 pb-1">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Add Checkpoint (Z)"
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  placeCheckpoint();
                }}
                className="gd-btn gd-btn-green rounded-xl px-4 py-2 flex items-center gap-2"
              >
                <Diamond className="w-5 h-5 text-white fill-lime-200 stroke-[2.6]" />
                <span className="gd-text-sm text-sm whitespace-nowrap">Add [Z]</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="Remove Checkpoint (X)"
                disabled={checkpointCount === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  removeLastCheckpoint();
                }}
                className="gd-btn gd-btn-red rounded-xl px-4 py-2 flex items-center gap-2 disabled:opacity-45"
              >
                <Trash2 className="w-5 h-5 text-white stroke-[2.6]" />
                <span className="gd-text-sm text-sm whitespace-nowrap">
                  Remove [X] ({checkpointCount})
                </span>
              </button>
            </div>
          )}
        </div>

        {/* PAUSE MENU OVERLAY */}
        {paused && !completedSnapshot && (
          <div
            className="absolute inset-0 z-30 bg-black/72 flex flex-col items-center justify-center p-5"
            role="dialog"
            aria-modal="true"
            aria-label="Paused"
          >
            <h2 className="gd-text-lg text-3xl sm:text-5xl mb-5 text-center">
              {level.name}
            </h2>

            {/* Normal & Practice Progress Bars */}
            <div className="w-full max-w-md flex flex-col gap-3 mb-7">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="gd-text-sm text-sm">Normal Mode</span>
                  <span className="gd-text-sm text-sm tabular-nums">{savedProg.normalBest}%</span>
                </div>
                <div className="gd-progress-track h-5 rounded-full">
                  <div
                    className="gd-progress-normal h-full rounded-full"
                    style={{ width: `${savedProg.normalBest}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="gd-text-sm text-sm">Practice Mode</span>
                  <span className="gd-text-sm text-sm tabular-nums">{savedProg.practiceBest}%</span>
                </div>
                <div className="gd-progress-track h-5 rounded-full">
                  <div
                    className="gd-progress-practice h-full rounded-full"
                    style={{ width: `${savedProg.practiceBest}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Three Main Circular Buttons: Practice Toggle | RESUME | Exit to Menu */}
            <div className="flex items-center justify-center gap-7 sm:gap-10 mb-6">
              <div className="flex flex-col items-center gap-1.5">
                <GDIconButton
                  ariaLabel={practiceMode ? 'Switch to Normal Mode' : 'Enter Practice Mode'}
                  onClick={togglePracticeMode}
                  imageSrc={EXTERNAL_ASSETS.buttons.practice}
                  variant={practiceMode ? 'yellow' : 'green'}
                  sizeClass="w-16 h-16 sm:w-20 sm:h-20"
                  fallbackIcon={<Diamond className="w-9 h-9 text-white fill-lime-200 stroke-[2.8]" />}
                />
                <span className="gd-text-sm text-xs">
                  {practiceMode ? 'Normal' : 'Practice'}
                </span>
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <GDIconButton
                  ariaLabel="Resume Level"
                  onClick={handlePauseToggle}
                  imageSrc={EXTERNAL_ASSETS.buttons.play}
                  variant="green"
                  sizeClass="w-22 h-22 sm:w-26 sm:h-26"
                  fallbackIcon={<Play className="w-12 h-12 text-white fill-white ml-1" />}
                />
                <span className="gd-text-sm text-xs">Resume</span>
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <GDIconButton
                  ariaLabel={isPlaytest ? 'Return to Editor' : 'Exit to Menu'}
                  onClick={() => {
                    audioManager.stopMusic();
                    onExit();
                  }}
                  variant="red"
                  sizeClass="w-16 h-16 sm:w-20 sm:h-20"
                  fallbackIcon={<LogOut className="w-8 h-8 text-white stroke-[2.8]" />}
                />
                <span className="gd-text-sm text-xs">
                  {isPlaytest ? 'Editor' : 'Menu'}
                </span>
              </div>
            </div>

            {/* Quick Music / SFX / Restart Toggles */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label="Toggle Music"
                onClick={() => {
                  audioManager.playClick();
                  onUpdateSettings({
                    ...save.settings,
                    musicEnabled: !save.settings.musicEnabled,
                  });
                }}
                className={`gd-btn rounded-xl px-4 py-2 flex items-center gap-2 ${
                  save.settings.musicEnabled ? 'gd-btn-green' : 'gd-btn-red'
                }`}
              >
                <Music className="w-4 h-4 text-white" />
                <span className="gd-text-sm text-xs">
                  Music: {save.settings.musicEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                aria-label="Toggle Sound FX"
                onClick={() => {
                  audioManager.playClick();
                  onUpdateSettings({
                    ...save.settings,
                    sfxEnabled: !save.settings.sfxEnabled,
                  });
                }}
                className={`gd-btn rounded-xl px-4 py-2 flex items-center gap-2 ${
                  save.settings.sfxEnabled ? 'gd-btn-green' : 'gd-btn-red'
                }`}
              >
                {save.settings.sfxEnabled ? (
                  <Volume2 className="w-4 h-4 text-white" />
                ) : (
                  <VolumeX className="w-4 h-4 text-white" />
                )}
                <span className="gd-text-sm text-xs">
                  SFX: {save.settings.sfxEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                aria-label="Restart Level"
                onClick={() => {
                  audioManager.playClick();
                  handleRestartFull();
                }}
                className="gd-btn gd-btn-blue rounded-xl px-4 py-2 flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4 text-white" />
                <span className="gd-text-sm text-xs">Restart</span>
              </button>
            </div>
          </div>
        )}

        {/* LEVEL COMPLETE OVERLAY */}
        {completedSnapshot && (
          <div
            className="absolute inset-0 z-30 bg-black/75 flex items-center justify-center p-5"
            role="dialog"
            aria-modal="true"
            aria-label="Level Complete"
          >
            <div className="gd-panel rounded-2xl p-6 sm:p-8 max-w-md w-full text-center">
              <h2 className="gd-logo-text text-3xl sm:text-5xl mb-2 leading-tight">
                {completedSnapshot.isPractice ? 'PRACTICE COMPLETE!' : 'LEVEL COMPLETE!'}
              </h2>
              <div className="gd-text text-xl mb-5">{level.name}</div>

              <div className="gd-panel-inner rounded-xl p-4 mb-6 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs text-amber-100/80 font-aller">Attempts</div>
                  <div className="gd-text text-2xl tabular-nums">
                    {completedSnapshot.attempts}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-amber-100/80 font-aller">Jumps</div>
                  <div className="gd-text text-2xl tabular-nums">
                    {completedSnapshot.jumps}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-6">
                <GDIconButton
                  ariaLabel="Replay Level"
                  dataStart
                  onClick={handleRestartFull}
                  imageSrc={EXTERNAL_ASSETS.buttons.replay}
                  variant="green"
                  sizeClass="w-16 h-16"
                  fallbackIcon={<RotateCcw className="w-8 h-8 text-white stroke-[3]" />}
                />
                <GDIconButton
                  ariaLabel={isPlaytest ? 'Return to Editor' : 'Back to Levels'}
                  onClick={onExit}
                  variant="blue"
                  sizeClass="w-16 h-16"
                  fallbackIcon={<LogOut className="w-8 h-8 text-white stroke-[3]" />}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
