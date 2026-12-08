import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Grid3X3,
  Lock,
  Magnet,
  Maximize2,
  Minus,
  Move,
  Plus,
  RotateCw,
  Square,
  Type as TypeIcon,
  Image as ImageIcon,
  Minus as RuleIcon,
} from 'lucide-react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FontDefinition,
  SceneElement,
  SlideScene,
  TextElement,
} from '../types/scene';
import {preloadSlideImages, renderSlideToCanvas} from '../engine/canvasRenderer';
import {slideHasActiveGif} from '../engine/gifEngine';
import {fitTextToBoxSpace, reflowTextForWidth} from '../engine/textMeasure';

interface CanvasEditorProps {
  slide: SlideScene;
  customFonts: FontDefinition[];
  selectedIds: string[];
  onSelectIds: (ids: string[]) => void;
  onUpdateElements: (
    updater: (elements: SceneElement[]) => SceneElement[],
    commitHistory?: boolean,
  ) => void;
  onToggleEditorGuides: () => void;
  onToggleSnap: () => void;
  onQuickAdd: (kind: 'text' | 'shape' | 'rule' | 'image') => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface SmartGuide {
  axis: 'x' | 'y';
  pos: number;
}

export const CanvasEditor: React.FC<CanvasEditorProps> = ({
  slide,
  customFonts,
  selectedIds,
  onSelectIds,
  onUpdateElements,
  onToggleEditorGuides,
  onToggleSnap,
  onQuickAdd,
  onDuplicateSelected,
  onDeleteSelected,
  onUndo,
  onRedo,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [zoom, setZoom] = useState<number>(0.46);
  const [pan, setPan] = useState<{x: number; y: number}>({x: 0, y: 0});
  const [spaceDown, setSpaceDown] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [smartGuides, setSmartGuides] = useState<SmartGuide[]>([]);
  const [marquee, setMarquee] = useState<{
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);
  const clipboardRef = useRef<SceneElement[]>([]);

  const dragRef = useRef<{
    mode: 'move' | 'resize' | 'rotate' | 'pan' | 'marquee';
    handle?: HandleDir;
    startClientX: number;
    startClientY: number;
    startPan: {x: number; y: number};
    initialElements: Map<string, SceneElement>;
    anchorEl?: SceneElement;
    moved: boolean;
  } | null>(null);

  // Auto-fit canvas cleanly on mount and viewport resize
  const fitToScreen = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const padX = 72;
    const padY = 96;
    const scaleX = (rect.width - padX) / CANVAS_WIDTH;
    const scaleY = (rect.height - padY) / CANVAS_HEIGHT;
    const nextZoom = Math.max(0.22, Math.min(0.85, Math.min(scaleX, scaleY)));
    setZoom(Number(nextZoom.toFixed(3)));
    setPan({x: 0, y: 0});
  }, []);

  useEffect(() => {
    fitToScreen();
    window.addEventListener('resize', fitToScreen);
    return () => window.removeEventListener('resize', fitToScreen);
  }, [fitToScreen]);

  // High-DPI deterministic canvas rendering (< 15ms local updates, live GIF playback when present)
  useEffect(() => {
    let cancelled = false;
    let rafId: number | null = null;
    let lastDrawTime = 0;
    const startTime = performance.now();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const renderScale = Math.max(0.75, Math.min(2, zoom * dpr * 1.4));
    const hasGif = slideHasActiveGif(slide);

    const draw = (timeMs = 0) => {
      if (cancelled || !canvasRef.current) return;
      renderSlideToCanvas(canvasRef.current, slide, {
        scale: renderScale,
        includeEditorGuides: true,
        customFonts,
        animationTimeMs: timeMs,
      });
    };

    draw(0);
    preloadSlideImages([slide]).then(() => {
      if (cancelled) return;
      draw(performance.now() - startTime);
      if (hasGif) {
        const tick = (now: number) => {
          if (cancelled) return;
          if (now - lastDrawTime >= 45) {
            lastDrawTime = now;
            draw(now - startTime);
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      }
    });
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => {
        if (!cancelled) draw(performance.now() - startTime);
      });
    }

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [slide, zoom, customFonts]);

  // Compute snap targets from grid columns, margins, canvas center, and sibling elements
  const snapTargets = useMemo(() => {
    const xs: number[] = [
      0,
      CANVAS_WIDTH / 2,
      CANVAS_WIDTH,
      slide.grid.marginLeft,
      CANVAS_WIDTH - slide.grid.marginRight,
    ];
    const ys: number[] = [
      0,
      CANVAS_HEIGHT / 2,
      CANVAS_HEIGHT,
      slide.grid.marginTop,
      CANVAS_HEIGHT - slide.grid.marginBottom,
    ];

    const innerW = CANVAS_WIDTH - slide.grid.marginLeft - slide.grid.marginRight;
    if (slide.grid.columns > 1) {
      const colW = (innerW - slide.grid.gutter * (slide.grid.columns - 1)) / slide.grid.columns;
      for (let c = 0; c < slide.grid.columns; c++) {
        const s = slide.grid.marginLeft + c * (colW + slide.grid.gutter);
        xs.push(s, s + colW);
      }
    }

    for (const el of slide.elements) {
      if (!el.visible || selectedIds.includes(el.id)) continue;
      xs.push(el.x, el.x + el.width / 2, el.x + el.width);
      ys.push(el.y, el.y + el.height / 2, el.y + el.height);
    }

    return {xs, ys};
  }, [slide.grid, slide.elements, selectedIds]);

  const snapValue = useCallback(
    (val: number, candidates: number[], threshold: number): {snapped: number; guide: number | null} => {
      if (!slide.grid.snapEnabled) return {snapped: val, guide: null};
      let best = val;
      let bestDist = threshold + 1;
      let matched: number | null = null;
      for (const c of candidates) {
        const d = Math.abs(val - c);
        if (d < bestDist) {
          bestDist = d;
          best = c;
          matched = c;
        }
      }
      return {snapped: best, guide: matched};
    },
    [slide.grid.snapEnabled],
  );

  // Canva-style Keyboard Shortcuts (text formatting works both inline & selected)
  useEffect(() => {
    const applyTextFormat = (
      targetIds: string[],
      transform: (el: TextElement) => TextElement,
      commitHistory = true,
    ) => {
      if (!targetIds.length) return;
      onUpdateElements(
        (els) =>
          els.map((el) => {
            if (!targetIds.includes(el.id) || el.type !== 'text' || el.lockedStyle) return el;
            return transform(el);
          }),
        commitHistory,
      );
    };

    const reorderSelectedZ = (dir: 'up' | 'down' | 'front' | 'back') => {
      if (!selectedIds.length) return;
      onUpdateElements((els) => {
        const sorted = [...els].sort((a, b) => a.zIndex - b.zIndex);
        const selectedSet = new Set(selectedIds);
        if (dir === 'front') {
          const rest = sorted.filter((el) => !selectedSet.has(el.id));
          const picked = sorted.filter((el) => selectedSet.has(el.id));
          return [...rest, ...picked].map((el, i) => ({...el, zIndex: i + 1}));
        }
        if (dir === 'back') {
          const picked = sorted.filter((el) => selectedSet.has(el.id));
          const rest = sorted.filter((el) => !selectedSet.has(el.id));
          return [...picked, ...rest].map((el, i) => ({...el, zIndex: i + 1}));
        }
        if (dir === 'up') {
          for (let i = sorted.length - 2; i >= 0; i--) {
            if (selectedSet.has(sorted[i].id) && !selectedSet.has(sorted[i + 1].id)) {
              const tmp = sorted[i];
              sorted[i] = sorted[i + 1];
              sorted[i + 1] = tmp;
            }
          }
          return sorted.map((el, i) => ({...el, zIndex: i + 1}));
        }
        for (let i = 1; i < sorted.length; i++) {
          if (selectedSet.has(sorted[i].id) && !selectedSet.has(sorted[i - 1].id)) {
            const tmp = sorted[i];
            sorted[i] = sorted[i - 1];
            sorted[i - 1] = tmp;
          }
        }
        return sorted.map((el, i) => ({...el, zIndex: i + 1}));
      }, true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isCanvasInlineEditor = Boolean(target?.dataset?.canvasInlineEditor === 'true');
      const isInput = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable),
      );

      // Leave sidebar/inspector inputs completely untouched
      if (isInput && !isCanvasInlineEditor) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      // Inline text editor shortcuts (Canva-style Ctrl+B / I / U / Shift+X / Shift+K / Align / Font Size / Esc)
      if (editingTextId || isCanvasInlineEditor) {
        const formatIds = editingTextId ? [editingTextId] : selectedIds;

        if (e.key === 'Escape') {
          e.preventDefault();
          onUpdateElements((els) => els, true);
          setEditingTextId(null);
          return;
        }

        if (mod && !e.altKey) {
          if (key === 'b' && !e.shiftKey) {
            e.preventDefault();
            applyTextFormat(formatIds, (el) => ({
              ...el,
              fontWeight: el.fontWeight >= 600 ? 400 : 700,
            }));
            return;
          }
          if (key === 'i' && !e.shiftKey) {
            e.preventDefault();
            applyTextFormat(formatIds, (el) => ({
              ...el,
              fontStyle: el.fontStyle === 'italic' ? 'normal' : 'italic',
            }));
            return;
          }
          if (key === 'u' && !e.shiftKey) {
            e.preventDefault();
            applyTextFormat(formatIds, (el) => ({
              ...el,
              textDecoration: el.textDecoration === 'underline' ? 'none' : 'underline',
            }));
            return;
          }
          if (e.shiftKey && key === 'x') {
            e.preventDefault();
            applyTextFormat(formatIds, (el) => ({
              ...el,
              textDecoration: el.textDecoration === 'line-through' ? 'none' : 'line-through',
            }));
            return;
          }
          if (e.shiftKey && key === 'k') {
            e.preventDefault();
            applyTextFormat(formatIds, (el) => ({
              ...el,
              textTransform: el.textTransform === 'uppercase' ? 'none' : 'uppercase',
            }));
            return;
          }
          if (e.shiftKey && ['l', 'e', 'r', 'j'].includes(key)) {
            e.preventDefault();
            const alignMap: Record<string, TextElement['align']> = {
              l: 'left',
              e: 'center',
              r: 'right',
              j: 'justify',
            };
            applyTextFormat(formatIds, (el) => ({...el, align: alignMap[key]}));
            return;
          }
          if (e.shiftKey && (e.code === 'Period' || e.key === '>' || e.code === 'Comma' || e.key === '<')) {
            e.preventDefault();
            const delta = e.code === 'Period' || e.key === '>' ? 2 : -2;
            applyTextFormat(formatIds, (el) => ({
              ...el,
              fontSize: Math.max(12, Math.min(320, el.fontSize + delta)),
            }));
            return;
          }
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceDown(true);
        return;
      }

      // Text formatting shortcuts when text element(s) are selected on canvas
      if (mod && !e.altKey && selectedIds.length) {
        const hasTextSelected = slide.elements.some(
          (el) => selectedIds.includes(el.id) && el.type === 'text',
        );
        if (hasTextSelected) {
          if (key === 'b' && !e.shiftKey) {
            e.preventDefault();
            applyTextFormat(selectedIds, (el) => ({
              ...el,
              fontWeight: el.fontWeight >= 600 ? 400 : 700,
            }));
            return;
          }
          if (key === 'i' && !e.shiftKey) {
            e.preventDefault();
            applyTextFormat(selectedIds, (el) => ({
              ...el,
              fontStyle: el.fontStyle === 'italic' ? 'normal' : 'italic',
            }));
            return;
          }
          if (key === 'u' && !e.shiftKey) {
            e.preventDefault();
            applyTextFormat(selectedIds, (el) => ({
              ...el,
              textDecoration: el.textDecoration === 'underline' ? 'none' : 'underline',
            }));
            return;
          }
          if (e.shiftKey && key === 'x') {
            e.preventDefault();
            applyTextFormat(selectedIds, (el) => ({
              ...el,
              textDecoration: el.textDecoration === 'line-through' ? 'none' : 'line-through',
            }));
            return;
          }
          if (e.shiftKey && key === 'k') {
            e.preventDefault();
            applyTextFormat(selectedIds, (el) => ({
              ...el,
              textTransform: el.textTransform === 'uppercase' ? 'none' : 'uppercase',
            }));
            return;
          }
          if (e.shiftKey && ['l', 'e', 'r', 'j'].includes(key)) {
            e.preventDefault();
            const alignMap: Record<string, TextElement['align']> = {
              l: 'left',
              e: 'center',
              r: 'right',
              j: 'justify',
            };
            applyTextFormat(selectedIds, (el) => ({...el, align: alignMap[key]}));
            return;
          }
          if (e.shiftKey && (e.code === 'Period' || e.key === '>' || e.code === 'Comma' || e.key === '<')) {
            e.preventDefault();
            const delta = e.code === 'Period' || e.key === '>' ? 2 : -2;
            applyTextFormat(selectedIds, (el) => ({
              ...el,
              fontSize: Math.max(12, Math.min(320, el.fontSize + delta)),
            }));
            return;
          }
        }
      }

      // Undo / Redo
      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        onRedo();
        return;
      }

      // Select All (Ctrl+A)
      if (mod && key === 'a' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        onSelectIds(slide.elements.filter((el) => el.visible).map((el) => el.id));
        return;
      }

      // Copy / Cut / Paste / Duplicate
      if (mod && key === 'c' && !e.shiftKey && selectedIds.length) {
        e.preventDefault();
        clipboardRef.current = slide.elements
          .filter((el) => selectedIds.includes(el.id))
          .map((el) => ({...el}));
        return;
      }
      if (mod && key === 'x' && !e.shiftKey && selectedIds.length) {
        e.preventDefault();
        clipboardRef.current = slide.elements
          .filter((el) => selectedIds.includes(el.id))
          .map((el) => ({...el}));
        onDeleteSelected();
        return;
      }
      if (mod && key === 'v' && !e.shiftKey && clipboardRef.current.length) {
        e.preventDefault();
        const stamp = Date.now();
        const groupMap = new Map<string, string>();
        const pastedIds: string[] = [];
        onUpdateElements((els) => {
          let maxZ = els.reduce((acc, el) => Math.max(acc, el.zIndex), 0);
          const clones = clipboardRef.current.map((src, idx) => {
            maxZ += 1;
            const id = `el-paste-${stamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
            pastedIds.push(id);
            let nextGroupId = src.groupId;
            if (src.groupId) {
              if (!groupMap.has(src.groupId)) {
                groupMap.set(src.groupId, `grp-${stamp}-${idx}`);
              }
              nextGroupId = groupMap.get(src.groupId);
            }
            return {
              ...src,
              id,
              name: src.name.endsWith(' Copy') ? src.name : `${src.name} Copy`,
              x: Math.min(CANVAS_WIDTH - 40, Math.round(src.x + 24)),
              y: Math.min(CANVAS_HEIGHT - 40, Math.round(src.y + 24)),
              zIndex: maxZ,
              groupId: nextGroupId,
            };
          });
          return [...els, ...clones];
        }, true);
        if (pastedIds.length) {
          onSelectIds(pastedIds);
        }
        return;
      }
      if (mod && key === 'd') {
        e.preventDefault();
        if (selectedIds.length) onDuplicateSelected();
        return;
      }

      // Group / Ungroup (Ctrl+G / Ctrl+Shift+G)
      if (mod && key === 'g' && selectedIds.length) {
        e.preventDefault();
        if (e.shiftKey) {
          onUpdateElements(
            (els) =>
              els.map((el) => (selectedIds.includes(el.id) ? {...el, groupId: undefined} : el)),
            true,
          );
        } else if (selectedIds.length >= 2) {
          const gid = `grp-${Date.now()}`;
          onUpdateElements(
            (els) =>
              els.map((el) => (selectedIds.includes(el.id) ? {...el, groupId: gid} : el)),
            true,
          );
        }
        return;
      }

      // Layer Ordering (Canva: Ctrl+] / Ctrl+[ / Ctrl+Alt+] / Ctrl+Alt+[ / Ctrl+Shift+] / [)
      if (mod && (e.code === 'BracketRight' || e.code === 'BracketLeft') && selectedIds.length) {
        e.preventDefault();
        if (e.code === 'BracketRight') {
          reorderSelectedZ(e.altKey || e.shiftKey ? 'front' : 'up');
        } else {
          reorderSelectedZ(e.altKey || e.shiftKey ? 'back' : 'down');
        }
        return;
      }

      // Lock / Unlock Position (Alt+Shift+L)
      if (e.altKey && e.shiftKey && key === 'l' && selectedIds.length) {
        e.preventDefault();
        const allLocked = slide.elements
          .filter((el) => selectedIds.includes(el.id))
          .every((el) => el.lockedPosition);
        onUpdateElements(
          (els) =>
            els.map((el) =>
              selectedIds.includes(el.id) ? {...el, lockedPosition: !allLocked} : el,
            ),
          true,
        );
        return;
      }

      // Canva Zoom & Guides Shortcuts
      if (mod && (e.code === 'Equal' || e.key === '+' || e.key === '=')) {
        e.preventDefault();
        setZoom((z) => Number(Math.min(1.5, z + 0.08).toFixed(3)));
        return;
      }
      if (mod && (e.code === 'Minus' || e.key === '-')) {
        e.preventDefault();
        setZoom((z) => Number(Math.max(0.2, z - 0.08).toFixed(3)));
        return;
      }
      if (mod && key === '0') {
        e.preventDefault();
        fitToScreen();
        return;
      }
      if (mod && key === '1') {
        e.preventDefault();
        setZoom(1);
        setPan({x: 0, y: 0});
        return;
      }
      if (mod && (e.code === 'Semicolon' || e.key === ';')) {
        e.preventDefault();
        onToggleEditorGuides();
        return;
      }

      // Canva Quick Insert Single-Key Shortcuts (T = Text, R = Rectangle/Shape, L = Line/Rule)
      if (!mod && !e.altKey && !e.shiftKey) {
        if (key === 't') {
          e.preventDefault();
          onQuickAdd('text');
          return;
        }
        if (key === 'r') {
          e.preventDefault();
          onQuickAdd('shape');
          return;
        }
        if (key === 'l') {
          e.preventDefault();
          onQuickAdd('rule');
          return;
        }
      }

      if (e.key === 'Escape') {
        onSelectIds([]);
        setEditingTextId(null);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length) {
          e.preventDefault();
          onDeleteSelected();
        }
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedIds.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        onUpdateElements(
          (els) =>
            els.map((el) =>
              selectedIds.includes(el.id) && !el.lockedPosition
                ? {...el, x: Math.round(el.x + dx), y: Math.round(el.y + dy)}
                : el,
            ),
          true,
        );
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    editingTextId,
    selectedIds,
    slide.elements,
    fitToScreen,
    onSelectIds,
    onUpdateElements,
    onDuplicateSelected,
    onDeleteSelected,
    onToggleEditorGuides,
    onQuickAdd,
    onUndo,
    onRedo,
  ]);

  // Global pointer drag handler
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dxScreen = e.clientX - drag.startClientX;
      const dyScreen = e.clientY - drag.startClientY;
      if (Math.abs(dxScreen) > 2 || Math.abs(dyScreen) > 2) {
        drag.moved = true;
      }

      if (drag.mode === 'pan') {
        setPan({
          x: drag.startPan.x + dxScreen,
          y: drag.startPan.y + dyScreen,
        });
        return;
      }

      const dx = dxScreen / zoom;
      const dy = dyScreen / zoom;

      if (drag.mode === 'marquee') {
        const canvasRect = canvasRef.current?.getBoundingClientRect();
        if (!canvasRect) return;
        const currX = (e.clientX - canvasRect.left) / zoom;
        const currY = (e.clientY - canvasRect.top) / zoom;
        setMarquee((prev) => (prev ? {...prev, currX, currY} : null));
        return;
      }

      if (drag.mode === 'move') {
        const guides: SmartGuide[] = [];
        const threshold = slide.grid.snapSensitivity || 10;
        const primary = drag.anchorEl;
        let snapDx = dx;
        let snapDy = dy;

        if (primary && !primary.lockedPosition && slide.grid.snapEnabled) {
          const rawX = primary.x + dx;
          const rawY = primary.y + dy;
          const leftSnap = snapValue(rawX, snapTargets.xs, threshold);
          const centerXSnap = snapValue(rawX + primary.width / 2, snapTargets.xs, threshold);
          const rightSnap = snapValue(rawX + primary.width, snapTargets.xs, threshold);

          if (leftSnap.guide !== null) {
            snapDx = leftSnap.snapped - primary.x;
            guides.push({axis: 'x', pos: leftSnap.guide});
          } else if (centerXSnap.guide !== null) {
            snapDx = centerXSnap.snapped - primary.width / 2 - primary.x;
            guides.push({axis: 'x', pos: centerXSnap.guide});
          } else if (rightSnap.guide !== null) {
            snapDx = rightSnap.snapped - primary.width - primary.x;
            guides.push({axis: 'x', pos: rightSnap.guide});
          }

          const topSnap = snapValue(rawY, snapTargets.ys, threshold);
          const centerYSnap = snapValue(rawY + primary.height / 2, snapTargets.ys, threshold);
          const botSnap = snapValue(rawY + primary.height, snapTargets.ys, threshold);

          if (topSnap.guide !== null) {
            snapDy = topSnap.snapped - primary.y;
            guides.push({axis: 'y', pos: topSnap.guide});
          } else if (centerYSnap.guide !== null) {
            snapDy = centerYSnap.snapped - primary.height / 2 - primary.y;
            guides.push({axis: 'y', pos: centerYSnap.guide});
          } else if (botSnap.guide !== null) {
            snapDy = botSnap.snapped - primary.height - primary.y;
            guides.push({axis: 'y', pos: botSnap.guide});
          }
        }

        setSmartGuides(guides);
        onUpdateElements(
          (els) =>
            els.map((el) => {
              const init = drag.initialElements.get(el.id);
              if (!init || el.lockedPosition) return el;
              return {
                ...el,
                x: Math.round(init.x + snapDx),
                y: Math.round(init.y + snapDy),
              };
            }),
          false,
        );
        return;
      }

      if (drag.mode === 'resize' && drag.anchorEl && drag.handle) {
        const init = drag.initialElements.get(drag.anchorEl.id);
        if (!init || init.lockedPosition) return;
        const h = drag.handle;

        if (init.type === 'text') {
          if (h === 'e' || h === 'w') {
            // Side middle handles: Canva-style horizontal reflow without zooming text
            const rawW = h === 'e' ? init.width + dx : init.width - dx;
            const reflowed = reflowTextForWidth(init, rawW, customFonts);
            const nx = h === 'w' ? Math.round(init.x + init.width - reflowed.width) : Math.round(init.x);
            const ny = Math.round(init.y);

            onUpdateElements(
              (els) =>
                els.map((el) =>
                  el.id === init.id && el.type === 'text'
                    ? {
                        ...el,
                        x: nx,
                        y: ny,
                        width: reflowed.width,
                        height: reflowed.height,
                        fontSize: reflowed.fontSize,
                      }
                    : el,
                ),
              false,
            );
            return;
          }

          if (h === 'n' || h === 's') {
            // Top/bottom middle handles: fit font size dynamically to available vertical space
            const rawH = h === 's' ? init.height + dy : init.height - dy;
            const fitted = fitTextToBoxSpace(init, init.width, rawH, customFonts);
            const nx = Math.round(init.x);
            const ny = h === 'n' ? Math.round(init.y + init.height - fitted.height) : Math.round(init.y);

            onUpdateElements(
              (els) =>
                els.map((el) =>
                  el.id === init.id && el.type === 'text'
                    ? {
                        ...el,
                        x: nx,
                        y: ny,
                        width: fitted.width,
                        height: fitted.height,
                        fontSize: fitted.fontSize,
                      }
                    : el,
                ),
              false,
            );
            return;
          }

          // Corner handles (nw, ne, se, sw): proportional zoom in / zoom out
          const rawW = h.includes('e') ? init.width + dx : init.width - dx;
          const rawH = h.includes('s') ? init.height + dy : init.height - dy;
          const baseW = Math.max(24, init.width);
          const baseH = Math.max(20, init.height);
          const ratioX = Math.max(40, rawW) / baseW;
          const ratioY = Math.max(20, rawH) / baseH;
          const rawRatio = Math.abs(ratioX - 1) >= Math.abs(ratioY - 1) ? ratioX : ratioY;

          const baseFont = Math.max(10, init.fontSize);
          const minRatio = Math.max(10 / baseFont, 40 / baseW, 20 / baseH);
          const maxRatio = Math.min(260 / baseFont, 5);
          const ratio = Math.max(minRatio, Math.min(maxRatio, rawRatio));

          const nw = Math.round(init.width * ratio);
          const nh = Math.round(init.height * ratio);
          const nx = h.includes('w') ? Math.round(init.x + init.width - nw) : Math.round(init.x);
          const ny = h.includes('n') ? Math.round(init.y + init.height - nh) : Math.round(init.y);
          const nextFontSize = Math.max(10, Math.min(260, Math.round(init.fontSize * ratio)));

          onUpdateElements(
            (els) =>
              els.map((el) =>
                el.id === init.id && el.type === 'text'
                  ? {
                      ...el,
                      x: nx,
                      y: ny,
                      width: nw,
                      height: nh,
                      fontSize: nextFontSize,
                    }
                  : el,
              ),
            false,
          );
          return;
        }

        let nx = init.x;
        let ny = init.y;
        let nw = init.width;
        let nh = init.height;

        if (h.includes('e')) nw = Math.max(20, init.width + dx);
        if (h.includes('s')) nh = Math.max(12, init.height + dy);
        if (h.includes('w')) {
          const clamped = Math.min(init.width - 20, dx);
          nx = init.x + clamped;
          nw = init.width - clamped;
        }
        if (h.includes('n')) {
          const clamped = Math.min(init.height - 12, dy);
          ny = init.y + clamped;
          nh = init.height - clamped;
        }

        onUpdateElements(
          (els) =>
            els.map((el) =>
              el.id === init.id
                ? {
                    ...el,
                    x: Math.round(nx),
                    y: Math.round(ny),
                    width: Math.round(nw),
                    height: Math.round(nh),
                  }
                : el,
            ),
          false,
        );
        return;
      }

      if (drag.mode === 'rotate' && drag.anchorEl) {
        const init = drag.initialElements.get(drag.anchorEl.id);
        const canvasRect = canvasRef.current?.getBoundingClientRect();
        if (!init || init.lockedPosition || !canvasRect) return;
        const cx = canvasRect.left + (init.x + init.width / 2) * zoom;
        const cy = canvasRect.top + (init.y + init.height / 2) * zoom;
        const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
        let deg = Math.round((rad * 180) / Math.PI + 90);
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        onUpdateElements(
          (els) => els.map((el) => (el.id === init.id ? {...el, rotation: deg} : el)),
          false,
        );
      }
    };

    const onPointerUp = () => {
      const drag = dragRef.current;
      if (!drag) return;
      if (drag.mode === 'marquee') {
        setMarquee((m) => {
          if (m) {
            const minX = Math.min(m.startX, m.currX);
            const maxX = Math.max(m.startX, m.currX);
            const minY = Math.min(m.startY, m.currY);
            const maxY = Math.max(m.startY, m.currY);
            if (maxX - minX > 8 && maxY - minY > 8) {
              const hits = slide.elements
                .filter(
                  (el) =>
                    el.visible &&
                    el.x < maxX &&
                    el.x + el.width > minX &&
                    el.y < maxY &&
                    el.y + el.height > minY,
                )
                .map((el) => el.id);
              onSelectIds(hits);
            }
          }
          return null;
        });
      } else if (drag.moved && drag.mode !== 'pan') {
        // Commit final transform to undo history stack
        onUpdateElements((els) => els, true);
      }
      setSmartGuides([]);
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [zoom, customFonts, slide.elements, slide.grid.snapEnabled, slide.grid.snapSensitivity, snapTargets, snapValue, onSelectIds, onUpdateElements]);

  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (editingTextId) setEditingTextId(null);
    if (spaceDown || e.button === 1) {
      e.preventDefault();
      dragRef.current = {
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPan: {...pan},
        initialElements: new Map(),
        moved: false,
      };
      return;
    }

    const canvasRect = canvasRef.current?.getBoundingClientRect();
    if (canvasRect) {
      const startX = (e.clientX - canvasRect.left) / zoom;
      const startY = (e.clientY - canvasRect.top) / zoom;
      onSelectIds([]);
      setMarquee({startX, startY, currX: startX, currY: startY});
      dragRef.current = {
        mode: 'marquee',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPan: {...pan},
        initialElements: new Map(),
        moved: false,
      };
    }
  };

  const handleElementPointerDown = (e: React.PointerEvent, el: SceneElement) => {
    e.stopPropagation();
    if (spaceDown) {
      handleStagePointerDown(e);
      return;
    }
    if (editingTextId && editingTextId !== el.id) {
      setEditingTextId(null);
    }

    // Group selection expansion
    let nextSelected: string[];
    const groupSiblings = el.groupId
      ? slide.elements.filter((item) => item.groupId === el.groupId).map((item) => item.id)
      : [el.id];

    if (e.shiftKey) {
      const set = new Set(selectedIds);
      if (set.has(el.id)) {
        groupSiblings.forEach((id) => set.delete(id));
      } else {
        groupSiblings.forEach((id) => set.add(id));
      }
      nextSelected = Array.from(set);
    } else if (selectedIds.includes(el.id)) {
      nextSelected = selectedIds;
    } else {
      nextSelected = groupSiblings;
    }

    onSelectIds(nextSelected);

    const initMap = new Map<string, SceneElement>();
    slide.elements.forEach((item) => {
      if (nextSelected.includes(item.id)) {
        initMap.set(item.id, {...item});
      }
    });

    dragRef.current = {
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPan: {...pan},
      initialElements: initMap,
      anchorEl: el,
      moved: false,
    };
  };

  const startResize = (e: React.PointerEvent, el: SceneElement, handle: HandleDir) => {
    e.stopPropagation();
    const initMap = new Map<string, SceneElement>();
    initMap.set(el.id, {...el});
    dragRef.current = {
      mode: 'resize',
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPan: {...pan},
      initialElements: initMap,
      anchorEl: el,
      moved: false,
    };
  };

  const startRotate = (e: React.PointerEvent, el: SceneElement) => {
    e.stopPropagation();
    const initMap = new Map<string, SceneElement>();
    initMap.set(el.id, {...el});
    dragRef.current = {
      mode: 'rotate',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPan: {...pan},
      initialElements: initMap,
      anchorEl: el,
      moved: false,
    };
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.05 : 0.05;
      setZoom((z) => Number(Math.max(0.2, Math.min(1.5, z + delta)).toFixed(3)));
    }
  };

  const orderedElements = useMemo(
    () => [...slide.elements].filter((e) => e.visible).sort((a, b) => a.zIndex - b.zIndex),
    [slide.elements],
  );

  const editingTextEl = useMemo(
    () =>
      editingTextId
        ? (slide.elements.find((e) => e.id === editingTextId && e.type === 'text') as
            | TextElement
            | undefined)
        : undefined,
    [editingTextId, slide.elements],
  );

  const handles: Array<{dir: HandleDir; style: React.CSSProperties; cursor: string; sizeClass: string; title: string}> = [
    {dir: 'nw', style: {left: -5, top: -5}, cursor: 'nwse-resize', sizeClass: 'w-2.5 h-2.5', title: 'Zoom proportionally'},
    {dir: 'n', style: {left: '50%', top: -3, transform: 'translateX(-50%)'}, cursor: 'ns-resize', sizeClass: 'w-4 h-1.5', title: 'Fit text to upper vertical space'},
    {dir: 'ne', style: {right: -5, top: -5}, cursor: 'nesw-resize', sizeClass: 'w-2.5 h-2.5', title: 'Zoom proportionally'},
    {dir: 'e', style: {right: -3, top: '50%', transform: 'translateY(-50%)'}, cursor: 'ew-resize', sizeClass: 'w-1.5 h-4', title: 'Reflow text width dynamically'},
    {dir: 'se', style: {right: -5, bottom: -5}, cursor: 'nwse-resize', sizeClass: 'w-2.5 h-2.5', title: 'Zoom proportionally'},
    {dir: 's', style: {left: '50%', bottom: -3, transform: 'translateX(-50%)'}, cursor: 'ns-resize', sizeClass: 'w-4 h-1.5', title: 'Fit text to lower vertical space'},
    {dir: 'sw', style: {left: -5, bottom: -5}, cursor: 'nesw-resize', sizeClass: 'w-2.5 h-2.5', title: 'Zoom proportionally'},
    {dir: 'w', style: {left: -3, top: '50%', transform: 'translateY(-50%)'}, cursor: 'ew-resize', sizeClass: 'w-1.5 h-4', title: 'Reflow text width dynamically'},
  ];

  return (
    <div className="relative flex-1 flex flex-col bg-[#E8E6DF] overflow-hidden select-none">
      {/* Interactive Pan/Zoom Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onWheel={handleWheel}
        className={`relative flex-1 flex items-center justify-center overflow-hidden ${
          spaceDown ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        }`}
      >
        <div
          style={{
            width: CANVAS_WIDTH * zoom,
            height: CANVAS_HEIGHT * zoom,
            transform: `translate(${pan.x}px, ${pan.y}px)`,
          }}
          className="relative shadow-[0_14px_38px_rgba(20,20,20,0.14)] ring-1 ring-black/10 bg-white shrink-0"
        >
          {/* Canonical Deterministic Canvas2D Output */}
          <canvas
            ref={canvasRef}
            style={{width: CANVAS_WIDTH * zoom, height: CANVAS_HEIGHT * zoom}}
            className="block pointer-events-none"
          />

          {/* Interactive Vector Selection & Manipulation Overlay (1:1 mapped, NEVER exported) */}
          <div className="absolute inset-0">
            {orderedElements.map((el) => {
              const isSelected = selectedIds.includes(el.id);
              const isSingleSelected = isSelected && selectedIds.length === 1;
              return (
                <div
                  key={el.id}
                  onPointerDown={(e) => handleElementPointerDown(e, el)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (el.type === 'text' && !el.lockedContent) {
                      setEditingTextId(el.id);
                    }
                  }}
                  style={{
                    left: el.x * zoom,
                    top: el.y * zoom,
                    width: Math.max(8, el.width * zoom),
                    height: Math.max(8, el.height * zoom),
                    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                    zIndex: isSelected ? 200 + el.zIndex : el.zIndex,
                  }}
                  className={`absolute group ${
                    isSelected
                      ? 'outline outline-[1.5px] outline-[#E63B25]'
                      : 'hover:outline hover:outline-1 hover:outline-[#1648D4]/55'
                  }`}
                >
                  {isSelected && el.lockedPosition && (
                    <div className="absolute -top-6 left-0 flex items-center gap-1 bg-[#141414] text-white px-1.5 py-0.5 text-[10px] font-studio-mono whitespace-nowrap">
                      <Lock className="w-2.5 h-2.5" />
                      <span>Locked Pos</span>
                    </div>
                  )}

                  {isSingleSelected && !el.lockedPosition && (
                    <>
                      {handles.map((h) => (
                        <div
                          key={h.dir}
                          title={el.type === 'text' ? h.title : undefined}
                          onPointerDown={(e) => startResize(e, el, h.dir)}
                          style={{...h.style, cursor: h.cursor}}
                          className={`absolute ${h.sizeClass} bg-white border-[1.5px] border-[#E63B25] z-30`}
                        />
                      ))}

                      {/* Rotation handle */}
                      <div
                        onPointerDown={(e) => startRotate(e, el)}
                        title="Rotate element (Hold Shift for 15° snap)"
                        className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 bg-white border border-[#141414] flex items-center justify-center cursor-crosshair hover:bg-[#E63B25] hover:text-white hover:border-[#E63B25]"
                      >
                        <RotateCw className="w-3 h-3" />
                      </div>
                    </>
                  )}
                </div>
              );
            })}

            {/* Inline Double-Click Text Editor */}
            {editingTextEl && (
              <textarea
                autoFocus
                data-canvas-inline-editor="true"
                value={editingTextEl.content}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateElements(
                    (els) =>
                      els.map((item) =>
                        item.id === editingTextEl.id && item.type === 'text'
                          ? {...item, content: val}
                          : item,
                      ),
                    false,
                  );
                }}
                onBlur={() => {
                  onUpdateElements((els) => els, true);
                  setEditingTextId(null);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  left: editingTextEl.x * zoom,
                  top: editingTextEl.y * zoom,
                  width: Math.max(120, editingTextEl.width * zoom),
                  height: Math.max(48, editingTextEl.height * zoom),
                  fontSize: Math.max(12, editingTextEl.fontSize * zoom),
                  lineHeight: editingTextEl.lineHeight,
                  letterSpacing: `${editingTextEl.letterSpacing}em`,
                  fontFamily: editingTextEl.fontFamily,
                  fontWeight: editingTextEl.fontWeight,
                  fontStyle: editingTextEl.fontStyle === 'italic' ? 'italic' : 'normal',
                  textDecoration: editingTextEl.textDecoration,
                  textTransform: editingTextEl.textTransform,
                  textAlign: editingTextEl.align,
                  color: editingTextEl.color,
                  backgroundColor: editingTextEl.backgroundColor || slide.backgroundColor,
                  zIndex: 500,
                }}
                className="absolute p-1 border-2 border-[#E63B25] outline-none resize-none shadow-md"
              />
            )}

            {/* Smart Snap Alignment Guides */}
            {smartGuides.map((g, i) =>
              g.axis === 'x' ? (
                <div
                  key={`gx-${i}`}
                  style={{left: g.pos * zoom}}
                  className="absolute top-0 bottom-0 w-px bg-[#E63B25] pointer-events-none z-40"
                />
              ) : (
                <div
                  key={`gy-${i}`}
                  style={{top: g.pos * zoom}}
                  className="absolute left-0 right-0 h-px bg-[#E63B25] pointer-events-none z-40"
                />
              ),
            )}

            {/* Marquee Selection Box */}
            {marquee && (
              <div
                style={{
                  left: Math.min(marquee.startX, marquee.currX) * zoom,
                  top: Math.min(marquee.startY, marquee.currY) * zoom,
                  width: Math.abs(marquee.currX - marquee.startX) * zoom,
                  height: Math.abs(marquee.currY - marquee.startY) * zoom,
                }}
                className="absolute border border-[#1648D4] bg-[#1648D4]/10 pointer-events-none z-40"
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Docked Canvas Utility Strip */}
      <div className="h-10 bg-[#FAF9F6] border-t border-[#DCD9D0] px-3 flex items-center justify-between gap-4 text-xs">
        {/* Left: Quick Insert Elements */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onQuickAdd('text')}
            title="Insert Text Frame"
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#141414] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0"
          >
            <TypeIcon className="w-3.5 h-3.5" />
            <span>Text</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickAdd('shape')}
            title="Insert Geometric Plane"
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#141414] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0"
          >
            <Square className="w-3.5 h-3.5" />
            <span>Shape</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickAdd('rule')}
            title="Insert Hairline Rule"
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#141414] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0"
          >
            <RuleIcon className="w-3.5 h-3.5" />
            <span>Rule</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickAdd('image')}
            title="Insert Image Plate"
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#141414] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Photo</span>
          </button>
        </div>

        {/* Center: Guides & Snap Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleEditorGuides}
            className={`flex items-center gap-1.5 px-2.5 py-1 border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
              slide.grid.visibleInEditor
                ? 'bg-[#141414] text-white border-[#141414]'
                : 'bg-white text-[#4A4842] border-[#DCD9D0] hover:border-[#141414]'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>Guides</span>
          </button>
          <button
            type="button"
            onClick={onToggleSnap}
            className={`flex items-center gap-1.5 px-2.5 py-1 border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
              slide.grid.snapEnabled
                ? 'bg-[#141414] text-white border-[#141414]'
                : 'bg-white text-[#4A4842] border-[#DCD9D0] hover:border-[#141414]'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>Snap</span>
          </button>
          <span className="hidden xl:inline text-[11px] text-[#7A776E] font-studio-mono">
            4:5 · T Text · R Shape · L Rule · Ctrl+B/I/U Format · Ctrl+C/V/D/G · Space Pan
          </span>
        </div>

        {/* Right: Zoom Controls */}
        <div className="flex items-center gap-1 font-studio-mono">
          <button
            type="button"
            onClick={() => setZoom((z) => Number(Math.max(0.2, z - 0.08).toFixed(3)))}
            title="Zoom Out"
            className="p-1.5 hover:bg-[#EAE8E1] text-[#141414]"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-12 text-center text-[11px] tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Number(Math.min(1.4, z + 0.08).toFixed(3)))}
            title="Zoom In"
            className="p-1.5 hover:bg-[#EAE8E1] text-[#141414]"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={fitToScreen}
            title="Fit Canvas to Screen"
            className="flex items-center gap-1 px-2 py-1 hover:bg-[#EAE8E1] text-[11px]"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Fit</span>
          </button>
          <button
            type="button"
            onClick={() => setPan({x: 0, y: 0})}
            title="Reset Pan"
            className="p-1.5 hover:bg-[#EAE8E1]"
          >
            <Move className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
