import { useState } from 'react'
import { money, monthLabel, shiftMonth } from './budget'

export default function Spending({ plans, month, onOpenMonth }) {
  const [year, setYear] = useState(month.slice(0, 4))
  const [category, setCategory] = useState('')
  const years = new Set([month.slice(0, 4)])
  const categories = new Map()
  const totals = new Map()

  for (const [period, plan] of Object.entries(plans).sort(([a], [b]) => b.localeCompare(a))) {
    const periodYear = period.slice(0, 4)
    years.add(periodYear)
    for (const entry of plan.entries) {
      if (entry.kind !== 'spending') continue
      if (!categories.has(entry.category)) {
        categories.set(entry.category, plan.categories.find(item => item.id === entry.category)?.name ?? entry.name)
      }
      if (category && entry.category !== category) continue
      const key = year ? period : periodYear
      const total = totals.get(key) ?? { count: 0, amount: 0 }
      total.count++
      total.amount += entry.amount
      totals.set(key, total)
    }
  }

  const yearOptions = [...years].sort().reverse()
  const periods = year ? Array.from({ length: 12 }, (_, offset) => shiftMonth(year + '-01', offset)) : yearOptions
  const rows = periods.map(period => ({ period, count: 0, amount: 0, ...totals.get(period) }))
  const total = rows.reduce((sum, row) => ({ count: sum.count + row.count, amount: sum.amount + row.amount }), { count: 0, amount: 0 })

  return (
    <section className="panel spending-report" aria-label="Spending report">
      <div className="report-heading">
        <div><h2>{year ? `${year} monthly spending` : 'Spending by year'}</h2><p>Savings contributions are excluded.</p></div>
        <div className="report-filters">
          <label>Year
            <select value={year} onChange={event => setYear(event.target.value)}>
              <option value="">All years</option>
              {yearOptions.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label>Category
            <select value={category} onChange={event => setCategory(event.target.value)}>
              <option value="">All spending</option>
              {[...categories].sort(([, a], [, b]) => a.localeCompare(b)).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
            </select>
          </label>
        </div>
      </div>
      <table>
        <thead><tr><th scope="col">{year ? 'Month' : 'Year'}</th><th scope="col">Expenses</th><th scope="col">Spent</th></tr></thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.period}>
              <th scope="row">
                <button className="report-link" onClick={() => year ? onOpenMonth(row.period) : setYear(row.period)}>
                  {year ? monthLabel(row.period) : row.period}
                </button>
              </th>
              <td>{row.count}</td>
              <td>{money(row.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">Total</th><td>{total.count}</td><td>{money(total.amount)}</td></tr></tfoot>
      </table>
    </section>
  )
}
