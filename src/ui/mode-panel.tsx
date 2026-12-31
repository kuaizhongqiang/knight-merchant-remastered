/** Mode bar and match result: version/mission switch, resign and restart. */
import type { SnapshotMode } from '../contracts/snapshot.ts';
import type { Hand } from '../contracts/world.ts';
import { LOCAL_PLAYER_HAND_ID } from '../contracts/world.ts';

export interface ModePanelProps {
  readonly mode: SnapshotMode | null;
  readonly hands: readonly Hand[];
  readonly translate: (key: string) => string;
  readonly onSetMode: (mode: 'versus' | 'mission') => void;
  readonly onRestart: () => void;
  readonly onResign: () => void;
}

export function ModePanel({
  mode,
  hands,
  translate,
  onSetMode,
  onRestart,
  onResign,
}: ModePanelProps) {
  const kind = mode?.kind ?? 'versus';
  const finished = mode?.victory.finished === true;
  const localVictory =
    finished &&
    (mode?.victory.winnerHandId === LOCAL_PLAYER_HAND_ID ||
      (mode?.kind === 'mission' && mode?.victory.outcome === 'victory'));
  const outcomeKey = !finished
    ? 'ui.mode.playing'
    : mode?.victory.outcome === 'draw'
      ? 'ui.mode.draw'
      : localVictory
        ? 'ui.mode.victory'
        : 'ui.mode.defeat';
  const winner = hands.find((hand) => hand.id === mode?.victory.winnerHandId);
  return (
    <section
      className="hud__mode"
      data-testid="mode-panel"
      aria-label={translate('ui.mode.panel_label')}
    >
      <button
        type="button"
        className={`hud__button${kind === 'versus' ? ' hud__speed--active' : ''}`}
        data-testid="mode-versus"
        aria-pressed={kind === 'versus'}
        onClick={() => onSetMode('versus')}
      >
        {translate('ui.mode.versus_button')}
      </button>
      <button
        type="button"
        className={`hud__button${kind === 'mission' ? ' hud__speed--active' : ''}`}
        data-testid="mode-mission"
        aria-pressed={kind === 'mission'}
        onClick={() => onSetMode('mission')}
      >
        {translate('ui.mode.mission_button')}
      </button>
      <button type="button" className="hud__button" data-testid="mode-restart" onClick={onRestart}>
        {translate('ui.mode.restart_button')}
      </button>
      {kind === 'versus' && !finished && (
        <button type="button" className="hud__button" data-testid="mode-resign" onClick={onResign}>
          {translate('ui.mode.resign_button')}
        </button>
      )}
      <span
        className="hud__badge"
        data-testid="match-result"
        data-finished={finished ? 'true' : 'false'}
        data-outcome={mode?.victory.outcome ?? 'playing'}
      >
        {translate(outcomeKey)}
        {finished && winner !== undefined ? ` · ${winner.label}` : ''}
        {finished && mode?.victory.reason != null
          ? ` · ${translate(`alert.reason_${mode.victory.reason}`)}`
          : ''}
      </span>
    </section>
  );
}
