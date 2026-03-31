import { useEffect, useState } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { RefreshCw, Radio, CheckCircle, XCircle, ChevronDown, ChevronUp, X } from 'lucide-react'

// ── Revoke confirmation modal ──────────────────────────────
function RevokeModal({ student, session_id, onClose, onDone }) {
  const [reason, setReason]   = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setLoading(true)
    try {
      await api.post('/triproof/admin/revoke', {
        session_id,
        student_id: student.student_id,
        reason,
      })
      toast.success(`Revoked attendance for ${student.name}`)
      onDone()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to revoke')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <div className="modal-title" style={{ color: 'var(--red)' }}>Revoke Attendance</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          Revoking attendance for <strong>{student.name}</strong> ({student.reg_no}).
          This will set their final status to <strong>Absent</strong>.
        </p>
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label className="form-label">Reason (optional)</label>
          <input
            className="form-input"
            placeholder="Reason for revocation…"
            value={reason}
            onChange={e => setReason(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" disabled={loading} onClick={submit}>
            Revoke Attendance
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Restore button ─────────────────────────────────────────
async function restore(session_id, student_id, name, reload) {
  try {
    await api.post('/triproof/admin/restore', { session_id, student_id })
    toast.success(`Restored attendance for ${name}`)
    reload()
  } catch (err) {
    toast.error(err.response?.data?.error || 'Failed to restore')
  }
}

// ── Check cell ─────────────────────────────────────────────
const Ck = ({ ok }) => ok
  ? <CheckCircle size={15} color="var(--green)" />
  : <XCircle     size={15} color="var(--text-muted)" style={{ opacity: 0.35 }} />

// ── Expandable session card ────────────────────────────────
function SessionCard({ session }) {
  const [open,   setOpen]   = useState(false)
  const [sheet,  setSheet]  = useState([])
  const [fetching, setFetch] = useState(false)
  const [revoke, setRevoke]  = useState(null)

  const loadSheet = async () => {
    setFetch(true)
    try {
      const { data } = await api.get(`/triproof/session/${session.id}`)
      setSheet(data.sheet)
    } catch {} finally {
      setFetch(false)
    }
  }

  const toggle = () => {
    if (!open) loadSheet()
    setOpen(v => !v)
  }

  const statusColor = {
    active:           'var(--green)',
    attendance_open:  'var(--accent)',
    closed:           'var(--text-muted)',
  }

  return (
    <div className="card" style={{ marginBottom: '1rem' }}>
      {/* Session summary row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="pulse" style={{ width: 10, height: 10, background: 'var(--green)', borderRadius: '50%', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700 }}>
              {session.subject}
              <span className="badge badge-od" style={{ marginLeft: '0.5rem', fontSize: '0.72rem' }}>
                {session.section}
              </span>
            </div>
            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              {session.faculty_name} &nbsp;•&nbsp; Room {session.classroom} &nbsp;•&nbsp; {session.department}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
              Started {new Date(session.start_time).toLocaleTimeString()} &nbsp;•&nbsp;
              <span style={{ color: statusColor[session.status] || 'var(--text-muted)', fontWeight: 600 }}>
                {session.status}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', align: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          {/* Quick stats */}
          <div style={{ display: 'flex', gap: '0.6rem', fontSize: '0.85rem', alignItems: 'center' }}>
            <span style={{ color: 'var(--green)'  }}>✅ {session.present_count}</span>
            <span style={{ color: 'var(--red)'    }}>❌ {session.absent_count}</span>
            <span style={{ color: 'var(--yellow)' }}>⏳ {session.pending_count}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
              / {session.total_enrolled} enrolled
            </span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={toggle}>
            {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {open ? 'Hide Sheet' : 'View Sheet'}
          </button>
        </div>
      </div>

      {/* Expanded sheet */}
      {open && (
        <div style={{ marginTop: '1.5rem' }}>
          {fetching
            ? <div className="loading-center" style={{ minHeight: 80 }}><div className="spinner" /></div>
            : (
              <div className="table-wrapper">
                <table className="data-table" style={{ fontSize: '0.83rem' }}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>NAME</th>
                      <th>REG NO</th>
                      <th>BIOMETRIC</th>
                      <th>MANUAL</th>
                      <th>BLE 1</th>
                      <th>BLE 2</th>
                      <th>BLE 3</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.length === 0
                      ? <tr><td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No students</td></tr>
                      : sheet.map((row, i) => (
                        <tr key={row.student_id} style={row.revoked ? { opacity: 0.5 } : {}}>
                          <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                          <td style={{ fontWeight: 600 }}>{row.name}</td>
                          <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>{row.reg_no}</td>
                          <td><Ck ok={row.biometric_ok} /></td>
                          <td><Ck ok={row.manual_ok} /></td>
                          <td><Ck ok={row.ble1_ok} /></td>
                          <td><Ck ok={row.ble2_ok} /></td>
                          <td><Ck ok={row.ble3_ok} /></td>
                          <td>
                            {row.revoked
                              ? <span className="badge badge-absent">REVOKED</span>
                              : <span className={`badge badge-${row.final_status || 'pending'}`}>
                                  {row.final_status || 'pending'}
                                </span>
                            }
                          </td>
                          <td>
                            {!row.revoked
                              ? (
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => setRevoke(row)}
                                >
                                  Revoke
                                </button>
                              )
                              : (
                                <button
                                  className="btn btn-success btn-sm"
                                  onClick={() => restore(session.id, row.student_id, row.name, loadSheet)}
                                >
                                  Restore
                                </button>
                              )
                            }
                          </td>
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
              </div>
            )
          }
        </div>
      )}

      {/* Revoke modal */}
      {revoke && (
        <RevokeModal
          student={revoke}
          session_id={session.id}
          onClose={() => setRevoke(null)}
          onDone={loadSheet}
        />
      )}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────
export default function LiveMonitor() {
  const [sessions, setSessions] = useState([])
  const [loading,  setLoading]  = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/triproof/admin/live')
      setSessions(data.sessions)
    } catch {
      toast.error('Failed to load live sessions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Live Monitor</div>
          <div className="page-subtitle">
            {sessions.length} active session{sessions.length !== 1 ? 's' : ''} — auto-refreshes every 30s
          </div>
        </div>
        <button className="btn btn-primary" onClick={load}>
          <RefreshCw size={16} /> Refresh Now
        </button>
      </div>

      {loading
        ? <div className="loading-center"><div className="spinner" /></div>
        : sessions.length === 0
          ? (
            <div className="empty-state">
              <Radio size={48} />
              <p style={{ fontWeight: 600 }}>No active sessions right now</p>
              <p>Sessions appear here when a faculty member starts a class.</p>
            </div>
          )
          : sessions.map(s => <SessionCard key={s.id} session={s} />)
      }
    </div>
  )
}
