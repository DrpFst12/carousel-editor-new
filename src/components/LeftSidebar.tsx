import React, {useRef, useState} from 'react';
import {
  FileText,
  Layers,
  LayoutGrid,
  Sliders,
  Type as TypeIcon,
  Palette,
  Grid3X3,
  Image as ImageIcon,
  ScanEye,
  Plus,
  Trash2,
  Copy,
  Lock,
  Unlock,
  RefreshCw,
  Upload,
  Scissors,
  Combine,
  ArrowUp,
  ArrowDown,
  Download,
  Film,
  Pause,
  Play,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import {
  AssetCategory,
  AssetItem,
  CarouselProject,
  ColorHarmonyMode,
  ColorTokens,
  CreativeControls,
  CreativeFreedomLevel,
  EditorialChromeStyle,
  FontDefinition,
  GridConfig,
  GridType,
  ImageTreatmentType,
  LayoutArchetypeId,
  LayoutCategory,
  LayoutVariant,
  LeftPanelTab,
  OrnamentKind,
  ReferenceProfile,
  ShapeKind,
  SlideBackgroundArrangement,
  SlideBackgroundConfig,
  SlideBackgroundMode,
  SlideBackgroundScrim,
  SlideCopy,
  SlideGradientDirection,
  SlideRole,
  StylePreset,
  TextureType,
  TypographyRole,
} from '../types/scene';
import {
  COLOR_HARMONY_LABELS,
  extractPaletteFromImage,
  generateHarmonyTokens,
  getContrastRatio,
  hexToHsl,
  hexToRgb,
  PALETTE_PRESETS,
} from '../engine/colorEngine';
import {
  BUILTIN_FONTS,
  FONT_CATEGORY_LABELS,
  INTELLIGENT_FONT_PAIRINGS,
  registerCustomFont,
  TYPOGRAPHY_ROLE_LABELS,
} from '../engine/fontRegistry';
import {LAYOUT_ARCHETYPES} from '../engine/layoutEngine';
import {STYLE_PRESETS} from '../engine/stylePresets';
import {isGifSource} from '../engine/gifEngine';
import {reflowTextForWidth} from '../engine/textMeasure';

interface LeftSidebarProps {
  project: CarouselProject;
  activeTab: LeftPanelTab;
  onTabChange: (tab: LeftPanelTab) => void;
  activeSlideIndex: number;
  isAnalyzingCopy: boolean;
  isAnalyzingRef: boolean;
  isRewriting: boolean;
  copyFeedback: string | null;
  refFeedback: string | null;
  onUpdateProject: (updater: (p: CarouselProject) => CarouselProject, commitHistory?: boolean) => void;
  onAnalyzeAndGenerate: (useAI: boolean) => void;
  onRewriteActiveSlide: () => void;
  onUpdateSlideCopy: (idx: number, patch: Partial<SlideCopy>) => void;
  onSelectSlide: (idx: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (idx: number) => void;
  onDeleteSlide: (idx: number) => void;
  onSplitSlide: (idx: number) => void;
  onMergeWithNext: (idx: number) => void;
  onMoveSlide: (from: number, to: number) => void;
  onToggleSlideLock: (idx: number) => void;
  onChangeSlideRole: (idx: number, role: SlideRole) => void;
  onCopyStyleToAll: (idx: number) => void;
  onApplyArchetype: (idx: number, archetype: LayoutArchetypeId, variant?: LayoutVariant) => void;
  onRegenerateSlide: (idx: number) => void;
  onApplyStylePreset: (preset: StylePreset) => void;
  onSaveCustomStyle: (name: string) => void;
  onApplyPalette: (paletteId: string, tokens: ColorTokens) => void;
  onToggleSlideInvert: (idx: number) => void;
  onAutoFixContrast: () => void;
  onUpdateCreativeControls: (patch: Partial<CreativeControls>, recomposeActive?: boolean) => void;
  onUpdateSlideGrid: (patch: Partial<GridConfig>, applyAll?: boolean) => void;
  onUpdateSlideTexture: (texture: TextureType, intensity: number, applyAll?: boolean) => void;
  onUpdateSlideBackground: (
    patch: Partial<SlideBackgroundConfig>,
    applyAll?: boolean,
    commitHistory?: boolean,
  ) => void;
  onAssignBackgroundPhoto: (asset: AssetItem, applyAll?: boolean) => void;
  onUpdateSlideChrome: (chromeStyle: EditorialChromeStyle, applyAll?: boolean) => void;
  onInsertElement: (
    kind: 'shape' | 'rule' | 'ornament' | 'image',
    payload?: {shape?: ShapeKind; ornament?: OrnamentKind; asset?: AssetItem; orientation?: 'horizontal' | 'vertical'},
  ) => void;
  onAssignSlidePhoto: (asset: AssetItem) => void;
  onUploadAssets: (files: FileList) => void;
  onAnalyzeReferenceFiles: (files: FileList, name: string) => void;
  onApplyReferenceProfile: (profile: ReferenceProfile) => void;
  onDeleteReferenceProfile: (id: string) => void;
}

const RAIL_ITEMS: Array<{id: LeftPanelTab; label: string; icon: React.ComponentType<{className?: string}>}> = [
  {id: 'copy', label: 'Copy', icon: FileText},
  {id: 'slides', label: 'Slides', icon: Layers},
  {id: 'layouts', label: 'Layout', icon: LayoutGrid},
  {id: 'styles', label: 'Style', icon: Sliders},
  {id: 'typography', label: 'Type', icon: TypeIcon},
  {id: 'colors', label: 'Color', icon: Palette},
  {id: 'elements', label: 'Grid', icon: Grid3X3},
  {id: 'assets', label: 'Assets', icon: ImageIcon},
  {id: 'references', label: 'Refs', icon: ScanEye},
];

const CREATIVE_SLIDER_DEFS: Array<{key: keyof Omit<CreativeControls, 'freedomLevel'>; label: string}> = [
  {key: 'minimalism', label: 'Minimalism'},
  {key: 'visualDensity', label: 'Visual Density'},
  {key: 'typographyDominance', label: 'Typography Dominance'},
  {key: 'photographyDominance', label: 'Photography Dominance'},
  {key: 'compositionAsymmetry', label: 'Composition Asymmetry'},
  {key: 'gridRigidity', label: 'Grid Rigidity'},
  {key: 'experimentalTypography', label: 'Experimental Typography'},
  {key: 'negativeSpace', label: 'Negative Space'},
  {key: 'graphicComplexity', label: 'Graphic Complexity'},
  {key: 'accentColorIntensity', label: 'Accent Color Intensity'},
  {key: 'textureIntensity', label: 'Texture Intensity'},
  {key: 'contrast', label: 'Contrast'},
  {key: 'editorialConsistency', label: 'Editorial Consistency'},
  {key: 'referenceInfluence', label: 'Reference Influence'},
  {key: 'layoutDiversity', label: 'Layout Diversity'},
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  project,
  activeTab,
  onTabChange,
  activeSlideIndex,
  isAnalyzingCopy,
  isAnalyzingRef,
  isRewriting,
  copyFeedback,
  refFeedback,
  onUpdateProject,
  onAnalyzeAndGenerate,
  onRewriteActiveSlide,
  onUpdateSlideCopy,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onSplitSlide,
  onMergeWithNext,
  onMoveSlide,
  onToggleSlideLock,
  onChangeSlideRole,
  onCopyStyleToAll,
  onApplyArchetype,
  onRegenerateSlide,
  onApplyStylePreset,
  onSaveCustomStyle,
  onApplyPalette,
  onToggleSlideInvert,
  onAutoFixContrast,
  onUpdateCreativeControls,
  onUpdateSlideGrid,
  onUpdateSlideTexture,
  onUpdateSlideBackground,
  onAssignBackgroundPhoto,
  onUpdateSlideChrome,
  onInsertElement,
  onAssignSlidePhoto,
  onUploadAssets,
  onAnalyzeReferenceFiles,
  onApplyReferenceProfile,
  onDeleteReferenceProfile,
}) => {
  const slide = project.slides[activeSlideIndex] || project.slides[0];
  const [layoutCategoryFilter, setLayoutCategoryFilter] = useState<LayoutCategory | 'all'>('all');
  const [assetCategoryFilter, setAssetCategoryFilter] = useState<AssetCategory | 'all' | 'uploaded'>('all');
  const [assetMediaFilter, setAssetMediaFilter] = useState<'all' | 'photo' | 'gif'>('all');
  const [bgMediaFilter, setBgMediaFilter] = useState<'all' | 'photo' | 'gif'>('all');
  const [customStyleName, setCustomStyleName] = useState('');
  const [selectedTypoRole, setSelectedTypoRole] = useState<TypographyRole>('displayHeadline');
  const [refProfileName, setRefProfileName] = useState('');
  const [fontUploadError, setFontUploadError] = useState<string | null>(null);
  const [applyGridAll, setApplyGridAll] = useState(false);
  const [applyBgAll, setApplyBgAll] = useState(false);
  const [applyTypeColsAll, setApplyTypeColsAll] = useState(false);

  const fontFileInputRef = useRef<HTMLInputElement | null>(null);
  const styleImportInputRef = useRef<HTMLInputElement | null>(null);
  const paletteImgInputRef = useRef<HTMLInputElement | null>(null);
  const assetInputRef = useRef<HTMLInputElement | null>(null);
  const refInputRef = useRef<HTMLInputElement | null>(null);

  const allFonts: FontDefinition[] = [...project.customFonts, ...BUILTIN_FONTS];
  const allStyles: StylePreset[] = [...STYLE_PRESETS, ...project.customStyles];

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFontUploadError(null);
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['ttf', 'otf', 'woff', 'woff2'].includes(ext)) {
      setFontUploadError('Unsupported format. Upload TTF, OTF, WOFF, or WOFF2.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const familyName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9 -]/g, '').trim() || 'Custom Font';
      const newFont: FontDefinition = {
        family: familyName,
        label: `${familyName} (Custom)`,
        category: 'custom',
        weights: [400, 700],
        fallback: 'sans-serif',
        isCustom: true,
        dataUrl,
      };
      const ok = await registerCustomFont(newFont);
      if (!ok) {
        setFontUploadError('Could not load font face. Check that the font file is valid.');
        return;
      }
      onUpdateProject((p) => ({
        ...p,
        customFonts: [newFont, ...p.customFonts.filter((f) => f.family !== familyName)],
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleStyleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as StylePreset;
      if (!parsed.name || !parsed.tokens) return;
      const imported: StylePreset = {
        ...parsed,
        id: `custom-style-${Date.now()}`,
        isCustom: true,
      };
      onUpdateProject((p) => ({
        ...p,
        customStyles: [imported, ...p.customStyles],
      }));
      onApplyStylePreset(imported);
    } catch {
      // invalid JSON ignored safely
    }
    e.target.value = '';
  };

  const handleExportCurrentStyle = () => {
    const current = allStyles.find((s) => s.id === project.activeStylePresetId) || STYLE_PRESETS[0];
    const exportObj: StylePreset = {
      ...current,
      name: `${project.name} Style`,
      tokens: project.tokens,
      primaryFont: project.typography.primaryFamily,
      secondaryFont: project.typography.secondaryFamily,
      technicalFont: project.typography.technicalFamily,
      creativeControls: project.creativeControls,
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${current.id}_style_preset.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExtractPaletteImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const src = String(reader.result || '');
      const tokens = await extractPaletteFromImage(src);
      onApplyPalette('extracted-custom', tokens);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const primaryContrast = getContrastRatio(project.tokens.primaryText, project.tokens.background);
  const accentContrast = getContrastRatio(project.tokens.primaryAccent, project.tokens.background);

  return (
    <aside className="flex h-full bg-[#FAF9F6] border-r border-[#DCD9D0] shrink-0 overflow-hidden">
      {/* Narrow Swiss Icon Rail */}
      <nav
        aria-label="Design studio tools"
        className="w-[60px] bg-[#F2F0EA] border-r border-[#DCD9D0] flex flex-col items-center py-2 gap-1 shrink-0 overflow-y-auto"
      >
        {RAIL_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`w-12 py-2 flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-[#141414] text-white'
                  : 'text-[#55534B] hover:bg-[#E5E2D9] hover:text-[#141414]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Contextual Panel Body */}
      <div className="w-[300px] h-full overflow-y-auto p-4 text-xs flex flex-col gap-4">
        {/* ======================== 1. COPYWRITING ======================== */}
        {activeTab === 'copy' && (
          <>
            <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
              <h2 className="font-studio-display font-bold text-sm tracking-tight">Copywriting Input</h2>
              <span className="font-studio-mono text-[10px] text-[#66635B] tabular-nums">
                {project.rawCopy.trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>

            {/* Input Mode Tabs */}
            <div className="grid grid-cols-3 border border-[#DCD9D0] bg-white">
              {(
                [
                  {id: 'auto', label: 'Automatic'},
                  {id: 'structured', label: 'Structured'},
                  {id: 'manual', label: 'Manual Slide'},
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateProject((p) => ({...p, copyMode: m.id}), false)}
                  className={`py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    project.copyMode === m.id
                      ? 'bg-[#141414] text-white'
                      : 'text-[#55534B] hover:bg-[#F2F0EA]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {project.copyMode !== 'manual' ? (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-medium text-[#4A4842]">
                    {project.copyMode === 'structured'
                      ? 'Structured Manuscript (Slide 1 / Headline: / Body: / Source:)'
                      : 'Raw Draft, Notes, Article, or Thread (ID / EN / Bilingual)'}
                  </label>
                  <textarea
                    value={project.rawCopy}
                    onChange={(e) =>
                      onUpdateProject((p) => ({...p, rawCopy: e.target.value}), false)
                    }
                    rows={10}
                    placeholder="Paste raw copywriting or structured slides here..."
                    className="w-full p-2.5 bg-white border border-[#DCD9D0] focus:border-[#141414] outline-none font-sans text-xs leading-relaxed resize-y"
                  />
                </div>

                {/* Slide Count & Preservation Settings */}
                <div className="space-y-2.5 border-t border-[#DCD9D0] pt-3">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="font-medium text-[#141414]">Preserve Original Copy</span>
                    <input
                      type="checkbox"
                      checked={project.preserveOriginalCopy}
                      onChange={(e) =>
                        onUpdateProject((p) => ({...p, preserveOriginalCopy: e.target.checked}), false)
                      }
                      className="w-4 h-4 accent-[#E63B25]"
                    />
                  </label>
                  <p className="text-[11px] text-[#66635B] leading-snug">
                    Keeps your exact words, numbers, citations, and original language without paraphrasing.
                  </p>

                  <label className="flex items-center justify-between gap-2 cursor-pointer pt-1">
                    <span className="font-medium text-[#141414]">Auto Determine Slide Count</span>
                    <input
                      type="checkbox"
                      checked={project.autoDetermineSlideCount}
                      onChange={(e) =>
                        onUpdateProject((p) => ({...p, autoDetermineSlideCount: e.target.checked}), false)
                      }
                      className="w-4 h-4 accent-[#141414]"
                    />
                  </label>

                  {!project.autoDetermineSlideCount && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#55534B]">Target Slides (2–20)</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={2}
                          max={20}
                          value={project.targetSlideCount}
                          onChange={(e) =>
                            onUpdateProject(
                              (p) => ({...p, targetSlideCount: Number(e.target.value)}),
                              false,
                            )
                          }
                          className="w-24"
                        />
                        <span className="font-studio-mono w-6 text-right font-semibold tabular-nums">
                          {project.targetSlideCount}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isAnalyzingCopy}
                    onClick={() => onAnalyzeAndGenerate(true)}
                    className="w-full py-2.5 px-3 bg-[#E63B25] hover:bg-[#CC311D] text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAnalyzingCopy ? 'Analyzing & Composing...' : 'Analyze with AI & Generate'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isAnalyzingCopy}
                    onClick={() => onAnalyzeAndGenerate(false)}
                    className="w-full py-2 px-3 bg-white border border-[#141414] hover:bg-[#141414] hover:text-white text-[#141414] font-medium text-xs transition-colors"
                  >
                    Generate Instantly (Local Engine)
                  </button>
                </div>

                {copyFeedback && (
                  <div className="p-2.5 bg-[#FFF4E5] border border-[#E6B87A] text-[#5C3A0D] text-[11px] leading-snug flex gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{copyFeedback}</span>
                  </div>
                )}
              </>
            ) : (
              /* Manual Slide Copy Editor */
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-studio-mono text-[#66635B]">
                  <span>EDITING SLIDE {String(activeSlideIndex + 1).padStart(2, '0')}</span>
                  <span>{slide.role.toUpperCase()}</span>
                </div>

                {(
                  [
                    {field: 'kicker', label: 'Kicker / Series Tag', rows: 1},
                    {field: 'headline', label: 'Headline', rows: 2},
                    {field: 'subheadline', label: 'Subheadline', rows: 2},
                    {field: 'body', label: 'Body Copy', rows: 5},
                    {field: 'highlightNumber', label: 'Highlight Number / Stat', rows: 1},
                    {field: 'quoteAuthor', label: 'Quote Attribution', rows: 1},
                    {field: 'source', label: 'Source / Citation', rows: 1},
                    {field: 'cta', label: 'Call To Action', rows: 1},
                  ] as Array<{field: keyof SlideCopy; label: string; rows: number}>
                ).map(({field, label, rows}) => (
                  <div key={field} className="space-y-1">
                    <label className="text-[11px] font-medium text-[#4A4842]">{label}</label>
                    {rows === 1 ? (
                      <input
                        type="text"
                        value={String(slide.copy[field] || '')}
                        onChange={(e) => onUpdateSlideCopy(activeSlideIndex, {[field]: e.target.value})}
                        className="w-full px-2 py-1.5 bg-white border border-[#DCD9D0] focus:border-[#141414] outline-none text-xs"
                      />
                    ) : (
                      <textarea
                        rows={rows}
                        value={String(slide.copy[field] || '')}
                        onChange={(e) => onUpdateSlideCopy(activeSlideIndex, {[field]: e.target.value})}
                        className="w-full p-2 bg-white border border-[#DCD9D0] focus:border-[#141414] outline-none text-xs leading-snug"
                      />
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  disabled={isRewriting}
                  onClick={onRewriteActiveSlide}
                  className="w-full py-2 px-3 bg-white border border-[#141414] hover:bg-[#141414] hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isRewriting ? 'Rewriting...' : 'Optional AI Rewrite (This Slide)'}</span>
                </button>
              </div>
            )}

            {/* Series Identity */}
            <div className="border-t border-[#DCD9D0] pt-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#4A4842]">Publication Colophon</div>
              <input
                type="text"
                value={project.seriesLabel}
                onChange={(e) => onUpdateProject((p) => ({...p, seriesLabel: e.target.value}), false)}
                placeholder="Series label (e.g. NGAWISM)"
                className="w-full px-2 py-1.5 bg-white border border-[#DCD9D0] text-xs"
              />
              <input
                type="text"
                value={project.authorHandle}
                onChange={(e) => onUpdateProject((p) => ({...p, authorHandle: e.target.value}), false)}
                placeholder="Author handle (e.g. @andkeditorial)"
                className="w-full px-2 py-1.5 bg-white border border-[#DCD9D0] text-xs"
              />
            </div>
          </>
        )}

        {/* ======================== 2. SLIDES ======================== */}
        {activeTab === 'slides' && (
          <>
            <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
              <h2 className="font-studio-display font-bold text-sm tracking-tight">Slide Architecture</h2>
              <span className="font-studio-mono text-[11px] tabular-nums">
                {project.slides.length} / 20
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={project.slides.length >= 20}
                onClick={onAddSlide}
                className="py-2 px-2.5 bg-[#141414] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 hover:bg-[#2E2E2E] disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Slide</span>
              </button>
              <button
                type="button"
                disabled={project.slides.length >= 20}
                onClick={() => onDuplicateSlide(activeSlideIndex)}
                className="py-2 px-2.5 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[11px] font-medium flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                disabled={project.slides.length >= 20}
                onClick={() => onSplitSlide(activeSlideIndex)}
                className="py-1.5 px-2 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[11px] flex items-center justify-center gap-1"
              >
                <Scissors className="w-3 h-3" />
                <span>Split Slide</span>
              </button>
              <button
                type="button"
                disabled={activeSlideIndex >= project.slides.length - 1 || project.slides.length <= 2}
                onClick={() => onMergeWithNext(activeSlideIndex)}
                className="py-1.5 px-2 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[11px] flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <Combine className="w-3 h-3" />
                <span>Merge Next</span>
              </button>
            </div>

            {/* Active Slide Role & Style Propagation */}
            <div className="p-2.5 bg-white border border-[#DCD9D0] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-studio-mono text-[11px] font-semibold">
                  ACTIVE SLIDE {String(activeSlideIndex + 1).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleSlideLock(activeSlideIndex)}
                  className={`flex items-center gap-1 px-2 py-0.5 text-[10px] border ${
                    slide.locked
                      ? 'bg-[#E63B25] text-white border-[#E63B25]'
                      : 'border-[#DCD9D0] text-[#55534B]'
                  }`}
                >
                  {slide.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                  <span>{slide.locked ? 'Locked' : 'Unlocked'}</span>
                </button>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] text-[#66635B]">Narrative Role</span>
                <select
                  value={slide.role}
                  onChange={(e) => onChangeSlideRole(activeSlideIndex, e.target.value as SlideRole)}
                  className="w-full px-2 py-1.5 bg-[#FAF9F6] border border-[#DCD9D0] text-xs"
                >
                  {(
                    [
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
                    ] as SlideRole[]
                  ).map((r) => (
                    <option key={r} value={r}>
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => onCopyStyleToAll(activeSlideIndex)}
                className="w-full py-1.5 bg-[#F2F0EA] hover:bg-[#141414] hover:text-white text-[11px] font-medium transition-colors"
              >
                Copy Slide Grid & Texture to All Slides
              </button>
            </div>

            {/* Slide Sequence List */}
            <div className="space-y-1.5">
              {project.slides.map((s, idx) => (
                <div
                  key={s.id}
                  onClick={() => onSelectSlide(idx)}
                  className={`p-2 border cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                    idx === activeSlideIndex
                      ? 'bg-white border-[#E63B25]'
                      : 'bg-[#FAF9F6] border-[#DCD9D0] hover:border-[#141414]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-studio-mono text-[10px] text-[#66635B]">
                      <span className="font-bold text-[#141414]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>·</span>
                      <span>{s.role.toUpperCase()}</span>
                      {s.locked && <Lock className="w-2.5 h-2.5 text-[#E63B25]" />}
                    </div>
                    <div className="truncate text-xs font-medium text-[#141414] mt-0.5">
                      {s.copy.headline || 'Untitled'}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveSlide(idx, idx - 1)}
                      className="p-1 hover:bg-[#EAE8E1] disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === project.slides.length - 1}
                      onClick={() => onMoveSlide(idx, idx + 1)}
                      className="p-1 hover:bg-[#EAE8E1] disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={project.slides.length <= 2}
                      onClick={() => onDeleteSlide(idx)}
                      className="p-1 hover:bg-[#FDECEC] hover:text-[#C62828] disabled:opacity-30"
                      title="Delete slide"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ======================== 3. LAYOUTS ======================== */}
        {activeTab === 'layouts' && (
          <>
            <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
              <h2 className="font-studio-display font-bold text-sm tracking-tight">
                Editorial Layouts ({LAYOUT_ARCHETYPES.length})
              </h2>
              <button
                type="button"
                onClick={() => onRegenerateSlide(activeSlideIndex)}
                className="flex items-center gap-1 px-2 py-1 bg-[#141414] text-white text-[10px] font-medium hover:bg-[#E63B25] transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Seed Variation</span>
              </button>
            </div>

            {/* Active Layout Proportion Sub-Options (A / B) */}
            {(() => {
              const activeMeta = LAYOUT_ARCHETYPES.find((a) => a.id === slide.archetypeId);
              if (!activeMeta) return null;
              const currentVar = slide.layoutVariant || 'a';
              return (
                <div className="p-2.5 bg-[#141414] text-white space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-studio-mono text-[9px] uppercase tracking-wider text-[#E4B343]">
                      Active Architecture
                    </span>
                    <span className="font-studio-mono text-[9px] text-white/60 uppercase">
                      {activeMeta.category}
                    </span>
                  </div>
                  <div className="text-xs font-semibold">{activeMeta.name}</div>
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {activeMeta.variants.map((v) => {
                      const isVarActive = currentVar === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => onApplyArchetype(activeSlideIndex, activeMeta.id, v.id)}
                          className={`p-1.5 text-left border transition-colors ${
                            isVarActive
                              ? 'bg-[#E63B25] border-[#E63B25] text-white'
                              : 'bg-[#222222] border-white/15 text-white/80 hover:border-white/50'
                          }`}
                        >
                          <div className="flex items-center justify-between font-studio-mono text-[9px]">
                            <span className="font-bold">VAR {v.id.toUpperCase()}</span>
                            <span className="opacity-80">{v.ratio}</span>
                          </div>
                          <div className="text-[10px] font-medium leading-tight mt-0.5 truncate">
                            {v.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Recommended Alternatives for Active Slide */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#4A4842]">
                Recommended for Slide {String(activeSlideIndex + 1).padStart(2, '0')} ({slide.role})
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {[slide.archetypeId, ...slide.alternativeArchetypes]
                  .filter((aid, idx, arr) => arr.indexOf(aid) === idx)
                  .map((aid) => {
                    const meta = LAYOUT_ARCHETYPES.find((a) => a.id === aid);
                    if (!meta) return null;
                    const active = slide.archetypeId === aid;
                    const activeVar = active ? slide.layoutVariant || 'a' : null;
                    return (
                      <div
                        key={aid}
                        className={`p-2 border transition-colors ${
                          active
                            ? 'bg-[#FFF5F3] border-[#E63B25]'
                            : 'bg-white border-[#DCD9D0] hover:border-[#141414]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onApplyArchetype(activeSlideIndex, aid, active ? activeVar || 'a' : 'a')}
                          className="w-full text-left"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-xs text-[#141414]">{meta.name}</span>
                            <span className="font-studio-mono text-[9px] uppercase text-[#7A776E]">
                              {meta.category}
                            </span>
                          </div>
                          <div className="text-[10px] mt-0.5 leading-snug text-[#66635B]">
                            {meta.description}
                          </div>
                        </button>
                        <div className="grid grid-cols-2 gap-1 mt-1.5 pt-1.5 border-t border-black/10">
                          {meta.variants.map((v) => {
                            const isSubActive = active && activeVar === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => onApplyArchetype(activeSlideIndex, meta.id, v.id)}
                                className={`px-1.5 py-1 text-left border transition-colors ${
                                  isSubActive
                                    ? 'bg-[#141414] text-white border-[#141414]'
                                    : 'bg-[#FAF9F6] text-[#3C3A34] border-[#DCD9D0] hover:border-[#141414]'
                                }`}
                              >
                                <div className="flex items-center justify-between font-studio-mono text-[8px]">
                                  <span className="font-bold">{v.id.toUpperCase()}</span>
                                  <span>{v.ratio}</span>
                                </div>
                                <div className="text-[9px] truncate">{v.label}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Category Browser */}
            <div className="border-t border-[#DCD9D0] pt-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#4A4842]">
                All {LAYOUT_ARCHETYPES.length} Editorial Archetypes (×2 Proportions)
              </div>
              <div className="flex flex-wrap gap-1">
                {(['all', 'photography', 'typography', 'editorial', 'data'] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLayoutCategoryFilter(cat)}
                      className={`px-2 py-1 text-[10px] border capitalize ${
                        layoutCategoryFilter === cat
                          ? 'bg-[#141414] text-white border-[#141414]'
                          : 'bg-white border-[#DCD9D0] text-[#55534B]'
                      }`}
                    >
                      {cat}
                    </button>
                  ),
                )}
              </div>

              <div className="space-y-1.5">
                {LAYOUT_ARCHETYPES.filter(
                  (a) => layoutCategoryFilter === 'all' || a.category === layoutCategoryFilter,
                ).map((meta) => {
                  const active = slide.archetypeId === meta.id;
                  const activeVar = active ? slide.layoutVariant || 'a' : null;
                  return (
                    <div
                      key={meta.id}
                      className={`w-full p-2 border transition-colors ${
                        active
                          ? 'bg-[#FFF5F3] border-[#E63B25]'
                          : 'bg-white border-[#DCD9D0] hover:border-[#141414]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onApplyArchetype(activeSlideIndex, meta.id, active ? activeVar || 'a' : 'a')}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[11px] text-[#141414]">{meta.name}</span>
                          {meta.needsImage && (
                            <span className="font-studio-mono text-[9px] text-[#7A776E]">PHOTO</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#66635B] mt-0.5 leading-snug">
                          {meta.description}
                        </div>
                      </button>
                      <div className="grid grid-cols-2 gap-1 mt-1.5 pt-1.5 border-t border-black/10">
                        {meta.variants.map((v) => {
                          const isSubActive = active && activeVar === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => onApplyArchetype(activeSlideIndex, meta.id, v.id)}
                              className={`px-1.5 py-1 text-left border transition-colors ${
                                isSubActive
                                  ? 'bg-[#141414] text-white border-[#141414]'
                                  : 'bg-[#FAF9F6] text-[#3C3A34] border-[#DCD9D0] hover:border-[#141414]'
                              }`}
                            >
                              <div className="flex items-center justify-between font-studio-mono text-[8px]">
                                <span className="font-bold">{v.id.toUpperCase()}</span>
                                <span>{v.ratio}</span>
                              </div>
                              <div className="text-[9px] truncate">{v.label}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* ======================== 4. STYLES & CREATIVE CONTROLS ======================== */}
        {activeTab === 'styles' && (
          <>
            <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
              <h2 className="font-studio-display font-bold text-sm tracking-tight">Art Direction & Sliders</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleExportCurrentStyle}
                  title="Export active style JSON"
                  className="p-1 border border-[#DCD9D0] bg-white hover:border-[#141414]"
                >
                  <Download className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => styleImportInputRef.current?.click()}
                  title="Import style JSON"
                  className="p-1 border border-[#DCD9D0] bg-white hover:border-[#141414]"
                >
                  <Upload className="w-3 h-3" />
                </button>
                <input
                  ref={styleImportInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleStyleImport}
                  className="hidden"
                />
              </div>
            </div>

            {/* 12 Art Direction Presets + Custom */}
            <div className="space-y-1.5">
              {allStyles.map((preset) => {
                const active = project.activeStylePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyStylePreset(preset)}
                    className={`w-full p-2.5 text-left border transition-colors ${
                      active
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'bg-white border-[#DCD9D0] hover:border-[#141414]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs">{preset.name}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {[
                          preset.tokens.background,
                          preset.tokens.primaryText,
                          preset.tokens.primaryAccent,
                        ].map((hex, i) => (
                          <span
                            key={i}
                            style={{backgroundColor: hex}}
                            className="w-3 h-3 border border-black/20"
                          />
                        ))}
                      </div>
                    </div>
                    <div className={`text-[10px] mt-1 leading-snug ${active ? 'text-white/75' : 'text-[#66635B]'}`}>
                      {preset.tagline}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Save Custom Style */}
            <div className="flex gap-1.5 border-t border-[#DCD9D0] pt-3">
              <input
                type="text"
                value={customStyleName}
                onChange={(e) => setCustomStyleName(e.target.value)}
                placeholder="Save current as custom style..."
                className="flex-1 px-2 py-1.5 bg-white border border-[#DCD9D0] text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!customStyleName.trim()) return;
                  onSaveCustomStyle(customStyleName.trim());
                  setCustomStyleName('');
                }}
                className="px-2.5 py-1.5 bg-[#141414] text-white text-[11px] font-medium"
              >
                Save
              </button>
            </div>

            {/* Editorial Header & Footer Chrome Grammar */}
            <div className="border-t border-[#DCD9D0] pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#4A4842]">Header / Footer Chrome</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlideChrome(slide.chromeStyle || 'swiss-rule', true)
                  }
                  className="text-[10px] underline text-[#55534B] hover:text-[#141414]"
                >
                  Apply to All
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    {id: 'swiss-rule', label: 'Swiss Rule'},
                    {id: 'magazine-masthead', label: 'Masthead'},
                    {id: 'minimal-bare', label: 'Minimal Bare'},
                    {id: 'archival-stamp', label: 'Archival Stamp'},
                    {id: 'cinema-frame', label: 'Cinema Reel'},
                  ] as Array<{id: EditorialChromeStyle; label: string}>
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onUpdateSlideChrome(ch.id, false)}
                    className={`py-1.5 px-2 text-[10px] border text-left transition-colors ${
                      (slide.chromeStyle || 'swiss-rule') === ch.id
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'bg-white border-[#DCD9D0] text-[#4A4842] hover:border-[#141414]'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Creative Freedom Level */}
            <div className="border-t border-[#DCD9D0] pt-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#4A4842]">Creative Freedom Level</div>
              <div className="grid grid-cols-3 border border-[#DCD9D0] bg-white">
                {(
                  [
                    {id: 'strict', label: 'Strict'},
                    {id: 'balanced', label: 'Balanced'},
                    {id: 'avant-garde', label: 'Avant-Garde'},
                  ] as Array<{id: CreativeFreedomLevel; label: string}>
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onUpdateCreativeControls({freedomLevel: lvl.id}, true)}
                    className={`py-1.5 text-[10px] font-medium ${
                      project.creativeControls.freedomLevel === lvl.id
                        ? 'bg-[#E63B25] text-white'
                        : 'text-[#55534B] hover:bg-[#F2F0EA]'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 15 Real-Time Creative Control Sliders (0-100) */}
            <div className="border-t border-[#DCD9D0] pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#4A4842]">
                  Creative Controls (0–100)
                </span>
                <span className="font-studio-mono text-[10px] text-[#7A776E]">LIVE</span>
              </div>
              {CREATIVE_SLIDER_DEFS.map(({key, label}) => {
                const val = project.creativeControls[key];
                return (
                  <div key={key} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#3C3A34]">{label}</span>
                      <span className="font-studio-mono text-[10px] tabular-nums text-[#66635B]">
                        {val}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={val}
                      onChange={(e) =>
                        onUpdateCreativeControls({[key]: Number(e.target.value)}, true)
                      }
                      className="w-full h-1.5 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ======================== 5. TYPOGRAPHY ======================== */}
        {activeTab === 'typography' && (
          <>
            <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
              <h2 className="font-studio-display font-bold text-sm tracking-tight">Typography System</h2>
              <button
                type="button"
                onClick={() => fontFileInputRef.current?.click()}
                className="flex items-center gap-1 px-2 py-1 bg-[#141414] text-white text-[10px] font-medium"
              >
                <Upload className="w-3 h-3" />
                <span>Upload Font</span>
              </button>
              <input
                ref={fontFileInputRef}
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                onChange={handleFontUpload}
                className="hidden"
              />
            </div>

            {fontUploadError && (
              <div className="p-2 bg-[#FDECEC] border border-[#E59898] text-[#8E1C1C] text-[11px]">
                {fontUploadError}
              </div>
            )}

            {/* Text Columns Switcher (1 Column / 2 Columns) */}
            {(() => {
              const primaryBodyEl =
                slide.elements.find((e) => e.type === 'text' && e.role === 'body') ||
                slide.elements.find(
                  (e) =>
                    e.type === 'text' &&
                    (e.role === 'subheadline' || e.role === 'primaryHeadline' || e.role === 'displayHeadline'),
                );
              const activeCols: 1 | 2 =
                primaryBodyEl?.type === 'text' && primaryBodyEl.columns === 2
                  ? 2
                  : project.typography.roles.body.columns === 2 && applyTypeColsAll
                    ? 2
                    : 1;

              const handleSetTextColumns = (cols: 1 | 2) => {
                onUpdateProject((p) => {
                  const nextRoles = applyTypeColsAll
                    ? {
                        ...p.typography.roles,
                        body: {...p.typography.roles.body, columns: cols},
                      }
                    : p.typography.roles;

                  return {
                    ...p,
                    typography: {
                      ...p.typography,
                      roles: nextRoles,
                    },
                    slides: p.slides.map((s, sIdx) => {
                      if (!applyTypeColsAll && sIdx !== activeSlideIndex) return s;
                      const hasBody = s.elements.some((el) => el.type === 'text' && el.role === 'body');
                      return {
                        ...s,
                        elements: s.elements.map((el) => {
                          if (el.type !== 'text' || el.lockedStyle) return el;
                          const isTarget = hasBody
                            ? el.role === 'body'
                            : el.role === 'subheadline' || el.role === 'primaryHeadline' || el.role === 'displayHeadline';
                          if (!isTarget) return el;
                          const nextEl = {
                            ...el,
                            columns: cols,
                            columnGap: el.columnGap ?? 28,
                          };
                          const reflowed = reflowTextForWidth(nextEl, el.width, p.customFonts);
                          return {
                            ...nextEl,
                            height: reflowed.height,
                          };
                        }),
                      };
                    }),
                  };
                });
              };

              return (
                <div className="p-2.5 bg-white border border-[#DCD9D0] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#141414]">Text Columns</span>
                    <label className="flex items-center gap-1 text-[10px] text-[#55534B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyTypeColsAll}
                        onChange={(e) => setApplyTypeColsAll(e.target.checked)}
                      />
                      <span>All slides</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([1, 2] as const).map((cols) => {
                      const active = activeCols === cols;
                      return (
                        <button
                          key={cols}
                          type="button"
                          onClick={() => handleSetTextColumns(cols)}
                          className={`py-2 px-2.5 border text-[11px] font-medium flex items-center justify-center gap-2 transition-colors ${
                            active
                              ? 'bg-[#141414] text-white border-[#141414]'
                              : 'bg-[#FAF9F6] text-[#3C3A34] border-[#DCD9D0] hover:border-[#141414]'
                          }`}
                        >
                          <span className="flex gap-0.5 items-center" aria-hidden="true">
                            {cols === 1 ? (
                              <span className="w-3.5 h-3 border border-current" />
                            ) : (
                              <>
                                <span className="w-1.5 h-3 border border-current" />
                                <span className="w-1.5 h-3 border border-current" />
                              </>
                            )}
                          </span>
                          <span>{cols === 1 ? '1 Column' : '2 Columns'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Intelligent Font Pairing Recommendations */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#4A4842]">
                Intelligent Font Pairings
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {INTELLIGENT_FONT_PAIRINGS.map((pair) => {
                  const active =
                    project.typography.primaryFamily === pair.primaryFamily &&
                    project.typography.secondaryFamily === pair.secondaryFamily;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      onClick={() => {
                        onUpdateProject((p) => {
                          const roles = {...p.typography.roles};
                          (['displayHeadline', 'primaryHeadline', 'secondaryHeadline', 'pullQuote', 'numericalHighlight'] as TypographyRole[]).forEach(
                            (r) => {
                              roles[r] = {...roles[r], fontFamily: pair.primaryFamily};
                            },
                          );
                          (['subheadline', 'body', 'caption'] as TypographyRole[]).forEach((r) => {
                            roles[r] = {...roles[r], fontFamily: pair.secondaryFamily};
                          });
                          (['footnote', 'metadata', 'pageNumber'] as TypographyRole[]).forEach((r) => {
                            roles[r] = {...roles[r], fontFamily: pair.technicalFamily};
                          });
                          return {
                            ...p,
                            typography: {
                              ...p.typography,
                              primaryFamily: pair.primaryFamily,
                              secondaryFamily: pair.secondaryFamily,
                              technicalFamily: pair.technicalFamily,
                              roles,
                            },
                            slides: p.slides.map((s) => ({
                              ...s,
                              elements: s.elements.map((el) => {
                                if (el.type !== 'text' || el.lockedStyle) return el;
                                return {
                                  ...el,
                                  fontFamily: roles[el.role]?.fontFamily || el.fontFamily,
                                };
                              }),
                            })),
                          };
                        });
                      }}
                      className={`p-2 text-left border transition-colors ${
                        active
                          ? 'bg-[#141414] text-white border-[#141414]'
                          : 'bg-white border-[#DCD9D0] hover:border-[#141414]'
                      }`}
                    >
                      <div className="font-semibold text-xs">{pair.name}</div>
                      <div className={`font-studio-mono text-[10px] mt-0.5 ${active ? 'text-white/80' : 'text-[#55534B]'}`}>
                        {pair.primaryFamily} + {pair.secondaryFamily}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Per-Role Typography Controls */}
            <div className="border-t border-[#DCD9D0] pt-3 space-y-2.5">
              <div className="text-[11px] font-semibold text-[#4A4842]">Role Typography Rules</div>
              <select
                value={selectedTypoRole}
                onChange={(e) => setSelectedTypoRole(e.target.value as TypographyRole)}
                className="w-full px-2 py-1.5 bg-white border border-[#DCD9D0] text-xs font-medium"
              >
                {(Object.keys(TYPOGRAPHY_ROLE_LABELS) as TypographyRole[]).map((role) => (
                  <option key={role} value={role}>
                    {TYPOGRAPHY_ROLE_LABELS[role]}
                  </option>
                ))}
              </select>

              {(() => {
                const rc = project.typography.roles[selectedTypoRole];
                const applyRolePatch = (patch: Partial<typeof rc>) => {
                  onUpdateProject((p) => {
                    const updatedRole = {...p.typography.roles[selectedTypoRole], ...patch};
                    return {
                      ...p,
                      typography: {
                        ...p.typography,
                        roles: {...p.typography.roles, [selectedTypoRole]: updatedRole},
                      },
                      slides: p.slides.map((s) => ({
                        ...s,
                        elements: s.elements.map((el) => {
                          if (el.type !== 'text' || el.role !== selectedTypoRole || el.lockedStyle)
                            return el;
                          const hasColumnsPatch = 'columns' in patch;
                          const updatedEl = {
                            ...el,
                            fontFamily: updatedRole.fontFamily,
                            fontWeight: updatedRole.fontWeight,
                            letterSpacing: updatedRole.letterSpacing,
                            lineHeight: updatedRole.lineHeight,
                            textTransform: updatedRole.textTransform,
                            ...(hasColumnsPatch || updatedRole.columns !== undefined
                              ? {
                                  columns: updatedRole.columns ?? 1,
                                  columnGap: el.columnGap ?? 28,
                                }
                              : {}),
                          };
                          if (hasColumnsPatch) {
                            const reflowed = reflowTextForWidth(updatedEl, updatedEl.width, p.customFonts);
                            return {...updatedEl, height: reflowed.height};
                          }
                          return updatedEl;
                        }),
                      })),
                    };
                  });
                };

                return (
                  <div className="space-y-2 p-2.5 bg-white border border-[#DCD9D0]">
                    <label className="block space-y-1">
                      <span className="text-[10px] text-[#66635B]">Font Family</span>
                      <select
                        value={rc.fontFamily}
                        onChange={(e) => applyRolePatch({fontFamily: e.target.value})}
                        className="w-full px-2 py-1 bg-[#FAF9F6] border border-[#DCD9D0] text-xs"
                      >
                        {(['custom', 'swiss-grotesk', 'condensed-display', 'editorial-serif', 'monospace'] as const).map(
                          (cat) => {
                            const items = allFonts.filter((f) => f.category === cat);
                            if (!items.length) return null;
                            return (
                              <optgroup key={cat} label={FONT_CATEGORY_LABELS[cat]}>
                                {items.map((f) => (
                                  <option key={f.family} value={f.family}>
                                    {f.label}
                                  </option>
                                ))}
                              </optgroup>
                            );
                          },
                        )}
                      </select>
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-[10px] text-[#66635B]">Weight</span>
                        <select
                          value={rc.fontWeight}
                          onChange={(e) => applyRolePatch({fontWeight: Number(e.target.value)})}
                          className="w-full px-2 py-1 bg-[#FAF9F6] border border-[#DCD9D0] text-xs font-studio-mono"
                        >
                          {[400, 500, 600, 700, 800].map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[10px] text-[#66635B]">Case</span>
                        <select
                          value={rc.textTransform}
                          onChange={(e) =>
                            applyRolePatch({
                              textTransform: e.target.value as typeof rc.textTransform,
                            })
                          }
                          className="w-full px-2 py-1 bg-[#FAF9F6] border border-[#DCD9D0] text-xs"
                        >
                          <option value="none">Normal</option>
                          <option value="uppercase">UPPERCASE</option>
                          <option value="lowercase">lowercase</option>
                          <option value="capitalize">Title Case</option>
                        </select>
                      </label>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-[#66635B]">Role Text Columns</span>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            {val: undefined, label: 'Auto'},
                            {val: 1, label: '1 Col'},
                            {val: 2, label: '2 Col'},
                          ] as Array<{val: 1 | 2 | undefined; label: string}>
                        ).map((opt) => {
                          const isSelected = (rc.columns ?? undefined) === opt.val;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => applyRolePatch({columns: opt.val})}
                              className={`py-1 text-[10px] border transition-colors ${
                                isSelected
                                  ? 'bg-[#141414] text-white border-[#141414]'
                                  : 'bg-[#FAF9F6] text-[#4A4842] border-[#DCD9D0] hover:border-[#141414]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-[#66635B]">Tracking</span>
                        <span className="font-studio-mono">{rc.letterSpacing.toFixed(3)}em</span>
                      </div>
                      <input
                        type="range"
                        min={-0.08}
                        max={0.2}
                        step={0.005}
                        value={rc.letterSpacing}
                        onChange={(e) => applyRolePatch({letterSpacing: Number(e.target.value)})}
                        className="w-full"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-[#66635B]">Leading</span>
                        <span className="font-studio-mono">{rc.lineHeight.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0.85}
                        max={2.0}
                        step={0.02}
                        value={rc.lineHeight}
                        onChange={(e) => applyRolePatch({lineHeight: Number(e.target.value)})}
                        className="w-full"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          </>
        )}

        {/* ======================== 6. COLORS & BACKGROUND STUDIO ======================== */}
        {activeTab === 'colors' && (
          <>
            <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
              <h2 className="font-studio-display font-bold text-sm tracking-tight">Color & Background</h2>
              <button
                type="button"
                onClick={() => paletteImgInputRef.current?.click()}
                className="flex items-center gap-1 px-2 py-1 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[10px]"
              >
                <Upload className="w-3 h-3" />
                <span>From Image</span>
              </button>
              <input
                ref={paletteImgInputRef}
                type="file"
                accept="image/*"
                onChange={handleExtractPaletteImage}
                className="hidden"
              />
            </div>

            {/* Slide Background Studio (Solid / Gradient / Photo & GIF Backdrop + Arrangements + Scrims) */}
            {(() => {
              const bgMode: SlideBackgroundMode = slide.background?.mode || 'solid';
              const bgCfg: Partial<SlideBackgroundConfig> = slide.background || {};
              const isGifBg = isGifSource(bgCfg.photoSrc);
              const filteredBgPool = project.assets.filter((asset) => {
                const isGifAsset = asset.kind === 'gif' || isGifSource(asset.src);
                if (bgMediaFilter === 'gif') return isGifAsset;
                if (bgMediaFilter === 'photo') return !isGifAsset;
                return true;
              });
              const previewThumbs = filteredBgPool.slice(0, 18);

              return (
                <div className="p-2.5 bg-white border border-[#DCD9D0] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#141414]">Slide Background Studio</span>
                    <label className="flex items-center gap-1 text-[10px] text-[#55534B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyBgAll}
                        onChange={(e) => setApplyBgAll(e.target.checked)}
                      />
                      <span>All slides</span>
                    </label>
                  </div>

                  {/* Mode Switcher */}
                  <div className="grid grid-cols-3 border border-[#DCD9D0] bg-[#FAF9F6]">
                    {(
                      [
                        {id: 'solid', label: 'Solid Color'},
                        {id: 'gradient', label: 'Gradient'},
                        {id: 'photo', label: 'Photo / GIF'},
                      ] as Array<{id: SlideBackgroundMode; label: string}>
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onUpdateSlideBackground({mode: m.id}, applyBgAll)}
                        className={`py-1.5 text-[10px] font-medium whitespace-nowrap ${
                          bgMode === m.id
                            ? 'bg-[#141414] text-white'
                            : 'text-[#55534B] hover:bg-[#EAE8E1]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {bgMode === 'gradient' && (
                    <div className="space-y-2 pt-1 border-t border-[#ECE9E0]">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className="text-[10px] text-[#66635B]">Start Color</span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={bgCfg.gradientColorA || project.tokens.background}
                              onChange={(e) =>
                                onUpdateSlideBackground(
                                  {mode: 'gradient', gradientColorA: e.target.value.toUpperCase()},
                                  applyBgAll,
                                )
                              }
                              className="w-6 h-6 border border-black/15 cursor-pointer"
                            />
                            <span className="font-studio-mono text-[9px] text-[#66635B]">
                              {bgCfg.gradientColorA || project.tokens.background}
                            </span>
                          </div>
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] text-[#66635B]">End Color</span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={bgCfg.gradientColorB || project.tokens.surface}
                              onChange={(e) =>
                                onUpdateSlideBackground(
                                  {mode: 'gradient', gradientColorB: e.target.value.toUpperCase()},
                                  applyBgAll,
                                )
                              }
                              className="w-6 h-6 border border-black/15 cursor-pointer"
                            />
                            <span className="font-studio-mono text-[9px] text-[#66635B]">
                              {bgCfg.gradientColorB || project.tokens.surface}
                            </span>
                          </div>
                        </label>
                      </div>
                      <label className="block space-y-1">
                        <span className="text-[10px] text-[#66635B]">Direction</span>
                        <select
                          value={bgCfg.gradientDirection || 'vertical'}
                          onChange={(e) =>
                            onUpdateSlideBackground(
                              {mode: 'gradient', gradientDirection: e.target.value as SlideGradientDirection},
                              applyBgAll,
                            )
                          }
                          className="w-full px-2 py-1 bg-[#FAF9F6] border border-[#DCD9D0] text-[11px]"
                        >
                          <option value="vertical">Vertical Top → Bottom</option>
                          <option value="horizontal">Horizontal Left → Right</option>
                          <option value="diagonal">Editorial Diagonal</option>
                          <option value="radial">Radial Spotlight</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {bgMode === 'photo' && (
                    <div className="space-y-2.5 pt-1 border-t border-[#ECE9E0]">
                      {/* Quick Photo / GIF Backdrop Picker Strip */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-[#66635B]">Quick Photo / GIF Backdrop</span>
                          <button
                            type="button"
                            onClick={() => {
                              setAssetMediaFilter(bgMediaFilter);
                              onTabChange('assets');
                            }}
                            className="text-[10px] font-medium text-[#E63B25] hover:underline"
                          >
                            Browse All {project.assets.length} →
                          </button>
                        </div>

                        <div className="grid grid-cols-3 border border-[#DCD9D0] bg-[#FAF9F6]">
                          {(
                            [
                              {id: 'all', label: 'All'},
                              {id: 'photo', label: 'Photos'},
                              {id: 'gif', label: 'GIF Videos'},
                            ] as const
                          ).map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setBgMediaFilter(f.id)}
                              className={`py-1 text-[9px] font-medium ${
                                bgMediaFilter === f.id
                                  ? 'bg-[#141414] text-white'
                                  : 'text-[#66635B] hover:bg-[#EAE8E1]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-6 gap-1 max-h-28 overflow-y-auto pr-0.5">
                          {previewThumbs.map((asset) => {
                            const selected = bgCfg.photoSrc === asset.src;
                            const isGifThumb = asset.kind === 'gif' || isGifSource(asset.src);
                            return (
                              <button
                                key={asset.id}
                                type="button"
                                onClick={() => onAssignBackgroundPhoto(asset, applyBgAll)}
                                title={asset.name}
                                className={`relative aspect-square overflow-hidden border ${
                                  selected ? 'border-2 border-[#E63B25]' : 'border-[#DCD9D0] hover:border-[#141414]'
                                }`}
                              >
                                <img
                                  src={asset.src}
                                  alt={asset.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                {isGifThumb && (
                                  <span className="absolute bottom-0 right-0 px-1 bg-[#141414]/85 text-[#E4B343] font-studio-mono text-[7px] font-bold leading-tight">
                                    GIF
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Animated GIF Playback Controls when backdrop is a GIF */}
                      {isGifBg && (
                        <div className="p-2 bg-[#FAF9F6] border border-[#141414]/20 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1 text-[10px] font-semibold text-[#141414]">
                              <Film className="w-3 h-3 text-[#E63B25]" />
                              <span>GIF Motion Backdrop</span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSlideBackground(
                                  {
                                    mode: 'photo',
                                    gifPlayback: bgCfg.gifPlayback === 'paused' ? 'loop' : 'paused',
                                  },
                                  applyBgAll,
                                )
                              }
                              className="flex items-center gap-1 px-2 py-0.5 bg-[#141414] text-white text-[9px] font-medium"
                            >
                              {bgCfg.gifPlayback === 'paused' ? (
                                <>
                                  <Play className="w-2.5 h-2.5" />
                                  <span>Play</span>
                                </>
                              ) : (
                                <>
                                  <Pause className="w-2.5 h-2.5" />
                                  <span>Pause</span>
                                </>
                              )}
                            </button>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {[0.5, 1, 1.5, 2].map((spd) => {
                              const currentSpd = bgCfg.gifSpeed ?? 1;
                              return (
                                <button
                                  key={spd}
                                  type="button"
                                  onClick={() =>
                                    onUpdateSlideBackground({mode: 'photo', gifSpeed: spd}, applyBgAll)
                                  }
                                  className={`py-0.5 font-studio-mono text-[9px] border ${
                                    Math.abs(currentSpd - spd) < 0.05
                                      ? 'bg-[#E63B25] text-white border-[#E63B25]'
                                      : 'bg-white border-[#DCD9D0] text-[#55534B]'
                                  }`}
                                >
                                  {spd}x
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Media Backdrop Arrangement */}
                      <label className="block space-y-1">
                        <span className="text-[10px] text-[#66635B]">Backdrop Arrangement</span>
                        <select
                          value={bgCfg.arrangement || 'full-bleed'}
                          onChange={(e) =>
                            onUpdateSlideBackground(
                              {mode: 'photo', arrangement: e.target.value as SlideBackgroundArrangement},
                              applyBgAll,
                            )
                          }
                          className="w-full px-2 py-1.5 bg-[#FAF9F6] border border-[#DCD9D0] text-[11px]"
                        >
                          <option value="full-bleed">Full-Bleed Edge to Edge</option>
                          <option value="inset-frame">Inset Archival Mat Frame</option>
                          <option value="top-half">Top Half Bleed</option>
                          <option value="bottom-half">Bottom Half Bleed</option>
                          <option value="left-half">Left Vertical Bleed</option>
                          <option value="right-half">Right Vertical Bleed</option>
                          <option value="duotone-wash">Duotone Tinted Canvas</option>
                          <option value="tiled-diptych">Tiled Split Diptych</option>
                        </select>
                      </label>

                      {bgCfg.arrangement === 'tiled-diptych' && (
                        <label className="block space-y-1">
                          <span className="text-[10px] text-[#66635B]">Second Diptych Media</span>
                          <select
                            value={bgCfg.secondaryPhotoSrc || ''}
                            onChange={(e) =>
                              onUpdateSlideBackground(
                                {mode: 'photo', secondaryPhotoSrc: e.target.value || undefined},
                                applyBgAll,
                              )
                            }
                            className="w-full px-2 py-1 bg-[#FAF9F6] border border-[#DCD9D0] text-[11px]"
                          >
                            <option value="">Auto Detail Crop of Primary</option>
                            {project.assets.map((a) => (
                              <option key={a.id} value={a.src}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      {/* Contrast Scrim & Color Grade */}
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="block space-y-1">
                          <span className="text-[10px] text-[#66635B]">Scrim Overlay</span>
                          <select
                            value={bgCfg.scrim || 'dark-scrim'}
                            onChange={(e) =>
                              onUpdateSlideBackground(
                                {mode: 'photo', scrim: e.target.value as SlideBackgroundScrim},
                                applyBgAll,
                              )
                            }
                            className="w-full px-1.5 py-1 bg-[#FAF9F6] border border-[#DCD9D0] text-[11px]"
                          >
                            <option value="dark-scrim">Dark Scrim</option>
                            <option value="light-scrim">Light Paper Wash</option>
                            <option value="vignette">Cinema Vignette</option>
                            <option value="gradient-bottom">Gradient Bottom</option>
                            <option value="gradient-top">Gradient Top</option>
                            <option value="gradient-left">Gradient Left</option>
                            <option value="duotone-tint">Duotone Tint</option>
                            <option value="frosted-band">Frosted Matte</option>
                            <option value="none">No Scrim</option>
                          </select>
                        </label>

                        <label className="block space-y-1">
                          <span className="text-[10px] text-[#66635B]">Treatment</span>
                          <select
                            value={bgCfg.treatment || 'matte'}
                            onChange={(e) =>
                              onUpdateSlideBackground(
                                {mode: 'photo', treatment: e.target.value as ImageTreatmentType},
                                applyBgAll,
                              )
                            }
                            className="w-full px-1.5 py-1 bg-[#FAF9F6] border border-[#DCD9D0] text-[11px]"
                          >
                            <option value="none">Natural Color</option>
                            <option value="matte">Editorial Matte</option>
                            <option value="grayscale">Archival Gray</option>
                            <option value="monochrome">High-Contrast B&W</option>
                            <option value="duotone">Duotone Ink</option>
                          </select>
                        </label>
                      </div>

                      {/* Scrim Opacity & Blur Sliders */}
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-[#66635B]">Scrim</span>
                            <span className="font-studio-mono">{Math.round(bgCfg.scrimOpacity ?? 48)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={90}
                            step={5}
                            value={bgCfg.scrimOpacity ?? 48}
                            onPointerDown={() => onUpdateProject((p) => ({...p}), true)}
                            onChange={(e) =>
                              onUpdateSlideBackground(
                                {mode: 'photo', scrimOpacity: Number(e.target.value)},
                                applyBgAll,
                                false,
                              )
                            }
                            className="w-full"
                          />
                        </label>

                        <label className="space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-[#66635B]">Blur</span>
                            <span className="font-studio-mono">{bgCfg.blur ?? 0}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            step={1}
                            value={bgCfg.blur ?? 0}
                            onPointerDown={() => onUpdateProject((p) => ({...p}), true)}
                            onChange={(e) =>
                              onUpdateSlideBackground(
                                {mode: 'photo', blur: Number(e.target.value)},
                                applyBgAll,
                                false,
                              )
                            }
                            className="w-full"
                          />
                        </label>

                        <label className="space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-[#66635B]">Brightness</span>
                            <span className="font-studio-mono">{bgCfg.brightness ?? 96}%</span>
                          </div>
                          <input
                            type="range"
                            min={55}
                            max={135}
                            step={2}
                            value={bgCfg.brightness ?? 96}
                            onPointerDown={() => onUpdateProject((p) => ({...p}), true)}
                            onChange={(e) =>
                              onUpdateSlideBackground(
                                {mode: 'photo', brightness: Number(e.target.value)},
                                applyBgAll,
                                false,
                              )
                            }
                            className="w-full"
                          />
                        </label>

                        <label className="space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-[#66635B]">Zoom</span>
                            <span className="font-studio-mono">{(bgCfg.scale ?? 1.04).toFixed(2)}x</span>
                          </div>
                          <input
                            type="range"
                            min={1.0}
                            max={1.8}
                            step={0.04}
                            value={bgCfg.scale ?? 1.04}
                            onPointerDown={() => onUpdateProject((p) => ({...p}), true)}
                            onChange={(e) =>
                              onUpdateSlideBackground(
                                {mode: 'photo', scale: Number(e.target.value)},
                                applyBgAll,
                                false,
                              )
                            }
                            className="w-full"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* WCAG Contrast Status & Slide Inversion */}
            <div className="p-2.5 bg-white border border-[#DCD9D0] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-studio-mono">
                <span>Body Contrast: {primaryContrast}:1</span>
                <span className={primaryContrast >= 4.5 ? 'text-[#2E6B3E]' : 'text-[#C62828]'}>
                  {primaryContrast >= 4.5 ? 'WCAG AA' : 'LOW'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-studio-mono">
                <span>Accent Contrast: {accentContrast}:1</span>
                <span className={accentContrast >= 3.0 ? 'text-[#2E6B3E]' : 'text-[#C62828]'}>
                  {accentContrast >= 3.0 ? 'LARGE OK' : 'LOW'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onToggleSlideInvert(activeSlideIndex)}
                  className="py-1.5 px-2 bg-[#141414] text-white text-[10px] font-medium"
                >
                  {slide.inverted ? 'Switch Slide Light' : 'Invert Slide Dark'}
                </button>
                <button
                  type="button"
                  onClick={onAutoFixContrast}
                  className="py-1.5 px-2 bg-[#F2F0EA] hover:bg-[#E63B25] hover:text-white text-[10px] font-medium transition-colors"
                >
                  Auto-Fix WCAG
                </button>
              </div>
            </div>

            {/* Curated Reference Palettes (All 9 Attached + Swiss Extensions) */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#4A4842]">Curated Swiss & Editorial Palettes</div>
              <div className="space-y-1.5">
                {PALETTE_PRESETS.map((pal) => {
                  const active = project.paletteId === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => onApplyPalette(pal.id, pal.tokens)}
                      className={`w-full p-2 border text-left transition-colors ${
                        active
                          ? 'bg-[#141414] text-white border-[#141414]'
                          : 'bg-white border-[#DCD9D0] hover:border-[#141414]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-medium text-[11px]">{pal.name}</span>
                        <span className={`font-studio-mono text-[9px] ${active ? 'text-white/70' : 'text-[#7A776E]'}`}>
                          {pal.category}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 h-5 border border-black/15">
                        {pal.swatches.map((hex, i) => (
                          <div key={i} style={{backgroundColor: hex}} title={hex} />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 10 Color Harmony Generator */}
            <div className="border-t border-[#DCD9D0] pt-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#4A4842]">Harmony Generator</div>
              <select
                value={project.colorHarmonyMode}
                onChange={(e) => {
                  const mode = e.target.value as ColorHarmonyMode;
                  const generated = generateHarmonyTokens(project.tokens.primaryAccent, mode, false);
                  onUpdateProject((p) => ({...p, colorHarmonyMode: mode}), false);
                  onApplyPalette(`harmony-${mode}`, generated);
                }}
                className="w-full px-2 py-1.5 bg-white border border-[#DCD9D0] text-xs"
              >
                {(Object.keys(COLOR_HARMONY_LABELS) as ColorHarmonyMode[]).map((m) => (
                  <option key={m} value={m}>
                    {COLOR_HARMONY_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>

            {/* Direct Design Token Editors (HEX + RGB/HSL readout) */}
            <div className="border-t border-[#DCD9D0] pt-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#4A4842]">Design Tokens</div>
              {(
                [
                  {key: 'background', label: 'Background'},
                  {key: 'surface', label: 'Surface'},
                  {key: 'primaryAccent', label: 'Primary Accent'},
                  {key: 'secondaryAccent', label: 'Secondary Accent'},
                  {key: 'tertiaryAccent', label: 'Tertiary Accent'},
                  {key: 'primaryText', label: 'Primary Text'},
                  {key: 'secondaryText', label: 'Secondary Text'},
                  {key: 'mutedText', label: 'Muted Text'},
                  {key: 'border', label: 'Border / Rule'},
                ] as Array<{key: keyof ColorTokens; label: string}>
              ).map(({key, label}) => {
                const hex = project.tokens[key];
                const rgb = hexToRgb(hex);
                const hsl = hexToHsl(hex);
                return (
                  <div key={key} className="flex items-center justify-between gap-2 bg-white p-1.5 border border-[#DCD9D0]">
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="color"
                        value={hex}
                        onChange={(e) => {
                          const nextTokens = {...project.tokens, [key]: e.target.value.toUpperCase()};
                          onApplyPalette('custom', nextTokens);
                        }}
                        className="w-6 h-6 border border-black/15 cursor-pointer shrink-0 bg-transparent"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium truncate">{label}</div>
                        <div className="font-studio-mono text-[9px] text-[#7A776E]">
                          rgb({rgb.r},{rgb.g},{rgb.b}) · hsl({hsl.h}°)
                        </div>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={hex}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                          onApplyPalette('custom', {...project.tokens, [key]: val.toUpperCase()});
                        }
                      }}
                      className="w-[68px] px-1.5 py-0.5 border border-[#DCD9D0] font-studio-mono text-[10px] text-right"
                    />
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ======================== 7. GRID, ELEMENTS & TEXTURE ======================== */}
        {activeTab === 'elements' && (
          <>
            <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
              <h2 className="font-studio-display font-bold text-sm tracking-tight">Grid, Elements & Grain</h2>
              <label className="flex items-center gap-1 text-[10px] text-[#55534B]">
                <input
                  type="checkbox"
                  checked={applyGridAll}
                  onChange={(e) => setApplyGridAll(e.target.checked)}
                />
                <span>All slides</span>
              </label>
            </div>

            {/* Dynamic Grid System */}
            <div className="space-y-2.5 p-2.5 bg-white border border-[#DCD9D0]">
              <label className="block space-y-1">
                <span className="text-[10px] font-semibold text-[#4A4842]">Grid Architecture</span>
                <select
                  value={slide.grid.type}
                  onChange={(e) => {
                    const gt = e.target.value as GridType;
                    const cols = gt === '4-col' ? 4 : gt === '6-col' ? 6 : gt === '8-col' ? 8 : gt === '12-col' ? 12 : gt === 'manuscript' ? 1 : 6;
                    onUpdateSlideGrid({type: gt, columns: cols}, applyGridAll);
                  }}
                  className="w-full px-2 py-1.5 bg-[#FAF9F6] border border-[#DCD9D0] text-xs"
                >
                  <option value="4-col">4-Column Grid</option>
                  <option value="6-col">6-Column Swiss Grid</option>
                  <option value="8-col">8-Column Editorial Grid</option>
                  <option value="12-col">12-Column Magazine Grid</option>
                  <option value="modular">Modular Grid</option>
                  <option value="manuscript">Manuscript Grid</option>
                  <option value="hierarchical">Hierarchical Grid</option>
                  <option value="baseline">Baseline Grid</option>
                  <option value="asymmetrical">Asymmetrical Grid</option>
                  <option value="custom">Custom Grid</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#66635B]">Columns ({slide.grid.columns})</span>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    value={slide.grid.columns}
                    onChange={(e) => onUpdateSlideGrid({columns: Number(e.target.value)}, applyGridAll)}
                    className="w-full"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#66635B]">Rows ({slide.grid.rows})</span>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    value={slide.grid.rows}
                    onChange={(e) => onUpdateSlideGrid({rows: Number(e.target.value)}, applyGridAll)}
                    className="w-full"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#66635B]">Margin ({slide.grid.marginLeft}px)</span>
                  <input
                    type="range"
                    min={24}
                    max={140}
                    value={slide.grid.marginLeft}
                    onChange={(e) => {
                      const m = Number(e.target.value);
                      onUpdateSlideGrid(
                        {marginLeft: m, marginRight: m, marginTop: m, marginBottom: m},
                        applyGridAll,
                      );
                    }}
                    className="w-full"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#66635B]">Gutter ({slide.grid.gutter}px)</span>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    value={slide.grid.gutter}
                    onChange={(e) => onUpdateSlideGrid({gutter: Number(e.target.value)}, applyGridAll)}
                    className="w-full"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px]">Export Visible Swiss Grid</span>
                <input
                  type="checkbox"
                  checked={slide.grid.exportAsDecorativeGrid}
                  onChange={(e) =>
                    onUpdateSlideGrid({exportAsDecorativeGrid: e.target.checked}, applyGridAll)
                  }
                  className="w-4 h-4 accent-[#E63B25]"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-[#66635B]">Grid Color & Opacity</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={slide.grid.gridColor}
                    onChange={(e) => onUpdateSlideGrid({gridColor: e.target.value}, applyGridAll)}
                    className="w-5 h-5 border border-black/15"
                  />
                  <input
                    type="range"
                    min={0.04}
                    max={0.6}
                    step={0.02}
                    value={slide.grid.opacity}
                    onChange={(e) => onUpdateSlideGrid({opacity: Number(e.target.value)}, applyGridAll)}
                    className="w-20"
                  />
                </div>
              </div>
            </div>

            {/* Editorial Texture & Grain */}
            <div className="space-y-2 p-2.5 bg-white border border-[#DCD9D0]">
              <div className="text-[11px] font-semibold text-[#4A4842]">Texture & Print Grain</div>
              <select
                value={slide.texture}
                onChange={(e) =>
                  onUpdateSlideTexture(
                    e.target.value as TextureType,
                    slide.textureIntensity || 20,
                    applyGridAll,
                  )
                }
                className="w-full px-2 py-1.5 bg-[#FAF9F6] border border-[#DCD9D0] text-xs"
              >
                <option value="none">None (Clean Digital)</option>
                <option value="paper-grain">Archival Paper Grain</option>
                <option value="film-grain">35mm Film Grain</option>
                <option value="halftone">Halftone Dot Screen</option>
                <option value="photocopy">Xerox Photocopy</option>
                <option value="newspaper">Newsprint Matte</option>
                <option value="subtle-noise">Subtle Micro Noise</option>
              </select>
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-[#66635B]">Intensity</span>
                <span className="font-studio-mono">{slide.textureIntensity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={slide.textureIntensity}
                onChange={(e) =>
                  onUpdateSlideTexture(slide.texture, Number(e.target.value), applyGridAll)
                }
                className="w-full"
              />
            </div>

            {/* Insert Structural Elements & Geometric Primitives */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[#4A4842]">Structural & Geometric Insert</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onInsertElement('rule', {orientation: 'horizontal'})}
                  className="py-1.5 px-2 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[11px]"
                >
                  Horizontal Rule
                </button>
                <button
                  type="button"
                  onClick={() => onInsertElement('rule', {orientation: 'vertical'})}
                  className="py-1.5 px-2 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[11px]"
                >
                  Vertical Rule
                </button>
                {(
                  [
                    {shape: 'rectangle', label: 'Color Plane'},
                    {shape: 'circle', label: 'Bauhaus Circle'},
                    {shape: 'semi-circle', label: 'Semi-Circle'},
                    {shape: 'triangle', label: 'Triangle'},
                    {shape: 'ring', label: 'Geometric Ring'},
                    {shape: 'stripe-block', label: 'Stripe Block'},
                  ] as Array<{shape: ShapeKind; label: string}>
                ).map((item) => (
                  <button
                    key={item.shape}
                    type="button"
                    onClick={() => onInsertElement('shape', {shape: item.shape})}
                    className="py-1.5 px-2 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[11px]"
                  >
                    {item.label}
                  </button>
                ))}
                {(
                  [
                    {ornament: 'crosshair', label: 'Crosshair +'},
                    {ornament: 'registration', label: 'Registration ⌖'},
                    {ornament: 'corner-brackets', label: 'Corner Brackets'},
                    {ornament: 'arrow-right', label: 'Arrow →'},
                    {ornament: 'arrow-up-right', label: 'Arrow ↗'},
                    {ornament: 'barcode-strip', label: 'Editorial Barcode'},
                    {ornament: 'index-dots', label: 'Index Dots'},
                    {ornament: 'editorial-frame', label: 'Border Frame'},
                  ] as Array<{ornament: OrnamentKind; label: string}>
                ).map((item) => (
                  <button
                    key={item.ornament}
                    type="button"
                    onClick={() => onInsertElement('ornament', {ornament: item.ornament})}
                    className="py-1.5 px-2 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[11px]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ======================== 8. ASSETS ======================== */}
        {activeTab === 'assets' && (() => {
          const gifCount = project.assets.filter(
            (a) => a.kind === 'gif' || isGifSource(a.src),
          ).length;
          const photoCount = project.assets.length - gifCount;
          const filteredAssets = project.assets.filter((asset) => {
            const isGifAsset = asset.kind === 'gif' || isGifSource(asset.src);
            if (assetMediaFilter === 'gif' && !isGifAsset) return false;
            if (assetMediaFilter === 'photo' && isGifAsset) return false;
            if (assetCategoryFilter === 'all') return true;
            if (assetCategoryFilter === 'uploaded') return !asset.builtIn;
            return asset.category === assetCategoryFilter;
          });

          return (
            <>
              <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
                <h2 className="font-studio-display font-bold text-sm tracking-tight">
                  Editorial Media Library ({project.assets.length})
                </h2>
                <button
                  type="button"
                  onClick={() => assetInputRef.current?.click()}
                  className="flex items-center gap-1 px-2 py-1 bg-[#141414] text-white text-[10px] font-medium"
                >
                  <Upload className="w-3 h-3" />
                  <span>Upload</span>
                </button>
                <input
                  ref={assetInputRef}
                  type="file"
                  multiple
                  accept="image/*,.gif,.svg"
                  onChange={(e) => {
                    if (e.target.files?.length) onUploadAssets(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>

              <p className="text-[11px] text-[#66635B] leading-snug">
                Curated photography & animated GIF clips across newspaper, study, people, vintage, society, architecture, cafe & culture. Set any item as Hero Plate, Animated/Photo BG, or Canvas Layer.
              </p>

              {/* Media Format Toggle (All / Photos / GIF Videos) */}
              <div className="grid grid-cols-3 border border-[#DCD9D0] bg-white">
                {(
                  [
                    {id: 'all', label: `All (${project.assets.length})`},
                    {id: 'photo', label: `Photos (${photoCount})`},
                    {id: 'gif', label: `GIF Videos (${gifCount})`},
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAssetMediaFilter(tab.id)}
                    className={`py-1.5 text-[10px] font-medium ${
                      assetMediaFilter === tab.id
                        ? 'bg-[#141414] text-white'
                        : 'text-[#55534B] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Category Filter Chips */}
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    {id: 'all', label: 'All Topics'},
                    {id: 'newspaper', label: 'Newspaper'},
                    {id: 'study', label: 'Study'},
                    {id: 'people', label: 'People'},
                    {id: 'vintage', label: 'Vintage'},
                    {id: 'society', label: 'Society'},
                    {id: 'architecture', label: 'Arch'},
                    {id: 'cafe', label: 'Cafe'},
                    {id: 'culture', label: 'Culture'},
                    {id: 'communication', label: 'Comm'},
                    {id: 'pop', label: 'Pop'},
                    {id: 'colleges', label: 'Colleges'},
                    {id: 'retro', label: 'Retro'},
                    {id: 'documentary', label: 'Docu'},
                    {id: 'city', label: 'City'},
                    {id: 'modern', label: 'Modern'},
                    {id: 'editorial', label: 'Editorial'},
                    {id: 'uploaded', label: 'Uploaded'},
                  ] as Array<{id: AssetCategory | 'all' | 'uploaded'; label: string}>
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setAssetCategoryFilter(cat.id)}
                    className={`px-2 py-1 text-[10px] border transition-colors ${
                      assetCategoryFilter === cat.id
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'bg-white border-[#DCD9D0] text-[#55534B] hover:border-[#141414]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {filteredAssets.length === 0 ? (
                <div className="p-4 bg-white border border-[#DCD9D0] text-center text-[11px] text-[#66635B]">
                  No media matches this combination. Try switching topic or media format.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredAssets.map((asset) => {
                    const isBg = slide.background?.mode === 'photo' && slide.background?.photoSrc === asset.src;
                    const isGifAsset = asset.kind === 'gif' || isGifSource(asset.src);
                    return (
                      <div
                        key={asset.id}
                        className={`bg-white border overflow-hidden flex flex-col ${
                          isBg ? 'border-[#E63B25]' : 'border-[#DCD9D0]'
                        }`}
                      >
                        <div className="aspect-[4/3] bg-[#EAE8E1] overflow-hidden relative">
                          <img
                            src={asset.src}
                            alt={asset.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {isGifAsset && (
                            <span className="absolute top-1 left-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#141414]/85 text-[#E4B343] font-studio-mono text-[8px] font-bold tracking-wider">
                              <Film className="w-2.5 h-2.5" />
                              <span>GIF</span>
                            </span>
                          )}
                        </div>
                        <div className="p-1.5 space-y-1">
                          <div className="text-[10px] font-medium truncate" title={asset.name}>
                            {asset.name}
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            <button
                              type="button"
                              onClick={() => onAssignSlidePhoto(asset)}
                              title="Assign as primary editorial hero plate"
                              className="py-1 bg-[#141414] text-white text-[9px] font-medium hover:bg-[#E63B25]"
                            >
                              Hero
                            </button>
                            <button
                              type="button"
                              onClick={() => onAssignBackgroundPhoto(asset, false)}
                              title="Use as full-bleed slide background"
                              className={`py-1 text-[9px] font-medium transition-colors ${
                                isBg
                                  ? 'bg-[#E63B25] text-white'
                                  : 'bg-[#EAE7DD] text-[#141414] hover:bg-[#141414] hover:text-white'
                              }`}
                            >
                              Use BG
                            </button>
                            <button
                              type="button"
                              onClick={() => onInsertElement('image', {asset})}
                              title="Insert as movable canvas layer"
                              className="py-1 bg-[#F2F0EA] text-[#141414] text-[9px] font-medium hover:bg-[#DCD9D0]"
                            >
                              + Layer
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

        {/* ======================== 9. VISUAL REFERENCES ======================== */}
        {activeTab === 'references' && (
          <>
            <div className="flex items-center justify-between border-b border-[#DCD9D0] pb-2">
              <h2 className="font-studio-display font-bold text-sm tracking-tight">Visual Reference Engine</h2>
            </div>

            <p className="text-[11px] text-[#66635B] leading-snug">
              Upload single posters, editorial spreads, or Pinterest moodboard screenshots. The analyzer ignores browser UI and extracts reusable layout, typography, and color principles.
            </p>

            <div className="space-y-2 p-2.5 bg-white border border-[#DCD9D0]">
              <input
                type="text"
                value={refProfileName}
                onChange={(e) => setRefProfileName(e.target.value)}
                placeholder="Style profile name (optional)"
                className="w-full px-2 py-1.5 bg-[#FAF9F6] border border-[#DCD9D0] text-xs"
              />
              <button
                type="button"
                disabled={isAnalyzingRef}
                onClick={() => refInputRef.current?.click()}
                className="w-full py-2 px-3 bg-[#E63B25] hover:bg-[#CC311D] text-white text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <ScanEye className="w-3.5 h-3.5" />
                <span>{isAnalyzingRef ? 'Analyzing Visual DNA...' : 'Upload & Analyze Reference(s)'}</span>
              </button>
              <input
                ref={refInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    onAnalyzeReferenceFiles(e.target.files, refProfileName.trim());
                    setRefProfileName('');
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {refFeedback && (
              <div className="p-2 bg-[#FFF4E5] border border-[#E6B87A] text-[#5C3A0D] text-[11px]">
                {refFeedback}
              </div>
            )}

            {/* Reference Influence Slider */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium">Reference Influence</span>
                <span className="font-studio-mono tabular-nums">
                  {project.creativeControls.referenceInfluence}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={project.creativeControls.referenceInfluence}
                onChange={(e) =>
                  onUpdateCreativeControls({referenceInfluence: Number(e.target.value)}, true)
                }
                className="w-full"
              />
            </div>

            {/* Saved Style Profiles */}
            <div className="space-y-2 border-t border-[#DCD9D0] pt-3">
              <div className="text-[11px] font-semibold text-[#4A4842]">
                Extracted Style Profiles ({project.references.length})
              </div>
              {project.references.length === 0 ? (
                <div className="p-3 border border-dashed border-[#C7C4BA] text-[11px] text-[#7A776E] text-center">
                  No reference profiles extracted yet.
                </div>
              ) : (
                project.references.map((prof) => {
                  const active = project.activeReferenceId === prof.id;
                  return (
                    <div
                      key={prof.id}
                      className={`p-2.5 border bg-white space-y-2 ${
                        active ? 'border-[#E63B25]' : 'border-[#DCD9D0]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-xs truncate">{prof.name}</div>
                          <div className="font-studio-mono text-[9px] text-[#7A776E]">
                            {prof.gridStructure} · {prof.recommendedHeadlineFont}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteReferenceProfile(prof.id)}
                          className="p-1 text-[#7A776E] hover:text-[#C62828]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      {prof.thumbnailSrc && (
                        <img
                          src={prof.thumbnailSrc}
                          alt={prof.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-20 object-cover border border-black/10"
                        />
                      )}
                      <p className="text-[10px] text-[#55534B] leading-snug">
                        {prof.artDirectionSummary}
                      </p>
                      <div className="grid grid-cols-5 h-3.5 border border-black/10">
                        {[
                          prof.palette.background,
                          prof.palette.primaryText,
                          prof.palette.primaryAccent,
                          prof.palette.secondaryAccent,
                          prof.palette.tertiaryAccent,
                        ].map((c, idx) => (
                          <div key={idx} style={{backgroundColor: c}} />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onApplyReferenceProfile(prof)}
                        className="w-full py-1.5 bg-[#141414] hover:bg-[#E63B25] text-white text-[11px] font-medium transition-colors"
                      >
                        {active ? 'Re-Apply Profile' : 'Apply Style Profile'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
