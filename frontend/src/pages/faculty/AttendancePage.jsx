import { useEffect, useState, useCallback } from 'react'
import { ShieldCheck, RefreshCw, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { useSocket } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'

export default function AttendancePage() {
  const { user } = useAuth()
  const socket  = useSocket()
  const [sessions,       setSessions]       = useState([])
  const [activeSession,  setActiveSession]  = useState(null)
  const [students,       setStudents]       = useState([])
  const [loading,        setLoading]        = useState(true)
  const [openingAuth,    setOpeningAuth]    = useState(false)
  const [windowEnd,      setWindowEnd]      = useState(null)
  const [timeLeft,       setTimeLeft]       = useState(0)

  // ── Data loaders ────────────────────────────────────────────────
  const loadStudents = useCallback((session_id) => {
    api.get(`/faculty/sessions/${session_id}/students`)
      .then(r => setStudents(r.data.students))
  }, [])

  const loadSessions = useCallback(() => {
    api.get('/faculty/sessions').then(r => {
      const all = r.data.sessions
      setSessions(all)
      const active = all.find(s => s.status === 'active' || s.status === 'attendance_open')
      setActiveSession(active || null)
      if (active) {
        loadStudents(active.id)
        if (active.status === 'attendance_open' && active.attendance_window_end) {
          setWindowEnd(new Date(active.attendance_window_end))
        }
      }
    }).catch(() => toast.error('Failed to load sessions'))
      .finally(() => setLoading(false))
  }, [loadStudents])

  useEffect(() => { loadSessions() }, [loadSessions])

  // ── Countdown timer ──────────────────────────────────────────────
  useEffect(() => {
    if (!windowEnd) { setTimeLeft(0); return }
    const tick = () => {
      const diff = Math.max(0, Math.floor((windowEnd.getTime() - Date.now()) / 1000))
      setTimeLeft(diff)
    }
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [windowEnd])

  // ── Sockets ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !activeSession) return
    socket.emit('join:faculty', { session_id: activeSession.id, faculty_name: user?.name })

    socket.on('attendance:confirmed', () => loadStudents(activeSession.id))
    socket.on('inapp:auth_started',  () => { loadSessions(); loadStudents(activeSession.id) })
    socket.on('inapp:auth_closed',   () => { setWindowEnd(null); loadSessions() })

    return () => {
      socket.off('attendance:confirmed')
      socket.off('inapp:auth_started')
      socket.off('inapp:auth_closed')
    }
  }, [socket, activeSession, loadStudents, loadSessions])

  // ── Open In-App Auth ─────────────────────────────────────────────
  const openInAppAuth = async () => {
    if (!activeSession) return toast.error('No active session!')
    setOpeningAuth(true)
    try {
      const { data } = await api.post('/faculty/inapp-auth', { session_id: activeSession.id })
      setWindowEnd(new Date(data.window_end))
      toast.success('🔐 In-App Auth opened! Students are being notified.')
      loadSessions()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to open auth')
    } finally { setOpeningAuth(false) }
  }

  const overrideAttendance = async (student_id, status) => {
    if (!activeSession) return
    try {
      await api.post('/faculty/mark-attendance', {
        session_id: activeSession.id, student_id, status, reason: 'Faculty override'
      })
      toast.success(`Marked as ${status}`)
      loadStudents(activeSession.id)
    } catch { toast.error('Failed to mark') }
  }

  const present = students.filter(s => s.status === 'present' || s.status === 'od')
  const absent  = students.filter(s => s.status === 'absent')
  const isWindowOpen = activeSession?.status === 'attendance_open' && timeLeft > 0
  const mins = Math.floor(timeLeft / 60)
  const secs = timeLeft % 60

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Live Attendance</div>
          <div className="page-subtitle">Open In-App Auth to trigger student presence confirmation</div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={loadSessions}><RefreshCw size={15}/> Refresh</button>
      </div>

      {!activeSession ? (
        <div className="card">
          <div className="empty-state">
            <ShieldCheck size={40} style={{ opacity: 0.2 }} />
            <p>No active session. Go to Sessions tab to start one (or wait for auto-start).</p>
          </div>
        </div>
      ) : (
        <>
          {/* ── Session Info + In-App Auth Button ── */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'1rem' }}>
              <div>
                <div style={{ fontWeight:700, fontSize:'1.1rem', fontFamily:'Space Grotesk' }}>
                  {activeSession.subject}
                </div>
                <div style={{ fontSize:'0.87rem', color:'var(--text-secondary)', marginTop:'0.25rem' }}>
                  Room {activeSession.classroom} • Section {activeSession.section} • {activeSession.department}
                </div>
              </div>

              <div style={{ display:'flex', alignItems:'center', gap:'1rem', flexWrap:'wrap' }}>
                {isWindowOpen ? (
                  /* Window is open — show countdown */
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'0.35rem' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
                      <div className="pulse" style={{ width:10, height:10, background:'#f97316', borderRadius:'50%' }}/>
                      <span style={{ fontWeight:700, color:'#f97316', fontSize:'1rem' }}>
                        Auth Window Open
                      </span>
                    </div>
                    <div style={{ fontSize:'1.6rem', fontWeight:800, fontFamily:'Space Grotesk',
                                  color: timeLeft > 120 ? 'var(--green)' : timeLeft > 30 ? '#f97316' : 'var(--red)',
                                  letterSpacing:'0.05em' }}>
                      {mins}:{String(secs).padStart(2,'0')}
                    </div>
                    <div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>
                      closes at {activeSession.attendance_window_end
                        ? new Date(activeSession.attendance_window_end).toLocaleTimeString() : ''}
                    </div>
                  </div>
                ) : (
                  /* Window not open — show button */
                  <button
                    className="btn btn-primary"
                    style={{ gap:'0.5rem', padding:'0.7rem 1.5rem', fontSize:'0.95rem' }}
                    onClick={openInAppAuth}
                    disabled={openingAuth}
                    id="inapp-auth-btn"
                  >
                    {openingAuth
                      ? <><Loader2 size={16} className="spin-icon"/> Opening...</>
                      : <><ShieldCheck size={16}/> Open In-App Auth 🔐</>}
                  </button>
                )}
              </div>
            </div>

            {/* Info strip */}
            {!isWindowOpen && (
              <div style={{ marginTop:'1rem', padding:'0.75rem 1rem', background:'rgba(96,165,250,0.06)',
                            border:'1px solid rgba(96,165,250,0.15)', borderRadius:'var(--radius-sm)',
                            fontSize:'0.84rem', color:'var(--text-secondary)' }}>
                💡 Click <strong>Open In-App Auth</strong> — every student in this class will receive an instant popup
                and must click <strong>"I'm Present"</strong> within <strong>10 minutes</strong>.
                Non-responders are marked <strong>Absent ✗</strong>.
              </div>
            )}
          </div>

          {/* ── Stats ── */}
          <div className="grid-2" style={{ marginBottom:'1.5rem' }}>
            <div className="card" style={{ borderColor:'rgba(34,197,94,0.3)', textAlign:'center' }}>
              <div className="stat-label">PRESENT / OD</div>
              <div className="stat-value" style={{ color:'var(--green)', fontSize:'2.5rem' }}>{present.length}</div>
              <div className="stat-sub">out of {students.length} students</div>
            </div>
            <div className="card" style={{ borderColor:'rgba(239,68,68,0.3)', textAlign:'center' }}>
              <div className="stat-label">ABSENT / PENDING</div>
              <div className="stat-value" style={{ color:'var(--red)', fontSize:'2.5rem' }}>{absent.length}</div>
              <div className="stat-sub">yet to confirm</div>
            </div>
          </div>

          {/* ── Student List with ✅/✗ ── */}
          <div className="card">
            <div style={{ fontWeight:700, marginBottom:'1.25rem', fontFamily:'Space Grotesk',
                          display:'flex', alignItems:'center', gap:'0.5rem' }}>
              <ShieldCheck size={18} color="#6c63ff"/> Student Attendance ({students.length})
            </div>
            {students.length === 0 ? (
              <div className="empty-state"><p>No students found for this section</p></div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
                {students.map(s => (
                  <div key={s.attendance_id || s.reg_no}
                    style={{ display:'flex', alignItems:'center', gap:'1rem',
                             padding:'0.9rem 1rem', borderRadius:'var(--radius-sm)',
                             background: s.status === 'present' || s.status === 'od'
                               ? 'rgba(34,197,94,0.07)' : 'rgba(239,68,68,0.05)',
                             border: `1px solid ${s.status === 'present' || s.status === 'od'
                               ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.15)'}`,
                             transition:'all 0.3s ease' }}
                  >
                    {/* Status icon */}
                    <div style={{ flexShrink:0 }}>
                      {s.status === 'present' || s.status === 'od'
                        ? <CheckCircle2 size={28} color="#22c55e"/>
                        : isWindowOpen
                          ? <Clock size={28} color="#f97316"/>
                          : <XCircle size={28} color="#ef4444"/>
                      }
                    </div>

                    {/* Name + reg */}
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600 }}>{s.name}</div>
                      <div style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>
                        {s.reg_no}
                        {s.confirmed_at && <span style={{ marginLeft:'0.5rem', color:'var(--green)' }}>
                          • confirmed {new Date(s.confirmed_at).toLocaleTimeString()}
                        </span>}
                      </div>
                    </div>

                    {/* Status badge */}
                    <span className={`badge badge-${s.status}`}
                      style={{ minWidth:60, textAlign:'center' }}>
                      {s.status}
                    </span>

                    {/* Override buttons */}
                    <div style={{ display:'flex', gap:'0.35rem' }}>
                      {['present','absent','od'].map(st => (
                        <button key={st}
                          className={`btn btn-sm ${s.status===st?'btn-primary':'btn-ghost'}`}
                          onClick={() => overrideAttendance(s.attendance_id, st)}
                          style={{ padding:'0.25rem 0.5rem', fontSize:'0.72rem', textTransform:'capitalize' }}>
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
