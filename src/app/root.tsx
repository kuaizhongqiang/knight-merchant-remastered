/** React composition root: consumes controller, read-only snapshot and message catalog. */
import { useCallback, useEffect, useState } from 'react';
import { getMessage, BUILDINGS, UNITS } from '../content/index.ts';
import type { WorldSnapshot } from '../contracts/snapshot.ts';
import { CommandPanel, Hud, ModePanel, ObjectivesPanel, type HudSpeed } from '../ui/index.ts';
import { createBootstrap, type AppController } from './bootstrap.ts';
import { resolveKeyAction } from './input.ts';
import { WorldView } from './world-view.tsx';

export interface AppRootProps {
  readonly controller?: AppController;
}

export function AppRoot({ controller }: AppRootProps) {
  const [app] = useState(() => controller ?? createBootstrap());
  const [snapshot, setSnapshot] = useState<WorldSnapshot>(() => app.snapshot());
  const [speed, setSpeed] = useState<HudSpeed>(() => app.speed());
  const [cheatPanelOpen, setCheatPanelOpen] = useState(() => app.cheatPanelOpen());
  const [saveStatusKey, setSaveStatusKey] = useState(() => app.saveStatus());

  useEffect(() => {
    const sync = () => {
      setSnapshot(app.snapshot());
      setSpeed(app.speed());
      setCheatPanelOpen(app.cheatPanelOpen());
      setSaveStatusKey(app.saveStatus());
    };
    const unsubscribe = app.subscribe(sync);
    let frameId = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - previous);
      previous = now;
      app.advance(elapsed);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
      unsubscribe();
      app.dispose();
    };
  }, [app]);

  useEffect(() => {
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
      if (action === 'pause') {
        event.preventDefault();
        app.setSpeed(app.speed() === 0 ? 1 : 0);
      } else if (action === 'speed_1') {
        app.setSpeed(1);
      } else if (action === 'speed_2') {
        app.setSpeed(2);
      } else if (action === 'speed_4') {
        app.setSpeed(4);
      } else if (action === 'toggle_cheat_panel') {
        event.preventDefault();
        app.toggleCheatPanel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [app]);

  const handleCancel = useCallback(() => app.cancelSelection(), [app]);
  const mission = app.mission();
  const buildingOptions = BUILDINGS.filter((building) => building.role !== 'warehouse').map(
    (building) => ({ id: building.id, labelKey: building.nameKey }),
  );
  const unitOptions = UNITS.map((unit) => ({ id: unit.id, labelKey: unit.nameKey }));
  const matchFinished = snapshot.mode?.victory.finished === true;

  return (
    <main className="shell">
      <section className="hero" aria-labelledby="page-title">
        <p className="eyebrow">{getMessage('ui.app.eyebrow')}</p>
        <h1 id="page-title">{getMessage('ui.app.title')}</h1>
        <p className="lead">{getMessage('ui.app.subtitle')}</p>
        <ModePanel
          mode={snapshot.mode}
          hands={snapshot.hands}
          translate={getMessage}
          onSetMode={(mode) => app.setMode(mode)}
          onRestart={() => app.restart()}
          onResign={() => app.resign()}
        />
        <Hud
          snapshot={snapshot}
          speed={speed}
          translate={getMessage}
          cheatPanelOpen={cheatPanelOpen}
          saveStatusKey={saveStatusKey}
          onSpeedChange={(next) => app.setSpeed(next)}
          onSave={() => app.save()}
          onLoad={() => app.load()}
          onCheatToggle={(enabled) => app.toggleCheatMode(enabled)}
          onCheatStockApply={(goodId, quantity) => app.applyCheatStock(goodId, quantity)}
          onCheatStockAdjust={(goodId, delta) => app.adjustCheatStock(goodId, delta)}
          onCheatStockLock={(goodId, locked) => app.lockCheatStock(goodId, locked)}
          onCheatStockLockToggle={(goodId) => app.toggleCheatStockLock(goodId)}
          onCheatCompleteTick={() => app.completeCheatTick()}
          onCheatClose={() => app.toggleCheatPanel()}
        />
        <ObjectivesPanel mode={snapshot.mode} mission={mission} translate={getMessage} />
        <CommandPanel
          translate={getMessage}
          buildingOptions={buildingOptions}
          unitOptions={unitOptions}
          disabled={matchFinished}
          onPlaceRoad={(x, y) => app.placeRoad(x, y)}
          onPlaceBuilding={(buildingId, x, y) => app.placeBuilding(buildingId, x, y)}
          onRecruit={(unitId) => app.recruitUnit(unitId)}
          onFormSquad={() => app.formSquad()}
          onOrderAttack={() => app.orderAttack()}
        />
        <WorldView translate={getMessage} snapshot={snapshot} onCancel={handleCancel} />
      </section>

      <footer className="footer">
        <span>{getMessage('ui.app.footer_note')}</span>
        <span className="footer__mark">{getMessage('ui.control.cheat_panel')}</span>
      </footer>
    </main>
  );
}
