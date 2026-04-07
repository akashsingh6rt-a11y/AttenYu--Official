import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlayCircle, StopCircle, Loader2, ClipboardList, Clock, Lock, CheckCircle2 } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { useSocket } from '../../context/SocketContext'

// Mirror the server-side period map on the frontend
const PERIOD_ENDS = {
  '08:00': '08:50', '08:50': '09:40', '09:50': '10:40', '10:40': '11:30',
  '13:10': '14:00', '14:00': '14:50', '14:50': '15:40',
}

function toMinutes(hhmm) {
  const [h, m] = (hhmm || '').split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

function getISTMinutes() {
  const now = new Date()
  const istMs = now.getTime() + (5 * 60 + 30) * 60 * 1000
  const ist = new Date(istMs)
  return ist.getUTCHours() * 60 + ist.getUTCMinutes()
}

function getISTDayName() {
  const now = new Date()
  const istMs = now.getTime() + (5 * 60 + 30) * 60 * 1000
  const ist = new Date(istMs)
  return ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][ist.getUTCDay()]
}

/** Returns 'upcoming' | 'active' | 'passed' for a timetable slot */
function getSlotStatus(tt) {
  const today = getISTDayName()
  if (tt.day !== today) return 'other-day'
  const nowMin = getISTMinutes()
  const startMin = toMinutes(tt.time_slot?.split('-')[0]?.trim())
  const slotEnd = PERIOD_ENDS[tt.time_slot?.split('-')[0]?.trim()]
  const endMin = toMinutes(slotEnd || '') || startMin + 50
  if (nowMin < startMin) return 'upcoming'
  if (nowMin >= startMin && nowMin < endMin) return 'active-window'
  return 'passed'
}

const STATUS_CONFIG = {
  'active-window': { label: 'NOW — Can Start',     color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  border: 'rgba(34,197,94,0.3)',  icon: <PlayCircle size={14}/> },
  'upcoming':      { label: 'Upcoming',             color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)', icon: <Clock size={14}/> },
  'passed':        { label: 'Period ended',          color: '#6b7280', bg: 'rgba(107,114,128,0.06)',border: 'rgba(107,114,128,0.15)',icon: <Lock size={14}/> },
  'other-day':     { label: '',                     color: '#6b7280', bg: 'transparent',           border: 'transparent',           icon: null },
}

export default function SessionsPage() {
  const [sessions,   setSessions]   = useState([])
  const [timetable,  setTimetable]  = useState([])
  const [loading,    setLoading]    = useState(true)
  const [starting,   setStarting]   = useState(null)
  const [ending,     setEnding]     = useState(null)
  const [nowMin,     setNowMin]     = useState(getISTMinutes())
  const [todayDay,   setTodayDay]   = useState(getISTDayName())
  const navigate = useNavigate()
  const socket = useSocket()

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([api.get('/faculty/sessions'), api.get('/faculty/timetable')])
      .then(([s, t]) => { setSessions(s.data.sessions); setTimetable(t.data.timetable) })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  // Tick every 30s to keep slot status fresh
  useEffect(() => {
    const t = setInterval(() => {
      setNowMin(getISTMinutes())
      setTodayDay(getISTDayName())
    }, 30_000)
    return () => clearInterval(t)
  }, [])

  // Socket: auto-close event → reload sessions
  useEffect(() => {
    if (!socket) return
    socket.on('session:auto_closed', () => { load() })
    return () => socket.off('session:auto_closed')
  }, [socket, load])

  const activeSession = sessions.find(s => s.status === 'active' || s.status === 'attendance_open')

  const startSession = async (tt) => {
    setStarting(tt.id)
    try {
      const { data } = await api.post('/faculty/start-session', {
        subject: tt.subject,
        classroom: tt.classroom,
        section: tt.section,
        department: tt.department,
        timetable_id: tt.id,
      })
      toast.success('Session started!')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start session')
    } finally { setStarting(null) }
  }

  const endSession = async (session_id) => {
    setEnding(session_id)
    try {
      await api.post('/faculty/end-session', { session_id })
      toast.success('Session ended')
      load()
    } catch { toast.error('Failed to end') }
    finally { setEnding(null) }
  }

  // Sort: today's slots first (in time order), then other days
  const todaySlots = timetable
    .filter(t => t.day === todayDay)
    .sort((a, b) => toMinutes(a.time_slot?.split('-')[0]) - toMinutes(b.time_slot?.split('-')[0]))

  const otherSlots = timetable
    .filter(t => t.day !== todayDay)
    .sort((a, b) => {
      const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday']
      return (DAYS.indexOf(a.day) - DAYS.indexOf(b.day)) || toMinutes(a.time_slot?.split('-')[0]) - toMinutes(b.time_slot?.split('-')[0])
    })

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Sessions</div>
          <div className="page-subtitle">
            Sessions are auto-started at class time and close after 50 minutes
          </div>
        </div>
      </div>

      {/* ── Active Session Banner ── */}
      {activeSession && (
        <div style={{
          background:'linear-gradient(135deg,rgba(34,197,94,0.12),rgba(34,197,94,0.04))',
          border:'1px solid rgba(34,197,94,0.3)', borderRadius:'var(--radius)',
          padding:'1.5rem', marginBottom:'2rem',
        }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'1rem' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
              <div className="pulse" style={{ width:12, height:12, background:'var(--green)', borderRadius:'50%' }}/>
              <div>
                <div style={{ fontWeight:700, fontSize:'1.1rem', color:'var(--green)' }}>🟢 Live Session</div>
                <div style={{ fontSize:'0.9rem', color:'var(--text-secondary)' }}>
                  {activeSession.subject.split('(')[0].trim()} • Room {activeSession.classroom} • Sec {activeSession.section}
                </div>
                <div style={{ fontSize:'0.82rem', color:'var(--text-muted)', marginTop:'0.2rem' }}>
                  Started: {new Date(activeSession.start_time).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' })} •
                  Auto-closes at period end
                </div>
              </div>
            </div>
            <div style={{ display:'flex', gap:'0.75rem' }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => navigate(`/faculty/triproof/${activeSession.id}`)}
              >
                <ClipboardList size={15}/> TriProof Sheet
              </button>
              <button
                className="btn btn-danger"
                onClick={() => endSession(activeSession.id)}
                disabled={ending === activeSession.id}
              >
                {ending === activeSession.id ? <Loader2 size={16} className="spin-icon"/> : <StopCircle size={16}/>} End Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Today's Schedule ── */}
      {loading ? <div className="loading-center"><div className="spinner"/></div> : (
        <>
          {todaySlots.length > 0 && (
            <div style={{ marginBottom:'2rem' }}>
              <div style={{
                fontWeight:700, fontFamily:'Space Grotesk', marginBottom:'0.85rem',
                fontSize:'0.88rem', color:'var(--text-secondary)', letterSpacing:'0.05em',
              }}>
                TODAY — {todayDay.toUpperCase()}
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
                {todaySlots.map(tt => {
                  const status = getSlotStatus(tt)
                  const cfg = STATUS_CONFIG[status]
                  const isLive = activeSession && activeSession.timetable_id === tt.id
                  const isAnyActive = !!activeSession
                  const canStart = status === 'active-window' && !isLive && !isAnyActive

                  return (
                    <div key={tt.id} style={{
                      display:'flex', alignItems:'center', gap:'1rem',
                      background: isLive ? 'rgba(34,197,94,0.08)' : cfg.bg,
                      border: `1px solid ${isLive ? 'rgba(34,197,94,0.4)' : cfg.border}`,
                      borderRadius:'var(--radius-sm)', padding:'1rem 1.25rem',
                      transition:'all 0.3s',
                    }}>
                      {/* Time block */}
                      <div style={{ minWidth:80, textAlign:'center' }}>
                        <code style={{
                          fontSize:'0.78rem', fontWeight:700,
                          color: status === 'active-window' ? '#22c55e' : 'var(--text-muted)',
                          background:'var(--bg-hover)', padding:'0.25rem 0.5rem', borderRadius:4,
                        }}>
                          {tt.time_slot?.split('-')[0]}
                        </code>
                        <div style={{ fontSize:'0.65rem', color:'var(--text-muted)', marginTop:'0.15rem' }}>
                          {PERIOD_ENDS[tt.time_slot?.split('-')[0]?.trim()] || ''}
                        </div>
                      </div>

                      {/* Subject + room */}
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight:600, fontSize:'0.9rem' }}>
                          {tt.subject.split('(')[0].trim()}
                        </div>
                        <div style={{ fontSize:'0.78rem', color:'var(--text-muted)', marginTop:'0.1rem' }}>
                          📍 {tt.classroom} • Sec {tt.section}
                        </div>
                      </div>

                      {/* Status badge */}
                      <div style={{
                        display:'flex', alignItems:'center', gap:'0.35rem',
                        fontSize:'0.75rem', fontWeight:600, color: isLive ? '#22c55e' : cfg.color,
                        whiteSpace:'nowrap',
                      }}>
                        {isLive ? <><div className="pulse" style={{ width:8, height:8, background:'#22c55e', borderRadius:'50%' }}/> LIVE</> : <>{cfg.icon} {cfg.label}</>}
                      </div>

                      {/* Start button — only when in window, no active session */}
                      {canStart && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => startSession(tt)}
                          disabled={starting === tt.id}
                          style={{ whiteSpace:'nowrap' }}
                        >
                          {starting === tt.id ? <Loader2 size={14} className="spin-icon"/> : <PlayCircle size={14}/>}
                          {' '}Start
                        </button>
                      )}
                      {isAnyActive && !isLive && status === 'active-window' && (
                        <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', whiteSpace:'nowrap' }}>
                          End active session first
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ── Other days (informational, no start button) ── */}
          {otherSlots.length > 0 && (
            <div>
              <div style={{
                fontWeight:700, fontFamily:'Space Grotesk', marginBottom:'0.85rem',
                fontSize:'0.88rem', color:'var(--text-secondary)', letterSpacing:'0.05em',
              }}>
                REST OF WEEK
              </div>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr><th>DAY</th><th>TIME</th><th>SUBJECT</th><th>ROOM</th><th>SECTION</th></tr>
                  </thead>
                  <tbody>
                    {otherSlots.map(tt => (
                      <tr key={tt.id}>
                        <td><span style={{ fontSize:'0.82rem', fontWeight:600 }}>{tt.day}</span></td>
                        <td><code style={{ fontSize:'0.78rem', background:'var(--bg-hover)', padding:'0.2rem 0.4rem', borderRadius:4 }}>{tt.time_slot}</code></td>
                        <td style={{ fontWeight:600 }}>{tt.subject.split('(')[0].trim()}</td>
                        <td style={{ color:'var(--text-muted)' }}>📍 {tt.classroom}</td>
                        <td><span className="badge badge-od">Sec {tt.section}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Session History ── */}
          {sessions.length > 0 && (
            <div style={{ marginTop:'2rem' }}>
              <div style={{
                fontWeight:700, fontFamily:'Space Grotesk', marginBottom:'0.85rem',
                fontSize:'0.88rem', color:'var(--text-secondary)', letterSpacing:'0.05em',
              }}>
                SESSION HISTORY
              </div>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr><th>SUBJECT</th><th>ROOM</th><th>SEC</th><th>STARTED</th><th>ENDED</th><th>STATUS</th></tr>
                  </thead>
                  <tbody>
                    {sessions.map(s => (
                      <tr key={s.id}>
                        <td style={{ fontWeight:600 }}>{s.subject.split('(')[0].trim()}</td>
                        <td>{s.classroom}</td>
                        <td><span className="badge badge-od">{s.section}</span></td>
                        <td style={{ fontSize:'0.82rem', color:'var(--text-secondary)' }}>
                          {new Date(s.start_time).toLocaleString('en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                        </td>
                        <td style={{ fontSize:'0.82rem', color:'var(--text-secondary)' }}>
                          {s.end_time ? new Date(s.end_time).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' }) : '—'}
                        </td>
                        <td>
                          <span className={`badge badge-${s.status === 'closed' ? 'closed' : 'active'}`}>
                            {s.status === 'closed' ? <CheckCircle2 size={11}/> : <div className="pulse" style={{ width:7, height:7, background:'var(--green)', borderRadius:'50%', display:'inline-block' }}/>}
                            {' '}{s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
