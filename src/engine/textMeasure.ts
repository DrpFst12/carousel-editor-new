import {FontDefinition, TextElement} from '../types/scene';
import {getFontCssStack, MIN_READABLE_FONT_SIZE} from './fontRegistry';

let sharedMeasureCanvas: HTMLCanvasElement | null = null;
let sharedMeasureCtx: CanvasRenderingContext2D | null = null;

function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!sharedMeasureCanvas) {
    sharedMeasureCanvas = document.createElement('canvas');
    sharedMeasureCanvas.width = 2048;
    sharedMeasureCanvas.height = 128;
    sharedMeasureCtx = sharedMeasureCanvas.getContext('2d');
  }
  return sharedMeasureCtx;
}

export function applyTextTransform(
  text: string,
  transform: TextElement['textTransform'],
): string {
  switch (transform) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'capitalize':
      return text.replace(/\b\w/g, (ch) => ch.toUpperCase());
    default:
      return text;
  }
}

export function measureLineWidth(
  ctx: CanvasRenderingContext2D | null,
  line: string,
  fontSize: number,
  letterSpacingEm: number,
  wordSpacingPx: number,
): number {
  if (!line) return 0;
  if (!ctx) {
    return line.length * fontSize * 0.54;
  }
  const baseWidth = ctx.measureText(line).width;
  const letterExtra =
    line.length > 1 ? (line.length - 1) * (letterSpacingEm * fontSize) : 0;
  const spaceCount = (line.match(/ /g) || []).length;
  const wordExtra = spaceCount * wordSpacingPx;
  return baseWidth + letterExtra + wordExtra;
}

export interface WrappedParagraph {
  lines: string[];
}

export interface MeasuredTextLayout {
  paragraphs: WrappedParagraph[];
  totalLines: number;
  totalHeight: number;
  maxLineWidth: number;
  overflowsHeight: boolean;
  overflowsWidth: boolean;
  columns: string[][];
}

export function measureWrappedText(
  el: Pick<
    TextElement,
    | 'content'
    | 'fontFamily'
    | 'fontSize'
    | 'fontWeight'
    | 'fontStyle'
    | 'lineHeight'
    | 'letterSpacing'
    | 'wordSpacing'
    | 'textTransform'
    | 'width'
    | 'height'
    | 'paddingX'
    | 'paddingY'
    | 'paragraphSpacing'
    | 'columns'
    | 'columnGap'
  >,
  customFonts: FontDefinition[] = [],
): MeasuredTextLayout {
  const ctx = getMeasureCtx();
  const padX = el.paddingX ?? 0;
  const padY = el.paddingY ?? 0;
  const colCount = el.columns && el.columns > 1 ? el.columns : 1;
  const colGap = el.columnGap ?? 28;
  const availWidth = Math.max(
    40,
    (el.width - padX * 2 - colGap * (colCount - 1)) / colCount,
  );
  const availHeight = Math.max(20, el.height - padY * 2);

  if (ctx) {
    const style = el.fontStyle === 'italic' ? 'italic' : 'normal';
    ctx.font = `${style} ${el.fontWeight} ${el.fontSize}px ${getFontCssStack(
      el.fontFamily,
      customFonts,
    )}`;
  }

  const transformed = applyTextTransform(el.content || '', el.textTransform);
  const rawParagraphs = transformed.split(/\r?\n/);
  const paragraphs: WrappedParagraph[] = [];
  let maxLineWidth = 0;
  let overflowsWidth = false;

  for (const para of rawParagraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      paragraphs.push({lines: ['']});
      continue;
    }

    const words = trimmed.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      const w = measureLineWidth(
        ctx,
        candidate,
        el.fontSize,
        el.letterSpacing,
        el.wordSpacing,
      );

      if (w <= availWidth || !currentLine) {
        currentLine = candidate;
        if (w > availWidth && !currentLine.includes(' ')) {
          // Single long word wider than box — soft-break cleanly only if extreme
          overflowsWidth = true;
        }
      } else {
        const prevW = measureLineWidth(
          ctx,
          currentLine,
          el.fontSize,
          el.letterSpacing,
          el.wordSpacing,
        );
        if (prevW > maxLineWidth) maxLineWidth = prevW;
        lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) {
      const lastW = measureLineWidth(
        ctx,
        currentLine,
        el.fontSize,
        el.letterSpacing,
        el.wordSpacing,
      );
      if (lastW > maxLineWidth) maxLineWidth = lastW;
      if (lastW > availWidth + 2) overflowsWidth = true;
      lines.push(currentLine);
    }

    // Optical widow prevention for headlines / short paragraphs (>= 2 lines, last line is 1 short word)
    if (lines.length >= 2 && lines.length <= 5) {
      const lastLine = lines[lines.length - 1];
      const prevLine = lines[lines.length - 2];
      const prevWords = prevLine.split(' ');
      if (!lastLine.includes(' ') && lastLine.length <= 8 && prevWords.length >= 3) {
        const movedWord = prevWords.pop()!;
        const newPrev = prevWords.join(' ');
        const newLast = `${movedWord} ${lastLine}`;
        const newLastW = measureLineWidth(
          ctx,
          newLast,
          el.fontSize,
          el.letterSpacing,
          el.wordSpacing,
        );
        if (newLastW <= availWidth) {
          lines[lines.length - 2] = newPrev;
          lines[lines.length - 1] = newLast;
        }
      }
    }

    paragraphs.push({lines});
  }

  const lineH = el.fontSize * el.lineHeight;
  const paraGap = el.paragraphSpacing ?? Math.round(el.fontSize * 0.45);

  const flatLines: string[] = [];
  paragraphs.forEach((p, idx) => {
    p.lines.forEach((l) => flatLines.push(l));
    if (idx < paragraphs.length - 1) {
      flatLines.push('__PARA_BREAK__');
    }
  });

  // Distribute into columns if multi-column
  const columns: string[][] = Array.from({length: colCount}, () => []);
  if (colCount === 1) {
    columns[0] = flatLines;
  } else {
    const linesPerCol = Math.ceil(flatLines.length / colCount);
    for (let c = 0; c < colCount; c++) {
      columns[c] = flatLines.slice(c * linesPerCol, (c + 1) * linesPerCol);
    }
  }

  const columnHeights = columns.map((colLines) => {
    let h = 0;
    for (const l of colLines) {
      h += l === '__PARA_BREAK__' ? paraGap : lineH;
    }
    return h;
  });

  const totalHeight = Math.max(lineH, ...columnHeights);
  const totalLines = flatLines.filter((l) => l !== '__PARA_BREAK__').length;

  return {
    paragraphs,
    totalLines,
    totalHeight,
    maxLineWidth,
    overflowsHeight: totalHeight > availHeight + 4,
    overflowsWidth,
    columns,
  };
}

/**
 * Solves optimal font size within [minReadable, targetSize] so text fits cleanly
 * inside its bounding box without shrinking past legibility floors.
 */
export function fitTextFontSize(
  el: TextElement,
  customFonts: FontDefinition[] = [],
): {fontSize: number; fitted: boolean; requiredHeight: number} {
  const minFloor = MIN_READABLE_FONT_SIZE[el.role] ?? 16;
  let size = Math.max(minFloor, el.fontSize);
  let measured = measureWrappedText({...el, fontSize: size}, customFonts);

  if (!measured.overflowsHeight && !measured.overflowsWidth) {
    return {fontSize: size, fitted: true, requiredHeight: measured.totalHeight};
  }

  while (size > minFloor && (measured.overflowsHeight || measured.overflowsWidth)) {
    size = Math.max(minFloor, Math.floor(size * 0.93));
    measured = measureWrappedText({...el, fontSize: size}, customFonts);
  }

  return {
    fontSize: size,
    fitted: !measured.overflowsHeight && !measured.overflowsWidth,
    requiredHeight: measured.totalHeight + (el.paddingY ?? 0) * 2,
  };
}

/**
 * Reflows text into a new target width (e.g. dragging E/W middle handles):
 * preserves fontSize unless a single unbroken word exceeds targetWidth,
 * and returns the updated tight bounding height.
 */
export function reflowTextForWidth(
  el: TextElement,
  targetWidth: number,
  customFonts: FontDefinition[] = [],
): {width: number; height: number; fontSize: number} {
  const safeW = Math.max(60, Math.round(targetWidth));
  const padY = el.paddingY ?? 0;
  let fontSize = Math.max(10, Math.round(el.fontSize));

  if (!el.content || !el.content.trim()) {
    return {width: safeW, height: Math.max(24, Math.round(el.height)), fontSize};
  }

  let measured = measureWrappedText(
    {...el, width: safeW, height: 4000, fontSize},
    customFonts,
  );

  // Only scale down if a single unbroken word cannot fit horizontally inside safeW
  if (measured.overflowsWidth && fontSize > 10) {
    let lo = 10;
    let hi = fontSize;
    let best = 10;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const test = measureWrappedText(
        {...el, width: safeW, height: 4000, fontSize: mid},
        customFonts,
      );
      if (!test.overflowsWidth) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    fontSize = best;
    measured = measureWrappedText(
      {...el, width: safeW, height: 4000, fontSize},
      customFonts,
    );
  }

  const minLineH = Math.round(fontSize * el.lineHeight + padY * 2 + 4);
  const nextHeight = Math.max(minLineH, Math.round(measured.totalHeight + padY * 2 + 4));

  return {
    width: safeW,
    height: nextHeight,
    fontSize,
  };
}

/**
 * Dynamically solves the largest readable fontSize so text fits cleanly
 * inside (targetWidth, targetHeight) without clipping or empty dead space
 * (e.g. dragging N/S middle handles).
 */
export function fitTextToBoxSpace(
  el: TextElement,
  targetWidth: number,
  targetHeight: number,
  customFonts: FontDefinition[] = [],
): {width: number; height: number; fontSize: number} {
  const safeW = Math.max(60, Math.round(targetWidth));
  const safeH = Math.max(24, Math.round(targetHeight));
  const padY = el.paddingY ?? 0;

  if (!el.content || !el.content.trim()) {
    return {width: safeW, height: safeH, fontSize: Math.max(10, Math.round(el.fontSize))};
  }

  let lo = 10;
  let hi = 260;
  let best = 10;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const m = measureWrappedText(
      {...el, width: safeW, height: safeH, fontSize: mid},
      customFonts,
    );
    if (!m.overflowsHeight && !m.overflowsWidth) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  const finalMeasured = measureWrappedText(
    {...el, width: safeW, height: safeH, fontSize: best},
    customFonts,
  );
  const finalH = Math.max(safeH, Math.round(finalMeasured.totalHeight + padY * 2 + 4));

  return {
    width: safeW,
    height: finalH,
    fontSize: best,
  };
}

