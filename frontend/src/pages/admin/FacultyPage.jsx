import { useEffect, useState } from 'react'
import { UserPlus, Trash2, Search, X, Loader2 } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const DEPTS = ['Computer Science','Electronics','Mechanical','Civil','Information Technology']

function FacultyModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name:'', email:'', password:'', department: DEPTS[0], subject_specialization:'' })
  const [loading, setLoading] = useState(false)
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const submit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      await api.post('/admin/faculty', form)
      toast.success('Faculty added'); onSaved()
    } catch(err) { toast.error(err.response?.data?.error || 'Failed') } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" onClick={e=>e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Add Faculty</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16}/></button>
        </div>
        <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
          <div className="form-group"><label className="form-label">Full Name</label>
            <input className="form-input" required value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Prof. Sharma" /></div>
          <div className="form-group"><label className="form-label">Email</label>
            <input className="form-input" type="email" required value={form.email} onChange={e=>set('email',e.target.value)} placeholder="prof@attenyu.edu" /></div>
          <div className="form-group"><label className="form-label">Password</label>
            <input className="form-input" type="password" required value={form.password} onChange={e=>set('password',e.target.value)} placeholder="Min 6 chars" /></div>
          <div className="grid-2">
            <div className="form-group"><label className="form-label">Department</label>
              <select className="form-input" value={form.department} onChange={e=>set('department',e.target.value)}>
                {DEPTS.map(d=><option key={d}>{d}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Specialization</label>
              <input className="form-input" value={form.subject_specialization} onChange={e=>set('subject_specialization',e.target.value)} placeholder="e.g. Data Structures" /></div>
          </div>
          <div style={{display:'flex',gap:'0.75rem',justifyContent:'flex-end'}}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader2 size={16} className="spin-icon"/>} Add Faculty
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function FacultyPage() {
  const [faculty, setFaculty] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)

  const load = () => {
    setLoading(true)
    api.get('/admin/faculty').then(r=>setFaculty(r.data.faculty)).catch(()=>toast.error('Failed to load')).finally(()=>setLoading(false))
  }
  useEffect(load,[])

  const deleteFaculty = async (id, name) => {
    if(!confirm(`Delete ${name}?`)) return
    try { await api.delete(`/admin/faculty/${id}`); toast.success('Deleted'); load() } catch { toast.error('Delete failed') }
  }

  const filtered = faculty.filter(f=>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Faculty</div>
          <div className="page-subtitle">{faculty.length} faculty members</div>
        </div>
        <button className="btn btn-primary" onClick={()=>setShowModal(true)}><UserPlus size={16}/> Add Faculty</button>
      </div>
      <div className="card">
        <div style={{marginBottom:'1.25rem'}}>
          <div className="search-wrap">
            <Search size={16}/>
            <input className="form-input search-input" placeholder="Search faculty..." value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
        </div>
        {loading ? <div className="loading-center"><div className="spinner"/></div> : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>NAME</th><th>EMAIL</th><th>DEPARTMENT</th><th>SPECIALIZATION</th><th>ACTIONS</th></tr></thead>
              <tbody>
                {filtered.length===0 ? <tr><td colSpan={5} style={{textAlign:'center',color:'var(--text-muted)',padding:'3rem'}}>No faculty found</td></tr>
                : filtered.map(f=>(
                  <tr key={f.id}>
                    <td style={{fontWeight:600}}>{f.name}</td>
                    <td style={{color:'var(--text-secondary)',fontSize:'0.87rem'}}>{f.email}</td>
                    <td>{f.department}</td>
                    <td style={{color:'var(--text-secondary)'}}>{f.subject_specialization||'—'}</td>
                    <td><button className="btn btn-danger btn-sm" onClick={()=>deleteFaculty(f.id,f.name)}><Trash2 size={14}/></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showModal && <FacultyModal onClose={()=>setShowModal(false)} onSaved={()=>{setShowModal(false);load()}}/>}
    </div>
  )
}
