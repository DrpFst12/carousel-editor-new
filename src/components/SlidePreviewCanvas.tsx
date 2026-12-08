import React, {useEffect, useRef} from 'react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FontDefinition,
  SlideScene,
} from '../types/scene';
import {preloadSlideImages, renderSlideToCanvas} from '../engine/canvasRenderer';
import {slideHasActiveGif} from '../engine/gifEngine';

interface SlidePreviewCanvasProps {
  slide: SlideScene;
  customFonts?: FontDefinition[];
  scale?: number;
  includeEditorGuides?: boolean;
  useBaseline?: boolean;
  className?: string;
}

export const SlidePreviewCanvas: React.FC<SlidePreviewCanvasProps> = React.memo(
  ({
    slide,
    customFonts = [],
    scale = 0.35,
    includeEditorGuides = false,
    useBaseline = false,
    className = '',
  }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
      let cancelled = false;
      let rafId: number | null = null;
      let lastDrawTime = 0;
      const startTime = performance.now();
      const hasGif = slideHasActiveGif(slide);
      const frameInterval = scale < 0.25 ? 110 : 48;

      const draw = (timeMs = 0) => {
        if (cancelled || !canvasRef.current) return;
        renderSlideToCanvas(canvasRef.current, slide, {
          scale,
          includeEditorGuides,
          customFonts,
          useBaseline,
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
            if (now - lastDrawTime >= frameInterval) {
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
    }, [slide, customFonts, scale, includeEditorGuides, useBaseline]);

    return (
      <canvas
        ref={canvasRef}
        width={Math.round(CANVAS_WIDTH * scale)}
        height={Math.round(CANVAS_HEIGHT * scale)}
        className={`block w-full h-auto aspect-[4/5] ${className}`}
      />
    );
  },
);

SlidePreviewCanvas.displayName = 'SlidePreviewCanvas';
