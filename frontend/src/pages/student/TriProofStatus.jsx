import { useEffect, useState } from 'react'
import api from '../../api/axios'
import { useSocket } from '../../context/SocketContext'
import toast from 'react-hot-toast'
import { Shield, CheckCircle, XCircle, Clock, Loader2, Wifi } from 'lucide-react'

// ── Single check indicator ─────────────────────────────────
function CheckBadge({ label, ok, pending, waiting }) {
  const color  = ok ? 'var(--green)'  : waiting ? 'var(--yellow)' : 'var(--text-muted)'
  const bg     = ok ? 'var(--green-glow)' : waiting ? 'var(--yellow-glow)' : 'var(--bg-hover)'
  const border = ok ? 'rgba(34,197,94,0.3)' : waiting ? 'rgba(245,158,11,0.3)' : 'var(--border)'
  const Icon   = ok ? CheckCircle : waiting ? Clock : XCircle

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem',
      padding: '0.8rem 0.75rem', borderRadius: 'var(--radius)', minWidth: 72,
      background: bg, border: `1px solid ${border}`, transition: 'all 0.4s ease',
    }}>
      <Icon size={20} color={color} />
      <span style={{ fontSize: '0.7rem', fontWeight: 700, color, textAlign: 'center', lineHeight: 1.2 }}>
        {label}
      </span>
    </div>
  )
}

export default function TriProofStatus() {
  const [data, setData]         = useState(null)
  const [loading, setLoading]   = useState(true)
  const [confirming, setConfirm] = useState(false)
  const socket = useSocket()

  const load = async () => {
    try {
      const { data: d } = await api.get('/triproof/my-active-session')
      setData(d)
    } catch {
      // silently fail — no active session
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    if (!socket) return
    const refresh = () => load()
    socket.on('attendance:start',          refresh)
    socket.on('triproof:ble_fired',        refresh)
    socket.on('triproof:manual_confirmed', refresh)
    socket.on('triproof:finalized',        refresh)
    socket.on('attendance:closed',         refresh)
    return () => {
      socket.off('attendance:start',          refresh)
      socket.off('triproof:ble_fired',        refresh)
      socket.off('triproof:manual_confirmed', refresh)
      socket.off('triproof:finalized',        refresh)
      socket.off('attendance:closed',         refresh)
    }
  }, [socket])

  const confirm = async () => {
    if (!data?.session?.id) return
    setConfirm(true)
    try {
      await api.post('/triproof/manual', { session_id: data.session.id })
      toast.success('Presence confirmed! ✅')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to confirm')
    } finally {
      setConfirm(false)
    }
  }

  if (loading) return null
  if (!data?.session) return null  // No active session → hide component

  const { session, record } = data
  const isManualOpen        = session.status === 'attendance_open'
  const isFinalized         = record?.final_status !== 'pending'

  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(108,99,255,0.09), rgba(108,99,255,0.03))',
      border: '1.5px solid rgba(108,99,255,0.3)',
      borderRadius: 'var(--radius-lg)',
      padding: '1.5rem',
      marginBottom: '2rem',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Accent glow stripe */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        background: 'linear-gradient(90deg, var(--accent), #8b5cf6)',
      }} />

      {/* Title row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1rem' }}>
            <Shield size={18} color="var(--accent)" />
            <span>TriProof Attendance — Active Session</span>
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
            <strong>{session.subject}</strong>
            &nbsp;•&nbsp; Room {session.classroom}
            &nbsp;•&nbsp; {session.faculty_name}
          </div>
        </div>
        {isFinalized && (
          <span className={`badge badge-${record?.final_status}`} style={{ fontSize: '0.9rem', padding: '0.4rem 1rem' }}>
            {record?.final_status?.toUpperCase()}
          </span>
        )}
      </div>

      {/* 5 check badges */}
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1.1rem' }}>
        <CheckBadge label="Biometric" ok={record?.biometric_ok} />
        <CheckBadge label="Manual"    ok={record?.manual_ok}    waiting={!record?.manual_ok && isManualOpen} />
        <CheckBadge label="BLE 1"     ok={record?.ble1_ok}      waiting={!record?.ble1_ok} />
        <CheckBadge label="BLE 2"     ok={record?.ble2_ok}      waiting={!record?.ble2_ok} />
        <CheckBadge label="BLE 3"     ok={record?.ble3_ok}      waiting={!record?.ble3_ok} />
      </div>

      {/* BLE note */}
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
        <Wifi size={12} /> BLE checks fire automatically at class start, 23 min, and 46 min. You need 2/3 to pass.
      </div>

      {/* Action area */}
      {isManualOpen && !record?.manual_ok && (
        <button
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center', fontSize: '1rem', padding: '0.85rem' }}
          disabled={confirming}
          onClick={confirm}
        >
          {confirming
            ? <><Loader2 size={18} className="spin-icon" /> Confirming...</>
            : '✋  I am Present'}
        </button>
      )}

      {isManualOpen && record?.manual_ok && (
        <div style={{
          textAlign: 'center', padding: '0.75rem',
          background: 'var(--green-glow)', borderRadius: 'var(--radius-sm)',
          color: 'var(--green)', fontWeight: 600,
        }}>
          ✅ You confirmed your presence for this session
        </div>
      )}

      {!isManualOpen && !isFinalized && (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          ⏳ Waiting for teacher to open the attendance window…
        </div>
      )}
    </div>
  )
}
