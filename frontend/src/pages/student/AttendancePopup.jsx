import { useEffect, useState, useRef } from 'react'
import { CheckCircle2, XCircle, ShieldCheck, Clock } from 'lucide-react'
import { useSocket } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import toast from 'react-hot-toast'

/**
 * AttendancePopup — listens for inapp:auth_started (and legacy attendance:start)
 * Shows a prominent, dismissible popup with 10-minute countdown.
 * Clicking "I'm Present" → marks present → ✅ tick.
 * Window expires without click → ✗ shown.
 */
export default function AttendancePopup() {
  const socket = useSocket()
  const { user } = useAuth()

  // popup = { session_id, subject, classroom, window_end, duration_minutes }
  const [popup,      setPopup]      = useState(null)
  const [timeLeft,   setTimeLeft]   = useState(0)
  const [confirmed,  setConfirmed]  = useState(false)
  const [confirming, setConfirming] = useState(false)
  const timerRef = useRef(null)

  // ── Socket listeners ────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return

    const handleAuth = (data) => {
      toast('📣 Your teacher opened In-App Auth!', { icon: '🔐', duration: 4000 })
      setConfirmed(false)
      setPopup(data)
      const end = new Date(data.window_end).getTime()
      setTimeLeft(Math.max(0, Math.floor((end - Date.now()) / 1000)))
    }

    // New event
    socket.on('inapp:auth_started', handleAuth)
    // Legacy support
    socket.on('attendance:start', handleAuth)

    const handleClose = ({ session_id }) => {
      setPopup(p => {
        if (p?.session_id === session_id && !confirmed) {
          // auto-dismissed after short delay
          setTimeout(() => setPopup(null), 4000)
        }
        return p
      })
      clearInterval(timerRef.current)
      setTimeLeft(0)
    }
    socket.on('inapp:auth_closed', handleClose)
    socket.on('attendance:closed', handleClose)

    return () => {
      socket.off('inapp:auth_started', handleAuth)
      socket.off('attendance:start',   handleAuth)
      socket.off('inapp:auth_closed',  handleClose)
      socket.off('attendance:closed',  handleClose)
    }
  }, [socket, confirmed])

  // ── Countdown ───────────────────────────────────────────────────
  useEffect(() => {
    if (!popup || confirmed) return
    clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [popup, confirmed])

  // ── Confirm presence ────────────────────────────────────────────
  const confirmAttendance = async () => {
    if (!popup || confirmed || confirming) return
    setConfirming(true)
    try {
      await api.post('/student/confirm-attendance', { session_id: popup.session_id })
      setConfirmed(true)
      clearInterval(timerRef.current)
      toast.success('✅ Attendance confirmed! You are marked Present.')
      socket?.emit('attendance:confirm', {
        session_id: popup.session_id,
        student_id: user?.student_id,
        name: user?.name,
      })
      setTimeout(() => setPopup(null), 4000)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to confirm attendance')
    } finally {
      setConfirming(false)
    }
  }

  if (!popup) return null

  const expired  = timeLeft === 0 && !confirmed
  const minutes  = Math.floor(timeLeft / 60)
  const seconds  = timeLeft % 60
  const maxTime  = (popup.duration_minutes || 10) * 60
  const progress = maxTime > 0 ? timeLeft / maxTime : 0
  const circ     = 2 * Math.PI * 52  // r = 52
  const offset   = circ * (1 - progress)
  const ringColor = timeLeft > 300 ? '#22c55e' : timeLeft > 60 ? '#f59e0b' : '#ef4444'

  return (
    <>
      {/* Backdrop */}
      <div style={{
        position:'fixed', inset:0, background:'rgba(0,0,0,0.55)',
        backdropFilter:'blur(4px)', zIndex:9998,
        animation:'fadeIn 0.2s ease',
      }}/>

      {/* Modal */}
      <div style={{
        position:'fixed', top:'50%', left:'50%',
        transform:'translate(-50%,-50%)',
        zIndex:9999,
        width:'min(420px, 92vw)',
        background:'var(--bg-card)',
        border:'1px solid var(--border)',
        borderRadius:'1.25rem',
        padding:'2rem 2rem 1.75rem',
        boxShadow:'0 25px 60px rgba(0,0,0,0.4)',
        animation:'slideUp 0.35s cubic-bezier(0.34,1.56,0.64,1)',
      }}>

        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginBottom:'1.5rem' }}>
          <div style={{
            width:44, height:44, borderRadius:12,
            background: confirmed ? 'rgba(34,197,94,0.15)' : expired ? 'rgba(239,68,68,0.1)' : 'rgba(108,99,255,0.15)',
            display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
          }}>
            {confirmed
              ? <CheckCircle2 size={24} color="#22c55e"/>
              : expired
                ? <XCircle size={24} color="#ef4444"/>
                : <ShieldCheck size={24} color="#6c63ff"/>
            }
          </div>
          <div>
            <div style={{ fontWeight:800, fontFamily:'Space Grotesk', fontSize:'1.05rem' }}>
              {confirmed ? 'You\'re Marked Present! ✅'
                : expired ? 'Time\'s Up ✗'
                : 'In-App Attendance 🔐'}
            </div>
            <div style={{ fontSize:'0.82rem', color:'var(--text-secondary)', marginTop:'0.1rem' }}>
              {popup.subject?.split('(')[0].trim()}
              {popup.classroom && ` • Room ${popup.classroom}`}
            </div>
          </div>
        </div>

        {confirmed ? (
          /* ── Confirmed state ── */
          <div style={{ textAlign:'center', padding:'1rem 0 0.5rem' }}>
            <div style={{ fontSize:4 + 'rem', marginBottom:'0.5rem' }}>🎉</div>
            <div style={{ fontWeight:700, color:'var(--green)', fontSize:'1.1rem', fontFamily:'Space Grotesk' }}>
              Attendance Confirmed!
            </div>
            <div style={{ color:'var(--text-secondary)', fontSize:'0.87rem', marginTop:'0.4rem' }}>
              You've been marked <strong>Present</strong> for this class.
            </div>
          </div>

        ) : expired ? (
          /* ── Expired state ── */
          <div style={{ textAlign:'center', padding:'1rem 0 0.5rem' }}>
            <div style={{ fontSize:'3.5rem', marginBottom:'0.5rem' }}>😔</div>
            <div style={{ fontWeight:700, color:'var(--red)', fontSize:'1.05rem', fontFamily:'Space Grotesk' }}>
              Marked Absent
            </div>
            <div style={{ color:'var(--text-secondary)', fontSize:'0.87rem', marginTop:'0.4rem' }}>
              You didn't confirm within the 10-minute window.
              Contact your teacher if this was a mistake.
            </div>
            <button className="btn btn-ghost btn-sm"
              style={{ marginTop:'1.25rem' }}
              onClick={() => setPopup(null)}>
              Dismiss
            </button>
          </div>

        ) : (
          /* ── Active state ── */
          <>
            {/* Countdown ring */}
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', marginBottom:'1.5rem' }}>
              <div style={{ position:'relative', width:130, height:130 }}>
                <svg width="130" height="130" style={{ transform:'rotate(-90deg)' }}>
                  <circle cx="65" cy="65" r="52" fill="none"
                    stroke="var(--border)" strokeWidth="8"/>
                  <circle cx="65" cy="65" r="52" fill="none"
                    stroke={ringColor} strokeWidth="8"
                    strokeDasharray={circ} strokeDashoffset={offset}
                    strokeLinecap="round"
                    style={{ transition:'stroke-dashoffset 1s linear, stroke 0.5s ease' }}/>
                </svg>
                <div style={{
                  position:'absolute', inset:0,
                  display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                }}>
                  <div style={{ fontSize:'1.65rem', fontWeight:800, fontFamily:'Space Grotesk',
                                color: ringColor, lineHeight:1 }}>
                    {minutes > 0 ? `${minutes}:${String(seconds).padStart(2,'0')}` : `${seconds}s`}
                  </div>
                  <div style={{ fontSize:'0.7rem', color:'var(--text-muted)', marginTop:'0.15rem' }}>remaining</div>
                </div>
              </div>

              <div style={{ marginTop:'0.75rem', fontSize:'0.85rem', color:'var(--text-secondary)', textAlign:'center' }}>
                ⏱ Window closes in {minutes > 0 ? `${minutes} min ${seconds} sec` : `${seconds} seconds`}
              </div>
            </div>

            {/* Big Present button */}
            <button
              id="inapp-present-btn"
              className="btn btn-success"
              style={{
                width:'100%', justifyContent:'center',
                padding:'0.95rem', fontSize:'1.05rem', fontWeight:700,
                borderRadius:'0.875rem', gap:'0.5rem',
                boxShadow:'0 4px 20px rgba(34,197,94,0.35)',
                transition:'transform 0.15s, box-shadow 0.15s',
              }}
              onClick={confirmAttendance}
              disabled={confirming}
              onMouseEnter={e => { e.currentTarget.style.transform='scale(1.02)' }}
              onMouseLeave={e => { e.currentTarget.style.transform='scale(1)' }}
            >
              {confirming
                ? '⏳ Confirming...'
                : <><CheckCircle2 size={20}/> I'm Present! 🙋</>}
            </button>

            <div style={{ textAlign:'center', marginTop:'0.75rem',
                          fontSize:'0.78rem', color:'var(--text-muted)' }}>
              Tap the button to mark yourself present. Not in class? Don't tap.
            </div>
          </>
        )}
      </div>
    </>
  )
}
