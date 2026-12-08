import {decompressFrames, parseGIF} from 'gifuct-js';
import {SlideScene} from '../types/scene';

export interface DecodedGifFrame {
  canvas: HTMLCanvasElement;
  delayMs: number;
  cumulativeMs: number;
}

export interface DecodedGif {
  src: string;
  width: number;
  height: number;
  totalDurationMs: number;
  frames: DecodedGifFrame[];
}

const decodedGifCache = new Map<string, DecodedGif>();
const pendingGifCache = new Map<string, Promise<DecodedGif | null>>();

export function isGifSource(src?: string | null): boolean {
  if (!src) return false;
  return src.startsWith('data:image/gif') || /\.gif(?:$|[?#])/i.test(src);
}

function dataUrlToArrayBuffer(dataUrl: string): ArrayBuffer {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function loadGifAsset(src: string): Promise<DecodedGif | null> {
  if (!src || !isGifSource(src) || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const existing = decodedGifCache.get(src);
  if (existing) return Promise.resolve(existing);

  const pending = pendingGifCache.get(src);
  if (pending) return pending;

  const promise = (async (): Promise<DecodedGif | null> => {
    try {
      let ab: ArrayBuffer;
      if (src.startsWith('data:image/gif')) {
        ab = dataUrlToArrayBuffer(src);
      } else {
        const res = await fetch(src);
        if (!res.ok) return null;
        ab = await res.arrayBuffer();
      }

      const parsed = parseGIF(ab);
      const rawFrames = decompressFrames(parsed, true);
      if (!rawFrames.length) return null;

      const srcW = Math.max(1, parsed.lsd?.width || rawFrames[0].dims.width || 480);
      const srcH = Math.max(1, parsed.lsd?.height || rawFrames[0].dims.height || 360);

      // Cap working frame resolution at 760px longest side to keep memory tight & smooth
      const maxDim = 760;
      const downscale = Math.min(1, maxDim / Math.max(srcW, srcH));
      const outW = Math.max(1, Math.round(srcW * downscale));
      const outH = Math.max(1, Math.round(srcH * downscale));

      const compCanvas = document.createElement('canvas');
      compCanvas.width = srcW;
      compCanvas.height = srcH;
      const compCtx = compCanvas.getContext('2d');
      if (!compCtx) return null;

      const patchCanvas = document.createElement('canvas');
      const patchCtx = patchCanvas.getContext('2d');
      if (!patchCtx) return null;

      let prevSnapshot: ImageData | null = null;
      let cumulativeMs = 0;
      const frames: DecodedGifFrame[] = [];

      for (const frame of rawFrames) {
        if (frame.disposalType === 3) {
          prevSnapshot = compCtx.getImageData(0, 0, srcW, srcH);
        }

        const fw = Math.max(1, frame.dims.width);
        const fh = Math.max(1, frame.dims.height);
        patchCanvas.width = fw;
        patchCanvas.height = fh;
        const imgData = new ImageData(
          new Uint8ClampedArray(frame.patch),
          fw,
          fh,
        );
        patchCtx.putImageData(imgData, 0, 0);
        compCtx.drawImage(patchCanvas, frame.dims.left, frame.dims.top);

        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const outCtx = outCanvas.getContext('2d');
        if (outCtx) {
          outCtx.drawImage(compCanvas, 0, 0, outW, outH);
        }

        const rawDelay = Number(frame.delay || 0);
        const delayMs = rawDelay >= 20 ? rawDelay : 90;
        cumulativeMs += delayMs;
        frames.push({
          canvas: outCanvas,
          delayMs,
          cumulativeMs,
        });

        if (frame.disposalType === 2) {
          compCtx.clearRect(frame.dims.left, frame.dims.top, fw, fh);
        } else if (frame.disposalType === 3 && prevSnapshot) {
          compCtx.putImageData(prevSnapshot, 0, 0);
          prevSnapshot = null;
        }
      }

      // Release temporary staging canvases
      compCanvas.width = 1;
      compCanvas.height = 1;
      patchCanvas.width = 1;
      patchCanvas.height = 1;

      const decoded: DecodedGif = {
        src,
        width: outW,
        height: outH,
        totalDurationMs: Math.max(100, cumulativeMs),
        frames,
      };
      decodedGifCache.set(src, decoded);
      return decoded;
    } catch {
      return null;
    } finally {
      pendingGifCache.delete(src);
    }
  })();

  pendingGifCache.set(src, promise);
  return promise;
}

export function getDecodedGif(src?: string | null): DecodedGif | null {
  if (!src) return null;
  return decodedGifCache.get(src) || null;
}

export function getGifFrameAtTime(
  src: string,
  timeMs = 0,
  speed = 1,
  paused = false,
): HTMLCanvasElement | null {
  const decoded = decodedGifCache.get(src);
  if (!decoded || decoded.frames.length === 0) return null;
  if (paused || decoded.frames.length === 1) {
    return decoded.frames[0].canvas;
  }

  const safeSpeed = Math.max(0.25, Math.min(3, speed || 1));
  const scaled = Math.max(0, timeMs * safeSpeed) % decoded.totalDurationMs;

  for (let i = 0; i < decoded.frames.length; i++) {
    if (scaled < decoded.frames[i].cumulativeMs) {
      return decoded.frames[i].canvas;
    }
  }
  return decoded.frames[0].canvas;
}

export function slideHasActiveGif(slide: SlideScene): boolean {
  const bg = slide.background;
  if (bg?.mode === 'photo') {
    if (isGifSource(bg.photoSrc) && bg.gifPlayback !== 'paused') {
      return true;
    }
    if (isGifSource(bg.secondaryPhotoSrc) && bg.gifPlayback !== 'paused') {
      return true;
    }
  }
  return slide.elements.some(
    (el) =>
      el.visible &&
      el.type === 'image' &&
      isGifSource(el.src) &&
      el.gifPlayback !== 'paused',
  );
}

export function slideHasAnyGif(slide: SlideScene): boolean {
  const bg = slide.background;
  if (bg?.mode === 'photo' && (isGifSource(bg.photoSrc) || isGifSource(bg.secondaryPhotoSrc))) {
    return true;
  }
  return slide.elements.some((el) => el.visible && el.type === 'image' && isGifSource(el.src));
}
