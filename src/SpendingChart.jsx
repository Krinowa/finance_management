import { useState } from 'react'
import { money, monthLabel } from './budget'

const shortMonth = new Intl.DateTimeFormat('en-MY', { month: 'short' })
const axisNumber = new Intl.NumberFormat('en-MY', { notation: 'compact', maximumFractionDigits: 2 })

function axisStep(amount) {
  const rawStep = Math.max(1, amount / 4)
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  return [1, 2, 5, 10].find(step => step * magnitude >= rawStep) * magnitude
}

export default function SpendingChart({ rows, monthly }) {
  const [selectedPeriod, setSelectedPeriod] = useState(null)
  const ordered = monthly ? rows : [...rows].reverse()
  const highest = ordered.reduce((peak, row) => row.amount >= (peak?.amount ?? 0) ? row : peak, null)
  const selected = ordered.find(row => row.period === selectedPeriod) ?? highest
  const label = period => monthly ? monthLabel(period) : period
  const step = axisStep(highest?.amount ?? 0)
  const max = 4 * step

  if (!highest?.amount) {
    return <p className="chart-empty">No spending recorded for these filters.</p>
  }

  return (
    <section className="spending-chart" aria-label={monthly ? 'Monthly spending chart' : 'Yearly spending chart'}>
      <div className="chart-selection" aria-live="polite">
        <span>{label(selected.period)}</span>
        <strong>{money(selected.amount)}</strong>
        <small>{selected.count} {selected.count === 1 ? 'expense' : 'expenses'}</small>
      </div>
      <div className="chart-layout">
        <div className="chart-axis" aria-hidden="true">
          {[4, 3, 2, 1, 0].map(tick => <span key={tick}>{tick === 4 ? 'RM ' : ''}{axisNumber.format(tick * step / 100)}</span>)}
        </div>
        <div className="chart-scroll">
          <div className={'chart-columns ' + (monthly ? 'chart-months' : 'chart-years')} style={{ '--columns': ordered.length }}>
            {ordered.map(row => (
              <button type="button" className="chart-column" key={row.period}
                aria-pressed={row.period === selected.period}
                aria-label={`${label(row.period)}, ${money(row.amount)}`}
                onClick={() => setSelectedPeriod(row.period)}>
                <span className="chart-bar-area" aria-hidden="true">
                  <span className={row.amount ? 'chart-bar' : 'chart-bar chart-bar-zero'} style={{ '--bar-height': (row.amount / max * 100) + '%' }} />
                </span>
                <span className="chart-period" aria-hidden="true">
                  {monthly ? shortMonth.format(new Date(row.period + '-01T12:00:00')) : row.period}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
