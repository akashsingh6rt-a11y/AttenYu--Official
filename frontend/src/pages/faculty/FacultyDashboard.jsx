import { useEffect, useState } from 'react'
import { BookOpen, Users, Clock, CheckSquare, PlayCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export default function FacultyDashboard() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState([])
  const [timetable, setTimetable] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/faculty/sessions'), api.get('/faculty/timetable')])
      .then(([s, t]) => { setSessions(s.data.sessions); setTimetable(t.data.timetable) })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  const activeSession = sessions.find(s => s.status === 'active' || s.status === 'attendance_open')
  const todayDay = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()]
  const todayClasses = timetable.filter(t => t.day === todayDay)

  if (loading) return <div className="loading-center"><div className="spinner"/></div>

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Welcome, {user?.name?.split(' ')[0]} 👋</div>
          <div className="page-subtitle">Manage your classes and attendance sessions</div>
        </div>
        <Link to="/faculty/sessions" className="btn btn-primary">
          <PlayCircle size={16}/> Start Session
        </Link>
      </div>

      {/* Active session banner */}
      {activeSession && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(34,197,94,0.15), rgba(34,197,94,0.05))',
          border:'1px solid rgba(34,197,94,0.3)',
          borderRadius:'var(--radius)',
          padding:'1.25rem 1.5rem',
          marginBottom:'1.5rem',
          display:'flex',
          alignItems:'center',
          justifyContent:'space-between',
          gap:'1rem',
        }}>
          <div style={{display:'flex',alignItems:'center',gap:'0.75rem'}}>
            <div className="pulse" style={{width:10,height:10,background:'var(--green)',borderRadius:'50%',flexShrink:0}}/>
            <div>
              <div style={{fontWeight:700,color:'var(--green)'}}>Active Session: {activeSession.subject}</div>
              <div style={{fontSize:'0.85rem',color:'var(--text-secondary)'}}>
                Room {activeSession.classroom} • {activeSession.section} • {activeSession.status === 'attendance_open' ? '🔴 Attendance window open' : 'Session started'}
              </div>
            </div>
          </div>
          <Link to="/faculty/attendance" className="btn btn-success btn-sm">Manage →</Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid-3" style={{marginBottom:'2rem'}}>
        <div className="stat-card">
          <div className="stat-label">Total Sessions</div>
          <div className="stat-value" style={{color:'#a78bfa'}}>{sessions.length}</div>
          <div className="stat-sub">{sessions.filter(s=>s.status==='closed').length} completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today's Classes</div>
          <div className="stat-value" style={{color:'#34d399'}}>{todayClasses.length}</div>
          <div className="stat-sub">{todayDay}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Session</div>
          <div className="stat-value" style={{color: activeSession ? '#22c55e' : 'var(--text-muted)'}}>
            {activeSession ? 'LIVE' : 'None'}
          </div>
          <div className="stat-sub">{activeSession?.subject || 'No active session'}</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Today's schedule */}
        <div className="card">
          <div style={{fontWeight:700,marginBottom:'1.25rem',fontFamily:'Space Grotesk',display:'flex',alignItems:'center',gap:'0.5rem'}}>
            <Clock size={18} color="#34d399"/> Today's Schedule ({todayDay})
          </div>
          {todayClasses.length===0 ? (
            <div className="empty-state"><p>No classes today</p></div>
          ) : (
            <div style={{display:'flex',flexDirection:'column',gap:'0.75rem'}}>
              {todayClasses.map(t=>(
                <div key={t.id} style={{padding:'0.9rem',background:'var(--bg-hover)',borderRadius:'var(--radius-sm)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div>
                    <div style={{fontWeight:600}}>{t.subject}</div>
                    <div style={{fontSize:'0.82rem',color:'var(--text-secondary)'}}>Room {t.classroom} • Section {t.section}</div>
                  </div>
                  <code style={{fontSize:'0.82rem',background:'var(--bg-card)',padding:'0.25rem 0.6rem',borderRadius:6,color:'var(--accent)'}}>{t.time_slot}</code>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent sessions */}
        <div className="card">
          <div style={{fontWeight:700,marginBottom:'1.25rem',fontFamily:'Space Grotesk',display:'flex',alignItems:'center',gap:'0.5rem'}}>
            <BookOpen size={18} color="#a78bfa"/> Recent Sessions
          </div>
          {sessions.length===0 ? (
            <div className="empty-state"><p>No sessions yet. Start your first session!</p></div>
          ) : (
            <div style={{display:'flex',flexDirection:'column',gap:'0.75rem'}}>
              {sessions.slice(0,5).map(s=>(
                <div key={s.id} style={{padding:'0.9rem',background:'var(--bg-hover)',borderRadius:'var(--radius-sm)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div>
                    <div style={{fontWeight:600}}>{s.subject}</div>
                    <div style={{fontSize:'0.82rem',color:'var(--text-secondary)'}}>
                      {new Date(s.start_time).toLocaleDateString()} • Room {s.classroom}
                    </div>
                  </div>
                  <span className={`badge badge-${s.status}`}>{s.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
