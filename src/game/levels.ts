import officialRaw from './officialLevelsData.json';
import type { Difficulty, LevelData, LevelObject, ObjectType, TrackKey } from './types';

type RawTuple =
  | [string, number, number]
  | [string, number, number, number, number, number]
  | [string, number, number, string, number];

interface RawOfficialLevel {
  num: number;
  id: string;
  name: string;
  difficulty: Difficulty;
  stars: number;
  trackKey: TrackKey;
  artist: string;
  initialBgColor: string;
  initialGroundColor: string;
  endX: number;
  objects: RawTuple[];
}

const CODE_TO_TYPE: Record<string, ObjectType> = {
  b: 'block',
  g: 'gridBlock',
  gc: 'gridCorner',
  gp: 'gridPillarCap',
  fb: 'fakeBlock',
  gs: 'gridSideWall',
  gf: 'gridFill',
  s: 'spike',
  ps: 'pitSpike',
  gn: 'gravityNormal',
  gi: 'gravityInvert',
  cp: 'cubePortal',
  sp: 'shipPortal',
  r1: 'pulseRodTall',
  r2: 'pulseRodMed',
  r3: 'pulseRodShort',
  d1: 'decoSpikeLg',
  d2: 'decoSpikeMd',
  d3: 'decoSpikeSm',
  d4: 'decoSpikeXs',
  bg: 'bgColorTrigger',
  gr: 'groundColorTrigger',
  yp: 'yellowPad',
  yo: 'yellowOrb',
  hs: 'halfSpike',
  hb: 'halfBlock',
  ch: 'chain',
};

function decodeOfficialLevel(raw: RawOfficialLevel): LevelData {
  const objects: LevelObject[] = [];
  for (let i = 0; i < raw.objects.length; i++) {
    const t = raw.objects[i];
    const code = t[0];
    const type = CODE_TO_TYPE[code];
    if (!type) continue;

    if (code === 'bg' || code === 'gr') {
      const colorTuple = t as [string, number, number, string, number];
      objects.push({
        id: `${raw.id}_${i}`,
        type,
        x: colorTuple[1],
        y: colorTuple[2],
        targetColor: colorTuple[3],
        duration: colorTuple[4],
      });
    } else if (t.length >= 6) {
      const fullTuple = t as [string, number, number, number, number, number];
      objects.push({
        id: `${raw.id}_${i}`,
        type,
        x: fullTuple[1],
        y: fullTuple[2],
        rotation: fullTuple[3] || 0,
        flipX: fullTuple[4] === 1,
        flipY: fullTuple[5] === 1,
      });
    } else {
      objects.push({
        id: `${raw.id}_${i}`,
        type,
        x: t[1],
        y: t[2],
        rotation: 0,
      });
    }
  }

  return {
    id: raw.id,
    name: raw.name,
    difficulty: raw.difficulty,
    stars: raw.stars,
    trackKey: raw.trackKey,
    artist: raw.artist,
    initialBgColor: raw.initialBgColor,
    initialGroundColor: raw.initialGroundColor,
    endX: raw.endX,
    objects,
  };
}

/** All 7 exact official Update 1.0 main levels (Stereo Madness through Jumper) */
export const OFFICIAL_1_0_LEVELS: LevelData[] = (
  officialRaw as unknown as RawOfficialLevel[]
).map(decodeOfficialLevel);

export function createBlankCustomLevel(name = 'My Level'): LevelData {
  return {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    difficulty: 'normal',
    stars: 0,
    trackKey: 'StereoMadness',
    artist: 'ForeverBound',
    initialBgColor: '#283eff',
    initialGroundColor: '#0013c8',
    endX: 120,
    objects: [
      { id: 'starter_1', type: 'spike', x: 20, y: 0, rotation: 0 },
      { id: 'starter_2', type: 'block', x: 28, y: 0, rotation: 0 },
      { id: 'starter_3', type: 'block', x: 29, y: 0, rotation: 0 },
      { id: 'starter_4', type: 'spike', x: 30, y: 0, rotation: 0 },
      { id: 'starter_5', type: 'yellowPad', x: 38, y: 0, rotation: 0 },
      { id: 'starter_6', type: 'spike', x: 39, y: 0, rotation: 0 },
      { id: 'starter_7', type: 'spike', x: 40, y: 0, rotation: 0 },
      { id: 'starter_8', type: 'spike', x: 41, y: 0, rotation: 0 },
    ],
    isCustom: true,
    updatedAt: Date.now(),
  };
}

/** Auto-compute endX for custom levels based on farthest placed object */
export function computeLevelEndX(objects: LevelObject[]): number {
  let maxX = 80;
  for (const obj of objects) {
    if (obj.x + 18 > maxX) maxX = obj.x + 18;
  }
  return Math.ceil(maxX);
}
