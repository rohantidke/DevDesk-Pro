import { Lock, MessageSquare, Pencil, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters.js';

export const CommentThread = ({
  comments = [],
  currentUser,
  isAdmin,
  isEmployee,
  busy,
  onAddComment,
  onEditComment,
  onDeleteComment,
}) => {
  const [commentText, setCommentText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingContent, setEditingContent] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const ok = await onAddComment({
      content: commentText.trim(),
      isInternal: isEmployee ? false : isInternal,
    });
    if (ok) {
      setCommentText('');
      setIsInternal(false);
    }
  };

  const handleSaveEdit = async (commentId) => {
    if (!editingContent.trim()) return;
    const ok = await onEditComment(commentId, editingContent.trim());
    if (ok) {
      setEditingId(null);
      setEditingContent('');
    }
  };

  return (
    <div className="dd-card p-6">
      <div className="mb-4 flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-[#2563eb]" />
        <h2 className="text-sm font-semibold text-[#0f172a]">Comments ({comments.length})</h2>
      </div>

      {comments.length === 0 ? (
        <p className="mb-4 text-sm text-[#64748b]">No comments yet.</p>
      ) : (
        <div className="mb-5 space-y-3">
          {comments.map((comment) => {
            const isAuthor =
              String(comment.author?._id || comment.author) === String(currentUser?._id);
            const canModify = isAdmin || isAuthor;
            const isEditing = editingId === comment._id;

            return (
              <div
                key={comment._id}
                className={`rounded-xl border p-3.5 ${
                  comment.isInternal
                    ? 'border-amber-200 bg-amber-50/70'
                    : 'border-[#e2e8f0] bg-[#f8fafc]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#0f172a]">
                      {comment.author?.name || 'User'}
                    </span>
                    {comment.isInternal && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#d97706]">
                        <Lock className="h-2.5 w-2.5" />
                        Internal note
                      </span>
                    )}
                    <span
                      className="text-[11px] text-[#64748b]"
                      title={formatDateTime(comment.createdAt)}
                    >
                      {formatRelativeTime(comment.createdAt)}
                    </span>
                    {comment.editedAt && (
                      <span className="text-[10px] text-[#64748b] italic">(edited)</span>
                    )}
                  </div>
                  {canModify && !isEditing && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(comment._id);
                          setEditingContent(comment.content);
                        }}
                        disabled={busy}
                        className="rounded p-1 text-[#64748b] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
                        title="Edit comment"
                        aria-label="Edit comment"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteComment(comment._id)}
                        disabled={busy}
                        className="rounded p-1 text-[#64748b] transition hover:bg-red-50 hover:text-[#dc2626]"
                        title="Delete comment"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-2.5 space-y-2">
                    <textarea
                      rows={3}
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      className="dd-input w-full px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditingContent('');
                        }}
                        className="rounded-[10px] border border-[#e2e8f0] bg-white px-3 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#eff6ff]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy || !editingContent.trim()}
                        onClick={() => handleSaveEdit(comment._id)}
                        className="rounded-[10px] bg-[#2563eb] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-[#0f172a]">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          rows={3}
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Write a reply or update..."
          className="dd-input w-full px-3.5 py-2.5 text-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!isEmployee ? (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#64748b]">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
                className="rounded border-[#e2e8f0] text-[#2563eb]"
              />
              Internal note (hidden from employees)
            </label>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={busy || !commentText.trim()}
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Post Comment
          </button>
        </div>
      </form>
    </div>
  );
};
