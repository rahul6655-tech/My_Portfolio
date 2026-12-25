import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaArrowLeft, FaCheckCircle, FaExternalLinkAlt, FaGithub } from 'react-icons/fa';
import { publicApi } from '../services/api.js';
import PageTransition from '../components/PageTransition.jsx';

export default function WorkDetailPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    publicApi
      .getProject(id)
      .then((data) => {
        if (active) {
          setProject(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Project not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1152px] px-5 py-20 lg:px-[180px]">
        <div className="animate-pulse space-y-6">
          <div className="h-12 w-3/4 rounded bg-tint dark:bg-surfaceAlt" />
          <div className="h-80 rounded bg-tint dark:bg-surfaceAlt" />
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="mx-auto max-w-[1152px] px-5 py-24 text-center lg:px-[180px]">
        <h1 className="text-[28px] font-bold text-dark dark:text-white">Project not found</h1>
        <p className="mt-2 text-light">{error}</p>
        <Link to="/works" className="btn-primary mt-6 rounded-lg">
          <FaArrowLeft className="h-4 w-4" /> Back to Works
        </Link>
      </div>
    );
  }

  return (
    <PageTransition>
      <article className="mx-auto max-w-[1152px] px-5 pb-16 pt-8 sm:px-8 sm:pt-12 lg:px-[180px]">
        <Link
          to="/works"
          className="inline-flex items-center gap-2 text-[14px] font-medium text-secondary transition hover:text-primary"
        >
          <FaArrowLeft className="h-3.5 w-3.5" /> All works
        </Link>

        <h1 className="mt-6 max-w-[650px] text-[30px] font-black leading-[1.28] text-dark dark:text-white sm:text-[38px]">
          {project.headline || project.title}
        </h1>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <span className="inline-flex h-[26px] items-center rounded-full bg-primary px-3.5 text-[16px] font-black text-white">
            {project.year}
          </span>
          <span className="text-[18px] text-dark dark:text-slate-300">
            {project.detailCategory || project.category}
          </span>
        </div>

        {project.techStack && (
          <div className="mt-4 flex flex-wrap gap-2">
            {project.techStack.split(',').map((tech) => (
              <span
                key={tech.trim()}
                className="rounded-full bg-tint px-3 py-1 text-[13px] font-medium text-badge dark:bg-surfaceAlt dark:text-secondary"
              >
                {tech.trim()}
              </span>
            ))}
          </div>
        )}

        <p className="mt-6 text-[16px] leading-[1.7] text-dark/90 dark:text-slate-300">{project.summary}</p>

        {(project.liveUrl || project.repoUrl) && (
          <div className="mt-6 flex flex-wrap gap-3">
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="btn-dark text-[14px]">
                <FaExternalLinkAlt className="h-3.5 w-3.5" /> Live Preview
              </a>
            )}
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" className="btn-outline">
                <FaGithub className="h-4 w-4" /> Source Code
              </a>
            )}
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mt-8 overflow-hidden rounded-2xl bg-tint shadow-soft dark:bg-surface"
        >
          <img
            src={project.thumbnailUrl}
            alt={project.title}
            onError={(e) => {
              e.currentTarget.src = '/images/dashboard.jpg';
            }}
            className="max-h-[460px] w-full object-cover"
          />
        </motion.div>

        {Array.isArray(project.highlights) && project.highlights.length > 0 && (
          <section className="mt-10 rounded-2xl border border-divider/70 bg-tint/50 p-6 dark:border-white/10 dark:bg-surface">
            <h2 className="text-[20px] font-bold text-dark dark:text-white">Key Features &amp; Contributions</h2>
            <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-dark/90 dark:text-slate-300">
              {project.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <FaCheckCircle className="mt-1 h-4 w-4 shrink-0 text-secondary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {Array.isArray(project.contentBlocks) && project.contentBlocks.length > 0 && (
          <div className="mt-12 space-y-10">
            {project.contentBlocks.map((block, idx) => (
              <motion.section
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4 }}
              >
                {block.heading && (
                  <h2 className="text-[26px] font-bold text-dark dark:text-white sm:text-[30px]">
                    {block.heading}
                  </h2>
                )}
                {block.subheading && (
                  <h3 className="mt-1 text-[19px] font-medium text-secondary sm:text-[22px]">
                    {block.subheading}
                  </h3>
                )}
                {block.body && (
                  <p className="mt-4 text-[16px] leading-[1.7] text-dark/90 dark:text-slate-300">{block.body}</p>
                )}
                {block.imageUrl && (
                  <div className="mt-6 overflow-hidden rounded-2xl bg-tint shadow-card dark:bg-surface">
                    <img
                      src={block.imageUrl}
                      alt={block.heading || project.title}
                      className="max-h-[460px] w-full object-cover"
                    />
                  </div>
                )}
              </motion.section>
            ))}
          </div>
        )}
      </article>
    </PageTransition>
  );
}
