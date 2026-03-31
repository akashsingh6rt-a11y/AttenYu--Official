import { useEffect, useState, useRef } from 'react'
import { CheckCircle2, Clock, X } from 'lucide-react'
import { useSocket } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import toast from 'react-hot-toast'

/**
 * AttendancePopup — listens for real-time attendance:start events
 * and shows a countdown popup for the student to confirm presence.
 */
export default function AttendancePopup() {
  const socket = useSocket()
  const { user } = useAuth()
  const [popup, setPopup] = useState(null) // { session_id, subject, duration_minutes, window_end }
  const [timeLeft, setTimeLeft] = useState(0)
  const [confirmed, setConfirmed] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    if (!socket) return

    socket.on('attendance:start', (data) => {
      toast('📣 Attendance started!', { icon: '🔔' })
      setConfirmed(false)
      setPopup(data)
      const end = new Date(data.window_end).getTime()
      const remaining = Math.max(0, Math.floor((end - Date.now()) / 1000))
      setTimeLeft(remaining)
    })

    return () => socket.off('attendance:start')
  }, [socket])

  // Countdown timer
  useEffect(() => {
    if (!popup || confirmed) return
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [popup, confirmed])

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
      setTimeout(() => setPopup(null), 3000)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to confirm')
    } finally {
      setConfirming(false)
    }
  }

  if (!popup) return null

  const expired = timeLeft === 0 && !confirmed
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const maxTime = (popup.duration_minutes || 7) * 60
  const progress = maxTime > 0 ? timeLeft / maxTime : 0
  const circumference = 2 * Math.PI * 45 // r=45
  const dashOffset = circumference * (1 - progress)

  return (
    <div className="attendance-popup">
      {/* Close */}
      {(expired || confirmed) && (
        <button onClick={() => setPopup(null)} style={{ position:'absolute',top:'0.75rem',right:'0.75rem',background:'none',border:'none',color:'var(--text-muted)',cursor:'pointer' }}>
          <X size={16}/>
        </button>
      )}

      {confirmed ? (
        <div style={{ textAlign: 'center', padding: '1rem 0' }}>
          <CheckCircle2 size={48} color="var(--green)" style={{ marginBottom: '0.75rem' }} />
          <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--green)', fontFamily: 'Space Grotesk' }}>Attendance Confirmed!</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>You are marked <strong>Present</strong></div>
        </div>
      ) : expired ? (
        <div style={{ textAlign: 'center', padding: '1rem 0' }}>
          <Clock size={40} color="var(--red)" style={{ marginBottom: '0.75rem' }} />
          <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--red)' }}>Window Closed</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Marked as <strong>Absent</strong></div>
        </div>
      ) : (
        <>
          <div style={{ display:'flex',alignItems:'center',gap:'0.5rem',marginBottom:'0.25rem' }}>
            <div className="pulse" style={{width:8,height:8,background:'var(--red)',borderRadius:'50%',flexShrink:0}}/>
            <div className="popup-subject">{popup.subject}</div>
          </div>
          <div className="popup-meta">Attendance window is open • Confirm now!</div>

          {/* SVG countdown ring */}
          <div className="countdown-ring">
            <svg width="100" height="100" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="50" cy="50" r="45" fill="none" stroke="var(--border)" strokeWidth="6" />
              <circle cx="50" cy="50" r="45" fill="none"
                stroke={timeLeft > 60 ? 'var(--green)' : timeLeft > 20 ? 'var(--yellow)' : 'var(--red)'}
                strokeWidth="6"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s ease' }}
              />
            </svg>
            <div className="countdown-text" style={{ color: timeLeft > 60 ? 'var(--green)' : timeLeft > 20 ? 'var(--yellow)' : 'var(--red)' }}>
              {minutes > 0 ? `${minutes}:${String(seconds).padStart(2,'0')}` : `${seconds}s`}
            </div>
          </div>

          <button
            className="btn btn-success btn-lg"
            style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}
            onClick={confirmAttendance}
            disabled={confirming}
          >
            {confirming ? '⏳ Confirming...' : '✋ Confirm My Presence'}
          </button>
        </>
      )}
    </div>
  )
}
