export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1350;
export const CANVAS_RATIO = 4 / 5;

export type WorkspaceMode =
  | 'editor'
  | 'overview'
  | 'presentation'
  | 'compare'
  | 'before-after'
  | 'grid';

export type LeftPanelTab =
  | 'copy'
  | 'slides'
  | 'layouts'
  | 'styles'
  | 'typography'
  | 'colors'
  | 'elements'
  | 'assets'
  | 'references';

export type ColorHarmonyMode =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'split-complementary'
  | 'triadic'
  | 'tetradic'
  | 'neutral-single'
  | 'neutral-dual'
  | 'muted-editorial'
  | 'high-contrast-modernist';

export interface ColorTokens {
  background: string;
  surface: string;
  primaryAccent: string;
  secondaryAccent: string;
  tertiaryAccent: string;
  primaryText: string;
  secondaryText: string;
  mutedText: string;
  border: string;
}

export interface PalettePreset {
  id: string;
  name: string;
  category: string;
  swatches: [string, string, string, string, string];
  tokens: ColorTokens;
}

export type TypographyRole =
  | 'displayHeadline'
  | 'primaryHeadline'
  | 'secondaryHeadline'
  | 'subheadline'
  | 'body'
  | 'pullQuote'
  | 'caption'
  | 'footnote'
  | 'metadata'
  | 'pageNumber'
  | 'numericalHighlight';

export type FontCategory =
  | 'swiss-grotesk'
  | 'condensed-display'
  | 'editorial-serif'
  | 'monospace'
  | 'custom';

export interface FontDefinition {
  family: string;
  label: string;
  category: FontCategory;
  weights: number[];
  fallback: string;
  isCustom?: boolean;
  dataUrl?: string;
}

export interface TypographyRoleConfig {
  fontFamily: string;
  fontWeight: number;
  letterSpacing: number; // em
  lineHeight: number;
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  columns?: 1 | 2;
}

export interface TypographySystem {
  primaryFamily: string;
  secondaryFamily: string;
  technicalFamily: string;
  autoOpticalAdjustment: boolean;
  roles: Record<TypographyRole, TypographyRoleConfig>;
}

export type GridType =
  | '4-col'
  | '6-col'
  | '8-col'
  | '12-col'
  | 'modular'
  | 'manuscript'
  | 'hierarchical'
  | 'baseline'
  | 'asymmetrical'
  | 'custom';

export interface GridConfig {
  type: GridType;
  columns: number;
  rows: number;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  gutter: number;
  baseline: number;
  opacity: number; // 0 to 1
  visibleInEditor: boolean;
  exportAsDecorativeGrid: boolean;
  gridColor: string;
  alignment: 'left' | 'center' | 'asymmetric';
  snapEnabled: boolean;
  snapSensitivity: number; // px in canvas coords
}

export type TextureType =
  | 'none'
  | 'paper-grain'
  | 'film-grain'
  | 'halftone'
  | 'photocopy'
  | 'newspaper'
  | 'subtle-noise';

export type ImageTreatmentType =
  | 'none'
  | 'grayscale'
  | 'monochrome'
  | 'duotone'
  | 'halftone'
  | 'posterize'
  | 'threshold'
  | 'matte';

export type ImageMaskType =
  | 'none'
  | 'circle'
  | 'arch'
  | 'pill'
  | 'diagonal-cut'
  | 'frame-inset';

export type CreativeFreedomLevel = 'strict' | 'balanced' | 'avant-garde';

export interface CreativeControls {
  minimalism: number;
  visualDensity: number;
  typographyDominance: number;
  photographyDominance: number;
  compositionAsymmetry: number;
  gridRigidity: number;
  experimentalTypography: number;
  negativeSpace: number;
  graphicComplexity: number;
  accentColorIntensity: number;
  textureIntensity: number;
  contrast: number;
  editorialConsistency: number;
  referenceInfluence: number;
  layoutDiversity: number;
  freedomLevel: CreativeFreedomLevel;
}

export type LayoutCategory =
  | 'typography'
  | 'editorial'
  | 'photography'
  | 'geometric'
  | 'data';

export type EditorialChromeStyle =
  | 'swiss-rule'
  | 'magazine-masthead'
  | 'minimal-bare'
  | 'archival-stamp'
  | 'cinema-frame';

export type SlideBackgroundMode = 'solid' | 'gradient' | 'photo';

export type SlideBackgroundArrangement =
  | 'full-bleed'
  | 'inset-frame'
  | 'top-half'
  | 'bottom-half'
  | 'left-half'
  | 'right-half'
  | 'duotone-wash'
  | 'tiled-diptych';

export type SlideBackgroundScrim =
  | 'none'
  | 'dark-scrim'
  | 'light-scrim'
  | 'vignette'
  | 'gradient-bottom'
  | 'gradient-top'
  | 'gradient-left'
  | 'duotone-tint'
  | 'frosted-band';

export type SlideGradientDirection = 'vertical' | 'horizontal' | 'diagonal' | 'radial';

export interface SlideBackgroundConfig {
  mode: SlideBackgroundMode;
  gradientColorA?: string;
  gradientColorB?: string;
  gradientDirection?: SlideGradientDirection;
  photoAssetId?: string;
  photoSrc?: string;
  secondaryPhotoSrc?: string;
  arrangement: SlideBackgroundArrangement;
  scrim: SlideBackgroundScrim;
  scrimOpacity: number; // 0 to 100
  scrimColor?: string;
  treatment: ImageTreatmentType;
  treatmentIntensity: number; // 0 to 100
  blur: number; // 0 to 24 px
  brightness: number; // 40 to 160
  contrast: number; // 60 to 180
  scale: number; // 1 to 2.2
  panX: number; // -1 to 1
  panY: number; // -1 to 1
  gifPlayback?: 'loop' | 'paused';
  gifSpeed?: number; // 0.5 to 2
}

export type LayoutVariant = 'a' | 'b';

export type LayoutArchetypeId =
  // Photography & Editorial Fusions (14)
  | 'magazine-cover-overlay'
  | 'editorial-lookbook-spread'
  | 'cinematic-letterbox'
  | 'polaroid-gallery-wall'
  | 'split-diptych-editorial'
  | 'window-cutout-backdrop'
  | 'cafe-menu-broadsheet'
  | 'panoramic-ribbon-story'
  | 'archival-index-folio'
  | 'photo-collage-mosaic'
  | 'type-over-photo-knockout'
  | 'duotone-poster-bleed'
  | 'photo-accent-block'
  | 'contact-sheet'
  // Typography & Broadsheet Structure (3)
  | 'oversized-headline'
  | 'vertical-kinetic'
  | 'swiss-two-column'
  // Data, Citation & Thesis (3)
  | 'oversized-statistic'
  | 'editorial-quotation'
  | 'key-statement';

export type SlideRole =
  | 'cover'
  | 'intro'
  | 'statement'
  | 'explanation'
  | 'statistic'
  | 'quotation'
  | 'comparison'
  | 'timeline'
  | 'visual'
  | 'closing';

export interface SlideCopy {
  headline: string;
  subheadline: string;
  body: string;
  caption: string;
  source: string;
  cta: string;
  highlightNumber: string;
  quoteAuthor: string;
  kicker: string;
  keywords: string[];
}

export type ElementBlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'difference';

export interface BaseElement {
  id: string;
  name: string;
  type: 'text' | 'image' | 'shape' | 'rule' | 'ornament';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  opacity: number; // 0 to 1
  zIndex: number;
  visible: boolean;
  lockedPosition: boolean;
  lockedStyle: boolean;
  lockedContent: boolean;
  groupId?: string;
  experimental?: boolean; // intentional overlap / crop allowed by validation
  blendMode?: ElementBlendMode;
  shadow?: boolean;
}

export interface TextElement extends BaseElement {
  type: 'text';
  role: TypographyRole;
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle?: 'normal' | 'italic';
  lineHeight: number;
  letterSpacing: number; // em
  wordSpacing: number; // px
  align: 'left' | 'center' | 'right' | 'justify';
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  textDecoration: 'none' | 'underline' | 'line-through';
  color: string;
  backgroundColor?: string;
  paddingX?: number;
  paddingY?: number;
  paragraphSpacing?: number;
  columns?: 1 | 2 | 3;
  columnGap?: number;
  copyField?: keyof SlideCopy | 'pageNumber';
}

export interface ImageElement extends BaseElement {
  type: 'image';
  assetId?: string;
  src: string;
  alt: string;
  fit: 'cover' | 'contain' | 'fill';
  mask: ImageMaskType;
  treatment: ImageTreatmentType;
  treatmentIntensity: number; // 0 to 100
  duotoneColorA?: string;
  duotoneColorB?: string;
  brightness: number; // 0 to 200, default 100
  contrast: number; // 0 to 200, default 100
  saturation: number; // 0 to 200, default 100
  cropX: number; // -1 to 1 offset
  cropY: number; // -1 to 1 offset
  cropScale: number; // 1 to 3
  borderColor?: string;
  borderWidth?: number;
  gifPlayback?: 'loop' | 'paused';
  gifSpeed?: number; // 0.5 to 2
}

export type ShapeKind =
  | 'rectangle'
  | 'square'
  | 'circle'
  | 'semi-circle'
  | 'triangle'
  | 'ring'
  | 'pill'
  | 'stripe-block';

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
}

export interface RuleElement extends BaseElement {
  type: 'rule';
  orientation: 'horizontal' | 'vertical';
  stroke: string;
  strokeWidth: number;
  dashed?: boolean;
}

export type OrnamentKind =
  | 'crosshair'
  | 'registration'
  | 'corner-brackets'
  | 'arrow-right'
  | 'arrow-down'
  | 'arrow-up-right'
  | 'index-dots'
  | 'barcode-strip'
  | 'editorial-frame'
  | 'asterisk';

export interface OrnamentElement extends BaseElement {
  type: 'ornament';
  ornament: OrnamentKind;
  color: string;
  strokeWidth: number;
}

export type SceneElement =
  | TextElement
  | ImageElement
  | ShapeElement
  | RuleElement
  | OrnamentElement;

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  code:
    | 'TEXT_OVERFLOW'
    | 'ELEMENT_COLLISION'
    | 'LOW_CONTRAST'
    | 'OUT_OF_CANVAS'
    | 'MICRO_TYPOGRAPHY'
    | 'HIGH_DENSITY'
    | 'MISSING_ASSET'
    | 'INVALID_DIMENSIONS';
  elementId?: string;
  message: string;
  suggestion: string;
}

export interface ValidationReport {
  valid: boolean;
  issues: ValidationIssue[];
  textDensityRatio: number;
  lowestContrastRatio: number;
  recommendSplitSlide: boolean;
}

export interface SlideScene {
  id: string;
  role: SlideRole;
  archetypeId: LayoutArchetypeId;
  layoutVariant?: LayoutVariant;
  alternativeArchetypes: LayoutArchetypeId[];
  seed: number;
  backgroundColor: string;
  background?: SlideBackgroundConfig;
  chromeStyle?: EditorialChromeStyle;
  inverted: boolean;
  locked: boolean;
  copy: SlideCopy;
  assetId?: string;
  secondaryAssetIds?: string[];
  grid: GridConfig;
  texture: TextureType;
  textureIntensity: number; // 0 to 100
  elements: SceneElement[];
  baselineElements?: SceneElement[]; // for Before-and-After comparison
}

export type AssetCategory =
  | 'cafe'
  | 'culture'
  | 'city'
  | 'modern'
  | 'editorial'
  | 'communication'
  | 'society'
  | 'pop'
  | 'colleges'
  | 'retro'
  | 'documentary'
  | 'newspaper'
  | 'study'
  | 'people'
  | 'vintage'
  | 'architecture';

export interface AssetItem {
  id: string;
  name: string;
  kind: 'photo' | 'gif' | 'logo' | 'svg' | 'illustration';
  category?: AssetCategory;
  src: string;
  width?: number;
  height?: number;
  isAnimated?: boolean;
  builtIn?: boolean;
  createdAt: number;
}

export interface ReferenceProfile {
  id: string;
  name: string;
  thumbnailSrc?: string;
  artDirectionSummary: string;
  detectedDesignCount: number;
  layoutArchitecture: string;
  gridStructure: string;
  typographyCharacter: string;
  recommendedHeadlineFont: string;
  recommendedBodyFont: string;
  textAlignment: 'left' | 'center' | 'asymmetric';
  photographicTreatment: ImageTreatmentType;
  geometricStyle: string;
  textureStyle: TextureType;
  decorativeGridRecommended: boolean;
  palette: ColorTokens;
  creativeControls: Partial<CreativeControls>;
  preferredArchetypes: LayoutArchetypeId[];
  createdAt: number;
}

export interface StylePreset {
  id: string;
  name: string;
  tagline: string;
  isCustom?: boolean;
  paletteId: string;
  tokens: ColorTokens;
  primaryFont: string;
  secondaryFont: string;
  technicalFont: string;
  gridType: GridType;
  exportDecorativeGrid: boolean;
  gridColor: string;
  gridOpacity: number;
  texture: TextureType;
  textureIntensity: number;
  imageTreatment: ImageTreatmentType;
  chromeStyle?: EditorialChromeStyle;
  defaultBackgroundMode?: SlideBackgroundMode;
  defaultPhotoArrangement?: SlideBackgroundArrangement;
  defaultScrim?: SlideBackgroundScrim;
  preferredArchetypes: LayoutArchetypeId[];
  creativeControls: CreativeControls;
  invertRhythmPattern: boolean[]; // e.g., [false, false, true, false, false, true]
}

export interface BrandKit {
  id: string;
  name: string;
  tokens: ColorTokens;
  typography: TypographySystem;
  logoAssetId?: string;
  handleText?: string;
}

export interface CarouselProject {
  id: string;
  name: string;
  updatedAt: number;
  createdAt: number;
  rawCopy: string;
  copyMode: 'auto' | 'manual' | 'structured';
  preserveOriginalCopy: boolean;
  autoDetermineSlideCount: boolean;
  targetSlideCount: number;
  activeStylePresetId: string;
  activeReferenceId?: string;
  paletteId: string;
  colorHarmonyMode: ColorHarmonyMode;
  tokens: ColorTokens;
  typography: TypographySystem;
  creativeControls: CreativeControls;
  globalGrid: GridConfig;
  slides: SlideScene[];
  assets: AssetItem[];
  customFonts: FontDefinition[];
  references: ReferenceProfile[];
  customStyles: StylePreset[];
  brandKit?: BrandKit;
  seriesLabel: string;
  authorHandle: string;
}
