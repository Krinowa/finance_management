import { Button, Form, Input, InputNumber, Select } from 'antd'
import { getPlan, money, monthLabel, sumBy, toCents, todayDate, validDate } from './budget'

export default function TransactionForm({ amountRef, plans, month, dialog, onSave, onCancel }) {
  const [form] = Form.useForm()
  const { entry, category, recurring } = dialog
  const startingDate = entry?.date ?? recurring?.date ?? (category && month !== todayDate.slice(0, 7) ? month + '-01' : todayDate)
  const startingPlan = getPlan(plans, startingDate.slice(0, 7))
  const initialCategory = startingPlan.categories.find(item => item.id === (entry?.category ?? recurring?.category ?? category?.id))
  const date = Form.useWatch('date', form) ?? startingDate
  const categoryId = Form.useWatch('category', form)
  const amount = Form.useWatch('amount', form)
  const initialAmount = entry?.amount ?? recurring?.amount
  const targetMonth = validDate(date) ? date.slice(0, 7) : month
  const target = getPlan(plans, targetMonth)
  const available = target.categories.filter(item => !recurring || item.kind === 'spending')
  const selected = available.find(item => item.id === categoryId)
  const recentIds = [...new Set(Object.values(plans).flatMap(plan => plan.entries)
    .sort((a, b) => (b.recordedAt ?? b.date).localeCompare(a.recordedAt ?? a.date))
    .map(item => item.category))].slice(0, 4)
  const recent = recentIds.flatMap(id => available.filter(item => item.id === id))
  const other = available.filter(item => !recent.includes(item))
  const options = [
    { label: 'Recently used', items: recent },
    { label: 'Spending', items: other.filter(item => item.kind === 'spending') },
    { label: 'Savings & goals', items: other.filter(item => item.kind === 'saving') },
  ].filter(group => group.items.length).map(group => ({
    label: group.label,
    options: group.items.map(item => ({ label: item.name, value: item.id })),
  }))

  const used = selected ? sumBy(target.entries.filter(item => item.category === selected.id && item.id !== entry?.id), 'amount') : 0
  const remaining = selected ? selected.limit - used - toCents(amount ?? 0) : 0

  return (
    <Form form={form} layout="vertical" requiredMark={false} onFinish={onSave} initialValues={{
      amount: initialAmount == null ? undefined : initialAmount / 100,
      category: initialCategory?.id,
      date: startingDate,
      note: entry?.note ?? recurring?.name,
    }}>
      <Form.Item label="Amount (RM)" name="amount" rules={[{
        required: true, type: 'number', min: 0.01, max: 999999999, message: 'Enter an amount from RM 0.01 to RM 999,999,999.',
      }]}>
        <InputNumber ref={amountRef} autoFocus inputMode="decimal" min={0.01} max={999999999} precision={2} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item label="Date" name="date" rules={[{
        validator: (_, value) => validDate(value) ? Promise.resolve() : Promise.reject(new Error('Enter a valid date from 1900 onward.')),
      }]}>
        <Input type="date" onChange={event => {
          if (!validDate(event.target.value)) return
          const destination = getPlan(plans, event.target.value.slice(0, 7))
          if (!destination.categories.some(item => item.id === form.getFieldValue('category') && (!recurring || item.kind === 'spending'))) {
            form.setFieldValue('category', null)
          }
        }} />
      </Form.Item>
      <Form.Item label="Category" name="category" dependencies={['date']} rules={[{
        validator: (_, value) => available.some(item => item.id === value) ? Promise.resolve() : Promise.reject(new Error('Choose a category for the selected month.')),
      }]}>
        <Select placeholder={options.length ? 'Choose a category' : 'No categories in this month'} options={options} />
      </Form.Item>
      {targetMonth !== month && <p className="entry-preview" role="status">This transaction will be saved in {monthLabel(targetMonth)}.</p>}
      {selected?.kind === 'spending' && <p className={`entry-preview${remaining < 0 ? ' entry-over' : ''}`} aria-live="polite">
        {remaining < 0 ? `${money(-remaining)} over budget after this expense` : `${money(remaining)} left after this expense`}
      </p>}
      <Form.Item label="Note (optional)" name="note"><Input maxLength={120} placeholder="What was it for?" /></Form.Item>
      <div className="modal-actions">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="primary" htmlType="submit">{recurring ? 'Confirm payment' : 'Save'}</Button>
      </div>
    </Form>
  )
}
