import JSZip from 'jszip';
import {applyPalette, GIFEncoder, quantize} from 'gifenc';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CarouselProject,
  SlideScene,
} from '../types/scene';
import {preloadSlideImages, renderSlideToCanvas} from './canvasRenderer';
import {ensureFontsLoaded} from './fontRegistry';
import {getDecodedGif, isGifSource} from './gifEngine';
import {ensureDriveFolder, uploadBlobToGoogleDrive} from './googleDriveClient';

export type ExportQuality = 'standard' | 'high' | 'ultra';

export const EXPORT_QUALITY_CONFIG: Record<
  ExportQuality,
  {label: string; suffix: string; scale: number; width: number; height: number}
> = {
  standard: {label: 'Standard Quality', suffix: 'Standard', scale: 1, width: 1080, height: 1350},
  high: {label: 'High Quality', suffix: 'High', scale: 2, width: 2160, height: 2700},
  ultra: {label: 'Ultra Quality', suffix: 'Ultra', scale: 3, width: 3240, height: 4050},
};

export interface ExportVerificationResult {
  success: boolean;
  fileCount: number;
  filenames: string[];
  width: number;
  height: number;
  byteSize: number;
  driveLink?: string;
  driveFileId?: string;
  error?: string;
}

export function sanitizeProjectName(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Editorial_Project'
  );
}

export function slideFilename(indexZeroBased: number): string {
  return `Slide ${String(indexZeroBased + 1).padStart(2, '0')}.png`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function prepareAssetsForExport(project: CarouselProject, slides: SlideScene[]): Promise<void> {
  const families = [
    project.typography.primaryFamily,
    project.typography.secondaryFamily,
    project.typography.technicalFamily,
  ];
  for (const s of slides) {
    for (const el of s.elements) {
      if (el.type === 'text') families.push(el.fontFamily);
    }
  }
  await ensureFontsLoaded(families, project.customFonts);
  await preloadSlideImages(slides);
}

async function renderSlideToBlob(
  slide: SlideScene,
  project: CarouselProject,
  scale: number,
): Promise<{blob: Blob; width: number; height: number}> {
  const canvas = document.createElement('canvas');
  try {
    renderSlideToCanvas(canvas, slide, {
      scale,
      includeEditorGuides: false, // NEVER export editor guides or selection chrome
      customFonts: project.customFonts,
      animationTimeMs: 0,
    });

    const width = canvas.width;
    const height = canvas.height;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Canvas PNG encoding failed.'));
        },
        'image/png',
        1.0,
      );
    });

    return {blob, width, height};
  } finally {
    // Explicitly release backing memory for Ultra 3240x4050 sequential exports
    canvas.width = 1;
    canvas.height = 1;
  }
}

export async function buildSingleSlideBlob(
  project: CarouselProject,
  slideIndex: number,
  quality: ExportQuality,
): Promise<{blob: Blob; filename: string; width: number; height: number}> {
  const slide = project.slides[slideIndex];
  if (!slide) {
    throw new Error('Selected slide does not exist.');
  }
  const q = EXPORT_QUALITY_CONFIG[quality];
  await prepareAssetsForExport(project, [slide]);
  const {blob, width, height} = await renderSlideToBlob(slide, project, q.scale);
  if (width !== q.width || height !== q.height) {
    throw new Error(`Dimension mismatch: expected ${q.width}×${q.height}, got ${width}×${height}.`);
  }
  return {blob, filename: slideFilename(slideIndex), width, height};
}

export async function exportSingleSlidePNG(
  project: CarouselProject,
  slideIndex: number,
  quality: ExportQuality,
): Promise<ExportVerificationResult> {
  const {blob, filename, width, height} = await buildSingleSlideBlob(
    project,
    slideIndex,
    quality,
  );
  triggerDownload(blob, filename);
  return {
    success: true,
    fileCount: 1,
    filenames: [filename],
    width,
    height,
    byteSize: blob.size,
  };
}

export async function buildSlidesZipBlob(
  project: CarouselProject,
  slideIndices: number[],
  quality: ExportQuality,
  onProgress?: (completed: number, total: number) => void,
): Promise<{blob: Blob; filename: string; filenames: string[]; width: number; height: number}> {
  const q = EXPORT_QUALITY_CONFIG[quality];
  const orderedIndices = [...slideIndices]
    .filter((i) => i >= 0 && i < project.slides.length)
    .sort((a, b) => a - b);

  if (orderedIndices.length === 0) {
    throw new Error('No slides selected for ZIP export.');
  }

  const targetSlides = orderedIndices.map((i) => project.slides[i]);
  await prepareAssetsForExport(project, targetSlides);

  const zip = new JSZip();
  const filenames: string[] = [];

  // Process slides sequentially to avoid excessive memory usage at Ultra 3240x4050
  for (let idx = 0; idx < orderedIndices.length; idx++) {
    const slideIdx = orderedIndices[idx];
    const slide = project.slides[slideIdx];
    const {blob, width, height} = await renderSlideToBlob(slide, project, q.scale);

    if (width !== q.width || height !== q.height) {
      throw new Error(`Slide ${slideIdx + 1} dimension check failed (${width}×${height}).`);
    }

    const fname = slideFilename(slideIdx);
    zip.file(fname, blob);
    filenames.push(fname);
    onProgress?.(idx + 1, orderedIndices.length);
  }

  const zipBlob = await zip.generateAsync({type: 'blob'});
  if (!zipBlob || zipBlob.size < 100) {
    throw new Error('ZIP archive verification failed (empty output).');
  }

  const zipFilename = `${sanitizeProjectName(project.name)}_Carousel_${q.suffix}.zip`;
  return {blob: zipBlob, filename: zipFilename, filenames, width: q.width, height: q.height};
}

export async function exportSlidesAsZip(
  project: CarouselProject,
  slideIndices: number[],
  quality: ExportQuality,
  onProgress?: (completed: number, total: number) => void,
): Promise<ExportVerificationResult> {
  const {blob, filename, filenames, width, height} = await buildSlidesZipBlob(
    project,
    slideIndices,
    quality,
    onProgress,
  );
  triggerDownload(blob, filename);

  return {
    success: true,
    fileCount: filenames.length,
    filenames,
    width,
    height,
    byteSize: blob.size,
  };
}

export async function buildOverviewBlob(
  project: CarouselProject,
): Promise<{blob: Blob; filename: string; width: number; height: number}> {
  await prepareAssetsForExport(project, project.slides);
  const count = project.slides.length;
  const cols = Math.min(5, Math.max(2, count <= 4 ? count : count <= 8 ? 4 : 5));
  const rows = Math.ceil(count / cols);
  const thumbScale = 0.5; // 540x675 per tile
  const tileW = Math.round(CANVAS_WIDTH * thumbScale);
  const tileH = Math.round(CANVAS_HEIGHT * thumbScale);
  const gap = 36;
  const pad = 64;
  const headerH = 92;

  const totalW = pad * 2 + cols * tileW + (cols - 1) * gap;
  const totalH = pad * 2 + headerH + rows * tileH + (rows - 1) * gap;

  const outCanvas = document.createElement('canvas');
  const tmp = document.createElement('canvas');
  try {
    outCanvas.width = totalW;
    outCanvas.height = totalH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to create overview canvas.');
    }

    ctx.fillStyle = '#F2F0EA';
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.fillStyle = '#141414';
    ctx.font = '700 32px "Archivo", sans-serif';
    ctx.fillText(project.name.toUpperCase(), pad, pad + 32);
    ctx.fillStyle = '#6B685F';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText(`${count} SLIDES — 4:5 PORTRAIT EDITORIAL OVERVIEW`, pad, pad + 64);

    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = pad + c * (tileW + gap);
      const y = pad + headerH + r * (tileH + gap);

      renderSlideToCanvas(tmp, project.slides[i], {
        scale: thumbScale,
        includeEditorGuides: false,
        customFonts: project.customFonts,
        animationTimeMs: 0,
      });
      ctx.drawImage(tmp, x, y, tileW, tileH);
      ctx.strokeStyle = 'rgba(20,20,20,0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, tileW, tileH);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Overview PNG encoding failed.'))),
        'image/png',
        1.0,
      );
    });

    const filename = `${sanitizeProjectName(project.name)}_Overview.png`;
    return {blob, filename, width: totalW, height: totalH};
  } finally {
    tmp.width = 1;
    tmp.height = 1;
    outCanvas.width = 1;
    outCanvas.height = 1;
  }
}

export async function exportCarouselOverviewPNG(
  project: CarouselProject,
): Promise<ExportVerificationResult> {
  const {blob, filename, width, height} = await buildOverviewBlob(project);
  triggerDownload(blob, filename);

  return {
    success: true,
    fileCount: 1,
    filenames: [filename],
    width,
    height,
    byteSize: blob.size,
  };
}

export async function buildSlideAnimatedGifBlob(
  project: CarouselProject,
  slideIndex: number,
  onProgress?: (completed: number, total: number) => void,
): Promise<{blob: Blob; filename: string; width: number; height: number}> {
  const slide = project.slides[slideIndex];
  if (!slide) {
    throw new Error('Selected slide does not exist.');
  }

  await prepareAssetsForExport(project, [slide]);

  // Determine natural GIF cycle duration from any decoded GIF on this slide
  let cycleMs = 1600;
  const gifSources: string[] = [];
  if (slide.background?.mode === 'photo' && isGifSource(slide.background.photoSrc)) {
    gifSources.push(slide.background.photoSrc!);
  }
  for (const el of slide.elements) {
    if (el.visible && el.type === 'image' && isGifSource(el.src)) {
      gifSources.push(el.src);
    }
  }
  for (const src of gifSources) {
    const decoded = getDecodedGif(src);
    if (decoded && decoded.totalDurationMs > 200) {
      cycleMs = Math.max(cycleMs, Math.min(3600, decoded.totalDurationMs));
    }
  }

  const frameCount = 20;
  const frameDelayMs = Math.max(60, Math.round(cycleMs / frameCount));
  const scale = 0.5; // crisp 540x675 4:5 portrait GIF
  const outW = Math.round(CANVAS_WIDTH * scale);
  const outH = Math.round(CANVAS_HEIGHT * scale);

  const canvas = document.createElement('canvas');
  try {
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) throw new Error('Canvas 2D context unavailable for GIF encoding.');

    const encoder = GIFEncoder();

    for (let i = 0; i < frameCount; i++) {
      const tMs = i * frameDelayMs;
      renderSlideToCanvas(canvas, slide, {
        scale,
        includeEditorGuides: false,
        customFonts: project.customFonts,
        animationTimeMs: tMs,
      });

      const imgData = ctx.getImageData(0, 0, outW, outH);
      const palette = quantize(imgData.data, 256);
      const index = applyPalette(imgData.data, palette);
      encoder.writeFrame(index, outW, outH, {
        palette,
        delay: frameDelayMs,
        repeat: 0,
      });

      onProgress?.(i + 1, frameCount);
      // Yield to UI thread so progress bar stays smooth
      await new Promise((r) => setTimeout(r, 0));
    }

    encoder.finish();
    const bytes = encoder.bytes();
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], {type: 'image/gif'});
    const filename = `${sanitizeProjectName(project.name)}_Slide_${String(slideIndex + 1).padStart(2, '0')}.gif`;
    return {blob, filename, width: outW, height: outH};
  } finally {
    canvas.width = 1;
    canvas.height = 1;
  }
}

export async function exportSlideAnimatedGif(
  project: CarouselProject,
  slideIndex: number,
  onProgress?: (completed: number, total: number) => void,
): Promise<ExportVerificationResult> {
  const {blob, filename, width, height} = await buildSlideAnimatedGifBlob(
    project,
    slideIndex,
    onProgress,
  );
  triggerDownload(blob, filename);
  return {
    success: true,
    fileCount: 1,
    filenames: [filename],
    width,
    height,
    byteSize: blob.size,
  };
}

export function buildProjectJsonBlob(project: CarouselProject): {blob: Blob; filename: string} {
  const payload = JSON.stringify(project, null, 2);
  const blob = new Blob([payload], {type: 'application/json'});
  return {
    blob,
    filename: `${sanitizeProjectName(project.name)}_Project.json`,
  };
}

export function exportProjectJSON(project: CarouselProject): void {
  const {blob, filename} = buildProjectJsonBlob(project);
  triggerDownload(blob, filename);
}

export async function importProjectJSON(file: File): Promise<CarouselProject> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
    throw new Error('Invalid project JSON: missing slides array.');
  }
  return {
    ...parsed,
    id: parsed.id || `proj-${Date.now()}`,
    updatedAt: Date.now(),
  } as CarouselProject;
}

export type GoogleDriveExportMode = 'slide-png' | 'zip' | 'overview' | 'slide-gif' | 'json';

export async function exportToGoogleDrive(params: {
  accessToken: string;
  project: CarouselProject;
  mode: GoogleDriveExportMode;
  activeSlideIndex: number;
  selectedIndices: number[];
  quality: ExportQuality;
  onProgress?: (completed: number, total: number) => void;
}): Promise<ExportVerificationResult> {
  const {accessToken, project, mode, activeSlideIndex, selectedIndices, quality, onProgress} = params;

  const folderId = await ensureDriveFolder(accessToken, 'NGAWISM Editorial Exports');

  let blob: Blob;
  let filename: string;
  let mimeType: string;
  let width = 0;
  let height = 0;
  let fileCount = 1;
  let filenames: string[] = [];

  if (mode === 'slide-png') {
    const built = await buildSingleSlideBlob(project, activeSlideIndex, quality);
    blob = built.blob;
    filename = `${sanitizeProjectName(project.name)}_${built.filename}`;
    mimeType = 'image/png';
    width = built.width;
    height = built.height;
    filenames = [filename];
  } else if (mode === 'zip') {
    const built = await buildSlidesZipBlob(project, selectedIndices, quality, onProgress);
    blob = built.blob;
    filename = built.filename;
    mimeType = 'application/zip';
    width = built.width;
    height = built.height;
    fileCount = built.filenames.length;
    filenames = [filename];
  } else if (mode === 'overview') {
    const built = await buildOverviewBlob(project);
    blob = built.blob;
    filename = built.filename;
    mimeType = 'image/png';
    width = built.width;
    height = built.height;
    filenames = [filename];
  } else if (mode === 'slide-gif') {
    const built = await buildSlideAnimatedGifBlob(project, activeSlideIndex, onProgress);
    blob = built.blob;
    filename = built.filename;
    mimeType = 'image/gif';
    width = built.width;
    height = built.height;
    filenames = [filename];
  } else {
    const built = buildProjectJsonBlob(project);
    blob = built.blob;
    filename = built.filename;
    mimeType = 'application/json';
    filenames = [filename];
  }

  const uploaded = await uploadBlobToGoogleDrive(accessToken, {
    blob,
    filename,
    mimeType,
    folderId,
  });

  return {
    success: true,
    fileCount,
    filenames,
    width,
    height,
    byteSize: blob.size,
    driveLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
    driveFileId: uploaded.id,
  };
}
