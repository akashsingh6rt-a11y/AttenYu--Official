import { useEffect, useState } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export default function StudentAttendance() {
  const [records, setRecords] = useState([])
  const [stats, setStats]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/student/attendance').then(r => { setRecords(r.data.records); setStats(r.data.stats) })
      .catch(() => toast.error('Failed')).finally(() => setLoading(false))
  },[])

  const pct = parseFloat(stats?.percentage)||0
  const pctColor = pct >= 75 ? 'var(--green)' : pct >= 50 ? 'var(--yellow)' : 'var(--red)'

  if (loading) return <div className="loading-center"><div className="spinner"/></div>

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">My Attendance</div>
          <div className="page-subtitle">Track your attendance records</div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        {[
          {label:'Overall', value:`${pct}%`, color: pctColor, sub:'attendance rate'},
          {label:'Present', value: stats?.attended||0, color:'var(--green)', sub:'classes attended'},
          {label:'Absent', value: stats?.absent_count||0, color:'var(--red)', sub:'classes missed'},
          {label:'Total', value: stats?.total||0, color:'var(--accent)', sub:'scheduled classes'},
        ].map(({label,value,color,sub}) => (
          <div key={label} className="stat-card">
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{color}}>{value}</div>
            <div className="stat-sub">{sub}</div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display:'flex',justifyContent:'space-between',marginBottom:'0.75rem' }}>
          <span style={{ fontWeight:600 }}>Attendance Progress</span>
          <span style={{ color: pctColor, fontWeight:700 }}>{pct}%</span>
        </div>
        <div className="progress-bar-wrap" style={{ height:12 }}>
          <div className="progress-bar-fill" style={{ width:`${pct}%`, background: `linear-gradient(90deg, ${pctColor}, ${pctColor}aa)` }}/>
        </div>
        <div style={{ display:'flex',justifyContent:'space-between',marginTop:'0.6rem',fontSize:'0.78rem',color:'var(--text-muted)' }}>
          <span>0%</span>
          <span style={{ color:'var(--yellow)' }}>75% minimum</span>
          <span>100%</span>
        </div>
      </div>

      {/* Records table */}
      <div className="card">
        <div style={{ fontWeight:700, marginBottom:'1.25rem', fontFamily:'Space Grotesk' }}>Attendance Records ({records.length})</div>
        {records.length === 0 ? (
          <div className="empty-state"><p>No attendance records yet</p></div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>SUBJECT</th><th>DATE</th><th>CLASSROOM</th><th>STATUS</th><th>CONFIRMED AT</th></tr></thead>
              <tbody>
                {records.map((r,i) => (
                  <tr key={i}>
                    <td style={{fontWeight:600}}>{r.subject}</td>
                    <td style={{fontSize:'0.85rem',color:'var(--text-secondary)'}}>{new Date(r.start_time).toLocaleDateString()}</td>
                    <td>{r.classroom}</td>
                    <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                    <td style={{fontSize:'0.82rem',color:'var(--text-secondary)'}}>{r.confirmed_at ? new Date(r.confirmed_at).toLocaleTimeString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
