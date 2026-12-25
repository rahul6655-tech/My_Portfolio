import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function RoleTypewriter({ roles }) {
  const list = Array.isArray(roles) && roles.length > 0 ? roles : ['Web Developer'];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (list.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % list.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [list.length]);

  return (
    <span className="inline-flex h-[1.3em] items-center overflow-hidden align-bottom text-primary">
      <AnimatePresence mode="wait">
        <motion.span
          key={list[index]}
          initial={{ y: 26, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -26, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block whitespace-nowrap"
        >
          {list[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
