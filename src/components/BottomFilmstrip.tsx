import React, {useState} from 'react';
import {AlertTriangle, Copy, Lock, Plus, Trash2} from 'lucide-react';
import {CarouselProject} from '../types/scene';
import {validateSlide} from '../engine/validationEngine';
import {SlidePreviewCanvas} from './SlidePreviewCanvas';

interface BottomFilmstripProps {
  project: CarouselProject;
  activeSlideIndex: number;
  onSelectSlide: (idx: number) => void;
  onReorderSlide: (from: number, to: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (idx: number) => void;
  onDeleteSlide: (idx: number) => void;
}

export const BottomFilmstrip: React.FC<BottomFilmstripProps> = ({
  project,
  activeSlideIndex,
  onSelectSlide,
  onReorderSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  return (
    <div className="h-[136px] bg-[#FAF9F6] border-t border-[#DCD9D0] px-4 py-2 flex items-center gap-3 overflow-x-auto shrink-0">
      {project.slides.map((slide, idx) => {
        const active = idx === activeSlideIndex;
        const report = validateSlide(slide, project.customFonts);
        const isDragOver = overIndex === idx && dragIndex !== null && dragIndex !== idx;

        return (
          <div
            key={slide.id}
            draggable
            onDragStart={() => setDragIndex(idx)}
            onDragOver={(e) => {
              e.preventDefault();
              setOverIndex(idx);
            }}
            onDragLeave={() => setOverIndex(null)}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null && dragIndex !== idx) {
                onReorderSlide(dragIndex, idx);
              }
              setDragIndex(null);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
            onClick={() => onSelectSlide(idx)}
            className={`group relative shrink-0 w-[86px] flex flex-col gap-1 cursor-pointer transition-transform ${
              isDragOver ? 'ring-2 ring-[#1648D4] translate-x-1' : ''
            }`}
          >
            <div
              className={`relative border overflow-hidden bg-white ${
                active
                  ? 'border-[#E63B25] ring-1 ring-[#E63B25]'
                  : 'border-[#CBC8BE] hover:border-[#141414]'
              }`}
            >
              <SlidePreviewCanvas
                slide={slide}
                customFonts={project.customFonts}
                scale={0.18}
              />

              {/* Hover quick actions */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-1 right-1 hidden group-hover:flex items-center gap-0.5 bg-[#141414]/85 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => onDuplicateSlide(idx)}
                  title="Duplicate slide"
                  className="p-0.5 text-white hover:text-[#E4B343]"
                >
                  <Copy className="w-2.5 h-2.5" />
                </button>
                {project.slides.length > 2 && (
                  <button
                    type="button"
                    onClick={() => onDeleteSlide(idx)}
                    title="Delete slide"
                    className="p-0.5 text-white hover:text-[#E63B25]"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>

              {slide.locked && (
                <div className="absolute bottom-1 left-1 bg-[#141414]/80 text-white p-0.5">
                  <Lock className="w-2.5 h-2.5" />
                </div>
              )}

              {!report.valid && (
                <div
                  title={`${report.issues.length} validation issue(s)`}
                  className="absolute bottom-1 right-1 bg-[#C62828] text-white p-0.5"
                >
                  <AlertTriangle className="w-2.5 h-2.5" />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between px-0.5 font-studio-mono text-[10px]">
              <span className={active ? 'font-bold text-[#E63B25]' : 'text-[#4A4842]'}>
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="text-[9px] text-[#7A776E] truncate max-w-[54px] uppercase">
                {slide.role}
              </span>
            </div>
          </div>
        );
      })}

      {/* Add Slide Button */}
      {project.slides.length < 20 && (
        <button
          type="button"
          onClick={onAddSlide}
          className="shrink-0 w-[86px] h-[106px] -mt-3 border border-dashed border-[#B9B5AA] hover:border-[#141414] hover:bg-white flex flex-col items-center justify-center gap-1.5 text-[10px] font-medium text-[#55534B] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Slide</span>
        </button>
      )}
    </div>
  );
};
