/** HUD consumes read-only snapshots and command callbacks; all copy via translate keys. */
import { useState } from 'react';
import type { WorldSnapshot } from '../contracts/snapshot.ts';
import { Alerts } from './alerts.tsx';

export type HudSpeed = 0 | 1 | 2 | 4;

export interface HudProps {
  readonly snapshot: WorldSnapshot;
  readonly speed: HudSpeed;
  readonly translate: (key: string) => string;
  readonly cheatPanelOpen: boolean;
  readonly saveStatusKey: string;
  readonly onSpeedChange: (speed: HudSpeed) => void;
  readonly onSave: () => void;
  readonly onLoad: () => void;
  readonly onCheatToggle: (enabled: boolean) => void;
  readonly onCheatStockApply: (goodId: string, quantity: number) => void;
}

const SPEED_OPTIONS: readonly { readonly speed: HudSpeed; readonly key: string }[] = [
  { speed: 0, key: 'ui.hud.pause_button' },
  { speed: 1, key: 'ui.hud.speed_1_button' },
  { speed: 2, key: 'ui.hud.speed_2_button' },
  { speed: 4, key: 'ui.hud.speed_4_button' },
];

export function Hud({
  snapshot,
  speed,
  translate,
  cheatPanelOpen,
  saveStatusKey,
  onSpeedChange,
  onSave,
  onLoad,
  onCheatToggle,
  onCheatStockApply,
}: HudProps) {
  const [goodId, setGoodId] = useState('base:wood');
  const [quantity, setQuantity] = useState(10);
  const [cheatPanelError, setCheatPanelError] = useState('');

  return (
    <section className="hud" data-testid="hud" aria-label={translate('ui.hud.panel_label')}>
      <div className="hud__row">
        <span className="hud__label">{translate('ui.hud.tick_label')}</span>
        <strong className="hud__value" data-testid="hud-tick">
          {snapshot.tick}
        </strong>
        <span className="hud__label">{translate('ui.hud.speed_label')}</span>
        <div className="hud__speeds" role="group">
          {SPEED_OPTIONS.map((option) => (
            <button
              key={option.speed}
              type="button"
              className={`hud__speed${speed === option.speed ? ' hud__speed--active' : ''}`}
              data-testid={`speed-${option.speed}`}
              aria-pressed={speed === option.speed}
              onClick={() => onSpeedChange(option.speed)}
            >
              {translate(option.key)}
            </button>
          ))}
        </div>
      </div>

      <div className="hud__row">
        <span className="hud__label">{translate('ui.hud.hash_label')}</span>
        <code className="hud__hash" data-testid="hud-hash">
          {snapshot.stateHash}
        </code>
        <span className="hud__label">{translate('ui.hud.cheat_label')}</span>
        <span className="hud__badge" data-testid="hud-cheat-state">
          {translate(snapshot.cheatModeEnabled ? 'ui.hud.cheat_on' : 'ui.hud.cheat_off')}
        </span>
      </div>

      <div className="hud__row">
        <button type="button" className="hud__button" data-testid="hud-save" onClick={onSave}>
          {translate('ui.hud.save_button')}
        </button>
        <button type="button" className="hud__button" data-testid="hud-load" onClick={onLoad}>
          {translate('ui.hud.load_button')}
        </button>
        <span className="hud__status" data-testid="hud-save-status">
          {translate(saveStatusKey)}
        </span>
      </div>

      {speed === 0 && snapshot.pendingCommands > 0 && (
        <p className="hud__pending" data-testid="hud-pending">
          {translate('ui.hud.pending_commands')} ({snapshot.pendingCommands})
        </p>
      )}

      <div className="hud__stock" data-testid="hud-stock">
        <h2 className="hud__label">{translate('ui.hud.stock_label')}</h2>
        {snapshot.stock.length === 0 ? (
          <p>{translate('ui.hud.stock_empty')}</p>
        ) : (
          <ul>
            {snapshot.stock.map((entry) => (
              <li key={`${entry.handId}:${entry.goodId}`}>
                <span>{translate(`content.good.${entry.goodId.split(':')[1] ?? ''}`)} </span>
                <strong>{entry.quantity}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Alerts alerts={snapshot.alerts} translate={translate} />

      {cheatPanelOpen && (
        <div className="hud__cheat" data-testid="cheat-panel">
          <h2>{translate('ui.cheat.panel_title')}</h2>
          <p>{translate('ui.cheat.hint')}</p>
          <label className="hud__checkbox">
            <input
              type="checkbox"
              data-testid="cheat-toggle"
              checked={snapshot.cheatModeEnabled}
              onChange={(event) => onCheatToggle(event.target.checked)}
            />
            {translate('ui.cheat.toggle_label')}
          </label>
          <div className="hud__row">
            <label>
              {translate('ui.cheat.stock_good_label')}
              <input
                type="text"
                data-testid="cheat-good-id"
                value={goodId}
                onChange={(event) => setGoodId(event.target.value)}
              />
            </label>
            <label>
              {translate('ui.cheat.stock_quantity_label')}
              <input
                type="number"
                data-testid="cheat-quantity"
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
              />
            </label>
            <button
              type="button"
              className="hud__button"
              data-testid="cheat-apply"
              onClick={() => {
                if (!Number.isInteger(quantity) || quantity < 0) {
                  setCheatPanelError(translate('alert.invalid_payload'));
                  return;
                }
                setCheatPanelError('');
                onCheatStockApply(goodId, quantity);
              }}
            >
              {translate('ui.cheat.apply_stock_button')}
            </button>
          </div>
          {cheatPanelError && <p className="hud__error">{cheatPanelError}</p>}
        </div>
      )}
    </section>
  );
}
