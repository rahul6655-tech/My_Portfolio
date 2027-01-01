import { AnimatePresence, motion } from 'framer-motion';
import { FaTimes } from 'react-icons/fa';
import { useModalLock } from '../../hooks/useModalLock.js';

export default function AdminModal({ open, title, onClose, maxWidth = 'max-w-xl', children }) {
  useModalLock(open, onClose);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative max-h-[90dvh] w-full ${maxWidth} overflow-y-auto thin-scroll rounded-2xl bg-white p-5 shadow-2xl sm:p-7`}
          >
            <div className="mb-5 flex items-center justify-between border-b border-divider/70 pb-4">
              <h2 className="text-[20px] font-bold text-dark">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-2 text-light transition hover:bg-tint hover:text-dark active:scale-95"
              >
                <FaTimes className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
