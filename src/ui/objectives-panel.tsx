/** Mission objectives & tutorial panel: consumes snapshot progress and mission definition copy keys. */
import type { MissionDefinition } from '../contracts/mission.ts';
import type { SnapshotMode } from '../contracts/snapshot.ts';

export interface ObjectivesPanelProps {
  readonly mode: SnapshotMode | null;
  readonly mission: MissionDefinition | null;
  readonly translate: (key: string) => string;
}

export function ObjectivesPanel({ mode, mission, translate }: ObjectivesPanelProps) {
  if (mode === null || mode.kind !== 'mission' || mission === null || mode.mission === null) {
    return null;
  }
  const progressById = new Map(
    mode.mission.objectives.map((objective) => [objective.id, objective]),
  );
  const currentStep = mission.objectives[mode.mission.currentStepIndex];
  return (
    <section className="hud__objectives" data-testid="objectives-panel">
      <h2>{translate('ui.objectives.panel_label')}</h2>
      <p data-testid="mission-briefing">
        {translate('ui.objectives.briefing_label')}: {translate(mission.briefingKey)}
      </p>
      {currentStep !== undefined && (
        <p data-testid="mission-current-step">
          {translate('ui.objectives.current_step_label')}: {translate(currentStep.titleKey)} -{' '}
          {translate(currentStep.hintKey)}
        </p>
      )}
      <ul data-testid="mission-objectives">
        {mission.objectives.map((objective) => {
          const progress = progressById.get(objective.id);
          const completed = progress?.completed === true;
          return (
            <li
              key={objective.id}
              data-testid={`objective-${objective.id}`}
              data-completed={completed ? 'true' : 'false'}
            >
              <span>{translate(objective.titleKey)}</span>{' '}
              <span data-testid={`objective-progress-${objective.id}`}>
                {progress?.progress ?? 0}/{objective.requiredCount}
              </span>{' '}
              <span>
                {translate(completed ? 'ui.objectives.step_done' : 'ui.objectives.step_pending')}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
