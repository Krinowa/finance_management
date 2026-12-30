import { Button } from 'antd'
import { CategoryIcon } from './CategoryForm'
import { money, sumBy } from './budget'

export default function PlanBreakdown({ spending, savings, onEdit, onClose }) {
  const groups = [
    { name: 'Spending budgets', categories: spending },
    { name: 'Savings goals', categories: savings },
  ]
  const total = sumBy(spending, 'limit') + sumBy(savings, 'limit')

  return (
    <div className="plan-breakdown">
      {groups.map(group => (
        <section className="plan-group" key={group.name}>
          <div className="plan-group-heading"><h3>{group.name}</h3><strong>{money(sumBy(group.categories, 'limit'))}</strong></div>
          {group.categories.length === 0 && <p className="plan-empty">No categories in this group.</p>}
          {group.categories.map(category => (
            <div className="plan-row" key={category.id}>
              <span className={'category-icon ' + category.kind}><CategoryIcon category={category} /></span>
              <span className="category-name">{category.name}</span>
              <strong>{money(category.limit)}</strong>
              <Button type="text" size="small" aria-label={`Edit ${category.name} in plan`} onClick={() => onEdit(category)}>Edit</Button>
            </div>
          ))}
        </section>
      ))}
      <div className="plan-total"><strong>Total planned</strong><strong>{money(total)}</strong></div>
      <div className="modal-actions"><Button type="primary" onClick={onClose}>Done</Button></div>
    </div>
  )
}
