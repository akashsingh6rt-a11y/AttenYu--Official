import { useEffect, useState } from 'react'
import { User, BookOpen, CheckSquare, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import TriProofStatus from './TriProofStatus'

export default function StudentDashboard() {
  const [profile, setProfile] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const [od, setOD] = useState([])
  const [timetable, setTimetable] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/student/profile'),
      api.get('/student/attendance'),
      api.get('/student/od-requests'),
      api.get('/student/timetable'),
    ]).then(([p, a, o, t]) => {
      setProfile(p.data.profile)
      setAttendance(a.data.stats)
      setOD(o.data.requests)
      setTimetable(t.data.timetable)
    }).catch(() => toast.error('Failed to load')).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading-center"><div className="spinner"/></div>

  const p = profile
  const pct = parseFloat(attendance?.percentage) || 0
  const pctColor = pct >= 75 ? 'var(--green)' : pct >= 50 ? 'var(--yellow)' : 'var(--red)'
  const todayDay = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()]
  const todayClasses = timetable.filter(t => t.day === todayDay)
  const pendingOD = od.filter(o => o.status === 'pending').length

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">My Dashboard</div>
          <div className="page-subtitle">Welcome back, {p?.name?.split(' ')[0]}! 👋</div>
        </div>
      </div>

      {/* TriProof session card — shows active session + checks + I am Present button */}
      <TriProofStatus />

      {/* Profile card */}
      <div className="card" style={{ marginBottom: '1.5rem', background: 'linear-gradient(135deg, rgba(96,165,250,0.08), rgba(96,165,250,0.02))', borderColor: 'rgba(96,165,250,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(96,165,250,0.15)', border: '2px solid rgba(96,165,250,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 700, color: '#60a5fa' }}>
            {p?.name?.charAt(0)}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, fontFamily: 'Space Grotesk' }}>{p?.name}</div>
            <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              {p?.reg_no} • {p?.department} • Section {p?.section}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{p?.email}</div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card">
          <div className="stat-label">Attendance</div>
          <div className="stat-value" style={{ color: pctColor }}>{pct}%</div>
          <div className="stat-sub">{attendance?.attended || 0} / {attendance?.total || 0} classes</div>
          <div className="progress-bar-wrap" style={{ marginTop: '0.75rem' }}>
            <div className="progress-bar-fill" style={{ width: `${pct}%`, background: pctColor }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Present</div>
          <div className="stat-value" style={{ color: 'var(--green)' }}>{attendance?.attended || 0}</div>
          <div className="stat-sub">including OD</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Absent</div>
          <div className="stat-value" style={{ color: 'var(--red)' }}>{attendance?.absent_count || 0}</div>
          <div className="stat-sub">missed classes</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">OD Requests</div>
          <div className="stat-value" style={{ color: 'var(--yellow)' }}>{pendingOD}</div>
          <div className="stat-sub">pending review</div>
        </div>
      </div>

      {/* Attendance warning */}
      {pct > 0 && pct < 75 && (
        <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 'var(--radius)', padding: '1rem 1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ fontSize: '1.2rem' }}>⚠️</div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--red)' }}>Low Attendance Warning</div>
            <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)' }}>Your attendance is below 75%. Please attend more classes or submit OD requests.</div>
          </div>
          <Link to="/student/od" className="btn btn-danger btn-sm" style={{ marginLeft: 'auto' }}>Submit OD</Link>
        </div>
      )}

      <div className="grid-2">
        {/* Today's classes */}
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: '1.25rem', fontFamily: 'Space Grotesk', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BookOpen size={18} color="#60a5fa"/> Today's Classes ({todayDay})
          </div>
          {todayClasses.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}><p>No classes today 🎉</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {todayClasses.map(t => (
                <div key={t.id} style={{ padding: '0.9rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{t.subject}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{t.faculty_name} • Room {t.classroom}</div>
                  </div>
                  <code style={{ fontSize: '0.82rem', background: 'var(--bg-card)', padding: '0.25rem 0.6rem', borderRadius: 6, color: 'var(--accent)' }}>{t.time_slot}</code>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* OD status */}
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: '1.25rem', fontFamily: 'Space Grotesk', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>OD Requests</span>
            <Link to="/student/od" className="btn btn-ghost btn-sm">+ New</Link>
          </div>
          {od.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}><p>No OD requests yet</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {od.slice(0, 4).map(o => (
                <div key={o.id} style={{ padding: '0.9rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.87rem', fontWeight: 500 }}>{o.reason.slice(0, 40)}{o.reason.length > 40 ? '...' : ''}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{o.start_date?.split('T')[0]} → {o.end_date?.split('T')[0]}</div>
                  </div>
                  <span className={`badge badge-${o.status}`}>{o.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
