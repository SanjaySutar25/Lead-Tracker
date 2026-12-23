import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import DashboardCards from './components/DashboardCards.jsx'
import LeadForm from './components/LeadForm.jsx'
import LeadTable from './components/LeadTable.jsx'
import SearchFilter from './components/SearchFilter.jsx'
import { api } from './utils/api.js'
import { toLocalDateString } from './utils/dateUtils.js'
import { filterLeads } from './utils/leads.js'

export default function App() {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState(null) // null = closed, { lead } = open
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [toast, setToast] = useState(null)
  const [today, setToday] = useState(toLocalDateString)

  // Keep overdue flags right if the tab stays open past midnight.
  useEffect(() => {
    const timer = setInterval(() => setToday(toLocalDateString()), 30000)
    return () => clearInterval(timer)
  }, [])

  const load = useCallback(() => {
    setLoading(true)
    setLoadError('')
    api
      .list()
      .then(setLeads)
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  useEffect(() => {
    if (toast?.type !== 'success') return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  // Returns an error message for the form to show, or '' on success.
  const save = async (values) => {
    const editing = form?.lead
    try {
      const saved = editing ? await api.update(editing.id, values) : await api.create(values)
      setLeads((all) => (editing ? all.map((l) => (l.id === saved.id ? saved : l)) : [saved, ...all]))
    } catch (e) {
      return e.message
    }
    setForm(null)
    setToast({ type: 'success', text: editing ? 'Changes saved.' : 'Lead added.' })
    return ''
  }

  const remove = async (lead) => {
    if (!window.confirm(`Delete ${lead.name}? This cannot be undone.`)) return
    try {
      await api.remove(lead.id)
      setLeads((all) => all.filter((l) => l.id !== lead.id))
      setToast({ type: 'success', text: 'Lead deleted.' })
    } catch (e) {
      setToast({ type: 'error', text: e.message })
    }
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
        <button
          type="button"
          className="btn primary"
          onClick={() => setForm({})}
          disabled={loading || Boolean(loadError)}
        >
          <Plus size={18} aria-hidden="true" /> Add New Lead
        </button>
      </header>
      <DashboardCards leads={leads} today={today} />
      <section className="panel">
        <SearchFilter query={query} status={status} onQuery={setQuery} onStatus={setStatus} onClear={clear} />
        {loading ? (
          <p className="empty" role="status">Loading leads…</p>
        ) : loadError ? (
          <div className="empty" role="alert">
            <p>{loadError}</p>
            <button type="button" className="btn" onClick={load}>Try again</button>
          </div>
        ) : visible.length ? (
          <LeadTable leads={visible} today={today} onEdit={(lead) => setForm({ lead })} onDelete={remove} />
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
