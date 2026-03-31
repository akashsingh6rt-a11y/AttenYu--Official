import { useEffect, useState, useCallback } from 'react'
import { Radio, RefreshCw, CheckSquare, Loader2 } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { useSocket } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'

export default function AttendancePage() {
  const { user } = useAuth()
  const socket = useSocket()
  const [sessions, setSessions] = useState([])
  const [activeSession, setActiveSession] = useState(null)
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [openingWindow, setOpeningWindow] = useState(false)
  const [duration, setDuration] = useState(7)

  const loadSessions = useCallback(() => {
    api.get('/faculty/sessions').then(r => {
      const all = r.data.sessions
      setSessions(all)
      const active = all.find(s => s.status === 'active' || s.status === 'attendance_open')
      setActiveSession(active || null)
      if (active) loadStudents(active.id)
    }).catch(() => toast.error('Failed to load sessions'))
      .finally(() => setLoading(false))
  }, [])

  const loadStudents = (session_id) => {
    api.get(`/faculty/sessions/${session_id}/students`).then(r => setStudents(r.data.students))
  }

  useEffect(() => { loadSessions() }, [loadSessions])

  // Join session room in socket
  useEffect(() => {
    if (socket && activeSession) {
      socket.emit('join:faculty', { session_id: activeSession.id, faculty_name: user?.name })
      socket.on('attendance:confirmed', (data) => {
        toast.success(`✅ ${data.name} confirmed attendance!`)
        loadStudents(activeSession.id)
      })
      return () => socket.off('attendance:confirmed')
    }
  }, [socket, activeSession])

  const openAttendanceWindow = async () => {
    if (!activeSession) return toast.error('No active session!')
    setOpeningWindow(true)
    try {
      await api.post('/faculty/start-attendance', { session_id: activeSession.id, duration_minutes: duration })
      toast.success(`✅ Attendance window open for ${duration} minutes!`)
      loadSessions()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed')
    } finally { setOpeningWindow(false) }
  }

  const overrideAttendance = async (student_id, status) => {
    if (!activeSession) return
    try {
      await api.post('/faculty/mark-attendance', { session_id: activeSession.id, student_id, status, reason: 'Faculty override' })
      toast.success(`Marked as ${status}`)
      loadStudents(activeSession.id)
    } catch { toast.error('Failed to mark') }
  }

  const present = students.filter(s => s.status === 'present' || s.status === 'od')
  const absent = students.filter(s => s.status === 'absent')

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Live Attendance</div>
          <div className="page-subtitle">Monitor and manage real-time attendance</div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={loadSessions}><RefreshCw size={15}/> Refresh</button>
      </div>

      {!activeSession ? (
        <div className="card">
          <div className="empty-state">
            <Radio size={40} style={{ opacity: 0.2 }} />
            <p>No active session. Go to Sessions tab to start one.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Session info */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', fontFamily: 'Space Grotesk' }}>{activeSession.subject}</div>
                <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  Room {activeSession.classroom} • Section {activeSession.section} • {activeSession.department}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                {activeSession.status === 'attendance_open' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--green)', fontWeight: 600 }}>
                    <div className="pulse" style={{ width: 10, height: 10, background: 'var(--green)', borderRadius: '50%' }} />
                    Attendance window is OPEN
                    {activeSession.attendance_window_end && (
                      <span style={{ fontSize: '0.82rem', fontWeight: 400, color: 'var(--text-muted)' }}>
                        (until {new Date(activeSession.attendance_window_end).toLocaleTimeString()})
                      </span>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <select className="form-input" style={{ width: 'auto', padding: '0.45rem 0.75rem' }} value={duration} onChange={e => setDuration(Number(e.target.value))}>
                      {[5,7,10].map(d => <option key={d} value={d}>{d} min</option>)}
                    </select>
                    <button className="btn btn-success" onClick={openAttendanceWindow} disabled={openingWindow}>
                      {openingWindow ? <Loader2 size={16} className="spin-icon" /> : <Radio size={16} />}
                      Open Attendance Window
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Summary */}
          <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
            <div className="card" style={{ borderColor: 'rgba(34,197,94,0.3)' }}>
              <div className="stat-label">PRESENT / OD</div>
              <div className="stat-value" style={{ color: 'var(--green)' }}>{present.length}</div>
              <div className="stat-sub">out of {students.length} students</div>
            </div>
            <div className="card" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
              <div className="stat-label">ABSENT</div>
              <div className="stat-value" style={{ color: 'var(--red)' }}>{absent.length}</div>
              <div className="stat-sub">yet to confirm</div>
            </div>
          </div>

          {/* Student list */}
          <div className="card">
            <div style={{ fontWeight: 700, marginBottom: '1.25rem', fontFamily: 'Space Grotesk' }}>
              Student Attendance ({students.length})
            </div>
            {students.length === 0 ? (
              <div className="empty-state"><p>No students found for this section</p></div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead><tr><th>NAME</th><th>REG NO</th><th>STATUS</th><th>CONFIRMED AT</th><th>OVERRIDE</th></tr></thead>
                  <tbody>
                    {students.map(s => (
                      <tr key={s.attendance_id || s.reg_no}>
                        <td style={{ fontWeight: 600 }}>{s.name}</td>
                        <td><code style={{ fontSize: '0.82rem', background: 'var(--bg-hover)', padding: '0.2rem 0.5rem', borderRadius: 4 }}>{s.reg_no}</code></td>
                        <td><span className={`badge badge-${s.status}`}>{s.status}</span></td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {s.confirmed_at ? new Date(s.confirmed_at).toLocaleTimeString() : '—'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            {['present', 'absent', 'od'].map(st => (
                              <button key={st} className={`btn btn-sm ${s.status===st?'btn-primary':'btn-ghost'}`}
                                onClick={() => overrideAttendance(s.attendance_id, st)}
                                style={{ textTransform: 'capitalize', padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
