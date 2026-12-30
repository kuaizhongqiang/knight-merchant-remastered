/** Unified PixiJS game viewport: camera, picking, map entities, fog and selection share one canvas. */
import { useEffect, useRef } from 'react';
import { runtimeAssets } from 'virtual:kmr-runtime-assets';
import type { MapDef } from '../content/index.ts';
import {
  BUILDING_ATLAS_ID,
  createAtlasManifest,
  createCamera,
  createRenderer,
  DEFAULT_ISO,
  loadAtlas,
  pan,
  pickTile,
  renderFrame,
  resetZoom,
  resize,
  zoomAt,
  type CameraState,
  type FogState,
  type RenderEntity,
  type RendererState,
  type RenderFrameStats,
  type TileCoordinate,
} from '../render/index.ts';
import { resolveKeyAction, resolveMouseAction } from './input.ts';

const PAN_STEP = 48;

export interface WorldViewProps {
  readonly translate: (key: string) => string;
  readonly map: MapDef;
  readonly onCancel?: () => void;
}

/** Derive visibility from starting buildings instead of a hardcoded fog center. */
export function createMapFog(map: MapDef): FogState {
  const cells: FogState['cells'][number][] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const nearest = map.startingBuildings.reduce((min, building) => {
        const distance = Math.abs(x - building.x) + Math.abs(y - building.y);
        return Math.min(min, distance);
      }, Number.POSITIVE_INFINITY);
      cells.push(nearest <= 2 ? 'visible' : nearest <= 3 ? 'explored' : 'unexplored');
    }
  }
  return { width: map.width, height: map.height, cells };
}

/** Generate render entities from map data instead of a hardcoded warehouse tile. */
export function createMapEntities(map: MapDef): readonly RenderEntity[] {
  return [
    ...map.startingBuildings.map((building, index) => ({
      id: `building:${building.buildingId}:${index}`,
      tile: { x: building.x, y: building.y },
      atlasId: BUILDING_ATLAS_ID,
    })),
    ...map.resourceNodes.map((node, index) => ({
      id: `resource:${node.goodId}:${index}`,
      tile: { x: node.x, y: node.y },
      atlasId: BUILDING_ATLAS_ID,
    })),
  ];
}

function centeredCamera(width: number, height: number, map: MapDef): CameraState {
  const centerDepth = ((map.width - 1 + map.height - 1) * DEFAULT_ISO.halfHeight) / 2;
  return { x: width / 2, y: height / 2 - centerDepth, zoom: 1 };
}

function publishStats(
  canvas: HTMLCanvasElement,
  stats: RenderFrameStats,
  camera: CameraState,
  selected: string,
  atlasIds: string,
): void {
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
}

export function WorldView({ translate, map, onCancel }: WorldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<RendererState | null>(null);
  const cameraRef = useRef<CameraState>(createCamera());
  const selectedRef = useRef<string>('');
  const dirtyRef = useRef(true);
  const atlasIdsRef = useRef('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let frameId = 0;
    const fog = createMapFog(map);
    const entities = createMapEntities(map);
    const manifest = createAtlasManifest(runtimeAssets);

    void loadAtlas(manifest)
      .then((atlas) => {
        if (disposed) return undefined;
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));
        cameraRef.current = centeredCamera(width, height, map);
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
              const stats = renderFrame(rendererRef.current, {
                camera: cameraRef.current,
                fog,
                entities,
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
              );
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
      resize(state, width, height);
      cameraRef.current = {
        ...cameraRef.current,
        x: width / 2,
        y: height / 2 - ((map.width - 1 + map.height - 1) * DEFAULT_ISO.halfHeight) / 2,
      };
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
  }, [map]);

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
        data-map-id={map.mapId}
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
          selectedRef.current = `${tile.x},${tile.y}`;
          dirtyRef.current = true;
        }}
      />
    </section>
  );
}
