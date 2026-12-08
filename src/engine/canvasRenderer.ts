import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FontDefinition,
  GridConfig,
  ImageElement,
  ImageTreatmentType,
  OrnamentElement,
  RuleElement,
  ShapeElement,
  SlideBackgroundConfig,
  SlideScene,
  TextElement,
  TextureType,
} from '../types/scene';
import {hexToRgb} from './colorEngine';
import {getFontCssStack} from './fontRegistry';
import {getGifFrameAtTime, isGifSource, loadGifAsset} from './gifEngine';
import {measureLineWidth, measureWrappedText} from './textMeasure';

const imageCache = new Map<string, HTMLImageElement>();
const imagePromiseCache = new Map<string, Promise<HTMLImageElement | null>>();

function getMediaDimensions(media: HTMLImageElement | HTMLCanvasElement): {w: number; h: number} {
  if (media instanceof HTMLImageElement) {
    return {w: media.naturalWidth, h: media.naturalHeight};
  }
  return {w: media.width, h: media.height};
}

function resolveDrawableMedia(
  src: string,
  animationTimeMs = 0,
  gifSpeed = 1,
  gifPaused = false,
): HTMLImageElement | HTMLCanvasElement | null {
  if (!src) return null;
  if (isGifSource(src)) {
    const frame = getGifFrameAtTime(src, animationTimeMs, gifSpeed, gifPaused);
    if (frame && frame.width > 0 && frame.height > 0) {
      return frame;
    }
  }
  const img = imageCache.get(src);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

export function loadImageAsset(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  const pending = imagePromiseCache.get(src);
  if (pending) return pending;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = src;
  });
  imagePromiseCache.set(src, promise);
  return promise;
}

export async function preloadSlideImages(slides: SlideScene[]): Promise<void> {
  const srcs = new Set<string>();
  const gifSrcs = new Set<string>();
  for (const slide of slides) {
    if (slide.background?.photoSrc) {
      srcs.add(slide.background.photoSrc);
      if (isGifSource(slide.background.photoSrc)) gifSrcs.add(slide.background.photoSrc);
    }
    if (slide.background?.secondaryPhotoSrc) {
      srcs.add(slide.background.secondaryPhotoSrc);
      if (isGifSource(slide.background.secondaryPhotoSrc)) gifSrcs.add(slide.background.secondaryPhotoSrc);
    }
    for (const el of slide.elements) {
      if (el.type === 'image' && el.src) {
        srcs.add(el.src);
        if (isGifSource(el.src)) gifSrcs.add(el.src);
      }
    }
  }
  await Promise.all([
    ...Array.from(srcs).map((src) => loadImageAsset(src)),
    ...Array.from(gifSrcs).map((src) => loadGifAsset(src)),
  ]);
}

// Cached procedural noise/texture patterns for fast <15ms re-renders
const textureCanvasCache = new Map<TextureType, HTMLCanvasElement>();

function getTextureTile(type: TextureType): HTMLCanvasElement | null {
  if (type === 'none' || typeof document === 'undefined') return null;
  const cached = textureCanvasCache.get(type);
  if (cached) return cached;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const imgData = ctx.createImageData(size, size);
  const d = imgData.data;
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (type === 'halftone') {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.beginPath();
        ctx.arc(x + (y % (step * 2) === 0 ? 0 : step / 2), y, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (let i = 0; i < d.length; i += 4) {
      const r = nextRand();
      if (type === 'paper-grain') {
        const v = r > 0.5 ? 245 : 30;
        d[i] = v;
        d[i + 1] = v - 6;
        d[i + 2] = v - 14;
        d[i + 3] = Math.floor(r * 26);
      } else if (type === 'film-grain') {
        const v = Math.floor(r * 255);
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 36;
      } else if (type === 'photocopy') {
        const speckle = r > 0.96 ? 12 : r < 0.04 ? 250 : 128;
        d[i] = speckle;
        d[i + 1] = speckle;
        d[i + 2] = speckle;
        d[i + 3] = r > 0.96 || r < 0.04 ? 75 : 14;
      } else if (type === 'newspaper') {
        const v = r > 0.5 ? 215 : 42;
        d[i] = v;
        d[i + 1] = v - 10;
        d[i + 2] = v - 22;
        d[i + 3] = 32;
      } else {
        const v = Math.floor(r * 255);
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 20;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  textureCanvasCache.set(type, c);
  return c;
}

function drawGridOverlay(
  ctx: CanvasRenderingContext2D,
  grid: GridConfig,
  isDesignGuideOnly: boolean,
) {
  ctx.save();
  const innerW = CANVAS_WIDTH - grid.marginLeft - grid.marginRight;
  const innerH = CANVAS_HEIGHT - grid.marginTop - grid.marginBottom;

  ctx.strokeStyle = isDesignGuideOnly ? '#1648D4' : grid.gridColor;
  ctx.globalAlpha = isDesignGuideOnly ? Math.max(0.14, grid.opacity) : grid.opacity;
  ctx.lineWidth = isDesignGuideOnly ? 1 : 1.15;
  if (isDesignGuideOnly) {
    ctx.setLineDash([5, 5]);
  }

  // Outer margin frame
  ctx.strokeRect(grid.marginLeft, grid.marginTop, innerW, innerH);

  // Vertical column guides
  if (grid.columns > 1) {
    const colW = (innerW - grid.gutter * (grid.columns - 1)) / grid.columns;
    for (let c = 0; c < grid.columns; c++) {
      const xStart = grid.marginLeft + c * (colW + grid.gutter);
      const xEnd = xStart + colW;
      ctx.beginPath();
      ctx.moveTo(xStart, grid.marginTop);
      ctx.lineTo(xStart, CANVAS_HEIGHT - grid.marginBottom);
      ctx.moveTo(xEnd, grid.marginTop);
      ctx.lineTo(xEnd, CANVAS_HEIGHT - grid.marginBottom);
      ctx.stroke();
    }
  }

  // Horizontal modular rows
  if (
    grid.rows > 1 &&
    (grid.type === 'modular' ||
      grid.type === 'hierarchical' ||
      grid.type === '6-col' ||
      grid.type === '8-col' ||
      grid.type === '12-col' ||
      grid.type === 'custom' ||
      grid.exportAsDecorativeGrid)
  ) {
    const rowH = (innerH - grid.gutter * (grid.rows - 1)) / grid.rows;
    for (let r = 0; r < grid.rows; r++) {
      const yStart = grid.marginTop + r * (rowH + grid.gutter);
      ctx.beginPath();
      ctx.moveTo(grid.marginLeft, yStart);
      ctx.lineTo(CANVAS_WIDTH - grid.marginRight, yStart);
      ctx.stroke();
    }
  }

  // Baseline grid lines
  if (grid.type === 'baseline' && grid.baseline >= 12) {
    ctx.globalAlpha *= 0.65;
    for (let y = grid.marginTop; y <= CANVAS_HEIGHT - grid.marginBottom; y += grid.baseline) {
      ctx.beginPath();
      ctx.moveTo(grid.marginLeft, y);
      ctx.lineTo(CANVAS_WIDTH - grid.marginRight, y);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawShape(ctx: CanvasRenderingContext2D, el: ShapeElement) {
  ctx.save();
  if (el.shadow) {
    ctx.shadowColor = 'rgba(15, 14, 12, 0.22)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 14;
  }
  ctx.fillStyle = el.fill;
  if (el.stroke && el.strokeWidth) {
    ctx.strokeStyle = el.stroke;
    ctx.lineWidth = el.strokeWidth;
  }

  const w = el.width;
  const h = el.height;
  ctx.beginPath();

  switch (el.shape) {
    case 'circle': {
      const r = Math.min(w, h) / 2;
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      break;
    }
    case 'ring': {
      const r = Math.min(w, h) / 2;
      ctx.arc(w / 2, h / 2, r - (el.strokeWidth || 8) / 2, 0, Math.PI * 2);
      ctx.strokeStyle = el.stroke || el.fill;
      ctx.lineWidth = el.strokeWidth || 10;
      ctx.stroke();
      ctx.restore();
      return;
    }
    case 'semi-circle': {
      const r = Math.min(w / 2, h);
      ctx.arc(w / 2, h, r, Math.PI, 0, false);
      ctx.closePath();
      break;
    }
    case 'triangle': {
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      break;
    }
    case 'pill': {
      const r = Math.min(w, h) / 2;
      ctx.roundRect(0, 0, w, h, r);
      break;
    }
    case 'stripe-block': {
      const count = 8;
      const stripeW = w / (count * 2 - 1);
      for (let i = 0; i < count; i++) {
        ctx.rect(i * stripeW * 2, 0, stripeW, h);
      }
      break;
    }
    case 'square':
    case 'rectangle':
    default: {
      if (el.cornerRadius && el.cornerRadius > 0) {
        ctx.roundRect(0, 0, w, h, el.cornerRadius);
      } else {
        ctx.rect(0, 0, w, h);
      }
      break;
    }
  }

  if (el.fill && el.fill !== 'transparent') {
    ctx.fill();
  }
  if (el.stroke && el.strokeWidth) {
    ctx.stroke();
  }
  ctx.restore();
}

function drawRule(ctx: CanvasRenderingContext2D, el: RuleElement) {
  ctx.save();
  ctx.strokeStyle = el.stroke;
  ctx.lineWidth = el.strokeWidth;
  if (el.dashed) {
    ctx.setLineDash([8, 6]);
  }
  ctx.beginPath();
  if (el.orientation === 'horizontal') {
    ctx.moveTo(0, el.height / 2);
    ctx.lineTo(el.width, el.height / 2);
  } else {
    ctx.moveTo(el.width / 2, 0);
    ctx.lineTo(el.width / 2, el.height);
  }
  ctx.stroke();
  ctx.restore();
}

function drawOrnament(ctx: CanvasRenderingContext2D, el: OrnamentElement) {
  ctx.save();
  ctx.strokeStyle = el.color;
  ctx.fillStyle = el.color;
  ctx.lineWidth = el.strokeWidth || 2;
  const w = el.width;
  const h = el.height;
  const cx = w / 2;
  const cy = h / 2;

  switch (el.ornament) {
    case 'crosshair': {
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();
      break;
    }
    case 'registration': {
      const r = Math.min(w, h) * 0.32;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();
      break;
    }
    case 'corner-brackets': {
      const arm = Math.min(w, h) * 0.25;
      ctx.beginPath();
      // TL
      ctx.moveTo(0, arm);
      ctx.lineTo(0, 0);
      ctx.lineTo(arm, 0);
      // TR
      ctx.moveTo(w - arm, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, arm);
      // BR
      ctx.moveTo(w, h - arm);
      ctx.lineTo(w, h);
      ctx.lineTo(w - arm, h);
      // BL
      ctx.moveTo(arm, h);
      ctx.lineTo(0, h);
      ctx.lineTo(0, h - arm);
      ctx.stroke();
      break;
    }
    case 'arrow-right': {
      ctx.beginPath();
      ctx.moveTo(2, cy);
      ctx.lineTo(w - 4, cy);
      ctx.moveTo(w - h * 0.38, cy - h * 0.3);
      ctx.lineTo(w - 4, cy);
      ctx.lineTo(w - h * 0.38, cy + h * 0.3);
      ctx.stroke();
      break;
    }
    case 'arrow-down': {
      ctx.beginPath();
      ctx.moveTo(cx, 2);
      ctx.lineTo(cx, h - 4);
      ctx.moveTo(cx - w * 0.3, h - w * 0.38);
      ctx.lineTo(cx, h - 4);
      ctx.lineTo(cx + w * 0.3, h - w * 0.38);
      ctx.stroke();
      break;
    }
    case 'arrow-up-right': {
      ctx.beginPath();
      ctx.moveTo(4, h - 4);
      ctx.lineTo(w - 4, 4);
      ctx.moveTo(w * 0.35, 4);
      ctx.lineTo(w - 4, 4);
      ctx.lineTo(w - 4, h * 0.65);
      ctx.stroke();
      break;
    }
    case 'index-dots': {
      const count = 5;
      const r = Math.min(h * 0.3, w / (count * 3.5));
      const gap = w / count;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.arc(gap * i + gap / 2, cy, r, 0, Math.PI * 2);
        if (i < 3) ctx.fill();
        else ctx.stroke();
      }
      break;
    }
    case 'barcode-strip': {
      const weights = [2, 1, 3, 1, 2, 4, 1, 2, 1, 3, 1, 2, 2, 1, 3];
      const total = weights.reduce((a, b) => a + b + 1.5, 0);
      let x = 0;
      for (const bw of weights) {
        const pxW = (bw / total) * w;
        ctx.fillRect(x, 0, Math.max(1, pxW), h);
        x += ((bw + 1.5) / total) * w;
      }
      break;
    }
    case 'editorial-frame': {
      ctx.strokeRect(0, 0, w, h);
      break;
    }
    case 'asterisk': {
      const r = Math.min(w, h) * 0.45;
      for (let a = 0; a < 3; a++) {
        const rad = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(rad) * r, cy - Math.sin(rad) * r);
        ctx.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

function drawImageElement(
  ctx: CanvasRenderingContext2D,
  el: ImageElement,
  animationTimeMs = 0,
) {
  const w = el.width;
  const h = el.height;

  // Optional archival drop shadow for floating/polaroid photo prints (drawn before clip)
  if (el.shadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(12, 12, 10, 0.28)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = el.borderColor || '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  ctx.save();

  // Apply mask clipping path
  ctx.beginPath();
  switch (el.mask) {
    case 'circle': {
      const r = Math.min(w, h) / 2;
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      break;
    }
    case 'arch': {
      const r = w / 2;
      ctx.arc(w / 2, r, r, Math.PI, 0, false);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      break;
    }
    case 'pill': {
      ctx.roundRect(0, 0, w, h, Math.min(w, h) / 2);
      break;
    }
    case 'diagonal-cut': {
      ctx.moveTo(w * 0.14, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w * 0.86, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      break;
    }
    case 'frame-inset': {
      ctx.rect(14, 14, Math.max(10, w - 28), Math.max(10, h - 28));
      break;
    }
    case 'none':
    default:
      ctx.rect(0, 0, w, h);
      break;
  }
  ctx.clip();

  const media = resolveDrawableMedia(
    el.src,
    animationTimeMs,
    el.gifSpeed ?? 1,
    el.gifPlayback === 'paused',
  );
  if (!media) {
    // Clean editorial fallback plate (never broken frame)
    ctx.fillStyle = '#D9D6CC';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#99958A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h);
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Compute source/dest geometry for cover/contain/fill + crop offset/scale
  const {w: iw, h: ih} = getMediaDimensions(media);
  let drawW = w;
  let drawH = h;
  let drawX = 0;
  let drawY = 0;

  const scaleFactor = Math.max(1, el.cropScale || 1);
  if (el.fit === 'cover') {
    const ratio = Math.max(w / iw, h / ih) * scaleFactor;
    drawW = iw * ratio;
    drawH = ih * ratio;
    drawX = (w - drawW) / 2 + (el.cropX || 0) * (drawW - w) * 0.5;
    drawY = (h - drawH) / 2 + (el.cropY || 0) * (drawH - h) * 0.5;
  } else if (el.fit === 'contain') {
    const ratio = Math.min(w / iw, h / ih) * scaleFactor;
    drawW = iw * ratio;
    drawH = ih * ratio;
    drawX = (w - drawW) / 2 + (el.cropX || 0) * w * 0.25;
    drawY = (h - drawH) / 2 + (el.cropY || 0) * h * 0.25;
  }

  // Build deterministic CSS filter string supported by Canvas2D
  const intensity = Math.max(0, Math.min(100, el.treatmentIntensity ?? 80)) / 100;
  const filters: string[] = [];
  if (el.brightness !== 100) filters.push(`brightness(${el.brightness}%)`);
  if (el.contrast !== 100) filters.push(`contrast(${el.contrast}%)`);
  if (el.saturation !== 100) filters.push(`saturate(${el.saturation}%)`);

  if (el.treatment === 'grayscale') {
    filters.push(`grayscale(${Math.round(intensity * 100)}%)`);
  } else if (el.treatment === 'monochrome') {
    filters.push(`grayscale(100%) contrast(${Math.round(105 + intensity * 35)}%)`);
  } else if (el.treatment === 'duotone') {
    filters.push(`grayscale(100%) contrast(${Math.round(110 + intensity * 20)}%)`);
  } else if (el.treatment === 'threshold') {
    filters.push(`grayscale(100%) contrast(${Math.round(180 + intensity * 180)}%)`);
  } else if (el.treatment === 'posterize') {
    filters.push(`contrast(${Math.round(135 + intensity * 70)}%) saturate(${Math.round(120 + intensity * 50)}%)`);
  } else if (el.treatment === 'matte') {
    filters.push(`contrast(${Math.round(92 - intensity * 14)}%) brightness(${Math.round(103 + intensity * 8)}%) saturate(${Math.round(85 - intensity * 25)}%)`);
  } else if (el.treatment === 'halftone') {
    filters.push(`grayscale(100%) contrast(${Math.round(125 + intensity * 45)}%)`);
  }

  ctx.filter = filters.length ? filters.join(' ') : 'none';
  try {
    ctx.drawImage(media, drawX, drawY, drawW, drawH);
  } catch {
    ctx.fillStyle = '#D9D6CC';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.filter = 'none';

  // Post-effects for duotone / halftone
  if (el.treatment === 'duotone') {
    const colA = hexToRgb(el.duotoneColorA || '#1648D4');
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(${colA.r}, ${colA.g}, ${colA.b}, ${0.55 * intensity})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  } else if (el.treatment === 'halftone') {
    const tile = getTextureTile('halftone');
    if (tile) {
      const pat = ctx.createPattern(tile, 'repeat');
      if (pat) {
        ctx.globalAlpha = 0.55 * intensity;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }

  ctx.restore();

  // Optional crisp editorial border
  if (el.borderColor && el.borderWidth && el.borderWidth > 0) {
    ctx.save();
    ctx.strokeStyle = el.borderColor;
    ctx.lineWidth = el.borderWidth;
    ctx.strokeRect(0, 0, w, h);
    ctx.restore();
  }
}

function drawTextWithSpacing(
  ctx: CanvasRenderingContext2D,
  line: string,
  x: number,
  y: number,
  fontSize: number,
  letterSpacingEm: number,
  wordSpacingPx: number,
  align: TextElement['align'],
  boxWidth: number,
  isLastLineInParagraph: boolean,
  decoration: TextElement['textDecoration'],
) {
  const lineW = measureLineWidth(ctx, line, fontSize, letterSpacingEm, wordSpacingPx);
  let startX = x;
  let extraJustifyWordGap = 0;

  if (align === 'center') {
    startX = x + (boxWidth - lineW) / 2;
  } else if (align === 'right') {
    startX = x + (boxWidth - lineW);
  } else if (align === 'justify' && !isLastLineInParagraph) {
    const spaces = (line.match(/ /g) || []).length;
    if (spaces > 0 && lineW < boxWidth) {
      extraJustifyWordGap = (boxWidth - lineW) / spaces;
    }
  }

  const letterPx = letterSpacingEm * fontSize;
  const totalWordSpace = wordSpacingPx + extraJustifyWordGap;

  if (Math.abs(letterPx) < 0.05 && Math.abs(totalWordSpace) < 0.05) {
    ctx.fillText(line, startX, y);
  } else {
    let cursor = startX;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      ctx.fillText(ch, cursor, y);
      const cw = ctx.measureText(ch).width;
      cursor += cw + letterPx + (ch === ' ' ? totalWordSpace : 0);
    }
  }

  if (decoration === 'underline' || decoration === 'line-through') {
    const drawW = align === 'justify' && !isLastLineInParagraph ? boxWidth : lineW;
    const lineY =
      decoration === 'underline' ? y + fontSize * 0.94 : y + fontSize * 0.52;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle as string;
    ctx.lineWidth = Math.max(1.2, fontSize * 0.055);
    ctx.beginPath();
    ctx.moveTo(startX, lineY);
    ctx.lineTo(startX + drawW, lineY);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTextElement(
  ctx: CanvasRenderingContext2D,
  el: TextElement,
  customFonts: FontDefinition[],
) {
  ctx.save();
  if (el.backgroundColor) {
    ctx.fillStyle = el.backgroundColor;
    ctx.fillRect(0, 0, el.width, el.height);
  }

  const padX = el.paddingX ?? 0;
  const padY = el.paddingY ?? 0;
  const colCount = el.columns && el.columns > 1 ? el.columns : 1;
  const colGap = el.columnGap ?? 28;
  const colWidth = Math.max(40, (el.width - padX * 2 - colGap * (colCount - 1)) / colCount);

  const measured = measureWrappedText(el, customFonts);
  const style = el.fontStyle === 'italic' ? 'italic' : 'normal';
  ctx.font = `${style} ${el.fontWeight} ${el.fontSize}px ${getFontCssStack(
    el.fontFamily,
    customFonts,
  )}`;
  ctx.fillStyle = el.color;
  ctx.textBaseline = 'top';

  const lineH = el.fontSize * el.lineHeight;
  const paraGap = el.paragraphSpacing ?? Math.round(el.fontSize * 0.45);

  // Subtle clipping only for non-experimental elements if overflow exceeds box significantly
  if (!el.experimental) {
    ctx.beginPath();
    ctx.rect(0, 0, el.width + 4, el.height + 6);
    ctx.clip();
  }

  measured.columns.forEach((colLines, cIdx) => {
    const colX = padX + cIdx * (colWidth + colGap);
    let cursorY = padY;
    colLines.forEach((line, lIdx) => {
      if (line === '__PARA_BREAK__') {
        cursorY += paraGap;
        return;
      }
      const nextLine = colLines[lIdx + 1];
      const isLastInPara = !nextLine || nextLine === '__PARA_BREAK__';
      drawTextWithSpacing(
        ctx,
        line,
        colX,
        cursorY,
        el.fontSize,
        el.letterSpacing,
        el.wordSpacing,
        el.align,
        colWidth,
        isLastInPara,
        el.textDecoration,
      );
      cursorY += lineH;
    });
  });

  ctx.restore();
}

export interface RenderOptions {
  scale: number; // 1 = 1080x1350, 2 = 2160x2700, 3 = 3240x4050
  includeEditorGuides?: boolean;
  customFonts?: FontDefinition[];
  useBaseline?: boolean;
  animationTimeMs?: number;
}

function buildTreatmentFilter(
  treatment: ImageTreatmentType | undefined,
  brightness = 100,
  contrast = 105,
  blur = 0,
): string {
  const filters: string[] = [];
  if (blur > 0) filters.push(`blur(${blur}px)`);
  if (brightness !== 100) filters.push(`brightness(${brightness}%)`);
  if (contrast !== 100) filters.push(`contrast(${contrast}%)`);

  if (treatment === 'grayscale') {
    filters.push('grayscale(85%)');
  } else if (treatment === 'monochrome') {
    filters.push('grayscale(100%) contrast(128%)');
  } else if (treatment === 'duotone') {
    filters.push('grayscale(100%) contrast(120%)');
  } else if (treatment === 'matte') {
    filters.push('contrast(86%) brightness(104%) saturate(75%)');
  } else if (treatment === 'threshold') {
    filters.push('grayscale(100%) contrast(220%)');
  } else if (treatment === 'posterize') {
    filters.push('contrast(160%) saturate(140%)');
  } else if (treatment === 'halftone') {
    filters.push('grayscale(100%) contrast(140%)');
  }
  return filters.length ? filters.join(' ') : 'none';
}

function drawCoverImageInBox(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLCanvasElement,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  bg: SlideBackgroundConfig,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, bw, bh);
  ctx.clip();

  const {w: iw, h: ih} = getMediaDimensions(media);
  const scale = Math.max(1, bg.scale ?? 1.04);
  const ratio = Math.max(bw / iw, bh / ih) * scale;
  const drawW = iw * ratio;
  const drawH = ih * ratio;
  const drawX = bx + (bw - drawW) / 2 + (bg.panX ?? 0) * (drawW - bw) * 0.5;
  const drawY = by + (bh - drawH) / 2 + (bg.panY ?? 0) * (drawH - bh) * 0.5;

  const overscan = bg.blur ? bg.blur * 1.5 : 0;
  ctx.filter = buildTreatmentFilter(
    bg.treatment,
    bg.brightness ?? 96,
    bg.contrast ?? 108,
    bg.blur ?? 0,
  );
  try {
    ctx.drawImage(
      media,
      drawX - overscan,
      drawY - overscan,
      drawW + overscan * 2,
      drawH + overscan * 2,
    );
  } catch {
    // Fallback if media fails mid-decode
  }
  ctx.filter = 'none';

  if (bg.treatment === 'duotone' || bg.arrangement === 'duotone-wash') {
    const col = hexToRgb(bg.scrimColor || '#1648D4');
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, 0.58)`;
    ctx.fillRect(bx, by, bw, bh);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

function drawSlideBackground(
  ctx: CanvasRenderingContext2D,
  slide: SlideScene,
  animationTimeMs = 0,
) {
  // Always fill base canvas paper/ink tone first
  ctx.fillStyle = slide.backgroundColor;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const bg = slide.background;
  if (!bg || bg.mode === 'solid') return;

  if (bg.mode === 'gradient') {
    const colA = bg.gradientColorA || slide.backgroundColor;
    const colB = bg.gradientColorB || '#141414';
    const dir = bg.gradientDirection || 'vertical';
    let grad: CanvasGradient;
    if (dir === 'radial') {
      grad = ctx.createRadialGradient(
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.42,
        60,
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5,
        CANVAS_HEIGHT * 0.72,
      );
    } else if (dir === 'horizontal') {
      grad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, 0);
    } else if (dir === 'diagonal') {
      grad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    } else {
      grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    }
    grad.addColorStop(0, colA);
    grad.addColorStop(1, colB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    return;
  }

  if (bg.mode === 'photo' && bg.photoSrc) {
    const media = resolveDrawableMedia(
      bg.photoSrc,
      animationTimeMs,
      bg.gifSpeed ?? 1,
      bg.gifPlayback === 'paused',
    );
    const arrangement = bg.arrangement || 'full-bleed';

    if (media) {
      ctx.save();
      if (arrangement === 'inset-frame') {
        const padX = 76;
        const padY = 96;
        drawCoverImageInBox(
          ctx,
          media,
          padX,
          padY,
          CANVAS_WIDTH - padX * 2,
          CANVAS_HEIGHT - padY * 2,
          bg,
        );
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(padX, padY, CANVAS_WIDTH - padX * 2, CANVAS_HEIGHT - padY * 2);
      } else if (arrangement === 'top-half') {
        drawCoverImageInBox(ctx, media, 0, 0, CANVAS_WIDTH, Math.round(CANVAS_HEIGHT * 0.54), bg);
      } else if (arrangement === 'bottom-half') {
        const y0 = Math.round(CANVAS_HEIGHT * 0.46);
        drawCoverImageInBox(ctx, media, 0, y0, CANVAS_WIDTH, CANVAS_HEIGHT - y0, bg);
      } else if (arrangement === 'left-half') {
        drawCoverImageInBox(ctx, media, 0, 0, Math.round(CANVAS_WIDTH * 0.5), CANVAS_HEIGHT, bg);
      } else if (arrangement === 'right-half') {
        const x0 = Math.round(CANVAS_WIDTH * 0.5);
        drawCoverImageInBox(ctx, media, x0, 0, CANVAS_WIDTH - x0, CANVAS_HEIGHT, bg);
      } else if (arrangement === 'tiled-diptych') {
        const gap = 14;
        const halfW = (CANVAS_WIDTH - gap) / 2;
        drawCoverImageInBox(ctx, media, 0, 0, halfW, CANVAS_HEIGHT, bg);
        const media2 = bg.secondaryPhotoSrc
          ? resolveDrawableMedia(
              bg.secondaryPhotoSrc,
              animationTimeMs,
              bg.gifSpeed ?? 1,
              bg.gifPlayback === 'paused',
            )
          : null;
        if (media2) {
          drawCoverImageInBox(ctx, media2, halfW + gap, 0, halfW, CANVAS_HEIGHT, bg);
        } else {
          drawCoverImageInBox(
            ctx,
            media,
            halfW + gap,
            0,
            halfW,
            CANVAS_HEIGHT,
            {...bg, scale: (bg.scale ?? 1.04) * 1.25, panX: -0.45},
          );
        }
      } else {
        // full-bleed & duotone-wash
        drawCoverImageInBox(ctx, media, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, bg);
      }
      ctx.restore();
    }

    // Apply atmospheric scrim overlay so foreground typography stays crisp (scrimOpacity 0-100)
    const scrim = bg.scrim || 'dark-scrim';
    const rawOp = bg.scrimOpacity ?? 48;
    const opacity = Math.max(0, Math.min(0.95, rawOp > 1 ? rawOp / 100 : rawOp));
    if (scrim !== 'none' && opacity > 0.01) {
      ctx.save();
      const baseRgb = hexToRgb(
        bg.scrimColor ||
          (scrim === 'light-scrim' || scrim === 'frosted-band' ? '#F5F3ED' : '#0E0E0D'),
      );
      if (scrim === 'dark-scrim' || scrim === 'light-scrim' || scrim === 'duotone-tint') {
        ctx.fillStyle = `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${opacity})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      } else if (scrim === 'vignette') {
        const vig = ctx.createRadialGradient(
          CANVAS_WIDTH * 0.5,
          CANVAS_HEIGHT * 0.46,
          CANVAS_WIDTH * 0.16,
          CANVAS_WIDTH * 0.5,
          CANVAS_HEIGHT * 0.5,
          CANVAS_HEIGHT * 0.68,
        );
        vig.addColorStop(0, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${opacity * 0.2})`);
        vig.addColorStop(1, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${Math.min(0.92, opacity * 1.25)})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      } else if (scrim === 'gradient-bottom') {
        const g = ctx.createLinearGradient(0, CANVAS_HEIGHT * 0.12, 0, CANVAS_HEIGHT);
        g.addColorStop(0, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${opacity * 0.16})`);
        g.addColorStop(0.5, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${opacity * 0.55})`);
        g.addColorStop(1, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${Math.min(0.94, opacity * 1.35)})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      } else if (scrim === 'gradient-top') {
        const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT * 0.88);
        g.addColorStop(0, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${Math.min(0.94, opacity * 1.35)})`);
        g.addColorStop(0.55, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${opacity * 0.48})`);
        g.addColorStop(1, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${opacity * 0.12})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      } else if (scrim === 'gradient-left') {
        const g = ctx.createLinearGradient(0, 0, CANVAS_WIDTH * 0.9, 0);
        g.addColorStop(0, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${Math.min(0.92, opacity * 1.3)})`);
        g.addColorStop(0.6, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${opacity * 0.55})`);
        g.addColorStop(1, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${opacity * 0.1})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      } else if (scrim === 'frosted-band') {
        ctx.fillStyle = `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${Math.max(0.55, opacity)})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
      ctx.restore();
    }
  }
}

/**
 * Canonical Deterministic Canvas2D Renderer.
 * Used identically for Editor, Filmstrip Thumbnails, Overview, Presentation, and Export (1x/2x/3x).
 */
export function renderSlideToCanvas(
  canvas: HTMLCanvasElement,
  slide: SlideScene,
  options: RenderOptions,
): void {
  const {
    scale,
    includeEditorGuides = false,
    customFonts = [],
    useBaseline = false,
    animationTimeMs = 0,
  } = options;
  const targetW = Math.round(CANVAS_WIDTH * scale);
  const targetH = Math.round(CANVAS_HEIGHT * scale);

  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(scale, scale);

  // 1. Background plane (solid, gradient, or styled photo/GIF backdrop)
  drawSlideBackground(ctx, slide, animationTimeMs);

  // 2. Decorative Swiss grid (exported into PNG) OR Design guides (editor-only)
  if (slide.grid.exportAsDecorativeGrid) {
    drawGridOverlay(ctx, slide.grid, false);
  } else if (includeEditorGuides && slide.grid.visibleInEditor) {
    drawGridOverlay(ctx, slide.grid, true);
  }

  // 3. Elements ordered strictly by zIndex
  const sourceElements =
    useBaseline && slide.baselineElements ? slide.baselineElements : slide.elements;
  const ordered = [...sourceElements]
    .filter((el) => el.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const el of ordered) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity ?? 1));
    if (el.blendMode && el.blendMode !== 'source-over') {
      ctx.globalCompositeOperation = el.blendMode;
    }

    // Transform around element center for clean rotation
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    if (el.rotation) {
      ctx.rotate((el.rotation * Math.PI) / 180);
    }
    ctx.translate(-el.width / 2, -el.height / 2);

    switch (el.type) {
      case 'shape':
        drawShape(ctx, el);
        break;
      case 'rule':
        drawRule(ctx, el);
        break;
      case 'ornament':
        drawOrnament(ctx, el);
        break;
      case 'image':
        drawImageElement(ctx, el, animationTimeMs);
        break;
      case 'text':
        drawTextElement(ctx, el, customFonts);
        break;
    }

    ctx.restore();
  }

  // 4. Editorial Texture Overlay (Paper Grain / Film Grain / Photocopy / Halftone / Newspaper)
  if (slide.texture !== 'none' && slide.textureIntensity > 0) {
    const tile = getTextureTile(slide.texture);
    if (tile) {
      const pat = ctx.createPattern(tile, 'repeat');
      if (pat) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.65, (slide.textureIntensity / 100) * 0.55);
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.restore();
      }
    }
  }

  ctx.restore();
}
