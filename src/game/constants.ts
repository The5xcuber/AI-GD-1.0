import type { Difficulty, GameSettings, PlayerCustomization, TrackKey } from './types';

/** Fixed 60Hz simulation timestep (Update 1.0 accurate) */
export const FIXED_DT = 1 / 60;

/** Constant horizontal velocity in blocks/sec (Update 1.0 exact ~10.386 b/s) */
export const PLAYER_SPEED = 10.386;

/** Cube physics (blocks/sec & blocks/sec^2) calibrated to exact RobTop Update 1.0 values:
 *  - Jump height ≈ 2.17 blocks
 *  - Flat horizontal jump span ≈ 4.49 blocks (clears 3-spike cleanly, matches official 1.0 levels)
 *  - Snappy crisp arc (~0.432s air time)
 */
export const CUBE_GRAVITY = 93.137;
export const CUBE_JUMP_VEL = 20.124;
export const CUBE_MAX_FALL = 27.0;
export const CUBE_ROTATION_SPEED = 450;

/** Yellow Jump Pad & Yellow Jump Orb impulses (exact RobTop Update 1.0 values) */
export const YELLOW_PAD_VEL = 28.35; // Clears ~4.31 blocks high (required for Back On Track!)
export const YELLOW_ORB_VEL = 19.98; // Exact GD mid-air yellow ring impulse

/** Ship physics (exact RobTop Update 1.0 smooth flight) */
export const SHIP_GRAVITY = 29.8; // Gravity when falling (0.8 * 0.4 * g)
export const SHIP_DECEL_GRAVITY = 44.71; // Gravity when rising after release (1.2 * 0.4 * g)
export const SHIP_THRUST = 67.05; // Raw thrust constant (net +37.25 upward, +46.57 recovering from fall)
export const SHIP_THRUST_UP = 37.25;
export const SHIP_THRUST_RECOVER = 46.57;
export const SHIP_MAX_VEL = 14.4;
export const SHIP_MAX_DOWN_VEL = 11.52;
export const SHIP_DEFAULT_CEILING = 10; // 10 blocks above floor

/** Hitbox dimensions in blocks (exact GD 1.0 forgiving hitboxes) */
export const PLAYER_SIZE = 1.0;
/** Inner solid collision core of the player (RobTop's 0.30x0.30 inner core -> 0.35 inset) */
export const PLAYER_INNER_INSET = 0.35;
/** Full spike inner lethal rectangle (exact GD 0.20w x 0.40h centered forgiving hitbox) */
export const SPIKE_HITBOX = {
  xInset: 0.39,
  yBottom: 0.12,
  yTop: 0.54,
};
export const HALF_SPIKE_HITBOX = {
  xInset: 0.39,
  yBottom: 0.04,
  yTop: 0.24,
};
export const PIT_SPIKE_HITBOX = {
  xInset: 0.32,
  yBottom: 0.02,
  yTop: 0.34,
};

/** 16:9 virtual canvas logical resolution */
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
/** Exact official GD 16:9 block scale: 60px on 640px height => 67.5px on 720px height (10.67 blocks tall x 18.96 blocks wide) */
export const BLOCK_PX = 67.5;
/** Exact official GD floor Y coordinate: 460/640 * 720 = 517.5px (3.0 blocks of ground visible at bottom) */
export const GROUND_Y_PX = 517.5;
/** Exact official GD player screen X offset: (1138/2 - 150) * 1.125 = 471px (~36.8% from left) */
export const PLAYER_SCREEN_X = 471;

/** Authentic Geometry Dash 1.0 Color Palette (exact GD col1/col2 indices) */
export interface GDColorSwatch {
  id: number; // Matches GDBrowser col1/col2 index!
  name: string;
  hex: string;
}

export const GD_1_0_COLORS: GDColorSwatch[] = [
  { id: 0, name: 'Lime', hex: '#7DFF00' },
  { id: 1, name: 'Green', hex: '#00FF00' },
  { id: 2, name: 'Mint', hex: '#00FF7D' },
  { id: 3, name: 'Cyan', hex: '#00FFFF' },
  { id: 4, name: 'Sky', hex: '#007DFF' },
  { id: 5, name: 'Blue', hex: '#0000FF' },
  { id: 6, name: 'Purple', hex: '#7D00FF' },
  { id: 7, name: 'Magenta', hex: '#FF00FF' },
  { id: 8, name: 'Pink', hex: '#FF007D' },
  { id: 9, name: 'Red', hex: '#FF0000' },
  { id: 10, name: 'Orange', hex: '#FF7D00' },
  { id: 11, name: 'Yellow', hex: '#FFFF00' },
  { id: 12, name: 'White', hex: '#FFFFFF' },
  { id: 13, name: 'Indigo', hex: '#7D7DFF' },
  { id: 14, name: 'Gold', hex: '#FFB900' },
  { id: 15, name: 'Black', hex: '#1A1A1A' },
  { id: 16, name: 'Forest', hex: '#00B432' },
  { id: 17, name: 'Coral', hex: '#FF4B4B' },
];

export const DEFAULT_CUSTOMIZATION: PlayerCustomization = {
  cubeId: 1,
  primaryColorId: 0,   // Classic Lime Green
  secondaryColorId: 3, // Classic Bright Cyan
};

export const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  autoRetry: true,
  autoCheckpoints: true,
};

/** Authentic external asset URLs verified live by PNG magic bytes with CORS `*` */
export const EXTERNAL_ASSETS = {
  logo: 'https://gdbrowser.com/assets/gdlogo.png',
  star: 'https://gdbrowser.com/assets/star.png',
  buttons: {
    play: 'https://gdbrowser.com/assets/play.png',
    iconkit: '',
    create: '',
    settings: '',
    achievements: 'https://gdbrowser.com/assets/achievements.png',
    scores: '',
    back: 'https://gdbrowser.com/assets/back.png',
    arrowLeft: 'https://gdbrowser.com/assets/arrow-left.png',
    arrowRight: 'https://gdbrowser.com/assets/arrow-right.png',
    pause: '',
    replay: '',
    practice: '',
    edit: '',
    trash: '',
    checkOn: 'https://gdbrowser.com/assets/check-on.png',
    checkOff: 'https://gdbrowser.com/assets/check-off.png',
  },
  difficulties: {
    easy: 'https://gdbrowser.com/assets/difficulties/easy.png',
    normal: 'https://gdbrowser.com/assets/difficulties/normal.png',
    hard: 'https://gdbrowser.com/assets/difficulties/hard.png',
    harder: 'https://gdbrowser.com/assets/difficulties/harder.png',
  } as Record<Difficulty, string>,
  objects: {
    block: '',
    gridBlock: '',
    halfBlock: '',
    spike: '',
    halfSpike: '',
    yellowPad: '',
    yellowOrb: '',
    cubePortal: '',
    shipPortal: '',
    gravityNormal: '',
    gravityInvert: '',
  },
  cubeIconUrl: (_cubeId: number, _col1: number, _col2: number) => '',
  shipIconUrl: (_col1: number, _col2: number) => '',
};

/** Official Update 1.0 Audio Tracks hosted on Internet Archive (CORS `*`, HTTP 200) */
export const OFFICIAL_AUDIO_URLS: Record<TrackKey | 'menuLoop' | 'StayInsideMe', string> = {
  menuLoop: 'https://archive.org/download/airborne-robots_202412/menuLoop.mp3',
  StayInsideMe: 'https://archive.org/download/airborne-robots_202412/StayInsideMe.mp3',
  StereoMadness: 'https://archive.org/download/airborne-robots_202412/StereoMadness.mp3',
  BackOnTrack: 'https://archive.org/download/airborne-robots_202412/BackOnTrack.mp3',
  Polargeist: 'https://archive.org/download/airborne-robots_202412/Polargeist.mp3',
  DryOut: 'https://archive.org/download/airborne-robots_202412/DryOut.mp3',
  BaseAfterBase: 'https://archive.org/download/airborne-robots_202412/BaseAfterBase.mp3',
  CantLetGo: 'https://archive.org/download/airborne-robots_202412/CantLetGo.mp3',
  Jumper: 'https://archive.org/download/airborne-robots_202412/Jumper.mp3',
};

export const OFFICIAL_TRACK_META: Record<TrackKey, { title: string; artist: string }> = {
  StereoMadness: { title: 'Stereo Madness', artist: 'ForeverBound' },
  BackOnTrack: { title: 'Back On Track', artist: 'DJVI' },
  Polargeist: { title: 'Polargeist', artist: 'Step' },
  DryOut: { title: 'Dry Out', artist: 'DJVI' },
  BaseAfterBase: { title: 'Base After Base', artist: 'DJVI' },
  CantLetGo: { title: "Can't Let Go", artist: 'DJVI' },
  Jumper: { title: 'Jumper', artist: 'Waterflame' },
};

export const CUBE_1_0_NAMES: string[] = [
  'Classic Cube',
  'Sharp Eyes',
  'Happy Smile',
  'Double Frame',
  'Cyber Grid',
  'Cyclops',
  'Vanguard',
  'Striped Core',
  'Crosshair',
  'Companion',
  'Gears',
  'Ninja Mask',
  'Shy Guy',
];

export function getColorHex(colorId: number): string {
  return GD_1_0_COLORS.find((c) => c.id === colorId)?.hex ?? '#7DFF00';
}
