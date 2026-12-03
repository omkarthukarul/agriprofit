import { Database, FlaskConical, Info } from 'lucide-react';
import { agpFormatDate } from '../utils/agpFormatters.js';

/**
 * Transparency badge showing whether data is live API or simulated/demo.
 * Never claims simulated or demo fallback data is live.
 */
export function AgpSourceBadge({
  source = 'live',
  observedAt,
  isSimulated = false,
  className = '',
}) {
  const simulated = Boolean(isSimulated) || source === 'demo' || source === 'demo-mock';
  const label = simulated
    ? source === 'demo-mock'
      ? 'Demo Mock Data (Non-persistent)'
      : source && source !== 'live'
        ? `${source} • Simulated`
        : 'Simulated Estimate (Demo)'
    : 'Live Verified API';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm whitespace-nowrap ${
        simulated
          ? 'bg-warning-container text-on-warning-container'
          : 'bg-success-container text-on-success-container'
      } ${className}`}
    >
      {simulated ? (
        <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
      {observedAt ? (
        <span className="opacity-80 inline-flex items-center gap-1">
          <Info className="w-3 h-3" aria-hidden="true" />
          {agpFormatDate(observedAt)}
        </span>
      ) : null}
    </span>
  );
}
