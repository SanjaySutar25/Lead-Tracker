import { Users, Sparkles, PhoneCall, Trophy, XCircle, AlarmClock } from 'lucide-react'
import { getFollowUpState } from '../utils/dateUtils.js'

export default function DashboardCards({ leads, today }) {
  const count = (status) => leads.filter((l) => l.status === status).length
  const overdue = leads.filter((l) => getFollowUpState(l, today) === 'overdue').length
  const cards = [
    ['Total Leads', leads.length, Users],
    ['New Leads', count('New'), Sparkles],
    ['Contacted Leads', count('Contacted'), PhoneCall],
    ['Won Leads', count('Won'), Trophy],
    ['Lost Leads', count('Lost'), XCircle],
    ['Overdue Follow-ups', overdue, AlarmClock],
  ]
  return (
    <section className="cards" aria-label="Lead summary">
      {cards.map(([label, value, Icon]) => (
        <div className={`card ${label === 'Overdue Follow-ups' && value ? 'alert' : ''}`} key={label}>
          <Icon size={18} aria-hidden="true" />
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      ))}
    </section>
  )
}
