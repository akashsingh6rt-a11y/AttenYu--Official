import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { useSocket } from '../../context/SocketContext'
import { ArrowLeft, RefreshCw, CheckCircle, XCircle, Clock, Wifi } from 'lucide-react'

// ── Icon helpers ────────────────────────────────────────────
const OkIcon   = () => <CheckCircle size={16} color="var(--green)" />
const WaitIcon = () => <Clock       size={16} color="var(--yellow)" />
const NoIcon   = () => <XCircle     size={16} color="var(--text-muted)" style={{ opacity: 0.4 }} />

function CheckCell({ ok, pending }) {
  if (ok)      return <OkIcon />
  if (pending) return <WaitIcon />
  return <NoIcon />
}

function StatusBadge({ status, revoked }) {
  if (revoked) return <span className="badge badge-absent">REVOKED</span>
  const map = { present: 'badge-present', absent: 'badge-absent', pending: 'badge-pending' }
  return <span className={`badge ${map[status] || 'badge-pending'}`}>{(status || 'pending').toUpperCase()}</span>
}

// ── Stat card ───────────────────────────────────────────────
function Mini({ label, value, color }) {
  return (
    <div className="stat-card" style={{ borderColor: `${color}44` }}>
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color, fontSize: '1.6rem' }}>{value}</div>
    </div>
  )
}

export default function TriProofSheet() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const socket     = useSocket()
  const [sheet, setSheet]     = useState([])
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/triproof/session/${id}`)
      setSheet(data.sheet)
      setSession(data.session)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  // Real-time refresh on BLE event, manual confirmation, finalised
  useEffect(() => {
    if (!socket) return
    const refresh = () => load()
    socket.on('triproof:ble_fired',        refresh)
    socket.on('triproof:manual_confirmed', refresh)
    socket.on('triproof:finalized',        refresh)
    return () => {
      socket.off('triproof:ble_fired',        refresh)
      socket.off('triproof:manual_confirmed', refresh)
      socket.off('triproof:finalized',        refresh)
    }
  }, [socket, load])

  if (loading) return <div className="loading-center"><div className="spinner" /></div>

  const present = sheet.filter(r => r.final_status === 'present').length
  const absent  = sheet.filter(r => r.final_status === 'absent').length
  const pending = sheet.filter(r => r.final_status === 'pending').length
  const bio     = sheet.filter(r => r.biometric_ok).length
  const manual  = sheet.filter(r => r.manual_ok).length

  return (
    <div className="animate-fade">
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <div className="page-title">TriProof Sheet</div>
            {session && (
              <div className="page-subtitle">
                {session.subject} &nbsp;•&nbsp; Room {session.classroom}
                &nbsp;•&nbsp; Section {session.section}
                &nbsp;•&nbsp; {session.department}
                &nbsp;•&nbsp;
                <span style={{ color: session.status === 'closed' ? 'var(--text-muted)' : 'var(--green)', fontWeight: 600 }}>
                  {session.status}
                </span>
              </div>
            )}
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={load}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {/* Summary row */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <Mini label="Present"   value={present} color="var(--green)"  />
        <Mini label="Absent"    value={absent}  color="var(--red)"    />
        <Mini label="Pending"   value={pending} color="var(--yellow)" />
        <Mini label="Logged In" value={bio}     color="var(--accent)" />
      </div>

      {/* BLE check progress */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <Wifi size={18} color="var(--accent)" />
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>BLE Auto-Checks</span>
          {[1, 2, 3].map(n => {
            const ok = sheet.some(r => r[`ble${n}_ok`])
            return (
              <div key={n} style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem',
                padding: '0.3rem 0.75rem', borderRadius: 100,
                background: ok ? 'var(--green-glow)' : 'var(--bg-hover)',
                border: `1px solid ${ok ? 'rgba(34,197,94,0.3)' : 'var(--border)'}`,
                fontSize: '0.82rem', fontWeight: 600,
                color: ok ? 'var(--green)' : 'var(--text-muted)',
              }}>
                {ok ? <CheckCircle size={12} /> : <Clock size={12} />}
                BLE {n} {n === 1 ? '(0 min)' : n === 2 ? '(23 min)' : '(46 min)'}
              </div>
            )
          })}
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
            Manual confirmed: {manual}/{sheet.length}
          </span>
        </div>
      </div>

      {/* Attendance sheet table */}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>NO</th>
              <th>NAME</th>
              <th>REG NO</th>
              <th title="Auto-logged on login">BIOMETRIC</th>
              <th title="Student clicked I am Present">MANUAL</th>
              <th title="BLE check @ 0 min">BLE 1</th>
              <th title="BLE check @ 23 min">BLE 2</th>
              <th title="BLE check @ 46 min">BLE 3</th>
              <th>FINAL STATUS</th>
            </tr>
          </thead>
          <tbody>
            {sheet.length === 0
              ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
                    No students enrolled in this session
                  </td>
                </tr>
              )
              : sheet.map((row, i) => (
                <tr key={row.student_id} style={row.revoked ? { opacity: 0.55 } : {}}>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{i + 1}</td>
                  <td style={{ fontWeight: 600 }}>{row.name}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                    {row.reg_no}
                  </td>
                  <td><CheckCell ok={row.biometric_ok} /></td>
                  <td><CheckCell ok={row.manual_ok} pending={!row.manual_ok} /></td>
                  <td><CheckCell ok={row.ble1_ok} /></td>
                  <td><CheckCell ok={row.ble2_ok} pending={!row.ble2_ok} /></td>
                  <td><CheckCell ok={row.ble3_ok} pending={!row.ble3_ok} /></td>
                  <td><StatusBadge status={row.final_status} revoked={row.revoked} /></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
