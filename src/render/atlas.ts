/** 图集与纹理加载：只消费运行时资产清单提供的路径，正式构建不含占位条目。 */
import { Assets, Texture } from 'pixi.js';

export interface AtlasEntry {
  readonly id: string;
  readonly url: string;
}

export interface AtlasManifest {
  readonly entries: readonly AtlasEntry[];
}

export interface Atlas {
  readonly textures: ReadonlyMap<string, Texture>;
}

export type TextureLoader = (url: string) => Promise<Texture>;

export function createAtlasManifest(
  entries: readonly {
    readonly id: string;
    readonly kind?: string;
    readonly paths: readonly string[];
  }[],
  base = './',
): AtlasManifest {
  return {
    entries: entries
      // 字体等非纹理资产由 CSS @font-face 加载，不进入 PixiJS 纹理图集（Issue #166）。
      .filter((entry) => entry.kind !== 'font' && entry.paths.length > 0)
      .map((entry) => ({
        id: entry.id,
        url: `${base}${entry.paths[0]}`,
      })),
  };
}

const loadPixiTexture: TextureLoader = (url) => Assets.load<Texture>(url);

export async function loadAtlas(
  manifest: AtlasManifest,
  loader: TextureLoader = loadPixiTexture,
): Promise<Atlas> {
  const textures = new Map<string, Texture>();
  for (const entry of manifest.entries) {
    textures.set(entry.id, await loader(entry.url));
  }
  return { textures };
}

export function getTexture(atlas: Atlas, id: string): Texture | undefined {
  return atlas.textures.get(id);
}
