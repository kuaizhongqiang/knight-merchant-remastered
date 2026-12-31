/** Unified PixiJS game viewport: camera, picking, authoritative snapshot entities, fog and selection. */
import { useEffect, useRef } from 'react';
import { runtimeAssets } from 'virtual:kmr-runtime-assets';
import type { WorldSnapshot } from '../contracts/snapshot.ts';
import {
  createAtlasManifest,
  createCamera,
  createRenderer,
  DEFAULT_ISO,
  isTileWithinMap,
  loadAtlas,
  pan,
  pickTile,
  renderFrame,
  resetZoom,
  resize,
  resizeCamera,
  zoomAt,
  type CameraState,
  type RenderFrameStats,
  type RendererState,
  type TileCoordinate,
} from '../render/index.ts';
import { resolveKeyAction, resolveMouseAction } from './input.ts';
import {
  createWorldEntities,
  createWorldFog,
  createWorldGround,
  type WorldGroundEntity,
  type WorldRenderEntity,
} from './world-entities.ts';

const PAN_STEP = 48;

export interface WorldViewProps {
  readonly translate: (key: string) => string;
  readonly snapshot: WorldSnapshot;
  readonly onCancel?: () => void;
}

function centeredCamera(
  width: number,
  height: number,
  mapWidth: number,
  mapHeight: number,
): CameraState {
  const centerDepth = ((mapWidth - 1 + mapHeight - 1) * DEFAULT_ISO.halfHeight) / 2;
  return { x: width / 2, y: height / 2 - centerDepth, zoom: 1 };
}

function uniqueSorted(values: readonly string[]): string {
  return [...new Set(values)].sort().join(',');
}

function publishStats(
  canvas: HTMLCanvasElement,
  stats: RenderFrameStats,
  camera: CameraState,
  selected: string,
  atlasIds: string,
  snapshot: WorldSnapshot,
  entities: readonly WorldRenderEntity[],
): void {
  const world = snapshot.world;
  canvas.dataset.renderer = 'pixi';
  canvas.dataset.renderFrame = String(stats.frame);
  canvas.dataset.spriteCount = String(stats.spriteCount);
  canvas.dataset.fogLayer = stats.layers.includes('fog') ? 'fog' : 'missing';
  canvas.dataset.fogVisible = String(stats.fogCells.visible);
  canvas.dataset.fogExplored = String(stats.fogCells.explored);
  canvas.dataset.fogUnexplored = String(stats.fogCells.unexplored);
  canvas.dataset.sceneLayers = stats.layers.join(',');
  canvas.dataset.atlasIds = atlasIds;
  canvas.dataset.assetMode = __KMR_RUNTIME_ASSET_MODE__;
  canvas.dataset.layers = stats.layers.join(',');
  canvas.dataset.zoom = String(camera.zoom);
  canvas.dataset.cameraX = String(camera.x);
  canvas.dataset.cameraY = String(camera.y);
  canvas.dataset.selectedTile = selected;
  canvas.dataset.worldSource = world === null ? 'none' : 'snapshot';
  canvas.dataset.fogSource = 'core-visibility';
  canvas.dataset.buildingCount = String(world?.buildings.length ?? 0);
  canvas.dataset.buildingStates = uniqueSorted((world?.buildings ?? []).map((b) => b.visualState));
  canvas.dataset.roadCount = String(world?.roads.length ?? 0);
  canvas.dataset.roadStatuses = uniqueSorted((world?.roads ?? []).map((road) => road.status));
  canvas.dataset.roadMasks = uniqueSorted((world?.roads ?? []).map((road) => String(road.mask)));
  canvas.dataset.unitCount = String(world?.units.length ?? 0);
  canvas.dataset.unitActions = uniqueSorted(
    (world?.units ?? []).map((unit) => `${unit.action}:${unit.direction}`),
  );
  canvas.dataset.resourceCount = String(world?.resourceNodes.length ?? 0);
  canvas.dataset.resourceStages = uniqueSorted(
    (world?.resourceNodes ?? []).map((node) => node.stage),
  );
  canvas.dataset.overlayCount = String(
    entities.filter((entity) => entity.layer === 'overlay').length,
  );
  canvas.dataset.entityKinds = uniqueSorted(entities.map((entity) => entity.kind));
}

export function WorldView({ translate, snapshot, onCancel }: WorldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<RendererState | null>(null);
  const cameraRef = useRef<CameraState>(createCamera());
  const selectedRef = useRef<string>('');
  const dirtyRef = useRef(true);
  const atlasIdsRef = useRef('');
  const snapshotRef = useRef<WorldSnapshot>(snapshot);

  useEffect(() => {
    snapshotRef.current = snapshot;
    dirtyRef.current = true;
  }, [snapshot]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let frameId = 0;
    const initial = snapshotRef.current.world;
    const mapWidth = initial?.width ?? 0;
    const mapHeight = initial?.height ?? 0;
    const manifest = createAtlasManifest(runtimeAssets);
    let renderedSnapshot: WorldSnapshot | null = null;
    let fog = createWorldFog(snapshotRef.current);
    let entities: readonly WorldRenderEntity[] = [];
    let ground: readonly WorldGroundEntity[] = [];

    void loadAtlas(manifest)
      .then((atlas) => {
        if (disposed) return undefined;
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));
        cameraRef.current = centeredCamera(width, height, mapWidth, mapHeight);
        atlasIdsRef.current = [...atlas.textures.keys()].join(',');
        return createRenderer({ canvas, width, height, atlas }).then((state) => {
          if (disposed) {
            state.app.destroy(true, { children: true });
            return;
          }
          rendererRef.current = state;
          dirtyRef.current = true;
          const loop = () => {
            if (dirtyRef.current && rendererRef.current !== null) {
              dirtyRef.current = false;
              const current = snapshotRef.current;
              if (renderedSnapshot !== current) {
                renderedSnapshot = current;
                fog = createWorldFog(current);
                entities = createWorldEntities(current);
                ground = createWorldGround(current);
              }
              if (current.world !== null) {
                const stats = renderFrame(rendererRef.current, {
                  camera: cameraRef.current,
                  fog,
                  entities,
                  ground,
                  selectedTile:
                    selectedRef.current === ''
                      ? null
                      : (() => {
                          const [x, y] = selectedRef.current.split(',').map(Number);
                          return x !== undefined && y !== undefined ? { x, y } : null;
                        })(),
                });
                publishStats(
                  canvas,
                  stats,
                  cameraRef.current,
                  selectedRef.current,
                  atlasIdsRef.current,
                  current,
                  entities,
                );
              }
            }
            frameId = requestAnimationFrame(loop);
          };
          frameId = requestAnimationFrame(loop);
        });
      })
      .catch((error: unknown) => {
        console.error('PixiJS renderer initialization failed', error);
      });

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const factor = event.deltaY < 0 ? 1.2 : 1 / 1.2;
      cameraRef.current = zoomAt(
        cameraRef.current,
        factor,
        event.clientX - rect.left,
        event.clientY - rect.top,
      );
      dirtyRef.current = true;
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    const observer = new ResizeObserver(() => {
      const state = rendererRef.current;
      if (state === null) return;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const previousWidth = state.width;
      const previousHeight = state.height;
      resize(state, width, height);
      if (previousWidth !== width || previousHeight !== height) {
        cameraRef.current = resizeCamera(
          cameraRef.current,
          previousWidth,
          previousHeight,
          width,
          height,
        );
      }
      dirtyRef.current = true;
    });
    observer.observe(canvas);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      canvas.removeEventListener('wheel', handleWheel);
      rendererRef.current?.app.destroy(true, { children: true });
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    const cancelSelection = () => {
      if (selectedRef.current !== '') {
        selectedRef.current = '';
        dirtyRef.current = true;
      }
      onCancel?.();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      const action = resolveKeyAction(event.code);
      if (action === 'cancel') {
        cancelSelection();
      } else if (action === 'pan_left') {
        cameraRef.current = pan(cameraRef.current, PAN_STEP, 0);
        dirtyRef.current = true;
      } else if (action === 'pan_right') {
        cameraRef.current = pan(cameraRef.current, -PAN_STEP, 0);
        dirtyRef.current = true;
      } else if (action === 'pan_up') {
        cameraRef.current = pan(cameraRef.current, 0, PAN_STEP);
        dirtyRef.current = true;
      } else if (action === 'pan_down') {
        cameraRef.current = pan(cameraRef.current, 0, -PAN_STEP);
        dirtyRef.current = true;
      } else if (action === 'reset_zoom') {
        cameraRef.current = resetZoom(cameraRef.current);
        dirtyRef.current = true;
      } else {
        return;
      }
      event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const localPoint = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    return {
      x: clientX - (rect?.left ?? 0),
      y: clientY - (rect?.top ?? 0),
    };
  };

  return (
    <section className="preview" aria-label={translate('ui.app.render_preview_label')}>
      <canvas
        ref={canvasRef}
        id="world-view"
        data-testid="world-view"
        data-map-id={snapshot.mapId}
        width={960}
        height={540}
        onMouseDown={(event) => {
          if (resolveMouseAction(event.button) !== 'cancel') return;
          event.preventDefault();
          selectedRef.current = '';
          dirtyRef.current = true;
          onCancel?.();
        }}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => {
          if (resolveMouseAction(event.button) !== 'select') return;
          const point = localPoint(event.clientX, event.clientY);
          const tile: TileCoordinate = pickTile(point.x, point.y, cameraRef.current);
          const world = snapshotRef.current.world;
          selectedRef.current =
            world !== null && isTileWithinMap(tile, world.width, world.height)
              ? `${tile.x},${tile.y}`
              : '';
          dirtyRef.current = true;
        }}
      />
    </section>
  );
}
