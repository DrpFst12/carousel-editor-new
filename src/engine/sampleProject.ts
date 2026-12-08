import {
  AssetItem,
  CarouselProject,
  LayoutArchetypeId,
  LayoutVariant,
  SlideCopy,
  SlideRole,
  SlideScene,
} from '../types/scene';
import {PALETTE_PRESETS} from './colorEngine';
import {CURATED_EDITORIAL_PHOTO_LIBRARY} from './editorialAssets';
import {createTypographySystem} from './fontRegistry';
import {composeSlideElements, createGridConfig, getViableAlternatives} from './layoutEngine';
import {DEFAULT_CREATIVE_CONTROLS, STYLE_PRESETS} from './stylePresets';

export const BUILTIN_EDITORIAL_ASSETS: AssetItem[] = CURATED_EDITORIAL_PHOTO_LIBRARY;

const SAMPLE_RAW_COPY = `Slide 1
Headline: Culture, Coffee & Urban Light
Subheadline: How independent cafes, slow craft, and brutalist cityscapes shape modern visual culture.
Source: NGAWISM — Kyoto / Berlin / Jakarta
CTA: SWIPE TO EXPLORE

Slide 2
Headline: Morning Pour & Quiet Architecture
Subheadline: Third-wave cafe spaces act as modern living rooms for creative work and conversation.
Body: From hand-thrown stoneware in Kyoto to sunlit concrete espresso bars in Berlin, contemporary cafe culture pairs tactile warmth with architectural clarity. Every surface invites deliberate focus.
Source: Urban Cafe Culture Journal

Slide 3
Headline: 74% of readers linger longer on photographic spreads with asymmetric restraint.
Stat: 74%
Body: Balancing full-bleed documentary photography against clean column measures anchors attention—giving still frames room to breathe without competing decoration.
Source: Editorial Visual Legibility Study

Slide 4
Headline: Between Streetlight & Gallery Wall
Subheadline: Documenting the rhythm of evening transit, brutalist facades, and exhibition corridors.
Body: Paired diptychs reveal contrasts that a single frame misses—soft afternoon espresso steam beside sharp urban steel geometry.
Source: Street & Monograph Plates

Slide 5
Headline: Broadsheet Craft vs. Generic Feeds
Subheadline: Static templates flatten every story into identical boxes, stripping away cultural texture.
Body: Editorial broadsheets classify rhythm first: widescreen letterbox stills for cinema notes, museum mats for archival portraits, and crisp two-column guides for deep essays.
Source: NGAWISM Editorial Architecture

Slide 6
Headline: “Architecture is the learned game, correct and magnificent, of forms assembled in the light.”
Author: Le Corbusier
Body: Light across raw concrete, warm timber, and glass storefront awnings transforms ordinary city blocks into enduring editorial stories.
Source: Vers une architecture

Slide 7
Headline: Publish stories with photographic depth.
Subheadline: Craft 4:5 editorial carousels with custom photo backdrops, curated layouts, and 3x export.
Body: 95 built-in cafe, culture, communication, society, pop, colleges, retro & documentary photographs — plus 20 curated layouts × 2 proportioning variants.
CTA: EXPLORE LAYOUTS & BACKGROUNDS`;

interface SampleSlideSpec {
  role: SlideRole;
  archetypeId: LayoutArchetypeId;
  layoutVariant?: LayoutVariant;
  inverted: boolean;
  assetId?: string;
  usePhotoBackdrop?: boolean;
  copy: SlideCopy;
}

const SAMPLE_SPECS: SampleSlideSpec[] = [
  {
    role: 'cover',
    archetypeId: 'magazine-cover-overlay',
    layoutVariant: 'a',
    inverted: false,
    assetId: 'asset-ed-01',
    copy: {
      headline: 'Culture, Coffee & Urban Light',
      subheadline: 'How independent cafes, slow craft, and modern cityscapes shape contemporary editorial design.',
      body: '',
      caption: 'ISSUE NO. 08',
      source: 'NGAWISM — Kyoto / Berlin / Jakarta',
      cta: 'SWIPE →',
      highlightNumber: '08',
      quoteAuthor: '',
      kicker: 'NGAWISM · CULTURE & CITY',
      keywords: ['Cafe Culture', 'Architecture', 'Photography'],
    },
  },
  {
    role: 'intro',
    archetypeId: 'editorial-lookbook-spread',
    layoutVariant: 'b',
    inverted: false,
    assetId: 'asset-ed-03',
    copy: {
      headline: 'Morning Pour & Quiet Space',
      subheadline: 'Third-wave cafes double as modern studios.',
      body: 'From warm stoneware ceramics to sunlit espresso counters, contemporary cafe culture blends tactile craft with disciplined architectural geometry.',
      caption: 'Plate 01 — Pour-Over Ritual',
      source: 'Urban Cafe Journal — Tokyo Field Notes',
      cta: '',
      highlightNumber: '02',
      quoteAuthor: '',
      kicker: '01 / CAFE ARCHIVE',
      keywords: ['Espresso', 'Interior', 'Tactility'],
    },
  },
  {
    role: 'statistic',
    archetypeId: 'oversized-statistic',
    layoutVariant: 'a',
    inverted: true,
    assetId: 'asset-ed-31',
    copy: {
      headline: 'Visual restraint doubles reader dwell across multi-slide essays.',
      subheadline: 'Generous negative space elevates documentary photography.',
      body: 'Balancing atmospheric photography against disciplined typographic columns keeps every frame readable on mobile without sacrificing editorial print character.',
      caption: '',
      source: 'Basel & Tokyo Editorial Readability Study',
      cta: '',
      highlightNumber: '74%',
      quoteAuthor: '',
      kicker: '02 / EVIDENCE',
      keywords: ['74%', 'Dwell Time', 'Restraint'],
    },
  },
  {
    role: 'visual',
    archetypeId: 'split-diptych-editorial',
    layoutVariant: 'a',
    inverted: false,
    assetId: 'asset-ed-22',
    copy: {
      headline: 'Between Streetlight & Gallery Wall',
      subheadline: 'Diptych studies of metropolitan light and cultural interiors.',
      body: 'Pairing two contrasting plates side-by-side creates narrative tension—urban transit geometry in dialogue with intimate quiet rooms.',
      caption: 'Fig. 04 — Diptych Study',
      source: 'Metropolitan Visual Archive',
      cta: '',
      highlightNumber: '04',
      quoteAuthor: '',
      kicker: '03 / DIPTYCH',
      keywords: ['Cityscape', 'Diptych', 'Light'],
    },
  },
  {
    role: 'explanation',
    archetypeId: 'window-cutout-backdrop',
    layoutVariant: 'b',
    inverted: false,
    assetId: 'asset-ed-13',
    usePhotoBackdrop: true,
    copy: {
      headline: 'Broadsheet Craft vs. Generic Feeds',
      subheadline: 'Atmospheric photographic backdrops meet crisp floating paper.',
      body: 'Static templates cram every slide into identical boxes. Adaptive editorial composition shifts from widescreen cinema stills to museum mats and floating paper windows.',
      caption: '',
      source: 'NGAWISM Layout Architecture',
      cta: '',
      highlightNumber: '05',
      quoteAuthor: '',
      kicker: '04 / ARCHITECTURE',
      keywords: ['Editorial', 'Paper Card', 'Backdrop'],
    },
  },
  {
    role: 'quotation',
    archetypeId: 'editorial-quotation',
    layoutVariant: 'b',
    inverted: false,
    assetId: 'asset-ed-25',
    copy: {
      headline: 'Architecture is the learned game, correct and magnificent, of forms assembled in the light.',
      subheadline: '',
      body: 'Light falling across concrete courtyards, corner cafes, and museum galleries turns everyday city streets into editorial theater.',
      caption: '',
      source: 'Vers une architecture — Field Archive',
      cta: '',
      highlightNumber: '1923',
      quoteAuthor: 'Le Corbusier',
      kicker: '05 / CITATION',
      keywords: ['Architecture', 'Light', 'Modernism'],
    },
  },
  {
    role: 'closing',
    archetypeId: 'cafe-menu-broadsheet',
    layoutVariant: 'a',
    inverted: false,
    assetId: 'asset-ed-06',
    copy: {
      headline: 'Publish stories with photographic depth.',
      subheadline: 'Explore 95 curated photos, photo backgrounds & 20 layouts × 2 proportions.',
      body: '95 built-in cafe, culture, communication, society, pop, colleges, retro & documentary photographs—plus crisp 4:5 PNG slides exported up to 3240 × 4050.',
      caption: 'Closing Folio',
      source: 'NGAWISM Editorial Studio',
      cta: 'OPEN BACKGROUNDS & ASSETS',
      highlightNumber: '07',
      quoteAuthor: '',
      kicker: '06 / COLOPHON',
      keywords: ['4:5 Export', 'Photography', 'Broadsheet'],
    },
  },
];

export function createSampleProject(name = 'NGAWISM — Editorial Issue'): CarouselProject {
  const preset = STYLE_PRESETS[0]; // Swiss Classic
  const palette = PALETTE_PRESETS[0]; // Swiss Vermilion
  const typography = createTypographySystem(
    preset.primaryFont,
    preset.secondaryFont,
    preset.technicalFont,
  );
  const globalGrid = createGridConfig(preset.gridType, {
    exportAsDecorativeGrid: false,
    gridColor: preset.gridColor,
    opacity: preset.gridOpacity,
  });
  const creativeControls = {...DEFAULT_CREATIVE_CONTROLS, ...preset.creativeControls};

  const slides: SlideScene[] = SAMPLE_SPECS.map((spec, idx) => {
    const primaryAsset = BUILTIN_EDITORIAL_ASSETS.find((a) => a.id === spec.assetId);
    const slideGrid = {
      ...globalGrid,
      exportAsDecorativeGrid: idx === 2,
      gridColor: spec.inverted ? '#F1EEE5' : preset.gridColor,
      opacity: spec.inverted ? 0.1 : preset.gridOpacity,
    };
    const bgColor = spec.inverted ? palette.tokens.primaryText : palette.tokens.background;
    const background = spec.usePhotoBackdrop && primaryAsset
      ? {
          mode: 'photo' as const,
          photoAssetId: primaryAsset.id,
          photoSrc: primaryAsset.src,
          arrangement: 'full-bleed' as const,
          scrim: 'dark-scrim' as const,
          scrimOpacity: 42,
          blur: 4,
          treatment: 'matte' as const,
          treatmentIntensity: 70,
          brightness: 94,
          contrast: 106,
          scale: 1.04,
          panX: 0,
          panY: 0,
        }
      : undefined;

    const elements = composeSlideElements({
      slideIndex: idx,
      totalSlides: SAMPLE_SPECS.length,
      role: spec.role,
      archetypeId: spec.archetypeId,
      layoutVariant: spec.layoutVariant || 'a',
      seed: 104 + idx * 17,
      copy: spec.copy,
      tokens: palette.tokens,
      inverted: spec.inverted,
      typography,
      creativeControls,
      grid: slideGrid,
      imageTreatment: preset.imageTreatment,
      chromeStyle: preset.chromeStyle,
      background,
      seriesLabel: 'NGAWISM',
      authorHandle: '@andkeditorial',
      primaryAsset,
      secondaryAssets: BUILTIN_EDITORIAL_ASSETS,
    });

    return {
      id: `slide-sample-${idx + 1}`,
      role: spec.role,
      archetypeId: spec.archetypeId,
      layoutVariant: spec.layoutVariant || 'a',
      alternativeArchetypes: getViableAlternatives(spec.role, spec.archetypeId, true),
      seed: 104 + idx * 17,
      backgroundColor: bgColor,
      background,
      chromeStyle: preset.chromeStyle,
      inverted: spec.inverted,
      locked: false,
      copy: spec.copy,
      assetId: spec.assetId,
      grid: slideGrid,
      texture: preset.texture,
      textureIntensity: preset.textureIntensity,
      elements,
      baselineElements: elements.map((e) => ({...e})),
    };
  });

  const now = Date.now();
  return {
    id: `proj-${now}`,
    name,
    createdAt: now,
    updatedAt: now,
    rawCopy: SAMPLE_RAW_COPY,
    copyMode: 'structured',
    preserveOriginalCopy: true,
    autoDetermineSlideCount: false,
    targetSlideCount: slides.length,
    activeStylePresetId: preset.id,
    paletteId: palette.id,
    colorHarmonyMode: 'neutral-single',
    tokens: {...palette.tokens},
    typography,
    creativeControls,
    globalGrid,
    slides,
    assets: [...BUILTIN_EDITORIAL_ASSETS],
    customFonts: [],
    references: [],
    customStyles: [],
    seriesLabel: 'NGAWISM',
    authorHandle: '@andkeditorial',
  };
}
