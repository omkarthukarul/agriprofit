import { useAgpTranslation } from '../i18n/AgpI18n.jsx';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  Truck,
  XCircle,
} from 'lucide-react';

const AGP_STATUS_STYLES = {
  active: { tone: 'bg-success-container text-on-success-container', text: 'Active', Icon: CheckCircle2 },
  accepted: { tone: 'bg-success-container text-on-success-container', text: 'Accepted', Icon: CheckCircle2 },
  approved: { tone: 'bg-success-container text-on-success-container', text: 'Approved', Icon: CheckCircle2 },
  completed: { tone: 'bg-success-container text-on-success-container', text: 'Completed', Icon: CheckCircle2 },
  delivered: { tone: 'bg-success-container text-on-success-container', text: 'Delivered', Icon: CheckCircle2 },
  received: { tone: 'bg-success-container text-on-success-container', text: 'Received', Icon: CheckCircle2 },
  open: { tone: 'bg-success-container text-on-success-container', text: 'Open', Icon: CheckCircle2 },
  simulated: { tone: 'bg-primary-container text-on-primary-container', text: 'Settled (Demo)', Icon: CheckCircle2 },

  pending: { tone: 'bg-warning-container text-on-warning-container', text: 'Pending', Icon: Clock },
  requested: { tone: 'bg-warning-container text-on-warning-container', text: 'Requested', Icon: Clock },
  available: { tone: 'bg-warning-container text-on-warning-container', text: 'Available', Icon: Clock },
  sent: { tone: 'bg-warning-container text-on-warning-container', text: 'Sample Sent', Icon: Clock },

  confirmed: { tone: 'bg-info-container text-on-info-container', text: 'Confirmed', Icon: CheckCircle2 },
  pickedUp: { tone: 'bg-info-container text-on-info-container', text: 'Picked Up', Icon: Truck },
  inTransit: { tone: 'bg-info-container text-on-info-container', text: 'In Transit', Icon: Truck },
  dispatched: { tone: 'bg-info-container text-on-info-container', text: 'Dispatched', Icon: Truck },

  rejected: { tone: 'bg-error-container text-on-error-container', text: 'Rejected', Icon: XCircle },
  cancelled: { tone: 'bg-error-container text-on-error-container', text: 'Cancelled', Icon: XCircle },
  blocked: { tone: 'bg-error-container text-on-error-container', text: 'Blocked', Icon: Lock },
  closed: { tone: 'bg-surface text-on-surface-muted border border-outline', text: 'Closed', Icon: AlertCircle },
};

/**
 * Displays a status pill with icon + text label (never relies on color alone).
 */
export function AgpStatusBadge({ status, label, className = '' }) {
  const { t } = useAgpTranslation();
  const cfg = AGP_STATUS_STYLES[status] || {
    tone: 'bg-surface text-on-surface-muted border border-outline',
    text: status || 'Unknown',
    Icon: AlertCircle,
  };
  const IconComponent = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${cfg.tone} ${className}`}
    >
      <IconComponent className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{t(label || cfg.text)}</span>
    </span>
  );
}
