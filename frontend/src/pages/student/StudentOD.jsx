import { useEffect, useState, useRef } from 'react'
import { Upload, X, Loader2, FileText } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export default function StudentOD() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading]   = useState(true)
  const [form, setForm] = useState({ reason:'', start_date:'', end_date:'' })
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const fileRef = useRef()

  const load = () => {
    api.get('/student/od-requests').then(r=>setRequests(r.data.requests)).catch(()=>toast.error('Failed')).finally(()=>setLoading(false))
  }
  useEffect(load,[])

  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.reason || !form.start_date || !form.end_date) return toast.error('All fields required')
    setSubmitting(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k,v]) => fd.append(k,v))
      if (file) fd.append('file', file)
      await api.post('/student/od-request', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('OD request submitted!')
      setForm({ reason:'', start_date:'', end_date:'' })
      setFile(null)
      load()
    } catch (err) { toast.error(err.response?.data?.error||'Failed') } finally { setSubmitting(false) }
  }

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">OD Requests</div>
          <div className="page-subtitle">Submit and track your On-Duty requests</div>
        </div>
      </div>

      {/* Submit form */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ fontWeight:700,marginBottom:'1.5rem',fontFamily:'Space Grotesk' }}>Submit New OD Request</div>
        <form onSubmit={submit} style={{ display:'flex',flexDirection:'column',gap:'1rem' }}>
          <div className="form-group">
            <label className="form-label">Reason *</label>
            <textarea className="form-input" rows={3} required value={form.reason} onChange={e=>set('reason',e.target.value)} placeholder="Describe the reason for your OD request..." style={{resize:'vertical'}}/>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input className="form-input" type="date" required value={form.start_date} onChange={e=>set('start_date',e.target.value)}/>
            </div>
            <div className="form-group">
              <label className="form-label">End Date *</label>
              <input className="form-input" type="date" required value={form.end_date} onChange={e=>set('end_date',e.target.value)} min={form.start_date}/>
            </div>
          </div>

          {/* File upload */}
          <div className="form-group">
            <label className="form-label">Supporting Document (PDF/JPG/PNG, max 5MB)</label>
            <div
              onClick={() => fileRef.current?.click()}
              style={{ border: `2px dashed ${file?'var(--accent)':'var(--border)'}`, borderRadius:'var(--radius-sm)', padding:'1.5rem', textAlign:'center', cursor:'pointer', background: file?'rgba(108,99,255,0.05)':'transparent', transition:'all 0.2s' }}
            >
              {file ? (
                <div style={{ display:'flex',alignItems:'center',justifyContent:'center',gap:'0.5rem',color:'var(--accent)' }}>
                  <FileText size={18}/> {file.name}
                  <button type="button" onClick={e=>{e.stopPropagation();setFile(null)}} style={{background:'none',border:'none',color:'var(--red)',cursor:'pointer'}}><X size={14}/></button>
                </div>
              ) : (
                <div style={{ color:'var(--text-muted)' }}>
                  <Upload size={24} style={{margin:'0 auto 0.5rem'}}/>
                  <div style={{fontSize:'0.85rem'}}>Click to upload document</div>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{display:'none'}} onChange={e=>setFile(e.target.files[0]||null)}/>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width:'fit-content' }} disabled={submitting}>
            {submitting && <Loader2 size={16} className="spin-icon"/>} Submit OD Request
          </button>
        </form>
      </div>

      {/* Requests list */}
      <div className="card">
        <div style={{ fontWeight:700,marginBottom:'1.25rem',fontFamily:'Space Grotesk' }}>My OD Requests</div>
        {loading ? <div className="loading-center"><div className="spinner"/></div> : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>REASON</th><th>DATES</th><th>DOCUMENT</th><th>STATUS</th><th>NOTE</th><th>SUBMITTED</th></tr></thead>
              <tbody>
                {requests.length===0 ? <tr><td colSpan={6} style={{textAlign:'center',color:'var(--text-muted)',padding:'3rem'}}>No OD requests yet</td></tr>
                : requests.map(r=>(
                  <tr key={r.id}>
                    <td style={{maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.reason}</td>
                    <td style={{fontSize:'0.82rem',color:'var(--text-secondary)',whiteSpace:'nowrap'}}>{r.start_date?.split('T')[0]} → {r.end_date?.split('T')[0]}</td>
                    <td>{r.file_url ? <a href={r.file_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" style={{fontSize:'0.78rem',padding:'0.25rem 0.6rem'}}>View</a> : '—'}</td>
                    <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                    <td style={{fontSize:'0.82rem',color:'var(--text-secondary)',maxWidth:150,overflow:'hidden',textOverflow:'ellipsis'}}>{r.review_note||'—'}</td>
                    <td style={{fontSize:'0.78rem',color:'var(--text-muted)'}}>{new Date(r.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
