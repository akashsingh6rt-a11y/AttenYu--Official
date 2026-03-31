import { useEffect, useState } from 'react'
import { Plus, Trash2, X, Loader2 } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const SLOTS = ['09:00-10:00','10:00-11:00','11:00-12:00','12:00-13:00','14:00-15:00','15:00-16:00','16:00-17:00']
const SECTIONS = ['A','B','C','D']
const DEPTS = ['Computer Science','Electronics','Mechanical','Civil','Information Technology']

const DAY_ORDER = { Monday:0,Tuesday:1,Wednesday:2,Thursday:3,Friday:4,Saturday:5 }

const DAY_COLORS = {
  Monday:'#6c63ff',Tuesday:'#34d399',Wednesday:'#f59e0b',
  Thursday:'#60a5fa',Friday:'#f87171',Saturday:'#a78bfa'
}

function TimetableModal({ faculty, onClose, onSaved }) {
  const [form, setForm] = useState({ subject:'', faculty_id: faculty[0]?.faculty_id||'', classroom:'', day: DAYS[0], time_slot: SLOTS[0], section: SECTIONS[0], department: DEPTS[0] })
  const [loading, setLoading] = useState(false)
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const submit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      await api.post('/admin/timetable', form)
      toast.success('Timetable entry created'); onSaved()
    } catch(err) { toast.error(err.response?.data?.error||'Failed') } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" onClick={e=>e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Add Timetable Entry</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16}/></button>
        </div>
        <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
          <div className="form-group"><label className="form-label">Subject</label>
            <input className="form-input" required value={form.subject} onChange={e=>set('subject',e.target.value)} placeholder="Data Structures"/></div>
          <div className="form-group"><label className="form-label">Faculty</label>
            <select className="form-input" value={form.faculty_id} onChange={e=>set('faculty_id',e.target.value)}>
              {faculty.map(f=><option key={f.faculty_id} value={f.faculty_id}>{f.name}</option>)}</select></div>
          <div className="grid-2">
            <div className="form-group"><label className="form-label">Classroom</label>
              <input className="form-input" required value={form.classroom} onChange={e=>set('classroom',e.target.value)} placeholder="CS-101"/></div>
            <div className="form-group"><label className="form-label">Day</label>
              <select className="form-input" value={form.day} onChange={e=>set('day',e.target.value)}>
                {DAYS.map(d=><option key={d}>{d}</option>)}</select></div>
          </div>
          <div className="grid-2">
            <div className="form-group"><label className="form-label">Time Slot</label>
              <select className="form-input" value={form.time_slot} onChange={e=>set('time_slot',e.target.value)}>
                {SLOTS.map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Section</label>
              <select className="form-input" value={form.section} onChange={e=>set('section',e.target.value)}>
                {SECTIONS.map(s=><option key={s}>{s}</option>)}</select></div>
          </div>
          <div className="form-group"><label className="form-label">Department</label>
            <select className="form-input" value={form.department} onChange={e=>set('department',e.target.value)}>
              {DEPTS.map(d=><option key={d}>{d}</option>)}</select></div>
          <div style={{display:'flex',gap:'0.75rem',justifyContent:'flex-end'}}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading&&<Loader2 size={16} className="spin-icon"/>} Create Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function TimetablePage() {
  const [timetable, setTimetable] = useState([])
  const [faculty, setFaculty] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filterDept, setFilterDept] = useState('All')
  const [filterSection, setFilterSection] = useState('All')

  const load = () => {
    setLoading(true)
    Promise.all([api.get('/admin/timetable'), api.get('/admin/faculty')])
      .then(([t,f])=>{ setTimetable(t.data.timetable); setFaculty(f.data.faculty) })
      .catch(()=>toast.error('Failed to load'))
      .finally(()=>setLoading(false))
  }
  useEffect(load,[])

  const deleteEntry = async (id) => {
    if(!confirm('Delete this timetable entry?')) return
    try { await api.delete(`/admin/timetable/${id}`); toast.success('Deleted'); load() } catch { toast.error('Failed') }
  }

  const filtered = timetable
    .filter(t=>(filterDept==='All'||t.department===filterDept)&&(filterSection==='All'||t.section===filterSection))
    .sort((a,b)=>DAY_ORDER[a.day]-DAY_ORDER[b.day]||a.time_slot.localeCompare(b.time_slot))

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Timetable</div>
          <div className="page-subtitle">{timetable.length} scheduled classes</div>
        </div>
        <button className="btn btn-primary" onClick={()=>setShowModal(true)}><Plus size={16}/> Add Entry</button>
      </div>

      <div className="card" style={{marginBottom:'1.5rem'}}>
        <div style={{display:'flex',gap:'1rem',flexWrap:'wrap'}}>
          <div className="form-group" style={{minWidth:200}}>
            <label className="form-label">Department</label>
            <select className="form-input" value={filterDept} onChange={e=>setFilterDept(e.target.value)}>
              <option>All</option>{DEPTS.map(d=><option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="form-group" style={{minWidth:140}}>
            <label className="form-label">Section</label>
            <select className="form-input" value={filterSection} onChange={e=>setFilterSection(e.target.value)}>
              <option>All</option>{SECTIONS.map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      {loading ? <div className="loading-center"><div className="spinner"/></div> : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>DAY</th><th>TIME</th><th>SUBJECT</th><th>FACULTY</th><th>CLASSROOM</th><th>SECTION</th><th>DEPT</th><th></th></tr></thead>
            <tbody>
              {filtered.length===0 ? <tr><td colSpan={8} style={{textAlign:'center',color:'var(--text-muted)',padding:'3rem'}}>No entries found</td></tr>
              : filtered.map(t=>(
                <tr key={t.id}>
                  <td><span className="badge" style={{background:`${DAY_COLORS[t.day]}22`,color:DAY_COLORS[t.day],border:`1px solid ${DAY_COLORS[t.day]}44`}}>{t.day}</span></td>
                  <td><code style={{fontSize:'0.82rem',background:'var(--bg-hover)',padding:'0.2rem 0.5rem',borderRadius:4}}>{t.time_slot}</code></td>
                  <td style={{fontWeight:600}}>{t.subject}</td>
                  <td style={{color:'var(--text-secondary)'}}>{t.faculty_name}</td>
                  <td>{t.classroom}</td>
                  <td><span className="badge badge-od">{t.section}</span></td>
                  <td style={{fontSize:'0.82rem',color:'var(--text-muted)'}}>{t.department}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={()=>deleteEntry(t.id)}><Trash2 size={14}/></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && <TimetableModal faculty={faculty} onClose={()=>setShowModal(false)} onSaved={()=>{setShowModal(false);load()}}/>}
    </div>
  )
}
