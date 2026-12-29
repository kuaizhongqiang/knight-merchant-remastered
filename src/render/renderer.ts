/** PixiJS 渲染管线：图层挂载、池化精灵、稳定深度排序与迷雾层（Q-06=B 占位冒烟）。 */
import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { getTexture, type Atlas } from './atlas.ts';
import { sortByDepth, type DepthEntry } from './depth.ts';
import { FOG_PRESENTATION, getFogCell, type FogState, type FogVisibility } from './fog.ts';
import { visibleBounds } from './camera.ts';
import { DEFAULT_ISO, tileToScreen, type IsoDimensions } from './iso.ts';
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

export interface RenderEntity extends DepthEntry {
  readonly atlasId: string;
}

export interface RenderFrameInput {
  readonly camera: CameraState;
  readonly fog: FogState;
  readonly entities?: readonly RenderEntity[];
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

export interface RendererState {
  readonly app: Application;
  readonly layers: Readonly<Record<SceneLayer, Container>>;
  readonly sceneState: SceneState;
  readonly atlas: Atlas;
  readonly spritePool: SpritePool<Sprite>;
  readonly iso: IsoDimensions;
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
  for (const child of layer.removeChildren()) {
    if (child instanceof Sprite) {
      pool.release(child);
    } else {
      child.destroy();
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
  return {
    app,
    layers: containers,
    get sceneState() {
      return sceneState;
    },
    atlas: options.atlas,
    spritePool: pool,
    iso: options.iso ?? DEFAULT_ISO,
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
  state.width = width;
  state.height = height;
  state.app.renderer.resize(width, height);
}

export function renderFrame(state: RendererState, input: RenderFrameInput): RenderFrameStats {
  const { camera, fog, entities = [] } = input;
  clearLayer(state.layers.ground, state.spritePool);
  clearLayer(state.layers.building, state.spritePool);
  clearLayer(state.layers.fog, state.spritePool);
  state.layers.overlay.removeChildren().forEach((child) => child.destroy());

  const bounds = visibleBounds(camera, state.width, state.height);
  const tiles: DepthEntry[] = [];
  const fogCounts: Record<FogVisibility, number> = {
    visible: 0,
    explored: 0,
    unexplored: 0,
  };
  const fogGraphics = new Graphics();
  const hw = state.iso.halfWidth * camera.zoom;
  const hh = state.iso.halfHeight * camera.zoom;

  for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
    for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
      tiles.push({ id: `tile:${x},${y}`, tile: { x, y }, layerOrder: 0 });
      const visibility = getFogCell(fog, x, y);
      fogCounts[visibility] += 1;
      const center = tileToScreen(x, y, state.iso);
      drawFogDiamond(
        fogGraphics,
        camera.x + center.x * camera.zoom,
        camera.y + center.y * camera.zoom,
        hw,
        hh,
        visibility,
      );
    }
  }
  state.layers.fog.addChild(fogGraphics);

  const orderedTiles = sortByDepth(tiles);
  for (const entry of orderedTiles) {
    const sprite = state.spritePool.acquire();
    sprite.texture = getTexture(state.atlas, GROUND_ATLAS_ID) ?? Texture.EMPTY;
    sprite.visible = true;
    sprite.scale.set(camera.zoom);
    const center = tileToScreen(entry.tile.x, entry.tile.y, state.iso);
    sprite.position.set(camera.x + center.x * camera.zoom, camera.y + center.y * camera.zoom);
    state.layers.ground.addChild(sprite);
  }

  const orderedEntities = sortByDepth(entities);
  for (const entity of orderedEntities) {
    if (getFogCell(fog, entity.tile.x, entity.tile.y) === 'unexplored') continue;
    const sprite = state.spritePool.acquire();
    sprite.texture = getTexture(state.atlas, entity.atlasId) ?? Texture.EMPTY;
    sprite.visible = true;
    sprite.scale.set(camera.zoom);
    const center = tileToScreen(entity.tile.x, entity.tile.y, state.iso);
    sprite.position.set(camera.x + center.x * camera.zoom, camera.y + center.y * camera.zoom);
    state.layers.building.addChild(sprite);
  }

  const stats: RenderFrameStats = {
    frame: state.lastStats.frame + 1,
    spriteCount:
      orderedTiles.length +
      orderedEntities.filter(
        (entity) => getFogCell(fog, entity.tile.x, entity.tile.y) !== 'unexplored',
      ).length,
    fogCells: fogCounts,
    depthOrder: [...orderedTiles.map((entry) => entry.id), ...orderedEntities.map((e) => e.id)],
    layers: [...state.sceneState.attached],
  };
  state.lastStats = stats;
  return stats;
}
