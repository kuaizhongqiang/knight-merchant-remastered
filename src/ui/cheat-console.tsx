/** Official cheat console: right-side closable debug panel with stock adjust/lock and instant complete. */
import { useState } from 'react';
import type { WorldSnapshot } from '../contracts/snapshot.ts';
import { LOCAL_PLAYER_HAND_ID } from '../contracts/world.ts';

export interface CheatConsoleProps {
  readonly snapshot: WorldSnapshot;
  readonly translate: (key: string) => string;
  readonly onToggle: (enabled: boolean) => void;
  readonly onSetStock: (goodId: string, quantity: number) => void;
  readonly onAdjustStock: (goodId: string, delta: number) => void;
  readonly onLockStock: (goodId: string, locked: boolean) => void;
  readonly onToggleLock?: (goodId: string) => void;
  readonly onCompleteTick: () => void;
  readonly onClose: () => void;
}

export function CheatConsole({
  snapshot,
  translate,
  onToggle,
  onSetStock,
  onAdjustStock,
  onLockStock,
  onToggleLock,
  onCompleteTick,
  onClose,
}: CheatConsoleProps) {
  const [goodId, setGoodId] = useState('base:wood');
  const [quantity, setQuantity] = useState(10);
  const [panelError, setPanelError] = useState('');
  const finished = snapshot.mode?.victory.finished === true;
  const ownStock = snapshot.stock.filter((entry) => entry.handId === LOCAL_PLAYER_HAND_ID);

  return (
    <aside
      className="hud__cheat"
      data-testid="cheat-panel"
      aria-label={translate('ui.cheat.panel_title')}
    >
      <div className="hud__row">
        <h2>{translate('ui.cheat.panel_title')}</h2>
        <span
          className="hud__badge"
          data-testid="cheat-enabled-state"
          data-enabled={snapshot.cheatModeEnabled ? 'true' : 'false'}
        >
          {translate(snapshot.cheatModeEnabled ? 'ui.cheat.enabled_on' : 'ui.cheat.enabled_off')}
        </span>
        <button type="button" className="hud__button" data-testid="cheat-close" onClick={onClose}>
          {translate('ui.cheat.close_button')}
        </button>
      </div>
      <p>{translate('ui.cheat.hint')}</p>
      {finished && <p data-testid="cheat-finished">{translate('ui.cheat.finished_hint')}</p>}
      <label className="hud__checkbox">
        <input
          type="checkbox"
          data-testid="cheat-toggle"
          checked={snapshot.cheatModeEnabled}
          disabled={finished}
          onChange={(event) => onToggle(event.target.checked)}
        />
        {translate('ui.cheat.toggle_label')}
      </label>

      <div data-testid="cheat-stock-list">
        {ownStock.length === 0 ? (
          <p>{translate('ui.cheat.empty_stock')}</p>
        ) : (
          <ul>
            {ownStock.map((entry) => {
              const locked = entry.locked === true;
              return (
                <li key={entry.goodId} data-testid={`cheat-row-${entry.goodId}`}>
                  <span>
                    {translate(`content.good.${entry.goodId.split(':')[1] ?? ''}`)}{' '}
                    <strong data-testid={`cheat-qty-${entry.goodId}`}>{entry.quantity}</strong>
                    {locked && (
                      <span data-testid={`cheat-locked-${entry.goodId}`}>
                        {' '}
                        {translate('ui.cheat.locked_label')}
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    className="hud__button"
                    data-testid={`cheat-dec-${entry.goodId}`}
                    disabled={finished || entry.quantity <= 0}
                    onClick={() => onAdjustStock(entry.goodId, -1)}
                  >
                    {translate('ui.cheat.decrease_button')}
                  </button>
                  <button
                    type="button"
                    className="hud__button"
                    data-testid={`cheat-inc-${entry.goodId}`}
                    disabled={finished}
                    onClick={() => onAdjustStock(entry.goodId, 1)}
                  >
                    {translate('ui.cheat.increase_button')}
                  </button>
                  <button
                    type="button"
                    className="hud__button"
                    data-testid={`cheat-lock-${entry.goodId}`}
                    disabled={finished}
                    onClick={() =>
                      onToggleLock !== undefined
                        ? onToggleLock(entry.goodId)
                        : onLockStock(entry.goodId, !locked)
                    }
                  >
                    {translate(locked ? 'ui.cheat.unlock_button' : 'ui.cheat.lock_button')}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="hud__row">
        <label>
          {translate('ui.cheat.stock_good_label')}
          <input
            type="text"
            data-testid="cheat-good-id"
            value={goodId}
            disabled={finished}
            onChange={(event) => setGoodId(event.target.value)}
          />
        </label>
        <label>
          {translate('ui.cheat.stock_quantity_label')}
          <input
            type="number"
            data-testid="cheat-quantity"
            value={quantity}
            disabled={finished}
            onChange={(event) => setQuantity(Number(event.target.value))}
          />
        </label>
        <button
          type="button"
          className="hud__button"
          data-testid="cheat-apply"
          disabled={finished}
          onClick={() => {
            if (!Number.isInteger(quantity) || quantity < 0) {
              setPanelError(translate('alert.invalid_payload'));
              return;
            }
            setPanelError('');
            onSetStock(goodId, quantity);
          }}
        >
          {translate('ui.cheat.apply_stock_button')}
        </button>
      </div>
      <button
        type="button"
        className="hud__button"
        data-testid="cheat-complete-tick"
        disabled={finished}
        onClick={onCompleteTick}
      >
        {translate('ui.cheat.complete_tick_button')}
      </button>
      {panelError && <p className="hud__error">{panelError}</p>}
    </aside>
  );
}
