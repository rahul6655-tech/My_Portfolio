import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaCheck, FaEnvelopeOpen, FaReply, FaTrash } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';
import { formatRelativeDateTime } from '../../utils/formatDate.js';

export default function MessagesTab({ messages, onChanged, searchQuery = '' }) {
  // Optimistic local state mirrored from server props
  const [localMessages, setLocalMessages] = useState(messages);
  useEffect(() => {
    setLocalMessages(messages);
  }, [messages]);

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return localMessages;
    return localMessages.filter(
      (m) =>
        m.subject?.toLowerCase().includes(q) ||
        m.name?.toLowerCase().includes(q) ||
        m.email?.toLowerCase().includes(q) ||
        m.message?.toLowerCase().includes(q),
    );
  }, [localMessages, searchQuery]);

  const toggleRead = async (msg) => {
    const prev = localMessages;
    const nextRead = !msg.read;
    // Optimistic update
    setLocalMessages((curr) =>
      curr.map((item) => (item.id === msg.id ? { ...item, read: nextRead } : item)),
    );
    try {
      await adminApi.markMessageRead(msg.id, nextRead);
      toast.info(nextRead ? 'Marked as read' : 'Marked as unread');
      await onChanged();
    } catch (err) {
      setLocalMessages(prev); // rollback on failure
      toast.error(err.message || 'Action failed.');
    }
  };

  const handleDelete = async (msg) => {
    if (!window.confirm(`Delete message from "${msg.name}"?`)) return;
    const prev = localMessages;
    // Optimistic removal
    setLocalMessages((curr) => curr.filter((item) => item.id !== msg.id));
    try {
      await adminApi.deleteMessage(msg.id);
      toast.success('Message deleted!');
      await onChanged();
    } catch (err) {
      setLocalMessages(prev); // rollback on failure
      toast.error(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-dark">Contact Inbox</h1>
        <p className="text-[14px] text-light">Private messages submitted through your portfolio Contact form.</p>
      </div>

      {visibleMessages.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <FaEnvelopeOpen className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-[15px] text-slate-400">
            {searchQuery.trim() ? 'No messages match your search.' : 'No messages received yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          <AnimatePresence>
            {visibleMessages.map((msg) => (
              <motion.article
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                className={`rounded-2xl p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] ${
                  msg.read ? 'bg-white' : 'border border-[#00A8CC]/30 bg-[#F4FBFD]'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {!msg.read && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />}
                      <h3 className="break-words text-[16.5px] font-bold text-[#1A2138]">{msg.subject}</h3>
                    </div>
                    <p className="mt-0.5 break-all text-[13px] text-slate-500">
                      From <span className="font-semibold text-[#1A2138]">{msg.name}</span> ({msg.email}) ·{' '}
                      {formatRelativeDateTime(msg.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <a
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#EBF3FE] px-3 py-1.5 text-[12px] font-semibold text-[#1D6FD8] transition hover:bg-[#dceafb]"
                    >
                      <FaReply className="h-3 w-3" /> Reply
                    </a>
                    <button type="button" onClick={() => toggleRead(msg)} className="btn-outline py-1.5 text-[12px]">
                      <FaCheck className="h-3 w-3 text-secondary" />
                      {msg.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(msg)}
                      className="inline-flex items-center justify-center rounded-lg border border-primary/30 px-3 py-1.5 text-[12px] text-primary transition hover:bg-primary hover:text-white"
                      aria-label={`Delete message from ${msg.name}`}
                    >
                      <FaTrash className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <p className="mt-4 whitespace-pre-line break-words rounded-xl bg-slate-50/90 p-3.5 text-[14px] leading-relaxed text-[#1E293B]">
                  {msg.message}
                </p>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
