import {
  FontCategory,
  FontDefinition,
  TypographyRole,
  TypographySystem,
} from '../types/scene';

export const BUILTIN_FONTS: FontDefinition[] = [
  // Swiss and Grotesk Sans Serif
  {family: 'Archivo', label: 'Archivo', category: 'swiss-grotesk', weights: [400, 500, 600, 700, 800], fallback: 'sans-serif'},
  {family: 'Public Sans', label: 'Public Sans', category: 'swiss-grotesk', weights: [400, 500, 600, 700, 800], fallback: 'sans-serif'},
  {family: 'IBM Plex Sans', label: 'IBM Plex Sans', category: 'swiss-grotesk', weights: [400, 500, 600, 700], fallback: 'sans-serif'},
  {family: 'Bricolage Grotesque', label: 'Bricolage Grotesque', category: 'swiss-grotesk', weights: [400, 500, 600, 700, 800], fallback: 'sans-serif'},
  {family: 'Manrope', label: 'Manrope', category: 'swiss-grotesk', weights: [400, 500, 600, 700, 800], fallback: 'sans-serif'},
  {family: 'Work Sans', label: 'Work Sans', category: 'swiss-grotesk', weights: [400, 500, 600, 700, 800], fallback: 'sans-serif'},
  {family: 'DM Sans', label: 'DM Sans', category: 'swiss-grotesk', weights: [400, 500, 600, 700], fallback: 'sans-serif'},
  {family: 'Space Grotesk', label: 'Space Grotesk', category: 'swiss-grotesk', weights: [400, 500, 600, 700], fallback: 'sans-serif'},
  {family: 'Inter', label: 'Inter', category: 'swiss-grotesk', weights: [400, 500, 600, 700, 800], fallback: 'sans-serif'},
  {family: 'Helvetica Neue', label: 'Helvetica Neue (System)', category: 'swiss-grotesk', weights: [400, 500, 700], fallback: 'Helvetica, Arial, sans-serif'},
  {family: 'Arial', label: 'Arial (System)', category: 'swiss-grotesk', weights: [400, 700], fallback: 'sans-serif'},

  // Condensed and Display Typography
  {family: 'Barlow Condensed', label: 'Barlow Condensed', category: 'condensed-display', weights: [500, 600, 700, 800], fallback: 'sans-serif'},
  {family: 'Anton', label: 'Anton', category: 'condensed-display', weights: [400], fallback: 'sans-serif'},
  {family: 'Oswald', label: 'Oswald', category: 'condensed-display', weights: [400, 500, 600, 700], fallback: 'sans-serif'},
  {family: 'Archivo Black', label: 'Archivo Black', category: 'condensed-display', weights: [400], fallback: 'sans-serif'},
  {family: 'Bebas Neue', label: 'Bebas Neue', category: 'condensed-display', weights: [400], fallback: 'sans-serif'},
  {family: 'League Spartan', label: 'League Spartan', category: 'condensed-display', weights: [500, 600, 700, 800], fallback: 'sans-serif'},
  {family: 'Roboto Condensed', label: 'Roboto Condensed', category: 'condensed-display', weights: [400, 600, 700], fallback: 'sans-serif'},
  {family: 'Saira Condensed', label: 'Saira Condensed', category: 'condensed-display', weights: [500, 600, 700, 800], fallback: 'sans-serif'},

  // Editorial Serif
  {family: 'Bodoni Moda', label: 'Bodoni Moda', category: 'editorial-serif', weights: [400, 500, 600, 700, 800], fallback: 'serif'},
  {family: 'Playfair Display', label: 'Playfair Display', category: 'editorial-serif', weights: [400, 500, 600, 700, 800], fallback: 'serif'},
  {family: 'Cormorant Garamond', label: 'Cormorant Garamond', category: 'editorial-serif', weights: [400, 600, 700], fallback: 'serif'},
  {family: 'Libre Baskerville', label: 'Libre Baskerville', category: 'editorial-serif', weights: [400, 700], fallback: 'serif'},
  {family: 'DM Serif Display', label: 'DM Serif Display', category: 'editorial-serif', weights: [400], fallback: 'serif'},
  {family: 'Instrument Serif', label: 'Instrument Serif', category: 'editorial-serif', weights: [400], fallback: 'serif'},
  {family: 'Newsreader', label: 'Newsreader', category: 'editorial-serif', weights: [400, 500, 600, 700], fallback: 'serif'},
  {family: 'Fraunces', label: 'Fraunces', category: 'editorial-serif', weights: [400, 500, 600, 700, 800], fallback: 'serif'},
  {family: 'Lora', label: 'Lora', category: 'editorial-serif', weights: [400, 500, 600, 700], fallback: 'serif'},

  // Monospace and Technical
  {family: 'IBM Plex Mono', label: 'IBM Plex Mono', category: 'monospace', weights: [400, 500, 600], fallback: 'monospace'},
  {family: 'Space Mono', label: 'Space Mono', category: 'monospace', weights: [400, 700], fallback: 'monospace'},
  {family: 'JetBrains Mono', label: 'JetBrains Mono', category: 'monospace', weights: [400, 500, 600], fallback: 'monospace'},
  {family: 'Roboto Mono', label: 'Roboto Mono', category: 'monospace', weights: [400, 500, 600], fallback: 'monospace'},
];

export interface FontPairingRecommendation {
  id: string;
  name: string;
  character: string;
  primaryFamily: string;
  secondaryFamily: string;
  technicalFamily: string;
}

export const INTELLIGENT_FONT_PAIRINGS: FontPairingRecommendation[] = [
  {
    id: 'swiss-classic',
    name: 'Zürich Grotesk',
    character: 'Clean Swiss modernism with crisp structural discipline',
    primaryFamily: 'Archivo',
    secondaryFamily: 'Public Sans',
    technicalFamily: 'IBM Plex Mono',
  },
  {
    id: 'neo-swiss-condensed',
    name: 'Basel Poster',
    character: 'High-impact condensed display paired with neutral neo-grotesk',
    primaryFamily: 'Barlow Condensed',
    secondaryFamily: 'IBM Plex Sans',
    technicalFamily: 'IBM Plex Mono',
  },
  {
    id: 'editorial-high-contrast',
    name: 'Milan Monograph',
    character: 'Sharp Didone serif headlines with refined editorial sans body',
    primaryFamily: 'Bodoni Moda',
    secondaryFamily: 'DM Sans',
    technicalFamily: 'Space Mono',
  },
  {
    id: 'experimental-grotesk',
    name: 'Zurich Avant-Garde',
    character: 'Expressive neo-grotesque display with technical mono metadata',
    primaryFamily: 'Bricolage Grotesque',
    secondaryFamily: 'Work Sans',
    technicalFamily: 'JetBrains Mono',
  },
  {
    id: 'brutalist-impact',
    name: 'Brutalist Broadsheet',
    character: 'Heavy condensed headline authority with dense utilitarian body',
    primaryFamily: 'Anton',
    secondaryFamily: 'IBM Plex Sans',
    technicalFamily: 'Roboto Mono',
  },
  {
    id: 'archival-serif',
    name: 'Gallery Catalogue',
    character: 'Literary serif poise with quiet archival sans captions',
    primaryFamily: 'Cormorant Garamond',
    secondaryFamily: 'Public Sans',
    technicalFamily: 'IBM Plex Mono',
  },
  {
    id: 'bauhaus-geometric',
    name: 'Dessau Construct',
    character: 'Geometric boldness with crisp modernist legibility',
    primaryFamily: 'League Spartan',
    secondaryFamily: 'Manrope',
    technicalFamily: 'Space Mono',
  },
  {
    id: 'literary-modern',
    name: 'Independent Press',
    character: 'Warm expressive serif display paired with clear editorial prose',
    primaryFamily: 'Fraunces',
    secondaryFamily: 'Lora',
    technicalFamily: 'IBM Plex Mono',
  },
];

export const FONT_CATEGORY_LABELS: Record<FontCategory, string> = {
  'swiss-grotesk': 'Swiss & Grotesk Sans',
  'condensed-display': 'Condensed & Display',
  'editorial-serif': 'Editorial Serif',
  monospace: 'Monospace & Technical',
  custom: 'Uploaded Custom Fonts',
};

export function createTypographySystem(
  primaryFamily: string,
  secondaryFamily: string,
  technicalFamily = 'IBM Plex Mono',
): TypographySystem {
  return {
    primaryFamily,
    secondaryFamily,
    technicalFamily,
    autoOpticalAdjustment: true,
    roles: {
      displayHeadline: {
        fontFamily: primaryFamily,
        fontWeight: 700,
        letterSpacing: -0.035,
        lineHeight: 0.96,
        textTransform: 'none',
      },
      primaryHeadline: {
        fontFamily: primaryFamily,
        fontWeight: 700,
        letterSpacing: -0.025,
        lineHeight: 1.02,
        textTransform: 'none',
      },
      secondaryHeadline: {
        fontFamily: primaryFamily,
        fontWeight: 700,
        letterSpacing: -0.015,
        lineHeight: 1.12,
        textTransform: 'none',
      },
      subheadline: {
        fontFamily: secondaryFamily,
        fontWeight: 500,
        letterSpacing: -0.005,
        lineHeight: 1.32,
        textTransform: 'none',
      },
      body: {
        fontFamily: secondaryFamily,
        fontWeight: 400,
        letterSpacing: 0,
        lineHeight: 1.48,
        textTransform: 'none',
      },
      pullQuote: {
        fontFamily: primaryFamily,
        fontWeight: 700,
        letterSpacing: -0.02,
        lineHeight: 1.15,
        textTransform: 'none',
      },
      caption: {
        fontFamily: secondaryFamily,
        fontWeight: 500,
        letterSpacing: 0.01,
        lineHeight: 1.35,
        textTransform: 'none',
      },
      footnote: {
        fontFamily: technicalFamily,
        fontWeight: 400,
        letterSpacing: 0.02,
        lineHeight: 1.35,
        textTransform: 'none',
      },
      metadata: {
        fontFamily: technicalFamily,
        fontWeight: 500,
        letterSpacing: 0.08,
        lineHeight: 1.25,
        textTransform: 'uppercase',
      },
      pageNumber: {
        fontFamily: technicalFamily,
        fontWeight: 600,
        letterSpacing: 0.04,
        lineHeight: 1,
        textTransform: 'none',
      },
      numericalHighlight: {
        fontFamily: primaryFamily,
        fontWeight: 700,
        letterSpacing: -0.04,
        lineHeight: 0.9,
        textTransform: 'none',
      },
    },
  };
}

export const TYPOGRAPHY_ROLE_LABELS: Record<TypographyRole, string> = {
  displayHeadline: 'Display Headline',
  primaryHeadline: 'Primary Headline',
  secondaryHeadline: 'Secondary Headline',
  subheadline: 'Subheadline',
  body: 'Body Copy',
  pullQuote: 'Pull Quote',
  caption: 'Caption',
  footnote: 'Footnote / Source',
  metadata: 'Metadata / Kicker',
  pageNumber: 'Page Number',
  numericalHighlight: 'Numerical Highlight',
};

export const MIN_READABLE_FONT_SIZE: Record<TypographyRole, number> = {
  displayHeadline: 52,
  primaryHeadline: 38,
  secondaryHeadline: 28,
  subheadline: 22,
  body: 20,
  pullQuote: 28,
  caption: 17,
  footnote: 15,
  metadata: 14,
  pageNumber: 15,
  numericalHighlight: 72,
};

const loadedCustomFamilies = new Set<string>();

export async function registerCustomFont(font: FontDefinition): Promise<boolean> {
  if (!font.dataUrl || loadedCustomFamilies.has(font.family)) {
    return true;
  }
  try {
    const face = new FontFace(font.family, `url(${font.dataUrl})`);
    const loaded = await face.load();
    document.fonts.add(loaded);
    loadedCustomFamilies.add(font.family);
    return true;
  } catch {
    return false;
  }
}

export async function ensureFontsLoaded(
  families: string[],
  customFonts: FontDefinition[] = [],
): Promise<void> {
  for (const cf of customFonts) {
    await registerCustomFont(cf);
  }
  const unique = Array.from(new Set(families.filter(Boolean)));
  await Promise.allSettled(
    unique.flatMap((fam) => [
      document.fonts.load(`400 32px "${fam}"`),
      document.fonts.load(`700 48px "${fam}"`),
    ]),
  );
  await document.fonts.ready;
}

export function getFontCssStack(family: string, customFonts: FontDefinition[] = []): string {
  const match =
    customFonts.find((f) => f.family === family) ||
    BUILTIN_FONTS.find((f) => f.family === family);
  const fallback = match?.fallback || 'sans-serif';
  return `"${family}", ${fallback}`;
}
