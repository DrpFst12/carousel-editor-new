declare module 'gifenc' {
  export type PaletteColor = [number, number, number];

  export interface GifEncoderInstance {
    reset: () => void;
    finish: () => void;
    bytes: () => Uint8Array;
    bytesView: () => Uint8Array;
    writeFrame: (
      index: Uint8Array,
      width: number,
      height: number,
      opts?: {
        transparent?: boolean;
        transparentIndex?: number;
        delay?: number;
        palette?: PaletteColor[] | null;
        repeat?: number;
        colorDepth?: number;
        dispose?: number;
      },
    ) => void;
  }

  export function GIFEncoder(opt?: {initialCapacity?: number; auto?: boolean}): GifEncoderInstance;
  export function quantize(
    rgba: Uint8ClampedArray | Uint8Array,
    maxColors: number,
    opts?: {format?: string; oneBitAlpha?: boolean; clearAlpha?: boolean},
  ): PaletteColor[];
  export function applyPalette(
    rgba: Uint8ClampedArray | Uint8Array,
    palette: PaletteColor[],
    format?: string,
  ): Uint8Array;
}
