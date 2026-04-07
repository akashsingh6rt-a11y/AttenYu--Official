import { useEffect, useState, useCallback } from 'react'
import {
  Plus, Trash2, X, Loader2, MapPin, Users, BookOpen,
  ChevronRight, ArrowLeft, TrendingUp, GraduationCap, BarChart2, Pencil,
} from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

// ── Constants ─────────────────────────────────────────────────────────────
const DAYS     = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const SLOTS    = [
  '08:00-08:50','08:50-09:40','09:50-10:40','10:40-11:30',
  '13:10-14:00','14:00-14:50','14:50-15:40',
]
const SECTIONS = ['A','B','C','D']
const DEPTS    = [
  'Computer Science & Cyber Security',
  'Computer Science',
  'Electronics',
  'Mechanical',
  'Civil',
  'Information Technology',
]
const DAY_ORDER  = { Monday:0,Tuesday:1,Wednesday:2,Thursday:3,Friday:4,Saturday:5 }
const DAY_COLORS = {
  Monday:'#6c63ff',Tuesday:'#34d399',Wednesday:'#f59e0b',
  Thursday:'#60a5fa',Friday:'#f87171',Saturday:'#a78bfa',
}

// ── Helpers ───────────────────────────────────────────────────────────────
const pctColor = p => p >= 90 ? '#22c55e' : p >= 75 ? '#f59e0b' : '#ef4444'

// ── Add Timetable Modal ───────────────────────────────────────────────────
function TimetableModal({ faculty, classrooms, onClose, onSaved }) {
  const [form, setForm] = useState({
    subject:'', faculty_id: faculty[0]?.faculty_id || '',
    classroom: classrooms[0] || 'BMS 952', day: DAYS[0],
    time_slot: SLOTS[0], section: SECTIONS[0], department: DEPTS[0],
  })
  const [loading, setLoading] = useState(false)
  const set = (k,v) => setForm(f => ({ ...f, [k]:v }))

  const submit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      await api.post('/admin/timetable', form)
      toast.success('Timetable entry created'); onSaved()
    } catch(err) { toast.error(err.response?.data?.error || 'Failed') }
    finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Add Timetable Entry</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16}/></button>
        </div>
        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          <div className="form-group">
            <label className="form-label">Subject</label>
            <input className="form-input" required value={form.subject}
              onChange={e => set('subject', e.target.value)} placeholder="e.g. Data Structures (21CSC301T)"/>
          </div>
          <div className="form-group">
            <label className="form-label">Faculty</label>
            <select className="form-input" value={form.faculty_id}
              onChange={e => set('faculty_id', e.target.value)}>
              {faculty.map(f => <option key={f.faculty_id} value={f.faculty_id}>{f.name}</option>)}
            </select>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Classroom</label>
              <select className="form-input" value={form.classroom}
                onChange={e => set('classroom', e.target.value)}>
                {classrooms.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Day</label>
              <select className="form-input" value={form.day}
                onChange={e => set('day', e.target.value)}>
                {DAYS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Time Slot</label>
              <select className="form-input" value={form.time_slot}
                onChange={e => set('time_slot', e.target.value)}>
                {SLOTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Section</label>
              <select className="form-input" value={form.section}
                onChange={e => set('section', e.target.value)}>
                {SECTIONS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select className="form-input" value={form.department}
              onChange={e => set('department', e.target.value)}>
              {DEPTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div style={{ display:'flex', gap:'0.75rem', justifyContent:'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader2 size={16} className="spin-icon"/>} Create Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Venue Edit Modal ──────────────────────────────────────────────────────
function VenueModal({ entry, classrooms, onClose, onSaved }) {
  const [selected, setSelected] = useState(entry.classroom)
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (selected === entry.classroom) { onClose(); return }
    setLoading(true)
    try {
      await api.patch(`/admin/timetable/${entry.id}/venue`, { classroom: selected })
      toast.success(`📍 Venue updated to ${selected}`)
      onSaved(entry.id, selected)
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update venue')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
            <MapPin size={17} color="#6c63ff"/>
            <div className="modal-title">Change Venue</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16}/></button>
        </div>
        <div style={{
          background:'var(--bg-hover)', borderRadius:'var(--radius-sm)',
          padding:'0.75rem 1rem', marginBottom:'1rem', borderLeft:'3px solid var(--accent)',
        }}>
          <div style={{ fontWeight:700, fontSize:'0.9rem' }}>{entry.subject.split('(')[0].trim()}</div>
          <div style={{ fontSize:'0.8rem', color:'var(--text-secondary)', marginTop:'0.2rem' }}>
            {entry.day} • {entry.time_slot} • {entry.faculty_name}
          </div>
          <div style={{ fontSize:'0.78rem', color:'var(--text-muted)', marginTop:'0.1rem' }}>
            Current: <strong style={{ color:'var(--text-primary)' }}>{entry.classroom}</strong>
          </div>
        </div>
        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          <div className="form-group">
            <label className="form-label">New Classroom</label>
            <select className="form-input" value={selected} onChange={e => setSelected(e.target.value)}>
              {classrooms.map(c => (
                <option key={c} value={c}>{c}{c === entry.classroom ? ' (current)' : ''}</option>
              ))}
            </select>
          </div>
          <div style={{ display:'flex', gap:'0.75rem', justifyContent:'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary"
              disabled={loading || selected === entry.classroom}>
              {loading ? <><Loader2 size={15} className="spin-icon"/> Saving...</> : <><MapPin size={15}/> Update</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Student Detail Modal ──────────────────────────────────────────────────
function StudentDetailModal({ student, onClose }) {
  const pct = student.attendance_pct || 0
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" style={{ maxWidth:440 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
            <GraduationCap size={18} color="#6c63ff"/>
            <div className="modal-title">{student.name}</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16}/></button>
        </div>

        {/* Attendance ring */}
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', padding:'1.5rem 0 1rem' }}>
          {(() => {
            const circ = 2 * Math.PI * 44
            const offset = circ * (1 - pct / 100)
            const color = pctColor(pct)
            return (
              <div style={{ position:'relative', width:110, height:110 }}>
                <svg width="110" height="110" style={{ transform:'rotate(-90deg)' }}>
                  <circle cx="55" cy="55" r="44" fill="none" stroke="var(--border)" strokeWidth="8"/>
                  <circle cx="55" cy="55" r="44" fill="none" stroke={color} strokeWidth="8"
                    strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
                    style={{ transition:'stroke-dashoffset 0.8s ease' }}/>
                </svg>
                <div style={{
                  position:'absolute', inset:0, display:'flex', flexDirection:'column',
                  alignItems:'center', justifyContent:'center',
                }}>
                  <div style={{ fontSize:'1.5rem', fontWeight:800, fontFamily:'Space Grotesk', color, lineHeight:1 }}>
                    {pct.toFixed(0)}%
                  </div>
                  <div style={{ fontSize:'0.65rem', color:'var(--text-muted)' }}>attendance</div>
                </div>
              </div>
            )
          })()}
          <div style={{ marginTop:'0.75rem', textAlign:'center' }}>
            <div style={{ fontWeight:700, fontFamily:'Space Grotesk' }}>{student.name}</div>
            <div style={{ fontSize:'0.82rem', color:'var(--text-secondary)' }}>
              {student.reg_no} • Section {student.section}
            </div>
            <div style={{ fontSize:'0.79rem', color:'var(--text-muted)' }}>{student.email}</div>
          </div>
        </div>

        <div className="grid-3" style={{ gap:'0.75rem', marginBottom:'1.25rem' }}>
          {[
            { label:'Total Sessions', val:student.total_sessions, color:'#a78bfa' },
            { label:'Attended', val:student.attended, color:'#22c55e' },
            { label:'Absent', val:student.absent_count, color:'#ef4444' },
          ].map(({ label, val, color }) => (
            <div key={label} style={{
              background:'var(--bg-hover)', borderRadius:'var(--radius-sm)',
              padding:'0.75rem', textAlign:'center',
            }}>
              <div style={{ fontSize:'1.4rem', fontWeight:800, color, fontFamily:'Space Grotesk' }}>{val || 0}</div>
              <div style={{ fontSize:'0.72rem', color:'var(--text-muted)' }}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{ padding:'0.75rem', background:'var(--bg-hover)', borderRadius:'var(--radius-sm)',
                      fontSize:'0.82rem', color: pct < 75 ? '#ef4444' : pct < 90 ? '#f59e0b' : '#22c55e',
                      textAlign:'center', fontWeight:600 }}>
          {pct < 75 ? '⚠️ Below 75% — Academic warning risk'
            : pct < 90 ? '📈 Good standing — keep it up!'
            : '🌟 Excellent attendance!'}
        </div>

        <div style={{ display:'flex', justifyContent:'flex-end', marginTop:'1.25rem' }}>
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

// ── Class Detail View ─────────────────────────────────────────────────────
function ClassDetailView({ section, department, classrooms, onBack, onVenueUpdated }) {
  const [data,          setData]          = useState(null)
  const [loading,       setLoading]       = useState(true)
  const [editEntry,     setEditEntry]     = useState(null)
  const [selectedStudent, setSelectedStudent] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    api.get('/admin/class-detail', { params: { section, department } })
      .then(r => setData(r.data))
      .catch(() => toast.error('Failed to load class detail'))
      .finally(() => setLoading(false))
  }, [section, department])

  useEffect(() => { load() }, [load])

  const handleVenueSaved = (ttId, newClassroom) => {
    setData(prev => ({
      ...prev,
      timetable: prev.timetable.map(t => t.id === ttId ? { ...t, classroom: newClassroom } : t),
    }))
    onVenueUpdated()
    setEditEntry(null)
  }

  if (loading) return <div className="loading-center"><div className="spinner"/></div>
  if (!data) return null

  const { timetable: tt, students, subject_stats } = data
  const byDay = tt.reduce((acc, t) => {
    if (!acc[t.day]) acc[t.day] = []
    acc[t.day].push(t)
    return acc
  }, {})

  const avgPct = students.length
    ? (students.reduce((s, r) => s + r.attendance_pct, 0) / students.length).toFixed(1)
    : 0

  return (
    <div className="animate-fade">
      {/* Header */}
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom:'0.5rem' }}>
            <ArrowLeft size={15}/> Back to Timetable
          </button>
          <div className="page-title">
            <GraduationCap size={22} style={{ verticalAlign:'middle', marginRight:'0.5rem', color:'#6c63ff' }}/>
            Class Overview — Section {section}
          </div>
          <div className="page-subtitle">{department}</div>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid-3" style={{ marginBottom:'1.5rem' }}>
        {[
          { label:'Students', val:students.length, color:'#a78bfa', icon:<Users size={18}/> },
          { label:'Timetable Slots', val:tt.length, color:'#60a5fa', icon:<BookOpen size={18}/> },
          { label:'Avg Attendance', val:`${avgPct}%`, color: parseFloat(avgPct) >= 75 ? '#22c55e' : '#ef4444', icon:<TrendingUp size={18}/> },
        ].map(({ label, val, color, icon }) => (
          <div key={label} className="stat-card">
            <div style={{ color, display:'flex', alignItems:'center', gap:'0.4rem', marginBottom:'0.25rem', opacity:0.8 }}>
              {icon} <span style={{ fontSize:'0.75rem', fontWeight:600, letterSpacing:'0.05em' }}>{label.toUpperCase()}</span>
            </div>
            <div className="stat-value" style={{ color }}>{val}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ gap:'1.5rem', alignItems:'start' }}>
        {/* ── Timetable by day ── */}
        <div>
          <div style={{ fontWeight:700, fontFamily:'Space Grotesk', marginBottom:'1rem',
                        display:'flex', alignItems:'center', gap:'0.5rem' }}>
            <BookOpen size={17} color="#60a5fa"/> Weekly Timetable
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            {Object.keys(byDay).sort((a,b) => DAY_ORDER[a]-DAY_ORDER[b]).map(day => (
              <div key={day} className="card" style={{ padding:'1rem 1.25rem' }}>
                <div style={{
                  fontWeight:700, color:DAY_COLORS[day], marginBottom:'0.75rem',
                  fontSize:'0.88rem', display:'flex', alignItems:'center', gap:'0.5rem',
                }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:DAY_COLORS[day] }}/>
                  {day}
                </div>
                {byDay[day].sort((a,b) => a.time_slot.localeCompare(b.time_slot)).map(t => (
                  <div key={t.id} style={{
                    display:'flex', alignItems:'center', gap:'0.75rem',
                    padding:'0.6rem 0', borderBottom:'1px solid var(--border)',
                  }}>
                    <code style={{
                      fontSize:'0.72rem', background:'var(--bg-hover)',
                      padding:'0.2rem 0.5rem', borderRadius:4, color:'var(--accent)',
                      whiteSpace:'nowrap', minWidth:95,
                    }}>
                      {t.time_slot}
                    </code>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:'0.82rem', lineHeight:1.3 }}>
                        {t.subject.split('(')[0].trim()}
                      </div>
                      <div style={{ fontSize:'0.72rem', color:'var(--text-secondary)', marginTop:'0.1rem' }}>
                        {t.faculty_name} • <span style={{ color:'var(--text-muted)' }}>📍 {t.classroom}</span>
                      </div>
                    </div>
                    {/* Edit venue */}
                    <button title="Change venue" onClick={() => setEditEntry(t)}
                      style={{
                        background:'transparent', border:'none', cursor:'pointer',
                        padding:'4px', borderRadius:6, color:'var(--text-muted)',
                        transition:'color 0.2s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                    >
                      <Pencil size={13}/>
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ── Subject Stats ── */}
        <div>
          {subject_stats.length > 0 && (
            <div className="card" style={{ marginBottom:'1.5rem' }}>
              <div style={{ fontWeight:700, fontFamily:'Space Grotesk', marginBottom:'1rem',
                            display:'flex', alignItems:'center', gap:'0.5rem' }}>
                <BarChart2 size={17} color="#f59e0b"/> Subject Attendance
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:'0.6rem' }}>
                {subject_stats.map(s => (
                  <div key={s.subject}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'0.2rem' }}>
                      <div style={{ fontSize:'0.78rem', fontWeight:600, lineHeight:1.3 }}>
                        {s.subject.split('(')[0].trim()}
                      </div>
                      <div style={{ fontSize:'0.78rem', fontWeight:700, color: pctColor(s.avg_attendance) }}>
                        {s.avg_attendance.toFixed(0)}%
                      </div>
                    </div>
                    <div style={{ height:5, borderRadius:3, background:'var(--border)' }}>
                      <div style={{
                        height:'100%', borderRadius:3,
                        width:`${Math.min(s.avg_attendance,100)}%`,
                        background: pctColor(s.avg_attendance),
                        transition:'width 0.6s ease',
                      }}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Student list ── */}
          <div style={{ fontWeight:700, fontFamily:'Space Grotesk', marginBottom:'1rem',
                        display:'flex', alignItems:'center', gap:'0.5rem' }}>
            <Users size={17} color="#a78bfa"/> Students ({students.length})
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:'0.65rem' }}>
            {students.map(s => {
              const pct = s.attendance_pct
              return (
                <div
                  key={s.student_id}
                  onClick={() => setSelectedStudent(s)}
                  style={{
                    display:'flex', alignItems:'center', gap:'0.75rem',
                    padding:'0.9rem 1rem',
                    background:'var(--bg-hover)',
                    border:`1px solid ${pct >= 75 ? 'var(--border)' : 'rgba(239,68,68,0.25)'}`,
                    borderRadius:'var(--radius-sm)',
                    cursor:'pointer',
                    transition:'all 0.2s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.transform = 'translateX(4px)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = pct >= 75 ? 'var(--border)' : 'rgba(239,68,68,0.25)'; e.currentTarget.style.transform = 'none' }}
                >
                  {/* Percentage pill */}
                  <div style={{
                    minWidth:48, height:48, borderRadius:'50%',
                    background:`${pctColor(pct)}18`,
                    border:`2px solid ${pctColor(pct)}`,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    flexShrink:0,
                  }}>
                    <span style={{ fontSize:'0.72rem', fontWeight:800, color:pctColor(pct) }}>
                      {pct.toFixed(0)}%
                    </span>
                  </div>

                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:'0.9rem' }}>{s.name}</div>
                    <div style={{ fontSize:'0.77rem', color:'var(--text-secondary)' }}>
                      {s.reg_no} • {s.attended || 0}/{s.total_sessions || 0} classes
                    </div>
                  </div>

                  <ChevronRight size={16} color="var(--text-muted)"/>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Modals */}
      {editEntry && (
        <VenueModal
          entry={editEntry}
          classrooms={classrooms}
          onClose={() => setEditEntry(null)}
          onSaved={handleVenueSaved}
        />
      )}
      {selectedStudent && (
        <StudentDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
        />
      )}
    </div>
  )
}

// ── Main Timetable Page ────────────────────────────────────────────────────
export default function TimetablePage() {
  const [view, setView] = useState('list') // 'list' | 'class-detail'
  const [selectedClass, setSelectedClass] = useState(null) // { section, department }

  const [timetable,   setTimetable]   = useState([])
  const [faculty,     setFaculty]     = useState([])
  const [classrooms,  setClassrooms]  = useState([])
  const [loading,     setLoading]     = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editEntry,   setEditEntry]   = useState(null)
  const [filterDept,  setFilterDept]  = useState('All')
  const [filterSec,   setFilterSec]   = useState('All')

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([
      api.get('/admin/timetable'),
      api.get('/admin/faculty'),
      api.get('/admin/classrooms'),
    ]).then(([t, f, cls]) => {
      setTimetable(t.data.timetable)
      setFaculty(f.data.faculty)
      setClassrooms(cls.data.classrooms)
    }).catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const deleteEntry = async (id) => {
    if (!confirm('Delete this timetable entry?')) return
    try { await api.delete(`/admin/timetable/${id}`); toast.success('Deleted'); load() }
    catch { toast.error('Failed') }
  }

  const handleVenueSaved = (ttId, newClassroom) => {
    setTimetable(prev => prev.map(t => t.id === ttId ? { ...t, classroom: newClassroom } : t))
    setEditEntry(null)
  }

  // Get unique classes (section + dept combos)
  const classes = [...new Map(
    timetable.map(t => [`${t.section}|${t.department}`, { section: t.section, department: t.department }])
  ).values()]

  const filtered = timetable
    .filter(t => (filterDept === 'All' || t.department === filterDept) && (filterSec === 'All' || t.section === filterSec))
    .sort((a,b) => DAY_ORDER[a.day] - DAY_ORDER[b.day] || a.time_slot.localeCompare(b.time_slot))

  if (view === 'class-detail' && selectedClass) {
    return (
      <ClassDetailView
        section={selectedClass.section}
        department={selectedClass.department}
        classrooms={classrooms}
        onBack={() => { setView('list'); setSelectedClass(null) }}
        onVenueUpdated={load}
      />
    )
  }

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Timetable Management</div>
          <div className="page-subtitle">{timetable.length} scheduled classes across {classes.length} section(s)</div>
        </div>
        <div style={{ display:'flex', gap:'0.75rem' }}>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={16}/> Add Entry
          </button>
        </div>
      </div>

      {/* ── Class cards (quick access to class-detail view) ── */}
      {classes.length > 0 && (
        <div style={{ marginBottom:'1.5rem' }}>
          <div style={{ fontWeight:700, marginBottom:'0.75rem', fontFamily:'Space Grotesk',
                        fontSize:'0.88rem', color:'var(--text-secondary)', letterSpacing:'0.05em' }}>
            CLASSES
          </div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:'0.75rem' }}>
            {classes.map(cls => {
              const count = timetable.filter(t => t.section === cls.section && t.department === cls.department).length
              return (
                <button
                  key={`${cls.section}|${cls.department}`}
                  onClick={() => { setSelectedClass(cls); setView('class-detail') }}
                  style={{
                    background:'var(--bg-hover)', border:'1px solid var(--border)',
                    borderRadius:'var(--radius-sm)', padding:'0.8rem 1.2rem',
                    cursor:'pointer', textAlign:'left',
                    transition:'all 0.2s', display:'flex', flexDirection:'column', gap:'0.25rem',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='var(--accent)'; e.currentTarget.style.transform='translateY(-2px)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.transform='none' }}
                >
                  <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
                    <GraduationCap size={15} color="#6c63ff"/>
                    <span style={{ fontWeight:700, color:'var(--accent)', fontSize:'0.9rem' }}>
                      Section {cls.section}
                    </span>
                    <ChevronRight size={14} color="var(--text-muted)"/>
                  </div>
                  <div style={{ fontSize:'0.76rem', color:'var(--text-secondary)', maxWidth:220 }}>
                    {cls.department}
                  </div>
                  <div style={{ fontSize:'0.72rem', color:'var(--text-muted)' }}>
                    {count} timetable slots
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom:'1.5rem' }}>
        <div style={{ display:'flex', gap:'1rem', flexWrap:'wrap' }}>
          <div className="form-group" style={{ minWidth:240 }}>
            <label className="form-label">Department</label>
            <select className="form-input" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
              <option>All</option>
              {[...new Set(timetable.map(t => t.department))].sort().map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ minWidth:140 }}>
            <label className="form-label">Section</label>
            <select className="form-input" value={filterSec} onChange={e => setFilterSec(e.target.value)}>
              <option>All</option>
              {SECTIONS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? <div className="loading-center"><div className="spinner"/></div> : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>DAY</th><th>TIME</th><th>SUBJECT</th><th>FACULTY</th>
                <th>CLASSROOM</th><th>SECTION</th><th>DEPT</th><th style={{ width:80 }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign:'center', color:'var(--text-muted)', padding:'3rem' }}>No entries found</td></tr>
              ) : filtered.map(t => (
                <tr key={t.id}>
                  <td>
                    <span className="badge" style={{
                      background:`${DAY_COLORS[t.day]}22`, color:DAY_COLORS[t.day],
                      border:`1px solid ${DAY_COLORS[t.day]}44`
                    }}>{t.day}</span>
                  </td>
                  <td><code style={{ fontSize:'0.82rem', background:'var(--bg-hover)', padding:'0.2rem 0.5rem', borderRadius:4 }}>{t.time_slot}</code></td>
                  <td style={{ fontWeight:600 }}>{t.subject.split('(')[0].trim()}</td>
                  <td style={{ color:'var(--text-secondary)' }}>{t.faculty_name}</td>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.4rem' }}>
                      <MapPin size={12} color="var(--text-muted)"/>
                      <span>{t.classroom}</span>
                      <button
                        title="Change venue"
                        onClick={() => setEditEntry(t)}
                        style={{
                          background:'transparent', border:'none', cursor:'pointer',
                          padding:'2px', borderRadius:4, color:'var(--text-muted)',
                          display:'flex', alignItems:'center', transition:'color 0.2s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
                        onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                      >
                        <Pencil size={12}/>
                      </button>
                    </div>
                  </td>
                  <td><span className="badge badge-od">{t.section}</span></td>
                  <td style={{ fontSize:'0.82rem', color:'var(--text-muted)' }}>{t.department}</td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteEntry(t.id)}>
                      <Trash2 size={14}/>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      {showAddModal && (
        <TimetableModal
          faculty={faculty}
          classrooms={classrooms}
          onClose={() => setShowAddModal(false)}
          onSaved={() => { setShowAddModal(false); load() }}
        />
      )}
      {editEntry && (
        <VenueModal
          entry={editEntry}
          classrooms={classrooms}
          onClose={() => setEditEntry(null)}
          onSaved={handleVenueSaved}
        />
      )}
    </div>
  )
}
