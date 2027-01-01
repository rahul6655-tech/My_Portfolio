import { useEffect, useMemo, useState } from 'react';
import { Formik, Form, Field, ErrorMessage, FieldArray } from 'formik';
import * as Yup from 'yup';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaArrowDown, FaArrowUp, FaEdit, FaPlus, FaStar, FaTrash } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';
import AdminModal from '../components/AdminModal.jsx';
import ImageField from '../components/ImageField.jsx';

const projectValidationSchema = Yup.object({
  title: Yup.string().trim().min(2).max(100).required('Project title is required'),
  headline: Yup.string().trim().max(160),
  year: Yup.string().trim().matches(/^\d{4}$/, 'Enter a 4-digit year').required('Year is required'),
  category: Yup.string().trim().min(2).max(60).required('Category is required'),
  detailCategory: Yup.string().trim().max(100),
  techStack: Yup.string().trim().max(180),
  architectureFlow: Yup.string().trim().max(260),
  summary: Yup.string().trim().min(10).max(500).required('Summary is required'),
  thumbnailUrl: Yup.string().trim().required('Thumbnail image is required'),
  featured: Yup.boolean(),
  order: Yup.number().integer().min(1, 'Min order is 1').max(999).required('Order is required'),
  liveUrl: Yup.string().trim().url('Enter a valid URL (https://...)').nullable().transform((v) => v || ''),
  repoUrl: Yup.string().trim().url('Enter a valid URL (https://...)').nullable().transform((v) => v || ''),
});

export default function ProjectsTab({ projects, onChanged, searchQuery = '', openAddCount = 0, onAddConsumed }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [localProjects, setLocalProjects] = useState(projects);

  useEffect(() => {
    setLocalProjects(projects);
  }, [projects]);

  useEffect(() => {
    if (openAddCount > 0) {
      setEditing(null);
      setModalOpen(true);
      onAddConsumed?.();
    }
  }, [openAddCount, onAddConsumed]);

  const visibleProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return localProjects;
    return localProjects.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.techStack?.toLowerCase().includes(q) ||
        p.year?.includes(q),
    );
  }, [localProjects, searchQuery]);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (project) => {
    setEditing(project);
    setModalOpen(true);
  };

  const handleMove = async (project, delta) => {
    const targetOrder = project.order + delta;
    if (targetOrder < 1 || targetOrder > localProjects.length) return;
    const prev = localProjects;
    // Optimistic reorder
    const next = [...localProjects];
    const fromIdx = next.findIndex((p) => p.id === project.id);
    if (fromIdx !== -1) {
      const [moved] = next.splice(fromIdx, 1);
      next.splice(Math.max(0, Math.min(next.length, targetOrder - 1)), 0, moved);
      setLocalProjects(next.map((p, i) => ({ ...p, order: i + 1 })));
    }
    try {
      await adminApi.updateProject(project.id, {
        title: project.title,
        headline: project.headline || '',
        year: project.year,
        category: project.category,
        detailCategory: project.detailCategory || '',
        techStack: project.techStack || '',
        architectureFlow: project.architectureFlow || '',
        summary: project.summary,
        highlights: project.highlights || [],
        thumbnailUrl: project.thumbnailUrl,
        featured: Boolean(project.featured),
        order: targetOrder,
        liveUrl: project.liveUrl || '',
        repoUrl: project.repoUrl || '',
        contentBlocks: project.contentBlocks || [],
      });
      await onChanged();
    } catch (err) {
      setLocalProjects(prev);
      toast.error(err.message || 'Could not reorder project.');
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete project "${project.title}"?`)) return;
    const prev = localProjects;
    setLocalProjects((curr) => curr.filter((p) => p.id !== project.id));
    try {
      await adminApi.deleteProject(project.id);
      toast.success('Project deleted!');
      await onChanged();
    } catch (err) {
      setLocalProjects(prev);
      toast.error(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-dark">Projects Manager</h1>
          <p className="text-[14px] text-light">Create, edit, upload images, or feature portfolio works.</p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary rounded-lg py-2.5 text-[14px]">
          <FaPlus className="h-3.5 w-3.5" /> Add New Project
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AnimatePresence>
          {visibleProjects.map((project) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-md sm:flex-row"
            >
              <div className="aspect-[16/10] w-full shrink-0 bg-tint sm:w-44">
                <img src={project.thumbnailUrl} alt={project.title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[17px] font-bold text-dark">{project.title}</h3>
                    {project.featured && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                        <FaStar className="h-2.5 w-2.5" /> Featured
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="rounded-full bg-badge px-2 py-0.5 font-bold text-white">{project.year}</span>
                    <span className="rounded-full bg-tint px-2 py-0.5 font-semibold text-dark">Order #{project.order}</span>
                    <span className="text-light">{project.category}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13px] text-dark/80">{project.summary}</p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 border-t border-divider/60 pt-3">
                  <button
                    type="button"
                    onClick={() => handleMove(project, -1)}
                    disabled={project.order <= 1}
                    title="Move earlier"
                    className="rounded-lg border border-divider/80 p-2 text-dark transition hover:bg-tint disabled:opacity-35"
                  >
                    <FaArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(project, 1)}
                    disabled={project.order >= projects.length}
                    title="Move later"
                    className="rounded-lg border border-divider/80 p-2 text-dark transition hover:bg-tint disabled:opacity-35"
                  >
                    <FaArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(project)}
                    className="btn-outline flex-1 justify-center py-1.5 text-[13px]"
                  >
                    <FaEdit className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(project)}
                    className="inline-flex items-center justify-center rounded-lg border border-primary/30 px-3 py-1.5 text-[13px] text-primary transition hover:bg-primary hover:text-white"
                  >
                    <FaTrash className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {visibleProjects.length === 0 && (
        <div className="rounded-2xl bg-white p-10 text-center text-[14px] text-slate-400 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          No projects match your search.
        </div>
      )}

      <AdminModal
        open={modalOpen}
        title={editing ? 'Edit Project' : 'Add New Project'}
        maxWidth="max-w-2xl"
        onClose={() => setModalOpen(false)}
      >
        <Formik
          enableReinitialize
          initialValues={
            editing
              ? {
                  title: editing.title,
                  headline: editing.headline || '',
                  year: editing.year,
                  category: editing.category,
                  detailCategory: editing.detailCategory || '',
                  techStack: editing.techStack || '',
                  architectureFlow: editing.architectureFlow || '',
                  summary: editing.summary,
                  highlights: editing.highlights || [],
                  thumbnailUrl: editing.thumbnailUrl,
                  featured: Boolean(editing.featured),
                  order: editing.order ?? 1,
                  liveUrl: editing.liveUrl || '',
                  repoUrl: editing.repoUrl || '',
                  contentBlocks: editing.contentBlocks || [],
                }
              : {
                  title: '',
                  headline: '',
                  year: String(new Date().getFullYear()),
                  category: '',
                  detailCategory: '',
                  techStack: '',
                  architectureFlow: '',
                  summary: '',
                  highlights: [],
                  thumbnailUrl: '',
                  featured: true,
                  order: projects.length + 1,
                  liveUrl: '',
                  repoUrl: '',
                  contentBlocks: [],
                }
          }
          validationSchema={projectValidationSchema}
          onSubmit={async (values, { setSubmitting }) => {
            try {
              const payload = { ...values, order: Number(values.order) };
              if (editing) {
                await adminApi.updateProject(editing.id, payload);
                toast.success('Project updated!');
              } else {
                await adminApi.createProject(payload);
                toast.success('Project added!');
              }
              setModalOpen(false);
              await onChanged();
            } catch (err) {
              toast.error(err.message || 'Could not save project.');
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ values, errors, touched, setFieldValue, isSubmitting }) => (
            <Form className="space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[13px] font-medium text-dark">Project Title</label>
                  <Field name="title" className={`input-field ${errors.title && touched.title ? 'input-error' : ''}`} />
                  <ErrorMessage name="title" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Year</label>
                  <Field name="year" className={`input-field ${errors.year && touched.year ? 'input-error' : ''}`} />
                  <ErrorMessage name="year" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-dark">Detail Page Headline</label>
                <Field name="headline" className="input-field" placeholder="Optional longer headline for detail page" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Category Badge</label>
                  <Field name="category" placeholder="Dashboard" className={`input-field ${errors.category && touched.category ? 'input-error' : ''}`} />
                  <ErrorMessage name="category" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Detail Category</label>
                  <Field name="detailCategory" placeholder="Dashboard, UX Design" className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Display Order</label>
                  <Field name="order" type="number" min="1" className="input-field" />
                  <p className="mt-1 text-[11px] text-light">Auto-shifts others (no duplicates).</p>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-dark">Tech Stack (comma-separated)</label>
                <Field name="techStack" placeholder="React.js, HTML, CSS, JavaScript" className="input-field" />
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-dark">Architecture Flow (Optional)</label>
                <Field
                  name="architectureFlow"
                  placeholder="React + Vite → Express.js REST API → MongoDB (Mongoose)"
                  className="input-field font-mono text-[13px]"
                />
                <p className="mt-1 text-[11px] text-light">Separate steps with &rarr; (or -&gt; or |) to render a pipeline diagram.</p>
                <ErrorMessage name="architectureFlow" component="p" className="mt-1 text-[12px] text-primary" />
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-dark">Summary</label>
                <Field name="summary" as="textarea" rows="3" className={`input-field resize-none ${errors.summary && touched.summary ? 'input-error' : ''}`} />
                <ErrorMessage name="summary" component="p" className="mt-1 text-[12px] text-primary" />
              </div>

              <div className="rounded-xl border border-divider/80 p-4">
                <FieldArray name="highlights">
                  {({ push, remove }) => (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-bold text-dark">Key Highlights (Bullet List)</span>
                        <button
                          type="button"
                          onClick={() => push('')}
                          className="text-[13px] font-medium text-secondary hover:underline"
                        >
                          + Add Highlight
                        </button>
                      </div>
                      {(values.highlights || []).map((_, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Field
                            name={`highlights.${idx}`}
                            placeholder="Key feature or contribution..."
                            className="input-field py-2 text-[13px]"
                          />
                          <button
                            type="button"
                            onClick={() => remove(idx)}
                            className="shrink-0 rounded-lg px-2 py-2 text-[12px] font-medium text-primary hover:bg-primary/10"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </FieldArray>
              </div>

              <ImageField
                label="Thumbnail Image"
                value={values.thumbnailUrl}
                onChange={(url) => setFieldValue('thumbnailUrl', url)}
                error={touched.thumbnailUrl ? errors.thumbnailUrl : null}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Live Demo URL</label>
                  <Field name="liveUrl" placeholder="https://..." className={`input-field ${errors.liveUrl && touched.liveUrl ? 'input-error' : ''}`} />
                  <ErrorMessage name="liveUrl" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">GitHub Repo URL</label>
                  <Field name="repoUrl" placeholder="https://github.com/..." className={`input-field ${errors.repoUrl && touched.repoUrl ? 'input-error' : ''}`} />
                  <ErrorMessage name="repoUrl" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-lg bg-tint/60 px-3.5 py-2.5 text-[14px] font-medium text-dark">
                <Field type="checkbox" name="featured" className="h-4 w-4 accent-primary" />
                Show in Featured Works on Home page
              </label>

              {/* Dynamic Case Study Content Blocks */}
              <div className="rounded-xl border border-divider/80 p-4">
                <FieldArray name="contentBlocks">
                  {({ push, remove }) => (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-bold text-dark">Case Study Sections</span>
                        <button
                          type="button"
                          onClick={() => push({ heading: '', subheading: '', body: '', imageUrl: '' })}
                          className="text-[13px] font-medium text-secondary hover:underline"
                        >
                          + Add Section
                        </button>
                      </div>
                      {values.contentBlocks.map((block, idx) => (
                        <div key={idx} className="space-y-2.5 rounded-lg bg-tint/40 p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[12px] font-semibold text-light">Section {idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => remove(idx)}
                              className="text-[12px] font-medium text-primary hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <Field name={`contentBlocks.${idx}.heading`} placeholder="Heading" className="input-field py-2 text-[13px]" />
                            <Field name={`contentBlocks.${idx}.subheading`} placeholder="Subheading" className="input-field py-2 text-[13px]" />
                          </div>
                          <Field
                            name={`contentBlocks.${idx}.body`}
                            as="textarea"
                            rows="2"
                            placeholder="Section prose..."
                            className="input-field resize-none py-2 text-[13px]"
                          />
                          <Field
                            name={`contentBlocks.${idx}.imageUrl`}
                            placeholder="Optional image URL (/uploads/... or https://...)"
                            className="input-field py-2 text-[13px]"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </FieldArray>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary rounded-lg py-2 text-[14px]">
                  {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </Form>
          )}
        </Formik>
      </AdminModal>
    </div>
  );
}
