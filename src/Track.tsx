import { inLane, lanes, type Stage } from './fulfillment'
import { Icon } from './Icons'
import './track.css'

// The same five steps for the customer's receipt and the staff detail panel.
export function Track({ stage, delivery }: { stage: Stage; delivery: boolean }) {
  if (stage === 'CANCELLED') return null
  const steps = [
    ['Bayar', 'card'],
    ['Diterima', 'check'],
    ['Dapur', 'flame'],
    delivery ? (['Diantar', 'scooter'] as const) : (['Siap diambil', 'bag'] as const),
    ['Selesai', 'pizza'],
  ] as const
  const lane = lanes.findIndex((l) => inLane(l, stage))
  const current = lane < 0 ? steps.length : lane
  return (
    <ol className="track" aria-label="Tahap pesanan">
      {steps.map(([label, icon], i) => (
        <li
          key={label}
          className={i < current ? 'done' : ''}
          aria-current={i === current ? 'step' : undefined}
        >
          <span>
            <Icon name={icon} size={20} />
          </span>
          {label}
        </li>
      ))}
    </ol>
  )
}
