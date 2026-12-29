import { SIMULATION_HZ, TICK_MS } from './core/index.ts';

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
