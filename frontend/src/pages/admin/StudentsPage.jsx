import { useEffect, useState } from 'react'
import { UserPlus, Pencil, Trash2, Search, X, Loader2 } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const DEPTS = ['Computer Science','Electronics','Mechanical','Civil','Information Technology']
const SECTIONS = ['A','B','C','D']

function StudentModal({ student, onClose, onSaved }) {
  const editing = !!student?.id
  const [form, setForm] = useState({
    name: student?.name || '', email: student?.email || '',
    password: '', reg_no: student?.reg_no || '',
    department: student?.department || DEPTS[0],
    section: student?.section || SECTIONS[0],
  })
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (editing) {
        await api.put(`/admin/students/${student.id}`, form)
        toast.success('Student updated')
      } else {
        await api.post('/admin/students', form)
        toast.success('Student added')
      }
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{editing ? 'Edit Student' : 'Add Student'}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Rahul Verma" />
            </div>
            <div className="form-group">
              <label className="form-label">Register Number</label>
              <input className="form-input" required value={form.reg_no} onChange={e => set('reg_no', e.target.value)} placeholder="21CS001" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" required value={form.email} onChange={e => set('email', e.target.value)} placeholder="student@attenyu.edu" />
          </div>
          {!editing && (
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" required value={form.password} onChange={e => set('password', e.target.value)} placeholder="Min 6 characters" />
            </div>
          )}
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-input" value={form.department} onChange={e => set('department', e.target.value)}>
                {DEPTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Section</label>
              <select className="form-input" value={form.section} onChange={e => set('section', e.target.value)}>
                {SECTIONS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <Loader2 size={16} className="spin-icon" /> : null}
              {editing ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function StudentsPage() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [modal, setModal]     = useState(null) // null | 'add' | {student}

  const load = () => {
    setLoading(true)
    api.get('/admin/students')
      .then(r => setStudents(r.data.students))
      .catch(() => toast.error('Failed to load students'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const deleteStudent = async (id, name) => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return
    try {
      await api.delete(`/admin/students/${id}`)
      toast.success('Student deleted')
      load()
    } catch { toast.error('Delete failed') }
  }

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.reg_no.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Students</div>
          <div className="page-subtitle">{students.length} students enrolled</div>
        </div>
        <button className="btn btn-primary" onClick={() => setModal('add')}>
          <UserPlus size={16} /> Add Student
        </button>
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
          <div className="search-wrap" style={{ flex: 1 }}>
            <Search size={16} />
            <input
              className="form-input search-input"
              placeholder="Search by name, reg no, or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>NAME</th><th>REG NO</th><th>EMAIL</th><th>DEPT</th><th>SECTION</th><th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign:'center', color:'var(--text-muted)', padding:'3rem' }}>No students found</td></tr>
                ) : filtered.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
                    <td><code style={{ background:'var(--bg-hover)', padding:'0.2rem 0.5rem', borderRadius: 4, fontSize:'0.82rem' }}>{s.reg_no}</code></td>
                    <td style={{ color:'var(--text-secondary)', fontSize:'0.87rem' }}>{s.email}</td>
                    <td>{s.department}</td>
                    <td><span className="badge badge-od">{s.section}</span></td>
                    <td>
                      <div style={{ display:'flex', gap:'0.5rem' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => setModal(s)}><Pencil size={14} /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteStudent(s.id, s.name)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <StudentModal
          student={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load() }}
        />
      )}
    </div>
  )
}
