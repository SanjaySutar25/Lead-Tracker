import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import DashboardCards from './components/DashboardCards.jsx'
import LeadForm from './components/LeadForm.jsx'
import LeadTable from './components/LeadTable.jsx'
import SearchFilter from './components/SearchFilter.jsx'
import { loadLeads, saveLeads, STORAGE_KEY } from './utils/storage.js'
import { toLocalDateString } from './utils/dateUtils.js'
import { createLead, filterLeads, updateLead } from './utils/leads.js'

export default function App() {
  const [initial] = useState(loadLeads)
  const [leads, setLeads] = useState(initial.leads)
  const [form, setForm] = useState(null) // null = closed, { lead } = open
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [toast, setToast] = useState(initial.warning ? { type: 'error', text: initial.warning } : null)
  const [today, setToday] = useState(toLocalDateString)

  // Keep overdue flags right if the tab stays open past midnight.
  useEffect(() => {
    const timer = setInterval(() => setToday(toLocalDateString()), 30000)
    return () => clearInterval(timer)
  }, [])

  // Pick up edits (or storage clears) from other tabs so this one stays in sync.
  useEffect(() => {
    const sync = (e) => {
      if (e.key !== STORAGE_KEY && e.key !== null) return
      const loaded = loadLeads()
      setLeads(loaded.leads)
      if (loaded.warning) setToast({ type: 'error', text: loaded.warning })
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    if (toast?.type !== 'success') return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const save = (values) => {
    const editing = form?.lead
    const next = editing ? updateLead(leads, editing.id, values) : createLead(leads, values)
    if (!saveLeads(next)) {
      setToast({ type: 'error', text: 'Could not save. Browser storage is full or blocked.' })
      return false
    }
    setLeads(next)
    setForm(null)
    setToast({ type: 'success', text: editing ? 'Changes saved.' : 'Lead added.' })
    return true
  }

  // Search and status apply together.
  const visible = filterLeads(leads, query, status)
  const clear = () => { setQuery(''); setStatus('') }

  return (
    <main>
      <header>
        <div>
          <h1>Lead Management Dashboard</h1>
          <p>Track your leads and never miss a follow-up.</p>
        </div>
        <button type="button" className="btn primary" onClick={() => setForm({})}>
          <Plus size={18} aria-hidden="true" /> Add New Lead
        </button>
      </header>
      <DashboardCards leads={leads} today={today} />
      <section className="panel">
        <SearchFilter query={query} status={status} onQuery={setQuery} onStatus={setStatus} onClear={clear} />
        {visible.length ? (
          <LeadTable leads={visible} today={today} onEdit={(lead) => setForm({ lead })} />
        ) : (
          <div className="empty">
            <h2>{leads.length ? 'No leads match your filters' : 'No leads yet'}</h2>
            <p>{leads.length ? 'Try another name or status, or clear the filters.' : 'Add your first lead to start tracking follow-ups.'}</p>
            {leads.length > 0 && <button type="button" className="btn" onClick={clear}>Clear filters</button>}
          </div>
        )}
      </section>
      {form && (
        <LeadForm
          lead={form.lead}
          others={leads.filter((l) => l.id !== form.lead?.id)}
          onSave={save}
          onCancel={() => setForm(null)}
        />
      )}
      {toast && (
        <div className={`toast ${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'}>
          <span>{toast.text}</span>
          {toast.type === 'error' && <button type="button" className="btn" onClick={() => setToast(null)}>Dismiss</button>}
        </div>
      )}
    </main>
  )
}
