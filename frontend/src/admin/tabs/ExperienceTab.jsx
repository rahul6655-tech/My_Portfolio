import { useEffect, useMemo, useState } from 'react';
import { Formik, Form, Field, ErrorMessage, FieldArray } from 'formik';
import * as Yup from 'yup';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaArrowDown, FaArrowUp, FaBriefcase, FaEdit, FaPlus, FaTrash } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';
import AdminModal from '../components/AdminModal.jsx';

const experienceSchema = Yup.object({
  role: Yup.string().trim().min(2).max(100).required('Role is required'),
  company: Yup.string().trim().min(2).max(140).required('Company is required'),
  duration: Yup.string().trim().min(1).max(60).required('Duration is required'),
  period: Yup.string().trim().min(2).max(60).required('Period is required'),
  order: Yup.number().integer().min(1, 'Min order is 1').max(999).required('Order is required'),
});

export default function ExperienceTab({ experiences, onChanged, searchQuery = '', openAddCount = 0, onAddConsumed }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    if (openAddCount > 0) {
      setEditing(null);
      setModalOpen(true);
      onAddConsumed?.();
    }
  }, [openAddCount, onAddConsumed]);

  const visibleExperiences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return experiences;
    return experiences.filter(
      (exp) =>
        exp.role?.toLowerCase().includes(q) ||
        exp.company?.toLowerCase().includes(q) ||
        exp.period?.toLowerCase().includes(q),
    );
  }, [experiences, searchQuery]);

  const handleMove = async (exp, delta) => {
    const targetOrder = exp.order + delta;
    if (targetOrder < 1 || targetOrder > experiences.length) return;
    try {
      await adminApi.updateExperience(exp.id, {
        role: exp.role,
        company: exp.company,
        duration: exp.duration,
        period: exp.period,
        order: targetOrder,
        highlights: exp.highlights || [],
      });
      await onChanged();
    } catch (err) {
      toast.error(err.message || 'Could not reorder experience.');
    }
  };

  const handleDelete = async (exp) => {
    if (!window.confirm(`Delete experience "${exp.role} at ${exp.company}"?`)) return;
    try {
      await adminApi.deleteExperience(exp.id);
      toast.success('Experience deleted!');
      await onChanged();
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-dark">Work Experience</h1>
          <p className="text-[14px] text-light">Manage internships and job history displayed on your Home page.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="btn-primary rounded-lg py-2.5 text-[14px]"
        >
          <FaPlus className="h-3.5 w-3.5" /> Add Experience
        </button>
      </div>

      <div className="space-y-4">
        <AnimatePresence>
          {visibleExperiences.map((exp) => (
            <motion.div
              key={exp.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
              className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-badge text-white">
                    <FaBriefcase />
                  </span>
                  <div>
                    <h3 className="text-[18px] font-bold text-dark">{exp.role}</h3>
                    <p className="text-[14px] font-semibold text-secondary">{exp.company}</p>
                    <p className="text-[12px] text-light">
                      {exp.duration} · {exp.period} · Order #{exp.order}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMove(exp, -1)}
                    disabled={exp.order <= 1}
                    title="Move earlier"
                    className="rounded-lg border border-divider/80 p-2 text-dark transition hover:bg-tint disabled:opacity-35"
                  >
                    <FaArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(exp, 1)}
                    disabled={exp.order >= experiences.length}
                    title="Move later"
                    className="rounded-lg border border-divider/80 p-2 text-dark transition hover:bg-tint disabled:opacity-35"
                  >
                    <FaArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(exp);
                      setModalOpen(true);
                    }}
                    className="btn-outline py-1.5 text-[13px]"
                  >
                    <FaEdit className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(exp)}
                    className="inline-flex items-center justify-center rounded-lg border border-primary/30 px-3 py-1.5 text-[13px] text-primary transition hover:bg-primary hover:text-white"
                  >
                    <FaTrash className="h-3 w-3" />
                  </button>
                </div>
              </div>
              {(exp.highlights || []).length > 0 && (
                <ul className="mt-4 list-disc space-y-1 pl-5 text-[13px] text-dark/85">
                  {exp.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AdminModal
        open={modalOpen}
        title={editing ? 'Edit Work Experience' : 'Add Work Experience'}
        maxWidth="max-w-2xl"
        onClose={() => setModalOpen(false)}
      >
        <Formik
          enableReinitialize
          initialValues={
            editing
              ? {
                  role: editing.role,
                  company: editing.company,
                  duration: editing.duration,
                  period: editing.period,
                  order: editing.order ?? 1,
                  highlights: editing.highlights?.length ? editing.highlights : [''],
                }
              : {
                  role: '',
                  company: '',
                  duration: '',
                  period: '',
                  order: experiences.length + 1,
                  highlights: [''],
                }
          }
          validationSchema={experienceSchema}
          onSubmit={async (values, { setSubmitting }) => {
            try {
              const payload = {
                ...values,
                order: Number(values.order),
                highlights: (values.highlights || []).map((s) => s.trim()).filter(Boolean),
              };
              if (editing) {
                await adminApi.updateExperience(editing.id, payload);
                toast.success('Experience updated!');
              } else {
                await adminApi.createExperience(payload);
                toast.success('Experience added!');
              }
              setModalOpen(false);
              await onChanged();
            } catch (err) {
              toast.error(err.message || 'Could not save experience.');
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ values, errors, touched, isSubmitting }) => (
            <Form className="space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Role</label>
                  <Field name="role" placeholder="React.js Intern" className={`input-field ${errors.role && touched.role ? 'input-error' : ''}`} />
                  <ErrorMessage name="role" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Company</label>
                  <Field name="company" placeholder="INFOLABZ IT SERVICES PVT. LTD" className={`input-field ${errors.company && touched.company ? 'input-error' : ''}`} />
                  <ErrorMessage name="company" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Duration</label>
                  <Field name="duration" placeholder="3 Weeks" className={`input-field ${errors.duration && touched.duration ? 'input-error' : ''}`} />
                  <ErrorMessage name="duration" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Period</label>
                  <Field name="period" placeholder="July 2026" className={`input-field ${errors.period && touched.period ? 'input-error' : ''}`} />
                  <ErrorMessage name="period" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Order</label>
                  <Field name="order" type="number" min="1" className="input-field" />
                  <p className="mt-1 text-[11px] text-light">Auto-shifts others (no duplicates).</p>
                </div>
              </div>

              <div className="rounded-xl border border-divider/80 p-4">
                <FieldArray name="highlights">
                  {({ push, remove }) => (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-bold text-dark">Key Responsibilities &amp; Highlights</span>
                        <button
                          type="button"
                          onClick={() => push('')}
                          className="text-[13px] font-medium text-secondary hover:underline"
                        >
                          + Add Bullet
                        </button>
                      </div>
                      {values.highlights.map((_, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Field
                            name={`highlights.${idx}`}
                            placeholder="Describe what you built or learned..."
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

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary rounded-lg py-2 text-[14px]">
                  {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Experience'}
                </button>
              </div>
            </Form>
          )}
        </Formik>
      </AdminModal>
    </div>
  );
}
