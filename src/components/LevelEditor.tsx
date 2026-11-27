import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  Hammer,
  MousePointer,
  Play,
  Plus,
  RotateCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BLOCK_PX,
  EXTERNAL_ASSETS,
  GROUND_Y_PX,
  OFFICIAL_TRACK_META,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from '../game/constants';
import { drawWorldObject } from '../game/assets';
import { computeLevelEndX, createBlankCustomLevel } from '../game/levels';
import { drawGD10Background, drawGD10Ground, hexToRgb } from '../game/renderer';
import type { LevelData, LevelObject, ObjectType, TrackKey } from '../game/types';
import { audioManager } from '../game/audio';
import { GDIconButton } from './GDButton';

/** Strictly Update 1.0 Editor Object Palette */
const PALETTE_1_0: Array<{ type: ObjectType; label: string; short: string; defaultColor?: string }> = [
  { type: 'block', label: 'Solid Block', short: 'Block' },
  { type: 'gridBlock', label: 'Grid Block', short: 'Grid' },
  { type: 'halfBlock', label: 'Half Slab', short: 'Slab' },
  { type: 'spike', label: 'Spike', short: 'Spike' },
  { type: 'halfSpike', label: 'Half Spike', short: 'H-Spike' },
  { type: 'yellowPad', label: 'Yellow Pad', short: 'Y-Pad' },
  { type: 'yellowOrb', label: 'Yellow Orb', short: 'Y-Orb' },
  { type: 'cubePortal', label: 'Cube Portal', short: 'Cube' },
  { type: 'shipPortal', label: 'Ship Portal', short: 'Ship' },
  { type: 'gravityNormal', label: 'Blue Gravity', short: 'Grav+' },
  { type: 'gravityInvert', label: 'Yellow Gravity', short: 'Grav-' },
  { type: 'bgColorTrigger', label: 'BG Color', short: 'BG Col', defaultColor: '#b50b7d' },
  { type: 'groundColorTrigger', label: 'Ground Color', short: 'G-Col', defaultColor: '#5c0440' },
];

const EDITOR_COLOR_PRESETS = [
  '#0047e0',
  '#c20a7b',
  '#2b19c9',
  '#c94300',
  '#008c3a',
  '#5600b8',
  '#0068d6',
  '#0c1026',
  '#002580',
  '#730448',
];

const TRACK_KEYS = Object.keys(OFFICIAL_TRACK_META) as TrackKey[];

interface EditorHubProps {
  customLevels: LevelData[];
  onCreateNew: () => void;
  onEditLevel: (level: LevelData) => void;
  onPlayLevel: (level: LevelData) => void;
  onDeleteLevel: (levelId: string) => void;
  onImportLevel: (level: LevelData) => void;
  onBack: () => void;
}

export const EditorHub: React.FC<EditorHubProps> = ({
  customLevels,
  onCreateNew,
  onEditLevel,
  onPlayLevel,
  onDeleteLevel,
  onImportLevel,
  onBack,
}) => {
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as LevelData;
        if (!parsed || typeof parsed.name !== 'string' || !Array.isArray(parsed.objects)) {
          throw new Error('Invalid level JSON format');
        }
        const imported: LevelData = {
          ...createBlankCustomLevel(parsed.name),
          ...parsed,
          id: `custom_${Date.now()}`,
          isCustom: true,
          endX: computeLevelEndX(parsed.objects),
        };
        setImportError(null);
        onImportLevel(imported);
      } catch {
        setImportError('Could not import file — please select a valid Geometry Dash 1.0 level JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden flex flex-col"
      style={{
        background: 'linear-gradient(180deg, #0b2669 0%, #1644a8 55%, #091d52 100%)',
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 shrink-0">
        <GDIconButton
          ariaLabel="Back to Main Menu"
          onClick={onBack}
          imageSrc={EXTERNAL_ASSETS.buttons.back}
          variant="green"
          sizeClass="w-13 h-13"
          fallbackIcon={<ArrowLeft className="w-7 h-7 text-white stroke-[3.5]" />}
        />
        <h1 className="gd-text-lg text-2xl sm:text-4xl">MY LEVELS (1.0 EDITOR)</h1>
        <div className="flex items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            aria-label="Import Level JSON"
            onClick={() => {
              audioManager.playClick();
              fileInputRef.current?.click();
            }}
            className="gd-btn gd-btn-blue rounded-xl px-3.5 py-2 flex items-center gap-2"
          >
            <Upload className="w-4 h-4 text-white" />
            <span className="gd-text-sm text-sm whitespace-nowrap">Import</span>
          </button>
          <button
            type="button"
            aria-label="Create New Level"
            onClick={() => {
              audioManager.playClick();
              onCreateNew();
            }}
            className="gd-btn gd-btn-green rounded-xl px-4 py-2 flex items-center gap-2"
          >
            <Plus className="w-5 h-5 text-white stroke-[3]" />
            <span className="gd-text-sm text-sm whitespace-nowrap">New Level</span>
          </button>
        </div>
      </div>

      {/* Custom Levels List */}
      <div className="flex-1 overflow-y-auto px-5 pb-6 max-w-4xl w-full mx-auto">
        {importError && (
          <div className="mb-3 rounded-xl bg-red-900/80 border-2 border-black px-4 py-2 text-sm text-white">
            {importError}
          </div>
        )}

        <div className="gd-panel rounded-2xl p-4">
          <div className="gd-panel-inner rounded-xl p-4 min-h-[340px] flex flex-col gap-3">
            {customLevels.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 gap-4">
                <Hammer className="w-14 h-14 text-amber-200/70" />
                <div>
                  <div className="gd-text text-2xl mb-1">No Custom Levels Yet</div>
                  <p className="text-sm text-amber-100/80 font-aller">
                    Build your own 1.0 courses with blocks, spikes, pads, orbs, portals, and color triggers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    onCreateNew();
                  }}
                  className="gd-btn gd-btn-green rounded-xl px-6 py-2.5 gd-text text-lg"
                >
                  Create First Level
                </button>
              </div>
            ) : (
              customLevels.map((lvl) => (
                <div
                  key={lvl.id}
                  className="flex flex-wrap items-center justify-between gap-3 bg-black/40 border-2 border-black/75 rounded-xl px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="gd-text text-xl truncate">{lvl.name}</div>
                    <div className="text-xs text-amber-100/80 font-aller mt-0.5">
                      {OFFICIAL_TRACK_META[lvl.trackKey].title} · {lvl.objects.length} objects
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Play ${lvl.name}`}
                      onClick={() => {
                        audioManager.playClick();
                        onPlayLevel(lvl);
                      }}
                      className="gd-btn gd-btn-green rounded-xl px-3.5 py-2 flex items-center gap-1.5"
                    >
                      <Play className="w-4 h-4 text-white fill-white" />
                      <span className="gd-text-sm text-xs">Play</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${lvl.name}`}
                      onClick={() => {
                        audioManager.playClick();
                        onEditLevel(lvl);
                      }}
                      className="gd-btn gd-btn-blue rounded-xl px-3.5 py-2 flex items-center gap-1.5"
                    >
                      <Hammer className="w-4 h-4 text-white" />
                      <span className="gd-text-sm text-xs">Edit</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${lvl.name}`}
                      onClick={() => {
                        audioManager.playClick();
                        onDeleteLevel(lvl.id);
                      }}
                      className="gd-btn gd-btn-red rounded-xl p-2"
                    >
                      <Trash2 className="w-4 h-4 text-white" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface LevelEditorProps {
  initialLevel: LevelData;
  onSave: (level: LevelData) => void;
  onPlaytest: (level: LevelData) => void;
  onBack: () => void;
}

export const LevelEditor: React.FC<LevelEditorProps> = ({
  initialLevel,
  onSave,
  onPlaytest,
  onBack,
}) => {
  const [level, setLevel] = useState<LevelData>(initialLevel);
  const [toolMode, setToolMode] = useState<'build' | 'edit'>('build');
  const [selectedPalette, setSelectedPalette] = useState<ObjectType>('block');
  const [selectedObjId, setSelectedObjId] = useState<string | null>(null);
  const [cameraX, setCameraX] = useState(14);
  const [cameraY, setCameraY] = useState(0);
  const [triggerColor, setTriggerColor] = useState('#b50b7d');
  const [savedNotice, setSavedNotice] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const levelRef = useRef(level);
  levelRef.current = level;
  const camRef = useRef({ x: cameraX, y: cameraY });
  camRef.current = { x: cameraX, y: cameraY };
  const selectedIdRef = useRef(selectedObjId);
  selectedIdRef.current = selectedObjId;

  const selectedObj = level.objects.find((o) => o.id === selectedObjId) ?? null;

  // Render Grid-Snapped 1.0 Editor Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgRgb = hexToRgb(level.initialBgColor);
    const groundRgb = hexToRgb(level.initialGroundColor);

    drawGD10Background(ctx, cameraX, bgRgb);

    // Draw crisp 1.0 editor grid lines
    const leftGridX = Math.floor(cameraX - 8);
    const rightGridX = Math.ceil(cameraX + VIEW_WIDTH / BLOCK_PX + 2);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;

    for (let gx = Math.max(0, leftGridX); gx <= rightGridX; gx++) {
      const sx = (gx - cameraX) * BLOCK_PX + 120;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, GROUND_Y_PX + cameraY * BLOCK_PX);
      ctx.stroke();
    }
    for (let gy = 0; gy <= 14; gy++) {
      const sy = GROUND_Y_PX - (gy - cameraY) * BLOCK_PX;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(VIEW_WIDTH, sy);
      ctx.stroke();
    }

    // Start line marker at X = 0
    const startSx = (0 - cameraX) * BLOCK_PX + 120;
    if (startSx >= 0 && startSx <= VIEW_WIDTH) {
      ctx.strokeStyle = '#9dff38';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(startSx, 0);
      ctx.lineTo(startSx, GROUND_Y_PX + cameraY * BLOCK_PX);
      ctx.stroke();
    }
    ctx.restore();

    // Draw all placed level objects
    for (const obj of level.objects) {
      const oxPx = (obj.x - cameraX) * BLOCK_PX + 120;
      if (oxPx < -BLOCK_PX * 2 || oxPx > VIEW_WIDTH + BLOCK_PX * 2) continue;
      const oyPx = GROUND_Y_PX - (obj.y + 1 - cameraY) * BLOCK_PX;
      drawWorldObject(
        ctx,
        obj.type,
        oxPx,
        oyPx,
        BLOCK_PX,
        obj.rotation ?? 0,
        0,
        true,
        obj.targetColor
      );

      // Highlight selected object in Edit mode
      if (obj.id === selectedObjId) {
        ctx.save();
        ctx.strokeStyle = '#38ff5a';
        ctx.lineWidth = 4;
        ctx.strokeRect(oxPx - 2, oyPx - 2, BLOCK_PX + 4, BLOCK_PX + 4);
        ctx.restore();
      }
    }

    // Draw Ground Plane
    drawGD10Ground(ctx, cameraX, groundRgb, GROUND_Y_PX + cameraY * BLOCK_PX);
  }, [level, cameraX, cameraY, selectedObjId]);

  // Keyboard panning & delete/rotate shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'SELECT') {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setCameraX((x) => x + 3);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setCameraX((x) => Math.max(0, x - 3));
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        setCameraY((y) => Math.min(6, y + 1));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setCameraY((y) => Math.max(0, y - 1));
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIdRef.current) {
        deleteSelected();
      } else if (e.key === 'q' || e.key === 'e') {
        if (selectedIdRef.current) rotateSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const updateObjects = (nextObjects: LevelObject[]) => {
    setLevel((prev) => ({
      ...prev,
      objects: nextObjects,
      endX: computeLevelEndX(nextObjects),
      updatedAt: Date.now(),
    }));
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const vy = ((e.clientY - rect.top) / rect.height) * VIEW_HEIGHT;

    const gx = Math.floor((vx - 120) / BLOCK_PX + cameraX);
    const gy = Math.floor((GROUND_Y_PX - vy) / BLOCK_PX + cameraY);

    if (gx < 0 || gy < 0 || gy > 12) return;

    if (toolMode === 'build') {
      // Prevent placing directly on spawn point (x < 4)
      if (gx < 4) return;
      const existing = level.objects.find((o) => Math.round(o.x) === gx && Math.round(o.y) === gy);
      if (existing) {
        // Clicking an occupied cell in Build selects it for convenience
        setSelectedObjId(existing.id);
        return;
      }
      const newObj: LevelObject = {
        id: `ed_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: selectedPalette,
        x: gx,
        y: gy,
        rotation: 0,
        ...(selectedPalette === 'bgColorTrigger' || selectedPalette === 'groundColorTrigger'
          ? { targetColor: triggerColor, duration: 0.6 }
          : {}),
      };
      audioManager.playClick();
      updateObjects([...level.objects, newObj]);
      setSelectedObjId(newObj.id);
    } else {
      // Edit mode: pick clicked object
      const hit = level.objects.find(
        (o) => gx >= Math.floor(o.x) && gx <= Math.floor(o.x) && gy >= Math.floor(o.y) && gy <= Math.floor(o.y)
      );
      setSelectedObjId(hit ? hit.id : null);
    }
  };

  const moveSelected = (dx: number, dy: number) => {
    if (!selectedObjId) return;
    audioManager.playClick();
    updateObjects(
      level.objects.map((o) =>
        o.id === selectedObjId
          ? { ...o, x: Math.max(4, o.x + dx), y: Math.max(0, Math.min(12, o.y + dy)) }
          : o
      )
    );
  };

  const rotateSelected = () => {
    if (!selectedObjId) return;
    audioManager.playClick();
    updateObjects(
      level.objects.map((o) =>
        o.id === selectedObjId ? { ...o, rotation: ((o.rotation ?? 0) + 90) % 360 } : o
      )
    );
  };

  const deleteSelected = () => {
    if (!selectedObjId) return;
    audioManager.playClick();
    updateObjects(level.objects.filter((o) => o.id !== selectedObjId));
    setSelectedObjId(null);
  };

  const handleSave = () => {
    const finalized: LevelData = {
      ...level,
      endX: computeLevelEndX(level.objects),
      updatedAt: Date.now(),
    };
    setLevel(finalized);
    onSave(finalized);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1400);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(level, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${level.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'gd-level'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative w-full h-full bg-[#090d1f] flex flex-col overflow-hidden">
      {/* Top Compact Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#161c36] border-b-[3px] border-black shrink-0">
        <div className="flex items-center gap-2">
          <GDIconButton
            ariaLabel="Back to My Levels"
            onClick={() => {
              handleSave();
              onBack();
            }}
            imageSrc={EXTERNAL_ASSETS.buttons.back}
            variant="green"
            sizeClass="w-10 h-10"
            fallbackIcon={<ArrowLeft className="w-5 h-5 text-white stroke-[3]" />}
          />

          <input
            type="text"
            aria-label="Level Name"
            value={level.name}
            maxLength={24}
            onChange={(e) => setLevel((p) => ({ ...p, name: e.target.value }))}
            className="bg-black/60 border-2 border-black rounded-lg px-2.5 py-1 text-white font-pusab text-sm w-36 sm:w-44 focus:outline-2 focus:outline-yellow-300"
          />

          <select
            aria-label="Level Soundtrack"
            value={level.trackKey}
            onChange={(e) => {
              const tk = e.target.value as TrackKey;
              setLevel((p) => ({
                ...p,
                trackKey: tk,
                artist: OFFICIAL_TRACK_META[tk].artist,
              }));
            }}
            className="bg-black/60 border-2 border-black rounded-lg px-2 py-1 text-xs text-white font-aller"
          >
            {TRACK_KEYS.map((tk) => (
              <option key={tk} value={tk}>
                {OFFICIAL_TRACK_META[tk].title}
              </option>
            ))}
          </select>

          <label className="hidden md:flex items-center gap-1 text-xs text-white/90">
            BG
            <input
              type="color"
              aria-label="Initial Background Color"
              value={level.initialBgColor}
              onChange={(e) => setLevel((p) => ({ ...p, initialBgColor: e.target.value }))}
              className="w-7 h-7 rounded border-2 border-black bg-transparent cursor-pointer"
            />
          </label>
          <label className="hidden md:flex items-center gap-1 text-xs text-white/90">
            GRD
            <input
              type="color"
              aria-label="Initial Ground Color"
              value={level.initialGroundColor}
              onChange={(e) => setLevel((p) => ({ ...p, initialGroundColor: e.target.value }))}
              className="w-7 h-7 rounded border-2 border-black bg-transparent cursor-pointer"
            />
          </label>
        </div>

        {/* Right Actions: Pan, Save, Export, Playtest */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-black/40 rounded-lg px-2 py-1 border border-white/15">
            <button
              type="button"
              aria-label="Scroll Editor Left"
              onClick={() => setCameraX((x) => Math.max(0, x - 6))}
              className="p-1 text-white hover:text-yellow-300 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono tabular-nums text-white/90 px-1">
              X:{cameraX}
            </span>
            <button
              type="button"
              aria-label="Scroll Editor Right"
              onClick={() => setCameraX((x) => x + 6)}
              className="p-1 text-white hover:text-yellow-300 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            aria-label="Save Level"
            onClick={() => {
              audioManager.playClick();
              handleSave();
            }}
            className="gd-btn gd-btn-blue rounded-xl px-3 py-1.5 flex items-center gap-1.5"
          >
            <Save className="w-4 h-4 text-white" />
            <span className="gd-text-sm text-xs whitespace-nowrap">
              {savedNotice ? 'Saved!' : 'Save'}
            </span>
          </button>

          <button
            type="button"
            aria-label="Export Level JSON"
            onClick={() => {
              audioManager.playClick();
              handleExportJson();
            }}
            className="gd-btn gd-btn-yellow rounded-xl px-2.5 py-1.5 hidden sm:flex items-center gap-1"
          >
            <Download className="w-4 h-4 text-white" />
            <span className="gd-text-sm text-xs">JSON</span>
          </button>

          <button
            type="button"
            aria-label="Playtest Level"
            onClick={() => {
              audioManager.playClick();
              const ready = { ...level, endX: computeLevelEndX(level.objects) };
              onSave(ready);
              onPlaytest(ready);
            }}
            className="gd-btn gd-btn-green rounded-xl px-3.5 py-1.5 flex items-center gap-1.5"
          >
            <Play className="w-4 h-4 text-white fill-white" />
            <span className="gd-text-sm text-xs whitespace-nowrap">Playtest</span>
          </button>
        </div>
      </div>

      {/* Main Grid Viewport Canvas */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center bg-black overflow-hidden">
        <canvas
          ref={canvasRef}
          width={VIEW_WIDTH}
          height={VIEW_HEIGHT}
          data-testid="editor-canvas"
          onClick={handleCanvasClick}
          className="w-full h-full object-contain cursor-crosshair"
        />
      </div>

      {/* Bottom Unified 1.0 Editor Dock (Build / Edit Mode + Strictly 1.0 Object Palette) */}
      <div className="bg-[#161c36] border-t-[3px] border-black px-3 py-2.5 shrink-0 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Build vs Edit Mode Tabs */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={toolMode === 'build'}
              onClick={() => {
                audioManager.playClick();
                setToolMode('build');
              }}
              className={`gd-btn rounded-xl px-3.5 py-1.5 flex items-center gap-1.5 ${
                toolMode === 'build' ? 'gd-btn-green' : 'gd-btn-blue opacity-75'
              }`}
            >
              <Hammer className="w-4 h-4 text-white" />
              <span className="gd-text-sm text-xs">Build</span>
            </button>
            <button
              type="button"
              aria-pressed={toolMode === 'edit'}
              onClick={() => {
                audioManager.playClick();
                setToolMode('edit');
              }}
              className={`gd-btn rounded-xl px-3.5 py-1.5 flex items-center gap-1.5 ${
                toolMode === 'edit' ? 'gd-btn-yellow' : 'gd-btn-blue opacity-75'
              }`}
            >
              <MousePointer className="w-4 h-4 text-white" />
              <span className="gd-text-sm text-xs">Edit</span>
            </button>
          </div>

          {/* Contextual Edit Controls (Move / Rotate / Delete) OR Color Trigger Picker */}
          {toolMode === 'edit' ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-white/80 mr-1">
                {selectedObj ? `Selected: ${selectedObj.type}` : 'Click an object to edit'}
              </span>
              <button
                type="button"
                aria-label="Move Left"
                disabled={!selectedObj}
                onClick={() => moveSelected(-1, 0)}
                className="gd-btn gd-btn-blue rounded-lg p-1.5 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4 text-white" />
              </button>
              <button
                type="button"
                aria-label="Move Right"
                disabled={!selectedObj}
                onClick={() => moveSelected(1, 0)}
                className="gd-btn gd-btn-blue rounded-lg p-1.5 disabled:opacity-40"
              >
                <ArrowRight className="w-4 h-4 text-white" />
              </button>
              <button
                type="button"
                aria-label="Move Up"
                disabled={!selectedObj}
                onClick={() => moveSelected(0, 1)}
                className="gd-btn gd-btn-blue rounded-lg p-1.5 disabled:opacity-40"
              >
                <ArrowUp className="w-4 h-4 text-white" />
              </button>
              <button
                type="button"
                aria-label="Move Down"
                disabled={!selectedObj}
                onClick={() => moveSelected(0, -1)}
                className="gd-btn gd-btn-blue rounded-lg p-1.5 disabled:opacity-40"
              >
                <ArrowDown className="w-4 h-4 text-white" />
              </button>
              <button
                type="button"
                aria-label="Rotate Object 90 Degrees"
                disabled={!selectedObj}
                onClick={rotateSelected}
                className="gd-btn gd-btn-yellow rounded-lg px-2.5 py-1.5 flex items-center gap-1 disabled:opacity-40"
              >
                <RotateCw className="w-4 h-4 text-white" />
                <span className="gd-text-sm text-xs">Rotate</span>
              </button>
              <button
                type="button"
                aria-label="Delete Selected Object"
                disabled={!selectedObj}
                onClick={deleteSelected}
                className="gd-btn gd-btn-red rounded-lg px-2.5 py-1.5 flex items-center gap-1 disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4 text-white" />
                <span className="gd-text-sm text-xs">Delete</span>
              </button>
            </div>
          ) : (selectedPalette === 'bgColorTrigger' || selectedPalette === 'groundColorTrigger') ? (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-amber-200 font-aller">Trigger Color:</span>
              {EDITOR_COLOR_PRESETS.slice(0, 6).map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Set trigger color ${hex}`}
                  onClick={() => setTriggerColor(hex)}
                  className={`w-6 h-6 rounded border-2 cursor-pointer ${
                    triggerColor === hex ? 'border-white scale-110' : 'border-black'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          ) : (
            <span className="text-xs text-white/75 font-aller">
              Click grid to place · Arrows/WASD to scroll · {level.objects.length} objects
            </span>
          )}
        </div>

        {/* Strictly 1.0 Object Palette Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {PALETTE_1_0.map((item) => {
            const active = toolMode === 'build' && selectedPalette === item.type;
            return (
              <button
                key={item.type}
                type="button"
                aria-label={`Select ${item.label}`}
                aria-pressed={active}
                onClick={() => {
                  audioManager.playClick();
                  setToolMode('build');
                  setSelectedPalette(item.type);
                }}
                className={`shrink-0 rounded-xl px-3 py-1.5 border-[2.5px] cursor-pointer transition-transform hover:scale-104 active:scale-95 ${
                  active
                    ? 'bg-lime-500/35 border-yellow-300 text-white shadow-[0_2px_0_#000]'
                    : 'bg-black/45 border-black text-white/90 hover:bg-black/65'
                }`}
              >
                <span className="gd-text-sm text-xs whitespace-nowrap">{item.short}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
