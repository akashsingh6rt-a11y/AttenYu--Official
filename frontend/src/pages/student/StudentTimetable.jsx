import { useEffect, useState } from 'react'
import { useSocket } from '../../context/SocketContext'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { Radio } from 'lucide-react'

const DAYS     = ['Monday','Tuesday','Wednesday','Thursday','Friday']
const PERIODS  = [
  { label:'P1', time:'08:00–08:50' },
  { label:'P2', time:'08:50–09:40' },
  { label:'P3', time:'09:50–10:40' },
  { label:'P4', time:'10:40–11:30' },
  { label:'LUNCH', time:'11:30–13:10', isBreak:true },
  { label:'P5', time:'13:10–14:00' },
  { label:'P6', time:'14:00–14:50' },
  { label:'P7', time:'14:50–15:40' },
]
const DAY_COLORS = {
  Monday:'#6c63ff', Tuesday:'#34d399', Wednesday:'#f59e0b',
  Thursday:'#60a5fa', Friday:'#f87171',
}

/** match timetable time_slot to a period row */
function matchPeriod(time_slot = '') {
  const start = time_slot.split('-')[0]?.trim()
  if (start?.startsWith('08:00')) return 'P1'
  if (start?.startsWith('08:50')) return 'P2'
  if (start?.startsWith('09:50')) return 'P3'
  if (start?.startsWith('10:40')) return 'P4'
  if (start?.startsWith('13:10')) return 'P5'
  if (start?.startsWith('14:00')) return 'P6'
  if (start?.startsWith('14:50')) return 'P7'
  return null
}

export default function StudentTimetable() {
  const socket = useSocket()
  const [timetable,      setTimetable]      = useState([])
  const [activeSessions, setActiveSessions] = useState([]) // [{ subject, time_slot }]
  const [loading,        setLoading]        = useState(true)

  useEffect(() => {
    api.get('/student/timetable')
      .then(r => setTimetable(r.data.timetable))
      .catch(() => toast.error('Failed to load timetable'))
      .finally(() => setLoading(false))
  }, [])

  // Listen for auto-started sessions
  useEffect(() => {
    if (!socket) return
    socket.on('session:auto_started', (data) => {
      toast.success(`🚀 "${data.subject}" class is now LIVE!`, { duration: 5000 })
      setActiveSessions(prev => [...prev, data])
    })
    socket.on('inapp:auth_closed', () => {})

    // Real-time venue change by teacher or admin
    socket.on('timetable:venue_updated', (data) => {
      toast(`📍 ${data.faculty_name} moved "${data.subject.split('(')[0].trim()}" to ${data.new_classroom}`, {
        icon: '🏛️', duration: 6000,
      })
      setTimetable(prev => prev.map(t =>
        t.id === data.timetable_id ? { ...t, classroom: data.new_classroom } : t
      ))
    })

    return () => {
      socket.off('session:auto_started')
      socket.off('inapp:auth_closed')
      socket.off('timetable:venue_updated')
    }
  }, [socket])

  const todayDay = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()]

  // Build lookup: { [day]: { [periodLabel]: timetableEntry } }
  const grid = {}
  DAYS.forEach(d => { grid[d] = {} })
  timetable.forEach(t => {
    const p = matchPeriod(t.time_slot)
    if (p && grid[t.day]) {
      grid[t.day][p] = t
    }
  })

  // live subjects from socket events
  const liveSubjects = activeSessions.map(s => s.subject)

  if (loading) return <div className="loading-center"><div className="spinner"/></div>

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">My Timetable</div>
          <div className="page-subtitle">
            II/IV • Section D • BMS 952 •&nbsp;
            {timetable.length} weekly slots
          </div>
        </div>
        {activeSessions.length > 0 && (
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem',
                        background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.3)',
                        borderRadius:8, padding:'0.4rem 0.9rem', fontSize:'0.85rem',
                        color:'var(--green)', fontWeight:600 }}>
            <div className="pulse" style={{ width:8, height:8, background:'var(--green)', borderRadius:'50%' }}/>
            {activeSessions.length} class{activeSessions.length > 1 ? 'es' : ''} LIVE
          </div>
        )}
      </div>

      {/* ── Desktop grid table ── */}
      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', minWidth:700 }}>
            {/* Header */}
            <thead>
              <tr>
                <th style={{ ...thStyle, background:'var(--bg-hover)', width:90 }}>PERIOD</th>
                {DAYS.map(d => (
                  <th key={d} style={{
                    ...thStyle,
                    background: d === todayDay
                      ? `${DAY_COLORS[d]}22`
                      : 'var(--bg-hover)',
                    color: d === todayDay ? DAY_COLORS[d] : 'var(--text-secondary)',
                    borderBottom: d === todayDay ? `3px solid ${DAY_COLORS[d]}` : '1px solid var(--border)',
                  }}>
                    <div style={{ fontWeight:700 }}>{d.slice(0,3).toUpperCase()}</div>
                    {d === todayDay && (
                      <div style={{ fontSize:'0.65rem', fontWeight:500, marginTop:'0.1rem', opacity:0.8 }}>TODAY</div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((period) => {
                if (period.isBreak) {
                  return (
                    <tr key={period.label}>
                      <td colSpan={6} style={{
                        textAlign:'center', fontSize:'0.75rem', color:'var(--text-muted)',
                        padding:'0.45rem', background:'var(--bg-hover)',
                        borderTop:'1px solid var(--border)', borderBottom:'1px solid var(--border)',
                        letterSpacing:'0.1em', fontWeight:600,
                      }}>
                        🍽 LUNCH BREAK • {period.time}
                      </td>
                    </tr>
                  )
                }
                return (
                  <tr key={period.label} style={{ borderBottom:'1px solid var(--border)' }}>
                    {/* Period label */}
                    <td style={{
                      padding:'0.6rem 0.75rem', verticalAlign:'top',
                      background:'var(--bg-hover)', borderRight:'1px solid var(--border)',
                      minWidth:90,
                    }}>
                      <div style={{ fontWeight:700, fontSize:'0.82rem', color:'var(--accent)' }}>
                        {period.label}
                      </div>
                      <div style={{ fontSize:'0.68rem', color:'var(--text-muted)', marginTop:'0.15rem', whiteSpace:'nowrap' }}>
                        {period.time}
                      </div>
                    </td>

                    {/* Day cells */}
                    {DAYS.map(day => {
                      const entry = grid[day]?.[period.label]
                      const isToday = day === todayDay
                      const isLive  = entry && liveSubjects.some(s => s === entry.subject)

                      return (
                        <td key={day} style={{
                          padding:'0.55rem 0.65rem',
                          verticalAlign:'top',
                          background: isLive
                            ? 'rgba(34,197,94,0.08)'
                            : isToday
                              ? `${DAY_COLORS[day]}06`
                              : 'transparent',
                          borderRight:'1px solid var(--border)',
                          minWidth:130,
                          transition:'background 0.3s',
                        }}>
                          {entry ? (
                            <div style={{
                              borderRadius:8,
                              padding:'0.5rem 0.6rem',
                              background: isLive
                                ? 'rgba(34,197,94,0.12)'
                                : `${DAY_COLORS[day]}10`,
                              border: isLive
                                ? '1px solid rgba(34,197,94,0.4)'
                                : `1px solid ${DAY_COLORS[day]}25`,
                            }}>
                              {isLive && (
                                <div style={{ display:'flex', alignItems:'center', gap:'0.3rem',
                                              marginBottom:'0.3rem' }}>
                                  <Radio size={11} color="#22c55e"/>
                                  <span style={{ fontSize:'0.68rem', fontWeight:700,
                                                color:'#22c55e', letterSpacing:'0.05em' }}>LIVE</span>
                                </div>
                              )}
                              <div style={{ fontSize:'0.78rem', fontWeight:700, lineHeight:1.3,
                                            color: isLive ? 'var(--green)' : 'var(--text-primary)',
                                            wordBreak:'break-word' }}>
                                {entry.subject.split('(')[0].trim()}
                              </div>
                              <div style={{ fontSize:'0.68rem', color:'var(--text-muted)',
                                            marginTop:'0.25rem' }}>
                                {entry.faculty_name}
                              </div>
                              {entry.classroom && (
                                <div style={{ fontSize:'0.65rem', color:'var(--text-muted)',
                                              marginTop:'0.1rem' }}>
                                  📍 {entry.classroom}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div style={{ height:'100%', minHeight:48, display:'flex',
                                          alignItems:'center', justifyContent:'center' }}>
                              <div style={{ width:20, height:1, background:'var(--border)' }}/>
                            </div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Legend ── */}
      <div style={{ display:'flex', flexWrap:'wrap', gap:'0.75rem', marginTop:'1.25rem' }}>
        {DAYS.map(d => (
          <div key={d} style={{ display:'flex', alignItems:'center', gap:'0.4rem',
                                fontSize:'0.78rem', color:'var(--text-secondary)' }}>
            <div style={{ width:10, height:10, borderRadius:3,
                          background: DAY_COLORS[d], opacity: d === todayDay ? 1 : 0.5 }}/>
            {d}{d === todayDay ? ' (Today)' : ''}
          </div>
        ))}
        <div style={{ display:'flex', alignItems:'center', gap:'0.4rem',
                      fontSize:'0.78rem', color:'var(--green)' }}>
          <Radio size={12}/> LIVE class
        </div>
      </div>
    </div>
  )
}

const thStyle = {
  padding:'0.75rem 0.65rem',
  textAlign:'center',
  fontSize:'0.78rem',
  fontWeight:700,
  letterSpacing:'0.04em',
  borderRight:'1px solid var(--border)',
  borderBottom:'1px solid var(--border)',
}
