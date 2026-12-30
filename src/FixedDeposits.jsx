import { useState } from 'react'
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Switch } from 'antd'
import { BankOutlined, LockOutlined, PlusOutlined } from '@ant-design/icons'
import { money, todayDate, toCents, validDate } from './budget'
import { estimatedInterest, maturityDate } from './deposits'

const formatDate = new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
const showDate = date => formatDate.format(new Date(date + 'T12:00:00'))

function DepositForm({ available, onSave, onClose }) {
  const [form] = Form.useForm()
  const amount = Form.useWatch('amount', form)
  const rate = Form.useWatch('rate', form)
  const term = Form.useWatch('term', form)
  const start = Form.useWatch('start', form)
  const fromSavings = Form.useWatch('fromSavings', form)
  const limit = fromSavings ? Math.min(999999999, Math.max(available, 0) / 100) : 999999999
  const canEstimate = amount > 0 && rate >= 0 && rate !== null && Number.isInteger(term) && term >= 1 && term <= 120 && validDate(start)
  const estimate = canEstimate ? { amount: toCents(amount), rate, term, start } : null

  return (
    <Form form={form} layout="vertical" requiredMark={false} initialValues={{ start: todayDate, term: 12, fromSavings: available > 0 }}
      onFinish={values => onSave({ ...values, name: values.name.trim(), amount: toCents(values.amount) })}>
      <Form.Item label="Deposit name" name="name" rules={[{ required: true, whitespace: true, message: 'Enter a deposit name.' }]}>
        <Input maxLength={60} placeholder="e.g. 12-month FD" />
      </Form.Item>
      <Form.Item label="Amount (RM)" name="amount" rules={[{ required: true, type: 'number', min: 0.01, max: limit, message: fromSavings ? 'Enter an amount within your available savings.' : 'Enter a deposit amount greater than zero.' }]}>
        <InputNumber precision={2} inputMode="decimal" style={{ width: '100%' }} />
      </Form.Item>
      <div className="fd-fields">
        <Form.Item label="Annual rate (%)" name="rate" rules={[{ required: true, type: 'number', min: 0, max: 100, message: 'Enter an annual rate from 0 to 100%.' }]}>
          <InputNumber min={0} max={100} precision={3} inputMode="decimal" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="Term (months)" name="term" rules={[{ required: true, type: 'integer', min: 1, max: 120, message: 'Enter 1 to 120 months.' }]}>
          <InputNumber min={1} max={120} inputMode="numeric" style={{ width: '100%' }} />
        </Form.Item>
      </div>
      <Form.Item label="Start date" name="start" rules={[{
        validator: (_, value) => validDate(value) && value <= todayDate ? Promise.resolve() : Promise.reject(new Error('Choose today or an earlier date.')),
      }]}>
        <Input type="date" min="1900-01-01" max={todayDate} />
      </Form.Item>
      <Form.Item label="Use my recorded savings" name="fromSavings" valuePropName="checked"
        extra={fromSavings ? `${money(Math.max(0, available))} available from recorded savings.` : 'Leave off for money you haven’t already counted in Duit.'}>
        <Switch />
      </Form.Item>
      {estimate && <div className="fd-estimate" aria-live="polite">
        <div>Maturity date <strong>{showDate(maturityDate(estimate))}</strong></div>
        <div>Estimated interest <strong>{money(estimatedInterest(estimate))}</strong></div>
        <div>Estimated maturity value <strong>{money(estimate.amount + estimatedInterest(estimate))}</strong></div>
      </div>}
      <p className="fd-help">Duit uses simple interest for this estimate. Your bank determines the actual payout.</p>
      <div className="modal-actions">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="primary" htmlType="submit">Lock savings</Button>
      </div>
    </Form>
  )
}

export default function FixedDeposits({ deposits, available, onChange }) {
  const [adding, setAdding] = useState(false)

  function save(values) {
    if (values.amount <= 0 || (values.fromSavings && values.amount > available)) return
    onChange([{ ...values, id: crypto.randomUUID(), status: 'locked' }, ...deposits])
    setAdding(false)
  }

  function closeDeposit(id, status) {
    onChange(deposits.map(item => item.id === id ? { ...item, status, closedOn: todayDate } : item))
  }

  return (
    <>
      <section className="panel fixed-deposits">
        <div className="panel-heading">
          <span className="section-icon saving"><BankOutlined aria-hidden="true" /></span>
          <div><h2>Fixed deposits</h2></div>
          <button type="button" className="category-action add-category" onClick={() => setAdding(true)}>
            <PlusOutlined aria-hidden="true" /> Add FD
          </button>
        </div>
        <div className="fd-note">
          <p>Track your deposits, interest rates, and maturity dates.</p>
        </div>
        {deposits.length === 0 && <p className="empty-category">No fixed deposits yet.</p>}
        {deposits.map(deposit => {
          const maturity = maturityDate(deposit)
          const matured = maturity <= todayDate
          const locked = deposit.status === 'locked'
          const interest = estimatedInterest(deposit)
          return (
            <article className="fd-item" key={deposit.id}>
              <div className="fd-item-title">
                <span className="category-icon saving"><LockOutlined aria-hidden="true" /></span>
                <h3>{deposit.name}</h3>
                <span className="fd-status">{locked ? (matured ? 'Matured' : 'Locked') : (deposit.status === 'cancelled' ? 'Cancelled' : 'Released')}</span>
              </div>
              <dl className="fd-details">
                <div><dt>Amount</dt><dd>{money(deposit.amount)}</dd></div>
                <div><dt>Annual rate</dt><dd>{deposit.rate}%</dd></div>
                <div><dt>{locked ? 'Matures' : 'Closed'}</dt><dd>{showDate(locked ? maturity : deposit.closedOn)}</dd></div>
                {locked && <div><dt>Estimated at maturity</dt><dd>{money(deposit.amount + interest)}</dd></div>}
              </dl>
              {locked && <Popconfirm
                title={matured ? 'Release this FD?' : 'Cancel this FD?'}
                description={deposit.fromSavings === false
                  ? 'This removes its amount from your tracked total.'
                  : 'This returns the original amount to your free savings in Duit.'}
                okText={matured ? 'Release' : 'Cancel FD'}
                cancelText="Keep FD"
                onConfirm={() => closeDeposit(deposit.id, matured ? 'released' : 'cancelled')}>
                <Button type="text" danger={!matured} aria-label={`${matured ? 'Release' : 'Cancel'} FD: ${deposit.name}`}>{matured ? 'Release funds' : 'Cancel FD'}</Button>
              </Popconfirm>}
            </article>
          )
        })}
      </section>
      {adding && <Modal open title="Add fixed deposit" onCancel={() => setAdding(false)} footer={null}>
        <DepositForm available={available} onSave={save} onClose={() => setAdding(false)} />
      </Modal>}
    </>
  )
}
