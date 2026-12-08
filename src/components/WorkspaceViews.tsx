import React, {useEffect, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  RotateCcw,
  SplitSquareHorizontal,
} from 'lucide-react';
import {
  CarouselProject,
  LayoutArchetypeId,
  WorkspaceMode,
} from '../types/scene';
import {LAYOUT_ARCHETYPES} from '../engine/layoutEngine';
import {validateSlide} from '../engine/validationEngine';
import {SlidePreviewCanvas} from './SlidePreviewCanvas';

interface WorkspaceViewsProps {
  mode: Exclude<WorkspaceMode, 'editor'>;
  project: CarouselProject;
  activeSlideIndex: number;
  onSelectSlide: (idx: number, openEditor?: boolean) => void;
  onChangeSlideArchetype: (idx: number, archetype: LayoutArchetypeId) => void;
  onRegenerateSlide: (idx: number) => void;
  onResetSlideBaseline: (idx: number) => void;
}

export const WorkspaceViews: React.FC<WorkspaceViewsProps> = ({
  mode,
  project,
  activeSlideIndex,
  onSelectSlide,
  onChangeSlideArchetype,
  onRegenerateSlide,
  onResetSlideBaseline,
}) => {
  const [compareRightIdx, setCompareRightIdx] = useState(
    Math.min(project.slides.length - 1, activeSlideIndex === 0 ? 1 : 0),
  );
  const [splitPct, setSplitPct] = useState(50);

  // Keyboard navigation in Presentation Preview
  useEffect(() => {
    if (mode !== 'presentation') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        onSelectSlide(Math.min(project.slides.length - 1, activeSlideIndex + 1));
      } else if (e.key === 'ArrowLeft') {
        onSelectSlide(Math.max(0, activeSlideIndex - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, activeSlideIndex, project.slides.length, onSelectSlide]);

  if (mode === 'presentation') {
    const slide = project.slides[activeSlideIndex];
    return (
      <div className="flex-1 bg-[#141414] text-[#F2F0EA] flex flex-col items-center justify-between p-6 overflow-hidden">
        <div className="w-full max-w-5xl flex items-center justify-between text-xs font-studio-mono text-[#9E9B92]">
          <span>{project.name}</span>
          <span className="tabular-nums">
            SLIDE {String(activeSlideIndex + 1).padStart(2, '0')} /{' '}
            {String(project.slides.length).padStart(2, '0')} · {slide.role.toUpperCase()}
          </span>
        </div>

        <div className="flex-1 w-full flex items-center justify-center gap-6 min-h-0 py-4">
          <button
            type="button"
            disabled={activeSlideIndex === 0}
            onClick={() => onSelectSlide(activeSlideIndex - 1)}
            className="p-3 border border-white/20 hover:bg-white hover:text-[#141414] disabled:opacity-25 transition-colors"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="h-full max-h-[76vh] aspect-[4/5] shadow-2xl ring-1 ring-white/15">
            <SlidePreviewCanvas
              slide={slide}
              customFonts={project.customFonts}
              scale={0.85}
              className="h-full w-auto"
            />
          </div>

          <button
            type="button"
            disabled={activeSlideIndex >= project.slides.length - 1}
            onClick={() => onSelectSlide(activeSlideIndex + 1)}
            className="p-3 border border-white/20 hover:bg-white hover:text-[#141414] disabled:opacity-25 transition-colors"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {project.slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSlide(i)}
              className={`h-1.5 transition-all ${
                i === activeSlideIndex ? 'w-8 bg-[#E63B25]' : 'w-3 bg-white/25 hover:bg-white/60'
              }`}
              aria-label={`Jump to slide ${i + 1}`}
            />
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'overview') {
    return (
      <div className="flex-1 bg-[#E8E6DF] overflow-x-auto overflow-y-hidden p-8 flex items-center gap-6">
        {project.slides.map((slide, idx) => {
          const archetypeName =
            LAYOUT_ARCHETYPES.find((a) => a.id === slide.archetypeId)?.name || slide.archetypeId;
          const isActive = idx === activeSlideIndex;
          return (
            <div
              key={slide.id}
              className={`w-[320px] shrink-0 bg-[#FAF9F6] border transition-colors ${
                isActive ? 'border-[#E63B25] ring-1 ring-[#E63B25]' : 'border-[#DCD9D0]'
              }`}
            >
              <div className="px-3 py-2 border-b border-[#DCD9D0] flex items-center justify-between text-[11px] font-studio-mono">
                <span className="font-semibold">
                  {String(idx + 1).padStart(2, '0')} · {slide.role.toUpperCase()}
                </span>
                <div className="flex items-center gap-1.5">
                  {slide.locked && <Lock className="w-3 h-3 text-[#E63B25]" />}
                  <button
                    type="button"
                    onClick={() => onRegenerateSlide(idx)}
                    title="Regenerate slide layout"
                    className="p-1 hover:bg-[#EAE8E1]"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectSlide(idx, true)}
                className="block w-full text-left p-2 bg-[#EFECE4]"
              >
                <SlidePreviewCanvas
                  slide={slide}
                  customFonts={project.customFonts}
                  scale={0.42}
                />
              </button>
              <div className="px-3 py-2.5 flex items-center justify-between gap-2 text-[11px] border-t border-[#DCD9D0]">
                <span className="truncate text-[#55534B]">{archetypeName}</span>
                <select
                  value={slide.archetypeId}
                  onChange={(e) =>
                    onChangeSlideArchetype(idx, e.target.value as LayoutArchetypeId)
                  }
                  className="bg-white border border-[#DCD9D0] px-1.5 py-0.5 text-[11px] max-w-[130px]"
                >
                  {[slide.archetypeId, ...slide.alternativeArchetypes].map((aid) => (
                    <option key={aid} value={aid}>
                      {LAYOUT_ARCHETYPES.find((a) => a.id === aid)?.name || aid}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (mode === 'compare') {
    const leftSlide = project.slides[activeSlideIndex];
    const safeRightIdx = Math.min(project.slides.length - 1, Math.max(0, compareRightIdx));
    const rightSlide = project.slides[safeRightIdx];
    const leftVal = validateSlide(leftSlide, project.customFonts);
    const rightVal = validateSlide(rightSlide, project.customFonts);

    return (
      <div className="flex-1 bg-[#E8E6DF] overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-studio-display text-sm font-bold tracking-tight">
              Side-by-Side Editorial Rhythm Comparison
            </h2>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-2">
                <span className="text-[#66635B]">Left:</span>
                <select
                  value={activeSlideIndex}
                  onChange={(e) => onSelectSlide(Number(e.target.value))}
                  className="bg-white border border-[#DCD9D0] px-2 py-1 text-xs font-studio-mono"
                >
                  {project.slides.map((s, i) => (
                    <option key={s.id} value={i}>
                      Slide {String(i + 1).padStart(2, '0')} — {s.role}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-[#66635B]">Right:</span>
                <select
                  value={safeRightIdx}
                  onChange={(e) => setCompareRightIdx(Number(e.target.value))}
                  className="bg-white border border-[#DCD9D0] px-2 py-1 text-xs font-studio-mono"
                >
                  {project.slides.map((s, i) => (
                    <option key={s.id} value={i}>
                      Slide {String(i + 1).padStart(2, '0')} — {s.role}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {slide: leftSlide, idx: activeSlideIndex, val: leftVal},
              {slide: rightSlide, idx: safeRightIdx, val: rightVal},
            ].map(({slide, idx, val}, side) => (
              <div key={`${side}-${slide.id}`} className="bg-[#FAF9F6] border border-[#DCD9D0] p-4">
                <div className="flex items-center justify-between text-xs font-studio-mono mb-3">
                  <span className="font-semibold">
                    SLIDE {String(idx + 1).padStart(2, '0')} · {slide.archetypeId}
                  </span>
                  <span className="text-[#66635B] tabular-nums">
                    Density {Math.round(val.textDensityRatio * 100)}% · Contrast {val.lowestContrastRatio}:1
                  </span>
                </div>
                <SlidePreviewCanvas
                  slide={slide}
                  customFonts={project.customFonts}
                  scale={0.55}
                  className="border border-black/10"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'before-after') {
    const slide = project.slides[activeSlideIndex];
    const hasBaseline = Boolean(slide.baselineElements && slide.baselineElements.length > 0);

    return (
      <div className="flex-1 bg-[#E8E6DF] overflow-y-auto p-6 flex flex-col items-center">
        <div className="w-full max-w-3xl flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <SplitSquareHorizontal className="w-4 h-4" />
            <h2 className="font-studio-display text-sm font-bold">
              Before & After — Slide {String(activeSlideIndex + 1).padStart(2, '0')}
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="font-studio-mono text-[#66635B] tabular-nums">
              Split {splitPct}%
            </span>
            <input
              type="range"
              min={5}
              max={95}
              value={splitPct}
              onChange={(e) => setSplitPct(Number(e.target.value))}
              className="w-36"
            />
            {hasBaseline && (
              <button
                type="button"
                onClick={() => onResetSlideBaseline(activeSlideIndex)}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] text-xs"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restore Baseline</span>
              </button>
            )}
          </div>
        </div>

        <div className="relative w-full max-w-[460px] aspect-[4/5] bg-white shadow-lg border border-black/15 overflow-hidden">
          {/* After (Current) */}
          <div className="absolute inset-0">
            <SlidePreviewCanvas
              slide={slide}
              customFonts={project.customFonts}
              scale={0.65}
            />
          </div>

          {/* Before (Generated Baseline) clipped */}
          <div
            style={{clipPath: `inset(0 ${100 - splitPct}% 0 0)`}}
            className="absolute inset-0"
          >
            <SlidePreviewCanvas
              slide={slide}
              customFonts={project.customFonts}
              scale={0.65}
              useBaseline={true}
            />
          </div>

          {/* Divider line */}
          <div
            style={{left: `${splitPct}%`}}
            className="absolute top-0 bottom-0 w-0.5 bg-[#E63B25] pointer-events-none"
          />

          <div className="absolute top-3 left-3 bg-[#141414]/85 text-white px-2 py-0.5 text-[10px] font-studio-mono">
            BEFORE (BASELINE)
          </div>
          <div className="absolute top-3 right-3 bg-[#E63B25] text-white px-2 py-0.5 text-[10px] font-studio-mono">
            AFTER (CURRENT)
          </div>
        </div>
      </div>
    );
  }

  // Grid Overview Mode
  return (
    <div className="flex-1 bg-[#E8E6DF] overflow-y-auto p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-studio-display text-sm font-bold">
            Publication Contact Sheet — {project.slides.length} Slides (4:5 Portrait)
          </h2>
          <span className="text-xs font-studio-mono text-[#66635B]">
            Click any slide to open in Single Slide Editor
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {project.slides.map((slide, idx) => {
            const report = validateSlide(slide, project.customFonts);
            const isActive = idx === activeSlideIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => onSelectSlide(idx, true)}
                className={`text-left bg-[#FAF9F6] border p-2 transition-colors ${
                  isActive
                    ? 'border-[#E63B25] ring-1 ring-[#E63B25]'
                    : 'border-[#DCD9D0] hover:border-[#141414]'
                }`}
              >
                <SlidePreviewCanvas
                  slide={slide}
                  customFonts={project.customFonts}
                  scale={0.34}
                  className="border border-black/10"
                />
                <div className="mt-2 flex items-center justify-between text-[11px] font-studio-mono">
                  <span className="font-semibold">
                    {String(idx + 1).padStart(2, '0')} · {slide.role}
                  </span>
                  <span className={report.valid ? 'text-[#5C5952]' : 'text-[#C62828]'}>
                    {report.valid ? 'OK' : `${report.issues.length} issue`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
