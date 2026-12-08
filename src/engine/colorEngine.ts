import {ColorHarmonyMode, ColorTokens, PalettePreset} from '../types/scene';

// Built directly from the user's attached reference color palette sheets + Swiss editorial extensions
export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'swiss-vermilion',
    name: 'Swiss Vermilion',
    category: 'Swiss Classic',
    swatches: ['#F1EEE5', '#191919', '#E63B25', '#AAA69D', '#E4B343'],
    tokens: {
      background: '#F1EEE5',
      surface: '#E6E2D7',
      primaryAccent: '#E63B25',
      secondaryAccent: '#E4B343',
      tertiaryAccent: '#AAA69D',
      primaryText: '#191919',
      secondaryText: '#3A3834',
      mutedText: '#6F6C64',
      border: '#C9C4B8',
    },
  },
  {
    id: 'international-blue',
    name: 'International Blue',
    category: 'Swiss Classic',
    swatches: ['#F1F0E9', '#151515', '#1648D4', '#A4B9DC', '#D9B84C'],
    tokens: {
      background: '#F1F0E9',
      surface: '#E5E4DC',
      primaryAccent: '#1648D4',
      secondaryAccent: '#D9B84C',
      tertiaryAccent: '#A4B9DC',
      primaryText: '#151515',
      secondaryText: '#34363C',
      mutedText: '#666970',
      border: '#C7C9CE',
    },
  },
  {
    id: 'bauhaus-modernist',
    name: 'Bauhaus Modernist',
    category: 'Bauhaus',
    swatches: ['#EFE9DC', '#191919', '#DA3529', '#17499E', '#E9B919'],
    tokens: {
      background: '#EFE9DC',
      surface: '#E4DCCB',
      primaryAccent: '#DA3529',
      secondaryAccent: '#17499E',
      tertiaryAccent: '#E9B919',
      primaryText: '#191919',
      secondaryText: '#33312E',
      mutedText: '#6B665D',
      border: '#C8BFA9',
    },
  },
  {
    id: 'editorial-archive',
    name: 'Editorial Archive',
    category: 'Archival',
    swatches: ['#E8E2D6', '#24231F', '#8D3029', '#8C8D7C', '#B8A17C'],
    tokens: {
      background: '#E8E2D6',
      surface: '#DDD6C7',
      primaryAccent: '#8D3029',
      secondaryAccent: '#8C8D7C',
      tertiaryAccent: '#B8A17C',
      primaryText: '#24231F',
      secondaryText: '#44423A',
      mutedText: '#6E6C60',
      border: '#C3BCA9',
    },
  },
  {
    id: 'industrial-orange',
    name: 'Industrial Orange',
    category: 'Neo-Swiss',
    swatches: ['#EAE7DF', '#20221F', '#F24D19', '#92988D', '#D3BFA3'],
    tokens: {
      background: '#EAE7DF',
      surface: '#DFDBD1',
      primaryAccent: '#F24D19',
      secondaryAccent: '#92988D',
      tertiaryAccent: '#D3BFA3',
      primaryText: '#20221F',
      secondaryText: '#3E413C',
      mutedText: '#6B6F67',
      border: '#C4C0B6',
    },
  },
  {
    id: 'muted-contemporary',
    name: 'Muted Contemporary',
    category: 'Minimalist',
    swatches: ['#EDECE4', '#222720', '#657A53', '#A6B3A1', '#B8A27D'],
    tokens: {
      background: '#EDECE4',
      surface: '#E1E0D6',
      primaryAccent: '#657A53',
      secondaryAccent: '#B8A27D',
      tertiaryAccent: '#A6B3A1',
      primaryText: '#222720',
      secondaryText: '#3F463D',
      mutedText: '#676E64',
      border: '#C6C8BE',
    },
  },
  {
    id: 'monochrome-signal',
    name: 'Monochrome Signal',
    category: 'Dark Editorial',
    swatches: ['#181818', '#F0F0EB', '#E83C2F', '#9B9B9B', '#4C4C4C'],
    tokens: {
      background: '#181818',
      surface: '#242424',
      primaryAccent: '#E83C2F',
      secondaryAccent: '#9B9B9B',
      tertiaryAccent: '#4C4C4C',
      primaryText: '#F0F0EB',
      secondaryText: '#CFCFCA',
      mutedText: '#9B9B9B',
      border: '#3C3C3C',
    },
  },
  {
    id: 'neo-swiss-acid',
    name: 'Neo-Swiss Acid',
    category: 'Experimental',
    swatches: ['#EAEAE3', '#141414', '#D4E828', '#405CBA', '#A1A29D'],
    tokens: {
      background: '#EAEAE3',
      surface: '#DFDFD6',
      primaryAccent: '#405CBA',
      secondaryAccent: '#D4E828',
      tertiaryAccent: '#A1A29D',
      primaryText: '#141414',
      secondaryText: '#323230',
      mutedText: '#686965',
      border: '#C3C4BC',
    },
  },
  {
    id: 'editorial-burgundy',
    name: 'Editorial Burgundy',
    category: 'Magazine',
    swatches: ['#F2EDE4', '#24201F', '#752B3C', '#B19B91', '#D4B578'],
    tokens: {
      background: '#F2EDE4',
      surface: '#E7E0D5',
      primaryAccent: '#752B3C',
      secondaryAccent: '#D4B578',
      tertiaryAccent: '#B19B91',
      primaryText: '#24201F',
      secondaryText: '#47403E',
      mutedText: '#736864',
      border: '#CEC3B8',
    },
  },
  {
    id: 'gallery-stark',
    name: 'Gallery Stark',
    category: 'Minimalist',
    swatches: ['#FFFFFF', '#111111', '#111111', '#7A7A7A', '#E5E5E5'],
    tokens: {
      background: '#FFFFFF',
      surface: '#F4F4F2',
      primaryAccent: '#111111',
      secondaryAccent: '#525252',
      tertiaryAccent: '#D4D4D4',
      primaryText: '#111111',
      secondaryText: '#383838',
      mutedText: '#6B6B6B',
      border: '#DCDCDC',
    },
  },
  {
    id: 'zurich-ochre',
    name: 'Zürich Ochre',
    category: 'Swiss Classic',
    swatches: ['#E7B91E', '#141414', '#141414', '#F4F1E8', '#B88E0B'],
    tokens: {
      background: '#E7B91E',
      surface: '#DBAD16',
      primaryAccent: '#141414',
      secondaryAccent: '#F4F1E8',
      tertiaryAccent: '#9A7506',
      primaryText: '#141414',
      secondaryText: '#2A2411',
      mutedText: '#4E421A',
      border: '#B89112',
    },
  },
  {
    id: 'obsidian-mono',
    name: 'Obsidian Archive',
    category: 'Dark Editorial',
    swatches: ['#0E0E0E', '#F3F2ED', '#F24D19', '#6B6B68', '#2A2A28'],
    tokens: {
      background: '#0E0E0E',
      surface: '#1A1A19',
      primaryAccent: '#F24D19',
      secondaryAccent: '#D9B84C',
      tertiaryAccent: '#484845',
      primaryText: '#F3F2ED',
      secondaryText: '#CBCAC3',
      mutedText: '#8E8D86',
      border: '#32322F',
    },
  },
  {
    id: 'kyoto-oat-espresso',
    name: 'Kyoto Oat & Espresso',
    category: 'Cafe Editorial',
    swatches: ['#F3EDE2', '#261D17', '#8C4A27', '#C9B79C', '#566454'],
    tokens: {
      background: '#F3EDE2',
      surface: '#E8DFD0',
      primaryAccent: '#8C4A27',
      secondaryAccent: '#566454',
      tertiaryAccent: '#C9B79C',
      primaryText: '#261D17',
      secondaryText: '#493B31',
      mutedText: '#7B6B5E',
      border: '#D2C6B4',
    },
  },
  {
    id: 'tokyo-midnight-amber',
    name: 'Tokyo Night Nocturne',
    category: 'City Cinema',
    swatches: ['#0D1117', '#F2F1EC', '#E39A3B', '#4A6FA5', '#222A36'],
    tokens: {
      background: '#0D1117',
      surface: '#171E29',
      primaryAccent: '#E39A3B',
      secondaryAccent: '#4A6FA5',
      tertiaryAccent: '#394659',
      primaryText: '#F2F1EC',
      secondaryText: '#C9CCD1',
      mutedText: '#8A93A2',
      border: '#2D3748',
    },
  },
  {
    id: 'parisian-newsprint',
    name: 'Parisian Print Review',
    category: 'Magazine',
    swatches: ['#F6F1E7', '#1E1D1B', '#7B232E', '#2F4838', '#C6B9A3'],
    tokens: {
      background: '#F6F1E7',
      surface: '#EAE2D3',
      primaryAccent: '#7B232E',
      secondaryAccent: '#2F4838',
      tertiaryAccent: '#C6B9A3',
      primaryText: '#1E1D1B',
      secondaryText: '#3E3B36',
      mutedText: '#6F695F',
      border: '#CFC4B1',
    },
  },
  {
    id: 'berlin-cobalt-zine',
    name: 'Berlin Culture Zine',
    category: 'Experimental',
    swatches: ['#EFECE6', '#101218', '#1C3FE0', '#D94B2B', '#A9B7D9'],
    tokens: {
      background: '#EFECE6',
      surface: '#E2DFD6',
      primaryAccent: '#1C3FE0',
      secondaryAccent: '#D94B2B',
      tertiaryAccent: '#A9B7D9',
      primaryText: '#101218',
      secondaryText: '#2A2F3D',
      mutedText: '#5F6678',
      border: '#C2C4CA',
    },
  },
  {
    id: 'mediterranean-limestone',
    name: 'Mediterranean Daylight',
    category: 'Lifestyle',
    swatches: ['#F7F3EA', '#23241F', '#B65233', '#496656', '#DFC9A6'],
    tokens: {
      background: '#F7F3EA',
      surface: '#EDE6D6',
      primaryAccent: '#B65233',
      secondaryAccent: '#496656',
      tertiaryAccent: '#DFC9A6',
      primaryText: '#23241F',
      secondaryText: '#44453C',
      mutedText: '#747467',
      border: '#D5CBB7',
    },
  },
  {
    id: 'matcha-ceramic-studio',
    name: 'Matcha & Ceramic',
    category: 'Cafe Editorial',
    swatches: ['#ECEEE7', '#1C221B', '#4F6D4A', '#9E7B56', '#BAC4B3'],
    tokens: {
      background: '#ECEEE7',
      surface: '#DFE3D8',
      primaryAccent: '#4F6D4A',
      secondaryAccent: '#9E7B56',
      tertiaryAccent: '#BAC4B3',
      primaryText: '#1C221B',
      secondaryText: '#364034',
      mutedText: '#636E60',
      border: '#C4CABB',
    },
  },
];

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export function hexToRgb(hex: string): RGB {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({r, g, b}: RGB): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function rgbToHsl({r, g, b}: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  return {h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100)};
}

export function hslToRgb({h, s, l}: HSL): RGB {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;

  if (hn < 60) [rn, gn, bn] = [c, x, 0];
  else if (hn < 120) [rn, gn, bn] = [x, c, 0];
  else if (hn < 180) [rn, gn, bn] = [0, c, x];
  else if (hn < 240) [rn, gn, bn] = [0, x, c];
  else if (hn < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];

  return {
    r: Math.round((rn + m) * 255),
    g: Math.round((gn + m) * 255),
    b: Math.round((bn + m) * 255),
  };
}

export function hslToHex(hsl: HSL): string {
  return rgbToHex(hslToRgb(hsl));
}

export function hexToHsl(hex: string): HSL {
  return rgbToHsl(hexToRgb(hex));
}

export function relativeLuminance(hex: string): number {
  const {r, g, b} = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function isDarkColor(hex: string): boolean {
  return relativeLuminance(hex) < 0.28;
}

/**
 * Adjusts foreground lightness while preserving its hue & saturation character
 * until WCAG target contrast ratio is satisfied.
 */
export function ensureContrast(
  fgHex: string,
  bgHex: string,
  minRatio = 4.5,
): {hex: string; ratio: number; adjusted: boolean} {
  const current = getContrastRatio(fgHex, bgHex);
  if (current >= minRatio) {
    return {hex: fgHex, ratio: current, adjusted: false};
  }
  const hsl = hexToHsl(fgHex);
  const bgDark = isDarkColor(bgHex);
  let bestHex = fgHex;
  let bestRatio = current;

  for (let step = 1; step <= 40; step++) {
    const candidateL = bgDark
      ? Math.min(98, hsl.l + step * 2.5)
      : Math.max(4, hsl.l - step * 2.5);
    const candidateHex = hslToHex({h: hsl.h, s: hsl.s, l: candidateL});
    const ratio = getContrastRatio(candidateHex, bgHex);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestHex = candidateHex;
    }
    if (ratio >= minRatio) {
      return {hex: candidateHex, ratio, adjusted: true};
    }
  }
  return {hex: bestHex, ratio: bestRatio, adjusted: true};
}

export function getInvertedTokens(tokens: ColorTokens): ColorTokens {
  const darkBase = isDarkColor(tokens.background);
  if (!darkBase) {
    // Invert light archival paper into deep editorial charcoal/black
    const bg = tokens.primaryText;
    const text = tokens.background;
    const accentFix = ensureContrast(tokens.primaryAccent, bg, 3.0).hex;
    return {
      background: bg,
      surface: hslToHex({...hexToHsl(bg), l: Math.min(22, hexToHsl(bg).l + 7)}),
      primaryAccent: accentFix,
      secondaryAccent: tokens.secondaryAccent,
      tertiaryAccent: tokens.tertiaryAccent,
      primaryText: text,
      secondaryText: hslToHex({...hexToHsl(text), l: Math.max(72, hexToHsl(text).l - 10)}),
      mutedText: hslToHex({...hexToHsl(text), l: Math.max(58, hexToHsl(text).l - 28)}),
      border: hslToHex({...hexToHsl(bg), l: Math.min(34, hexToHsl(bg).l + 18)}),
    };
  }
  // Invert dark palette into light Swiss paper
  const bg = tokens.primaryText;
  const text = tokens.background;
  return {
    background: bg,
    surface: hslToHex({...hexToHsl(bg), l: Math.max(85, hexToHsl(bg).l - 5)}),
    primaryAccent: ensureContrast(tokens.primaryAccent, bg, 3.0).hex,
    secondaryAccent: tokens.secondaryAccent,
    tertiaryAccent: tokens.tertiaryAccent,
    primaryText: text,
    secondaryText: hslToHex({...hexToHsl(text), l: Math.min(30, hexToHsl(text).l + 14)}),
    mutedText: hslToHex({...hexToHsl(text), l: Math.min(46, hexToHsl(text).l + 30)}),
    border: hslToHex({...hexToHsl(bg), l: Math.max(72, hexToHsl(bg).l - 16)}),
  };
}

export function generateHarmonyTokens(
  baseAccentHex: string,
  mode: ColorHarmonyMode,
  darkMode = false,
): ColorTokens {
  const base = hexToHsl(baseAccentHex);
  const bg = darkMode ? '#161615' : '#F1EFE8';
  const surface = darkMode ? '#222220' : '#E6E3DA';
  const primaryText = darkMode ? '#F2F0EA' : '#161615';
  const secondaryText = darkMode ? '#C9C7BF' : '#3C3A36';
  const mutedText = darkMode ? '#929088' : '#6C6961';
  const border = darkMode ? '#383734' : '#C9C5BA';

  let primaryAccent = baseAccentHex;
  let secondaryAccent = hslToHex({h: (base.h + 30) % 360, s: Math.max(25, base.s - 15), l: base.l});
  let tertiaryAccent = hslToHex({h: base.h, s: 14, l: darkMode ? 35 : 70});

  switch (mode) {
    case 'monochromatic':
      secondaryAccent = hslToHex({h: base.h, s: Math.max(15, base.s - 25), l: Math.min(72, base.l + 18)});
      tertiaryAccent = hslToHex({h: base.h, s: Math.max(10, base.s - 40), l: Math.max(24, base.l - 18)});
      break;
    case 'analogous':
      secondaryAccent = hslToHex({h: (base.h + 28) % 360, s: base.s, l: Math.min(62, base.l + 6)});
      tertiaryAccent = hslToHex({h: (base.h + 332) % 360, s: Math.max(25, base.s - 18), l: 55});
      break;
    case 'complementary':
      secondaryAccent = hslToHex({h: (base.h + 180) % 360, s: Math.min(78, base.s), l: Math.min(55, Math.max(36, base.l))});
      tertiaryAccent = hslToHex({h: (base.h + 180) % 360, s: 22, l: darkMode ? 42 : 72});
      break;
    case 'split-complementary':
      secondaryAccent = hslToHex({h: (base.h + 150) % 360, s: Math.min(75, base.s), l: 48});
      tertiaryAccent = hslToHex({h: (base.h + 210) % 360, s: Math.min(70, base.s), l: 52});
      break;
    case 'triadic':
      secondaryAccent = hslToHex({h: (base.h + 120) % 360, s: Math.min(75, base.s), l: 45});
      tertiaryAccent = hslToHex({h: (base.h + 240) % 360, s: Math.min(75, base.s), l: 48});
      break;
    case 'tetradic':
      secondaryAccent = hslToHex({h: (base.h + 90) % 360, s: Math.min(72, base.s), l: 48});
      tertiaryAccent = hslToHex({h: (base.h + 180) % 360, s: Math.min(68, base.s), l: 50});
      break;
    case 'neutral-single':
      secondaryAccent = darkMode ? '#7E7D78' : '#9B988F';
      tertiaryAccent = darkMode ? '#43423F' : '#CFCBC0';
      break;
    case 'neutral-dual':
      secondaryAccent = hslToHex({h: (base.h + 165) % 360, s: Math.max(35, base.s - 10), l: 48});
      tertiaryAccent = darkMode ? '#52514C' : '#BAB6AA';
      break;
    case 'muted-editorial':
      primaryAccent = hslToHex({h: base.h, s: Math.min(42, base.s), l: Math.max(34, Math.min(48, base.l))});
      secondaryAccent = hslToHex({h: (base.h + 40) % 360, s: 24, l: 58});
      tertiaryAccent = hslToHex({h: (base.h + 200) % 360, s: 18, l: 64});
      break;
    case 'high-contrast-modernist':
      primaryAccent = hslToHex({h: base.h, s: Math.min(92, Math.max(70, base.s)), l: 48});
      secondaryAccent = darkMode ? '#F4F3EE' : '#141414';
      tertiaryAccent = hslToHex({h: (base.h + 50) % 360, s: 82, l: 52});
      break;
  }

  return {
    background: bg,
    surface,
    primaryAccent: ensureContrast(primaryAccent, bg, 3.0).hex,
    secondaryAccent,
    tertiaryAccent,
    primaryText,
    secondaryText,
    mutedText,
    border,
  };
}

/**
 * Extracts dominant neutral & accent color tokens from an uploaded image data URL
 * directly in the browser using canvas pixel quantization.
 */
export async function extractPaletteFromImage(src: string): Promise<ColorTokens> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 48;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(PALETTE_PRESETS[0].tokens);
        return;
      }
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      const buckets = new Map<string, {r: number; g: number; b: number; count: number}>();
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 180) continue;
        const rq = Math.round(data[i] / 24) * 24;
        const gq = Math.round(data[i + 1] / 24) * 24;
        const bq = Math.round(data[i + 2] / 24) * 24;
        const key = `${rq},${gq},${bq}`;
        const existing = buckets.get(key);
        if (existing) {
          existing.r += data[i];
          existing.g += data[i + 1];
          existing.b += data[i + 2];
          existing.count += 1;
        } else {
          buckets.set(key, {r: data[i], g: data[i + 1], b: data[i + 2], count: 1});
        }
      }

      const sorted = Array.from(buckets.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 24)
        .map((c) => {
          const rgb = {r: c.r / c.count, g: c.g / c.count, b: c.b / c.count};
          const hex = rgbToHex(rgb);
          return {hex, hsl: rgbToHsl(rgb), lum: relativeLuminance(hex)};
        });

      const lightest = [...sorted].sort((a, b) => b.lum - a.lum)[0]?.hex || '#F1EEE5';
      const darkest = [...sorted].sort((a, b) => a.lum - b.lum)[0]?.hex || '#181818';
      const mostSaturated = [...sorted].sort((a, b) => b.hsl.s - a.hsl.s);

      const primaryAccent = mostSaturated[0]?.hsl.s > 18 ? mostSaturated[0].hex : '#E63B25';
      const secondaryAccent = mostSaturated[1]?.hsl.s > 14 ? mostSaturated[1].hex : '#AAA69D';
      const tertiaryAccent = mostSaturated[2]?.hex || '#D4B578';

      const bg = relativeLuminance(lightest) > 0.55 ? lightest : '#F1EEE5';
      const primaryText = ensureContrast(darkest, bg, 7.0).hex;

      resolve({
        background: bg,
        surface: hslToHex({...hexToHsl(bg), l: Math.max(82, hexToHsl(bg).l - 5)}),
        primaryAccent: ensureContrast(primaryAccent, bg, 3.0).hex,
        secondaryAccent,
        tertiaryAccent,
        primaryText,
        secondaryText: ensureContrast(
          hslToHex({...hexToHsl(primaryText), l: Math.min(35, hexToHsl(primaryText).l + 15)}),
          bg,
          5.0,
        ).hex,
        mutedText: ensureContrast(
          hslToHex({...hexToHsl(primaryText), l: Math.min(48, hexToHsl(primaryText).l + 28)}),
          bg,
          4.5,
        ).hex,
        border: hslToHex({...hexToHsl(bg), l: Math.max(70, hexToHsl(bg).l - 16)}),
      });
    };
    img.onerror = () => resolve(PALETTE_PRESETS[0].tokens);
    img.src = src;
  });
}

export const COLOR_HARMONY_LABELS: Record<ColorHarmonyMode, string> = {
  monochromatic: 'Monochromatic',
  analogous: 'Analogous',
  complementary: 'Complementary',
  'split-complementary': 'Split Complementary',
  triadic: 'Triadic',
  tetradic: 'Tetradic',
  'neutral-single': 'Neutral + Single Accent',
  'neutral-dual': 'Neutral + Dual Accents',
  'muted-editorial': 'Muted Editorial',
  'high-contrast-modernist': 'High-Contrast Modernist',
};
