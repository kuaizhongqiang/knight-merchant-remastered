/** Alerts: text + icon + severity, never color alone (UX_CONTROLS section 3). */
import { useState } from 'react';
import type { AlertSeverity, HudAlert } from '../contracts/snapshot.ts';

export interface AlertsProps {
  readonly alerts: readonly HudAlert[];
  readonly translate: (key: string) => string;
}

const SEVERITY_ICON_KEY: Record<AlertSeverity, string> = {
  info: 'ui.alert.icon_info',
  warning: 'ui.alert.icon_warning',
  error: 'ui.alert.icon_error',
};

const SEVERITY_LABEL_KEY: Record<AlertSeverity, string> = {
  info: 'ui.alert.severity_info',
  warning: 'ui.alert.severity_warning',
  error: 'ui.alert.severity_error',
};

/** Dismissible alerts keep the 1080p first screen uncluttered (N3). */
export function Alerts({ alerts, translate }: AlertsProps) {
  const [dismissed, setDismissed] = useState<readonly string[]>([]);
  const visible = alerts.filter((alert) => !dismissed.includes(alert.id));

  return (
    <section className="hud__alerts" aria-label={translate('ui.hud.panel_label')}>
      <ul className="hud__alert-list" data-testid="hud-alerts">
        {visible.length === 0 ? (
          <li className="hud__alert hud__alert--empty" data-severity="info">
            <span className="hud__alert-icon" aria-hidden="true">
              {translate('ui.alert.icon_info')}
            </span>
            <span className="hud__alert-text">{translate('ui.alert.empty')}</span>
          </li>
        ) : (
          visible.map((alert) => (
            <li
              key={alert.id}
              className={`hud__alert hud__alert--${alert.severity}`}
              data-severity={alert.severity}
              data-testid="hud-alert"
            >
              <span className="hud__alert-icon" aria-hidden="true">
                {translate(SEVERITY_ICON_KEY[alert.severity])}
              </span>
              <span className="hud__alert-severity">
                {translate(SEVERITY_LABEL_KEY[alert.severity])}
              </span>
              <span className="hud__alert-text">{translate(alert.messageKey)}</span>
              <span className="hud__alert-tick">#{alert.tick}</span>
              <button
                type="button"
                className="hud__alert-dismiss"
                aria-label={translate('ui.alert.dismiss')}
                data-testid="hud-alert-dismiss"
                onClick={() =>
                  setDismissed((previous) => [
                    ...previous.filter((id) => alerts.some((alert) => alert.id === id)),
                    alert.id,
                  ])
                }
              >
                {translate('ui.alert.icon_error')}
              </button>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
