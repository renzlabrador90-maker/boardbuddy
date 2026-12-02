import { useState } from 'react';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import api from '../services/api';
import { Notice, buttonClass, secondaryClass } from './RecordForm';
import { errorMessage } from '../services/records';

const commentDate = value => new Date(value).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });

export default function AnnouncementComments({ announcementId, canComment, canDelete = false }) {
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  async function loadComments() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/announcements/${announcementId}/comments`);
      setComments(data.comments);
      setLoaded(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  function toggle() {
    if (open) {
      setOpen(false);
    } else {
      setOpen(true);
      loadComments();
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.post(`/announcements/${announcementId}/comments`, { body });
      setBody('');
      setMessage(data.message);
      await loadComments();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function deleteComment(id) {
    setDeletingId(id);
    setError('');
    setMessage('');
    try {
      const { data } = await api.delete(`/announcements/${announcementId}/comments/${id}`);
      setComments(current => current.filter(comment => comment.id !== id));
      setMessage(data.message);
      setDeleteId(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setDeletingId(null);
    }
  }

  return <div className="mt-4 border-t border-slate-100 pt-4">
    <button type="button" aria-expanded={open} aria-controls={`comments-${announcementId}`} className={`${secondaryClass} inline-flex min-h-10 items-center gap-2 bg-white`} onClick={toggle}>
      <MessageCircle size={16} aria-hidden="true" />{open ? 'Hide comments' : `Comments${loaded ? ` (${comments.length})` : ''}`}
    </button>
    {open && <div id={`comments-${announcementId}`} className="mt-4 rounded-xl border border-brand-100 bg-brand-50/40 p-4">
      <Notice error={error} message={message} />
      {loading ? <p role="status" className="text-sm text-slate-600">Loading comments…</p> : comments.length
        ? <div className="space-y-4">{comments.map(comment => <article key={comment.id} className="flex items-start gap-3">
          {comment.photo ? <img src={comment.photo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">{comment.author?.charAt(0).toUpperCase() || 'T'}</span>}
          <div className="min-w-0 flex-1 rounded-xl bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-1"><p className="break-words text-sm font-semibold text-[#0b2545]">{comment.author}</p><time dateTime={comment.created_at} className="text-xs text-slate-500">{commentDate(comment.created_at)}</time></div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{comment.body}</p>
            {canDelete && <div className="mt-3 flex flex-wrap items-center gap-2">{deleteId === comment.id ? <><span className="text-xs text-slate-600">Delete this comment?</span><button type="button" disabled={deletingId !== null} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50" onClick={() => deleteComment(comment.id)}>{deletingId === comment.id ? 'Deleting…' : 'Yes, delete'}</button><button type="button" disabled={deletingId !== null} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50" onClick={() => setDeleteId(null)}>Cancel</button></> : <button type="button" disabled={deletingId !== null} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600" onClick={() => setDeleteId(comment.id)}><Trash2 size={14} aria-hidden="true" />Delete comment</button>}</div>}
          </div>
        </article>)}</div>
        : !error && <p className="text-sm text-slate-600">No comments yet.</p>}
      {canComment && <form onSubmit={submit} className="mt-5 border-t border-brand-100 pt-4">
        <label htmlFor={`comment-${announcementId}`} className="block text-sm font-semibold text-[#0b2545]">Write a comment</label>
        <textarea id={`comment-${announcementId}`} required maxLength={1000} rows={3} value={body} onChange={event => setBody(event.target.value)} disabled={busy} placeholder="Write your comment here." className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 disabled:opacity-50" />
        <button type="submit" disabled={busy || !body.trim()} className={`${buttonClass} mt-3 inline-flex min-h-10 items-center gap-2`}><Send size={16} aria-hidden="true" />{busy ? 'Posting…' : 'Post comment'}</button>
      </form>}
    </div>}
  </div>;
}
