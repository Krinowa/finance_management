import { useState } from 'react'
import { Button, Modal } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { downloadBackup, parseBackup } from './backup'

export default function SettingsDialog({ budget, onRestore, onStartDemo, onClose }) {
  const [candidate, setCandidate] = useState(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')

  async function chooseFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setCandidate(null)
    setError('')
    if (file.size > 10 * 1024 * 1024) {
      setError('This backup file is too large to restore in browser storage.')
      return
    }

    setReading(true)
    try {
      setCandidate({ name: file.name, budget: parseBackup(await file.text()) })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setReading(false)
    }
  }

  return (
    <Modal open title="Settings" footer={null} onCancel={onClose}>
      <div className="backup-content">
        <section>
          <h3>Export backup</h3>
          <p>Save a copy of your budgets, expenses, bills, fixed deposits, and investments. Keep the JSON file somewhere private.</p>
          <Button icon={<DownloadOutlined aria-hidden="true" />} onClick={() => downloadBackup(budget)}>Download backup</Button>
        </section>
        <section>
          <h3>Restore backup</h3>
          <p>Choose a Duit backup to move your budget to this browser or recover it after clearing site data.</p>
          <label className="photo-picker backup-picker">
            Choose backup file
            <input type="file" aria-label="Choose backup file" accept=".json,application/json" onChange={chooseFile} disabled={reading} />
          </label>
          {reading && <p role="status">Checking backup…</p>}
          {candidate && <div className="backup-review">
            <strong>{candidate.name}</strong>
            <p>This will replace all Duit records in this browser. Download your current backup first if you want to keep them.</p>
            <Button type="primary" danger onClick={() => {
              if (!onRestore(candidate.budget)) setError('The browser couldn’t save this backup. Your current records haven’t changed.')
            }}>Restore and replace</Button>
          </div>}
          {error && <p className="photo-error" role="alert">{error}</p>}
        </section>
        <section>
          <h3>Demo data</h3>
          <p>Explore a sample budget without changing your own records.</p>
          <Button onClick={onStartDemo}>Try demo</Button>
        </section>
      </div>
      <div className="modal-actions"><Button onClick={onClose}>Done</Button></div>
    </Modal>
  )
}
