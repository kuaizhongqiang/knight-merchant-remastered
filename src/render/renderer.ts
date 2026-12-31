/** PixiJS 渲染管线：图层挂载、池化精灵、稳定深度排序与迷雾层（Q-06=B 占位冒烟）。 */
import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { getTexture, type Atlas } from './atlas.ts';
import { sortByDepth, type DepthEntry } from './depth.ts';
import { FOG_PRESENTATION, getFogCell, type FogState, type FogVisibility } from './fog.ts';
import { visibleBounds } from './camera.ts';
import { DEFAULT_ISO, tileToScreen, type IsoDimensions, type TileCoordinate } from './iso.ts';
import {
  attachLayer,
  createScene,
  SCENE_LAYERS,
  type SceneLayer,
  type SceneState,
} from './scene.ts';
import { createSpritePool, type SpritePool } from './sprite-pool.ts';
import type { CameraState } from './camera.ts';

export const GROUND_ATLAS_ID = 'placeholder-ground-tile';
export const BUILDING_ATLAS_ID = 'placeholder-building';
export const FOG_ATLAS_ID = 'placeholder-fog';

export type RenderEntityLayer = 'road' | 'building' | 'unit' | 'overlay';

export interface RenderEntity extends DepthEntry {
  /** 占位/回退纹理 id（正式纹理缺失时使用）。 */
  readonly atlasId: string;
  /** 资产计划 ID（按状态/动作/方向等选择的纹理优先使用它，缺失时回退 atlasId）。 */
  readonly assetId?: string;
  readonly layer?: RenderEntityLayer;
}

/** 场景中的实体图层顺序（低于 fog，overlay 在最上）。 */
export const RENDER_ENTITY_LAYERS: readonly RenderEntityLayer[] = [
  'road',
  'building',
  'unit',
  'overlay',
];

export interface RenderFrameInput {
  readonly camera: CameraState;
  readonly fog: FogState;
  readonly entities?: readonly RenderEntity[];
  readonly selectedTile?: TileCoordinate | null;
}

export interface RenderFrameStats {
  readonly frame: number;
  readonly spriteCount: number;
  readonly fogCells: Readonly<Record<FogVisibility, number>>;
  readonly depthOrder: readonly string[];
  readonly layers: readonly SceneLayer[];
}

export interface RendererOptions {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
  readonly atlas: Atlas;
  readonly iso?: IsoDimensions;
}

interface RenderCache {
  readonly fogGraphics: Graphics;
  readonly selectionGraphics: Graphics;
  camera: CameraState | null;
  fog: FogState | null;
  entities: readonly RenderEntity[] | null;
  selectedTile: TileCoordinate | null | undefined;
  width: number;
  height: number;
  boundsKey: string;
  orderedTiles: readonly DepthEntry[];
  fogCounts: Record<FogVisibility, number>;
  fogVersion: string;
  lastSpriteSource: 'none' | 'ground';
  lastEntitySource: 'none' | 'entities';
  entitiesForSprites: readonly RenderEntity[] | null;
}

export interface RendererState {
  readonly app: Application;
  readonly layers: Readonly<Record<SceneLayer, Container>>;
  readonly sceneState: SceneState;
  readonly atlas: Atlas;
  readonly spritePool: SpritePool<Sprite>;
  readonly iso: IsoDimensions;
  readonly cache: RenderCache;
  width: number;
  height: number;
  lastStats: RenderFrameStats;
}

function resetSprite(sprite: Sprite): void {
  sprite.texture = Texture.EMPTY;
  sprite.visible = false;
  sprite.alpha = 1;
  sprite.scale.set(1);
  sprite.position.set(0, 0);
}

function clearLayer(layer: Container, pool: SpritePool<Sprite>): void {
  // 仅回收精灵；保留雾层/选择框 Graphics 等常驻绘制对象。
  for (const child of [...layer.children]) {
    if (child instanceof Sprite) {
      layer.removeChild(child);
      pool.release(child);
    }
  }
}

function drawFogDiamond(
  graphics: Graphics,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  visibility: FogVisibility,
): void {
  const presentation = FOG_PRESENTATION[visibility];
  if (presentation.fillAlpha <= 0) return;
  const points = [
    [cx, cy - hh],
    [cx + hw, cy],
    [cx, cy + hh],
    [cx - hw, cy],
  ] as const;
  graphics.poly(points.flat()).fill({ color: 0x1c222a, alpha: presentation.fillAlpha });
  const spacing = presentation.hatchSpacing;
  if (spacing > 0) {
    for (let offset = -hw; offset <= hw; offset += spacing) {
      graphics
        .moveTo(cx + offset - hh, cy + hh)
        .lineTo(cx + offset + hh, cy - hh)
        .stroke({ color: 0xd8e0e8, width: 1, alpha: 0.35 });
    }
  }
}

function sameTile(
  left: TileCoordinate | null | undefined,
  right: TileCoordinate | null | undefined,
) {
  if (left === right) return true;
  if (left === null || left === undefined || right === null || right === undefined) return false;
  return left.x === right.x && left.y === right.y;
}

export async function createRenderer(options: RendererOptions): Promise<RendererState> {
  const app = new Application();
  await app.init({
    canvas: options.canvas,
    width: options.width,
    height: options.height,
    background: 0x18211a,
    antialias: true,
    preference: 'webgl',
    preserveDrawingBuffer: true,
  });
  const containers = Object.fromEntries(
    SCENE_LAYERS.map((layer) => [layer, new Container()]),
  ) as Record<SceneLayer, Container>;
  for (const layer of SCENE_LAYERS) {
    app.stage.addChild(containers[layer]);
  }
  let sceneState = createScene();
  for (const layer of SCENE_LAYERS) {
    sceneState = attachLayer(sceneState, layer);
  }
  const pool = createSpritePool(() => {
    const sprite = new Sprite(getTexture(options.atlas, GROUND_ATLAS_ID) ?? Texture.EMPTY);
    sprite.anchor.set(0.5);
    return sprite;
  }, resetSprite);
  const fogGraphics = new Graphics();
  const selectionGraphics = new Graphics();
  containers.fog.addChild(fogGraphics);
  containers.overlay.addChild(selectionGraphics);
  return {
    app,
    layers: containers,
    get sceneState() {
      return sceneState;
    },
    atlas: options.atlas,
    spritePool: pool,
    iso: options.iso ?? DEFAULT_ISO,
    cache: {
      fogGraphics,
      selectionGraphics,
      camera: null,
      fog: null,
      entities: null,
      selectedTile: undefined,
      width: options.width,
      height: options.height,
      boundsKey: '',
      orderedTiles: [],
      fogCounts: { visible: 0, explored: 0, unexplored: 0 },
      fogVersion: '',
      lastSpriteSource: 'none',
      lastEntitySource: 'none',
      entitiesForSprites: null,
    },
    width: options.width,
    height: options.height,
    lastStats: {
      frame: 0,
      spriteCount: 0,
      fogCells: { visible: 0, explored: 0, unexplored: 0 },
      depthOrder: [],
      layers: [...SCENE_LAYERS],
    },
  };
}

export function resize(state: RendererState, width: number, height: number): void {
  if (state.width === width && state.height === height) return;
  state.width = width;
  state.height = height;
  state.app.renderer.resize(width, height);
  state.cache.boundsKey = '';
}

/** 按输入签名复用静态几何与 Graphics，仅脏输入重绘，避免帧循环每帧全量重建。 */
export function renderFrame(state: RendererState, input: RenderFrameInput): RenderFrameStats {
  const { camera, fog, entities = [], selectedTile = null } = input;
  const cache = state.cache;
  const unchanged =
    cache.camera === camera &&
    cache.fog === fog &&
    cache.entities === entities &&
    sameTile(cache.selectedTile, selectedTile) &&
    cache.width === state.width &&
    cache.height === state.height;
  if (unchanged) return state.lastStats;

  const boundsKey = [
    camera.x,
    camera.y,
    camera.zoom,
    state.width,
    state.height,
    state.iso.halfWidth,
    state.iso.halfHeight,
  ].join('|');
  const cameraChanged = boundsKey !== cache.boundsKey || cache.camera !== camera;
  const fogChanged = fogChangedFrom(cache, fog, cameraChanged);
  cache.camera = camera;
  cache.fog = fog;
  cache.entities = entities;
  cache.selectedTile = selectedTile;
  cache.width = state.width;
  cache.height = state.height;

  if (cameraChanged) {
    cache.boundsKey = boundsKey;
    const bounds = visibleBounds(camera, state.width, state.height, state.iso);
    const tiles: DepthEntry[] = [];
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
        tiles.push({ id: `tile:${x},${y}`, tile: { x, y }, layerOrder: 0 });
      }
    }
    cache.orderedTiles = sortByDepth(tiles);
  }

  const orderedTiles = cache.orderedTiles;
  const fogCounts: Record<FogVisibility, number> = {
    visible: 0,
    explored: 0,
    unexplored: 0,
  };
  const hw = state.iso.halfWidth * camera.zoom;
  const hh = state.iso.halfHeight * camera.zoom;

  if (cameraChanged || fogChanged) {
    const fogGraphics = cache.fogGraphics;
    fogGraphics.clear();
    for (const entry of orderedTiles) {
      const visibility = getFogCell(fog, entry.tile.x, entry.tile.y);
      fogCounts[visibility] += 1;
      const center = tileToScreen(entry.tile.x, entry.tile.y, state.iso);
      drawFogDiamond(
        fogGraphics,
        camera.x + center.x * camera.zoom,
        camera.y + center.y * camera.zoom,
        hw,
        hh,
        visibility,
      );
    }
    cache.fogCounts = fogCounts;
    cache.fogVersion = fogVersion(fog);
  } else {
    Object.assign(fogCounts, cache.fogCounts);
  }

  const selectionGraphics = cache.selectionGraphics;
  selectionGraphics.clear();
  if (selectedTile !== null) {
    const center = tileToScreen(selectedTile.x, selectedTile.y, state.iso);
    const cx = camera.x + center.x * camera.zoom;
    const cy = camera.y + center.y * camera.zoom;
    selectionGraphics
      .poly([cx, cy - hh, cx + hw, cy, cx, cy + hh, cx - hw, cy])
      .fill({ color: 0xd9a94e, alpha: 0.32 })
      .stroke({ color: 0xf2ce7a, width: 2 });
  }

  if (cameraChanged || cache.lastSpriteSource !== 'ground') {
    clearLayer(state.layers.ground, state.spritePool);
    for (const entry of orderedTiles) {
      const sprite = state.spritePool.acquire();
      sprite.texture = getTexture(state.atlas, GROUND_ATLAS_ID) ?? Texture.EMPTY;
      sprite.visible = true;
      sprite.scale.set(camera.zoom);
      const center = tileToScreen(entry.tile.x, entry.tile.y, state.iso);
      sprite.position.set(camera.x + center.x * camera.zoom, camera.y + center.y * camera.zoom);
      state.layers.ground.addChild(sprite);
    }
    cache.lastSpriteSource = 'ground';
  }

  const orderedEntities = sortByDepth(entities);
  const cullBounds = visibleBounds(camera, state.width, state.height, state.iso);
  const visibleEntities = orderedEntities.filter((entity) => {
    const tile = entity.tile;
    if (
      tile.x < cullBounds.minX - 3 ||
      tile.x > cullBounds.maxX + 3 ||
      tile.y < cullBounds.minY - 3 ||
      tile.y > cullBounds.maxY + 3
    ) {
      return false;
    }
    return getFogCell(fog, tile.x, tile.y) !== 'unexplored';
  });
  if (
    cameraChanged ||
    cache.entitiesForSprites !== entities ||
    cache.lastEntitySource !== 'entities'
  ) {
    for (const layer of RENDER_ENTITY_LAYERS) {
      clearLayer(state.layers[layer], state.spritePool);
    }
    for (const entity of visibleEntities) {
      const layer = entity.layer ?? 'building';
      const sprite = state.spritePool.acquire();
      const primary =
        entity.assetId === undefined ? undefined : getTexture(state.atlas, entity.assetId);
      sprite.texture = primary ?? getTexture(state.atlas, entity.atlasId) ?? Texture.EMPTY;
      sprite.visible = true;
      sprite.scale.set(camera.zoom);
      const center = tileToScreen(entity.tile.x, entity.tile.y, state.iso);
      sprite.position.set(camera.x + center.x * camera.zoom, camera.y + center.y * camera.zoom);
      state.layers[layer].addChild(sprite);
    }
    cache.entitiesForSprites = entities;
    cache.lastEntitySource = 'entities';
  }

  const stats: RenderFrameStats = {
    frame: state.lastStats.frame + 1,
    spriteCount: orderedTiles.length + visibleEntities.length,
    fogCells: fogCounts,
    depthOrder: [...orderedTiles.map((entry) => entry.id), ...orderedEntities.map((e) => e.id)],
    layers: [...state.sceneState.attached],
  };
  state.lastStats = stats;
  return stats;
}

function fogChangedFrom(cache: RenderCache, fog: FogState, cameraChanged: boolean): boolean {
  if (cameraChanged || cache.fog !== fog) return true;
  return cache.fogVersion !== fogVersion(fog);
}

function fogVersion(fog: FogState): string {
  return `${fog.width}x${fog.height}:${fog.cells.join('|')}`;
}
