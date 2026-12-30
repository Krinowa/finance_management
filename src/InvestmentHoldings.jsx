import { useState } from 'react'
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Switch } from 'antd'
import { LineChartOutlined, PlusOutlined } from '@ant-design/icons'
import { money, toCents, todayDate } from './budget'

const types = ['Stocks', 'Funds / ETFs', 'Bonds', 'Gold', 'Other']
const maxAmount = 999999999

function HoldingForm({ holding, freeSavings, onSave, onClose }) {
  const [form] = Form.useForm()
  const fromSavings = Form.useWatch('fromSavings', form)
  const available = freeSavings + (holding?.fromSavings ? holding.cost : 0)

  return (
    <Form form={form} layout="vertical" requiredMark={false}
      initialValues={holding ? { ...holding, cost: holding.cost / 100, value: holding.value / 100 } : { type: 'Stocks', fromSavings: false }}
      onFinish={values => onSave({
        ...holding, ...values, id: holding?.id ?? crypto.randomUUID(), name: values.name.trim(),
        cost: toCents(values.cost), value: toCents(values.value), updatedOn: todayDate,
      })}>
      <Form.Item label="Investment name" name="name" rules={[{ required: true, whitespace: true, message: 'Enter a name for this investment.' }]}>
        <Input maxLength={60} placeholder="e.g. My ETF" />
      </Form.Item>
      <Form.Item label="Type" name="type" rules={[{ required: true }]}>
        <Select options={types.map(type => ({ value: type, label: type }))} />
      </Form.Item>
      <div className="fd-fields">
        <Form.Item label="Amount invested (RM)" name="cost" rules={[{ required: true, type: 'number', min: 0.01, max: maxAmount, message: 'Enter the amount you invested.' }, {
          validator: (_, value) => !fromSavings || toCents(value) <= available
            ? Promise.resolve()
            : Promise.reject(new Error('This exceeds your free savings in Duit.')),
        }]}>
          <InputNumber precision={2} inputMode="decimal" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="Current value (RM)" name="value" rules={[{ required: true, type: 'number', min: 0, max: maxAmount, message: 'Enter the current value, including zero.' }]}>
          <InputNumber precision={2} inputMode="decimal" style={{ width: '100%' }} />
        </Form.Item>
      </div>
      <Form.Item label="Use my recorded savings" name="fromSavings" valuePropName="checked"
        extra={fromSavings ? `${money(Math.max(0, available))} available for this investment.` : 'Leave off for money you haven’t already counted in Duit.'}>
        <Switch />
      </Form.Item>
      <div className="modal-actions">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="primary" htmlType="submit">Save investment</Button>
      </div>
    </Form>
  )
}

export default function InvestmentHoldings({ holdings, freeSavings, onChange }) {
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [closing, setClosing] = useState(null)

  function closeEditor() {
    setAdding(false)
    setEditing(null)
  }

  function save(holding) {
    const available = freeSavings + (editing?.fromSavings ? editing.cost : 0)
    if (holding.fromSavings && holding.cost > available) return
    onChange(editing ? holdings.map(item => item.id === holding.id ? holding : item) : [holding, ...holdings])
    closeEditor()
  }

  function recordClose({ proceeds }) {
    const closed = { ...closing, status: 'closed', proceeds: toCents(proceeds), updatedOn: todayDate }
    onChange(holdings.map(item => item.id === closed.id ? closed : item))
    setClosing(null)
  }

  return (
    <section className="panel fixed-deposits">
      <div className="panel-heading">
        <span className="section-icon saving"><LineChartOutlined aria-hidden="true" /></span>
        <h2>Investments</h2>
        <button type="button" className="category-action add-category" onClick={() => setAdding(true)}><PlusOutlined aria-hidden="true" /> Add investment</button>
      </div>
      <div className="fd-note"><p>Record what you put in and update what it’s worth when you like.</p></div>
      {!holdings.length && <p className="empty-category">No investments recorded.</p>}
      {holdings.map(holding => {
        const closed = holding.status === 'closed'
        const value = closed ? holding.proceeds : holding.value
        const change = value - holding.cost
        return (
          <article className="fd-item investment-item" key={holding.id}>
            <div className="fd-item-title">
              <h3>{holding.name}</h3><span className="fd-status">{closed ? 'Closed' : holding.type}</span>
            </div>
            <dl className="fd-details">
              <div><dt>Invested</dt><dd>{money(holding.cost)}</dd></div>
              <div><dt>{closed ? 'Received' : 'Current value'}</dt><dd>{money(value)}</dd></div>
              <div><dt>{change < 0 ? 'Loss' : 'Gain'}</dt><dd className={change < 0 ? 'holding-loss' : ''}>{money(Math.abs(change))}</dd></div>
              <div><dt>{closed ? 'Closed on' : 'Value updated'}</dt><dd><time dateTime={holding.updatedOn}>{holding.updatedOn}</time></dd></div>
            </dl>
            {!closed && <div className="holding-actions">
              <Button size="small" aria-label={`Update ${holding.name}`} onClick={() => setEditing(holding)}>Update</Button>
              <Button type="text" size="small" aria-label={`Close record for ${holding.name}`} onClick={() => setClosing(holding)}>Close record</Button>
              <Popconfirm title="Remove this investment record?" description="The recorded value will be removed from your total."
                okText="Remove" onConfirm={() => onChange(holdings.filter(item => item.id !== holding.id))}>
                <Button type="text" size="small" danger aria-label={`Remove ${holding.name}`}>Remove</Button>
              </Popconfirm>
            </div>}
          </article>
        )
      })}
      {(adding || editing) && <Modal open title={editing ? 'Update investment' : 'Add investment'} footer={null} onCancel={closeEditor}>
        <HoldingForm holding={editing} freeSavings={freeSavings} onSave={save} onClose={closeEditor} />
      </Modal>}
      {closing && <Modal open title={`Close record for ${closing.name}`} footer={null} onCancel={() => setClosing(null)}>
        <Form layout="vertical" onFinish={recordClose} initialValues={{ proceeds: closing.value / 100 }}>
          <p className="fd-form-available">{closing.fromSavings ? 'Record the amount you already received. It’ll be added back to your free savings in Duit.' : 'Record the amount you already received to keep the gain or loss in your history.'}</p>
          <Form.Item label="Amount received (RM)" name="proceeds" rules={[{ required: true, type: 'number', min: 0, max: maxAmount }]}>
            <InputNumber precision={2} inputMode="decimal" style={{ width: '100%' }} />
          </Form.Item>
          <div className="modal-actions">
            <Button onClick={() => setClosing(null)}>Cancel</Button>
            <Button type="primary" htmlType="submit">Save closed record</Button>
          </div>
        </Form>
      </Modal>}
    </section>
  )
}
