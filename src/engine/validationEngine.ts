import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FontDefinition,
  SceneElement,
  SlideScene,
  TextElement,
  ValidationIssue,
  ValidationReport,
} from '../types/scene';
import {ensureContrast, getContrastRatio} from './colorEngine';
import {MIN_READABLE_FONT_SIZE} from './fontRegistry';
import {fitTextFontSize, measureWrappedText} from './textMeasure';

function rectsOverlap(
  a: {x: number; y: number; width: number; height: number},
  b: {x: number; y: number; width: number; height: number},
  pad = 4,
): boolean {
  return (
    a.x + pad < b.x + b.width &&
    a.x + a.width - pad > b.x &&
    a.y + pad < b.y + b.height &&
    a.y + a.height - pad > b.y
  );
}

export function getEffectiveSlideBackgroundColor(slide: SlideScene): string {
  if (slide.background?.mode === 'photo' && slide.background.photoSrc) {
    const scrim = slide.background.scrim || 'dark-scrim';
    if (scrim === 'light-scrim' || scrim === 'frosted-band') {
      return slide.background.scrimColor || '#F4F2EC';
    }
    if (scrim === 'duotone-tint') {
      return slide.background.scrimColor || '#1C1B18';
    }
    return slide.background.scrimColor || '#141414';
  }
  if (slide.background?.mode === 'gradient' && slide.background.gradientColorA) {
    return slide.background.gradientColorA;
  }
  return slide.backgroundColor;
}

export function validateSlide(
  slide: SlideScene,
  customFonts: FontDefinition[] = [],
): ValidationReport {
  const issues: ValidationIssue[] = [];
  let lowestContrast = 21;
  let totalTextArea = 0;
  let recommendSplitSlide = false;

  const visibleElements = slide.elements.filter((e) => e.visible);

  for (const el of visibleElements) {
    // 1. Invalid dimensions
    if (el.width <= 0 || el.height <= 0) {
      issues.push({
        id: `dim-${el.id}`,
        severity: 'error',
        code: 'INVALID_DIMENSIONS',
        elementId: el.id,
        message: `${el.name} has invalid dimensions (${Math.round(el.width)}×${Math.round(el.height)}).`,
        suggestion: 'Reset element size to positive canvas dimensions.',
      });
    }

    // 2. Out-of-canvas check (skip decorative/experimental bleed elements)
    if (!el.experimental && el.type === 'text') {
      if (
        el.x < -12 ||
        el.y < -12 ||
        el.x + el.width > CANVAS_WIDTH + 12 ||
        el.y + el.height > CANVAS_HEIGHT + 12
      ) {
        issues.push({
          id: `bounds-${el.id}`,
          severity: 'warning',
          code: 'OUT_OF_CANVAS',
          elementId: el.id,
          message: `"${el.name}" extends outside the 4:5 safe canvas frame.`,
          suggestion: 'Pull text frame inside outer grid margins.',
        });
      }
    }

    // 3. Missing image asset check
    if (el.type === 'image' && !el.src) {
      issues.push({
        id: `asset-${el.id}`,
        severity: 'error',
        code: 'MISSING_ASSET',
        elementId: el.id,
        message: `Image frame "${el.name}" has no assigned visual asset.`,
        suggestion: 'Assign an image from Assets or switch to a typographic layout.',
      });
    }

    // 4. Text checks: overflow, micro typography, contrast
    if (el.type === 'text') {
      const measured = measureWrappedText(el, customFonts);
      totalTextArea += el.width * Math.min(el.height, measured.totalHeight);

      if (measured.overflowsHeight || measured.overflowsWidth) {
        issues.push({
          id: `overflow-${el.id}`,
          severity: 'error',
          code: 'TEXT_OVERFLOW',
          elementId: el.id,
          message: `"${el.name}" overflows its bounding box (${Math.round(measured.totalHeight)}px needed vs ${Math.round(el.height)}px available).`,
          suggestion: 'Run Auto-Fix or split dense copywriting across an additional slide.',
        });
        if (el.role === 'body' && measured.totalHeight > el.height * 1.45) {
          recommendSplitSlide = true;
        }
      }

      const floor = MIN_READABLE_FONT_SIZE[el.role] ?? 15;
      if (el.fontSize < floor) {
        issues.push({
          id: `micro-${el.id}`,
          severity: 'warning',
          code: 'MICRO_TYPOGRAPHY',
          elementId: el.id,
          message: `"${el.name}" is ${el.fontSize}px, below the ${floor}px editorial readability floor.`,
          suggestion: `Increase font size to at least ${floor}px or split copy into two slides.`,
        });
      }

      // Contrast against element background or effective slide background / photo scrim
      let slideEffectiveBg = slide.backgroundColor;
      if (slide.background?.mode === 'photo' && slide.background.photoSrc) {
        const scrim = slide.background.scrim || 'dark-scrim';
        if (scrim === 'light-scrim' || scrim === 'frosted-band') {
          slideEffectiveBg = slide.background.scrimColor || '#F4F2EC';
        } else if (scrim === 'duotone-tint') {
          slideEffectiveBg = slide.background.scrimColor || '#1C1B18';
        } else {
          slideEffectiveBg = slide.background.scrimColor || '#141414';
        }
      } else if (slide.background?.mode === 'gradient' && slide.background.gradientColorA) {
        slideEffectiveBg = slide.background.gradientColorA;
      }
      const bgHex = el.backgroundColor || slideEffectiveBg;
      const ratio = getContrastRatio(el.color, bgHex);
      if (ratio < lowestContrast) lowestContrast = ratio;
      const isLarge = el.fontSize >= 36 || (el.fontSize >= 28 && el.fontWeight >= 600);
      const minTarget = isLarge ? 3.0 : 4.5;
      if (ratio < minTarget) {
        issues.push({
          id: `contrast-${el.id}`,
          severity: 'warning',
          code: 'LOW_CONTRAST',
          elementId: el.id,
          message: `"${el.name}" contrast ratio is ${ratio}:1 (WCAG target ${minTarget}:1).`,
          suggestion: 'Auto-adjust lightness while preserving hue character.',
        });
      }
    }
  }

  // 5. Unintended collision detection among non-experimental text elements
  const textEls = visibleElements.filter(
    (e): e is TextElement => e.type === 'text' && !e.experimental && e.rotation === 0,
  );
  for (let i = 0; i < textEls.length; i++) {
    for (let j = i + 1; j < textEls.length; j++) {
      const a = textEls[i];
      const b = textEls[j];
      if (a.groupId && a.groupId === b.groupId) continue;
      if (rectsOverlap(a, b, 6)) {
        issues.push({
          id: `collision-${a.id}-${b.id}`,
          severity: 'error',
          code: 'ELEMENT_COLLISION',
          elementId: b.id,
          message: `"${a.name}" overlaps "${b.name}" unintentionally.`,
          suggestion: 'Auto-resolve vertical spacing or switch layout alternative.',
        });
      }
    }
  }

  // 6. Visual density check
  const densityRatio = Number((totalTextArea / (CANVAS_WIDTH * CANVAS_HEIGHT)).toFixed(2));
  if (densityRatio > 0.68) {
    recommendSplitSlide = true;
    issues.push({
      id: `density-${slide.id}`,
      severity: 'warning',
      code: 'HIGH_DENSITY',
      message: `Slide text coverage is high (${Math.round(densityRatio * 100)}% of canvas).`,
      suggestion: 'Split this slide into two slides to restore editorial breathing room.',
    });
  }

  return {
    valid: issues.filter((i) => i.severity === 'error').length === 0,
    issues,
    textDensityRatio: densityRatio,
    lowestContrastRatio: lowestContrast,
    recommendSplitSlide,
  };
}

/**
 * Deterministic Layout Validation Auto-Resolver (Section 17 priorities 1-6):
 * 1. Optimize line breaks (handled inside measureWrappedText)
 * 2. Expand text box height cleanly inside margins when space permits
 * 3. Reflow colliding vertical text blocks downward
 * 4. Adjust spacing/line-height slightly within editorial bounds
 * 5. Fit font size without violating readability floors
 * 6. Fix WCAG text contrast preserving hue
 */
export function autoResolveSlideElements(
  elements: SceneElement[],
  backgroundColor: string,
  marginBottom: number,
  customFonts: FontDefinition[] = [],
): SceneElement[] {
  const next: SceneElement[] = elements.map((el) => ({...el}));

  // Step A: Fit text boxes and check contrast
  for (let i = 0; i < next.length; i++) {
    const el = next[i];
    if (el.type !== 'text' || !el.visible) continue;

    // Contrast preservation if style is not locked
    if (!el.lockedStyle && !el.experimental) {
      const bg = el.backgroundColor || backgroundColor;
      const isLarge = el.fontSize >= 36 || (el.fontSize >= 28 && el.fontWeight >= 600);
      const target = isLarge ? 3.0 : 4.5;
      const fixed = ensureContrast(el.color, bg, target);
      if (fixed.adjusted) {
        el.color = fixed.hex;
      }
    }

    // Overflow resolution if position/style not locked
    const measured = measureWrappedText(el, customFonts);
    if (measured.overflowsHeight || measured.overflowsWidth) {
      // Priority 2: expand box height if room remains before bottom margin
      const maxBoxHeight = Math.max(el.height, CANVAS_HEIGHT - marginBottom - el.y - 36);
      if (!el.lockedPosition && measured.totalHeight + (el.paddingY ?? 0) * 2 <= maxBoxHeight) {
        el.height = Math.ceil(measured.totalHeight + (el.paddingY ?? 0) * 2 + 8);
      } else if (!el.lockedStyle) {
        // Priority 4 & 5: slightly tighten leading then scale font down to safe floor
        if (el.lineHeight > 1.28 && el.role === 'body') {
          el.lineHeight = Number(Math.max(1.28, el.lineHeight - 0.1).toFixed(2));
        }
        const fitted = fitTextFontSize(el, customFonts);
        el.fontSize = fitted.fontSize;
        if (!el.lockedPosition && fitted.requiredHeight > el.height) {
          el.height = Math.min(maxBoxHeight, Math.ceil(fitted.requiredHeight + 6));
        }
      }
    }
  }

  // Step B: Resolve vertical collisions among non-experimental, non-locked text blocks
  const nonExpTexts = next
    .filter(
      (e): e is TextElement =>
        e.type === 'text' && e.visible && !e.experimental && e.rotation === 0,
    )
    .sort((a, b) => a.y - b.y);

  for (let i = 0; i < nonExpTexts.length; i++) {
    for (let j = i + 1; j < nonExpTexts.length; j++) {
      const topEl = nonExpTexts[i];
      const botEl = nonExpTexts[j];
      if (botEl.lockedPosition) continue;
      if (topEl.groupId && topEl.groupId === botEl.groupId) continue;

      const measuredTop = measureWrappedText(topEl, customFonts);
      const effectiveTopBottom =
        topEl.y + Math.min(topEl.height, measuredTop.totalHeight + (topEl.paddingY ?? 0) * 2);

      const horizontalOverlap =
        topEl.x + 8 < botEl.x + botEl.width && topEl.x + topEl.width - 8 > botEl.x;

      if (horizontalOverlap && botEl.y < effectiveTopBottom + 18) {
        const pushY = Math.ceil(effectiveTopBottom + 24);
        const maxBottom = CANVAS_HEIGHT - marginBottom - 28;
        if (pushY + 40 < maxBottom) {
          const delta = pushY - botEl.y;
          botEl.y = pushY;
          botEl.height = Math.max(40, Math.min(botEl.height, maxBottom - botEl.y));
          // Re-fit if reduced height caused overflow
          if (delta > 0 && !botEl.lockedStyle) {
            const refit = fitTextFontSize(botEl, customFonts);
            botEl.fontSize = refit.fontSize;
          }
        }
      }
    }
  }

  return next;
}
