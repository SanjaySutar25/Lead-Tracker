import { Search, X } from 'lucide-react'
import { STATUSES } from '../utils/constants.js'

export default function SearchFilter({ query, status, onQuery, onStatus, onClear }) {
  return (
    <div className="filters">
      <label className="search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          aria-label="Search by name"
          placeholder="Search by name"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </label>
      <select aria-label="Filter by status" value={status} onChange={(e) => onStatus(e.target.value)}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <button type="button" className="btn" onClick={onClear} disabled={!query && !status}>
        <X size={16} aria-hidden="true" /> Clear filters
      </button>
    </div>
  )
}
