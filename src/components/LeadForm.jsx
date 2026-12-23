import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { STATUSES } from '../utils/constants.js'
import { validateLead } from '../utils/validate.js'
import { normalizeLeadValues } from '../utils/leads.js'

const EMPTY = { name: '', email: '', phone: '', status: 'New', followUpDate: '' }

export default function LeadForm({ lead, others, onSave, onCancel }) {
  const [values, setValues] = useState(() => (lead ? { ...EMPTY, ...lead } : EMPTY))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const submitted = useRef(false) // blocks a double submit before the form closes
  const dialog = useRef(null)
  const pointerDownOnBackdrop = useRef(false)

  useEffect(() => {
    const el = dialog.current
    const trigger = document.activeElement
    if (el && !el.open) el.showModal()
    return () => {
      if (el?.open) el.close()
      if (trigger instanceof HTMLElement && trigger !== document.body && trigger.isConnected) {
        trigger.focus()
      }
    }
  }, [])

  const updateField = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key] && !prev.server && !((key === 'email' || key === 'phone') && prev.contact)) return prev
      const next = { ...prev }
      delete next[key]
      delete next.server
      if (key === 'email' || key === 'phone') delete next.contact
      return next
    })
  }

  const submit = async (e) => {
    e.preventDefault()
    if (submitted.current) return
    const normalized = normalizeLeadValues(values)
    const found = validateLead(normalized, others)
    // A half-typed date reads as "", so check it rather than silently dropping it.
    if (e.currentTarget.elements.followUpDate.validity.badInput) {
      found.followUpDate = 'Complete the date or clear it.'
    }
    setErrors(found)
    if (Object.keys(found).length) return
    submitted.current = true
    setSaving(true)
    const failure = await onSave(normalized)
    if (failure) {
      submitted.current = false
      setSaving(false)
      setErrors({ server: failure })
    }
  }

  const handleCancel = (e) => {
    e.preventDefault()
    if (!saving) onCancel()
  }

  const handleMouseDown = (e) => {
    pointerDownOnBackdrop.current = e.target === dialog.current
  }

  const handleClick = (e) => {
    if (!saving && pointerDownOnBackdrop.current && e.target === dialog.current) {
      onCancel()
    }
    pointerDownOnBackdrop.current = false
  }

  const field = (key, label, type = 'text') => {
    const invalid = Boolean(errors[key] || (errors.contact && (key === 'email' || key === 'phone')))
    const errorId = errors[key] ? `error-${key}` : undefined
    return (
      <label>
        {label}
        <input
          name={key}
          type={type}
          value={values[key]}
          aria-invalid={invalid}
          aria-describedby={errorId}
          disabled={saving}
          onChange={(e) => updateField(key, e.target.value)}
        />
        {errors[key] && <small id={errorId} role="alert">{errors[key]}</small>}
      </label>
    )
  }

  return (
    <dialog
      ref={dialog}
      onCancel={handleCancel}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      aria-labelledby="form-title"
    >
      <form onSubmit={submit} noValidate>
        <div className="modal-header">
          <h2 id="form-title">{lead ? 'Edit lead' : 'Add new lead'}</h2>
          <button type="button" className="icon-btn" onClick={onCancel} disabled={saving} aria-label="Close modal">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {field('name', 'Full Name (required)')}
        {field('email', 'Email', 'email')}
        {field('phone', 'Phone', 'tel')}
        {errors.contact && <small role="alert">{errors.contact}</small>}
        <label>
          Status
          <select
            name="status"
            value={values.status}
            aria-invalid={Boolean(errors.status)}
            disabled={saving}
            onChange={(e) => updateField('status', e.target.value)}
          >
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {errors.status && <small role="alert">{errors.status}</small>}
        </label>
        {field('followUpDate', 'Follow-up Date (optional)', 'date')}
        {errors.server && <small role="alert">{errors.server}</small>}
        <div className="actions">
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? 'Saving…' : lead ? 'Save changes' : 'Add lead'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
