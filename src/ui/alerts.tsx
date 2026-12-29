/** Alerts: text + icon + severity, never color alone (UX_CONTROLS section 3). */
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

export function Alerts({ alerts, translate }: AlertsProps) {
  return (
    <section className="hud__alerts" aria-label={translate('ui.hud.panel_label')}>
      <ul className="hud__alert-list" data-testid="hud-alerts">
        {alerts.length === 0 ? (
          <li className="hud__alert hud__alert--empty" data-severity="info">
            <span className="hud__alert-icon" aria-hidden="true">
              {translate('ui.alert.icon_info')}
            </span>
            <span className="hud__alert-text">{translate('ui.alert.empty')}</span>
          </li>
        ) : (
          alerts.map((alert) => (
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
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
