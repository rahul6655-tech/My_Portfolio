import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function RoleTypewriter({ roles }) {
  const list = Array.isArray(roles) && roles.filter(Boolean).length > 0 ? roles.filter(Boolean) : [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [list.length]);

  useEffect(() => {
    if (list.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % list.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [list.length]);

  if (list.length === 0) return null;

  return (
    <span className="inline-flex min-h-[1.35em] max-w-full items-center justify-center overflow-hidden align-bottom text-primary lg:justify-start">
      <AnimatePresence mode="wait">
        <motion.span
          key={list[index % list.length]}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block break-words text-center leading-snug lg:text-left"
        >
          {list[index % list.length]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
