import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Clock, Eye, X, Loader2 } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

function ReviewModal({ request, onClose, onDone }) {
  const [status, setStatus] = useState('approved')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setLoading(true)
    try {
      await api.put(`/admin/od-requests/${request.id}`, { status, review_note: note })
      toast.success(`OD request ${status}`)
      onDone()
    } catch { toast.error('Failed to review') } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide" onClick={e=>e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Review OD Request</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16}/></button>
        </div>
        <div style={{marginBottom:'1.5rem',padding:'1rem',background:'var(--bg-hover)',borderRadius:'var(--radius-sm)'}}>
          <div style={{fontWeight:600,marginBottom:'0.25rem'}}>{request.student_name}</div>
          <div style={{fontSize:'0.85rem',color:'var(--text-secondary)',marginBottom:'0.5rem'}}>{request.reg_no} • {request.department} - {request.section}</div>
          <div style={{fontSize:'0.88rem',marginBottom:'0.5rem'}}><strong>Reason:</strong> {request.reason}</div>
          <div style={{fontSize:'0.85rem',color:'var(--text-secondary)'}}><strong>Dates:</strong> {request.start_date?.split('T')[0]} → {request.end_date?.split('T')[0]}</div>
          {request.file_url && (
            <a href={request.file_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" style={{marginTop:'0.75rem',display:'inline-flex'}}>
              <Eye size={14}/> View Document
            </a>
          )}
        </div>
        <div style={{display:'flex',gap:'0.75rem',marginBottom:'1rem'}}>
          {['approved','rejected'].map(s=>(
            <button key={s} onClick={()=>setStatus(s)}
              className={`btn ${status===s ? (s==='approved'?'btn-success':'btn-danger') : 'btn-ghost'}`}
              style={{flex:1,justifyContent:'center',textTransform:'capitalize'}}>
              {s==='approved'?<CheckCircle2 size={16}/>:<XCircle size={16}/>} {s}
            </button>
          ))}
        </div>
        <div className="form-group" style={{marginBottom:'1rem'}}>
          <label className="form-label">Review Note (optional)</label>
          <textarea className="form-input" rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="Add a note for the student..." style={{resize:'vertical'}}/>
        </div>
        <div style={{display:'flex',gap:'0.75rem',justifyContent:'flex-end'}}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className={`btn ${status==='approved'?'btn-success':'btn-danger'}`} onClick={submit} disabled={loading}>
            {loading&&<Loader2 size={16} className="spin-icon"/>} Submit Review
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ODRequestsPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [review, setReview] = useState(null)
  const [filter, setFilter] = useState('pending')

  const load = () => {
    setLoading(true)
    api.get('/admin/od-requests').then(r=>setRequests(r.data.requests)).catch(()=>toast.error('Failed')).finally(()=>setLoading(false))
  }
  useEffect(load,[])

  const filtered = requests.filter(r=>filter==='all'||r.status===filter)

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">OD Requests</div>
          <div className="page-subtitle">{requests.filter(r=>r.status==='pending').length} pending review</div>
        </div>
        <div style={{display:'flex',gap:'0.5rem'}}>
          {['pending','approved','rejected','all'].map(f=>(
            <button key={f} onClick={()=>setFilter(f)}
              className={`btn btn-sm ${filter===f?'btn-primary':'btn-ghost'}`}
              style={{textTransform:'capitalize'}}>{f}</button>
          ))}
        </div>
      </div>

      {loading ? <div className="loading-center"><div className="spinner"/></div> : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>STUDENT</th><th>REG NO</th><th>REASON</th><th>DATES</th><th>DOCUMENT</th><th>STATUS</th><th>ACTION</th></tr></thead>
            <tbody>
              {filtered.length===0 ? <tr><td colSpan={7} style={{textAlign:'center',color:'var(--text-muted)',padding:'3rem'}}>No {filter} requests</td></tr>
              : filtered.map(r=>(
                <tr key={r.id}>
                  <td style={{fontWeight:600}}>{r.student_name}</td>
                  <td><code style={{fontSize:'0.82rem',background:'var(--bg-hover)',padding:'0.2rem 0.5rem',borderRadius:4}}>{r.reg_no}</code></td>
                  <td style={{maxWidth:200,color:'var(--text-secondary)',fontSize:'0.87rem',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.reason}</td>
                  <td style={{fontSize:'0.82rem',color:'var(--text-secondary)'}}>{r.start_date?.split('T')[0]} → {r.end_date?.split('T')[0]}</td>
                  <td>{r.file_url ? <a href={r.file_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm"><Eye size={14}/> View</a> : <span style={{color:'var(--text-muted)'}}>—</span>}</td>
                  <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                  <td>
                    {r.status==='pending' &&
                      <button className="btn btn-primary btn-sm" onClick={()=>setReview(r)}>Review</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {review && <ReviewModal request={review} onClose={()=>setReview(null)} onDone={()=>{setReview(null);load()}}/>}
    </div>
  )
}
