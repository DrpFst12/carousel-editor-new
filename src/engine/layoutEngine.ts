import {
  AssetItem,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  ColorTokens,
  CreativeControls,
  EditorialChromeStyle,
  FontDefinition,
  GridConfig,
  GridType,
  ImageTreatmentType,
  LayoutArchetypeId,
  LayoutCategory,
  LayoutVariant,
  ReferenceProfile,
  SceneElement,
  SlideBackgroundConfig,
  SlideCopy,
  SlideRole,
  SlideScene,
  TextElement,
  TypographyRole,
  TypographySystem,
} from '../types/scene';
import {ensureContrast, getInvertedTokens, relativeLuminance} from './colorEngine';
import {autoResolveSlideElements} from './validationEngine';

export interface ArchetypeVariantMeta {
  id: LayoutVariant;
  label: string;
  ratio: string;
}

export interface ArchetypeMeta {
  id: LayoutArchetypeId;
  name: string;
  category: LayoutCategory;
  description: string;
  needsImage?: boolean;
  variants: [ArchetypeVariantMeta, ArchetypeVariantMeta];
}

export const LAYOUT_ARCHETYPES: ArchetypeMeta[] = [
  {
    id: 'magazine-cover-overlay',
    name: 'Magazine Cover Masthead',
    category: 'photography',
    description: 'Full-bleed photographic cover with bold masthead or upper editorial split',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Bottom Bleed Scrim', ratio: '70/30'},
      {id: 'b', label: 'Upper Photo + Base Panel', ratio: '55/45'},
    ],
  },
  {
    id: 'editorial-lookbook-spread',
    name: 'Lookbook Asymmetric Spread',
    category: 'photography',
    description: 'Edge-bleed vertical plate contrasted against crisp editorial paper folio',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Symmetric Split Folio', ratio: '50/50'},
      {id: 'b', label: 'Panoramic Hero + Rail', ratio: '65/35'},
    ],
  },
  {
    id: 'cinematic-letterbox',
    name: 'Cinematic Film Still',
    category: 'photography',
    description: 'Anamorphic widescreen film plate paired with overlapping display type',
    needsImage: true,
    variants: [
      {id: 'a', label: '2.39:1 Center Aperture', ratio: '2.39:1'},
      {id: 'b', label: 'Top Bleed Still + Folio', ratio: '60/40'},
    ],
  },
  {
    id: 'polaroid-gallery-wall',
    name: 'Gallery Print Stack',
    category: 'photography',
    description: 'Mounted archival gallery prints with drop shadows and curatorial commentary',
    needsImage: true,
    variants: [
      {id: 'a', label: '3-Print Tilted Scatter', ratio: '58/42'},
      {id: 'b', label: 'Dual Prints + Left Spine', ratio: '38/62'},
    ],
  },
  {
    id: 'split-diptych-editorial',
    name: 'Twin Photo Diptych',
    category: 'photography',
    description: 'Two contrasting photographs anchored by a razor hairline spine and folio notes',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Side-by-Side Plates', ratio: '52/48'},
      {id: 'b', label: 'Stacked Vertical + Card', ratio: '60/40'},
    ],
  },
  {
    id: 'window-cutout-backdrop',
    name: 'Floating Paper Window',
    category: 'photography',
    description: 'Atmospheric full-bleed photo surrounding an elevated editorial paper card',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Centered Floating Sheet', ratio: '82% Frame'},
      {id: 'b', label: 'Offset Bottom-Right Card', ratio: '35/65'},
    ],
  },
  {
    id: 'cafe-menu-broadsheet',
    name: 'Broadsheet Photo Folio',
    category: 'photography',
    description: 'Double-rule publication masthead uniting photographic cuts and 2-col prose',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Upper-Right Cut + 2-Col', ratio: '42/58'},
      {id: 'b', label: 'Tall Left Plate + Guide', ratio: '55/45'},
    ],
  },
  {
    id: 'panoramic-ribbon-story',
    name: 'Panoramic Ribbon Spread',
    category: 'photography',
    description: 'Edge-to-edge 1080px photo ribbon slicing across bold headline & justified prose',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Center Horizontal Ribbon', ratio: '32/36/32'},
      {id: 'b', label: 'Lower Full-Width Band', ratio: '56/44'},
    ],
  },
  {
    id: 'archival-index-folio',
    name: 'Museum Mat Specimen',
    category: 'photography',
    description: 'Curated exhibition mat border with registration corners and specimen notes',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Centered Exhibition Mat', ratio: '60/40'},
      {id: 'b', label: 'Asymmetric Tall Plate', ratio: '66/34'},
    ],
  },
  {
    id: 'photo-collage-mosaic',
    name: 'Asymmetric Photo Mosaic',
    category: 'photography',
    description: 'Multi-frame photographic grid interlocked with solid accent title module',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Top Hero + 3-Cell Strip', ratio: '64/36'},
      {id: 'b', label: 'Full Left Spine + Stack', ratio: '50/50'},
    ],
  },
  {
    id: 'type-over-photo-knockout',
    name: 'Arch Knockout & Display',
    category: 'photography',
    description: 'Monumental 80px bold display headline interlocking with arched hero frame',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Right Arch + Left Essay', ratio: '40/60'},
      {id: 'b', label: 'Centered Portal Arch', ratio: '72% Arch'},
    ],
  },
  {
    id: 'duotone-poster-bleed',
    name: 'Duotone Bleed & Seal',
    category: 'photography',
    description: 'High-contrast duotone bleed poster featuring modernist ring seal & bold title',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Full Bleed Duotone', ratio: '100% Bleed'},
      {id: 'b', label: 'Upper Duotone + Poster', ratio: '62/38'},
    ],
  },
  {
    id: 'photo-accent-block',
    name: 'Photo + Architectural Plane',
    category: 'photography',
    description: 'Offset portrait/architecture layered against bold modernist accent plane',
    needsImage: true,
    variants: [
      {id: 'a', label: 'Left Block + Right Plate', ratio: '44/56'},
      {id: 'b', label: 'Top Bleed + Vertical Bar', ratio: '58/42'},
    ],
  },
  {
    id: 'contact-sheet',
    name: '35mm Contact Sheet',
    category: 'photography',
    description: 'Archival multi-frame filmstrip proof layout with technical figure indices',
    needsImage: true,
    variants: [
      {id: 'a', label: '3-Frame Filmstrip Row', ratio: '3× Strip'},
      {id: 'b', label: '2×2 Proof Grid + Rail', ratio: '38/62'},
    ],
  },
  {
    id: 'oversized-headline',
    name: 'Monumental Display Poster',
    category: 'typography',
    description: 'Commanding 80px bold display poster with optional photographic corner cut',
    variants: [
      {id: 'a', label: 'Top Title + 2-Col Base', ratio: '58/42'},
      {id: 'b', label: 'Staggered Split Words', ratio: '45/55'},
    ],
  },
  {
    id: 'vertical-kinetic',
    name: '90° Vertical Spine Spread',
    category: 'typography',
    description: 'Rotated architectural spine paired with crisp horizontal editorial typography',
    variants: [
      {id: 'a', label: 'Left Vertical Spine', ratio: '18/82'},
      {id: 'b', label: 'Right Spine + Inset Cut', ratio: '78/22'},
    ],
  },
  {
    id: 'swiss-two-column',
    name: 'Zürich Broadsheet Columns',
    category: 'editorial',
    description: 'Classic double-column or sidebar-rail magazine spread for structured reading',
    variants: [
      {id: 'a', label: 'Double Column Measure', ratio: '50/50 Cols'},
      {id: 'b', label: 'Margin Rail + Main Essay', ratio: '28/72'},
    ],
  },
  {
    id: 'oversized-statistic',
    name: 'Tabular Statistic Hero',
    category: 'data',
    description: 'Monumental numerical centerpiece balanced with analytical visual bars',
    variants: [
      {id: 'a', label: 'Full-Width Metric Hero', ratio: '40/60'},
      {id: 'b', label: 'Split Stat + Ratio Bars', ratio: '45/55'},
    ],
  },
  {
    id: 'editorial-quotation',
    name: 'Literary Pull-Quote Folio',
    category: 'data',
    description: 'Signature pull-quote composition with sculptural quote mark or tinted folio',
    variants: [
      {id: 'a', label: 'Oversized Glyph + Quote', ratio: 'Classic'},
      {id: 'b', label: 'Surface Card + Portrait Cut', ratio: '65/35'},
    ],
  },
  {
    id: 'key-statement',
    name: 'Closing Thesis & CTA',
    category: 'data',
    description: 'Concluding statement or thesis/counterpoint spread with high-contrast CTA strip',
    variants: [
      {id: 'a', label: 'Statement + Full CTA Bar', ratio: '78/22'},
      {id: 'b', label: 'Dual Contrast Panels', ratio: '50/50'},
    ],
  },
];

const LEGACY_ARCHETYPE_MAP: Record<string, {archetypeId: LayoutArchetypeId; variant: LayoutVariant}> = {
  'full-bleed-photo': {archetypeId: 'magazine-cover-overlay', variant: 'a'},
  'bw-editorial-split': {archetypeId: 'panoramic-ribbon-story', variant: 'b'},
  'masked-editorial-photo': {archetypeId: 'type-over-photo-knockout', variant: 'b'},
  'architectural-photo': {archetypeId: 'archival-index-folio', variant: 'b'},
  'stacked-manifesto': {archetypeId: 'oversized-headline', variant: 'b'},
  'split-word-experimental': {archetypeId: 'oversized-headline', variant: 'b'},
  'asymmetrical-split': {archetypeId: 'editorial-lookbook-spread', variant: 'b'},
  'minimal-statement': {archetypeId: 'editorial-quotation', variant: 'a'},
  'three-column-editorial': {archetypeId: 'swiss-two-column', variant: 'a'},
  'modular-grid-article': {archetypeId: 'swiss-two-column', variant: 'b'},
  'sidebar-editorial': {archetypeId: 'swiss-two-column', variant: 'b'},
  'index-timeline': {archetypeId: 'cafe-menu-broadsheet', variant: 'b'},
  'process-steps': {archetypeId: 'cafe-menu-broadsheet', variant: 'b'},
  'editorial-comparison': {archetypeId: 'key-statement', variant: 'b'},
  'source-article': {archetypeId: 'swiss-two-column', variant: 'b'},
  'bauhaus-geometric': {archetypeId: 'photo-accent-block', variant: 'a'},
  'modular-color-blocks': {archetypeId: 'photo-collage-mosaic', variant: 'a'},
  'visible-grid-poster': {archetypeId: 'oversized-headline', variant: 'a'},
  'constructivist-diagonal': {archetypeId: 'duotone-poster-bleed', variant: 'b'},
  'numerical-comparison': {archetypeId: 'oversized-statistic', variant: 'b'},
};

export function normalizeLegacyArchetype(
  id: string | undefined,
  variant?: LayoutVariant,
): {archetypeId: LayoutArchetypeId; variant: LayoutVariant} {
  if (id && LAYOUT_ARCHETYPES.some((a) => a.id === id)) {
    return {archetypeId: id as LayoutArchetypeId, variant: variant || 'a'};
  }
  if (id && LEGACY_ARCHETYPE_MAP[id]) {
    const mapped = LEGACY_ARCHETYPE_MAP[id];
    return {archetypeId: mapped.archetypeId, variant: variant || mapped.variant};
  }
  return {archetypeId: 'editorial-lookbook-spread', variant: variant || 'a'};
}

export function createGridConfig(
  type: GridType,
  overrides: Partial<GridConfig> = {},
): GridConfig {
  const baseByType: Record<GridType, Partial<GridConfig>> = {
    '4-col': {columns: 4, rows: 5, gutter: 28, marginLeft: 72, marginRight: 72, marginTop: 72, marginBottom: 72},
    '6-col': {columns: 6, rows: 6, gutter: 22, marginLeft: 64, marginRight: 64, marginTop: 64, marginBottom: 64},
    '8-col': {columns: 8, rows: 8, gutter: 18, marginLeft: 60, marginRight: 60, marginTop: 60, marginBottom: 60},
    '12-col': {columns: 12, rows: 10, gutter: 14, marginLeft: 56, marginRight: 56, marginTop: 56, marginBottom: 56},
    modular: {columns: 6, rows: 8, gutter: 18, marginLeft: 64, marginRight: 64, marginTop: 64, marginBottom: 64},
    manuscript: {columns: 1, rows: 4, gutter: 0, marginLeft: 96, marginRight: 96, marginTop: 88, marginBottom: 88},
    hierarchical: {columns: 5, rows: 6, gutter: 20, marginLeft: 64, marginRight: 64, marginTop: 64, marginBottom: 64},
    baseline: {columns: 6, rows: 12, gutter: 20, marginLeft: 64, marginRight: 64, marginTop: 64, marginBottom: 64, baseline: 24},
    asymmetrical: {columns: 5, rows: 6, gutter: 20, marginLeft: 56, marginRight: 88, marginTop: 64, marginBottom: 64, alignment: 'asymmetric'},
    custom: {columns: 6, rows: 6, gutter: 20, marginLeft: 64, marginRight: 64, marginTop: 64, marginBottom: 64},
  };
  const d = baseByType[type] || baseByType['6-col'];
  return {
    type,
    columns: d.columns ?? 6,
    rows: d.rows ?? 6,
    marginTop: d.marginTop ?? 64,
    marginRight: d.marginRight ?? 64,
    marginBottom: d.marginBottom ?? 64,
    marginLeft: d.marginLeft ?? 64,
    gutter: d.gutter ?? 20,
    baseline: d.baseline ?? 24,
    opacity: 0.16,
    visibleInEditor: true,
    exportAsDecorativeGrid: false,
    gridColor: '#E63B25',
    alignment: d.alignment ?? 'left',
    snapEnabled: true,
    snapSensitivity: 12,
    ...overrides,
  };
}

export interface ComposeContext {
  slideIndex: number;
  totalSlides: number;
  role: SlideRole;
  archetypeId: LayoutArchetypeId;
  layoutVariant?: LayoutVariant;
  seed: number;
  copy: SlideCopy;
  tokens: ColorTokens;
  inverted: boolean;
  typography: TypographySystem;
  creativeControls: CreativeControls;
  grid: GridConfig;
  imageTreatment: ImageTreatmentType;
  chromeStyle?: EditorialChromeStyle;
  background?: SlideBackgroundConfig;
  seriesLabel: string;
  authorHandle: string;
  primaryAsset?: AssetItem;
  secondaryAssets?: AssetItem[];
  referenceProfile?: ReferenceProfile;
  existingElements?: SceneElement[];
  customFonts?: FontDefinition[];
}

function blendControl(baseVal: number, refVal: number | undefined, influencePct: number): number {
  if (refVal === undefined) return baseVal;
  const w = Math.max(0, Math.min(1, influencePct / 100));
  return Math.round(baseVal * (1 - w) + refVal * w);
}

function makeTextEl(
  id: string,
  name: string,
  role: TypographyRole,
  content: string,
  typography: TypographySystem,
  props: Partial<TextElement>,
): TextElement {
  const rc = typography.roles[role];
  const isHeadline =
    role === 'displayHeadline' || role === 'primaryHeadline' || role === 'secondaryHeadline';
  const isChrome = role === 'metadata' || role === 'footnote' || role === 'pageNumber';
  const defaultSize = isHeadline ? 80 : role === 'body' ? 25 : isChrome ? 20 : 25;
  const defaultAlign: TextElement['align'] = role === 'body' ? 'justify' : 'left';
  const defaultWeight = isHeadline ? Math.max(700, rc.fontWeight) : rc.fontWeight;

  const roleCols = rc.columns;

  return {
    id,
    name,
    type: 'text',
    role,
    content,
    x: 64,
    y: 120,
    width: 952,
    height: 160,
    rotation: 0,
    opacity: 1,
    zIndex: 10,
    visible: true,
    lockedPosition: false,
    lockedStyle: false,
    lockedContent: false,
    fontFamily: rc.fontFamily,
    fontSize: defaultSize,
    fontWeight: defaultWeight,
    fontStyle: 'normal',
    lineHeight: rc.lineHeight,
    letterSpacing: rc.letterSpacing,
    wordSpacing: 0,
    align: defaultAlign,
    textTransform: rc.textTransform,
    textDecoration: 'none',
    color: '#141414',
    ...props,
    ...(roleCols
      ? {
          columns: roleCols,
          columnGap: props.columnGap ?? 28,
        }
      : {}),
  };
}

export function getViableAlternatives(
  role: SlideRole,
  current: LayoutArchetypeId,
  hasAsset: boolean,
): LayoutArchetypeId[] {
  const pools: Record<SlideRole, LayoutArchetypeId[]> = {
    cover: ['magazine-cover-overlay', 'duotone-poster-bleed', 'type-over-photo-knockout', 'photo-accent-block', 'editorial-lookbook-spread'],
    intro: ['editorial-lookbook-spread', 'window-cutout-backdrop', 'cafe-menu-broadsheet', 'panoramic-ribbon-story', 'swiss-two-column'],
    statement: ['duotone-poster-bleed', 'window-cutout-backdrop', 'oversized-headline', 'vertical-kinetic', 'key-statement'],
    explanation: ['cafe-menu-broadsheet', 'panoramic-ribbon-story', 'editorial-lookbook-spread', 'swiss-two-column', 'archival-index-folio'],
    statistic: ['oversized-statistic', 'photo-accent-block', 'swiss-two-column', 'oversized-headline'],
    quotation: ['editorial-quotation', 'window-cutout-backdrop', 'cinematic-letterbox', 'archival-index-folio'],
    comparison: ['split-diptych-editorial', 'key-statement', 'swiss-two-column', 'photo-collage-mosaic'],
    timeline: ['contact-sheet', 'cafe-menu-broadsheet', 'polaroid-gallery-wall', 'photo-collage-mosaic'],
    visual: ['editorial-lookbook-spread', 'cinematic-letterbox', 'polaroid-gallery-wall', 'split-diptych-editorial', 'photo-collage-mosaic', 'archival-index-folio'],
    closing: ['key-statement', 'magazine-cover-overlay', 'window-cutout-backdrop', 'duotone-poster-bleed'],
  };

  const candidates = (pools[role] || pools.explanation).filter((id) => {
    const meta = LAYOUT_ARCHETYPES.find((a) => a.id === id);
    if (meta?.needsImage && !hasAsset) return false;
    return id !== current;
  });

  const fallbackPool: LayoutArchetypeId[] = [
    'oversized-headline',
    'swiss-two-column',
    'vertical-kinetic',
    'key-statement',
    'editorial-quotation',
  ].filter((id) => id !== current) as LayoutArchetypeId[];

  return Array.from(new Set([...candidates, ...fallbackPool])).slice(0, 4);
}

/**
 * Core Adaptive Editorial Layout Engine (20 Curated Archetypes × 2 Visual Proportion Sub-Options)
 * Defaults:
 *   - Header / Display Titles: Bold (fontWeight >= 700), 80px
 *   - Body Text: 25px, Justified ('justify')
 *   - Header / Footer Chrome: 20px
 */
export function composeSlideElements(ctx: ComposeContext): SceneElement[] {
  const cc = ctx.creativeControls;
  const ref = ctx.referenceProfile;
  const refInf = ref ? cc.referenceInfluence : 0;

  const minimalism = blendControl(cc.minimalism, ref?.creativeControls.minimalism, refInf);
  const gridRigidity = blendControl(cc.gridRigidity, ref?.creativeControls.gridRigidity, refInf);
  const negSpace = blendControl(cc.negativeSpace, ref?.creativeControls.negativeSpace, refInf);
  const graphicComp = blendControl(cc.graphicComplexity, ref?.creativeControls.graphicComplexity, refInf);
  const accentInt = blendControl(cc.accentColorIntensity, ref?.creativeControls.accentColorIntensity, refInf);

  // Responsive Swiss margins
  const marginScale = 0.8 + (negSpace / 100) * 0.5;
  const ml = Math.round(ctx.grid.marginLeft * marginScale);
  const mr = Math.round(ctx.grid.marginRight * marginScale);
  const mt = Math.round(ctx.grid.marginTop * marginScale);
  const mb = Math.round(ctx.grid.marginBottom * marginScale);
  const innerW = CANVAS_WIDTH - ml - mr;

  // Color tokens respecting inversion + photo/gradient background contrast
  const rawTokens = ctx.inverted ? getInvertedTokens(ctx.tokens) : ctx.tokens;
  let effectiveBgHex = rawTokens.background;
  let forceLightInkOverPhoto = false;
  let forceDarkInkOverPhoto = false;

  if (ctx.background?.mode === 'photo' && ctx.background.photoSrc) {
    const scrim = ctx.background.scrim || 'dark-scrim';
    if (scrim === 'light-scrim' || scrim === 'frosted-band') {
      effectiveBgHex = ctx.background.scrimColor || '#F4F2EC';
      forceDarkInkOverPhoto = true;
    } else if (scrim === 'duotone-tint') {
      effectiveBgHex = ctx.background.scrimColor || '#1C1B18';
      forceLightInkOverPhoto = relativeLuminance(effectiveBgHex) < 0.35;
    } else {
      effectiveBgHex = ctx.background.scrimColor || '#141414';
      forceLightInkOverPhoto = true;
    }
  } else if (ctx.background?.mode === 'gradient' && ctx.background.gradientColorA) {
    effectiveBgHex = ctx.background.gradientColorA;
    forceLightInkOverPhoto = relativeLuminance(effectiveBgHex) < 0.35;
  }

  const t: ColorTokens = forceLightInkOverPhoto
    ? {
        ...rawTokens,
        primaryText: '#F7F5EE',
        secondaryText: '#E6E2D8',
        mutedText: '#C5C0B5',
        border: 'rgba(247,245,238,0.42)',
      }
    : forceDarkInkOverPhoto
    ? {
        ...rawTokens,
        primaryText: '#141413',
        secondaryText: '#2E2D29',
        mutedText: '#57544C',
        border: 'rgba(20,20,19,0.28)',
      }
    : rawTokens;
  const accentSafe = ensureContrast(t.primaryAccent, effectiveBgHex, 3.0).hex;

  // Requested Typography Defaults: Bold 80 Header, 25 Justified Body, 20 Header/Footer Chrome
  const headlineText = ctx.copy.headline || 'Untitled Editorial';
  const baseDisplaySize = 80;
  const bodyFontSize = 25;
  const chromeFontSize = 20;

  const slideNumStr = `${String(ctx.slideIndex + 1).padStart(2, '0')} / ${String(
    ctx.totalSlides,
  ).padStart(2, '0')}`;
  const kickerText = ctx.copy.kicker || ctx.seriesLabel || 'NGAWISM';
  const defaultAttribution = ctx.copy.source || ctx.authorHandle || '@andkeditorial';
  const assetSrc = ctx.primaryAsset?.src || '';
  const hasPhoto = Boolean(assetSrc);

  const normalized = normalizeLegacyArchetype(ctx.archetypeId, ctx.layoutVariant);
  const variant: LayoutVariant = normalized.variant;
  const targetMeta = LAYOUT_ARCHETYPES.find((a) => a.id === normalized.archetypeId);
  const effectiveArchetype: LayoutArchetypeId =
    !hasPhoto && targetMeta?.needsImage ? 'oversized-headline' : normalized.archetypeId;

  const chromeStyle: EditorialChromeStyle = ctx.chromeStyle || 'swiss-rule';

  const elements: SceneElement[] = [];
  let z = 1;
  const push = (el: SceneElement) => {
    elements.push({...el, zIndex: z++});
  };

  // Universal Editorial Running Header & Footer Chrome (20px default)
  const addRunningChrome = (options?: {
    hideHeaderRule?: boolean;
    lightOnPhoto?: boolean;
    hideFooter?: boolean;
    overrideChrome?: EditorialChromeStyle;
  }) => {
    const activeChrome = options?.overrideChrome || chromeStyle;
    const isLightText = options?.lightOnPhoto || forceLightInkOverPhoto;
    const ink = isLightText ? '#F5F4EE' : t.mutedText;
    const crispInk = isLightText ? '#FFFFFF' : t.primaryText;
    const ruleColor = isLightText ? 'rgba(245,244,238,0.45)' : t.border;
    const footerY = CANVAS_HEIGHT - mb - 34;

    if (activeChrome === 'minimal-bare') {
      push(
        makeTextEl(`el-kicker-${ctx.slideIndex}`, 'Series Kicker', 'metadata', kickerText, ctx.typography, {
          x: ml,
          y: mt - 14,
          width: Math.round(innerW * 0.65),
          height: 34,
          fontSize: chromeFontSize,
          color: ink,
          copyField: 'kicker',
        }),
      );
      push(
        makeTextEl(`el-pagenum-${ctx.slideIndex}`, 'Slide Index', 'pageNumber', slideNumStr, ctx.typography, {
          x: ml + Math.round(innerW * 0.7),
          y: mt - 14,
          width: Math.round(innerW * 0.3),
          height: 34,
          fontSize: chromeFontSize,
          align: 'right',
          color: crispInk,
          copyField: 'pageNumber',
        }),
      );
      if (!options?.hideFooter) {
        push(
          makeTextEl(`el-source-${ctx.slideIndex}`, 'Source / Attribution', 'footnote', defaultAttribution, ctx.typography, {
            x: ml,
            y: footerY,
            width: Math.round(innerW * 0.76),
            height: 34,
            fontSize: chromeFontSize,
            color: ink,
            copyField: 'source',
          }),
        );
      }
      return;
    }

    if (activeChrome === 'magazine-masthead') {
      push(
        makeTextEl(`el-kicker-${ctx.slideIndex}`, 'Masthead Tag', 'metadata', `${kickerText} · ${slideNumStr}`, ctx.typography, {
          x: ml,
          y: mt - 16,
          width: innerW,
          height: 36,
          fontSize: chromeFontSize,
          align: 'center',
          letterSpacing: 0.12,
          color: crispInk,
          copyField: 'kicker',
        }),
      );
      if (!options?.hideHeaderRule) {
        push({
          id: `el-top-rule-${ctx.slideIndex}`,
          name: 'Masthead Double Rule',
          type: 'rule',
          orientation: 'horizontal',
          x: ml,
          y: mt + 26,
          width: innerW,
          height: 2,
          rotation: 0,
          opacity: 0.9,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          stroke: crispInk,
          strokeWidth: 2,
        });
      }
      if (!options?.hideFooter) {
        const footStr = [defaultAttribution, ctx.copy.cta || 'CONTINUE']
          .filter(Boolean)
          .join('  ·  ');
        push(
          makeTextEl(`el-source-${ctx.slideIndex}`, 'Masthead Colophon', 'footnote', footStr, ctx.typography, {
            x: ml,
            y: footerY,
            width: innerW,
            height: 34,
            fontSize: chromeFontSize,
            align: 'center',
            letterSpacing: 0.06,
            color: ink,
            copyField: 'source',
          }),
        );
      }
      return;
    }

    if (activeChrome === 'archival-stamp') {
      push(
        makeTextEl(`el-kicker-${ctx.slideIndex}`, 'Archival Catalog Tag', 'metadata', `CAT. ${String(ctx.slideIndex + 1).padStart(2, '0')} — ${kickerText}`, ctx.typography, {
          x: ml,
          y: mt - 14,
          width: Math.round(innerW * 0.72),
          height: 34,
          fontSize: chromeFontSize,
          letterSpacing: 0.08,
          color: ink,
          copyField: 'kicker',
        }),
      );
      push({
        id: `el-stamp-dots-${ctx.slideIndex}`,
        name: 'Catalog Index Dots',
        type: 'ornament',
        ornament: 'index-dots',
        x: ml + innerW - 90,
        y: mt - 8,
        width: 84,
        height: 18,
        rotation: 0,
        opacity: 0.85,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        color: isLightText ? '#FFFFFF' : accentSafe,
        strokeWidth: 1.8,
      });
      if (!options?.hideHeaderRule) {
        push({
          id: `el-top-rule-${ctx.slideIndex}`,
          name: 'Archival Dashed Rule',
          type: 'rule',
          orientation: 'horizontal',
          x: ml,
          y: mt + 28,
          width: innerW,
          height: 2,
          rotation: 0,
          opacity: 0.75,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          stroke: ruleColor,
          strokeWidth: 1.5,
          dashed: true,
        });
      }
      if (!options?.hideFooter) {
        push(
          makeTextEl(`el-source-${ctx.slideIndex}`, 'Archival Citation', 'footnote', defaultAttribution, ctx.typography, {
            x: ml,
            y: footerY,
            width: Math.round(innerW * 0.68),
            height: 34,
            fontSize: chromeFontSize,
            color: ink,
            copyField: 'source',
          }),
        );
        push(
          makeTextEl(`el-pagenum-${ctx.slideIndex}`, 'Folio Stamp', 'pageNumber', `FOLIO ${slideNumStr}`, ctx.typography, {
            x: ml + Math.round(innerW * 0.68),
            y: footerY,
            width: Math.round(innerW * 0.32),
            height: 34,
            fontSize: chromeFontSize,
            align: 'right',
            color: crispInk,
            copyField: 'pageNumber',
          }),
        );
      }
      return;
    }

    if (activeChrome === 'cinema-frame') {
      push(
        makeTextEl(`el-kicker-${ctx.slideIndex}`, 'Scene Tag', 'metadata', `35MM · REEL ${String(ctx.slideIndex + 1).padStart(2, '0')} // ${kickerText}`, ctx.typography, {
          x: ml,
          y: mt - 14,
          width: Math.round(innerW * 0.68),
          height: 34,
          fontSize: chromeFontSize,
          letterSpacing: 0.1,
          color: ink,
          copyField: 'kicker',
        }),
      );
      push(
        makeTextEl(`el-pagenum-${ctx.slideIndex}`, 'Frame Counter', 'pageNumber', `TC 00:${String(ctx.slideIndex + 1).padStart(2, '0')}:24`, ctx.typography, {
          x: ml + Math.round(innerW * 0.68),
          y: mt - 14,
          width: Math.round(innerW * 0.32),
          height: 34,
          fontSize: chromeFontSize,
          align: 'right',
          color: isLightText ? '#FFFFFF' : accentSafe,
          copyField: 'pageNumber',
        }),
      );
      if (!options?.hideFooter) {
        push(
          makeTextEl(`el-source-${ctx.slideIndex}`, 'Director Credit', 'footnote', defaultAttribution, ctx.typography, {
            x: ml,
            y: footerY,
            width: Math.round(innerW * 0.64),
            height: 34,
            fontSize: chromeFontSize,
            color: ink,
            copyField: 'source',
          }),
        );
        push(
          makeTextEl(`el-cta-foot-${ctx.slideIndex}`, 'Scene Advance', 'metadata', ctx.copy.cta || 'NEXT REEL →', ctx.typography, {
            x: ml + Math.round(innerW * 0.66),
            y: footerY,
            width: Math.round(innerW * 0.34),
            height: 34,
            fontSize: chromeFontSize,
            align: 'right',
            color: crispInk,
            copyField: 'cta',
          }),
        );
      }
      return;
    }

    // Default: 'swiss-rule'
    push(
      makeTextEl(`el-kicker-${ctx.slideIndex}`, 'Series Kicker', 'metadata', kickerText, ctx.typography, {
        x: ml,
        y: mt - 14,
        width: Math.round(innerW * 0.64),
        height: 34,
        fontSize: chromeFontSize,
        color: ink,
        copyField: 'kicker',
      }),
    );

    push(
      makeTextEl(`el-pagenum-${ctx.slideIndex}`, 'Slide Index', 'pageNumber', slideNumStr, ctx.typography, {
        x: ml + Math.round(innerW * 0.68),
        y: mt - 14,
        width: Math.round(innerW * 0.32),
        height: 34,
        fontSize: chromeFontSize,
        align: 'right',
        color: isLightText ? '#FFFFFF' : accentInt > 55 ? accentSafe : t.primaryText,
        copyField: 'pageNumber',
      }),
    );

    if (!options?.hideHeaderRule && minimalism < 92) {
      push({
        id: `el-top-rule-${ctx.slideIndex}`,
        name: 'Header Rule',
        type: 'rule',
        orientation: 'horizontal',
        x: ml,
        y: mt + 30,
        width: innerW,
        height: 2,
        rotation: 0,
        opacity: 0.9,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: ruleColor,
        strokeWidth: 1.5,
      });
    }

    if (!options?.hideFooter) {
      if (minimalism < 88) {
        push({
          id: `el-bot-rule-${ctx.slideIndex}`,
          name: 'Footer Rule',
          type: 'rule',
          orientation: 'horizontal',
          x: ml,
          y: footerY - 14,
          width: innerW,
          height: 2,
          rotation: 0,
          opacity: 0.85,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          stroke: ruleColor,
          strokeWidth: 1.2,
        });
      }

      push(
        makeTextEl(`el-source-${ctx.slideIndex}`, 'Source / Attribution', 'footnote', defaultAttribution, ctx.typography, {
          x: ml,
          y: footerY,
          width: Math.round(innerW * 0.66),
          height: 34,
          fontSize: chromeFontSize,
          color: ink,
          copyField: 'source',
        }),
      );

      if (ctx.copy.cta || ctx.slideIndex < ctx.totalSlides - 1) {
        const rightFoot = ctx.copy.cta || (ctx.slideIndex === 0 ? 'SWIPE →' : 'NEXT →');
        push(
          makeTextEl(`el-cta-foot-${ctx.slideIndex}`, 'Navigation Cue', 'metadata', rightFoot, ctx.typography, {
            x: ml + Math.round(innerW * 0.68),
            y: footerY,
            width: Math.round(innerW * 0.32),
            height: 34,
            fontSize: chromeFontSize,
            align: 'right',
            color: crispInk,
            copyField: 'cta',
          }),
        );
      }
    }
  };

  const addSubtleRegistration = (
    x: number,
    y: number,
    kind: 'crosshair' | 'registration' | 'arrow-right' | 'arrow-down' = 'crosshair',
  ) => {
    if (graphicComp < 25 || minimalism > 86) return;
    push({
      id: `el-orn-${ctx.slideIndex}-${z}`,
      name: `Editorial ${kind}`,
      type: 'ornament',
      ornament: kind,
      x,
      y,
      width: 34,
      height: 34,
      rotation: 0,
      opacity: 0.75,
      zIndex: z,
      visible: true,
      lockedPosition: false,
      lockedStyle: false,
      lockedContent: false,
      color: accentInt > 60 ? accentSafe : t.primaryText,
      strokeWidth: 2,
    });
  };

  const contentTop = mt + 62;
  const contentBottom = CANVAS_HEIGHT - mb - 72;
  const contentAvailH = contentBottom - contentTop;

  const secAssets = (ctx.secondaryAssets || []).filter((a) => a.src && a.src !== assetSrc);
  const altAsset1 = secAssets[ctx.slideIndex % Math.max(1, secAssets.length)] || ctx.primaryAsset;
  const altAsset2 = secAssets[(ctx.slideIndex + 3) % Math.max(1, secAssets.length)] || altAsset1;
  const altAsset3 = secAssets[(ctx.slideIndex + 7) % Math.max(1, secAssets.length)] || altAsset2;

  // =========================================================================
  // 20 CURATED ARCHETYPES × 2 DISTINCT VISUAL PROPORTIONING VARIANTS (A / B)
  // =========================================================================
  switch (effectiveArchetype) {
    // 1. MAGAZINE COVER MASTHEAD
    case 'magazine-cover-overlay': {
      const usePhotoLayer = !(ctx.background?.mode === 'photo' && ctx.background.photoSrc);
      if (variant === 'b') {
        // Variant B: Upper 55% pure photo frame above a crisp solid lower editorial panel (55/45)
        const photoH = Math.round(CANVAS_HEIGHT * 0.56);
        if (assetSrc) {
          push({
            id: `el-cover-top-${ctx.slideIndex}`,
            name: 'Cover Upper Plate',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Cover plate',
            x: 0,
            y: 0,
            width: CANVAS_WIDTH,
            height: photoH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
            treatmentIntensity: 55,
            brightness: 98,
            contrast: 108,
            saturation: ctx.imageTreatment === 'none' ? 102 : 25,
            cropX: 0,
            cropY: 0,
            cropScale: 1.02,
            experimental: true,
          });
        }
        push({
          id: `el-cover-basepanel-${ctx.slideIndex}`,
          name: 'Cover Base Folio',
          type: 'shape',
          shape: 'rectangle',
          x: 0,
          y: photoH,
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT - photoH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: rawTokens.background,
        });
        addRunningChrome({lightOnPhoto: true, hideFooter: true, overrideChrome: 'magazine-masthead'});
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Magazine Cover Title', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: photoH + 34,
            width: innerW,
            height: 280,
            fontSize: baseDisplaySize,
            color: rawTokens.primaryText,
            backgroundColor: rawTokens.background,
            copyField: 'headline',
          }),
        );
        if (ctx.copy.subheadline || ctx.copy.body) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Cover Deck', 'body', ctx.copy.subheadline || ctx.copy.body, ctx.typography, {
              x: ml,
              y: photoH + 324,
              width: innerW,
              height: 170,
              fontSize: bodyFontSize,
              align: 'justify',
              color: rawTokens.secondaryText,
              backgroundColor: rawTokens.background,
              copyField: ctx.copy.subheadline ? 'subheadline' : 'body',
            }),
          );
        }
        push(
          makeTextEl(`el-source-${ctx.slideIndex}`, 'Cover Colophon', 'footnote', defaultAttribution, ctx.typography, {
            x: ml,
            y: CANVAS_HEIGHT - mb - 34,
            width: innerW,
            height: 34,
            fontSize: chromeFontSize,
            align: 'center',
            color: rawTokens.mutedText,
            backgroundColor: rawTokens.background,
            copyField: 'source',
          }),
        );
        break;
      }

      // Variant A: Full-bleed edge-to-edge photo with bottom scrim (70/30)
      if (usePhotoLayer && assetSrc) {
        push({
          id: `el-cover-bleed-${ctx.slideIndex}`,
          name: 'Cover Full-Bleed Photograph',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Cover editorial photograph',
          x: 0,
          y: 0,
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment === 'threshold' ? 'grayscale' : ctx.imageTreatment,
          treatmentIntensity: 55,
          brightness: 92,
          contrast: 108,
          saturation: ctx.imageTreatment === 'none' ? 105 : 25,
          cropX: 0,
          cropY: 0,
          cropScale: 1.03,
          experimental: true,
        });
      }
      push({
        id: `el-cover-topscrim-${ctx.slideIndex}`,
        name: 'Top Magazine Scrim',
        type: 'shape',
        shape: 'rectangle',
        x: 0,
        y: 0,
        width: CANVAS_WIDTH,
        height: 240,
        rotation: 0,
        opacity: 0.48,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: '#0E0E0D',
        experimental: true,
      });
      push({
        id: `el-cover-botscrim-${ctx.slideIndex}`,
        name: 'Lower Editorial Scrim',
        type: 'shape',
        shape: 'rectangle',
        x: 0,
        y: CANVAS_HEIGHT - 540,
        width: CANVAS_WIDTH,
        height: 540,
        rotation: 0,
        opacity: 0.72,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: '#0E0E0D',
        experimental: true,
      });

      addRunningChrome({lightOnPhoto: true, overrideChrome: 'magazine-masthead'});

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Magazine Cover Title', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: CANVAS_HEIGHT - 510,
          width: innerW,
          height: 270,
          fontSize: baseDisplaySize,
          color: '#FFFFFF',
          copyField: 'headline',
        }),
      );

      if (ctx.copy.subheadline || ctx.copy.body) {
        push(
          makeTextEl(`el-body-${ctx.slideIndex}`, 'Cover Deck', 'body', ctx.copy.subheadline || ctx.copy.body, ctx.typography, {
            x: ml,
            y: CANVAS_HEIGHT - 224,
            width: Math.round(innerW * 0.72),
            height: 120,
            fontSize: bodyFontSize,
            align: 'justify',
            color: '#EBE8DF',
            copyField: ctx.copy.subheadline ? 'subheadline' : 'body',
          }),
        );
      }
      if (ctx.copy.caption) {
        push(
          makeTextEl(`el-cap-${ctx.slideIndex}`, 'Cover Issue Tag', 'caption', ctx.copy.caption, ctx.typography, {
            x: ml + Math.round(innerW * 0.75),
            y: CANVAS_HEIGHT - 216,
            width: Math.round(innerW * 0.25),
            height: 80,
            fontSize: chromeFontSize,
            align: 'right',
            color: t.secondaryAccent || '#E4B343',
            copyField: 'caption',
          }),
        );
      }
      break;
    }

    // 2. LOOKBOOK ASYMMETRIC SPREAD
    case 'editorial-lookbook-spread': {
      const photoOnLeft = variant === 'a' ? ctx.slideIndex % 2 === 0 : true;
      const splitX = variant === 'b' ? Math.round(CANVAS_WIDTH * 0.62) : Math.round(CANVAS_WIDTH * 0.5);

      if (assetSrc) {
        push({
          id: `el-lookbook-plate-${ctx.slideIndex}`,
          name: 'Lookbook Vertical Bleed',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Lookbook plate',
          x: photoOnLeft ? 0 : CANVAS_WIDTH - splitX,
          y: 0,
          width: splitX,
          height: variant === 'b' ? Math.round(CANVAS_HEIGHT * 0.74) : CANVAS_HEIGHT,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
          treatmentIntensity: 70,
          brightness: 100,
          contrast: 108,
          saturation: ctx.imageTreatment === 'none' ? 100 : 18,
          cropX: 0,
          cropY: 0,
          cropScale: 1.02,
          experimental: true,
        });
      }

      if (variant === 'b') {
        // Variant B: 62/38 hero + tall right rail + lower paper folio strip
        const paperLeft = splitX;
        const paperW = CANVAS_WIDTH - splitX;
        const botTop = Math.round(CANVAS_HEIGHT * 0.74);

        push({
          id: `el-lookbook-rail-${ctx.slideIndex}`,
          name: 'Lookbook Right Rail',
          type: 'shape',
          shape: 'rectangle',
          x: paperLeft,
          y: 0,
          width: paperW,
          height: botTop,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: t.background,
        });
        push({
          id: `el-lookbook-bot-${ctx.slideIndex}`,
          name: 'Lookbook Lower Strip',
          type: 'shape',
          shape: 'rectangle',
          x: 0,
          y: botTop,
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT - botTop,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: t.background,
        });

        push(
          makeTextEl(`el-kicker-${ctx.slideIndex}`, 'Rail Kicker', 'metadata', `${kickerText} · ${slideNumStr}`, ctx.typography, {
            x: paperLeft + 34,
            y: mt - 8,
            width: paperW - 68,
            height: 44,
            fontSize: chromeFontSize,
            color: accentSafe,
            backgroundColor: t.background,
            copyField: 'kicker',
          }),
        );
        push(
          makeTextEl(`el-body-${ctx.slideIndex}`, 'Rail Prose', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
            x: paperLeft + 34,
            y: mt + 68,
            width: paperW - 68,
            height: botTop - (mt + 100),
            fontSize: bodyFontSize,
            align: 'justify',
            color: t.secondaryText,
            backgroundColor: t.background,
            copyField: 'body',
          }),
        );
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Lookbook Headline', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: botTop + 26,
            width: innerW,
            height: 220,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            backgroundColor: t.background,
            copyField: 'headline',
          }),
        );
        push(
          makeTextEl(`el-source-${ctx.slideIndex}`, 'Folio Source', 'footnote', defaultAttribution, ctx.typography, {
            x: ml,
            y: CANVAS_HEIGHT - mb - 34,
            width: innerW,
            height: 34,
            fontSize: chromeFontSize,
            color: t.mutedText,
            backgroundColor: t.background,
            copyField: 'source',
          }),
        );
        break;
      }

      // Variant A: 50/50 vertical folio split
      const paperX = photoOnLeft ? splitX : 0;
      push({
        id: `el-lookbook-paper-${ctx.slideIndex}`,
        name: 'Lookbook Editorial Folio',
        type: 'shape',
        shape: 'rectangle',
        x: paperX,
        y: 0,
        width: splitX,
        height: CANVAS_HEIGHT,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: t.background,
      });

      const colLeft = paperX + 46;
      const colMaxW = splitX - 92;

      push(
        makeTextEl(`el-kicker-${ctx.slideIndex}`, 'Folio Kicker', 'metadata', `${kickerText} · ${slideNumStr}`, ctx.typography, {
          x: colLeft,
          y: mt - 10,
          width: colMaxW,
          height: 36,
          fontSize: chromeFontSize,
          color: t.mutedText,
          backgroundColor: t.background,
          copyField: 'kicker',
        }),
      );

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Lookbook Headline', 'displayHeadline', headlineText, ctx.typography, {
          x: colLeft,
          y: mt + 68,
          width: colMaxW,
          height: 410,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          backgroundColor: t.background,
          copyField: 'headline',
        }),
      );

      push({
        id: `el-lookbook-rule-${ctx.slideIndex}`,
        name: 'Folio Accent Divider',
        type: 'rule',
        orientation: 'horizontal',
        x: colLeft,
        y: mt + 500,
        width: 96,
        height: 4,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: accentSafe,
        strokeWidth: 3,
      });

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Lookbook Commentary',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: colLeft,
              y: mt + 534,
              width: colMaxW,
              height: CANVAS_HEIGHT - mb - (mt + 600),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              backgroundColor: t.background,
              copyField: 'body',
            },
          ),
        );
      }

      push(
        makeTextEl(`el-source-${ctx.slideIndex}`, 'Folio Attribution', 'footnote', defaultAttribution, ctx.typography, {
          x: colLeft,
          y: CANVAS_HEIGHT - mb - 34,
          width: colMaxW,
          height: 34,
          fontSize: chromeFontSize,
          color: t.mutedText,
          backgroundColor: t.background,
          copyField: 'source',
        }),
      );
      break;
    }

    // 3. CINEMATIC FILM STILL
    case 'cinematic-letterbox': {
      addRunningChrome({overrideChrome: 'cinema-frame'});
      if (variant === 'b') {
        // Variant B: Upper edge-to-edge 16:10 film still feeding lower two-column justified block (60/40)
        const filmTop = contentTop + 6;
        const filmH = Math.round(contentAvailH * 0.56);
        if (assetSrc) {
          push({
            id: `el-photo-${ctx.slideIndex}`,
            name: 'Cinema Upper Bleed Frame',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Cinema frame',
            x: 0,
            y: filmTop,
            width: CANVAS_WIDTH,
            height: filmH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
            treatmentIntensity: 70,
            brightness: 98,
            contrast: 112,
            saturation: ctx.imageTreatment === 'none' ? 100 : 20,
            cropX: 0,
            cropY: 0,
            cropScale: 1.02,
            experimental: true,
          });
        }
        const lowerTop = filmTop + filmH + 28;
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Cinema Title', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: lowerTop,
            width: innerW,
            height: 220,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Cinema Notes', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
              x: ml,
              y: lowerTop + 230,
              width: innerW,
              height: Math.max(120, contentBottom - (lowerTop + 234)),
              fontSize: bodyFontSize,
              align: 'justify',
              columns: 2,
              columnGap: 34,
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        break;
      }

      // Variant A: 2.39:1 center widescreen aperture + overlapping 80px bold title
      const frameY = contentTop + 125;
      const frameW = CANVAS_WIDTH - 96;
      const frameH = Math.round(frameW / 2.25);

      push({
        id: `el-cinema-matte-${ctx.slideIndex}`,
        name: 'Cinema Aperture Frame',
        type: 'shape',
        shape: 'rectangle',
        x: 42,
        y: frameY - 6,
        width: frameW + 12,
        height: frameH + 12,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: 'transparent',
        stroke: t.border,
        strokeWidth: 1.5,
      });

      if (assetSrc) {
        push({
          id: `el-photo-${ctx.slideIndex}`,
          name: 'Widescreen Film Frame',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Cinema frame',
          x: 48,
          y: frameY,
          width: frameW,
          height: frameH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
          treatmentIntensity: 75,
          brightness: 100,
          contrast: 112,
          saturation: ctx.imageTreatment === 'none' ? 102 : 20,
          cropX: 0,
          cropY: 0,
          cropScale: 1.02,
          shadow: true,
        });
      }

      if (ctx.copy.subheadline) {
        push(
          makeTextEl(`el-sub-${ctx.slideIndex}`, 'Scene Premise', 'subheadline', ctx.copy.subheadline, ctx.typography, {
            x: ml,
            y: contentTop + 14,
            width: Math.round(innerW * 0.9),
            height: 92,
            fontSize: bodyFontSize,
            color: t.secondaryText,
            copyField: 'subheadline',
          }),
        );
      }

      const titleY = frameY + frameH - 28;
      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Cinema Still Title', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: titleY,
          width: innerW,
          height: 245,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          backgroundColor: effectiveBgHex,
          paddingX: 14,
          paddingY: 10,
          copyField: 'headline',
        }),
      );

      if (ctx.copy.body) {
        push(
          makeTextEl(`el-body-${ctx.slideIndex}`, 'Cinema Commentary', 'body', ctx.copy.body, ctx.typography, {
            x: ml,
            y: titleY + 258,
            width: Math.round(innerW * 0.88),
            height: Math.max(120, contentBottom - (titleY + 264)),
            fontSize: bodyFontSize,
            align: 'justify',
            color: t.secondaryText,
            copyField: 'body',
          }),
        );
      }
      break;
    }

    // 4. GALLERY PRINT STACK
    case 'polaroid-gallery-wall': {
      addRunningChrome({overrideChrome: 'minimal-bare'});

      if (variant === 'b') {
        // Variant B: 2 vertical framed prints offset on right (60%) beside tall left headline + justified notes (40%)
        const leftW = Math.round(innerW * 0.4);
        const rightX = ml + leftW + 30;
        const rightW = innerW - leftW - 30;

        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Gallery Title', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: contentTop + 10,
            width: leftW,
            height: 440,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );

        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Curatorial Prose', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
              x: ml,
              y: contentTop + 476,
              width: leftW,
              height: contentBottom - (contentTop + 486),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }

        const p1 = {src: assetSrc, x: rightX + 12, y: contentTop + 16, w: rightW - 44, h: 460, rot: -2.5};
        const p2 = {src: altAsset1?.src || assetSrc, x: rightX + 34, y: contentTop + 455, w: rightW - 44, h: 460, rot: 2.2};
        [p1, p2].forEach((p, i) => {
          if (!p.src) return;
          push({
            id: `el-polaroid-mat-${ctx.slideIndex}-${i}`,
            name: `Framed Gallery Mat ${i + 1}`,
            type: 'shape',
            shape: 'rectangle',
            x: p.x - 14,
            y: p.y - 14,
            width: p.w + 28,
            height: p.h + 56,
            rotation: p.rot,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fill: '#FAF9F5',
            stroke: '#DCD8CE',
            strokeWidth: 1.5,
            shadow: true,
            experimental: true,
          });
          push({
            id: `el-polaroid-img-${ctx.slideIndex}-${i}`,
            name: `Gallery Print ${i + 1}`,
            type: 'image',
            assetId: i === 0 ? ctx.primaryAsset?.id : undefined,
            src: p.src,
            alt: `Print ${i + 1}`,
            x: p.x,
            y: p.y,
            width: p.w,
            height: p.h,
            rotation: p.rot,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
            treatmentIntensity: 70,
            brightness: 102,
            contrast: 108,
            saturation: ctx.imageTreatment === 'none' ? 100 : 15,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
            experimental: true,
          });
        });
        break;
      }

      // Variant A: 3 Tilted Gallery Print Scatter (58/42)
      const prints = [
        {src: assetSrc, x: ml + 14, y: contentTop + 16, w: 390, h: 440, rot: -4.2},
        {src: altAsset1?.src || assetSrc, x: ml + innerW - 410, y: contentTop + 56, w: 385, h: 430, rot: 3.4},
        {src: altAsset2?.src || assetSrc, x: Math.round(CANVAS_WIDTH * 0.5 - 165), y: contentTop + 210, w: 330, h: 365, rot: -1.6},
      ];

      prints.forEach((p, i) => {
        if (!p.src) return;
        push({
          id: `el-polaroid-mat-${ctx.slideIndex}-${i}`,
          name: `Archival Print Mat ${i + 1}`,
          type: 'shape',
          shape: 'rectangle',
          x: p.x - 14,
          y: p.y - 14,
          width: p.w + 28,
          height: p.h + 64,
          rotation: p.rot,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: '#FAF9F5',
          stroke: '#DCD8CE',
          strokeWidth: 1.5,
          shadow: true,
          experimental: true,
        });
        push({
          id: `el-polaroid-img-${ctx.slideIndex}-${i}`,
          name: `Gallery Print ${i + 1}`,
          type: 'image',
          assetId: i === 0 ? ctx.primaryAsset?.id : undefined,
          src: p.src,
          alt: `Print ${i + 1}`,
          x: p.x,
          y: p.y,
          width: p.w,
          height: p.h,
          rotation: p.rot,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
          treatmentIntensity: 70,
          brightness: 102,
          contrast: 108,
          saturation: ctx.imageTreatment === 'none' ? 100 : 15,
          cropX: 0,
          cropY: 0,
          cropScale: 1,
          experimental: true,
        });
      });

      const textStartY = contentTop + 650;
      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Gallery Exhibition Title', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: textStartY,
          width: innerW,
          height: 205,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Exhibition Notes',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join(' — '),
            ctx.typography,
            {
              x: ml,
              y: textStartY + 216,
              width: innerW,
              height: Math.max(100, contentBottom - (textStartY + 220)),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }
      break;
    }

    // 5. TWIN PHOTO DIPTYCH
    case 'split-diptych-editorial': {
      addRunningChrome();
      if (variant === 'b') {
        // Variant B: Stacked 60/40 Asymmetric Vertical Diptych + Lower Right Essay Card
        const leftW = Math.round(innerW * 0.56);
        const rightX = ml + leftW + 24;
        const rightW = innerW - leftW - 24;

        if (assetSrc) {
          push({
            id: `el-diptych-a-${ctx.slideIndex}`,
            name: 'Diptych Tall Hero Plate',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Diptych hero',
            x: ml,
            y: contentTop + 6,
            width: leftW,
            height: Math.round(contentAvailH * 0.62),
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 78,
            brightness: 100,
            contrast: 110,
            saturation: ctx.imageTreatment === 'none' ? 100 : 12,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
          });
        }
        if (altAsset1?.src) {
          push({
            id: `el-diptych-b-${ctx.slideIndex}`,
            name: 'Diptych Counter Plate',
            type: 'image',
            assetId: altAsset1.id,
            src: altAsset1.src,
            alt: altAsset1.name,
            x: rightX,
            y: contentTop + 6,
            width: rightW,
            height: Math.round(contentAvailH * 0.36),
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 78,
            brightness: 100,
            contrast: 110,
            saturation: ctx.imageTreatment === 'none' ? 100 : 12,
            cropX: 0,
            cropY: 0,
            cropScale: 1.04,
          });
        }

        const headlineY = contentTop + Math.round(contentAvailH * 0.65);
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Diptych Headline', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: headlineY,
            width: leftW,
            height: contentBottom - headlineY,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );

        const bodyY = contentTop + Math.round(contentAvailH * 0.39);
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Diptych Essay', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
              x: rightX,
              y: bodyY,
              width: rightW,
              height: contentBottom - bodyY,
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        break;
      }

      // Variant A: Side-by-Side 52/48 plates above twin headline & justified prose row
      const plateTop = contentTop + 8;
      const plateH = Math.round(contentAvailH * 0.52);
      const gap = 22;
      const leftPlateW = Math.round((innerW - gap) * 0.52);
      const rightPlateW = innerW - gap - leftPlateW;

      if (assetSrc) {
        push({
          id: `el-diptych-a-${ctx.slideIndex}`,
          name: 'Diptych Left Plate',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Diptych left plate',
          x: ml,
          y: plateTop,
          width: leftPlateW,
          height: plateH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment,
          treatmentIntensity: 78,
          brightness: 100,
          contrast: 110,
          saturation: ctx.imageTreatment === 'none' ? 100 : 12,
          cropX: 0,
          cropY: 0,
          cropScale: 1,
        });
      }
      if (altAsset1?.src) {
        push({
          id: `el-diptych-b-${ctx.slideIndex}`,
          name: 'Diptych Right Plate',
          type: 'image',
          assetId: altAsset1.id,
          src: altAsset1.src,
          alt: altAsset1.name,
          x: ml + leftPlateW + gap,
          y: plateTop + 36,
          width: rightPlateW,
          height: plateH - 36,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment,
          treatmentIntensity: 78,
          brightness: 100,
          contrast: 110,
          saturation: ctx.imageTreatment === 'none' ? 100 : 12,
          cropX: 0,
          cropY: 0,
          cropScale: 1.05,
        });
      }

      push({
        id: `el-diptych-spine-${ctx.slideIndex}`,
        name: 'Diptych Spine Rule',
        type: 'rule',
        orientation: 'vertical',
        x: ml + leftPlateW + Math.round(gap / 2),
        y: plateTop,
        width: 2,
        height: contentAvailH - 12,
        rotation: 0,
        opacity: 0.7,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: t.border,
        strokeWidth: 1.5,
      });

      const lowerY = plateTop + plateH + 28;
      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Diptych Headline', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: lowerY,
          width: leftPlateW - 10,
          height: contentBottom - lowerY,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Diptych Prose',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: ml + leftPlateW + gap,
              y: lowerY,
              width: rightPlateW,
              height: contentBottom - lowerY,
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }
      break;
    }

    // 6. FLOATING PAPER WINDOW
    case 'window-cutout-backdrop': {
      const usePhotoLayer = !(ctx.background?.mode === 'photo' && ctx.background.photoSrc);
      if (usePhotoLayer && assetSrc) {
        push({
          id: `el-backdrop-plate-${ctx.slideIndex}`,
          name: 'Atmospheric Backdrop Photo',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Backdrop photograph',
          x: 0,
          y: 0,
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
          treatmentIntensity: variant === 'b' ? 35 : 60,
          brightness: variant === 'b' ? 95 : 88,
          contrast: 106,
          saturation: ctx.imageTreatment === 'none' ? 98 : 22,
          cropX: 0,
          cropY: 0,
          cropScale: 1.04,
          experimental: true,
        });
      }

      // Variant B reveals 35% of photo cleanly at top-left while floating paper card anchors lower-right
      const cardX = variant === 'b' ? ml + 140 : ml + 12;
      const cardY = variant === 'b' ? 430 : 210;
      const cardW = variant === 'b' ? innerW - 140 : innerW - 24;
      const cardH = variant === 'b' ? 835 : 920;

      push({
        id: `el-window-card-${ctx.slideIndex}`,
        name: 'Floating Editorial Window',
        type: 'shape',
        shape: 'rectangle',
        x: cardX,
        y: cardY,
        width: cardW,
        height: cardH,
        rotation: 0,
        opacity: 0.97,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: rawTokens.background,
        stroke: rawTokens.border,
        strokeWidth: 1.5,
        shadow: true,
      });

      const pad = 48;
      const cardTextInk = rawTokens.primaryText;
      const cardSubInk = rawTokens.secondaryText;
      const cardMuteInk = rawTokens.mutedText;
      const cardAccent = ensureContrast(rawTokens.primaryAccent, rawTokens.background, 3.0).hex;

      push(
        makeTextEl(`el-kicker-${ctx.slideIndex}`, 'Window Kicker', 'metadata', `${kickerText}  //  ${slideNumStr}`, ctx.typography, {
          x: cardX + pad,
          y: cardY + 38,
          width: cardW - pad * 2,
          height: 36,
          fontSize: chromeFontSize,
          color: cardAccent,
          backgroundColor: rawTokens.background,
          copyField: 'kicker',
        }),
      );

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Window Headline', 'displayHeadline', headlineText, ctx.typography, {
          x: cardX + pad,
          y: cardY + 94,
          width: cardW - pad * 2,
          height: 330,
          fontSize: baseDisplaySize,
          color: cardTextInk,
          backgroundColor: rawTokens.background,
          copyField: 'headline',
        }),
      );

      push({
        id: `el-window-rule-${ctx.slideIndex}`,
        name: 'Card Rule',
        type: 'rule',
        orientation: 'horizontal',
        x: cardX + pad,
        y: cardY + 440,
        width: 140,
        height: 3,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: cardAccent,
        strokeWidth: 2.5,
      });

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Window Essay',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: cardX + pad,
              y: cardY + 470,
              width: cardW - pad * 2,
              height: cardH - 555,
              fontSize: bodyFontSize,
              align: 'justify',
              color: cardSubInk,
              backgroundColor: rawTokens.background,
              copyField: 'body',
            },
          ),
        );
      }

      push(
        makeTextEl(`el-source-${ctx.slideIndex}`, 'Window Footnote', 'footnote', defaultAttribution, ctx.typography, {
          x: cardX + pad,
          y: cardY + cardH - 58,
          width: cardW - pad * 2,
          height: 34,
          fontSize: chromeFontSize,
          color: cardMuteInk,
          backgroundColor: rawTokens.background,
          copyField: 'source',
        }),
      );
      break;
    }

    // 7. BROADSHEET PHOTO FOLIO
    case 'cafe-menu-broadsheet': {
      addRunningChrome({overrideChrome: 'magazine-masthead'});

      if (variant === 'b') {
        // Variant B: Tall left photographic column (55%) beside bold headline & sequential guide / prose (45%)
        const photoW = Math.round(innerW * 0.52);
        const rightX = ml + photoW + 30;
        const rightW = innerW - photoW - 30;
        const plateH = Math.round(contentAvailH * 0.68);

        if (assetSrc) {
          push({
            id: `el-photo-${ctx.slideIndex}`,
            name: 'Broadsheet Left Hero',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Broadsheet plate',
            x: ml,
            y: contentTop + 10,
            width: photoW,
            height: plateH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 70,
            brightness: 100,
            contrast: 112,
            saturation: ctx.imageTreatment === 'none' ? 100 : 18,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
            borderColor: t.border,
            borderWidth: 1.5,
          });
        }

        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Broadsheet Title', 'displayHeadline', headlineText, ctx.typography, {
            x: rightX,
            y: contentTop + 10,
            width: rightW,
            height: Math.round(plateH * 0.56),
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );

        if (ctx.copy.subheadline) {
          push(
            makeTextEl(`el-sub-${ctx.slideIndex}`, 'Broadsheet Deck', 'subheadline', ctx.copy.subheadline, ctx.typography, {
              x: rightX,
              y: contentTop + Math.round(plateH * 0.6),
              width: rightW,
              height: Math.round(plateH * 0.36),
              fontSize: 25,
              color: accentSafe,
              copyField: 'subheadline',
            }),
          );
        }

        const ruleY = contentTop + plateH + 28;
        push({
          id: `el-broadsheet-rule-${ctx.slideIndex}`,
          name: 'Broadsheet Divider',
          type: 'rule',
          orientation: 'horizontal',
          x: ml,
          y: ruleY,
          width: innerW,
          height: 2,
          rotation: 0,
          opacity: 0.9,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          stroke: t.primaryText,
          strokeWidth: 2,
        });

        push(
          makeTextEl(`el-body-${ctx.slideIndex}`, 'Broadsheet Lower Essay', 'body', ctx.copy.body || ctx.copy.subheadline || 'Editorial notes.', ctx.typography, {
            x: ml,
            y: ruleY + 26,
            width: innerW,
            height: Math.max(150, contentBottom - (ruleY + 30)),
            fontSize: bodyFontSize,
            align: 'justify',
            columns: 2,
            columnGap: 34,
            color: t.secondaryText,
            copyField: 'body',
          }),
        );
        break;
      }

      // Variant A: Upper-right photo cut (42%) + headline left + 2-col justified bottom
      const rightInsetW = assetSrc ? Math.round(innerW * 0.42) : 0;
      const leftTextW = assetSrc ? innerW - rightInsetW - 34 : innerW;

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Broadsheet Title', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop + 8,
          width: leftTextW,
          height: 330,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      if (assetSrc) {
        push({
          id: `el-photo-${ctx.slideIndex}`,
          name: 'Broadsheet Photo Cut',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Broadsheet photograph',
          x: ml + leftTextW + 34,
          y: contentTop + 10,
          width: rightInsetW,
          height: 410,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment,
          treatmentIntensity: 72,
          brightness: 100,
          contrast: 112,
          saturation: ctx.imageTreatment === 'none' ? 100 : 18,
          cropX: 0,
          cropY: 0,
          cropScale: 1,
          borderColor: t.border,
          borderWidth: 1.5,
        });
      }

      if (ctx.copy.subheadline) {
        push(
          makeTextEl(`el-sub-${ctx.slideIndex}`, 'Broadsheet Subhead', 'subheadline', ctx.copy.subheadline, ctx.typography, {
            x: ml,
            y: contentTop + 348,
            width: leftTextW,
            height: 85,
            fontSize: 25,
            color: accentSafe,
            copyField: 'subheadline',
          }),
        );
      }

      const midRuleY = contentTop + 448;
      push({
        id: `el-broadsheet-rule-${ctx.slideIndex}`,
        name: 'Broadsheet Horizontal Divider',
        type: 'rule',
        orientation: 'horizontal',
        x: ml,
        y: midRuleY,
        width: innerW,
        height: 2,
        rotation: 0,
        opacity: 0.9,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: t.primaryText,
        strokeWidth: 2,
      });

      const bodyLower = ctx.copy.body || ctx.copy.subheadline || 'Crafted editorial story & notes.';
      push(
        makeTextEl(`el-body-${ctx.slideIndex}`, 'Broadsheet Double Column', 'body', bodyLower, ctx.typography, {
          x: ml,
          y: midRuleY + 28,
          width: innerW,
          height: Math.max(180, contentBottom - (midRuleY + 36)),
          fontSize: bodyFontSize,
          align: 'justify',
          columns: 2,
          columnGap: 34,
          color: t.secondaryText,
          copyField: 'body',
        }),
      );
      break;
    }

    // 8. PANORAMIC RIBBON SPREAD
    case 'panoramic-ribbon-story': {
      if (variant === 'b') {
        // Variant B: Headline & justified 2-col prose upper half (56%), full-bleed edge-to-edge lower ribbon (44%)
        addRunningChrome({hideFooter: true});
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Ribbon Headline', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: contentTop + 6,
            width: innerW,
            height: 250,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        const proseText = [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n');
        if (proseText) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Ribbon Prose', 'body', proseText, ctx.typography, {
              x: ml,
              y: contentTop + 266,
              width: innerW,
              height: 245,
              fontSize: bodyFontSize,
              align: 'justify',
              columns: 2,
              columnGap: 34,
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        const bandTop = contentTop + 540;
        const bandH = CANVAS_HEIGHT - bandTop - mb - 46;
        if (assetSrc) {
          push({
            id: `el-photo-${ctx.slideIndex}`,
            name: 'Lower Panoramic Band',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Panoramic plate',
            x: 0,
            y: bandTop,
            width: CANVAS_WIDTH,
            height: Math.max(300, bandH),
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
            treatmentIntensity: 75,
            brightness: 100,
            contrast: 110,
            saturation: ctx.imageTreatment === 'none' ? 100 : 18,
            cropX: 0,
            cropY: 0,
            cropScale: 1.02,
            experimental: true,
          });
        }
        push(
          makeTextEl(`el-source-${ctx.slideIndex}`, 'Source Attribution', 'footnote', defaultAttribution, ctx.typography, {
            x: ml,
            y: CANVAS_HEIGHT - mb - 34,
            width: innerW,
            height: 34,
            fontSize: chromeFontSize,
            color: t.mutedText,
            copyField: 'source',
          }),
        );
        break;
      }

      // Variant A: Center 1080px horizontal photo ribbon between bold 80px title and lower 2-col story
      addRunningChrome();

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Ribbon Top Headline', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop + 4,
          width: innerW,
          height: 245,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      const ribbonY = contentTop + 265;
      const ribbonH = 370;
      if (assetSrc) {
        push({
          id: `el-photo-${ctx.slideIndex}`,
          name: 'Panoramic Photo Ribbon',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Panoramic photograph',
          x: 0,
          y: ribbonY,
          width: CANVAS_WIDTH,
          height: ribbonH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
          treatmentIntensity: 75,
          brightness: 100,
          contrast: 110,
          saturation: ctx.imageTreatment === 'none' ? 100 : 18,
          cropX: 0,
          cropY: 0,
          cropScale: 1.02,
          experimental: true,
        });
      }

      const proseY = ribbonY + ribbonH + 28;
      const proseText = [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n');
      if (proseText) {
        push(
          makeTextEl(`el-body-${ctx.slideIndex}`, 'Lower Twin Column Story', 'body', proseText, ctx.typography, {
            x: ml,
            y: proseY,
            width: innerW,
            height: Math.max(150, contentBottom - proseY - 8),
            fontSize: bodyFontSize,
            align: 'justify',
            columns: 2,
            columnGap: 34,
            color: t.secondaryText,
            copyField: 'body',
          }),
        );
      }
      break;
    }

    // 9. MUSEUM MAT SPECIMEN
    case 'archival-index-folio': {
      addRunningChrome({overrideChrome: 'archival-stamp'});

      if (variant === 'b') {
        // Variant B: Asymmetric Tall Plate Top-Left (62%) + Right Exhibition Spec Rail (38%) + Bottom Headline
        const matW = Math.round(innerW * 0.6);
        const matH = Math.round(contentAvailH * 0.62);
        const rightX = ml + matW + 30;
        const rightW = innerW - matW - 30;

        if (assetSrc) {
          push({
            id: `el-photo-${ctx.slideIndex}`,
            name: 'Architectural Specimen Plate',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Specimen',
            x: ml,
            y: contentTop + 14,
            width: matW,
            height: matH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 85,
            brightness: 100,
            contrast: 114,
            saturation: ctx.imageTreatment === 'none' ? 100 : 12,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
            borderColor: t.primaryText,
            borderWidth: 1.5,
          });
        }
        push({
          id: `el-mat-brackets-${ctx.slideIndex}`,
          name: 'Archival Registration Corners',
          type: 'ornament',
          ornament: 'corner-brackets',
          x: ml - 12,
          y: contentTop + 2,
          width: matW + 24,
          height: matH + 24,
          rotation: 0,
          opacity: 0.75,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          color: accentSafe,
          strokeWidth: 2,
        });

        push(
          makeTextEl(`el-cap-${ctx.slideIndex}`, 'Specimen Index', 'caption', ctx.copy.caption || `PLATE 0${ctx.slideIndex + 1} · ARCHIVE`, ctx.typography, {
            x: rightX,
            y: contentTop + 14,
            width: rightW,
            height: 60,
            fontSize: chromeFontSize,
            color: accentSafe,
            copyField: 'caption',
          }),
        );
        push(
          makeTextEl(`el-body-${ctx.slideIndex}`, 'Curatorial Essay', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
            x: rightX,
            y: contentTop + 88,
            width: rightW,
            height: matH - 80,
            fontSize: bodyFontSize,
            align: 'justify',
            color: t.secondaryText,
            copyField: 'body',
          }),
        );
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Folio Display Title', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: contentTop + matH + 34,
            width: innerW,
            height: contentBottom - (contentTop + matH + 40),
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        break;
      }

      // Variant A: Centered Museum Mat Frame (60/40)
      const matX = ml + 34;
      const matY = contentTop + 16;
      const matW = innerW - 68;
      const matH = 445;

      push({
        id: `el-mat-outer-${ctx.slideIndex}`,
        name: 'Museum Outer Frame',
        type: 'shape',
        shape: 'rectangle',
        x: matX - 18,
        y: matY - 18,
        width: matW + 36,
        height: matH + 36,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: t.surface,
        stroke: t.border,
        strokeWidth: 1.5,
      });

      if (assetSrc) {
        push({
          id: `el-photo-${ctx.slideIndex}`,
          name: 'Curated Specimen Plate',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Specimen plate',
          x: matX,
          y: matY,
          width: matW,
          height: matH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment,
          treatmentIntensity: 78,
          brightness: 100,
          contrast: 108,
          saturation: ctx.imageTreatment === 'none' ? 100 : 15,
          cropX: 0,
          cropY: 0,
          cropScale: 1,
        });
      }

      push({
        id: `el-mat-brackets-${ctx.slideIndex}`,
        name: 'Archival Registration Corners',
        type: 'ornament',
        ornament: 'corner-brackets',
        x: matX - 28,
        y: matY - 28,
        width: matW + 56,
        height: matH + 56,
        rotation: 0,
        opacity: 0.75,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        color: accentSafe,
        strokeWidth: 2,
      });

      const metaLine = ctx.copy.caption || `PLATE ${String(ctx.slideIndex + 1).padStart(2, '0')} · ${ctx.primaryAsset?.name || 'ARCHIVAL PRINT'}`;
      push(
        makeTextEl(`el-cap-${ctx.slideIndex}`, 'Specimen Spec Line', 'caption', metaLine, ctx.typography, {
          x: ml,
          y: matY + matH + 28,
          width: innerW,
          height: 32,
          fontSize: chromeFontSize,
          align: 'center',
          color: t.mutedText,
          copyField: 'caption',
        }),
      );

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Folio Display Title', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: matY + matH + 68,
          width: innerW,
          height: 205,
          fontSize: baseDisplaySize,
          align: 'center',
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Specimen Commentary',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join(' '),
            ctx.typography,
            {
              x: ml + 24,
              y: matY + matH + 282,
              width: innerW - 48,
              height: Math.max(95, contentBottom - (matY + matH + 286)),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }
      break;
    }

    // 10. ASYMMETRIC PHOTO MOSAIC
    case 'photo-collage-mosaic': {
      addRunningChrome({overrideChrome: 'minimal-bare'});
      const gridGap = 16;

      if (variant === 'b') {
        // Variant B: Full-height left photo column (50%) + stacked right plates + accent title cell & justified note (50%)
        const halfW = Math.round((innerW - gridGap) * 0.5);
        const rightX = ml + halfW + gridGap;
        const topCellH = Math.round(contentAvailH * 0.36);
        const midCellH = Math.round(contentAvailH * 0.3);
        const botCellH = contentAvailH - topCellH - midCellH - gridGap * 2;

        if (assetSrc) {
          push({
            id: `el-mosaic-1-${ctx.slideIndex}`,
            name: 'Mosaic Tall Left Plate',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Mosaic tall plate',
            x: ml,
            y: contentTop,
            width: halfW,
            height: contentAvailH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 75,
            brightness: 100,
            contrast: 108,
            saturation: ctx.imageTreatment === 'none' ? 100 : 18,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
          });
        }

        const cellFill = t.primaryAccent;
        const cellInk = ensureContrast(t.background, cellFill, 4.5).hex;
        push({
          id: `el-mosaic-titlecell-${ctx.slideIndex}`,
          name: 'Mosaic Accent Title Cell',
          type: 'shape',
          shape: 'rectangle',
          x: rightX,
          y: contentTop,
          width: halfW,
          height: topCellH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: cellFill,
        });
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Mosaic Cell Title', 'displayHeadline', headlineText, ctx.typography, {
            x: rightX + 20,
            y: contentTop + 20,
            width: halfW - 40,
            height: topCellH - 40,
            fontSize: baseDisplaySize,
            color: cellInk,
            backgroundColor: cellFill,
            copyField: 'headline',
          }),
        );

        if (altAsset1?.src) {
          push({
            id: `el-mosaic-2-${ctx.slideIndex}`,
            name: 'Mosaic Right Plate',
            type: 'image',
            assetId: altAsset1.id,
            src: altAsset1.src,
            alt: altAsset1.name,
            x: rightX,
            y: contentTop + topCellH + gridGap,
            width: halfW,
            height: midCellH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 75,
            brightness: 100,
            contrast: 108,
            saturation: ctx.imageTreatment === 'none' ? 100 : 18,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
          });
        }

        push(
          makeTextEl(`el-body-${ctx.slideIndex}`, 'Mosaic Note', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n') || 'Curated folio.', ctx.typography, {
            x: rightX,
            y: contentTop + topCellH + midCellH + gridGap * 2,
            width: halfW,
            height: botCellH,
            fontSize: bodyFontSize,
            align: 'justify',
            color: t.primaryText,
            backgroundColor: t.surface,
            paddingX: 16,
            paddingY: 14,
            copyField: 'body',
          }),
        );
        break;
      }

      // Variant A: Top hero (62%) + solid accent title cell (38%) over 3-cell bottom mosaic
      const topH = Math.round(contentAvailH * 0.56);
      const botH = contentAvailH - topH - gridGap;
      const colLeftW = Math.round((innerW - gridGap) * 0.6);
      const colRightW = innerW - gridGap - colLeftW;

      if (assetSrc) {
        push({
          id: `el-mosaic-1-${ctx.slideIndex}`,
          name: 'Mosaic Hero Plate',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Mosaic lead plate',
          x: ml,
          y: contentTop,
          width: colLeftW,
          height: topH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment,
          treatmentIntensity: 75,
          brightness: 100,
          contrast: 108,
          saturation: ctx.imageTreatment === 'none' ? 100 : 18,
          cropX: 0,
          cropY: 0,
          cropScale: 1,
        });
      }

      const cellFill = t.primaryAccent;
      const cellInk = ensureContrast(t.background, cellFill, 4.5).hex;
      push({
        id: `el-mosaic-titlecell-${ctx.slideIndex}`,
        name: 'Mosaic Accent Title Cell',
        type: 'shape',
        shape: 'rectangle',
        x: ml + colLeftW + gridGap,
        y: contentTop,
        width: colRightW,
        height: topH,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: cellFill,
      });

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Mosaic Cell Title', 'displayHeadline', headlineText, ctx.typography, {
          x: ml + colLeftW + gridGap + 22,
          y: contentTop + 24,
          width: colRightW - 44,
          height: topH - 48,
          fontSize: baseDisplaySize,
          color: cellInk,
          backgroundColor: cellFill,
          copyField: 'headline',
        }),
      );

      if (altAsset1?.src) {
        push({
          id: `el-mosaic-2-${ctx.slideIndex}`,
          name: 'Mosaic Detail Plate A',
          type: 'image',
          assetId: altAsset1.id,
          src: altAsset1.src,
          alt: altAsset1.name,
          x: ml,
          y: contentTop + topH + gridGap,
          width: Math.round((innerW - gridGap * 2) * 0.32),
          height: botH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment,
          treatmentIntensity: 75,
          brightness: 100,
          contrast: 108,
          saturation: ctx.imageTreatment === 'none' ? 100 : 18,
          cropX: 0,
          cropY: 0,
          cropScale: 1,
        });
      }

      const midCellX = ml + Math.round((innerW - gridGap * 2) * 0.32) + gridGap;
      const midCellW = Math.round((innerW - gridGap * 2) * 0.38);
      push(
        makeTextEl(
          `el-body-${ctx.slideIndex}`,
          'Mosaic Editorial Note',
          'body',
          [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n') || 'Curated visual sequence.',
          ctx.typography,
          {
            x: midCellX,
            y: contentTop + topH + gridGap,
            width: midCellW,
            height: botH,
            fontSize: bodyFontSize,
            align: 'justify',
            color: t.primaryText,
            backgroundColor: t.surface,
            paddingX: 16,
            paddingY: 16,
            copyField: 'body',
          },
        ),
      );

      const right3X = midCellX + midCellW + gridGap;
      if (altAsset2?.src) {
        push({
          id: `el-mosaic-3-${ctx.slideIndex}`,
          name: 'Mosaic Detail Plate B',
          type: 'image',
          assetId: altAsset2.id,
          src: altAsset2.src,
          alt: altAsset2.name,
          x: right3X,
          y: contentTop + topH + gridGap,
          width: ml + innerW - right3X,
          height: botH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment,
          treatmentIntensity: 75,
          brightness: 100,
          contrast: 108,
          saturation: ctx.imageTreatment === 'none' ? 100 : 18,
          cropX: 0,
          cropY: 0,
          cropScale: 1,
        });
      }
      break;
    }

    // 11. ARCH KNOCKOUT & DISPLAY
    case 'type-over-photo-knockout': {
      addRunningChrome();

      if (variant === 'b') {
        // Variant B: Centered 72% architectural portal arch flanked by bold top headline + justified bottom ribbon
        const archW = Math.round(innerW * 0.68);
        const archH = Math.round(contentAvailH * 0.56);
        const archX = ml + Math.round((innerW - archW) / 2);

        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Portal Display Headline', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: contentTop + 8,
            width: innerW,
            height: 225,
            fontSize: baseDisplaySize,
            align: 'center',
            color: t.primaryText,
            copyField: 'headline',
          }),
        );

        if (assetSrc) {
          push({
            id: `el-arch-plate-${ctx.slideIndex}`,
            name: 'Centered Portal Arch',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Arched photograph',
            x: archX,
            y: contentTop + 215,
            width: archW,
            height: archH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'arch',
            treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
            treatmentIntensity: 75,
            brightness: 102,
            contrast: 112,
            saturation: ctx.imageTreatment === 'none' ? 100 : 18,
            cropX: 0,
            cropY: 0,
            cropScale: 1.03,
            experimental: true,
          });
        }

        const botY = contentTop + 215 + archH + 24;
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Bottom Commentary', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join(' '), ctx.typography, {
              x: ml,
              y: botY,
              width: innerW,
              height: Math.max(95, contentBottom - botY),
              fontSize: bodyFontSize,
              align: 'justify',
              columns: 2,
              columnGap: 34,
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        break;
      }

      // Variant A: Right Arched Frame interlocking with 80px bold display headline + narrow left essay
      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Interlocking Display Title', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop + 14,
          width: innerW,
          height: 320,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
          experimental: true,
        }),
      );

      if (assetSrc) {
        const archW = Math.round(innerW * 0.54);
        const archH = Math.round(contentAvailH * 0.62);
        push({
          id: `el-arch-plate-${ctx.slideIndex}`,
          name: 'Arched Foreground Plate',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Arched photograph',
          x: CANVAS_WIDTH - mr - archW,
          y: contentTop + 210,
          width: archW,
          height: archH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'arch',
          treatment: ctx.imageTreatment === 'threshold' ? 'matte' : ctx.imageTreatment,
          treatmentIntensity: 75,
          brightness: 102,
          contrast: 112,
          saturation: ctx.imageTreatment === 'none' ? 100 : 18,
          cropX: 0,
          cropY: 0,
          cropScale: 1.03,
          experimental: true,
        });
      }

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Side Essay Column',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: ml,
              y: contentTop + 365,
              width: Math.round(innerW * 0.42),
              height: Math.max(240, contentBottom - (contentTop + 380)),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }
      break;
    }

    // 12. DUOTONE BLEED & SEAL
    case 'duotone-poster-bleed': {
      const usePhotoLayer = !(ctx.background?.mode === 'photo' && ctx.background.photoSrc);

      if (variant === 'b') {
        // Variant B: Upper 62% crisp duotone photo meeting solid high-contrast poster base (62/38)
        const photoH = Math.round(CANVAS_HEIGHT * 0.54);
        if (assetSrc) {
          push({
            id: `el-duotone-top-${ctx.slideIndex}`,
            name: 'Duotone Top Plate',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Duotone plate',
            x: 0,
            y: 0,
            width: CANVAS_WIDTH,
            height: photoH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: 'duotone',
            treatmentIntensity: 92,
            duotoneColorA: t.primaryAccent,
            duotoneColorB: '#0E0E0D',
            brightness: 92,
            contrast: 120,
            saturation: 0,
            cropX: 0,
            cropY: 0,
            cropScale: 1.02,
            experimental: true,
          });
        }
        push({
          id: `el-duotone-ring-${ctx.slideIndex}`,
          name: 'Poster Seal Ring',
          type: 'shape',
          shape: 'ring',
          x: CANVAS_WIDTH - mr - 190,
          y: photoH - 95,
          width: 190,
          height: 190,
          rotation: 0,
          opacity: 0.9,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: 'transparent',
          stroke: t.primaryAccent,
          strokeWidth: 4,
          experimental: true,
        });
        addRunningChrome({lightOnPhoto: true, hideFooter: true, overrideChrome: 'minimal-bare'});

        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Duotone Display', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: photoH + 40,
            width: innerW,
            height: 280,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Poster Essay', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join(' '), ctx.typography, {
              x: ml,
              y: photoH + 335,
              width: innerW,
              height: Math.max(120, CANVAS_HEIGHT - mb - (photoH + 380)),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        push(
          makeTextEl(`el-source-${ctx.slideIndex}`, 'Poster Attribution', 'footnote', defaultAttribution, ctx.typography, {
            x: ml,
            y: CANVAS_HEIGHT - mb - 34,
            width: innerW,
            height: 34,
            fontSize: chromeFontSize,
            color: t.mutedText,
            copyField: 'source',
          }),
        );
        break;
      }

      // Variant A: Full canvas 100% duotone bleed + giant corner ring seal
      if (usePhotoLayer && assetSrc) {
        push({
          id: `el-duotone-bleed-${ctx.slideIndex}`,
          name: 'Duotone Bleed Plate',
          type: 'image',
          assetId: ctx.primaryAsset?.id,
          src: assetSrc,
          alt: ctx.primaryAsset?.name || 'Duotone poster photograph',
          x: 0,
          y: 0,
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: 'duotone',
          treatmentIntensity: 92,
          duotoneColorA: t.primaryAccent,
          duotoneColorB: '#0E0E0D',
          brightness: 88,
          contrast: 124,
          saturation: 0,
          cropX: 0,
          cropY: 0,
          cropScale: 1.04,
          experimental: true,
        });
      }

      push({
        id: `el-duotone-veil-${ctx.slideIndex}`,
        name: 'Duotone Contrast Veil',
        type: 'shape',
        shape: 'rectangle',
        x: 0,
        y: 0,
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        rotation: 0,
        opacity: 0.46,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: '#0E0E0D',
        experimental: true,
      });

      addRunningChrome({lightOnPhoto: true, overrideChrome: 'minimal-bare'});

      push({
        id: `el-duotone-ring-${ctx.slideIndex}`,
        name: 'Poster Seal Ring',
        type: 'shape',
        shape: 'ring',
        x: CANVAS_WIDTH - mr - 210,
        y: contentTop + 14,
        width: 200,
        height: 200,
        rotation: 0,
        opacity: 0.85,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: 'transparent',
        stroke: '#FFFFFF',
        strokeWidth: 4,
        experimental: true,
      });

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Duotone Display Headline', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop + 230,
          width: innerW,
          height: 390,
          fontSize: baseDisplaySize,
          color: '#FFFFFF',
          copyField: 'headline',
        }),
      );

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Poster Statement',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join(' '),
            ctx.typography,
            {
              x: ml,
              y: contentBottom - 260,
              width: Math.round(innerW * 0.84),
              height: 240,
              fontSize: bodyFontSize,
              align: 'justify',
              color: '#F3F0E6',
              copyField: 'body',
            },
          ),
        );
      }
      break;
    }

    // 13. PHOTO + ARCHITECTURAL PLANE
    case 'photo-accent-block': {
      addRunningChrome();
      if (variant === 'b') {
        // Variant B: Left edge-bleed photo (58%) paired with right vertical accent monolith & floating card deck
        const photoW = Math.round(CANVAS_WIDTH * 0.56);
        const photoH = Math.round(contentAvailH * 0.62);
        if (assetSrc) {
          push({
            id: `el-photo-${ctx.slideIndex}`,
            name: 'Upper-Left Bleed Photo',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Editorial visual',
            x: 0,
            y: contentTop,
            width: photoW,
            height: photoH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 80,
            brightness: 100,
            contrast: 112,
            saturation: ctx.imageTreatment === 'none' ? 100 : 10,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
            experimental: true,
          });
        }
        push({
          id: `el-accent-block-${ctx.slideIndex}`,
          name: 'Vertical Accent Monolith',
          type: 'shape',
          shape: 'rectangle',
          x: photoW + 18,
          y: contentTop,
          width: CANVAS_WIDTH - mr - (photoW + 18),
          height: photoH - 60,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: t.primaryAccent,
        });

        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Display Headline', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: contentTop + photoH + 22,
            width: innerW,
            height: 225,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Editorial Deck', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join(' '), ctx.typography, {
              x: ml,
              y: contentTop + photoH + 256,
              width: innerW,
              height: Math.max(100, contentBottom - (contentTop + photoH + 260)),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        break;
      }

      // Variant A: Left architectural accent block + right offset portrait beneath 80px bold title
      const accentW = Math.round(innerW * 0.44);
      const accentH = Math.round(contentAvailH * 0.46);
      const photoW = Math.round(innerW * 0.56);
      const photoH = Math.round(contentAvailH * 0.62);

      push({
        id: `el-accent-block-${ctx.slideIndex}`,
        name: 'Accent Geometric Plane',
        type: 'shape',
        shape: 'rectangle',
        x: ml + Math.round(innerW * 0.06),
        y: contentTop + Math.round(contentAvailH * 0.36),
        width: accentW,
        height: accentH,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: t.primaryAccent,
        experimental: true,
      });

      push({
        id: `el-photo-${ctx.slideIndex}`,
        name: 'Lead Editorial Photograph',
        type: 'image',
        assetId: ctx.primaryAsset?.id,
        src: assetSrc,
        alt: ctx.primaryAsset?.name || 'Editorial visual',
        x: CANVAS_WIDTH - mr - photoW,
        y: contentTop + Math.round(contentAvailH * 0.25),
        width: photoW,
        height: photoH,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fit: 'cover',
        mask: 'none',
        treatment: ctx.imageTreatment,
        treatmentIntensity: 85,
        brightness: 102,
        contrast: 112,
        saturation: ctx.imageTreatment === 'none' ? 100 : 12,
        cropX: 0,
        cropY: 0,
        cropScale: 1,
        experimental: true,
      });

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Display Headline', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop,
          width: Math.round(innerW * 0.84),
          height: 300,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      if (ctx.copy.subheadline || ctx.copy.body) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Editorial Deck',
            'body',
            ctx.copy.subheadline || ctx.copy.body,
            ctx.typography,
            {
              x: ml,
              y: contentBottom - 235,
              width: Math.round(innerW * 0.46),
              height: 220,
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.primaryText,
              backgroundColor: t.background,
              paddingX: 14,
              paddingY: 12,
              copyField: ctx.copy.subheadline ? 'subheadline' : 'body',
            },
          ),
        );
      }

      addSubtleRegistration(CANVAS_WIDTH - mr - 36, contentTop + 8, 'crosshair');
      break;
    }

    // 14. 35MM CONTACT SHEET
    case 'contact-sheet': {
      addRunningChrome();
      const pool = [ctx.primaryAsset, altAsset1, altAsset2, altAsset3].filter(Boolean) as AssetItem[];

      if (variant === 'b') {
        // Variant B: 2×2 Film Proof Grid (62%) beside vertical left title & justified notes (38%)
        const leftW = Math.round(innerW * 0.38);
        const gridX = ml + leftW + 26;
        const gridW = innerW - leftW - 26;
        const cellGap = 14;
        const cellW = Math.floor((gridW - cellGap) / 2);
        const cellH = Math.round((contentAvailH - cellGap) / 2) - 24;

        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Contact Proof Title', 'displayHeadline', headlineText, ctx.typography, {
            x: ml,
            y: contentTop,
            width: leftW,
            height: 440,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Proof Commentary', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
              x: ml,
              y: contentTop + 468,
              width: leftW,
              height: contentBottom - (contentTop + 474),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }

        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 2; c++) {
            const idx = r * 2 + c;
            const a = pool[idx % Math.max(1, pool.length)];
            const fx = gridX + c * (cellW + cellGap);
            const fy = contentTop + r * (cellH + cellGap + 28);
            push({
              id: `el-cs-img-${ctx.slideIndex}-${idx}`,
              name: `Proof Frame 0${idx + 1}`,
              type: 'image',
              assetId: a?.id,
              src: a?.src || assetSrc,
              alt: a?.name || `Frame ${idx + 1}`,
              x: fx,
              y: fy,
              width: cellW,
              height: cellH,
              rotation: 0,
              opacity: 1,
              zIndex: z,
              visible: true,
              lockedPosition: false,
              lockedStyle: false,
              lockedContent: false,
              fit: 'cover',
              mask: 'none',
              treatment: ctx.imageTreatment === 'none' ? 'grayscale' : ctx.imageTreatment,
              treatmentIntensity: 85,
              brightness: 100,
              contrast: 112,
              saturation: 0,
              cropX: 0,
              cropY: 0,
              cropScale: 1,
            });
            push(
              makeTextEl(`el-cs-cap-${ctx.slideIndex}-${idx}`, `Proof 0${idx + 1}`, 'metadata', `35MM · 0${idx + 1}`, ctx.typography, {
                x: fx,
                y: fy + cellH + 4,
                width: cellW,
                height: 24,
                fontSize: chromeFontSize,
                color: t.mutedText,
              }),
            );
          }
        }
        break;
      }

      // Variant A: 3-frame horizontal filmstrip row below 80px title
      const frameCount = 3;
      const frameGap = 18;
      const frameW = Math.floor((innerW - frameGap * (frameCount - 1)) / frameCount);
      const frameH = Math.round(frameW * 1.16);

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Contact Sheet Title', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop,
          width: innerW,
          height: 245,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      const stripY = contentTop + 260;
      for (let i = 0; i < frameCount; i++) {
        const a = pool[i % Math.max(1, pool.length)];
        const fx = ml + i * (frameW + frameGap);
        push({
          id: `el-cs-img-${ctx.slideIndex}-${i}`,
          name: `Contact Frame 0${i + 1}`,
          type: 'image',
          assetId: a?.id,
          src: a?.src || assetSrc,
          alt: a?.name || `Frame ${i + 1}`,
          x: fx,
          y: stripY,
          width: frameW,
          height: frameH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: ctx.imageTreatment === 'none' ? 'grayscale' : ctx.imageTreatment,
          treatmentIntensity: 85,
          brightness: 100,
          contrast: 112,
          saturation: 0,
          cropX: i === 1 ? 0.14 : i === 2 ? -0.14 : 0,
          cropY: 0,
          cropScale: 1 + i * 0.1,
        });
        push(
          makeTextEl(`el-cs-cap-${ctx.slideIndex}-${i}`, `Frame 0${i + 1} Index`, 'metadata', `FIG. 0${i + 1}`, ctx.typography, {
            x: fx,
            y: stripY + frameH + 10,
            width: frameW,
            height: 28,
            fontSize: chromeFontSize,
            color: t.mutedText,
          }),
        );
      }

      const bodyY = stripY + frameH + 54;
      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Archive Commentary',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: ml,
              y: bodyY,
              width: innerW,
              height: Math.max(120, contentBottom - bodyY - 8),
              fontSize: bodyFontSize,
              align: 'justify',
              columns: 2,
              columnGap: 32,
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }
      break;
    }

    // 15. MONUMENTAL DISPLAY POSTER
    case 'oversized-headline': {
      addRunningChrome();
      if (variant === 'b') {
        // Variant B: Staggered split-word poster over anchored lower essay & signal band
        const parts = headlineText.split(/\s+/);
        const mid = Math.max(1, Math.ceil(parts.length / 2));
        const topPhrase = parts.slice(0, mid).join(' ');
        const bottomPhrase = parts.slice(mid).join(' ');

        push(
          makeTextEl(`el-headline-a-${ctx.slideIndex}`, 'Split Headline Part A', 'displayHeadline', topPhrase, ctx.typography, {
            x: ml,
            y: contentTop + 14,
            width: Math.round(innerW * 0.88),
            height: 260,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        if (bottomPhrase) {
          push(
            makeTextEl(`el-headline-b-${ctx.slideIndex}`, 'Split Headline Part B', 'displayHeadline', bottomPhrase, ctx.typography, {
              x: ml + Math.round(innerW * 0.14),
              y: contentTop + 260,
              width: Math.round(innerW * 0.86),
              height: 260,
              fontSize: baseDisplaySize,
              align: 'right',
              color: accentSafe,
            }),
          );
        }
        push({
          id: `el-split-rule-${ctx.slideIndex}`,
          name: 'Counterpoint Rule',
          type: 'rule',
          orientation: 'horizontal',
          x: ml,
          y: contentTop + 556,
          width: innerW,
          height: 3,
          rotation: 0,
          opacity: 0.9,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          stroke: t.primaryText,
          strokeWidth: 2,
        });
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Editorial Commentary', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
              x: ml,
              y: contentTop + 586,
              width: innerW,
              height: contentBottom - (contentTop + 592),
              fontSize: bodyFontSize,
              align: 'justify',
              columns: 2,
              columnGap: 34,
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        break;
      }

      // Variant A: Top monumental 80px bold headline + hairline divider + index numeral & justified prose
      if (ctx.copy.highlightNumber && graphicComp > 20) {
        push(
          makeTextEl(`el-index-big-${ctx.slideIndex}`, 'Editorial Index Number', 'numericalHighlight', ctx.copy.highlightNumber, ctx.typography, {
            x: CANVAS_WIDTH - mr - 260,
            y: contentBottom - 165,
            width: 260,
            height: 155,
            fontSize: 126,
            align: 'right',
            color: accentSafe,
            copyField: 'highlightNumber',
          }),
        );
      }

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Monumental Headline', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop + 14,
          width: innerW,
          height: Math.round(contentAvailH * 0.54),
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      push({
        id: `el-mid-rule-${ctx.slideIndex}`,
        name: 'Structural Divider',
        type: 'rule',
        orientation: 'horizontal',
        x: ml,
        y: contentTop + Math.round(contentAvailH * 0.58),
        width: Math.round(innerW * (0.45 + (gridRigidity / 100) * 0.55)),
        height: 2,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: accentInt > 50 ? accentSafe : t.primaryText,
        strokeWidth: 2.5,
      });

      const bodyY = contentTop + Math.round(contentAvailH * 0.62);
      if (ctx.copy.subheadline || ctx.copy.body) {
        const textBlockW = ctx.copy.highlightNumber ? Math.round(innerW * 0.68) : innerW;
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Supporting Essay',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: ml,
              y: bodyY,
              width: textBlockW,
              height: contentBottom - bodyY - 12,
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }
      break;
    }

    // 16. 90° VERTICAL SPINE SPREAD
    case 'vertical-kinetic': {
      addRunningChrome();
      const verticalTitle = (ctx.copy.kicker || headlineText.split(' ').slice(0, 2).join(' ')).toUpperCase();

      if (variant === 'b') {
        // Variant B: Right architectural spine (20%) + left photo cut & bold headline / justified essay (80%)
        const spineX = CANVAS_WIDTH - mr - 140;
        const mainW = spineX - ml - 26;
        push({
          id: `el-spine-rule-${ctx.slideIndex}`,
          name: 'Vertical Spine Rule',
          type: 'rule',
          orientation: 'vertical',
          x: spineX,
          y: contentTop,
          width: 2,
          height: contentAvailH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          stroke: t.primaryText,
          strokeWidth: 2,
        });
        push(
          makeTextEl(`el-vert-type-${ctx.slideIndex}`, 'Vertical Typographic Axis', 'displayHeadline', verticalTitle, ctx.typography, {
            x: spineX - 200,
            y: contentTop + 260,
            width: 580,
            height: 110,
            rotation: 90,
            fontSize: 74,
            letterSpacing: -0.02,
            color: accentSafe,
            experimental: true,
          }),
        );
        if (assetSrc) {
          push({
            id: `el-photo-${ctx.slideIndex}`,
            name: 'Kinetic Inset Photo',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Kinetic frame',
            x: ml,
            y: contentTop + 6,
            width: mainW,
            height: 310,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 78,
            brightness: 100,
            contrast: 112,
            saturation: ctx.imageTreatment === 'none' ? 100 : 14,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
          });
        }
        const hY = assetSrc ? contentTop + 340 : contentTop + 12;
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Headline', 'primaryHeadline', headlineText, ctx.typography, {
            x: ml,
            y: hY,
            width: mainW,
            height: 290,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Body Copy', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
              x: ml,
              y: hY + 305,
              width: mainW,
              height: Math.max(120, contentBottom - (hY + 310)),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        break;
      }

      // Variant A: Left Vertical Spine (18/82)
      push({
        id: `el-spine-rule-${ctx.slideIndex}`,
        name: 'Vertical Spine Rule',
        type: 'rule',
        orientation: 'vertical',
        x: ml + 160,
        y: contentTop,
        width: 2,
        height: contentAvailH,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: t.primaryText,
        strokeWidth: 2,
      });

      push(
        makeTextEl(`el-vert-type-${ctx.slideIndex}`, 'Vertical Typographic Axis', 'displayHeadline', verticalTitle, ctx.typography, {
          x: ml - 215,
          y: contentTop + 260,
          width: 580,
          height: 110,
          rotation: -90,
          fontSize: 74,
          letterSpacing: -0.02,
          color: accentSafe,
          experimental: true,
        }),
      );

      const mainX = ml + 195;
      const mainW = CANVAS_WIDTH - mr - mainX;

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Headline', 'primaryHeadline', headlineText, ctx.typography, {
          x: mainX,
          y: contentTop + 10,
          width: mainW,
          height: Math.round(contentAvailH * 0.46),
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Body Copy',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: mainX,
              y: contentTop + Math.round(contentAvailH * 0.5),
              width: mainW,
              height: Math.round(contentAvailH * 0.46),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }

      addSubtleRegistration(ml + 56, contentBottom - 60, 'arrow-right');
      break;
    }

    // 17. ZÜRICH BROADSHEET COLUMNS
    case 'swiss-two-column': {
      addRunningChrome();
      if (variant === 'b') {
        // Variant B: Left Margin Rail (28%) + Main Essay Column (72%)
        const railW = Math.round(innerW * 0.27);
        const mainX = ml + railW + 34;
        const mainW = CANVAS_WIDTH - mr - mainX;

        push({
          id: `el-side-rule-${ctx.slideIndex}`,
          name: 'Margin Rail Divider',
          type: 'rule',
          orientation: 'vertical',
          x: ml + railW + 16,
          y: contentTop,
          width: 2,
          height: contentAvailH,
          rotation: 0,
          opacity: 0.8,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          stroke: t.border,
          strokeWidth: 1.5,
        });

        push(
          makeTextEl(
            `el-rail-num-${ctx.slideIndex}`,
            'Section Marker',
            'numericalHighlight',
            ctx.copy.highlightNumber || `§${String(ctx.slideIndex + 1).padStart(2, '0')}`,
            ctx.typography,
            {
              x: ml,
              y: contentTop,
              width: railW,
              height: 96,
              fontSize: 72,
              color: accentSafe,
              copyField: 'highlightNumber',
            },
          ),
        );

        const railNotes = [
          ctx.copy.caption,
          ctx.copy.keywords?.length ? ctx.copy.keywords.map((k) => `— ${k}`).join('\n') : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        if (railNotes) {
          push(
            makeTextEl(`el-rail-notes-${ctx.slideIndex}`, 'Margin Annotations', 'caption', railNotes, ctx.typography, {
              x: ml,
              y: contentTop + 122,
              width: railW,
              height: contentAvailH - 160,
              fontSize: chromeFontSize,
              color: t.mutedText,
              copyField: 'caption',
            }),
          );
        }

        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Essay Headline', 'primaryHeadline', headlineText, ctx.typography, {
            x: mainX,
            y: contentTop,
            width: mainW,
            height: 330,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );

        if (ctx.copy.subheadline || ctx.copy.body) {
          push(
            makeTextEl(
              `el-body-${ctx.slideIndex}`,
              'Essay Body',
              'body',
              [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
              ctx.typography,
              {
                x: mainX,
                y: contentTop + 346,
                width: mainW,
                height: contentBottom - (contentTop + 356),
                fontSize: bodyFontSize,
                align: 'justify',
                color: t.secondaryText,
                copyField: 'body',
              },
            ),
          );
        }
        break;
      }

      // Variant A: Classic 2-Column Broadsheet beneath 80px bold title
      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Editorial Headline', 'primaryHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop,
          width: innerW,
          height: 300,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      const deckY = contentTop + 314;
      if (ctx.copy.subheadline) {
        push(
          makeTextEl(`el-sub-${ctx.slideIndex}`, 'Article Deck', 'subheadline', ctx.copy.subheadline, ctx.typography, {
            x: ml,
            y: deckY,
            width: Math.round(innerW * 0.88),
            height: 88,
            fontSize: 25,
            color: accentSafe,
            copyField: 'subheadline',
          }),
        );
      }

      const ruleY = deckY + (ctx.copy.subheadline ? 98 : 10);
      push({
        id: `el-2col-rule-${ctx.slideIndex}`,
        name: 'Column Header Rule',
        type: 'rule',
        orientation: 'horizontal',
        x: ml,
        y: ruleY,
        width: innerW,
        height: 2,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: t.primaryText,
        strokeWidth: 2,
      });

      const bodyY = ruleY + 28;
      push(
        makeTextEl(`el-body-${ctx.slideIndex}`, 'Two-Column Body', 'body', ctx.copy.body || ctx.copy.subheadline, ctx.typography, {
          x: ml,
          y: bodyY,
          width: innerW,
          height: contentBottom - bodyY - 10,
          fontSize: bodyFontSize,
          align: 'justify',
          columns: 2,
          columnGap: 36,
          color: t.secondaryText,
          copyField: 'body',
        }),
      );
      break;
    }

    // 18. TABULAR STATISTIC HERO
    case 'oversized-statistic': {
      addRunningChrome();
      const bigStat = ctx.copy.highlightNumber || '74%';
      const statSize = bigStat.length <= 3 ? 220 : bigStat.length <= 5 ? 176 : 136;

      if (variant === 'b') {
        // Variant B: Split 45/55 — Giant Metric & Benchmark Bars left vs 80px Headline & Justified Analysis right
        const leftW = Math.round(innerW * 0.44);
        const rightX = ml + leftW + 34;
        const rightW = innerW - leftW - 34;

        push(
          makeTextEl(`el-stat-big-${ctx.slideIndex}`, 'Oversized Statistic', 'numericalHighlight', bigStat, ctx.typography, {
            x: ml,
            y: contentTop + 14,
            width: leftW,
            height: 250,
            fontSize: Math.min(180, statSize),
            color: accentSafe,
            copyField: 'highlightNumber',
          }),
        );

        const bars = [
          {label: ctx.copy.caption || 'PRIMARY METRIC', pct: 0.84, color: t.primaryAccent},
          {label: 'BASELINE', pct: 0.36, color: t.primaryText},
        ];
        bars.forEach((b, idx) => {
          const y = contentTop + 310 + idx * 145;
          push(
            makeTextEl(`el-bar-lbl-${ctx.slideIndex}-${idx}`, `Metric Label ${idx + 1}`, 'metadata', b.label, ctx.typography, {
              x: ml,
              y,
              width: leftW,
              height: 30,
              fontSize: chromeFontSize,
              color: t.primaryText,
            }),
          );
          push({
            id: `el-bar-track-${ctx.slideIndex}-${idx}`,
            name: `Bar Track ${idx + 1}`,
            type: 'shape',
            shape: 'rectangle',
            x: ml,
            y: y + 42,
            width: leftW,
            height: 44,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fill: t.surface,
          });
          push({
            id: `el-bar-fill-${ctx.slideIndex}-${idx}`,
            name: `Bar Value ${idx + 1}`,
            type: 'shape',
            shape: 'rectangle',
            x: ml,
            y: y + 42,
            width: Math.round(leftW * b.pct),
            height: 44,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fill: b.color,
          });
        });

        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Metric Headline', 'primaryHeadline', headlineText, ctx.typography, {
            x: rightX,
            y: contentTop + 14,
            width: rightW,
            height: 420,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );
        if (ctx.copy.body || ctx.copy.subheadline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Analytical Commentary', 'body', [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'), ctx.typography, {
              x: rightX,
              y: contentTop + 455,
              width: rightW,
              height: contentBottom - (contentTop + 465),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        break;
      }

      // Variant A: Full-width monumental statistic above rule, 80px headline, and justified commentary
      push(
        makeTextEl(`el-stat-big-${ctx.slideIndex}`, 'Oversized Statistic', 'numericalHighlight', bigStat, ctx.typography, {
          x: ml,
          y: contentTop + 12,
          width: innerW,
          height: 250,
          fontSize: statSize,
          color: accentSafe,
          copyField: 'highlightNumber',
        }),
      );

      push({
        id: `el-stat-rule-${ctx.slideIndex}`,
        name: 'Metric Baseline Rule',
        type: 'rule',
        orientation: 'horizontal',
        x: ml,
        y: contentTop + 286,
        width: innerW,
        height: 3,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: t.primaryText,
        strokeWidth: 2.5,
      });

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Data Headline', 'primaryHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop + 314,
          width: innerW,
          height: 300,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Analytical Commentary',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: ml,
              y: contentTop + 634,
              width: innerW,
              height: contentBottom - (contentTop + 640),
              fontSize: bodyFontSize,
              align: 'justify',
              columns: 2,
              columnGap: 34,
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }
      break;
    }

    // 19. LITERARY PULL-QUOTE FOLIO
    case 'editorial-quotation': {
      addRunningChrome();
      const quoteContent = ctx.copy.headline || ctx.copy.body;
      const attribution = ctx.copy.quoteAuthor || ctx.copy.subheadline || ctx.copy.source;

      if (variant === 'b') {
        // Variant B: Tinted surface folio card framing quote + small right photo portrait plate
        const cardH = Math.round(contentAvailH * 0.66);
        const hasPlate = Boolean(assetSrc);
        const cardW = hasPlate ? Math.round(innerW * 0.66) : innerW;

        push({
          id: `el-quote-surface-${ctx.slideIndex}`,
          name: 'Quote Surface Folio',
          type: 'shape',
          shape: 'rectangle',
          x: ml,
          y: contentTop + 14,
          width: cardW,
          height: cardH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: t.surface,
          stroke: t.border,
          strokeWidth: 1.5,
        });

        push(
          makeTextEl(`el-quote-text-${ctx.slideIndex}`, 'Editorial Pull Quote', 'pullQuote', quoteContent, ctx.typography, {
            x: ml + 30,
            y: contentTop + 44,
            width: cardW - 60,
            height: cardH - 150,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            backgroundColor: t.surface,
            copyField: 'headline',
          }),
        );

        if (attribution) {
          push(
            makeTextEl(`el-quote-author-${ctx.slideIndex}`, 'Quote Attribution', 'secondaryHeadline', `— ${attribution}`, ctx.typography, {
              x: ml + 30,
              y: contentTop + cardH - 86,
              width: cardW - 60,
              height: 54,
              fontSize: 28,
              color: accentSafe,
              backgroundColor: t.surface,
              copyField: 'quoteAuthor',
            }),
          );
        }

        if (hasPlate) {
          push({
            id: `el-photo-${ctx.slideIndex}`,
            name: 'Author / Archive Plate',
            type: 'image',
            assetId: ctx.primaryAsset?.id,
            src: assetSrc,
            alt: ctx.primaryAsset?.name || 'Quote portrait',
            x: ml + cardW + 20,
            y: contentTop + 14,
            width: innerW - cardW - 20,
            height: cardH,
            rotation: 0,
            opacity: 1,
            zIndex: z,
            visible: true,
            lockedPosition: false,
            lockedStyle: false,
            lockedContent: false,
            fit: 'cover',
            mask: 'none',
            treatment: ctx.imageTreatment,
            treatmentIntensity: 80,
            brightness: 100,
            contrast: 112,
            saturation: ctx.imageTreatment === 'none' ? 100 : 12,
            cropX: 0,
            cropY: 0,
            cropScale: 1,
          });
        }

        if (ctx.copy.body && ctx.copy.headline) {
          push(
            makeTextEl(`el-body-${ctx.slideIndex}`, 'Context Note', 'body', ctx.copy.body, ctx.typography, {
              x: ml,
              y: contentTop + cardH + 38,
              width: innerW,
              height: Math.max(95, contentBottom - (contentTop + cardH + 42)),
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            }),
          );
        }
        break;
      }

      // Variant A: Giant sculptural quotation mark + 80px bold pull quote + attribution rule + justified note
      push(
        makeTextEl(`el-quote-glyph-${ctx.slideIndex}`, 'Quotation Mark', 'displayHeadline', '“', ctx.typography, {
          x: ml - 8,
          y: contentTop + 12,
          width: 160,
          height: 150,
          fontSize: 190,
          lineHeight: 0.8,
          color: accentSafe,
          experimental: true,
        }),
      );

      push(
        makeTextEl(`el-quote-text-${ctx.slideIndex}`, 'Editorial Pull Quote', 'pullQuote', quoteContent, ctx.typography, {
          x: ml,
          y: contentTop + 150,
          width: innerW,
          height: 440,
          fontSize: baseDisplaySize,
          fontStyle: ctx.typography.primaryFamily.includes('Serif') || ctx.typography.primaryFamily.includes('Bodoni') || ctx.typography.primaryFamily.includes('Cormorant') ? 'italic' : 'normal',
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      push({
        id: `el-quote-rule-${ctx.slideIndex}`,
        name: 'Attribution Rule',
        type: 'rule',
        orientation: 'horizontal',
        x: ml,
        y: contentTop + 615,
        width: 160,
        height: 2,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: accentSafe,
        strokeWidth: 2.5,
      });

      if (attribution) {
        push(
          makeTextEl(`el-quote-author-${ctx.slideIndex}`, 'Quote Attribution', 'secondaryHeadline', attribution, ctx.typography, {
            x: ml,
            y: contentTop + 642,
            width: innerW,
            height: 62,
            fontSize: 28,
            color: t.primaryText,
            copyField: 'quoteAuthor',
          }),
        );
      }

      if (ctx.copy.body && ctx.copy.headline) {
        push(
          makeTextEl(`el-body-${ctx.slideIndex}`, 'Context Note', 'body', ctx.copy.body, ctx.typography, {
            x: ml,
            y: contentTop + 720,
            width: innerW,
            height: Math.max(95, contentBottom - (contentTop + 726)),
            fontSize: bodyFontSize,
            align: 'justify',
            color: t.mutedText,
            copyField: 'body',
          }),
        );
      }
      break;
    }

    // 20. CLOSING THESIS & CTA
    case 'key-statement':
    default: {
      addRunningChrome({hideFooter: false});

      if (variant === 'b') {
        // Variant B: Dual 50/50 Contrast Panels + Bold Headline Top
        push(
          makeTextEl(`el-headline-${ctx.slideIndex}`, 'Comparison Title', 'primaryHeadline', headlineText, ctx.typography, {
            x: ml,
            y: contentTop,
            width: innerW,
            height: 270,
            fontSize: baseDisplaySize,
            color: t.primaryText,
            copyField: 'headline',
          }),
        );

        const topPanelY = contentTop + 292;
        const panelH = contentBottom - topPanelY - 12;
        const colHalfW = Math.floor((innerW - 24) / 2);

        push({
          id: `el-cmp-left-bg-${ctx.slideIndex}`,
          name: 'Comparison Plane A',
          type: 'shape',
          shape: 'rectangle',
          x: ml,
          y: topPanelY,
          width: colHalfW,
          height: panelH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: t.surface,
          stroke: t.border,
          strokeWidth: 1,
        });

        push({
          id: `el-cmp-right-bg-${ctx.slideIndex}`,
          name: 'Comparison Plane B',
          type: 'shape',
          shape: 'rectangle',
          x: ml + colHalfW + 24,
          y: topPanelY,
          width: colHalfW,
          height: panelH,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: t.primaryText,
        });

        const bodyParts = (ctx.copy.body || '').split(/\n{2,}|\s+(?:vs\.?|versus|—)\s+/i);
        const leftCopy = ctx.copy.subheadline || bodyParts[0] || '';
        const rightCopy =
          ctx.copy.subheadline && ctx.copy.body
            ? ctx.copy.body
            : bodyParts.slice(1).join('\n\n') || ctx.copy.body || '';

        push(
          makeTextEl(`el-cmp-lbl-a-${ctx.slideIndex}`, 'Column A Label', 'metadata', '01 / THESIS', ctx.typography, {
            x: ml + 24,
            y: topPanelY + 24,
            width: colHalfW - 48,
            height: 32,
            fontSize: chromeFontSize,
            color: t.mutedText,
            backgroundColor: t.surface,
          }),
        );
        push(
          makeTextEl(`el-cmp-txt-a-${ctx.slideIndex}`, 'Column A Copy', 'body', leftCopy, ctx.typography, {
            x: ml + 24,
            y: topPanelY + 74,
            width: colHalfW - 48,
            height: panelH - 96,
            fontSize: bodyFontSize,
            align: 'justify',
            color: t.primaryText,
            backgroundColor: t.surface,
            copyField: 'subheadline',
          }),
        );

        const rightInk = ensureContrast(t.background, t.primaryText, 4.5).hex;
        push(
          makeTextEl(`el-cmp-lbl-b-${ctx.slideIndex}`, 'Column B Label', 'metadata', '02 / COUNTERPOINT', ctx.typography, {
            x: ml + colHalfW + 48,
            y: topPanelY + 24,
            width: colHalfW - 48,
            height: 32,
            fontSize: chromeFontSize,
            color: ensureContrast(t.primaryAccent, t.primaryText, 3.2).hex,
            backgroundColor: t.primaryText,
          }),
        );
        push(
          makeTextEl(`el-cmp-txt-b-${ctx.slideIndex}`, 'Column B Copy', 'body', rightCopy, ctx.typography, {
            x: ml + colHalfW + 48,
            y: topPanelY + 74,
            width: colHalfW - 48,
            height: panelH - 96,
            fontSize: bodyFontSize,
            align: 'justify',
            color: rightInk,
            backgroundColor: t.primaryText,
            copyField: 'body',
          }),
        );
        break;
      }

      // Variant A: Thesis bar + 80px bold closing headline + justified wrap-up + full-width CTA bar
      push({
        id: `el-key-accent-${ctx.slideIndex}`,
        name: 'Editorial Thesis Bar',
        type: 'shape',
        shape: 'rectangle',
        x: ml,
        y: contentTop + 14,
        width: 112,
        height: 14,
        rotation: 0,
        opacity: 1,
        zIndex: z,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: t.primaryAccent,
      });

      push(
        makeTextEl(`el-headline-${ctx.slideIndex}`, 'Key Statement', 'displayHeadline', headlineText, ctx.typography, {
          x: ml,
          y: contentTop + 56,
          width: innerW,
          height: 390,
          fontSize: baseDisplaySize,
          color: t.primaryText,
          copyField: 'headline',
        }),
      );

      if (ctx.copy.body || ctx.copy.subheadline) {
        push(
          makeTextEl(
            `el-body-${ctx.slideIndex}`,
            'Concluding Note',
            'body',
            [ctx.copy.subheadline, ctx.copy.body].filter(Boolean).join('\n\n'),
            ctx.typography,
            {
              x: ml,
              y: contentTop + 472,
              width: innerW,
              height: 245,
              fontSize: bodyFontSize,
              align: 'justify',
              color: t.secondaryText,
              copyField: 'body',
            },
          ),
        );
      }

      if (ctx.copy.cta) {
        const ctaY = contentBottom - 122;
        const ctaBg = t.primaryAccent;
        const ctaInk = ensureContrast(t.background, ctaBg, 4.5).hex;
        push({
          id: `el-cta-bg-${ctx.slideIndex}`,
          name: 'CTA Editorial Strip',
          type: 'shape',
          shape: 'rectangle',
          x: ml,
          y: ctaY,
          width: innerW,
          height: 88,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: ctaBg,
        });
        push(
          makeTextEl(`el-cta-text-${ctx.slideIndex}`, 'Call To Action', 'secondaryHeadline', ctx.copy.cta, ctx.typography, {
            x: ml + 28,
            y: ctaY + 26,
            width: innerW - 96,
            height: 44,
            fontSize: 26,
            color: ctaInk,
            backgroundColor: ctaBg,
            copyField: 'cta',
          }),
        );
        push({
          id: `el-cta-arrow-${ctx.slideIndex}`,
          name: 'CTA Direction Arrow',
          type: 'ornament',
          ornament: 'arrow-right',
          x: ml + innerW - 64,
          y: ctaY + 26,
          width: 36,
          height: 36,
          rotation: 0,
          opacity: 1,
          zIndex: z,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          color: ctaInk,
          strokeWidth: 2.5,
        });
      }
      break;
    }
  }

  // Preserve locked properties from existing elements if regenerating a slide
  let merged = elements;
  if (ctx.existingElements && ctx.existingElements.length > 0) {
    const existingById = new Map(ctx.existingElements.map((e) => [e.id, e]));
    merged = elements.map((el) => {
      const prev = existingById.get(el.id);
      if (!prev || prev.type !== el.type) return el;
      const next = {...el};
      if (prev.lockedPosition) {
        next.x = prev.x;
        next.y = prev.y;
        next.width = prev.width;
        next.height = prev.height;
        next.rotation = prev.rotation;
        next.lockedPosition = true;
      }
      if (prev.lockedStyle) {
        next.opacity = prev.opacity;
        next.lockedStyle = true;
        if (next.type === 'text' && prev.type === 'text') {
          next.fontFamily = prev.fontFamily;
          next.fontSize = prev.fontSize;
          next.fontWeight = prev.fontWeight;
          next.color = prev.color;
          next.align = prev.align;
          next.letterSpacing = prev.letterSpacing;
          next.lineHeight = prev.lineHeight;
        } else if (next.type === 'shape' && prev.type === 'shape') {
          next.fill = prev.fill;
          next.stroke = prev.stroke;
        }
      }
      if (prev.lockedContent) {
        next.lockedContent = true;
        if (next.type === 'text' && prev.type === 'text') {
          next.content = prev.content;
        } else if (next.type === 'image' && prev.type === 'image') {
          next.src = prev.src;
          next.assetId = prev.assetId;
        }
      }
      return next;
    });

    const newIds = new Set(merged.map((e) => e.id));
    for (const prev of ctx.existingElements) {
      if (!newIds.has(prev.id) && (prev.lockedPosition || prev.lockedStyle || prev.lockedContent)) {
        merged.push({...prev, zIndex: z++});
      }
    }
  }

  return autoResolveSlideElements(merged, effectiveBgHex, mb, ctx.customFonts || []);
}

export function assignCarouselRhythm(
  slides: SlideScene[],
  preferredArchetypes: LayoutArchetypeId[],
  invertPattern: boolean[],
  layoutDiversity: number,
  hasAssets: boolean,
): SlideScene[] {
  let prevArchetype: LayoutArchetypeId | null = null;
  return slides.map((slide, idx) => {
    if (slide.locked) {
      prevArchetype = slide.archetypeId;
      return slide;
    }
    const norm = normalizeLegacyArchetype(slide.archetypeId, slide.layoutVariant);
    let chosen = norm.archetypeId;
    const alts = getViableAlternatives(slide.role, chosen, hasAssets);

    if (layoutDiversity > 30 && chosen === prevArchetype) {
      const preferredAlt =
        preferredArchetypes.find((a) => {
          const mapped = normalizeLegacyArchetype(a).archetypeId;
          return mapped !== prevArchetype && (hasAssets || !LAYOUT_ARCHETYPES.find((m) => m.id === mapped)?.needsImage);
        }) || alts[0];
      if (preferredAlt) {
        chosen = normalizeLegacyArchetype(preferredAlt).archetypeId;
      }
    }

    prevArchetype = chosen;
    const inverted = invertPattern[idx % invertPattern.length] ?? slide.inverted;
    return {
      ...slide,
      archetypeId: chosen,
      layoutVariant: norm.variant,
      alternativeArchetypes: getViableAlternatives(slide.role, chosen, hasAssets),
      inverted,
    };
  });
}
