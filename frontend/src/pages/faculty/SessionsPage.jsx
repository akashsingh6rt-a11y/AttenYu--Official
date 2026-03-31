import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlayCircle, StopCircle, Loader2, X, ClipboardList } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const DEPTS = ['Computer Science','Electronics','Mechanical','Civil','Information Technology']
const SECTIONS = ['A','B','C','D']

function StartSessionModal({ timetable, onClose, onStarted }) {
  const [form, setForm] = useState({
    subject: timetable[0]?.subject || '',
    classroom: timetable[0]?.classroom || '',
    section: timetable[0]?.section || 'A',
    department: timetable[0]?.department || DEPTS[0],
    timetable_id: timetable[0]?.id || '',
  })
  const [loading, setLoading] = useState(false)
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const handleTTChange = (e) => {
    const tt = timetable.find(t=>t.id==e.target.value)
    if(tt) setForm({ subject:tt.subject, classroom:tt.classroom, section:tt.section, department:tt.department, timetable_id:tt.id })
  }

  const submit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      const { data } = await api.post('/faculty/start-session', form)
      toast.success('Session started!'); onStarted(data.session)
    } catch(err) { toast.error(err.response?.data?.error||'Failed') } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" onClick={e=>e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Start New Session</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16}/></button>
        </div>
        <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
          {timetable.length>0 && (
            <div className="form-group">
              <label className="form-label">Load from timetable (optional)</label>
              <select className="form-input" onChange={handleTTChange}>
                <option value="">— Select from timetable —</option>
                {timetable.map(t=><option key={t.id} value={t.id}>{t.day} {t.time_slot} — {t.subject} (Sec {t.section})</option>)}
              </select>
            </div>
          )}
          <div className="form-group"><label className="form-label">Subject *</label>
            <input className="form-input" required value={form.subject} onChange={e=>set('subject',e.target.value)} placeholder="Data Structures"/></div>
          <div className="grid-2">
            <div className="form-group"><label className="form-label">Classroom *</label>
              <input className="form-input" required value={form.classroom} onChange={e=>set('classroom',e.target.value)} placeholder="CS-101"/></div>
            <div className="form-group"><label className="form-label">Section *</label>
              <select className="form-input" value={form.section} onChange={e=>set('section',e.target.value)}>
                {SECTIONS.map(s=><option key={s}>{s}</option>)}</select></div>
          </div>
          <div className="form-group"><label className="form-label">Department *</label>
            <select className="form-input" value={form.department} onChange={e=>set('department',e.target.value)}>
              {DEPTS.map(d=><option key={d}>{d}</option>)}</select></div>
          <div style={{display:'flex',gap:'0.75rem',justifyContent:'flex-end'}}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading&&<Loader2 size={16} className="spin-icon"/>} <PlayCircle size={16}/> Start Session
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState([])
  const [timetable, setTimetable] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [ending, setEnding] = useState(null)
  const navigate = useNavigate()

  const load = () => {
    setLoading(true)
    Promise.all([api.get('/faculty/sessions'), api.get('/faculty/timetable')])
      .then(([s,t])=>{setSessions(s.data.sessions); setTimetable(t.data.timetable)})
      .catch(()=>toast.error('Failed'))
      .finally(()=>setLoading(false))
  }
  useEffect(load,[])

  const activeSession = sessions.find(s=>s.status==='active'||s.status==='attendance_open')

  const endSession = async (session_id) => {
    setEnding(session_id)
    try {
      await api.post('/faculty/end-session', { session_id })
      toast.success('Session ended'); load()
    } catch { toast.error('Failed to end') } finally { setEnding(null) }
  }

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Sessions</div>
          <div className="page-subtitle">Manage your class sessions</div>
        </div>
        {!activeSession && (
          <button className="btn btn-primary" onClick={()=>setShowModal(true)}>
            <PlayCircle size={16}/> Start Session
          </button>
        )}
      </div>

      {activeSession && (
        <div style={{background:'linear-gradient(135deg,rgba(34,197,94,0.12),rgba(34,197,94,0.04))',border:'1px solid rgba(34,197,94,0.3)',borderRadius:'var(--radius)',padding:'1.5rem',marginBottom:'2rem'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'1rem'}}>
            <div style={{display:'flex',alignItems:'center',gap:'0.75rem'}}>
              <div className="pulse" style={{width:12,height:12,background:'var(--green)',borderRadius:'50%'}}/>
              <div>
                <div style={{fontWeight:700,fontSize:'1.1rem',color:'var(--green)'}}>🟢 Active Session</div>
                <div style={{fontSize:'0.9rem',color:'var(--text-secondary)'}}>{activeSession.subject} • Room {activeSession.classroom} • Section {activeSession.section}</div>
                <div style={{fontSize:'0.82rem',color:'var(--text-muted)',marginTop:'0.25rem'}}>
                  Started: {new Date(activeSession.start_time).toLocaleTimeString()} • Status: <span style={{color:'var(--green)',fontWeight:600}}>{activeSession.status}</span>
                </div>
              </div>
            </div>
            <button className="btn btn-danger" onClick={()=>endSession(activeSession.id)} disabled={ending===activeSession.id}>
              {ending===activeSession.id ? <Loader2 size={16} className="spin-icon"/> : <StopCircle size={16}/>} End Session
            </button>
          </div>
          <div style={{marginTop:'1rem',padding:'0.75rem',background:'rgba(34,197,94,0.08)',borderRadius:'var(--radius-sm)',fontSize:'0.85rem',color:'var(--text-secondary)',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'0.75rem'}}>
            <span>💡 Go to <strong>Attendance</strong> tab to open the attendance window and monitor real-time confirmations.</span>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/faculty/triproof/${activeSession.id}`)}
            >
              <ClipboardList size={15} /> TriProof Sheet
            </button>
          </div>
        </div>
      )}

      {loading ? <div className="loading-center"><div className="spinner"/></div> : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>SUBJECT</th><th>CLASSROOM</th><th>SECTION</th><th>DEPT</th><th>STARTED</th><th>STATUS</th></tr></thead>
            <tbody>
              {sessions.length===0 ? <tr><td colSpan={6} style={{textAlign:'center',color:'var(--text-muted)',padding:'3rem'}}>No sessions yet</td></tr>
              : sessions.map(s=>(
                <tr key={s.id}>
                  <td style={{fontWeight:600}}>{s.subject}</td>
                  <td>{s.classroom}</td>
                  <td><span className="badge badge-od">{s.section}</span></td>
                  <td style={{fontSize:'0.85rem',color:'var(--text-secondary)'}}>{s.department}</td>
                  <td style={{fontSize:'0.82rem',color:'var(--text-secondary)'}}>{new Date(s.start_time).toLocaleString()}</td>
                  <td><span className={`badge badge-${s.status==='closed'?'closed':'active'}`}>{s.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && <StartSessionModal timetable={timetable} onClose={()=>setShowModal(false)} onStarted={()=>{setShowModal(false);load()}}/>}
    </div>
  )
}
