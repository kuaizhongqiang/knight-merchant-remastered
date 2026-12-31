/** PixiJS 渲染管线：图层挂载、池化精灵、稳定深度排序与迷雾层（Q-06=B 占位冒烟）。 */
import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { getTexture, type Atlas } from './atlas.ts';
import { sortByDepth, type DepthEntry } from './depth.ts';
import { FOG_PRESENTATION, getFogCell, type FogState, type FogVisibility } from './fog.ts';
import { visibleBounds, type VisibleBounds } from './camera.ts';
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

/** 实体逻辑层分类（保留用于实体元数据与 stats；实际绘制顺序见 DRAW_LAYER_ORDER）。 */
export const RENDER_ENTITY_LAYERS: readonly RenderEntityLayer[] = [
  'road',
  'building',
  'unit',
  'overlay',
];

/**
 * 实际绘制容器顺序（Issue #162 审计修复）：
 * ground → road → world（建筑/单位/资源点/世界内叠加统一按深度排序）→ fog → overlay（仅 UI，如选中光标）。
 * 迷雾必须覆盖所有世界实体；世界内叠加（屋内工作/旗/烟/携带货物）不得画在迷雾之上。
 */
export type DrawLayer = 'ground' | 'road' | 'world' | 'fog' | 'overlay';
export const DRAW_LAYER_ORDER: readonly DrawLayer[] = ['ground', 'road', 'world', 'fog', 'overlay'];

/** 按深度排序并剔除视口外/迷雾未探索的实体（纯函数，便于单测）。 */
export function orderVisibleEntities(
  entities: readonly RenderEntity[],
  fog: FogState,
  bounds: VisibleBounds,
): readonly RenderEntity[] {
  return sortByDepth(entities).filter((entity) => {
    const tile = entity.tile;
    if (
      tile.x < bounds.minX - 3 ||
      tile.x > bounds.maxX + 3 ||
      tile.y < bounds.minY - 3 ||
      tile.y > bounds.maxY + 3
    ) {
      return false;
    }
    return getFogCell(fog, tile.x, tile.y) !== 'unexplored';
  });
}

/** 将已按深度排序的实体分组到 road 容器与跨层深度排序的 world 容器。 */
export function partitionEntitiesForDraw(entities: readonly RenderEntity[]): {
  readonly roads: readonly RenderEntity[];
  readonly world: readonly RenderEntity[];
} {
  const roads: RenderEntity[] = [];
  const world: RenderEntity[] = [];
  for (const entity of sortByDepth(entities)) {
    if ((entity.layer ?? 'building') === 'road') roads.push(entity);
    else world.push(entity);
  }
  return { roads, world };
}

export interface EntitySpriteCacheState {
  readonly entitiesForSprites: readonly RenderEntity[] | null;
  readonly lastEntitySource: 'none' | 'entities';
}

/** 精灵重建判定：fog-only 变化同样会改变可见实体集合，必须重建（Issue #162 审计修复）。 */
export function shouldRebuildEntitySprites(
  cache: EntitySpriteCacheState,
  input: {
    readonly cameraChanged: boolean;
    readonly fogChanged: boolean;
    readonly entities: readonly RenderEntity[];
  },
): boolean {
  return (
    input.cameraChanged ||
    input.fogChanged ||
    cache.entitiesForSprites !== input.entities ||
    cache.lastEntitySource !== 'entities'
  );
}

export interface RenderFrameInput {
  readonly camera: CameraState;
  readonly fog: FogState;
  readonly entities?: readonly RenderEntity[];
  /** 可选地面地块资产（terrain-* 计划 ID）；缺省/未命中时回退占位地面纹理。 */
  readonly ground?: readonly RenderEntity[];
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
  ground: readonly RenderEntity[] | null;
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
  readonly layers: Readonly<Record<DrawLayer, Container>>;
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
  sprite.zIndex = 0;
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
    DRAW_LAYER_ORDER.map((layer) => [layer, new Container()]),
  ) as Record<DrawLayer, Container>;
  containers.world.sortableChildren = true;
  for (const layer of DRAW_LAYER_ORDER) {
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
      ground: null,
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

const EMPTY_GROUND: readonly RenderEntity[] = [];

/** 按输入签名复用静态几何与 Graphics，仅脏输入重绘，避免帧循环每帧全量重建。 */
export function renderFrame(state: RendererState, input: RenderFrameInput): RenderFrameStats {
  const { camera, fog, entities = [], ground = EMPTY_GROUND, selectedTile = null } = input;
  const cache = state.cache;
  const unchanged =
    cache.camera === camera &&
    cache.fog === fog &&
    cache.entities === entities &&
    cache.ground === ground &&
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
  cache.ground = ground;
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

  if (cameraChanged || cache.lastSpriteSource !== 'ground' || cache.ground !== ground) {
    clearLayer(state.layers.ground, state.spritePool);
    const groundByTile = new Map<string, RenderEntity>();
    for (const entry of ground) {
      groundByTile.set(`${entry.tile.x},${entry.tile.y}`, entry);
    }
    const placeholderGround = getTexture(state.atlas, GROUND_ATLAS_ID) ?? Texture.EMPTY;
    for (const entry of orderedTiles) {
      const sprite = state.spritePool.acquire();
      const groundEntity = groundByTile.get(`${entry.tile.x},${entry.tile.y}`);
      const primary =
        groundEntity?.assetId === undefined
          ? undefined
          : getTexture(state.atlas, groundEntity.assetId);
      const fallback =
        groundEntity === undefined ? undefined : getTexture(state.atlas, groundEntity.atlasId);
      sprite.texture = primary ?? fallback ?? placeholderGround;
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
  const visibleEntities = orderVisibleEntities(orderedEntities, fog, cullBounds);
  if (shouldRebuildEntitySprites(cache, { cameraChanged, fogChanged, entities })) {
    clearLayer(state.layers.road, state.spritePool);
    clearLayer(state.layers.world, state.spritePool);
    const { roads, world } = partitionEntitiesForDraw(visibleEntities);
    const addEntitySprite = (entity: RenderEntity, target: Container): void => {
      const sprite = state.spritePool.acquire();
      const primary =
        entity.assetId === undefined ? undefined : getTexture(state.atlas, entity.assetId);
      sprite.texture = primary ?? getTexture(state.atlas, entity.atlasId) ?? Texture.EMPTY;
      sprite.visible = true;
      sprite.scale.set(camera.zoom);
      const center = tileToScreen(entity.tile.x, entity.tile.y, state.iso);
      sprite.position.set(camera.x + center.x * camera.zoom, camera.y + center.y * camera.zoom);
      target.addChild(sprite);
    };
    for (const entity of roads) addEntitySprite(entity, state.layers.road);
    world.forEach((entity, index) => {
      addEntitySprite(entity, state.layers.world);
      const sprite = state.layers.world.children[state.layers.world.children.length - 1];
      if (sprite !== undefined) sprite.zIndex = index;
    });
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
