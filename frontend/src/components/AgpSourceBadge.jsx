import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { Database, FlaskConical, Info } from 'lucide-react';
import { agpFormatDate } from '../utils/agpFormatters.js';

/**
 * Transparency badge showing whether data is live API or simulated/demo.
 * Never claims simulated or demo fallback data is live.
 */
export function AgpSourceBadge({
  source = 'live',
  observedAt,
  sourceUrl,
  isStale = false,
  isSimulated = false,
  className = '',
}) {
  const { t } = useAgpTranslation();
  const simulated = Boolean(isSimulated) || source === 'demo' || source === 'demo-mock';
  const label = simulated
    ? source === 'demo-mock'
      ? t('Demo Mock Data (Non-persistent)')
      : source && !['live', 'demo'].includes(source)
        ? t('{source} • Simulated', { source: t(source) })
        : t('Simulated Estimate (Demo)')
    : t(source === 'live' ? 'Live Verified API' : source);
  const officialSource = !simulated && typeof sourceUrl === 'string' && sourceUrl === 'https://www.msamb.com/Sakal.aspx';


  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm max-w-full ${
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
      {officialSource ? (
        <a className="underline" href={sourceUrl} target="_blank" rel="noreferrer">{label}</a>
      ) : <span>{label}</span>}
      {isStale ? <span>{t('Historical report')}</span> : null}
      {observedAt ? (
        <span className="opacity-80 inline-flex items-center gap-1">
          <Info className="w-3 h-3" aria-hidden="true" />
          {agpFormatDate(observedAt)}
        </span>
      ) : null}
    </span>
  );
}
