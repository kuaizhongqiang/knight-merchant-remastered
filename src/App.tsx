import { useEffect, useRef, useState } from 'react';
import { runtimeAssets } from 'virtual:kmr-runtime-assets';
import { SIMULATION_HZ, TICK_MS } from './core/index.ts';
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
} from './render/index.ts';

const stack = [
  'TypeScript 6.0',
  'React 19',
  'PixiJS 8',
  'Vite 8',
  'Vitest 5',
  'Electron · 打包阶段',
];

const statusItems = [
  {
    title: '已经就绪',
    body: `Vite + React + TypeScript 的最小页面、${SIMULATION_HZ} Hz 模拟时钟常量，以及测试、Lint、格式化和构建门禁。`,
  },
  {
    title: '这一轮定下',
    body: 'TypeScript 主语言、Web + Windows（Electron）发布形态；单位任务调度与 AI 可观察性优先，不做提前的 Rust 重写。',
  },
  {
    title: '接下来',
    body: `实现道路网络、搬运任务、施工与面包生产链，并在 ${TICK_MS} ms 固定步长上跑出第一个可保存的垂直切片。`,
  },
];

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;
const SCENE = attachLayer(createScene(), 'ground');

function localPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_WIDTH,
    y: ((clientY - rect.top) / rect.height) * VIEW_HEIGHT,
  };
}

function IsoPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [camera, setCamera] = useState<CameraState>(createCamera);
  const [selected, setSelected] = useState<string>('');

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    context.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    context.fillStyle = '#18211a';
    context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const bounds = visibleBounds(camera, VIEW_WIDTH, VIEW_HEIGHT);
    context.strokeStyle = 'rgba(232, 213, 168, 0.45)';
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
          context.fillStyle = 'rgba(210, 169, 90, 0.35)';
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
    <section className="preview" aria-label="等距网格预览">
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
          const step = 48;
          if (event.key === 'ArrowLeft') setCamera((current) => pan(current, step, 0));
          else if (event.key === 'ArrowRight') setCamera((current) => pan(current, -step, 0));
          else if (event.key === 'ArrowUp') setCamera((current) => pan(current, 0, step));
          else if (event.key === 'ArrowDown') setCamera((current) => pan(current, 0, -step));
          else if (event.key === 'Home') setCamera((current) => resetZoom(current));
          else return;
          event.preventDefault();
        }}
        onClick={(event) => {
          const point = localPoint(event.currentTarget, event.clientX, event.clientY);
          const tile = pickTile(point.x, point.y, camera);
          setSelected(`${tile.x},${tile.y}`);
        }}
      />
    </section>
  );
}

function RenderPreview() {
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
        console.error('PixiJS 渲染管线初始化失败', error);
      });

    return () => {
      disposed = true;
      renderer?.app.destroy(true, { children: true });
    };
  }, []);

  return (
    <section className="preview" aria-label="PixiJS 渲染管线预览">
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

export function App() {
  return (
    <main className="shell">
      <section className="hero" aria-labelledby="page-title">
        <p className="eyebrow">M1 · 工程基座</p>
        <h1 id="page-title">骑士与商人：复刻版</h1>
        <p className="lead">
          修路、搬运、生产、供给、练兵、征战。用现代 Web 技术与全新美术，让 1998
          年的中世纪经济模拟重新运转。
        </p>
        <ul className="stack" aria-label="技术基线">
          {stack.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <IsoPreview />
        <RenderPreview />
      </section>

      <section className="status-grid" aria-label="当前状态">
        {statusItems.map((item, index) => (
          <article className="card" key={item.title}>
            <span className="card__number">{String(index + 1).padStart(2, '0')}</span>
            <h2>{item.title}</h2>
            <p>{item.body}</p>
          </article>
        ))}
      </section>

      <footer className="footer">
        <span>非官方复刻 · 全新素材 · 开发中</span>
        <span className="footer__mark">M1 工程基座</span>
      </footer>
    </main>
  );
}
