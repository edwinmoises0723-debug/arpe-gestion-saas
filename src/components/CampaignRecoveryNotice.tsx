import { CircleAlert } from 'lucide-react'

export function CampaignRecoveryNotice({ title, description, actionLabel, onAction, busy = false, className = '' }: {
  title: string
  description: string
  actionLabel: string
  onAction: () => void
  busy?: boolean
  className?: string
}) {
  return <section className={`campaign-recovery-card ${className}`} role="alert">
    <span className="campaign-recovery-icon"><CircleAlert size={20} aria-hidden="true" /></span>
    <div className="campaign-recovery-copy"><h3>{title}</h3><p>{description}</p></div>
    <button type="button" className="primary" disabled={busy} onClick={onAction}>{actionLabel}</button>
  </section>
}
