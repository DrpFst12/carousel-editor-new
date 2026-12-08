import React, {useMemo, useState} from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bold,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Film,
  Group,
  Italic,
  Lock,
  Pause,
  Play,
  SlidersHorizontal,
  Strikethrough,
  Layers as LayersIcon,
  Trash2,
  Underline,
  Ungroup,
  Unlock,
  Wrench,
} from 'lucide-react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CarouselProject,
  ElementBlendMode,
  ImageMaskType,
  ImageTreatmentType,
  SceneElement,
  SlideScene,
} from '../types/scene';
import {BUILTIN_FONTS} from '../engine/fontRegistry';
import {isGifSource} from '../engine/gifEngine';
import {validateSlide} from '../engine/validationEngine';

interface RightInspectorProps {
  project: CarouselProject;
  slide: SlideScene;
  selectedIds: string[];
  onSelectIds: (ids: string[]) => void;
  onUpdateElements: (
    updater: (elements: SceneElement[]) => SceneElement[],
    commitHistory?: boolean,
  ) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onAutoFixSlide: () => void;
  onSplitSlide: () => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  project,
  slide,
  selectedIds,
  onSelectIds,
  onUpdateElements,
  onDuplicateSelected,
  onDeleteSelected,
  onAutoFixSlide,
  onSplitSlide,
}) => {
  const [tab, setTab] = useState<'inspect' | 'layers'>('inspect');

  const selectedElements = useMemo(
    () => slide.elements.filter((e) => selectedIds.includes(e.id)),
    [slide.elements, selectedIds],
  );
  const primary = selectedElements[0];

  const validation = useMemo(
    () => validateSlide(slide, project.customFonts),
    [slide, project.customFonts],
  );

  const allFonts = [...project.customFonts, ...BUILTIN_FONTS];

  const patchSelected = (
    patchFn: (el: SceneElement) => SceneElement,
    commitHistory = true,
  ) => {
    onUpdateElements(
      (els) => els.map((el) => (selectedIds.includes(el.id) ? patchFn(el) : el)),
      commitHistory,
    );
  };

  const alignSelected = (edge: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom') => {
    if (!selectedElements.length) return;
    const minX = slide.grid.marginLeft;
    const maxX = CANVAS_WIDTH - slide.grid.marginRight;
    const minY = slide.grid.marginTop;
    const maxY = CANVAS_HEIGHT - slide.grid.marginBottom;

    patchSelected((el) => {
      if (el.lockedPosition) return el;
      switch (edge) {
        case 'left':
          return {...el, x: minX};
        case 'center-h':
          return {...el, x: Math.round((CANVAS_WIDTH - el.width) / 2)};
        case 'right':
          return {...el, x: Math.round(maxX - el.width)};
        case 'top':
          return {...el, y: minY};
        case 'center-v':
          return {...el, y: Math.round((CANVAS_HEIGHT - el.height) / 2)};
        case 'bottom':
          return {...el, y: Math.round(maxY - el.height)};
      }
    });
  };

  const distributeSelected = (axis: 'h' | 'v') => {
    if (selectedElements.length < 3) return;
    const sorted = [...selectedElements].sort((a, b) => (axis === 'h' ? a.x - b.x : a.y - b.y));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const positions = new Map<string, number>();

    if (axis === 'h') {
      const totalSpan = last.x - first.x;
      const step = totalSpan / (sorted.length - 1);
      sorted.forEach((el, i) => positions.set(el.id, Math.round(first.x + step * i)));
    } else {
      const totalSpan = last.y - first.y;
      const step = totalSpan / (sorted.length - 1);
      sorted.forEach((el, i) => positions.set(el.id, Math.round(first.y + step * i)));
    }

    onUpdateElements((els) =>
      els.map((el) => {
        const pos = positions.get(el.id);
        if (pos === undefined || el.lockedPosition) return el;
        return axis === 'h' ? {...el, x: pos} : {...el, y: pos};
      }),
    );
  };

  const reorderZ = (dir: 'up' | 'down' | 'front' | 'back') => {
    if (!primary) return;
    onUpdateElements((els) => {
      const sorted = [...els].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((e) => e.id === primary.id);
      if (idx === -1) return els;
      const [item] = sorted.splice(idx, 1);
      if (dir === 'front') sorted.push(item);
      else if (dir === 'back') sorted.unshift(item);
      else if (dir === 'up') sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
      else sorted.splice(Math.max(0, idx - 1), 0, item);
      return sorted.map((el, i) => ({...el, zIndex: i + 1}));
    });
  };

  const groupSelected = () => {
    if (selectedIds.length < 2) return;
    const gid = `grp-${Date.now()}`;
    patchSelected((el) => ({...el, groupId: gid}));
  };

  const ungroupSelected = () => {
    patchSelected((el) => ({...el, groupId: undefined}));
  };

  const orderedLayers = useMemo(
    () => [...slide.elements].sort((a, b) => b.zIndex - a.zIndex),
    [slide.elements],
  );

  return (
    <aside className="w-[300px] h-full bg-[#FAF9F6] border-l border-[#DCD9D0] flex flex-col shrink-0 overflow-hidden text-xs">
      {/* Inspector / Layers Switch */}
      <div className="grid grid-cols-2 border-b border-[#DCD9D0] bg-[#F2F0EA] shrink-0">
        <button
          type="button"
          onClick={() => setTab('inspect')}
          className={`py-2.5 flex items-center justify-center gap-1.5 text-[11px] font-medium ${
            tab === 'inspect' ? 'bg-[#FAF9F6] text-[#141414] border-b-2 border-[#E63B25]' : 'text-[#66635B]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Inspector</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('layers')}
          className={`py-2.5 flex items-center justify-center gap-1.5 text-[11px] font-medium ${
            tab === 'layers' ? 'bg-[#FAF9F6] text-[#141414] border-b-2 border-[#E63B25]' : 'text-[#66635B]'
          }`}
        >
          <LayersIcon className="w-3.5 h-3.5" />
          <span>Layers ({slide.elements.length})</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {tab === 'layers' ? (
          <div className="space-y-1">
            {orderedLayers.map((el) => {
              const isSelected = selectedIds.includes(el.id);
              const anyLocked = el.lockedPosition || el.lockedStyle || el.lockedContent;
              return (
                <div
                  key={el.id}
                  onClick={(e) => {
                    if (e.shiftKey) {
                      onSelectIds(
                        isSelected
                          ? selectedIds.filter((id) => id !== el.id)
                          : [...selectedIds, el.id],
                      );
                    } else {
                      onSelectIds([el.id]);
                    }
                  }}
                  className={`px-2 py-1.5 border cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-[#141414] text-white border-[#141414]'
                      : 'bg-white border-[#DCD9D0] hover:border-[#141414]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-medium">{el.name}</div>
                    <div className={`font-studio-mono text-[9px] uppercase ${isSelected ? 'text-white/70' : 'text-[#7A776E]'}`}>
                      {el.type} {el.groupId ? '· GRP' : ''} {anyLocked ? '· LOCKED' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElements((els) =>
                          els.map((item) =>
                            item.id === el.id ? {...item, visible: !item.visible} : item,
                          ),
                        )
                      }
                      className="p-1 opacity-80 hover:opacity-100"
                      title={el.visible ? 'Hide layer' : 'Show layer'}
                    >
                      {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : !primary ? (
          /* ======================== SLIDE HEALTH & VALIDATION ======================== */
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="font-studio-display font-bold text-sm">Slide Validation & Health</div>
              <p className="text-[11px] text-[#66635B]">
                Select any element on the 4:5 canvas to inspect geometry, typography, filters, or locks.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 bg-white border border-[#DCD9D0]">
                <div className="text-[10px] text-[#66635B]">Text Density</div>
                <div className="font-studio-mono text-base font-bold tabular-nums mt-0.5">
                  {Math.round(validation.textDensityRatio * 100)}%
                </div>
              </div>
              <div className="p-2.5 bg-white border border-[#DCD9D0]">
                <div className="text-[10px] text-[#66635B]">Min Contrast</div>
                <div className="font-studio-mono text-base font-bold tabular-nums mt-0.5">
                  {validation.lowestContrastRatio}:1
                </div>
              </div>
            </div>

            {validation.issues.length === 0 ? (
              <div className="p-3 bg-[#EDF5EE] border border-[#9EC5A5] text-[#1D4E27] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-xs">Layout Validated</div>
                  <div className="text-[11px] mt-0.5">
                    Zero text overflows, zero unintentional collisions, and WCAG contrast verified.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-[#A32222]">
                    {validation.issues.length} Layout Check(s)
                  </span>
                  <button
                    type="button"
                    onClick={onAutoFixSlide}
                    className="flex items-center gap-1 px-2.5 py-1 bg-[#E63B25] text-white text-[10px] font-medium"
                  >
                    <Wrench className="w-3 h-3" />
                    <span>Auto-Resolve</span>
                  </button>
                </div>

                {validation.issues.map((issue) => (
                  <div
                    key={issue.id}
                    onClick={() => issue.elementId && onSelectIds([issue.elementId])}
                    className="p-2.5 bg-white border border-[#E6B87A] cursor-pointer hover:border-[#141414] space-y-1"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-[11px] text-[#7A3B08]">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{issue.code.replace(/_/g, ' ')}</span>
                    </div>
                    <div className="text-[11px] text-[#141414] leading-snug">{issue.message}</div>
                    <div className="text-[10px] text-[#66635B]">{issue.suggestion}</div>
                  </div>
                ))}

                {validation.recommendSplitSlide && (
                  <button
                    type="button"
                    onClick={onSplitSlide}
                    className="w-full py-2 bg-[#141414] text-white text-xs font-medium"
                  >
                    Split Dense Copy Into 2 Slides
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ======================== SELECTED ELEMENT INSPECTOR ======================== */
          <div className="space-y-4">
            {/* Header & Quick Actions */}
            <div className="space-y-2 border-b border-[#DCD9D0] pb-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={selectedElements.length > 1 ? `${selectedElements.length} Elements Selected` : primary.name}
                  disabled={selectedElements.length > 1}
                  onChange={(e) => patchSelected((el) => ({...el, name: e.target.value}), false)}
                  className="font-studio-display font-bold text-xs bg-transparent border-b border-transparent focus:border-[#141414] outline-none flex-1 min-w-0"
                />
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onDuplicateSelected}
                    title="Duplicate (Ctrl+D)"
                    className="p-1 bg-white border border-[#DCD9D0] hover:border-[#141414]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    title="Delete"
                    className="p-1 bg-white border border-[#DCD9D0] hover:border-[#C62828] hover:text-[#C62828]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Alignment & Distribution */}
              <div className="grid grid-cols-6 gap-1">
                {(
                  [
                    {edge: 'left', lbl: 'L'},
                    {edge: 'center-h', lbl: 'CH'},
                    {edge: 'right', lbl: 'R'},
                    {edge: 'top', lbl: 'T'},
                    {edge: 'center-v', lbl: 'CV'},
                    {edge: 'bottom', lbl: 'B'},
                  ] as const
                ).map((a) => (
                  <button
                    key={a.edge}
                    type="button"
                    onClick={() => alignSelected(a.edge)}
                    className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] font-studio-mono text-[10px]"
                    title={`Align ${a.edge}`}
                  >
                    {a.lbl}
                  </button>
                ))}
              </div>

              {selectedElements.length >= 2 && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={groupSelected}
                    title="Group (Ctrl+G)"
                    className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[10px] flex items-center justify-center gap-1"
                  >
                    <Group className="w-3 h-3" />
                    <span>Group</span>
                  </button>
                  <button
                    type="button"
                    onClick={ungroupSelected}
                    title="Ungroup (Ctrl+Shift+G)"
                    className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[10px] flex items-center justify-center gap-1"
                  >
                    <Ungroup className="w-3 h-3" />
                    <span>Ungroup</span>
                  </button>
                  {selectedElements.length >= 3 && (
                    <>
                      <button
                        type="button"
                        onClick={() => distributeSelected('h')}
                        className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[10px]"
                      >
                        Distribute H
                      </button>
                      <button
                        type="button"
                        onClick={() => distributeSelected('v')}
                        className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[10px]"
                      >
                        Distribute V
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Layer Order */}
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => reorderZ('back')}
                  title="Send to Back (Ctrl+Alt+[)"
                  className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[10px]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => reorderZ('down')}
                  className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] flex justify-center"
                  title="Send Backward (Ctrl+[)"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => reorderZ('up')}
                  className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] flex justify-center"
                  title="Bring Forward (Ctrl+])"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => reorderZ('front')}
                  title="Bring to Front (Ctrl+Alt+])"
                  className="py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[10px]"
                >
                  Front
                </button>
              </div>
            </div>

            {/* Independent Locks (Position / Style / Content) */}
            <div className="space-y-1.5 border-b border-[#DCD9D0] pb-3">
              <div className="text-[10px] font-semibold text-[#4A4842] uppercase tracking-wider">
                Protection Locks
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    {key: 'lockedPosition', label: 'Pos'},
                    {key: 'lockedStyle', label: 'Style'},
                    {key: 'lockedContent', label: 'Copy'},
                  ] as const
                ).map(({key, label}) => {
                  const locked = primary[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => patchSelected((el) => ({...el, [key]: !locked}))}
                      className={`py-1 px-1.5 border text-[10px] flex items-center justify-center gap-1 ${
                        locked
                          ? 'bg-[#E63B25] text-white border-[#E63B25]'
                          : 'bg-white text-[#55534B] border-[#DCD9D0]'
                      }`}
                    >
                      {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center justify-between pt-1 text-[11px] text-[#55534B]">
                <span>Allow experimental overlap / crop</span>
                <input
                  type="checkbox"
                  checked={Boolean(primary.experimental)}
                  onChange={(e) =>
                    patchSelected((el) => ({...el, experimental: e.target.checked}))
                  }
                />
              </label>
            </div>

            {/* Geometry & Opacity */}
            <div className="space-y-2 border-b border-[#DCD9D0] pb-3">
              <div className="grid grid-cols-2 gap-2 font-studio-mono">
                {(
                  [
                    {key: 'x', label: 'X'},
                    {key: 'y', label: 'Y'},
                    {key: 'width', label: 'W'},
                    {key: 'height', label: 'H'},
                    {key: 'rotation', label: 'ROT°'},
                  ] as const
                ).map(({key, label}) => (
                  <label key={key} className="flex items-center gap-1.5 bg-white border border-[#DCD9D0] px-2 py-1">
                    <span className="text-[10px] text-[#7A776E] w-7">{label}</span>
                    <input
                      type="number"
                      value={Math.round(primary[key])}
                      disabled={primary.lockedPosition}
                      onChange={(e) =>
                        patchSelected((el) => ({...el, [key]: Number(e.target.value)}), false)
                      }
                      onBlur={() => onUpdateElements((els) => els, true)}
                      className="w-full text-right outline-none text-[11px] tabular-nums bg-transparent"
                    />
                  </label>
                ))}
                <label className="flex items-center gap-1.5 bg-white border border-[#DCD9D0] px-2 py-1">
                  <span className="text-[10px] text-[#7A776E] w-7">OP%</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(primary.opacity * 100)}
                    onFocus={() => onUpdateElements((els) => els.map((e) => ({...e})), true)}
                    onChange={(e) =>
                      patchSelected(
                        (el) => ({
                          ...el,
                          opacity: Math.max(0, Math.min(1, Number(e.target.value) / 100)),
                        }),
                        false,
                      )
                    }
                    className="w-full text-right outline-none text-[11px] tabular-nums bg-transparent"
                  />
                </label>
              </div>

              <label className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#66635B]">Blend Mode</span>
                <select
                  value={primary.blendMode || 'source-over'}
                  onChange={(e) =>
                    patchSelected((el) => ({
                      ...el,
                      blendMode: e.target.value as ElementBlendMode,
                    }))
                  }
                  className="bg-white border border-[#DCD9D0] px-2 py-1 text-[11px]"
                >
                  <option value="source-over">Normal</option>
                  <option value="multiply">Multiply</option>
                  <option value="screen">Screen</option>
                  <option value="overlay">Overlay</option>
                  <option value="darken">Darken</option>
                  <option value="lighten">Lighten</option>
                  <option value="difference">Difference</option>
                </select>
              </label>
            </div>

            {/* ======================== TEXT CONTROLS ======================== */}
            {primary.type === 'text' && (
              <div className="space-y-2.5">
                <div className="text-[10px] font-semibold text-[#4A4842] uppercase tracking-wider">
                  Typography
                </div>

                <textarea
                  rows={4}
                  disabled={primary.lockedContent}
                  value={primary.content}
                  onChange={(e) =>
                    patchSelected(
                      (el) => (el.type === 'text' ? {...el, content: e.target.value} : el),
                      false,
                    )
                  }
                  onBlur={() => onUpdateElements((els) => els, true)}
                  className="w-full p-2 bg-white border border-[#DCD9D0] text-xs leading-snug"
                />

                <select
                  value={primary.fontFamily}
                  disabled={primary.lockedStyle}
                  onChange={(e) =>
                    patchSelected((el) =>
                      el.type === 'text' ? {...el, fontFamily: e.target.value} : el,
                    )
                  }
                  className="w-full px-2 py-1.5 bg-white border border-[#DCD9D0] text-xs"
                >
                  {allFonts.map((f) => (
                    <option key={f.family} value={f.family}>
                      {f.label}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-3 gap-1.5 font-studio-mono">
                  <label className="bg-white border border-[#DCD9D0] px-1.5 py-1">
                    <span className="block text-[9px] text-[#7A776E]">SIZE</span>
                    <input
                      type="number"
                      min={12}
                      max={320}
                      value={primary.fontSize}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'text' ? {...el, fontSize: Number(e.target.value)} : el,
                        )
                      }
                      className="w-full text-[11px] outline-none"
                    />
                  </label>
                  <label className="bg-white border border-[#DCD9D0] px-1.5 py-1">
                    <span className="block text-[9px] text-[#7A776E]">WEIGHT</span>
                    <select
                      value={primary.fontWeight}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'text' ? {...el, fontWeight: Number(e.target.value)} : el,
                        )
                      }
                      className="w-full text-[11px] outline-none bg-transparent"
                    >
                      {[400, 500, 600, 700, 800].map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="bg-white border border-[#DCD9D0] px-1.5 py-1">
                    <span className="block text-[9px] text-[#7A776E]">COLS</span>
                    <select
                      value={primary.columns || 1}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'text'
                            ? {...el, columns: Number(e.target.value) as 1 | 2 | 3}
                            : el,
                        )
                      }
                      className="w-full text-[11px] outline-none bg-transparent"
                    >
                      <option value={1}>1 Col</option>
                      <option value={2}>2 Col</option>
                      <option value={3}>3 Col</option>
                    </select>
                  </label>
                </div>

                {/* Quick Text Formatting (B / I / U / S / Uppercase) */}
                <div className="grid grid-cols-5 border border-[#DCD9D0] bg-white">
                  <button
                    type="button"
                    disabled={primary.lockedStyle}
                    title="Bold (Ctrl+B)"
                    onClick={() =>
                      patchSelected((el) =>
                        el.type === 'text' && !el.lockedStyle
                          ? {...el, fontWeight: el.fontWeight >= 600 ? 400 : 700}
                          : el,
                      )
                    }
                    className={`py-1.5 flex items-center justify-center ${
                      primary.fontWeight >= 600
                        ? 'bg-[#141414] text-white'
                        : 'text-[#55534B] hover:bg-[#F2F0EA]'
                    }`}
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={primary.lockedStyle}
                    title="Italic (Ctrl+I)"
                    onClick={() =>
                      patchSelected((el) =>
                        el.type === 'text' && !el.lockedStyle
                          ? {...el, fontStyle: el.fontStyle === 'italic' ? 'normal' : 'italic'}
                          : el,
                      )
                    }
                    className={`py-1.5 flex items-center justify-center ${
                      primary.fontStyle === 'italic'
                        ? 'bg-[#141414] text-white'
                        : 'text-[#55534B] hover:bg-[#F2F0EA]'
                    }`}
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={primary.lockedStyle}
                    title="Underline (Ctrl+U)"
                    onClick={() =>
                      patchSelected((el) =>
                        el.type === 'text' && !el.lockedStyle
                          ? {
                              ...el,
                              textDecoration:
                                el.textDecoration === 'underline' ? 'none' : 'underline',
                            }
                          : el,
                      )
                    }
                    className={`py-1.5 flex items-center justify-center ${
                      primary.textDecoration === 'underline'
                        ? 'bg-[#141414] text-white'
                        : 'text-[#55534B] hover:bg-[#F2F0EA]'
                    }`}
                  >
                    <Underline className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={primary.lockedStyle}
                    title="Strikethrough (Ctrl+Shift+X)"
                    onClick={() =>
                      patchSelected((el) =>
                        el.type === 'text' && !el.lockedStyle
                          ? {
                              ...el,
                              textDecoration:
                                el.textDecoration === 'line-through' ? 'none' : 'line-through',
                            }
                          : el,
                      )
                    }
                    className={`py-1.5 flex items-center justify-center ${
                      primary.textDecoration === 'line-through'
                        ? 'bg-[#141414] text-white'
                        : 'text-[#55534B] hover:bg-[#F2F0EA]'
                    }`}
                  >
                    <Strikethrough className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={primary.lockedStyle}
                    title="Uppercase (Ctrl+Shift+K)"
                    onClick={() =>
                      patchSelected((el) =>
                        el.type === 'text' && !el.lockedStyle
                          ? {
                              ...el,
                              textTransform:
                                el.textTransform === 'uppercase' ? 'none' : 'uppercase',
                            }
                          : el,
                      )
                    }
                    className={`py-1.5 flex items-center justify-center font-studio-mono text-[10px] font-bold ${
                      primary.textTransform === 'uppercase'
                        ? 'bg-[#141414] text-white'
                        : 'text-[#55534B] hover:bg-[#F2F0EA]'
                    }`}
                  >
                    AA
                  </button>
                </div>

                {/* Alignment */}
                <div className="grid grid-cols-4 border border-[#DCD9D0] bg-white">
                  {(
                    [
                      {id: 'left', Icon: AlignLeft, tip: 'Align Left (Ctrl+Shift+L)'},
                      {id: 'center', Icon: AlignCenter, tip: 'Align Center (Ctrl+Shift+E)'},
                      {id: 'right', Icon: AlignRight, tip: 'Align Right (Ctrl+Shift+R)'},
                      {id: 'justify', Icon: AlignJustify, tip: 'Justify (Ctrl+Shift+J)'},
                    ] as const
                  ).map(({id, Icon, tip}) => (
                    <button
                      key={id}
                      type="button"
                      title={tip}
                      onClick={() =>
                        patchSelected((el) => (el.type === 'text' ? {...el, align: id} : el))
                      }
                      className={`py-1.5 flex justify-center ${
                        primary.align === id ? 'bg-[#141414] text-white' : 'text-[#55534B]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-[#66635B]">Line Height</span>
                    <span className="font-studio-mono">{primary.lineHeight.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={2.2}
                    step={0.02}
                    value={primary.lineHeight}
                    onPointerDown={() => onUpdateElements((els) => els.map((e) => ({...e})), true)}
                    onChange={(e) =>
                      patchSelected(
                        (el) =>
                          el.type === 'text' ? {...el, lineHeight: Number(e.target.value)} : el,
                        false,
                      )
                    }
                    className="w-full"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-[#66635B]">Letter Spacing</span>
                    <span className="font-studio-mono">{primary.letterSpacing.toFixed(3)}em</span>
                  </div>
                  <input
                    type="range"
                    min={-0.08}
                    max={0.25}
                    step={0.005}
                    value={primary.letterSpacing}
                    onPointerDown={() => onUpdateElements((els) => els.map((e) => ({...e})), true)}
                    onChange={(e) =>
                      patchSelected(
                        (el) =>
                          el.type === 'text' ? {...el, letterSpacing: Number(e.target.value)} : el,
                        false,
                      )
                    }
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-between bg-white border border-[#DCD9D0] px-2 py-1">
                    <span className="text-[10px]">Ink</span>
                    <input
                      type="color"
                      value={primary.color}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'text' ? {...el, color: e.target.value} : el,
                        )
                      }
                      className="w-5 h-5"
                    />
                  </label>
                  <label className="flex items-center justify-between bg-white border border-[#DCD9D0] px-2 py-1">
                    <span className="text-[10px]">Highlight</span>
                    <input
                      type="color"
                      value={primary.backgroundColor || '#FFFFFF'}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'text'
                            ? {...el, backgroundColor: e.target.value, paddingX: el.paddingX || 12, paddingY: el.paddingY || 8}
                            : el,
                        )
                      }
                      className="w-5 h-5"
                    />
                  </label>
                </div>

                {primary.backgroundColor && (
                  <button
                    type="button"
                    onClick={() =>
                      patchSelected((el) =>
                        el.type === 'text'
                          ? {...el, backgroundColor: undefined, paddingX: 0, paddingY: 0}
                          : el,
                      )
                    }
                    className="w-full py-1 bg-white border border-[#DCD9D0] text-[10px]"
                  >
                    Remove Text Highlight Fill
                  </button>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={primary.textTransform}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'text'
                          ? {
                              ...el,
                              textTransform: e.target.value as typeof primary.textTransform,
                            }
                          : el,
                      )
                    }
                    className="px-2 py-1 bg-white border border-[#DCD9D0] text-[11px]"
                  >
                    <option value="none">Normal Case</option>
                    <option value="uppercase">UPPERCASE</option>
                    <option value="lowercase">lowercase</option>
                    <option value="capitalize">Capitalize</option>
                  </select>
                  <select
                    value={primary.textDecoration}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'text'
                          ? {
                              ...el,
                              textDecoration: e.target.value as typeof primary.textDecoration,
                            }
                          : el,
                      )
                    }
                    className="px-2 py-1 bg-white border border-[#DCD9D0] text-[11px]"
                  >
                    <option value="none">No Decoration</option>
                    <option value="underline">Underline</option>
                    <option value="line-through">Strikethrough</option>
                  </select>
                </div>
              </div>
            )}

            {/* ======================== IMAGE / GIF CONTROLS ======================== */}
            {primary.type === 'image' && (
              <div className="space-y-2.5">
                <div className="text-[10px] font-semibold text-[#4A4842] uppercase tracking-wider">
                  {isGifSource(primary.src) ? 'Animated GIF & Treatment' : 'Photographic Treatment'}
                </div>

                {isGifSource(primary.src) && (
                  <div className="p-2 bg-white border border-[#DCD9D0] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-[10px] font-semibold text-[#141414]">
                        <Film className="w-3 h-3 text-[#E63B25]" />
                        <span>GIF Motion Playback</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          patchSelected((el) =>
                            el.type === 'image'
                              ? {
                                  ...el,
                                  gifPlayback: el.gifPlayback === 'paused' ? 'loop' : 'paused',
                                }
                              : el,
                          )
                        }
                        className="flex items-center gap-1 px-2 py-0.5 bg-[#141414] text-white text-[9px] font-medium"
                      >
                        {primary.gifPlayback === 'paused' ? (
                          <>
                            <Play className="w-2.5 h-2.5" />
                            <span>Play</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-2.5 h-2.5" />
                            <span>Pause</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {[0.5, 1, 1.5, 2].map((spd) => {
                        const currentSpd = primary.gifSpeed ?? 1;
                        return (
                          <button
                            key={spd}
                            type="button"
                            onClick={() =>
                              patchSelected((el) =>
                                el.type === 'image' ? {...el, gifSpeed: spd} : el,
                              )
                            }
                            className={`py-0.5 font-studio-mono text-[9px] border ${
                              Math.abs(currentSpd - spd) < 0.05
                                ? 'bg-[#E63B25] text-white border-[#E63B25]'
                                : 'bg-[#FAF9F6] border-[#DCD9D0] text-[#55534B]'
                            }`}
                          >
                            {spd}x
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-[#66635B]">Fit Mode</span>
                    <select
                      value={primary.fit}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'image'
                            ? {...el, fit: e.target.value as typeof primary.fit}
                            : el,
                        )
                      }
                      className="w-full px-2 py-1 bg-white border border-[#DCD9D0] text-xs"
                    >
                      <option value="cover">Cover (Fill)</option>
                      <option value="contain">Contain (Fit)</option>
                      <option value="fill">Stretch</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-[#66635B]">Mask Shape</span>
                    <select
                      value={primary.mask}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'image' ? {...el, mask: e.target.value as ImageMaskType} : el,
                        )
                      }
                      className="w-full px-2 py-1 bg-white border border-[#DCD9D0] text-xs"
                    >
                      <option value="none">Rectangle</option>
                      <option value="circle">Circle</option>
                      <option value="arch">Architectural Arch</option>
                      <option value="pill">Pill Capsule</option>
                      <option value="diagonal-cut">Diagonal Cut</option>
                      <option value="frame-inset">Inset Frame</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[10px] text-[#66635B]">Editorial Filter</span>
                  <select
                    value={primary.treatment}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'image'
                          ? {...el, treatment: e.target.value as ImageTreatmentType}
                          : el,
                      )
                    }
                    className="w-full px-2 py-1 bg-white border border-[#DCD9D0] text-xs"
                  >
                    <option value="none">Original Color</option>
                    <option value="grayscale">Grayscale</option>
                    <option value="monochrome">High-Contrast Monochrome</option>
                    <option value="duotone">Editorial Duotone</option>
                    <option value="halftone">Halftone Print</option>
                    <option value="threshold">Threshold Xerox</option>
                    <option value="posterize">Posterize</option>
                    <option value="matte">Archival Matte</option>
                  </select>
                </label>

                {(
                  [
                    {key: 'treatmentIntensity', label: 'Filter Intensity', min: 0, max: 100},
                    {key: 'brightness', label: 'Brightness', min: 40, max: 160},
                    {key: 'contrast', label: 'Contrast', min: 50, max: 200},
                    {key: 'saturation', label: 'Saturation', min: 0, max: 200},
                    {key: 'cropScale', label: 'Crop Zoom', min: 1, max: 2.5, step: 0.05},
                    {key: 'cropX', label: 'Crop Pan X', min: -1, max: 1, step: 0.05},
                    {key: 'cropY', label: 'Crop Pan Y', min: -1, max: 1, step: 0.05},
                  ] as const
                ).map((s) => (
                  <div key={s.key} className="space-y-0.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-[#66635B]">{s.label}</span>
                      <span className="font-studio-mono">
                        {Number(primary[s.key]).toFixed('step' in s ? 2 : 0)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={'step' in s ? s.step : 1}
                      value={primary[s.key]}
                      onPointerDown={() =>
                        onUpdateElements((els) => els.map((e) => ({...e})), true)
                      }
                      onChange={(e) =>
                        patchSelected(
                          (el) =>
                            el.type === 'image' ? {...el, [s.key]: Number(e.target.value)} : el,
                          false,
                        )
                      }
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* ======================== SHAPE / RULE / ORNAMENT CONTROLS ======================== */}
            {primary.type === 'shape' && (
              <div className="space-y-2">
                <div className="text-[10px] font-semibold text-[#4A4842] uppercase tracking-wider">
                  Geometric Shape
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-between bg-white border border-[#DCD9D0] px-2 py-1">
                    <span className="text-[10px]">Fill</span>
                    <input
                      type="color"
                      value={primary.fill === 'transparent' ? '#E63B25' : primary.fill}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'shape' ? {...el, fill: e.target.value} : el,
                        )
                      }
                      className="w-5 h-5"
                    />
                  </label>
                  <label className="flex items-center justify-between bg-white border border-[#DCD9D0] px-2 py-1">
                    <span className="text-[10px]">Stroke</span>
                    <input
                      type="color"
                      value={primary.stroke || '#141414'}
                      onChange={(e) =>
                        patchSelected((el) =>
                          el.type === 'shape'
                            ? {...el, stroke: e.target.value, strokeWidth: el.strokeWidth || 2}
                            : el,
                        )
                      }
                      className="w-5 h-5"
                    />
                  </label>
                </div>
                <label className="block space-y-0.5">
                  <span className="text-[10px] text-[#66635B]">
                    Corner Radius ({primary.cornerRadius || 0}px)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    value={primary.cornerRadius || 0}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'shape' ? {...el, cornerRadius: Number(e.target.value)} : el,
                      )
                    }
                    className="w-full"
                  />
                </label>
              </div>
            )}

            {primary.type === 'rule' && (
              <div className="space-y-2">
                <div className="text-[10px] font-semibold text-[#4A4842] uppercase tracking-wider">
                  Structural Rule
                </div>
                <label className="flex items-center justify-between bg-white border border-[#DCD9D0] px-2 py-1">
                  <span className="text-[10px]">Stroke Color</span>
                  <input
                    type="color"
                    value={primary.stroke}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'rule' ? {...el, stroke: e.target.value} : el,
                      )
                    }
                    className="w-5 h-5"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[10px] text-[#66635B]">Thickness ({primary.strokeWidth}px)</span>
                  <input
                    type="range"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={primary.strokeWidth}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'rule' ? {...el, strokeWidth: Number(e.target.value)} : el,
                      )
                    }
                    className="w-full"
                  />
                </label>
                <label className="flex items-center justify-between text-[11px]">
                  <span>Dashed Line</span>
                  <input
                    type="checkbox"
                    checked={Boolean(primary.dashed)}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'rule' ? {...el, dashed: e.target.checked} : el,
                      )
                    }
                  />
                </label>
              </div>
            )}

            {primary.type === 'ornament' && (
              <div className="space-y-2">
                <div className="text-[10px] font-semibold text-[#4A4842] uppercase tracking-wider">
                  Editorial Mark
                </div>
                <label className="flex items-center justify-between bg-white border border-[#DCD9D0] px-2 py-1">
                  <span className="text-[10px]">Color</span>
                  <input
                    type="color"
                    value={primary.color}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'ornament' ? {...el, color: e.target.value} : el,
                      )
                    }
                    className="w-5 h-5"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[10px] text-[#66635B]">Stroke ({primary.strokeWidth}px)</span>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={0.5}
                    value={primary.strokeWidth}
                    onChange={(e) =>
                      patchSelected((el) =>
                        el.type === 'ornament' ? {...el, strokeWidth: Number(e.target.value)} : el,
                      )
                    }
                    className="w-full"
                  />
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
