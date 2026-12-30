import { useState } from 'react'
import { Button, Modal } from 'antd'
import { RightOutlined } from '@ant-design/icons'
import { CategoryIcon } from './CategoryForm'
import { money, monthLabel, shiftMonth } from './budget'
import SpendingChart from './SpendingChart'

const expenseDate = new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })

function MonthExpenses({ plan, category, onEdit }) {
  const entries = (plan?.entries ?? [])
    .filter(entry => entry.kind === 'spending' && (!category || entry.category === category))
    .sort((first, second) => second.date.localeCompare(first.date))
  if (!entries.length) return <p className="expense-detail-empty">No expenses for this month and category.</p>

  return (
    <div className="expense-details">
      <ul aria-label="Recorded expenses">
        {entries.map(entry => {
          const item = plan.categories.find(candidate => candidate.id === entry.category)
          const categoryName = item?.name ?? entry.name
          return (
            <li key={entry.id}>
              <span className="category-icon spending"><CategoryIcon category={item} /></span>
              <div className="category-name">
                <strong>{entry.note || categoryName}</strong>
                <small><time dateTime={entry.date}>{expenseDate.format(new Date(entry.date + 'T12:00:00'))}</time>{entry.note && ` · ${categoryName}`}</small>
              </div>
              <strong className="expense-detail-amount">{money(entry.amount)}</strong>
            </li>
          )
        })}
      </ul>
      <button type="button" className="report-link expense-detail-edit" onClick={onEdit}>Edit in Activity <RightOutlined aria-hidden="true" /></button>
    </div>
  )
}

export default function Spending({ plans, month, onOpenMonth }) {
  const [year, setYear] = useState(month.slice(0, 4))
  const [category, setCategory] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(null)

  function changeYear(nextYear) {
    setYear(nextYear)
    setSelectedMonth(null)
  }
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
            <select value={year} onChange={event => changeYear(event.target.value)}>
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
      <SpendingChart key={year} rows={rows} monthly={Boolean(year)} />
      <table aria-label={year ? `Monthly spending in ${year}` : 'Annual spending totals'}>
        <thead><tr><th scope="col">{year ? 'Month' : 'Year'}</th><th scope="col">Expenses</th><th scope="col">Spent</th></tr></thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.period}>
              <th scope="row">
                <button type="button" className="report-link month-details-toggle" aria-haspopup={year ? 'dialog' : undefined}
                  onClick={() => year ? setSelectedMonth(row.period) : changeYear(row.period)}>
                  {year ? monthLabel(row.period) : row.period}<RightOutlined aria-hidden="true" />
                </button>
              </th>
              <td>{row.count}</td>
              <td>{money(row.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">Total</th><td>{total.count}</td><td>{money(total.amount)}</td></tr></tfoot>
      </table>
      {selectedMonth && <Modal open title={`Expenses for ${monthLabel(selectedMonth)}`}
        onCancel={() => setSelectedMonth(null)} styles={{ body: { maxHeight: '60dvh', overflowY: 'auto' } }}
        footer={<Button type="primary" onClick={() => setSelectedMonth(null)}>Done</Button>}>
        <MonthExpenses plan={plans[selectedMonth]} category={category} onEdit={() => onOpenMonth(selectedMonth)} />
      </Modal>}
    </section>
  )
}
