import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  Download,
  FolderOpen,
  Redo2,
  RefreshCw,
  Undo2,
} from 'lucide-react';
import {
  AssetItem,
  BrandKit,
  CarouselProject,
  ColorTokens,
  CreativeControls,
  EditorialChromeStyle,
  GridConfig,
  LayoutArchetypeId,
  LayoutVariant,
  LeftPanelTab,
  OrnamentKind,
  ReferenceProfile,
  SceneElement,
  ShapeKind,
  SlideBackgroundConfig,
  SlideCopy,
  SlideRole,
  SlideScene,
  StylePreset,
  TextureType,
  WorkspaceMode,
} from './types/scene';
import {ensureContrast, getInvertedTokens} from './engine/colorEngine';
import {
  analyzeCopyLocally,
  analyzeCopyWithAI,
  analyzeReferencesWithAI,
  rewriteSlideCopyWithAI,
} from './engine/contentIntelligence';
import {CURATED_EDITORIAL_PHOTO_LIBRARY} from './engine/editorialAssets';
import {exportProjectJSON} from './engine/exportEngine';
import {createTypographySystem, registerCustomFont} from './engine/fontRegistry';
import {isGifSource} from './engine/gifEngine';
import {
  assignCarouselRhythm,
  composeSlideElements,
  createGridConfig,
  getViableAlternatives,
  normalizeLegacyArchetype,
} from './engine/layoutEngine';
import {createSampleProject} from './engine/sampleProject';
import {
  deleteProjectFromStorage,
  listStoredProjects,
  loadBrandKit,
  loadCustomStyles,
  loadLastActiveProject,
  saveBrandKit,
  saveCustomStyles,
  saveProjectToStorage,
} from './engine/storageManager';
import {getStylePreset} from './engine/stylePresets';
import {autoResolveSlideElements, getEffectiveSlideBackgroundColor} from './engine/validationEngine';
import {BottomFilmstrip} from './components/BottomFilmstrip';
import {CanvasEditor} from './components/CanvasEditor';
import {LeftSidebar} from './components/LeftSidebar';
import {ExportModal, ProjectsModal} from './components/Modals';
import {RightInspector} from './components/RightInspector';
import {WorkspaceViews} from './components/WorkspaceViews';

const MAX_HISTORY = 40;

const WORKSPACE_MODES: Array<{id: WorkspaceMode; label: string}> = [
  {id: 'editor', label: 'Editor'},
  {id: 'overview', label: 'Overview'},
  {id: 'presentation', label: 'Present'},
  {id: 'compare', label: 'Compare'},
  {id: 'before-after', label: 'Before/After'},
  {id: 'grid', label: 'Grid'},
];

export default function App() {
  const [project, setProject] = useState<CarouselProject>(() => createSampleProject());
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('editor');
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('copy');

  const [past, setPast] = useState<CarouselProject[]>([]);
  const [future, setFuture] = useState<CarouselProject[]>([]);

  const [showExportModal, setShowExportModal] = useState(false);
  const [showProjectsModal, setShowProjectsModal] = useState(false);
  const [savedProjects, setSavedProjects] = useState<CarouselProject[]>([]);
  const [brandKit, setBrandKit] = useState<BrandKit | null>(null);

  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const [isAnalyzingCopy, setIsAnalyzingCopy] = useState(false);
  const [isAnalyzingRef, setIsAnalyzingRef] = useState(false);
  const [isRewriting, setIsRewriting] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [refFeedback, setRefFeedback] = useState<string | null>(null);

  const hydratedRef = useRef(false);

  // Hydrate persisted project, brand kit, custom styles, and custom fonts on first load
  useEffect(() => {
    let active = true;
    (async () => {
      const [lastProj, allProjs, kit, customStyles] = await Promise.all([
        loadLastActiveProject(),
        listStoredProjects(),
        loadBrandKit(),
        loadCustomStyles(),
      ]);
      if (!active) return;

      if (kit) setBrandKit(kit);
      if (allProjs.length) setSavedProjects(allProjs);

      if (lastProj && Array.isArray(lastProj.slides) && lastProj.slides.length > 0) {
        if (lastProj.customFonts?.length) {
          await Promise.all(lastProj.customFonts.map((f) => registerCustomFont(f)));
        }
        const existingAssetIds = new Set((lastProj.assets || []).map((a) => a.id));
        const mergedAssets = [
          ...(lastProj.assets || []),
          ...CURATED_EDITORIAL_PHOTO_LIBRARY.filter((a) => !existingAssetIds.has(a.id)),
        ];
        const migratedSlides = lastProj.slides.map((s) => {
          const norm = normalizeLegacyArchetype(s.archetypeId, s.layoutVariant);
          return {
            ...s,
            archetypeId: norm.archetypeId,
            layoutVariant: norm.variant,
            alternativeArchetypes: (s.alternativeArchetypes || []).map(
              (alt) => normalizeLegacyArchetype(alt).archetypeId,
            ),
          };
        });
        const nextSeries =
          !lastProj.seriesLabel || /^RASTER\b/i.test(lastProj.seriesLabel)
            ? 'NGAWISM'
            : lastProj.seriesLabel;
        const nextHandle =
          !lastProj.authorHandle || lastProj.authorHandle === '@raster.editorial'
            ? '@andkeditorial'
            : lastProj.authorHandle;
        setProject({
          ...lastProj,
          seriesLabel: nextSeries,
          authorHandle: nextHandle,
          slides: migratedSlides,
          assets: mergedAssets,
          customStyles: customStyles.length ? customStyles : lastProj.customStyles || [],
        });
      } else if (customStyles.length) {
        setProject((prev) => ({...prev, customStyles}));
      }
      hydratedRef.current = true;
    })();
    return () => {
      active = false;
    };
  }, []);

  // Debounced IndexedDB autosave
  useEffect(() => {
    if (!hydratedRef.current) return;
    setSaveState('saving');
    const timer = window.setTimeout(async () => {
      const status = await saveProjectToStorage(project);
      if (status.ok) {
        setSaveState('saved');
        setStorageWarning(null);
        const list = await listStoredProjects();
        setSavedProjects(list);
      } else {
        setSaveState('error');
        setStorageWarning(status.error || 'Autosave failed.');
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [project]);

  const safeSlideIndex = Math.min(Math.max(0, activeSlideIndex), Math.max(0, project.slides.length - 1));
  const activeSlide = project.slides[safeSlideIndex] || project.slides[0];

  const updateProject = useCallback(
    (updater: (p: CarouselProject) => CarouselProject, commitHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        if (commitHistory) {
          setPast((h) => [...h.slice(-(MAX_HISTORY - 1)), prev]);
          setFuture([]);
        }
        return {...next, updatedAt: Date.now()};
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    setPast((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [project, ...f.slice(0, MAX_HISTORY - 1)]);
      setProject(previous);
      setSelectedIds([]);
      return h.slice(0, -1);
    });
  }, [project]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((h) => [...h.slice(-(MAX_HISTORY - 1)), project]);
      setProject(next);
      setSelectedIds([]);
      return f.slice(1);
    });
  }, [project]);

  // Helper to recompose a single slide deterministically using current project design system
  const recomposeSlide = useCallback(
    (
      p: CarouselProject,
      slide: SlideScene,
      slideIdx: number,
      totalSlides: number,
      overrides?: {
        archetypeId?: LayoutArchetypeId;
        layoutVariant?: LayoutVariant;
        seed?: number;
        inverted?: boolean;
        preserveLocks?: boolean;
        resetBaseline?: boolean;
        background?: SlideBackgroundConfig;
        chromeStyle?: EditorialChromeStyle;
      },
    ): SlideScene => {
      const preset = getStylePreset(p.activeStylePresetId, p.customStyles);
      const refProfile = p.references.find((r) => r.id === p.activeReferenceId);
      const primaryAsset =
        p.assets.find((a) => a.id === slide.assetId) ||
        p.assets[slideIdx % Math.max(1, p.assets.length)];
      const normalized = normalizeLegacyArchetype(
        overrides?.archetypeId ?? slide.archetypeId,
        overrides?.layoutVariant ?? slide.layoutVariant,
      );
      const archetypeId = normalized.archetypeId;
      const layoutVariant = normalized.variant;
      const seed = overrides?.seed ?? slide.seed;
      const inverted = overrides?.inverted ?? slide.inverted;
      const background = overrides?.background !== undefined ? overrides.background : slide.background;
      const chromeStyle = overrides?.chromeStyle ?? slide.chromeStyle ?? preset.chromeStyle;
      const bg = inverted ? getInvertedTokens(p.tokens).background : p.tokens.background;

      const elements = composeSlideElements({
        slideIndex: slideIdx,
        totalSlides,
        role: slide.role,
        archetypeId,
        layoutVariant,
        seed,
        copy: slide.copy,
        tokens: p.tokens,
        inverted,
        typography: p.typography,
        creativeControls: p.creativeControls,
        grid: slide.grid,
        imageTreatment: preset.imageTreatment,
        chromeStyle,
        background,
        seriesLabel: p.seriesLabel,
        authorHandle: p.authorHandle,
        primaryAsset,
        secondaryAssets: p.assets,
        referenceProfile: refProfile,
        existingElements: overrides?.preserveLocks === false ? undefined : slide.elements,
        customFonts: p.customFonts,
      });

      return {
        ...slide,
        archetypeId,
        layoutVariant,
        alternativeArchetypes: getViableAlternatives(slide.role, archetypeId, p.assets.length > 0),
        seed,
        inverted,
        backgroundColor: bg,
        background,
        chromeStyle,
        elements,
        baselineElements: overrides?.resetBaseline
          ? elements.map((e) => ({...e}))
          : slide.baselineElements || elements.map((e) => ({...e})),
      };
    },
    [],
  );

  // ======================== COPYWRITING & AI GENERATION ========================
  const handleAnalyzeAndGenerate = async (useAI: boolean) => {
    setIsAnalyzingCopy(true);
    setCopyFeedback(null);
    try {
      const preset = getStylePreset(project.activeStylePresetId, project.customStyles);
      const result = useAI
        ? await analyzeCopyWithAI({
            rawCopy: project.rawCopy,
            targetSlideCount: project.targetSlideCount,
            autoDetermineCount: project.autoDetermineSlideCount,
            preserveOriginalCopy: project.preserveOriginalCopy,
            stylePresetName: preset.name,
            seed: Math.floor(Date.now() % 10000),
            hasAssets: project.assets.length > 0,
          })
        : analyzeCopyLocally(
            project.rawCopy,
            project.targetSlideCount,
            project.autoDetermineSlideCount,
            project.assets.length > 0,
          );

      const notes: string[] = [];
      if (result.densityWarning) notes.push(result.densityWarning);
      if (result.aiError) notes.push(result.aiError);
      if (notes.length) setCopyFeedback(notes.join(' '));

      updateProject((p) => {
        const total = result.slides.length;
        const draftSlides: SlideScene[] = result.slides.map((plan, idx) => {
          const inverted = preset.invertRhythmPattern[idx % preset.invertRhythmPattern.length] ?? plan.suggestInverted;
          const asset = p.assets.length ? p.assets[idx % p.assets.length] : undefined;
          const slideGrid: GridConfig = {
            ...p.globalGrid,
            exportAsDecorativeGrid: preset.exportDecorativeGrid && idx % 2 === 0,
            gridColor: inverted ? p.tokens.background : p.globalGrid.gridColor,
            opacity: inverted ? 0.1 : p.globalGrid.opacity,
          };
          return {
            id: `slide-${Date.now()}-${idx}`,
            role: plan.role,
            archetypeId: plan.recommendedArchetype,
            alternativeArchetypes: plan.alternativeArchetypes,
            seed: Math.floor(Date.now() % 10000) + idx * 31,
            backgroundColor: inverted
              ? getInvertedTokens(p.tokens).background
              : p.tokens.background,
            inverted,
            locked: false,
            copy: plan.copy,
            assetId: asset?.id,
            grid: slideGrid,
            texture: preset.texture,
            textureIntensity: preset.textureIntensity,
            elements: [],
          };
        });

        const sequenced = assignCarouselRhythm(
          draftSlides,
          preset.preferredArchetypes,
          preset.invertRhythmPattern,
          p.creativeControls.layoutDiversity,
          p.assets.length > 0,
        );

        const composed = sequenced.map((s, idx) =>
          recomposeSlide(p, s, idx, total, {preserveLocks: false, resetBaseline: true}),
        );

        return {
          ...p,
          targetSlideCount: composed.length,
          slides: composed,
        };
      });
      setActiveSlideIndex(0);
      setSelectedIds([]);
    } finally {
      setIsAnalyzingCopy(false);
    }
  };

  const handleRewriteActiveSlide = async () => {
    setIsRewriting(true);
    setCopyFeedback(null);
    try {
      const preset = getStylePreset(project.activeStylePresetId, project.customStyles);
      const res = await rewriteSlideCopyWithAI(activeSlide.copy, preset.name);
      if (res.error) {
        setCopyFeedback(res.error);
      } else {
        handleUpdateSlideCopy(safeSlideIndex, {
          headline: res.headline,
          subheadline: res.subheadline,
          body: res.body,
        });
      }
    } finally {
      setIsRewriting(false);
    }
  };

  const handleUpdateSlideCopy = (idx: number, patch: Partial<SlideCopy>) => {
    updateProject((p) => {
      const slides = p.slides.map((s, i) => {
        if (i !== idx) return s;
        const updatedSlide: SlideScene = {...s, copy: {...s.copy, ...patch}};
        return recomposeSlide(p, updatedSlide, i, p.slides.length);
      });
      return {...p, slides};
    });
  };

  // ======================== SLIDE MANAGEMENT ========================
  const handleAddSlide = () => {
    if (project.slides.length >= 20) return;
    updateProject((p) => {
      const idx = p.slides.length;
      const preset = getStylePreset(p.activeStylePresetId, p.customStyles);
      const newSlide: SlideScene = {
        id: `slide-${Date.now()}`,
        role: 'explanation',
        archetypeId: preset.preferredArchetypes[idx % preset.preferredArchetypes.length] || 'swiss-two-column',
        layoutVariant: 'a',
        alternativeArchetypes: ['editorial-lookbook-spread', 'cafe-menu-broadsheet', 'oversized-headline'],
        seed: Math.floor(Math.random() * 9000) + 100,
        backgroundColor: p.tokens.background,
        inverted: false,
        locked: false,
        copy: {
          headline: `Editorial Section ${String(idx + 1).padStart(2, '0')}`,
          subheadline: 'Structured modernist commentary',
          body: 'Add your copywriting here or double-click directly on the canvas text box to edit inline.',
          caption: '',
          source: p.seriesLabel,
          cta: '',
          highlightNumber: String(idx + 1).padStart(2, '0'),
          quoteAuthor: '',
          kicker: p.seriesLabel,
          keywords: [],
        },
        assetId: p.assets[idx % Math.max(1, p.assets.length)]?.id,
        grid: {...p.globalGrid},
        texture: preset.texture,
        textureIntensity: preset.textureIntensity,
        elements: [],
      };
      const total = idx + 1;
      const composed = recomposeSlide(p, newSlide, idx, total, {preserveLocks: false, resetBaseline: true});
      return {...p, targetSlideCount: total, slides: [...p.slides, composed]};
    });
    setActiveSlideIndex(project.slides.length);
    setSelectedIds([]);
  };

  const handleDuplicateSlide = (idx: number) => {
    if (project.slides.length >= 20) return;
    updateProject((p) => {
      const src = p.slides[idx];
      if (!src) return p;
      const clone: SlideScene = {
        ...src,
        id: `slide-${Date.now()}`,
        locked: false,
        copy: {...src.copy, keywords: [...(src.copy.keywords || [])]},
        grid: {...src.grid},
        elements: src.elements.map((e) => ({...e, id: `${e.id}-dup-${Date.now()}`})),
        baselineElements: src.baselineElements?.map((e) => ({...e})),
      };
      const slides = [...p.slides];
      slides.splice(idx + 1, 0, clone);
      return {...p, targetSlideCount: slides.length, slides};
    });
    setActiveSlideIndex(idx + 1);
    setSelectedIds([]);
  };

  const handleDeleteSlide = (idx: number) => {
    if (project.slides.length <= 2) return;
    updateProject((p) => {
      const slides = p.slides.filter((_, i) => i !== idx);
      return {...p, targetSlideCount: slides.length, slides};
    });
    setActiveSlideIndex((curr) => Math.max(0, Math.min(curr, project.slides.length - 2)));
    setSelectedIds([]);
  };

  const handleSplitSlide = (idx: number) => {
    if (project.slides.length >= 20) return;
    updateProject((p) => {
      const src = p.slides[idx];
      if (!src) return p;
      const bodySentences = (src.copy.body || '')
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const mid = Math.max(1, Math.ceil(bodySentences.length / 2));
      const partA = bodySentences.slice(0, mid).join(' ');
      const partB = bodySentences.slice(mid).join(' ') || src.copy.subheadline || src.copy.body;

      const total = p.slides.length + 1;
      const slideA: SlideScene = recomposeSlide(
        p,
        {...src, copy: {...src.copy, body: partA}},
        idx,
        total,
        {preserveLocks: false},
      );
      const slideB: SlideScene = recomposeSlide(
        p,
        {
          ...src,
          id: `slide-split-${Date.now()}`,
          locked: false,
          archetypeId: src.alternativeArchetypes[0] || 'swiss-two-column',
          copy: {
            ...src.copy,
            headline: `${src.copy.headline} (Cont.)`,
            subheadline: '',
            body: partB,
          },
        },
        idx + 1,
        total,
        {preserveLocks: false, resetBaseline: true},
      );

      const slides = [...p.slides];
      slides.splice(idx, 1, slideA, slideB);
      return {...p, targetSlideCount: slides.length, slides};
    });
  };

  const handleMergeWithNext = (idx: number) => {
    if (idx >= project.slides.length - 1 || project.slides.length <= 2) return;
    updateProject((p) => {
      const a = p.slides[idx];
      const b = p.slides[idx + 1];
      const mergedCopy: SlideCopy = {
        ...a.copy,
        body: [a.copy.body, b.copy.headline, b.copy.body].filter(Boolean).join('\n\n'),
        source: a.copy.source || b.copy.source,
        cta: b.copy.cta || a.copy.cta,
      };
      const total = p.slides.length - 1;
      const mergedSlide = recomposeSlide(p, {...a, copy: mergedCopy}, idx, total, {
        preserveLocks: false,
      });
      const slides = [...p.slides];
      slides.splice(idx, 2, mergedSlide);
      return {...p, targetSlideCount: slides.length, slides};
    });
  };

  const handleMoveSlide = (from: number, to: number) => {
    if (from === to || to < 0 || to >= project.slides.length) return;
    updateProject((p) => {
      const slides = [...p.slides];
      const [item] = slides.splice(from, 1);
      slides.splice(to, 0, item);
      // Update page number text elements to reflect new sequence
      const renumbered = slides.map((s, i) => ({
        ...s,
        elements: s.elements.map((el) =>
          el.type === 'text' && el.copyField === 'pageNumber' && !el.lockedContent
            ? {
                ...el,
                content: `${String(i + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`,
              }
            : el,
        ),
      }));
      return {...p, slides: renumbered};
    });
    setActiveSlideIndex(to);
  };

  // ======================== LAYOUT, STYLE, COLOR, GRID ========================
  const handleApplyArchetype = (
    idx: number,
    archetypeId: LayoutArchetypeId,
    layoutVariant?: LayoutVariant,
  ) => {
    updateProject((p) => ({
      ...p,
      slides: p.slides.map((s, i) =>
        i === idx
          ? recomposeSlide(p, s, i, p.slides.length, {
              archetypeId,
              layoutVariant: layoutVariant ?? (s.archetypeId === archetypeId ? s.layoutVariant : 'a'),
            })
          : s,
      ),
    }));
    setSelectedIds([]);
  };

  const handleRegenerateSlide = (idx: number) => {
    updateProject((p) => ({
      ...p,
      slides: p.slides.map((s, i) => {
        if (i !== idx || s.locked) return s;
        const nextArch =
          s.alternativeArchetypes[Math.floor(Math.random() * s.alternativeArchetypes.length)] ||
          s.archetypeId;
        return recomposeSlide(p, s, i, p.slides.length, {
          archetypeId: nextArch,
          seed: s.seed + 73,
        });
      }),
    }));
    setSelectedIds([]);
  };

  const handleRegenerateAllUnlocked = () => {
    updateProject((p) => {
      const preset = getStylePreset(p.activeStylePresetId, p.customStyles);
      const nextSeedBase = Math.floor(Date.now() % 10000);
      const draft = p.slides.map((s, idx) => {
        if (s.locked) return s;
        const nextArch =
          preset.preferredArchetypes[(idx + (nextSeedBase % 3)) % preset.preferredArchetypes.length] ||
          s.archetypeId;
        return {...s, archetypeId: nextArch, seed: nextSeedBase + idx * 41};
      });
      const sequenced = assignCarouselRhythm(
        draft,
        preset.preferredArchetypes,
        preset.invertRhythmPattern,
        p.creativeControls.layoutDiversity,
        p.assets.length > 0,
      );
      return {
        ...p,
        slides: sequenced.map((s, i) =>
          s.locked ? s : recomposeSlide(p, s, i, sequenced.length),
        ),
      };
    });
    setSelectedIds([]);
  };

  const handleApplyStylePreset = (preset: StylePreset) => {
    updateProject((p) => {
      const typography = createTypographySystem(
        preset.primaryFont,
        preset.secondaryFont,
        preset.technicalFont,
      );
      const globalGrid = createGridConfig(preset.gridType, {
        exportAsDecorativeGrid: preset.exportDecorativeGrid,
        gridColor: preset.gridColor,
        opacity: preset.gridOpacity,
      });
      const updatedProject: CarouselProject = {
        ...p,
        activeStylePresetId: preset.id,
        paletteId: preset.paletteId,
        tokens: {...preset.tokens},
        typography,
        globalGrid,
        creativeControls: {...preset.creativeControls},
      };

      const sequenced = assignCarouselRhythm(
        updatedProject.slides.map((s, idx) => {
          if (s.locked) return s;
          const slideAsset = p.assets.find((a) => a.id === s.assetId) || p.assets[idx % Math.max(1, p.assets.length)];
          let nextBg: SlideBackgroundConfig | undefined = s.background;
          if (preset.defaultBackgroundMode === 'photo' && slideAsset) {
            nextBg = {
              mode: 'photo',
              photoAssetId: slideAsset.id,
              photoSrc: slideAsset.src,
              arrangement: preset.defaultPhotoArrangement || 'full-bleed',
              scrim: preset.defaultScrim || 'dark-scrim',
              scrimOpacity: 48,
              treatment: preset.imageTreatment === 'threshold' ? 'matte' : preset.imageTreatment,
              treatmentIntensity: 75,
              blur: 2,
              brightness: 94,
              contrast: 108,
              scale: 1.04,
              panX: 0,
              panY: 0,
            };
          } else if (preset.defaultBackgroundMode === 'solid') {
            nextBg = undefined;
          }
          return {
            ...s,
            chromeStyle: preset.chromeStyle || s.chromeStyle,
            background: nextBg,
            grid: {
              ...globalGrid,
              exportAsDecorativeGrid: preset.exportDecorativeGrid && idx % 2 === 0,
            },
            texture: preset.texture,
            textureIntensity: preset.textureIntensity,
          };
        }),
        preset.preferredArchetypes,
        preset.invertRhythmPattern,
        preset.creativeControls.layoutDiversity,
        p.assets.length > 0,
      );

      return {
        ...updatedProject,
        slides: sequenced.map((s, i) =>
          s.locked ? s : recomposeSlide(updatedProject, s, i, sequenced.length),
        ),
      };
    });
    setSelectedIds([]);
  };

  const handleSaveCustomStyle = (name: string) => {
    const base = getStylePreset(project.activeStylePresetId, project.customStyles);
    const custom: StylePreset = {
      ...base,
      id: `custom-style-${Date.now()}`,
      name,
      tagline: `Custom style (${project.typography.primaryFamily} + ${project.typography.secondaryFamily})`,
      isCustom: true,
      paletteId: project.paletteId,
      tokens: {...project.tokens},
      primaryFont: project.typography.primaryFamily,
      secondaryFont: project.typography.secondaryFamily,
      technicalFont: project.typography.technicalFamily,
      gridType: project.globalGrid.type,
      exportDecorativeGrid: activeSlide.grid.exportAsDecorativeGrid,
      gridColor: activeSlide.grid.gridColor,
      gridOpacity: activeSlide.grid.opacity,
      texture: activeSlide.texture,
      textureIntensity: activeSlide.textureIntensity,
      creativeControls: {...project.creativeControls},
    };
    updateProject((p) => {
      const nextCustom = [custom, ...p.customStyles];
      saveCustomStyles(nextCustom);
      return {...p, activeStylePresetId: custom.id, customStyles: nextCustom};
    });
  };

  const handleApplyPalette = (paletteId: string, tokens: ColorTokens) => {
    updateProject((p) => {
      const nextProj: CarouselProject = {...p, paletteId, tokens: {...tokens}};
      return {
        ...nextProj,
        slides: nextProj.slides.map((s, idx) =>
          s.locked ? s : recomposeSlide(nextProj, s, idx, nextProj.slides.length),
        ),
      };
    });
  };

  const handleToggleSlideInvert = (idx: number) => {
    updateProject((p) => ({
      ...p,
      slides: p.slides.map((s, i) =>
        i === idx ? recomposeSlide(p, s, i, p.slides.length, {inverted: !s.inverted}) : s,
      ),
    }));
  };

  const handleAutoFixContrast = () => {
    updateProject((p) => {
      const bg = p.tokens.background;
      const fixedTokens: ColorTokens = {
        ...p.tokens,
        primaryText: ensureContrast(p.tokens.primaryText, bg, 7.0).hex,
        secondaryText: ensureContrast(p.tokens.secondaryText, bg, 5.0).hex,
        mutedText: ensureContrast(p.tokens.mutedText, bg, 4.5).hex,
        primaryAccent: ensureContrast(p.tokens.primaryAccent, bg, 3.2).hex,
      };
      const nextProj = {...p, tokens: fixedTokens};
      return {
        ...nextProj,
        slides: nextProj.slides.map((s, i) =>
          s.locked ? s : recomposeSlide(nextProj, s, i, nextProj.slides.length),
        ),
      };
    });
  };

  const handleUpdateCreativeControls = (
    patch: Partial<CreativeControls>,
    recomposeActive = true,
  ) => {
    updateProject((p) => {
      const nextProj: CarouselProject = {
        ...p,
        creativeControls: {...p.creativeControls, ...patch},
      };
      if (!recomposeActive) return nextProj;
      return {
        ...nextProj,
        slides: nextProj.slides.map((s, idx) => {
          if (idx !== safeSlideIndex || s.locked) return s;
          const nextTexInt =
            patch.textureIntensity !== undefined ? patch.textureIntensity : s.textureIntensity;
          return recomposeSlide(
            nextProj,
            {...s, textureIntensity: nextTexInt},
            idx,
            nextProj.slides.length,
          );
        }),
      };
    }, false);
  };

  // ======================== DIRECT CANVAS ELEMENT OPS ========================
  const handleUpdateActiveElements = useCallback(
    (updater: (elements: SceneElement[]) => SceneElement[], commitHistory = true) => {
      updateProject(
        (p) => ({
          ...p,
          slides: p.slides.map((s, i) =>
            i === safeSlideIndex ? {...s, elements: updater(s.elements)} : s,
          ),
        }),
        commitHistory,
      );
    },
    [safeSlideIndex, updateProject],
  );

  const handleQuickAdd = (kind: 'text' | 'shape' | 'rule' | 'image') => {
    const id = `el-user-${kind}-${Date.now()}`;
    const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex), 1);
    const t = activeSlide.inverted ? getInvertedTokens(project.tokens) : project.tokens;
    let newEl: SceneElement;

    if (kind === 'text') {
      newEl = {
        id,
        name: 'Custom Header Block',
        type: 'text',
        role: 'displayHeadline',
        content: 'New Editorial Header',
        x: 96,
        y: 340,
        width: 780,
        height: 190,
        rotation: 0,
        opacity: 1,
        zIndex: maxZ + 1,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fontFamily: project.typography.primaryFamily,
        fontSize: 80,
        fontWeight: 700,
        lineHeight: 1.05,
        letterSpacing: -0.025,
        wordSpacing: 0,
        align: 'left',
        textTransform: 'none',
        textDecoration: 'none',
        color: t.primaryText,
      };
    } else if (kind === 'shape') {
      newEl = {
        id,
        name: 'Geometric Plane',
        type: 'shape',
        shape: 'rectangle',
        x: 180,
        y: 420,
        width: 320,
        height: 220,
        rotation: 0,
        opacity: 1,
        zIndex: maxZ + 1,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fill: t.primaryAccent,
      };
    } else if (kind === 'rule') {
      newEl = {
        id,
        name: 'Hairline Rule',
        type: 'rule',
        orientation: 'horizontal',
        x: 80,
        y: 660,
        width: 920,
        height: 4,
        rotation: 0,
        opacity: 1,
        zIndex: maxZ + 1,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        stroke: t.primaryText,
        strokeWidth: 2,
      };
    } else {
      const asset = project.assets[0];
      const isGif = asset ? asset.kind === 'gif' || isGifSource(asset.src) : false;
      newEl = {
        id,
        name: asset?.name || 'Editorial Plate',
        type: 'image',
        assetId: asset?.id,
        src: asset?.src || '',
        alt: asset?.name || 'Editorial visual',
        x: 240,
        y: 380,
        width: 560,
        height: 480,
        rotation: 0,
        opacity: 1,
        zIndex: maxZ + 1,
        visible: true,
        lockedPosition: false,
        lockedStyle: false,
        lockedContent: false,
        fit: 'cover',
        mask: 'none',
        treatment: isGif ? 'none' : 'grayscale',
        treatmentIntensity: isGif ? 0 : 85,
        brightness: 100,
        contrast: isGif ? 102 : 112,
        saturation: isGif ? 100 : 0,
        cropX: 0,
        cropY: 0,
        cropScale: 1,
        gifPlayback: isGif ? 'loop' : undefined,
        gifSpeed: isGif ? 1 : undefined,
      };
    }

    handleUpdateActiveElements((els) => [...els, newEl], true);
    setSelectedIds([id]);
  };

  const handleInsertElement = (
    kind: 'shape' | 'rule' | 'ornament' | 'image',
    payload?: {
      shape?: ShapeKind;
      ornament?: OrnamentKind;
      asset?: AssetItem;
      orientation?: 'horizontal' | 'vertical';
    },
  ) => {
    const id = `el-ins-${kind}-${Date.now()}`;
    const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex), 1);
    const t = activeSlide.inverted ? getInvertedTokens(project.tokens) : project.tokens;

    if (kind === 'shape') {
      const shape = payload?.shape || 'rectangle';
      handleUpdateActiveElements((els) => [
        ...els,
        {
          id,
          name: `Shape (${shape})`,
          type: 'shape',
          shape,
          x: 260,
          y: 420,
          width: 300,
          height: shape === 'circle' || shape === 'ring' ? 300 : 200,
          rotation: 0,
          opacity: 1,
          zIndex: maxZ + 1,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fill: t.primaryAccent,
          strokeWidth: shape === 'ring' ? 14 : undefined,
        },
      ]);
    } else if (kind === 'rule') {
      const orient = payload?.orientation || 'horizontal';
      handleUpdateActiveElements((els) => [
        ...els,
        {
          id,
          name: `${orient === 'horizontal' ? 'Horizontal' : 'Vertical'} Rule`,
          type: 'rule',
          orientation: orient,
          x: orient === 'horizontal' ? 64 : 540,
          y: orient === 'horizontal' ? 675 : 120,
          width: orient === 'horizontal' ? 952 : 6,
          height: orient === 'horizontal' ? 6 : 1100,
          rotation: 0,
          opacity: 1,
          zIndex: maxZ + 1,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          stroke: t.primaryText,
          strokeWidth: 2,
        },
      ]);
    } else if (kind === 'ornament') {
      const ornament = payload?.ornament || 'crosshair';
      handleUpdateActiveElements((els) => [
        ...els,
        {
          id,
          name: `Mark (${ornament})`,
          type: 'ornament',
          ornament,
          x: 460,
          y: 560,
          width: ornament === 'barcode-strip' || ornament === 'editorial-frame' ? 220 : 64,
          height: ornament === 'editorial-frame' ? 260 : 64,
          rotation: 0,
          opacity: 0.9,
          zIndex: maxZ + 1,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          color: t.primaryText,
          strokeWidth: 2.5,
        },
      ]);
    } else if (kind === 'image' && payload?.asset) {
      const asset = payload.asset;
      const isGif = asset.kind === 'gif' || isGifSource(asset.src);
      handleUpdateActiveElements((els) => [
        ...els,
        {
          id,
          name: asset.name,
          type: 'image',
          assetId: asset.id,
          src: asset.src,
          alt: asset.name,
          x: 220,
          y: 340,
          width: 600,
          height: 520,
          rotation: 0,
          opacity: 1,
          zIndex: maxZ + 1,
          visible: true,
          lockedPosition: false,
          lockedStyle: false,
          lockedContent: false,
          fit: 'cover',
          mask: 'none',
          treatment: isGif ? 'none' : 'grayscale',
          treatmentIntensity: isGif ? 0 : 85,
          brightness: 100,
          contrast: isGif ? 102 : 112,
          saturation: isGif ? 100 : 0,
          cropX: 0,
          cropY: 0,
          cropScale: 1,
          gifPlayback: isGif ? 'loop' : undefined,
          gifSpeed: isGif ? 1 : undefined,
        },
      ]);
    }
    setSelectedIds([id]);
  };

  const handleDuplicateSelected = () => {
    if (!selectedIds.length) return;
    const newIds: string[] = [];
    handleUpdateActiveElements((els) => {
      const maxZ = els.reduce((m, e) => Math.max(m, e.zIndex), 1);
      const clones: SceneElement[] = [];
      els.forEach((el, i) => {
        if (!selectedIds.includes(el.id)) return;
        const nid = `${el.id}-c-${Date.now()}-${i}`;
        newIds.push(nid);
        clones.push({
          ...el,
          id: nid,
          name: `${el.name} Copy`,
          x: el.x + 28,
          y: el.y + 28,
          zIndex: maxZ + 1 + i,
          lockedPosition: false,
        });
      });
      return [...els, ...clones];
    });
    setSelectedIds(newIds);
  };

  const handleDeleteSelected = () => {
    if (!selectedIds.length) return;
    handleUpdateActiveElements((els) => els.filter((el) => !selectedIds.includes(el.id)));
    setSelectedIds([]);
  };

  const handleUploadAssets = (files: FileList) => {
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name);
      const isSvg = file.type.includes('svg') || /\.svg$/i.test(file.name);
      reader.onload = () => {
        const src = String(reader.result || '');
        const item: AssetItem = {
          id: `asset-usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          kind: isSvg ? 'svg' : isGif ? 'gif' : 'photo',
          isAnimated: isGif,
          src,
          createdAt: Date.now(),
        };
        updateProject((p) => ({...p, assets: [item, ...p.assets]}));
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAnalyzeReferenceFiles = async (files: FileList, name: string) => {
    setIsAnalyzingRef(true);
    setRefFeedback(null);
    try {
      const readAll = await Promise.all(
        Array.from(files)
          .slice(0, 4)
          .map(
            (file) =>
              new Promise<{dataUrl: string; mimeType: string; name: string}>((resolve) => {
                const reader = new FileReader();
                reader.onload = () =>
                  resolve({
                    dataUrl: String(reader.result || ''),
                    mimeType: file.type || 'image/png',
                    name: file.name,
                  });
                reader.readAsDataURL(file);
              }),
          ),
      );

      const {profile, warning} = await analyzeReferencesWithAI(
        readAll,
        name || `Reference Profile ${project.references.length + 1}`,
      );
      if (warning) setRefFeedback(warning);

      updateProject((p) => ({
        ...p,
        references: [profile, ...p.references],
      }));
    } finally {
      setIsAnalyzingRef(false);
    }
  };

  const handleApplyReferenceProfile = (profile: ReferenceProfile) => {
    updateProject((p) => {
      const typography = createTypographySystem(
        profile.recommendedHeadlineFont || p.typography.primaryFamily,
        profile.recommendedBodyFont || p.typography.secondaryFamily,
        p.typography.technicalFamily,
      );
      const nextProj: CarouselProject = {
        ...p,
        activeReferenceId: profile.id,
        paletteId: `ref-${profile.id}`,
        tokens: {...profile.palette},
        typography,
        creativeControls: {
          ...p.creativeControls,
          ...profile.creativeControls,
        },
      };
      return {
        ...nextProj,
        slides: nextProj.slides.map((s, idx) => {
          if (s.locked) return s;
          const arch =
            profile.preferredArchetypes[idx % Math.max(1, profile.preferredArchetypes.length)] ||
            s.archetypeId;
          return recomposeSlide(
            nextProj,
            {
              ...s,
              texture: profile.textureStyle,
              grid: {
                ...s.grid,
                exportAsDecorativeGrid: profile.decorativeGridRecommended && idx % 2 === 0,
              },
            },
            idx,
            nextProj.slides.length,
            {archetypeId: arch},
          );
        }),
      };
    });
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F4F3EE] text-[#141414] overflow-hidden">
      {/* ======================== TOP STUDIO BAR (3-ZONE CONTRACT) ======================== */}
      <header className="h-12 bg-[#FAF9F6] border-b border-[#DCD9D0] px-4 flex items-center justify-between gap-8 shrink-0">
        {/* Zone 1: Brand + Editable Project Title */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <span className="font-studio-display font-extrabold text-base tracking-tight whitespace-nowrap shrink-0">
            RASTER
          </span>
          <span className="text-[#CBC7BC]" aria-hidden="true">
            /
          </span>
          <input
            type="text"
            value={project.name}
            onChange={(e) => updateProject((p) => ({...p, name: e.target.value}), false)}
            aria-label="Project title"
            className="text-xs font-medium bg-transparent border-b border-transparent hover:border-[#CBC7BC] focus:border-[#141414] outline-none w-44 sm:w-56 truncate"
          />
          <button
            type="button"
            onClick={() => setShowProjectsModal(true)}
            className="flex items-center gap-1 px-2 py-1 text-[11px] text-[#55534B] hover:text-[#141414] hover:bg-[#EAE8E1] whitespace-nowrap shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Projects</span>
          </button>
        </div>

        {/* Zone 2: Workspace Mode Navigation */}
        <nav aria-label="Workspace views" className="hidden lg:flex items-center gap-5 text-xs font-medium">
          {WORKSPACE_MODES.map((m) => {
            const active = workspaceMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setWorkspaceMode(m.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  active
                    ? 'text-[#141414] border-[#E63B25]'
                    : 'text-[#66635B] border-transparent hover:text-[#141414]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Undo/Redo, Regenerate, Primary Export CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline font-studio-mono text-[10px] text-[#7A776E] mr-1 whitespace-nowrap">
            {saveState === 'saving' ? 'Saving...' : saveState === 'error' ? 'Save Error' : 'Saved'}
          </span>
          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 border border-[#DCD9D0] bg-white hover:border-[#141414] disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 border border-[#DCD9D0] bg-white hover:border-[#141414] disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRegenerateAllUnlocked}
            title="Regenerate unlocked slides with fresh editorial layout rhythm"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-[#DCD9D0] hover:border-[#141414] text-xs font-medium whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Vary Layout</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-[#141414] hover:bg-[#E63B25] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </header>

      {/* Storage Quota Warning Banner (only shown if IndexedDB quota fails) */}
      {storageWarning && (
        <div className="bg-[#FFF4E5] border-b border-[#E6B87A] px-4 py-1.5 flex items-center justify-between text-xs text-[#5C3A0D]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{storageWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => exportProjectJSON(project)}
            className="px-2.5 py-0.5 bg-[#141414] text-white text-[11px] font-medium"
          >
            Download JSON Backup
          </button>
        </div>
      )}

      {/* ======================== MAIN 3-COLUMN STUDIO BODY ======================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftSidebar
          project={project}
          activeTab={leftTab}
          onTabChange={setLeftTab}
          activeSlideIndex={safeSlideIndex}
          isAnalyzingCopy={isAnalyzingCopy}
          isAnalyzingRef={isAnalyzingRef}
          isRewriting={isRewriting}
          copyFeedback={copyFeedback}
          refFeedback={refFeedback}
          onUpdateProject={updateProject}
          onAnalyzeAndGenerate={handleAnalyzeAndGenerate}
          onRewriteActiveSlide={handleRewriteActiveSlide}
          onUpdateSlideCopy={handleUpdateSlideCopy}
          onSelectSlide={(idx) => {
            setActiveSlideIndex(idx);
            setSelectedIds([]);
          }}
          onAddSlide={handleAddSlide}
          onDuplicateSlide={handleDuplicateSlide}
          onDeleteSlide={handleDeleteSlide}
          onSplitSlide={handleSplitSlide}
          onMergeWithNext={handleMergeWithNext}
          onMoveSlide={handleMoveSlide}
          onToggleSlideLock={(idx) =>
            updateProject((p) => ({
              ...p,
              slides: p.slides.map((s, i) => (i === idx ? {...s, locked: !s.locked} : s)),
            }))
          }
          onChangeSlideRole={(idx, role: SlideRole) =>
            updateProject((p) => ({
              ...p,
              slides: p.slides.map((s, i) =>
                i === idx ? recomposeSlide(p, {...s, role}, i, p.slides.length) : s,
              ),
            }))
          }
          onCopyStyleToAll={(idx) =>
            updateProject((p) => {
              const src = p.slides[idx];
              if (!src) return p;
              return {
                ...p,
                globalGrid: {...src.grid},
                slides: p.slides.map((s) =>
                  s.locked
                    ? s
                    : {
                        ...s,
                        grid: {...src.grid},
                        texture: src.texture,
                        textureIntensity: src.textureIntensity,
                      },
                ),
              };
            })
          }
          onApplyArchetype={handleApplyArchetype}
          onRegenerateSlide={handleRegenerateSlide}
          onApplyStylePreset={handleApplyStylePreset}
          onSaveCustomStyle={handleSaveCustomStyle}
          onApplyPalette={handleApplyPalette}
          onToggleSlideInvert={handleToggleSlideInvert}
          onAutoFixContrast={handleAutoFixContrast}
          onUpdateCreativeControls={handleUpdateCreativeControls}
          onUpdateSlideGrid={(patch, applyAll) =>
            updateProject((p) => ({
              ...p,
              globalGrid: applyAll ? {...p.globalGrid, ...patch} : p.globalGrid,
              slides: p.slides.map((s, idx) =>
                applyAll || idx === safeSlideIndex ? {...s, grid: {...s.grid, ...patch}} : s,
              ),
            }))
          }
          onUpdateSlideTexture={(texture: TextureType, intensity: number, applyAll) =>
            updateProject((p) => ({
              ...p,
              slides: p.slides.map((s, idx) =>
                applyAll || idx === safeSlideIndex
                  ? {...s, texture, textureIntensity: intensity}
                  : s,
              ),
            }))
          }
          onUpdateSlideBackground={(patch: Partial<SlideBackgroundConfig>, applyAll, commitHistory = true) =>
            updateProject(
              (p) => ({
                ...p,
                slides: p.slides.map((s, idx) => {
                  if (!applyAll && idx !== safeSlideIndex) return s;
                  const fallbackAsset =
                    p.assets.find((a) => a.id === s.assetId) ||
                    p.assets[idx % Math.max(1, p.assets.length)];
                  const prevBg = s.background;
                  const baseBg: SlideBackgroundConfig = prevBg || {
                    mode: 'solid',
                    arrangement: 'full-bleed',
                    scrim: 'dark-scrim',
                    scrimOpacity: 45,
                    treatment: 'matte',
                    treatmentIntensity: 75,
                    brightness: 96,
                    contrast: 108,
                    blur: 0,
                    scale: 1.04,
                    panX: 0,
                    panY: 0,
                    gradientDirection: 'vertical',
                    gradientColorA: p.tokens.background,
                    gradientColorB: p.tokens.surface,
                  };
                  const nextBg: SlideBackgroundConfig = {...baseBg, ...patch};
                  if (nextBg.mode === 'photo' && !nextBg.photoSrc && fallbackAsset) {
                    const isFallbackGif = fallbackAsset.kind === 'gif' || isGifSource(fallbackAsset.src);
                    nextBg.photoAssetId = fallbackAsset.id;
                    nextBg.photoSrc = fallbackAsset.src;
                    if (isFallbackGif) {
                      nextBg.gifPlayback = nextBg.gifPlayback || 'loop';
                      nextBg.gifSpeed = nextBg.gifSpeed || 1;
                    }
                  }
                  const structuralBgChange =
                    (patch.mode !== undefined && patch.mode !== (prevBg?.mode || 'solid')) ||
                    (patch.arrangement !== undefined &&
                      patch.arrangement !== (prevBg?.arrangement || 'full-bleed'));
                  if (!structuralBgChange) {
                    return {...s, background: nextBg};
                  }
                  return recomposeSlide(p, {...s, background: nextBg}, idx, p.slides.length, {
                    background: nextBg,
                  });
                }),
              }),
              commitHistory,
            )
          }
          onAssignBackgroundPhoto={(asset: AssetItem, applyAll) =>
            updateProject((p) => ({
              ...p,
              slides: p.slides.map((s, idx) => {
                if (!applyAll && idx !== safeSlideIndex) return s;
                const isGif = asset.kind === 'gif' || isGifSource(asset.src);
                const baseBg: SlideBackgroundConfig = s.background || {
                  mode: 'photo',
                  arrangement: 'full-bleed',
                  scrim: 'dark-scrim',
                  scrimOpacity: isGif ? 35 : 48,
                  treatment: isGif ? 'none' : 'matte',
                  treatmentIntensity: isGif ? 0 : 75,
                  blur: 0,
                  brightness: 98,
                  contrast: 106,
                  scale: 1.04,
                  panX: 0,
                  panY: 0,
                };
                const nextBg: SlideBackgroundConfig = {
                  ...baseBg,
                  mode: 'photo',
                  photoAssetId: asset.id,
                  photoSrc: asset.src,
                  treatment: isGif ? 'none' : baseBg.treatment,
                  gifPlayback: isGif ? 'loop' : undefined,
                  gifSpeed: isGif ? baseBg.gifSpeed || 1 : undefined,
                };
                if (s.background?.mode === 'photo') {
                  return {...s, background: nextBg};
                }
                return recomposeSlide(p, {...s, background: nextBg}, idx, p.slides.length, {
                  background: nextBg,
                });
              }),
            }))
          }
          onUpdateSlideChrome={(chromeStyle: EditorialChromeStyle, applyAll) =>
            updateProject((p) => ({
              ...p,
              slides: p.slides.map((s, idx) =>
                applyAll || idx === safeSlideIndex
                  ? recomposeSlide(p, {...s, chromeStyle}, idx, p.slides.length, {chromeStyle})
                  : s,
              ),
            }))
          }
          onInsertElement={handleInsertElement}
          onAssignSlidePhoto={(asset) =>
            updateProject((p) => ({
              ...p,
              slides: p.slides.map((s, idx) => {
                if (idx !== safeSlideIndex) return s;
                const isGif = asset.kind === 'gif' || isGifSource(asset.src);
                const hasImg = s.elements.some((e) => e.type === 'image');
                if (hasImg) {
                  return {
                    ...s,
                    assetId: asset.id,
                    elements: s.elements.map((e) => {
                      if (e.type !== 'image' || e.lockedContent) return e;
                      const shouldPreserveColor =
                        isGif &&
                        !e.lockedStyle &&
                        (e.treatment === 'grayscale' || e.treatment === 'monochrome') &&
                        e.saturation === 0;
                      return {
                        ...e,
                        assetId: asset.id,
                        src: asset.src,
                        alt: asset.name,
                        gifPlayback: isGif ? 'loop' : undefined,
                        gifSpeed: isGif ? e.gifSpeed || 1 : undefined,
                        ...(shouldPreserveColor
                          ? {treatment: 'none' as const, treatmentIntensity: 0, saturation: 100}
                          : {}),
                      };
                    }),
                  };
                }
                const recomposed = recomposeSlide(
                  p,
                  {...s, assetId: asset.id},
                  idx,
                  p.slides.length,
                  {archetypeId: 'editorial-lookbook-spread'},
                );
                if (!isGif) return recomposed;
                return {
                  ...recomposed,
                  elements: recomposed.elements.map((e) =>
                    e.type === 'image'
                      ? {
                          ...e,
                          gifPlayback: 'loop',
                          gifSpeed: 1,
                          treatment: 'none',
                          treatmentIntensity: 0,
                          saturation: 100,
                        }
                      : e,
                  ),
                };
              }),
            }))
          }
          onUploadAssets={handleUploadAssets}
          onAnalyzeReferenceFiles={handleAnalyzeReferenceFiles}
          onApplyReferenceProfile={handleApplyReferenceProfile}
          onDeleteReferenceProfile={(id) =>
            updateProject((p) => ({
              ...p,
              activeReferenceId: p.activeReferenceId === id ? undefined : p.activeReferenceId,
              references: p.references.filter((r) => r.id !== id),
            }))
          }
        />

        {/* Center Workspace */}
        {workspaceMode === 'editor' ? (
          <CanvasEditor
            slide={activeSlide}
            customFonts={project.customFonts}
            selectedIds={selectedIds}
            onSelectIds={setSelectedIds}
            onUpdateElements={handleUpdateActiveElements}
            onToggleEditorGuides={() =>
              updateProject(
                (p) => ({
                  ...p,
                  slides: p.slides.map((s, i) =>
                    i === safeSlideIndex
                      ? {...s, grid: {...s.grid, visibleInEditor: !s.grid.visibleInEditor}}
                      : s,
                  ),
                }),
                false,
              )
            }
            onToggleSnap={() =>
              updateProject(
                (p) => ({
                  ...p,
                  slides: p.slides.map((s, i) =>
                    i === safeSlideIndex
                      ? {...s, grid: {...s.grid, snapEnabled: !s.grid.snapEnabled}}
                      : s,
                  ),
                }),
                false,
              )
            }
            onQuickAdd={handleQuickAdd}
            onDuplicateSelected={handleDuplicateSelected}
            onDeleteSelected={handleDeleteSelected}
            onUndo={handleUndo}
            onRedo={handleRedo}
          />
        ) : (
          <WorkspaceViews
            mode={workspaceMode}
            project={project}
            activeSlideIndex={safeSlideIndex}
            onSelectSlide={(idx, openEditor) => {
              setActiveSlideIndex(idx);
              setSelectedIds([]);
              if (openEditor) setWorkspaceMode('editor');
            }}
            onChangeSlideArchetype={handleApplyArchetype}
            onRegenerateSlide={handleRegenerateSlide}
            onResetSlideBaseline={(idx) =>
              updateProject((p) => ({
                ...p,
                slides: p.slides.map((s, i) =>
                  i === idx && s.baselineElements
                    ? {...s, elements: s.baselineElements.map((e) => ({...e}))}
                    : s,
                ),
              }))
            }
          />
        )}

        {/* Right Contextual Inspector & Layers */}
        <RightInspector
          project={project}
          slide={activeSlide}
          selectedIds={selectedIds}
          onSelectIds={setSelectedIds}
          onUpdateElements={handleUpdateActiveElements}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={handleDeleteSelected}
          onAutoFixSlide={() =>
            handleUpdateActiveElements(
              (els) =>
                autoResolveSlideElements(
                  els,
                  getEffectiveSlideBackgroundColor(activeSlide),
                  activeSlide.grid.marginBottom,
                  project.customFonts,
                ),
              true,
            )
          }
          onSplitSlide={() => handleSplitSlide(safeSlideIndex)}
        />
      </div>

      {/* ======================== BOTTOM SLIDE FILMSTRIP ======================== */}
      <BottomFilmstrip
        project={project}
        activeSlideIndex={safeSlideIndex}
        onSelectSlide={(idx) => {
          setActiveSlideIndex(idx);
          setSelectedIds([]);
        }}
        onReorderSlide={handleMoveSlide}
        onAddSlide={handleAddSlide}
        onDuplicateSlide={handleDuplicateSlide}
        onDeleteSlide={handleDeleteSlide}
      />

      {/* ======================== MODALS ======================== */}
      {showExportModal && (
        <ExportModal
          project={project}
          activeSlideIndex={safeSlideIndex}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {showProjectsModal && (
        <ProjectsModal
          currentProject={project}
          savedProjects={savedProjects}
          brandKit={brandKit}
          onClose={() => setShowProjectsModal(false)}
          onNewProject={() => {
            const fresh = createSampleProject(`NGAWISM — Issue ${savedProjects.length + 1}`);
            setProject(fresh);
            setActiveSlideIndex(0);
            setSelectedIds([]);
            setPast([]);
            setFuture([]);
          }}
          onLoadProject={(proj) => {
            const existingIds = new Set((proj.assets || []).map((a) => a.id));
            const migratedSlides = (proj.slides || []).map((s) => {
              const norm = normalizeLegacyArchetype(s.archetypeId, s.layoutVariant);
              return {
                ...s,
                archetypeId: norm.archetypeId,
                layoutVariant: norm.variant,
              };
            });
            setProject({
              ...proj,
              seriesLabel:
                !proj.seriesLabel || /^RASTER\b/i.test(proj.seriesLabel)
                  ? 'NGAWISM'
                  : proj.seriesLabel,
              authorHandle:
                !proj.authorHandle || proj.authorHandle === '@raster.editorial'
                  ? '@andkeditorial'
                  : proj.authorHandle,
              slides: migratedSlides,
              assets: [
                ...(proj.assets || []),
                ...CURATED_EDITORIAL_PHOTO_LIBRARY.filter((a) => !existingIds.has(a.id)),
              ],
            });
            setActiveSlideIndex(0);
            setSelectedIds([]);
            setPast([]);
            setFuture([]);
          }}
          onDuplicateProject={() => {
            const copy: CarouselProject = {
              ...project,
              id: `proj-${Date.now()}`,
              name: `${project.name} (Copy)`,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            setProject(copy);
          }}
          onDeleteProject={async (id) => {
            await deleteProjectFromStorage(id);
            const list = await listStoredProjects();
            setSavedProjects(list);
          }}
          onImportProject={(proj) => {
            setProject(proj);
            setActiveSlideIndex(0);
            setSelectedIds([]);
          }}
          onSaveBrandKit={async () => {
            const kit: BrandKit = {
              id: `kit-${Date.now()}`,
              name: `${project.name} Brand Kit`,
              tokens: {...project.tokens},
              typography: project.typography,
              handleText: project.authorHandle,
            };
            await saveBrandKit(kit);
            setBrandKit(kit);
          }}
          onApplyBrandKit={() => {
            if (!brandKit) return;
            updateProject((p) => {
              const nextProj: CarouselProject = {
                ...p,
                tokens: {...brandKit.tokens},
                typography: brandKit.typography,
                authorHandle: brandKit.handleText || p.authorHandle,
              };
              return {
                ...nextProj,
                slides: nextProj.slides.map((s, idx) =>
                  s.locked ? s : recomposeSlide(nextProj, s, idx, nextProj.slides.length),
                ),
              };
            });
          }}
        />
      )}
    </div>
  );
}
