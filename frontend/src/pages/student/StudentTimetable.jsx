import { useEffect, useState } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const DAY_ORDER = { Monday:0,Tuesday:1,Wednesday:2,Thursday:3,Friday:4,Saturday:5 }
const DAY_COLORS = { Monday:'#6c63ff',Tuesday:'#34d399',Wednesday:'#f59e0b',Thursday:'#60a5fa',Friday:'#f87171',Saturday:'#a78bfa' }

export default function StudentTimetable() {
  const [timetable, setTimetable] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/student/timetable').then(r=>setTimetable(r.data.timetable)).catch(()=>toast.error('Failed')).finally(()=>setLoading(false))
  },[])

  const todayDay = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()]
  const byDay = timetable.reduce((acc, t) => {
    if (!acc[t.day]) acc[t.day] = []
    acc[t.day].push(t)
    return acc
  }, {})
  const sortedDays = Object.keys(byDay).sort((a,b) => DAY_ORDER[a]-DAY_ORDER[b])

  if (loading) return <div className="loading-center"><div className="spinner"/></div>

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">My Timetable</div>
          <div className="page-subtitle">{timetable.length} classes per week</div>
        </div>
      </div>
      {timetable.length === 0 ? (
        <div className="card"><div className="empty-state"><p>No timetable assigned yet.</p></div></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {sortedDays.map(day => (
            <div key={day} className="card" style={{ borderColor: day===todayDay ? `${DAY_COLORS[day]}44` : 'var(--border)' }}>
              <div style={{ display:'flex',alignItems:'center',gap:'0.75rem',marginBottom:'1.25rem' }}>
                <div style={{ width:8,height:8,borderRadius:'50%',background:DAY_COLORS[day] }}/>
                <div style={{ fontWeight:700,fontFamily:'Space Grotesk',color:DAY_COLORS[day] }}>{day}</div>
                {day===todayDay && <span className="badge" style={{background:'rgba(34,197,94,0.15)',color:'var(--green)',border:'1px solid rgba(34,197,94,0.3)',fontSize:'0.7rem'}}>TODAY</span>}
              </div>
              <div style={{ display:'flex',flexDirection:'column',gap:'0.75rem' }}>
                {byDay[day].sort((a,b)=>a.time_slot.localeCompare(b.time_slot)).map(t => (
                  <div key={t.id} style={{ display:'flex',alignItems:'center',gap:'1rem',padding:'1rem',background:'var(--bg-hover)',borderRadius:'var(--radius-sm)' }}>
                    <code style={{ minWidth:120,fontSize:'0.82rem',color:'var(--accent)',background:'rgba(108,99,255,0.1)',padding:'0.3rem 0.7rem',borderRadius:6 }}>{t.time_slot}</code>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600 }}>{t.subject}</div>
                      <div style={{ fontSize:'0.82rem',color:'var(--text-secondary)' }}>
                        {t.faculty_name} • Room {t.classroom}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
