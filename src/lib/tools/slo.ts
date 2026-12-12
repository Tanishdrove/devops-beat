export interface SloBudget {
  sloPercent: number;
  dailyDowntime: string;
  weeklyDowntime: string;
  monthlyDowntime: string;
  yearlyDowntime: string;
  allowedMonthlyErrors: number;
  prometheusAlertYaml: string;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins < 60) return `${mins}m ${secs}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs < 24) return `${hrs}h ${remMins}m`;
  const days = Math.floor(hrs / 24);
  return `${days}d ${hrs % 24}h`;
}

export function calculateSloBudget(
  sloPercent: number,
  serviceName = "api-gateway",
  monthlyRequests = 10_000_000
): SloBudget {
  const clamped = Math.min(99.9999, Math.max(90, sloPercent));
  const errFraction = (100 - clamped) / 100;
  const allowedMonthlyErrors = Math.round(
    Math.max(0, monthlyRequests) * errFraction
  );

  const daySec = 86_400 * errFraction;
  const weekSec = 604_800 * errFraction;
  const monthSec = 2_592_000 * errFraction; // 30d
  const yearSec = 31_536_000 * errFraction; // 365d

  const fastBurnRate = (14.4 * errFraction).toFixed(5);
  const slowBurnRate = (6 * errFraction).toFixed(5);

  const prometheusAlertYaml = `groups:
  - name: ${serviceName}-slo-alerts
    rules:
      - alert: ${serviceName}_HighErrorBudgetBurnFast
        expr: |
          (
            sum(rate(http_requests_total{service="${serviceName}",status=~"5.."}[1h]))
            /
            sum(rate(http_requests_total{service="${serviceName}"}[1h]))
          ) > ${fastBurnRate}
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "${serviceName} burning 2% of 30d error budget in 1h (SLO ${clamped}%)"

      - alert: ${serviceName}_HighErrorBudgetBurnSlow
        expr: |
          (
            sum(rate(http_requests_total{service="${serviceName}",status=~"5.."}[6h]))
            /
            sum(rate(http_requests_total{service="${serviceName}"}[6h]))
          ) > ${slowBurnRate}
        for: 15m
        labels:
          severity: warning
        annotations:
          summary: "${serviceName} sustained SLO burn (${clamped}% target)"`;

  return {
    sloPercent: clamped,
    dailyDowntime: formatDuration(daySec),
    weeklyDowntime: formatDuration(weekSec),
    monthlyDowntime: formatDuration(monthSec),
    yearlyDowntime: formatDuration(yearSec),
    allowedMonthlyErrors,
    prometheusAlertYaml,
  };
}
