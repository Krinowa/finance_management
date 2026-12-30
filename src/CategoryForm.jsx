import { useState } from 'react'
import { Button, Form, Input, InputNumber, Popconfirm, Select } from 'antd'
import { categoryIconKey, categoryIcons, categoryPresets } from './categoryIcons'

const photoTypes = ['image/jpeg', 'image/png', 'image/webp']

async function resizePhoto(file) {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 72
    canvas.height = 72
    const side = Math.min(bitmap.width, bitmap.height)
    canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 72, 72)
    return canvas.toDataURL('image/webp', 0.8)
  } finally {
    bitmap.close()
  }
}

export function CategoryIcon({ category }) {
  const Icon = (categoryIcons[categoryIconKey(category)] ?? categoryIcons.tag)[1]
  return category?.image ? <img className="category-photo" src={category.image} alt="" /> : <Icon aria-hidden="true" />
}

export default function CategoryForm({ category, kind, categories, typeLocked, hasEntries, onSave, onDelete, onCancel }) {
  const [form] = Form.useForm()
  const [icon, setIcon] = useState(categoryIconKey(category))
  const [image, setImage] = useState(category?.image)
  const [busy, setBusy] = useState(false)
  const [imageError, setImageError] = useState('')
  const selectedKind = Form.useWatch('kind', form) ?? kind
  const existingNames = new Set(categories.map(item => item.name.trim().toLowerCase()))
  const suggestions = categoryPresets[selectedKind].filter(([name]) => !existingNames.has(name.toLowerCase()))

  async function upload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!photoTypes.includes(file.type) || file.size > 10 * 1024 * 1024) {
      setImageError('Choose a JPG, PNG, or WebP image up to 10 MB.')
      return
    }
    setBusy(true)
    setImageError('')
    try {
      setImage(await resizePhoto(file))
    } catch {
      setImageError('This image couldn’t be opened. Try another photo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Form form={form} layout="vertical" requiredMark={false} onFinish={values => { if (!busy) onSave({ ...values, icon, image }) }} initialValues={{
      name: category?.name, kind, amount: category ? category.limit / 100 : undefined,
    }}>
      {!category && suggestions.length > 0 && <div className="category-suggestions">
        <label htmlFor="categoryPreset">Start with a common category</label>
        <select id="categoryPreset" value="" disabled={busy} onChange={event => {
          const suggestion = suggestions.find(([name]) => name === event.target.value)
          if (!suggestion) return
          const [name, suggestedIcon] = suggestion
          form.setFieldValue('name', name)
          setIcon(suggestedIcon)
        }}>
          <option value="">Choose a preset</option>
          {suggestions.map(([name]) => <option key={name}>{name}</option>)}
        </select>
      </div>}
      <Form.Item label="Category name" name="name" rules={[{ required: true, whitespace: true, message: 'Enter a category name.' }]}>
        <Input maxLength={60} placeholder={selectedKind === 'saving' ? 'e.g. Emergency fund' : 'e.g. Groceries'} />
      </Form.Item>
      <Form.Item label={selectedKind === 'saving' ? 'Monthly target (RM)' : 'Monthly budget (RM)'} name="amount" rules={[{
        required: true, type: 'number', min: 0, max: 999999999, message: 'Enter a monthly amount in RM.',
      }]}>
        <InputNumber min={0} max={999999999} precision={2} inputMode="decimal" style={{ width: '100%' }} />
      </Form.Item>
      {category && <Form.Item label="Category type" name="kind" rules={[{ required: true }]}>
        <Select disabled={!!typeLocked} options={[{ value: 'spending', label: 'Spending' }, { value: 'saving', label: 'Savings goal' }]} />
      </Form.Item>}
      {!category && <Form.Item name="kind" hidden><Input /></Form.Item>}
      <details className="category-appearance">
        <summary><span className={'category-icon ' + selectedKind}><CategoryIcon category={{ icon, image }} /></span> Change icon or add photo</summary>
        <div className="icon-options" role="group" aria-label="Built-in icons">
          {Object.entries(categoryIcons).map(([key, [label]]) => (
            <button type="button" key={key} disabled={busy} className="icon-button" aria-pressed={!image && key === icon} aria-label={label + ' icon'} title={label} onClick={() => {
              setIcon(key)
              setImage(undefined)
              setImageError('')
            }}><CategoryIcon category={{ icon: key }} /></button>
          ))}
        </div>
        <div className="category-upload">
          <label className="photo-picker"><span>Upload photo</span><input type="file" accept={photoTypes.join(',')} disabled={busy} onChange={upload} /></label>
          {image && <Button type="text" size="small" disabled={busy} onClick={() => { setImage(undefined); setImageError('') }}>Remove photo</Button>}
        </div>
        {busy && <p role="status">Preparing photo…</p>}
        {imageError && <p className="photo-error" role="alert">{imageError}</p>}
      </details>
      <div className="modal-actions">
        {category && <Popconfirm title="Delete this category for this month?" description={hasEntries ? 'Remove its transactions before deleting the category.' : undefined} disabled={hasEntries || busy} onConfirm={onDelete}>
          <Button danger disabled={hasEntries || busy} title={hasEntries ? 'Remove its transactions first' : undefined}>Delete</Button>
        </Popconfirm>}
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="primary" htmlType="submit" disabled={busy}>Save</Button>
      </div>
    </Form>
  )
}
