import { useEffect, useState } from 'react';
import { LinearFilter, NearestFilter, SRGBColorSpace, type Texture, TextureLoader } from 'three';

const loader = new TextureLoader();

interface TextureOptions {
  /** Colour imagery in sRGB. Off for masks and data. */
  srgb?: boolean;
  /** Exact texel values (e.g. region ids): no filtering, no mipmaps. */
  data?: boolean;
}

function load(url: string, { srgb = true, data = false }: TextureOptions): Promise<Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (texture) => {
        if (data) {
          texture.minFilter = NearestFilter;
          texture.magFilter = NearestFilter;
          texture.generateMipmaps = false;
        } else {
          if (srgb) texture.colorSpace = SRGBColorSpace;
          texture.anisotropy = 8;
          texture.minFilter = LinearFilter;
        }
        resolve(texture);
      },
      undefined,
      () => {
        reject(new Error(`Failed to load texture ${url}`));
      },
    );
  });
}

/**
 * Loads a small texture first and swaps in the large one when it arrives, so the
 * globe appears in well under a second and sharpens afterwards.
 */
export function useProgressiveTexture(
  urls: readonly string[],
  { srgb = true, data = false }: TextureOptions = {},
): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(null);
  const key = urls.join('|');
  useEffect(() => {
    const run = { cancelled: false };
    let current: Texture | null = null;
    void (async () => {
      for (const url of key.split('|')) {
        try {
          const next = await load(url, { srgb, data });
          if (run.cancelled) {
            next.dispose();
            return;
          }
          current?.dispose();
          current = next;
          setTexture(next);
        } catch (error) {
          console.error(error);
        }
      }
    })();
    return () => {
      run.cancelled = true;
      current?.dispose();
    };
  }, [key, srgb, data]);
  return texture;
}
