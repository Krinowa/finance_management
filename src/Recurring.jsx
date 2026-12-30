import { useState } from 'react'
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Select } from 'antd'
import { CalendarOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { money, monthlyDueDate, monthLabel, toCents } from './budget'

export default function Recurring({ rules, month, categories, entries, onChange, onReview }) {
  const [editor, setEditor] = useState(null)
  const paid = new Set(entries.filter(entry => entry.recurringMonth === month).map(entry => entry.recurringId))

  function save(values) {
    const rule = { ...values, id: editor.id ?? crypto.randomUUID(), name: values.name.trim(), amount: toCents(values.amount) }
    onChange(editor.id ? rules.map(item => item.id === rule.id ? rule : item) : [...rules, rule])
    setEditor(null)
  }

  return (
    <section className="panel recurring">
      <div className="panel-heading">
        <div className="section-icon spending"><CalendarOutlined aria-hidden="true" /></div>
        <div><h2>Recurring expenses</h2><p>Review monthly bills before adding them to spending.</p></div>
        <button className="icon-button add-category" aria-label="Add recurring expense" onClick={() => setEditor({ start: month, day: 1 })}><PlusOutlined aria-hidden="true" /></button>
      </div>
      {!rules.length && <p className="empty-category">No recurring expenses yet.</p>}
      {rules.map(rule => {
        const startsLater = rule.start > month
        const isPaid = paid.has(rule.id)
        const date = monthlyDueDate(month, rule.day)
        return (
          <div className="entry recurring-entry" key={rule.id}>
            <div className="category-name"><strong>{rule.name}</strong><small>{startsLater ? `Starts ${monthLabel(rule.start)}` : `Due ${date}`} · {money(rule.amount)}{isPaid ? ' · Recorded' : ''}</small></div>
            {!startsLater && !isPaid && <Button onClick={() => onReview({ ...rule, date, occurrenceMonth: month })}>Review<span className="visually-hidden"> {rule.name}</span></Button>}
            <button className="icon-button" aria-label={`Edit recurring expense: ${rule.name}`} onClick={() => setEditor({ ...rule, amount: rule.amount / 100 })}><EditOutlined aria-hidden="true" /></button>
            <Popconfirm title="Remove this recurring expense?" description="Recorded payments will stay in your history." onConfirm={() => onChange(rules.filter(item => item.id !== rule.id))}>
              <button className="icon-button" aria-label={`Remove recurring expense: ${rule.name}`}><DeleteOutlined aria-hidden="true" /></button>
            </Popconfirm>
          </div>
        )
      })}
      {editor && <Modal open title={editor.id ? 'Edit recurring expense' : 'Add recurring expense'} onCancel={() => setEditor(null)} footer={null}>
        <Form layout="vertical" requiredMark={false} initialValues={editor} onFinish={save}>
          <Form.Item label="Expense name" name="name" rules={[{ required: true, whitespace: true }]}><Input maxLength={120} placeholder="e.g. Phone bill" /></Form.Item>
          <Form.Item label="Amount (RM)" name="amount" rules={[{ required: true, type: 'number', min: 0.01, max: 999999999 }]}><InputNumber style={{ width: '100%' }} inputMode="decimal" min={0.01} max={999999999} precision={2} /></Form.Item>
          <Form.Item label="Spending category" name="category" rules={[{
            validator: (_, value) => categories.some(category => category.id === value) ? Promise.resolve() : Promise.reject(new Error('Choose a spending category.')),
          }]}><Select options={categories.map(item => ({ label: item.name, value: item.id }))} /></Form.Item>
          <Form.Item label="Starts in" name="start" rules={[{ required: true, pattern: /^\d{4}-(0[1-9]|1[0-2])$/, message: 'Choose a valid start month.' }]}><Input type="month" min="1900-01" /></Form.Item>
          <Form.Item label="Day of month" name="day" extra="Shorter months use their last day." rules={[{ required: true, type: 'integer', min: 1, max: 31 }]}><InputNumber min={1} max={31} precision={0} /></Form.Item>
          <div className="modal-actions"><Button onClick={() => setEditor(null)}>Cancel</Button><Button type="primary" htmlType="submit">Save recurring expense</Button></div>
        </Form>
      </Modal>}
    </section>
  )
}
