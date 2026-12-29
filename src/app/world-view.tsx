/** Isometric and PixiJS previews: input mapping and render API only, no hardcoded copy. */
import { useEffect, useRef, useState } from 'react';
import { runtimeAssets } from 'virtual:kmr-runtime-assets';
import {
  attachLayer,
  BUILDING_ATLAS_ID,
  createAtlasManifest,
  createCamera,
  createScene,
  createSmokeFog,
  createRenderer,
  DEFAULT_ISO,
  loadAtlas,
  pan,
  pickTile,
  renderFrame,
  resetZoom,
  tileToScreen,
  visibleBounds,
  zoomAt,
  type CameraState,
  type RendererState,
} from '../render/index.ts';
import { resolveKeyAction, resolveMouseAction } from './input.ts';

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;
const PAN_STEP = 48;
const SCENE = attachLayer(createScene(), 'ground');

function localPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_WIDTH,
    y: ((clientY - rect.top) / rect.height) * VIEW_HEIGHT,
  };
}

export interface WorldViewProps {
  readonly translate: (key: string) => string;
}

export function IsoPreview({ translate }: WorldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [camera, setCamera] = useState<CameraState>(createCamera);
  const [selected, setSelected] = useState<string>('');

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const token = (name: string) =>
      getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    context.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    context.fillStyle = token('--km-hud-bg');
    context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const bounds = visibleBounds(camera, VIEW_WIDTH, VIEW_HEIGHT);
    context.strokeStyle = token('--km-hud-border-45');
    context.lineWidth = 1;
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
        const center = tileToScreen(x, y);
        const cx = camera.x + center.x * camera.zoom;
        const cy = camera.y + center.y * camera.zoom;
        const hw = DEFAULT_ISO.halfWidth * camera.zoom;
        const hh = DEFAULT_ISO.halfHeight * camera.zoom;
        context.beginPath();
        context.moveTo(cx, cy - hh);
        context.lineTo(cx + hw, cy);
        context.lineTo(cx, cy + hh);
        context.lineTo(cx - hw, cy);
        context.closePath();
        if (selected === `${x},${y}`) {
          context.fillStyle = token('--km-hud-gold-select');
          context.fill();
        }
        context.stroke();
      }
    }
  }, [camera, selected]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const point = localPoint(canvas, event.clientX, event.clientY);
      const factor = event.deltaY < 0 ? 1.2 : 1 / 1.2;
      setCamera((current) => zoomAt(current, factor, point.x, point.y));
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, []);

  return (
    <section className="preview" aria-label={translate('ui.app.world_preview_label')}>
      <canvas
        ref={canvasRef}
        id="iso-view"
        data-testid="iso-view"
        data-layers={SCENE.attached.join(',')}
        data-zoom={camera.zoom}
        data-camera-x={camera.x}
        data-camera-y={camera.y}
        data-selected-tile={selected}
        width={VIEW_WIDTH}
        height={VIEW_HEIGHT}
        tabIndex={0}
        onKeyDown={(event) => {
          const action = resolveKeyAction(event.code);
          if (action === 'pan_left') setCamera((current) => pan(current, PAN_STEP, 0));
          else if (action === 'pan_right') setCamera((current) => pan(current, -PAN_STEP, 0));
          else if (action === 'pan_up') setCamera((current) => pan(current, 0, PAN_STEP));
          else if (action === 'pan_down') setCamera((current) => pan(current, 0, -PAN_STEP));
          else if (action === 'reset_zoom') setCamera((current) => resetZoom(current));
          else return;
          event.preventDefault();
        }}
        onClick={(event) => {
          const action = resolveMouseAction(event.button);
          if (action === 'cancel') {
            setSelected('');
            return;
          }
          const point = localPoint(event.currentTarget, event.clientX, event.clientY);
          const tile = pickTile(point.x, point.y, camera);
          setSelected(`${tile.x},${tile.y}`);
        }}
        onContextMenu={(event) => event.preventDefault()}
      />
    </section>
  );
}

export function RenderPreview({ translate }: WorldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let renderer: RendererState | null = null;
    const manifest = createAtlasManifest(runtimeAssets);

    void loadAtlas(manifest)
      .then((atlas) => {
        if (disposed) return undefined;
        return createRenderer({
          canvas,
          width: VIEW_WIDTH,
          height: VIEW_HEIGHT,
          atlas,
        }).then((state) => {
          if (disposed) {
            state.app.destroy(true, { children: true });
            return;
          }
          renderer = state;
          const stats = renderFrame(state, {
            camera: createCamera(),
            fog: createSmokeFog(10, 8),
            entities: [{ id: 'warehouse:0', tile: { x: 5, y: 4 }, atlasId: BUILDING_ATLAS_ID }],
          });
          canvas.dataset.renderer = 'pixi';
          canvas.dataset.renderFrame = String(stats.frame);
          canvas.dataset.spriteCount = String(stats.spriteCount);
          canvas.dataset.fogLayer = stats.layers.includes('fog') ? 'fog' : 'missing';
          canvas.dataset.fogVisible = String(stats.fogCells.visible);
          canvas.dataset.fogExplored = String(stats.fogCells.explored);
          canvas.dataset.fogUnexplored = String(stats.fogCells.unexplored);
          canvas.dataset.sceneLayers = stats.layers.join(',');
          canvas.dataset.atlasIds = [...atlas.textures.keys()].join(',');
          canvas.dataset.assetMode = __KMR_RUNTIME_ASSET_MODE__;
        });
      })
      .catch((error: unknown) => {
        console.error('PixiJS renderer initialization failed', error);
      });

    return () => {
      disposed = true;
      renderer?.app.destroy(true, { children: true });
    };
  }, []);

  return (
    <section className="preview" aria-label={translate('ui.app.render_preview_label')}>
      <canvas
        ref={canvasRef}
        id="pixi-view"
        data-testid="pixi-view"
        width={VIEW_WIDTH}
        height={VIEW_HEIGHT}
      />
    </section>
  );
}
