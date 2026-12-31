/** Minimal command panel: exposes placement/recruit/squad actions through the controller. */
import { useState } from 'react';

export interface CommandPanelOption {
  readonly id: string;
  readonly labelKey: string;
}

export interface CommandPanelProps {
  readonly translate: (key: string) => string;
  readonly buildingOptions: readonly CommandPanelOption[];
  readonly unitOptions: readonly CommandPanelOption[];
  readonly disabled?: boolean;
  readonly onPlaceRoad: (x: number, y: number) => void;
  readonly onPlaceBuilding: (buildingId: string, x: number, y: number) => void;
  readonly onRecruit: (unitId: string) => void;
  readonly onFormSquad: () => void;
  readonly onOrderAttack: () => void;
}

export function CommandPanel({
  translate,
  buildingOptions,
  unitOptions,
  disabled = false,
  onPlaceRoad,
  onPlaceBuilding,
  onRecruit,
  onFormSquad,
  onOrderAttack,
}: CommandPanelProps) {
  const [x, setX] = useState(2);
  const [y, setY] = useState(5);
  const [buildingId, setBuildingId] = useState(buildingOptions[0]?.id ?? 'base:sawmill');
  const [unitId, setUnitId] = useState(
    unitOptions.find((option) => option.id === 'base:recruit')?.id ??
      unitOptions[0]?.id ??
      'base:carrier',
  );
  return (
    <section
      className="hud__commands"
      data-testid="command-panel"
      aria-label={translate('ui.command.panel_label')}
    >
      <div className="hud__row">
        <label>
          {translate('ui.command.x_label')}
          <input
            type="number"
            data-testid="cmd-x"
            value={x}
            onChange={(event) => setX(Number(event.target.value))}
          />
        </label>
        <label>
          {translate('ui.command.y_label')}
          <input
            type="number"
            data-testid="cmd-y"
            value={y}
            onChange={(event) => setY(Number(event.target.value))}
          />
        </label>
        <button
          type="button"
          className="hud__button"
          data-testid="cmd-place-road"
          disabled={disabled}
          onClick={() => onPlaceRoad(x, y)}
        >
          {translate('ui.command.place_road_button')}
        </button>
      </div>
      <div className="hud__row">
        <label>
          {translate('ui.command.building_label')}
          <select
            data-testid="cmd-building"
            value={buildingId}
            onChange={(event) => setBuildingId(event.target.value)}
          >
            {buildingOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {translate(option.labelKey)} ({option.id})
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="hud__button"
          data-testid="cmd-place-building"
          disabled={disabled}
          onClick={() => onPlaceBuilding(buildingId, x, y)}
        >
          {translate('ui.command.place_building_button')}
        </button>
      </div>
      <div className="hud__row">
        <label>
          {translate('ui.command.unit_label')}
          <select
            data-testid="cmd-unit"
            value={unitId}
            onChange={(event) => setUnitId(event.target.value)}
          >
            {unitOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {translate(option.labelKey)} ({option.id})
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="hud__button"
          data-testid="cmd-recruit"
          disabled={disabled}
          onClick={() => onRecruit(unitId)}
        >
          {translate('ui.command.recruit_button')}
        </button>
        <button
          type="button"
          className="hud__button"
          data-testid="cmd-form-squad"
          disabled={disabled}
          onClick={onFormSquad}
        >
          {translate('ui.command.form_squad_button')}
        </button>
        <button
          type="button"
          className="hud__button"
          data-testid="cmd-order-attack"
          disabled={disabled}
          onClick={onOrderAttack}
        >
          {translate('ui.command.order_attack_button')}
        </button>
      </div>
    </section>
  );
}
