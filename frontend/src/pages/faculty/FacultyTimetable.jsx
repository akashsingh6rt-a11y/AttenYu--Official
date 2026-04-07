import { useEffect, useState, useCallback } from 'react'
import { MapPin, Pencil, X, Loader2, CalendarDays, Radio } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { useSocket } from '../../context/SocketContext'

const DAYS    = ['Monday','Tuesday','Wednesday','Thursday','Friday']
const PERIODS = [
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

/* ── Venue Edit Modal ─────────────────────────────────────────── */
function VenueModal({ entry, classrooms, activeSessions, onClose, onSaved }) {
  const [selected, setSelected] = useState(entry.classroom)
  const [loading, setLoading] = useState(false)

  // Check if a live session is running for this timetable entry
  const isLive = activeSessions.some(s =>
    (s.timetable_id === entry.id) ||
    (s.subject === entry.subject && s.status !== 'closed')
  )

  const submit = async (e) => {
    e.preventDefault()
    if (selected === entry.classroom) { onClose(); return }
    if (isLive) {
      toast.error('Cannot change venue — a session is live for this class!')
      return
    }
    setLoading(true)
    try {
      await api.patch(`/faculty/timetable/${entry.id}/venue`, { classroom: selected })
      toast.success(`📍 Venue updated to ${selected}`)
      onSaved(entry.id, selected)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update venue')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
            <MapPin size={18} color="#6c63ff"/>
            <div className="modal-title">Change Venue</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16}/></button>
        </div>

        {/* Subject info */}
        <div style={{
          background:'var(--bg-hover)', borderRadius:'var(--radius-sm)',
          padding:'0.9rem 1rem', marginBottom:'1.25rem',
          borderLeft:'3px solid var(--accent)',
        }}>
          <div style={{ fontWeight:700, fontSize:'0.95rem' }}>{entry.subject.split('(')[0].trim()}</div>
          <div style={{ fontSize:'0.82rem', color:'var(--text-secondary)', marginTop:'0.2rem' }}>
            {entry.day} • {entry.time_slot} • Section {entry.section}
          </div>
          <div style={{ fontSize:'0.79rem', color:'var(--text-muted)', marginTop:'0.15rem' }}>
            Current room: <strong style={{ color:'var(--text-primary)' }}>{entry.classroom}</strong>
          </div>
        </div>

        {isLive && (
          <div style={{
            background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.3)',
            borderRadius:'var(--radius-sm)', padding:'0.75rem 1rem',
            fontSize:'0.83rem', color:'#ef4444', marginBottom:'1rem',
            display:'flex', alignItems:'center', gap:'0.5rem',
          }}>
            <Radio size={14}/> A live session is in progress — venue cannot be changed now.
          </div>
        )}

        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          <div className="form-group">
            <label className="form-label">Select New Classroom</label>
            <select
              className="form-input"
              value={selected}
              onChange={e => setSelected(e.target.value)}
              disabled={isLive}
            >
              {classrooms.map(c => (
                <option key={c} value={c}>{c}{c === entry.classroom ? ' (current)' : ''}</option>
              ))}
            </select>
          </div>

          <div style={{ display:'flex', gap:'0.75rem', justifyContent:'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || isLive || selected === entry.classroom}
            >
              {loading ? <><Loader2 size={15} className="spin-icon"/> Saving...</> : <><MapPin size={15}/> Update Venue</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ── Main Page ────────────────────────────────────────────────── */
export default function FacultyTimetable() {
  const socket = useSocket()
  const [timetable,      setTimetable]      = useState([])
  const [sessions,       setSessions]       = useState([])
  const [classrooms,     setClassrooms]     = useState([])
  const [loading,        setLoading]        = useState(true)
  const [editEntry,      setEditEntry]      = useState(null)   // entry being edited

  const loadAll = useCallback(() => {
    setLoading(true)
    Promise.all([
      api.get('/faculty/timetable'),
      api.get('/faculty/sessions'),
      api.get('/faculty/classrooms'),
    ]).then(([tt, sess, cls]) => {
      setTimetable(tt.data.timetable)
      setSessions(sess.data.sessions)
      setClassrooms(cls.data.classrooms)
    }).catch(() => toast.error('Failed to load timetable'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  // Real-time: if this teacher's timetable venue was updated via socket
  useEffect(() => {
    if (!socket) return
    socket.on('timetable:venue_updated', () => loadAll())
    return () => socket.off('timetable:venue_updated')
  }, [socket, loadAll])

  const todayDay = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()]

  const activeSessions = sessions.filter(s => s.status === 'active' || s.status === 'attendance_open')

  // Build grid: { [day]: { [periodLabel]: timetableEntry } }
  const grid = {}
  DAYS.forEach(d => { grid[d] = {} })
  timetable.forEach(t => {
    const p = matchPeriod(t.time_slot)
    if (p && grid[t.day]) grid[t.day][p] = t
  })

  const handleVenueSaved = (ttId, newClassroom) => {
    setTimetable(prev => prev.map(t => t.id === ttId ? { ...t, classroom: newClassroom } : t))
    setEditEntry(null)
  }

  if (loading) return <div className="loading-center"><div className="spinner"/></div>

  return (
    <div className="animate-fade">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title" style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
            <CalendarDays size={22} color="#6c63ff"/> My Teaching Schedule
          </div>
          <div className="page-subtitle">
            {timetable.length} classes/week — click <Pencil size={12} style={{ verticalAlign:'middle' }}/> on any cell to change the venue
          </div>
        </div>
        {activeSessions.length > 0 && (
          <div style={{
            display:'flex', alignItems:'center', gap:'0.5rem',
            background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.3)',
            borderRadius:8, padding:'0.4rem 0.9rem', fontSize:'0.85rem',
            color:'var(--green)', fontWeight:600,
          }}>
            <div className="pulse" style={{ width:8, height:8, background:'var(--green)', borderRadius:'50%' }}/>
            {activeSessions.length} session{activeSessions.length > 1 ? 's' : ''} LIVE
          </div>
        )}
      </div>

      {timetable.length === 0 ? (
        <div className="card">
          <div className="empty-state"><p>No classes assigned yet. Contact admin.</p></div>
        </div>
      ) : (
        <>
          {/* ── Grid table ── */}
          <div className="card" style={{ padding:0, overflow:'hidden' }}>
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse', minWidth:700 }}>
                {/* Header row */}
                <thead>
                  <tr>
                    <th style={{ ...thStyle, background:'var(--bg-hover)', width:90 }}>PERIOD</th>
                    {DAYS.map(d => (
                      <th key={d} style={{
                        ...thStyle,
                        background: d === todayDay ? `${DAY_COLORS[d]}22` : 'var(--bg-hover)',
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
                  {PERIODS.map(period => {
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
                          background:'var(--bg-hover)', borderRight:'1px solid var(--border)', minWidth:90,
                        }}>
                          <div style={{ fontWeight:700, fontSize:'0.82rem', color:'var(--accent)' }}>{period.label}</div>
                          <div style={{ fontSize:'0.68rem', color:'var(--text-muted)', marginTop:'0.15rem', whiteSpace:'nowrap' }}>
                            {period.time}
                          </div>
                        </td>

                        {/* Day cells */}
                        {DAYS.map(day => {
                          const entry  = grid[day]?.[period.label]
                          const isToday = day === todayDay
                          const isLive  = entry && activeSessions.some(s =>
                            s.subject === entry.subject && s.status !== 'closed'
                          )

                          return (
                            <td key={day} style={{
                              padding:'0.55rem 0.65rem', verticalAlign:'top',
                              background: isLive
                                ? 'rgba(34,197,94,0.08)'
                                : isToday
                                  ? `${DAY_COLORS[day]}06`
                                  : 'transparent',
                              borderRight:'1px solid var(--border)',
                              minWidth:145, transition:'background 0.3s',
                            }}>
                              {entry ? (
                                <div style={{
                                  borderRadius:8, padding:'0.55rem 0.65rem',
                                  background: isLive
                                    ? 'rgba(34,197,94,0.12)'
                                    : `${DAY_COLORS[day]}10`,
                                  border: isLive
                                    ? '1px solid rgba(34,197,94,0.4)'
                                    : `1px solid ${DAY_COLORS[day]}25`,
                                  position:'relative',
                                }}>
                                  {isLive && (
                                    <div style={{ display:'flex', alignItems:'center', gap:'0.3rem', marginBottom:'0.3rem' }}>
                                      <Radio size={11} color="#22c55e"/>
                                      <span style={{ fontSize:'0.68rem', fontWeight:700, color:'#22c55e', letterSpacing:'0.05em' }}>LIVE</span>
                                    </div>
                                  )}
                                  <div style={{
                                    fontSize:'0.78rem', fontWeight:700, lineHeight:1.3,
                                    color: isLive ? 'var(--green)' : 'var(--text-primary)',
                                    wordBreak:'break-word', paddingRight:'1.4rem',
                                  }}>
                                    {entry.subject.split('(')[0].trim()}
                                  </div>

                                  {/* Venue row with edit button */}
                                  <div style={{
                                    display:'flex', alignItems:'center', gap:'0.3rem',
                                    marginTop:'0.3rem',
                                  }}>
                                    <MapPin size={11} color="var(--text-muted)"/>
                                    <span style={{ fontSize:'0.68rem', color:'var(--text-muted)', flex:1 }}>
                                      {entry.classroom}
                                    </span>
                                    {/* Edit button — hidden when live */}
                                    {!isLive && (
                                      <button
                                        title="Change venue"
                                        onClick={() => setEditEntry(entry)}
                                        style={{
                                          background:'transparent', border:'none', cursor:'pointer',
                                          padding:'2px 4px', borderRadius:4,
                                          color:'var(--text-muted)',
                                          display:'flex', alignItems:'center',
                                          transition:'color 0.2s',
                                        }}
                                        onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
                                        onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                                      >
                                        <Pencil size={11}/>
                                      </button>
                                    )}
                                  </div>

                                  <div style={{ fontSize:'0.65rem', color:'var(--text-muted)', marginTop:'0.1rem' }}>
                                    Sec {entry.section}
                                  </div>
                                </div>
                              ) : (
                                <div style={{ height:'100%', minHeight:52, display:'flex', alignItems:'center', justifyContent:'center' }}>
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
          <div style={{ display:'flex', flexWrap:'wrap', gap:'0.75rem', marginTop:'1.25rem', alignItems:'center' }}>
            {DAYS.map(d => (
              <div key={d} style={{ display:'flex', alignItems:'center', gap:'0.4rem', fontSize:'0.78rem', color:'var(--text-secondary)' }}>
                <div style={{ width:10, height:10, borderRadius:3, background:DAY_COLORS[d], opacity:d===todayDay?1:0.5 }}/>
                {d}{d===todayDay?' (Today)':''}
              </div>
            ))}
            <div style={{ display:'flex', alignItems:'center', gap:'0.4rem', fontSize:'0.78rem', color:'var(--green)' }}>
              <Radio size={12}/> LIVE session
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:'0.4rem', fontSize:'0.78rem', color:'var(--text-muted)' }}>
              <Pencil size={12}/> Click icon to change venue
            </div>
          </div>

          {/* ── Weekly summary cards ── */}
          <div className="grid-3" style={{ marginTop:'1.5rem' }}>
            {['Monday','Tuesday','Wednesday','Thursday','Friday'].map(d => {
              const dayClasses = timetable.filter(t => t.day === d)
              if (dayClasses.length === 0) return null
              return (
                <div key={d} className="card" style={{ padding:'1rem 1.25rem' }}>
                  <div style={{
                    fontWeight:700, fontSize:'0.85rem', color:DAY_COLORS[d],
                    marginBottom:'0.6rem', display:'flex', alignItems:'center', gap:'0.5rem'
                  }}>
                    <div style={{ width:8, height:8, borderRadius:'50%', background:DAY_COLORS[d] }}/>
                    {d}
                    {d === todayDay && <span style={{ fontSize:'0.65rem', fontWeight:600, opacity:0.7 }}>• TODAY</span>}
                  </div>
                  {dayClasses.sort((a,b) => a.time_slot.localeCompare(b.time_slot)).map(t => (
                    <div key={t.id} style={{
                      display:'flex', justifyContent:'space-between', alignItems:'flex-start',
                      padding:'0.45rem 0', borderBottom:'1px solid var(--border)',
                      fontSize:'0.8rem',
                    }}>
                      <div>
                        <div style={{ fontWeight:600, color:'var(--text-primary)', lineHeight:1.3 }}>
                          {t.subject.split('(')[0].trim()}
                        </div>
                        <div style={{ color:'var(--text-muted)', fontSize:'0.72rem', marginTop:'0.1rem' }}>
                          📍 {t.classroom}
                        </div>
                      </div>
                      <code style={{
                        fontSize:'0.72rem', background:'var(--bg-hover)',
                        padding:'0.2rem 0.4rem', borderRadius:4, color:'var(--accent)',
                        whiteSpace:'nowrap', marginLeft:'0.5rem',
                      }}>
                        {t.time_slot.split('-')[0]}
                      </code>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* Venue edit modal */}
      {editEntry && (
        <VenueModal
          entry={editEntry}
          classrooms={classrooms}
          activeSessions={activeSessions}
          onClose={() => setEditEntry(null)}
          onSaved={handleVenueSaved}
        />
      )}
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
