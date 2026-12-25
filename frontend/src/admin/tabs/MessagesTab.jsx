import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaCheck, FaEnvelopeOpen, FaTrash } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';
import { formatRelativeDateTime } from '../../utils/formatDate.js';

export default function MessagesTab({ messages, onChanged }) {
  const toggleRead = async (msg) => {
    try {
      await adminApi.markMessageRead(msg.id, !msg.read);
      toast.info(msg.read ? 'Marked as unread' : 'Marked as read');
      await onChanged();
    } catch (err) {
      toast.error(err.message || 'Action failed.');
    }
  };

  const handleDelete = async (msg) => {
    if (!window.confirm(`Delete message from "${msg.name}"?`)) return;
    try {
      await adminApi.deleteMessage(msg.id);
      toast.success('Message deleted!');
      await onChanged();
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-dark">Contact Inbox</h1>
        <p className="text-[14px] text-light">Private messages submitted through your portfolio Contact form.</p>
      </div>

      {messages.length === 0 ? (
        <div className="rounded-xl border border-divider/70 bg-white p-12 text-center shadow-card">
          <FaEnvelopeOpen className="mx-auto h-10 w-10 text-light/60" />
          <p className="mt-3 text-[15px] text-light">No messages received yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.article
                key={msg.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`rounded-xl border p-5 shadow-card ${
                  msg.read ? 'border-divider/70 bg-white' : 'border-secondary/40 bg-tint/45'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      {!msg.read && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                      <h3 className="text-[17px] font-bold text-dark">{msg.subject}</h3>
                    </div>
                    <p className="mt-0.5 text-[13px] text-light">
                      From <span className="font-semibold text-dark">{msg.name}</span> ({msg.email}) ·{' '}
                      {formatRelativeDateTime(msg.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => toggleRead(msg)} className="btn-outline py-1.5 text-[12px]">
                      <FaCheck className="h-3 w-3 text-secondary" />
                      {msg.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(msg)}
                      className="inline-flex items-center justify-center rounded-lg border border-primary/30 px-3 py-1.5 text-[12px] text-primary transition hover:bg-primary hover:text-white"
                    >
                      <FaTrash className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <p className="mt-4 rounded-lg bg-white/80 p-3.5 text-[14px] leading-relaxed text-dark whitespace-pre-line">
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
