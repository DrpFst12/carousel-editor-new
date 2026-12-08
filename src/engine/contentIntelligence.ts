import {
  ColorTokens,
  LayoutArchetypeId,
  ReferenceProfile,
  SlideCopy,
  SlideRole,
} from '../types/scene';
import {extractPaletteFromImage} from './colorEngine';
import {normalizeLegacyArchetype} from './layoutEngine';

export interface AnalyzedSlidePlan {
  role: SlideRole;
  recommendedArchetype: LayoutArchetypeId;
  alternativeArchetypes: LayoutArchetypeId[];
  copy: SlideCopy;
  suggestInverted: boolean;
}

export interface ContentAnalysisResult {
  slides: AnalyzedSlidePlan[];
  recommendedSlideCount: number;
  densityWarning?: string;
  source: 'ai' | 'local';
  aiError?: string;
}

const VALID_ARCHETYPES = new Set<LayoutArchetypeId>([
  'magazine-cover-overlay',
  'editorial-lookbook-spread',
  'cinematic-letterbox',
  'polaroid-gallery-wall',
  'split-diptych-editorial',
  'window-cutout-backdrop',
  'cafe-menu-broadsheet',
  'panoramic-ribbon-story',
  'archival-index-folio',
  'photo-collage-mosaic',
  'type-over-photo-knockout',
  'duotone-poster-bleed',
  'photo-accent-block',
  'contact-sheet',
  'oversized-headline',
  'vertical-kinetic',
  'swiss-two-column',
  'oversized-statistic',
  'editorial-quotation',
  'key-statement',
]);

function normalizeArchetype(id: string | undefined, fallback: LayoutArchetypeId): LayoutArchetypeId {
  if (id && VALID_ARCHETYPES.has(id as LayoutArchetypeId)) {
    return id as LayoutArchetypeId;
  }
  if (id) {
    return normalizeLegacyArchetype(id).archetypeId;
  }
  return fallback;
}

function normalizeRole(role: string | undefined, idx: number, total: number): SlideRole {
  const valid: SlideRole[] = [
    'cover',
    'intro',
    'statement',
    'explanation',
    'statistic',
    'quotation',
    'comparison',
    'timeline',
    'visual',
    'closing',
  ];
  if (role && valid.includes(role as SlideRole)) return role as SlideRole;
  if (idx === 0) return 'cover';
  if (idx === total - 1) return 'closing';
  return 'explanation';
}

function detectNumericHighlight(text: string): string {
  const match = text.match(/(\d+(?:[.,]\d+)?%|\b\d{2,4}\b|\b\d+x\b)/i);
  return match ? match[1] : '';
}

function extractKeywords(text: string): string[] {
  const stop = new Set([
    'yang', 'dan', 'atau', 'dari', 'untuk', 'dengan', 'pada', 'adalah', 'dalam', 'tidak', 'akan', 'bisa',
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'not', 'but', 'your', 'about',
  ]);
  const words = text
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stop.has(w.toLowerCase()));
  return Array.from(new Set(words)).slice(0, 4);
}

export function classifyCopyAndRecommend(
  copy: SlideCopy,
  idx: number,
  total: number,
  hasAsset: boolean,
): {role: SlideRole; archetype: LayoutArchetypeId; alternatives: LayoutArchetypeId[]} {
  const combined = `${copy.headline} ${copy.subheadline} ${copy.body}`.trim();
  const wordCount = combined.split(/\s+/).filter(Boolean).length;
  const hasQuote =
    Boolean(copy.quoteAuthor) ||
    /^[“"‘'].*[”"’']$/.test(copy.headline.trim()) ||
    /^[“"‘']/.test(copy.body.trim());
  const hasStat = Boolean(copy.highlightNumber) || /\d+(?:[.,]\d+)?%/.test(combined);
  const hasComparison = /\b(vs\.?|versus|before|after|sebelum|sesudah|dibanding|bukan|daripada)\b/i.test(
    combined,
  );
  const hasTimeline = /\b(01\.|02\.|1\.|2\.|step|tahap|fase|langkah|timeline)\b/i.test(combined);

  if (idx === 0) {
    return {
      role: 'cover',
      archetype: hasAsset ? 'magazine-cover-overlay' : 'oversized-headline',
      alternatives: ['photo-accent-block', 'duotone-poster-bleed', 'type-over-photo-knockout', 'oversized-headline'],
    };
  }
  if (idx === total - 1) {
    return {
      role: 'closing',
      archetype: hasAsset ? 'window-cutout-backdrop' : 'key-statement',
      alternatives: ['magazine-cover-overlay', 'key-statement', 'cafe-menu-broadsheet', 'duotone-poster-bleed'],
    };
  }
  if (hasQuote) {
    return {
      role: 'quotation',
      archetype: 'editorial-quotation',
      alternatives: ['window-cutout-backdrop', 'swiss-two-column', 'archival-index-folio'],
    };
  }
  if (hasStat) {
    return {
      role: 'statistic',
      archetype: 'oversized-statistic',
      alternatives: ['photo-accent-block', 'oversized-headline', 'key-statement'],
    };
  }
  if (hasComparison) {
    return {
      role: 'comparison',
      archetype: hasAsset ? 'split-diptych-editorial' : 'key-statement',
      alternatives: ['swiss-two-column', 'editorial-lookbook-spread', 'photo-collage-mosaic'],
    };
  }
  if (hasTimeline) {
    return {
      role: 'timeline',
      archetype: 'contact-sheet',
      alternatives: ['cafe-menu-broadsheet', 'polaroid-gallery-wall', 'swiss-two-column'],
    };
  }
  if (wordCount <= 14) {
    return {
      role: 'statement',
      archetype: hasAsset && idx % 2 === 1 ? 'duotone-poster-bleed' : 'oversized-headline',
      alternatives: ['window-cutout-backdrop', 'vertical-kinetic', 'editorial-quotation', 'type-over-photo-knockout'],
    };
  }
  if (wordCount > 45) {
    return {
      role: 'explanation',
      archetype: hasAsset ? 'cafe-menu-broadsheet' : 'swiss-two-column',
      alternatives: ['panoramic-ribbon-story', 'editorial-lookbook-spread', 'swiss-two-column', 'archival-index-folio'],
    };
  }
  if (hasAsset) {
    const photoPool: LayoutArchetypeId[] = [
      'editorial-lookbook-spread',
      'cinematic-letterbox',
      'polaroid-gallery-wall',
      'archival-index-folio',
      'panoramic-ribbon-story',
      'photo-collage-mosaic',
    ];
    return {
      role: 'visual',
      archetype: photoPool[idx % photoPool.length],
      alternatives: ['split-diptych-editorial', 'window-cutout-backdrop', 'photo-accent-block', 'type-over-photo-knockout'],
    };
  }
  return {
    role: 'explanation',
    archetype: 'swiss-two-column',
    alternatives: ['oversized-headline', 'vertical-kinetic', 'cafe-menu-broadsheet', 'key-statement'],
  };
}

/**
 * Parses Structured Paste format:
 * Slide 1
 * Headline: ...
 * Subheadline: ...
 * Body: ...
 * Source: ...
 * CTA: ...
 */
export function parseStructuredCopy(rawCopy: string): SlideCopy[] | null {
  const slideBlocks = rawCopy
    .split(/(?=^\s*(?:Slide|Halaman|Card)\s*\d+\b)/gim)
    .map((s) => s.trim())
    .filter(Boolean);

  if (slideBlocks.length < 2) return null;

  const slides: SlideCopy[] = [];
  for (const block of slideBlocks) {
    const lines = block.split(/\r?\n/).slice(1); // drop "Slide N" header
    const fields: Record<string, string[]> = {
      headline: [],
      subheadline: [],
      body: [],
      caption: [],
      source: [],
      cta: [],
      kicker: [],
      quoteAuthor: [],
      highlightNumber: [],
    };
    let currentField = 'body';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const match = line.match(
        /^(headline|judul|title|subheadline|subjudul|subtitle|body|isi|copy|caption|keterangan|source|sumber|citation|cta|call to action|kicker|label|author|penulis|stat|angka|number)\s*:\s*(.*)$/i,
      );
      if (match) {
        const key = match[1].toLowerCase();
        const val = match[2].trim();
        if (['headline', 'judul', 'title'].includes(key)) currentField = 'headline';
        else if (['subheadline', 'subjudul', 'subtitle'].includes(key)) currentField = 'subheadline';
        else if (['body', 'isi', 'copy'].includes(key)) currentField = 'body';
        else if (['caption', 'keterangan'].includes(key)) currentField = 'caption';
        else if (['source', 'sumber', 'citation'].includes(key)) currentField = 'source';
        else if (['cta', 'call to action'].includes(key)) currentField = 'cta';
        else if (['kicker', 'label'].includes(key)) currentField = 'kicker';
        else if (['author', 'penulis'].includes(key)) currentField = 'quoteAuthor';
        else if (['stat', 'angka', 'number'].includes(key)) currentField = 'highlightNumber';
        if (val) fields[currentField].push(val);
      } else {
        if (!fields.headline.length && currentField === 'body') {
          fields.headline.push(line);
        } else {
          fields[currentField].push(line);
        }
      }
    }

    const headline = fields.headline.join(' ').trim() || fields.body[0] || 'Untitled Slide';
    const body = fields.body.join('\n').trim();
    const combined = `${headline} ${body}`;
    slides.push({
      headline,
      subheadline: fields.subheadline.join(' ').trim(),
      body,
      caption: fields.caption.join(' ').trim(),
      source: fields.source.join(' ').trim(),
      cta: fields.cta.join(' ').trim(),
      kicker: fields.kicker.join(' ').trim(),
      quoteAuthor: fields.quoteAuthor.join(' ').trim(),
      highlightNumber: fields.highlightNumber.join(' ').trim() || detectNumericHighlight(combined),
      keywords: extractKeywords(combined),
    });
  }

  return slides.length >= 2 ? slides : null;
}

/**
 * Local deterministic Content Intelligence engine.
 * Preserves 100% of original user copywriting verbatim without summarizing or translating.
 */
export function analyzeCopyLocally(
  rawCopy: string,
  targetSlideCount: number,
  autoDetermineCount: boolean,
  hasAssets = false,
): ContentAnalysisResult {
  const cleaned = rawCopy.trim();
  const structured = parseStructuredCopy(cleaned);

  let copyList: SlideCopy[] = [];
  if (structured) {
    copyList = structured;
  } else {
    // Split by double newline paragraphs or sentence groups while keeping every character
    const paragraphs = cleaned
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const units =
      paragraphs.length >= 2
        ? paragraphs
        : cleaned
            .split(/(?<=[.!?])\s+/)
            .map((s) => s.trim())
            .filter(Boolean);

    const totalWords = cleaned.split(/\s+/).filter(Boolean).length;
    const idealCount = Math.max(2, Math.min(20, Math.ceil(totalWords / 32)));
    const finalCount = autoDetermineCount
      ? Math.max(2, Math.min(12, Math.max(units.length <= 10 ? units.length : idealCount, 2)))
      : Math.max(2, Math.min(20, targetSlideCount));

    // Group units into finalCount buckets preserving exact text order
    const buckets: string[][] = Array.from({length: finalCount}, () => []);
    if (units.length >= finalCount) {
      for (let i = 0; i < units.length; i++) {
        const bucketIdx = Math.min(
          finalCount - 1,
          Math.floor((i * finalCount) / units.length),
        );
        buckets[bucketIdx].push(units[i]);
      }
    } else {
      // Fewer units than requested slides: split long paragraphs cleanly by sentences
      const sentences = cleaned
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (let i = 0; i < sentences.length; i++) {
        const bucketIdx = Math.min(
          finalCount - 1,
          Math.floor((i * finalCount) / Math.max(1, sentences.length)),
        );
        buckets[bucketIdx].push(sentences[i]);
      }
    }

    copyList = buckets
      .filter((b) => b.length > 0)
      .map((bucket) => {
        const fullText = bucket.join('\n\n');
        const lines = fullText.split(/\n+/).map((l) => l.trim()).filter(Boolean);
        let headline = '';
        let body = '';
        let source = '';
        let cta = '';

        // Detect explicit source line
        const filteredLines: string[] = [];
        for (const l of lines) {
          if (/^(source|sumber|ref|referensi)\s*[:—-]/i.test(l)) {
            source = l;
          } else if (/^(follow|save|share|simpan|bagikan|baca|read more|download)\b/i.test(l) && l.length < 75) {
            cta = l;
          } else {
            filteredLines.push(l);
          }
        }

        if (filteredLines.length >= 2) {
          headline = filteredLines[0];
          body = filteredLines.slice(1).join('\n\n');
        } else {
          const single = filteredLines[0] || fullText;
          const sentences = single.split(/(?<=[.!?])\s+/);
          if (sentences.length >= 2 && sentences[0].length <= 95) {
            headline = sentences[0];
            body = sentences.slice(1).join(' ');
          } else {
            headline = single;
            body = '';
          }
        }

        return {
          headline,
          subheadline: '',
          body,
          caption: '',
          source,
          cta,
          kicker: '',
          quoteAuthor: '',
          highlightNumber: detectNumericHighlight(fullText),
          keywords: extractKeywords(fullText),
        };
      });
  }

  // Ensure minimum 2 slides
  if (copyList.length === 1) {
    copyList.push({
      headline: copyList[0].cta || 'Archive & Read Further',
      subheadline: '',
      body: copyList[0].source || '',
      caption: '',
      source: '',
      cta: copyList[0].cta || 'Save this editorial note',
      kicker: 'CLOSING',
      quoteAuthor: '',
      highlightNumber: '',
      keywords: [],
    });
  }

  const totalWords = cleaned.split(/\s+/).filter(Boolean).length;
  const recommendedSlideCount = Math.max(2, Math.min(20, Math.ceil(totalWords / 34)));
  let densityWarning: string | undefined;
  if (!autoDetermineCount && !structured && recommendedSlideCount > targetSlideCount + 1) {
    densityWarning = `Copywriting contains ${totalWords} words. For comfortable editorial readability without shrinking typography, we recommend at least ${recommendedSlideCount} slides instead of ${targetSlideCount}.`;
  }

  const plans: AnalyzedSlidePlan[] = copyList.map((copy, idx) => {
    const classified = classifyCopyAndRecommend(copy, idx, copyList.length, hasAssets);
    return {
      role: classified.role,
      recommendedArchetype: classified.archetype,
      alternativeArchetypes: classified.alternatives,
      copy,
      suggestInverted: idx === copyList.length - 1 || (idx > 0 && idx % 3 === 0),
    };
  });

  return {
    slides: plans,
    recommendedSlideCount,
    densityWarning,
    source: 'local',
  };
}

/**
 * Calls server-side Gemini Content Intelligence endpoint with automatic schema validation
 * and graceful local fallback if the API fails.
 */
export async function analyzeCopyWithAI(params: {
  rawCopy: string;
  targetSlideCount: number;
  autoDetermineCount: boolean;
  preserveOriginalCopy: boolean;
  stylePresetName: string;
  seed: number;
  hasAssets: boolean;
}): Promise<ContentAnalysisResult> {
  // Structured paste can be parsed deterministically with 100% fidelity
  const structured = parseStructuredCopy(params.rawCopy.trim());
  if (structured && params.preserveOriginalCopy) {
    return analyzeCopyLocally(
      params.rawCopy,
      structured.length,
      false,
      params.hasAssets,
    );
  }

  try {
    const res = await fetch('/api/ai/analyze-copy', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const local = analyzeCopyLocally(
        params.rawCopy,
        params.targetSlideCount,
        params.autoDetermineCount,
        params.hasAssets,
      );
      return {
        ...local,
        aiError: errData.error || `AI service returned status ${res.status}. Used local semantic engine.`,
      };
    }

    const data = await res.json();
    if (!Array.isArray(data?.slides) || data.slides.length < 1) {
      throw new Error('AI returned empty slides payload.');
    }

    const total = data.slides.length;
    const plans: AnalyzedSlidePlan[] = data.slides.map((s: Record<string, unknown>, idx: number) => {
      const copy: SlideCopy = {
        headline: String(s.headline || '').trim() || `Slide ${idx + 1}`,
        subheadline: String(s.subheadline || '').trim(),
        body: String(s.body || '').trim(),
        caption: String(s.caption || '').trim(),
        source: String(s.source || '').trim(),
        cta: String(s.cta || '').trim(),
        kicker: String(s.contentType || '').toUpperCase().slice(0, 24),
        highlightNumber:
          String(s.highlightNumber || '').trim() ||
          detectNumericHighlight(`${s.headline || ''} ${s.body || ''}`),
        quoteAuthor: String(s.quoteAuthor || '').trim(),
        keywords: Array.isArray(s.keywords)
          ? s.keywords.map(String).slice(0, 5)
          : extractKeywords(`${s.headline || ''} ${s.body || ''}`),
      };
      const localFallback = classifyCopyAndRecommend(copy, idx, total, params.hasAssets);
      const recommendedArchetype = normalizeArchetype(
        typeof s.recommendedArchetype === 'string' ? s.recommendedArchetype : undefined,
        localFallback.archetype,
      );
      const altsRaw = Array.isArray(s.alternativeArchetypes)
        ? s.alternativeArchetypes
            .map((a) => normalizeArchetype(String(a), localFallback.archetype))
            .filter((a) => a !== recommendedArchetype)
        : [];
      const alternativeArchetypes = Array.from(
        new Set([...altsRaw, ...localFallback.alternatives]),
      ).slice(0, 4);

      return {
        role: normalizeRole(typeof s.role === 'string' ? s.role : undefined, idx, total),
        recommendedArchetype,
        alternativeArchetypes,
        copy,
        suggestInverted: Boolean(s.suggestInverted),
      };
    });

    return {
      slides: plans,
      recommendedSlideCount: Number(data.recommendedSlideCount) || plans.length,
      densityWarning: typeof data.densityWarning === 'string' && data.densityWarning.trim()
        ? data.densityWarning.trim()
        : undefined,
      source: 'ai',
    };
  } catch (err) {
    const local = analyzeCopyLocally(
      params.rawCopy,
      params.targetSlideCount,
      params.autoDetermineCount,
      params.hasAssets,
    );
    return {
      ...local,
      aiError:
        err instanceof Error
          ? `${err.message} (Applied local editorial engine.)`
          : 'AI request failed. Applied local editorial engine.',
    };
  }
}

export async function analyzeReferencesWithAI(
  files: Array<{dataUrl: string; mimeType: string; name: string}>,
  profileName: string,
): Promise<{profile: ReferenceProfile; source: 'ai' | 'local'; warning?: string}> {
  const firstThumb = files[0]?.dataUrl;
  const fallbackPalette = firstThumb
    ? await extractPaletteFromImage(firstThumb)
    : ({
        background: '#F1EEE5',
        surface: '#E6E2D7',
        primaryAccent: '#E63B25',
        secondaryAccent: '#E4B343',
        tertiaryAccent: '#AAA69D',
        primaryText: '#191919',
        secondaryText: '#3A3834',
        mutedText: '#6F6C64',
        border: '#C9C4B8',
      } as ColorTokens);

  try {
    const images = files.slice(0, 4).map((f) => ({
      mimeType: f.mimeType,
      base64: f.dataUrl.includes(',') ? f.dataUrl.split(',')[1] : f.dataUrl,
    }));

    const res = await fetch('/api/ai/analyze-reference', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({images, profileName}),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Status ${res.status}`);
    }

    const data = await res.json();
    const p = data.palette || {};
    const palette: ColorTokens = {
      background: p.background || fallbackPalette.background,
      surface: p.surface || fallbackPalette.surface,
      primaryAccent: p.primaryAccent || fallbackPalette.primaryAccent,
      secondaryAccent: p.secondaryAccent || fallbackPalette.secondaryAccent,
      tertiaryAccent: p.tertiaryAccent || fallbackPalette.tertiaryAccent,
      primaryText: p.primaryText || fallbackPalette.primaryText,
      secondaryText: p.secondaryText || fallbackPalette.secondaryText,
      mutedText: p.mutedText || fallbackPalette.mutedText,
      border: p.border || fallbackPalette.border,
    };

    const profile: ReferenceProfile = {
      id: `ref-${Date.now()}`,
      name: data.name || profileName || 'Visual Reference Profile',
      thumbnailSrc: firstThumb,
      artDirectionSummary:
        data.artDirectionSummary ||
        'Asymmetric Swiss modular composition with strong typographic hierarchy.',
      detectedDesignCount: Number(data.detectedDesignCount) || files.length,
      layoutArchitecture: data.layoutArchitecture || 'Asymmetric Modular Grid',
      gridStructure: data.gridStructure || '6-column Swiss grid with visible rules',
      typographyCharacter: data.typographyCharacter || 'Tight-tracked neo-grotesk display',
      recommendedHeadlineFont: data.recommendedHeadlineFont || 'Archivo',
      recommendedBodyFont: data.recommendedBodyFont || 'Public Sans',
      textAlignment:
        data.textAlignment === 'center' || data.textAlignment === 'asymmetric'
          ? data.textAlignment
          : 'left',
      photographicTreatment: ['grayscale', 'monochrome', 'duotone', 'halftone', 'matte', 'none'].includes(
        data.photographicTreatment,
      )
        ? data.photographicTreatment
        : 'grayscale',
      geometricStyle: data.geometricStyle || 'Functional color blocks and hairline dividers',
      textureStyle: ['paper-grain', 'film-grain', 'halftone', 'photocopy', 'newspaper', 'subtle-noise', 'none'].includes(
        data.textureStyle,
      )
        ? data.textureStyle
        : 'paper-grain',
      decorativeGridRecommended: Boolean(data.decorativeGridRecommended),
      palette,
      creativeControls: data.creativeControls || {},
      preferredArchetypes: Array.isArray(data.preferredArchetypes)
        ? data.preferredArchetypes
            .map((id: string) => normalizeArchetype(id, 'editorial-lookbook-spread'))
            .slice(0, 6)
        : ['editorial-lookbook-spread', 'swiss-two-column', 'photo-accent-block', 'oversized-headline'],
      createdAt: Date.now(),
    };

    return {profile, source: 'ai'};
  } catch (err) {
    const profile: ReferenceProfile = {
      id: `ref-${Date.now()}`,
      name: profileName || files[0]?.name.replace(/\.[^.]+$/, '') || 'Extracted Reference',
      thumbnailSrc: firstThumb,
      artDirectionSummary:
        'Color tokens and tonal contrast extracted locally from reference imagery with Swiss modernist layout defaults.',
      detectedDesignCount: files.length,
      layoutArchitecture: 'Asymmetric Swiss Editorial Grid',
      gridStructure: '6-column modular grid',
      typographyCharacter: 'High-contrast neo-grotesk display & structured body',
      recommendedHeadlineFont: 'Archivo',
      recommendedBodyFont: 'Public Sans',
      textAlignment: 'left',
      photographicTreatment: 'grayscale',
      geometricStyle: 'Minimalist rectangular color blocks & fine rules',
      textureStyle: 'paper-grain',
      decorativeGridRecommended: true,
      palette: fallbackPalette,
      creativeControls: {
        gridRigidity: 84,
        typographyDominance: 80,
        compositionAsymmetry: 72,
        minimalism: 74,
      },
      preferredArchetypes: [
        'editorial-lookbook-spread',
        'photo-accent-block',
        'swiss-two-column',
        'oversized-statistic',
      ],
      createdAt: Date.now(),
    };

    return {
      profile,
      source: 'local',
      warning:
        err instanceof Error
          ? `AI vision unavailable (${err.message}). Extracted palette & style profile locally.`
          : 'Extracted palette & style profile locally.',
    };
  }
}

export async function rewriteSlideCopyWithAI(
  copy: SlideCopy,
  tone: string,
): Promise<{headline: string; subheadline: string; body: string; error?: string}> {
  try {
    const res = await fetch('/api/ai/rewrite-copy', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        headline: copy.headline,
        subheadline: copy.subheadline,
        body: copy.body,
        tone,
      }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        headline: copy.headline,
        subheadline: copy.subheadline,
        body: copy.body,
        error: errData.error || 'AI rewrite failed.',
      };
    }
    const data = await res.json();
    return {
      headline: data.headline || copy.headline,
      subheadline: data.subheadline ?? copy.subheadline,
      body: data.body ?? copy.body,
    };
  } catch (err) {
    return {
      headline: copy.headline,
      subheadline: copy.subheadline,
      body: copy.body,
      error: err instanceof Error ? err.message : 'AI rewrite unavailable.',
    };
  }
}
