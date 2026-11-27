export type AppScreen =
  | 'menu'
  | 'levelSelect'
  | 'iconKit'
  | 'playing'
  | 'editorHub'
  | 'editor';

export type GameMode = 'cube' | 'ship';
export type GravityDir = 1 | -1; // 1 = normal (down), -1 = inverted (up)

export type Difficulty = 'easy' | 'normal' | 'hard' | 'harder';

/** Strictly Update 1.0 objects only — no ball, UFO, wave, slopes, speed portals, or coins */
export type ObjectType =
  | 'block'           // Classic 1.0 solid bordered block (ID 1)
  | 'gridBlock'       // Classic 1.0 top-bordered grid block (ID 2)
  | 'gridCorner'      // Classic 1.0 corner-bordered grid block (ID 3)
  | 'gridPillarCap'   // Classic 1.0 U-bordered pillar cap block (ID 4)
  | 'gridSideWall'    // Classic 1.0 left/right-bordered pillar wall (ID 6)
  | 'gridFill'        // Classic 1.0 solid black interior block (ID 7)
  | 'halfBlock'       // Top-half platform slab (ID 40)
  | 'spike'           // Standard full triangle spike (ID 8)
  | 'halfSpike'       // Short half-height spike (ID 39)
  | 'pitSpike'        // Multi-tooth ground pit spikes (ID 9)
  | 'yellowPad'       // Automatic high bounce pad (ID 35)
  | 'yellowOrb'       // Mid-air jump ring on fresh press (ID 36)
  | 'cubePortal'      // Green Cube gamemode portal (ID 12)
  | 'shipPortal'      // Pink Ship gamemode portal (ID 13)
  | 'gravityNormal'   // Blue normal gravity portal (ID 10)
  | 'gravityInvert'   // Yellow upside-down gravity portal (ID 11)
  | 'bgColorTrigger'  // Smooth background color transition trigger (ID 29)
  | 'groundColorTrigger' // Smooth ground color transition trigger (ID 30)
  | 'fakeBlock'       // Non-solid interior/fake block decoration (ID 5)
  | 'pulseRodTall'    // Music pulse rod tall (ID 15)
  | 'pulseRodMed'     // Music pulse rod medium (ID 16)
  | 'pulseRodShort'   // Music pulse rod short (ID 17)
  | 'decoSpikeLg'     // Decorative background spike cluster large (ID 18)
  | 'decoSpikeMd'     // Decorative background spike cluster medium (ID 19)
  | 'decoSpikeSm'     // Decorative background spike cluster small (ID 20)
  | 'decoSpikeXs'     // Decorative background spike cluster tiny (ID 21)
  | 'chain';          // Hanging decorative chain link (ID 41)

export interface LevelObject {
  id: string;
  type: ObjectType;
  /** Grid X position in blocks (bottom-left of 1x1 cell, 1 block = 30 GD units) */
  x: number;
  /** Grid Y position in blocks (0 = resting on floor, positive = upward) */
  y: number;
  /** Rotation in degrees clockwise (0, 90, 180, 270) */
  rotation?: number;
  /** Horizontal sprite/hitbox flip */
  flipX?: boolean;
  /** Vertical sprite/hitbox flip */
  flipY?: boolean;
  /** Target color for color triggers (hex string like '#8c00ff') */
  targetColor?: string;
  /** Transition duration in seconds for color triggers */
  duration?: number;
}

export interface OfficialTrackId {
  id:
    | 'StereoMadness'
    | 'BackOnTrack'
    | 'Polargeist'
    | 'DryOut'
    | 'BaseAfterBase'
    | 'CantLetGo'
    | 'Jumper';
}

export type TrackKey = OfficialTrackId['id'];

export interface LevelData {
  id: string;
  name: string;
  difficulty: Difficulty;
  stars: number;
  trackKey: TrackKey;
  artist: string;
  initialBgColor: string;
  initialGroundColor: string;
  /** Length of the level in blocks (end wall sits at endX) */
  endX: number;
  objects: LevelObject[];
  isCustom?: boolean;
  updatedAt?: number;
}

export interface PlayerState {
  x: number;          // Horizontal position in blocks
  y: number;          // Bottom-left Y in blocks (0 = floor)
  vx: number;         // Blocks per second (~10.386)
  vy: number;         // Vertical velocity in blocks/sec (positive = up)
  rotation: number;   // Visual rotation in degrees (clockwise positive)
  mode: GameMode;
  gravity: GravityDir;
  onGround: boolean;
  dead: boolean;
  completed: boolean;
  /** Current ship floor in blocks when in ship mode (0 for ground-level ship) */
  shipFloorY: number;
  /** Current ship ceiling in blocks when in ship mode (shipFloorY + 10) */
  shipCeilingY: number;
  /** Set of object IDs already triggered (orbs, pads, portals, color triggers) */
  triggeredIds: Set<string>;
  /** Squash/stretch visual helper (kept subtle for crisp 1.0 feel) */
  trailTimer: number;
}

export interface Checkpoint {
  x: number;
  y: number;
  vy: number;
  rotation: number;
  mode: GameMode;
  gravity: GravityDir;
  shipFloorY: number;
  shipCeilingY: number;
  bgColor: string;
  groundColor: string;
  musicTime: number;
}

export interface InputState {
  held: boolean;
  /** True only on the tick when input transitioned from up -> down; consumed on use */
  justPressed: boolean;
  /** Tracks whether the current hold originated from a fresh press in mid-air (for orbs) */
  orbBuffered: boolean;
}

export interface SimEvent {
  type:
    | 'jump'
    | 'pad'
    | 'orb'
    | 'portal'
    | 'death'
    | 'complete'
    | 'bgColor'
    | 'groundColor'
    | 'land';
  x: number;
  y: number;
  color?: string;
  duration?: number;
}

export interface PlayerCustomization {
  cubeId: number;        // 1..13 (original 1.0 roster)
  primaryColorId: number;
  secondaryColorId: number;
}

export interface LevelProgress {
  normalBest: number;    // 0..100
  practiceBest: number;  // 0..100
  attempts: number;
  jumps: number;
  completedNormal: boolean;
  completedPractice: boolean;
}

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  autoRetry: boolean;
  autoCheckpoints: boolean;
}

export interface SaveData {
  customization: PlayerCustomization;
  settings: GameSettings;
  progress: Record<string, LevelProgress>;
  totalAttempts: number;
  totalJumps: number;
  customLevels: LevelData[];
}
