import { Pencil } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'
import { formatDate, getFollowUpState } from '../utils/dateUtils.js'

const LABELS = { overdue: 'Overdue', today: 'Today', upcoming: 'Upcoming' }
const HEADINGS = ['Name', 'Email', 'Phone', 'Status', 'Follow-up Date', 'Actions']

export default function LeadTable({ leads, today, onEdit }) {
  return (
    <table>
      <thead>
        <tr>{HEADINGS.map((h) => <th key={h}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {leads.map((lead) => {
          const state = getFollowUpState(lead, today)
          return (
            <tr key={lead.id} className={state === 'overdue' ? 'overdue-row' : ''}>
              <td data-label="Name"><b>{lead.name}</b></td>
              <td data-label="Email">{lead.email || 'Not provided'}</td>
              <td data-label="Phone">{lead.phone || 'Not provided'}</td>
              <td data-label="Status"><StatusBadge status={lead.status} /></td>
              <td data-label="Follow-up Date">
                <span className="follow-up-cell">
                  <span>{formatDate(lead.followUpDate)}</span>
                  {state && <span className={`badge ${state}`}>{LABELS[state]}</span>}
                </span>
              </td>
              <td data-label="Actions">
                <button type="button" className="btn" onClick={() => onEdit(lead)} aria-label={`Edit ${lead.name}`}>
                  <Pencil size={14} aria-hidden="true" /> Edit
                </button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
