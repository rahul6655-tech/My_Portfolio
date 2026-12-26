import { useEffect, useMemo, useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaArrowDown, FaArrowUp, FaEdit, FaGraduationCap, FaPlus, FaTrash } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';
import AdminModal from '../components/AdminModal.jsx';

const educationSchema = Yup.object({
  degree: Yup.string().trim().min(2).max(160).required('Degree or course is required'),
  institution: Yup.string().trim().min(2).max(160).required('Institution is required'),
  yearOrStatus: Yup.string().trim().min(2).max(80).required('Year or status is required'),
  order: Yup.number().integer().min(1, 'Min order is 1').max(999).required('Order is required'),
});

export default function EducationTab({ education, onChanged, searchQuery = '', openAddCount = 0, onAddConsumed }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    if (openAddCount > 0) {
      setEditing(null);
      setModalOpen(true);
      onAddConsumed?.();
    }
  }, [openAddCount, onAddConsumed]);

  const visibleEducation = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return education;
    return education.filter(
      (edu) =>
        edu.degree?.toLowerCase().includes(q) ||
        edu.institution?.toLowerCase().includes(q) ||
        edu.yearOrStatus?.toLowerCase().includes(q),
    );
  }, [education, searchQuery]);

  const handleMove = async (edu, delta) => {
    const targetOrder = edu.order + delta;
    if (targetOrder < 1 || targetOrder > education.length) return;
    try {
      await adminApi.updateEducation(edu.id, {
        degree: edu.degree,
        institution: edu.institution,
        yearOrStatus: edu.yearOrStatus,
        order: targetOrder,
      });
      await onChanged();
    } catch (err) {
      toast.error(err.message || 'Could not reorder education.');
    }
  };

  const handleDelete = async (edu) => {
    if (!window.confirm(`Delete "${edu.degree}"?`)) return;
    try {
      await adminApi.deleteEducation(edu.id);
      toast.success('Education entry deleted!');
      await onChanged();
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-dark">Education</h1>
          <p className="text-[14px] text-light">Manage your degrees, diploma, and schooling timeline.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="btn-primary rounded-lg py-2.5 text-[14px]"
        >
          <FaPlus className="h-3.5 w-3.5" /> Add Education
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AnimatePresence>
          {visibleEducation.map((edu) => (
            <motion.div
              key={edu.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.16 }}
              className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                  <FaGraduationCap />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-block rounded-full bg-badge px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {edu.yearOrStatus}
                    </span>
                    <span className="rounded-full bg-tint px-2 py-0.5 text-[11px] font-semibold text-dark">
                      Order #{edu.order}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[16px] font-bold text-dark">{edu.degree}</h3>
                  <p className="mt-1 text-[13px] text-light">{edu.institution}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-1.5 border-t border-divider/60 pt-3">
                <button
                  type="button"
                  onClick={() => handleMove(edu, -1)}
                  disabled={edu.order <= 1}
                  title="Move earlier"
                  className="rounded-lg border border-divider/80 p-2 text-dark transition hover:bg-tint disabled:opacity-35"
                >
                  <FaArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(edu, 1)}
                  disabled={edu.order >= education.length}
                  title="Move later"
                  className="rounded-lg border border-divider/80 p-2 text-dark transition hover:bg-tint disabled:opacity-35"
                >
                  <FaArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(edu);
                    setModalOpen(true);
                  }}
                  className="btn-outline flex-1 justify-center py-1.5 text-[13px]"
                >
                  <FaEdit className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(edu)}
                  className="inline-flex items-center justify-center rounded-lg border border-primary/30 px-3 py-1.5 text-[13px] text-primary transition hover:bg-primary hover:text-white"
                >
                  <FaTrash className="h-3 w-3" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AdminModal open={modalOpen} title={editing ? 'Edit Education' : 'Add Education'} onClose={() => setModalOpen(false)}>
        <Formik
          enableReinitialize
          initialValues={
            editing
              ? {
                  degree: editing.degree,
                  institution: editing.institution,
                  yearOrStatus: editing.yearOrStatus,
                  order: editing.order ?? 1,
                }
              : { degree: '', institution: '', yearOrStatus: '', order: education.length + 1 }
          }
          validationSchema={educationSchema}
          onSubmit={async (values, { setSubmitting }) => {
            try {
              const payload = { ...values, order: Number(values.order) };
              if (editing) {
                await adminApi.updateEducation(editing.id, payload);
                toast.success('Education updated!');
              } else {
                await adminApi.createEducation(payload);
                toast.success('Education added!');
              }
              setModalOpen(false);
              await onChanged();
            } catch (err) {
              toast.error(err.message || 'Could not save education.');
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ errors, touched, isSubmitting }) => (
            <Form className="space-y-4" noValidate>
              <div>
                <label className="mb-1 block text-[13px] font-medium text-dark">Degree / Certificate</label>
                <Field name="degree" className={`input-field ${errors.degree && touched.degree ? 'input-error' : ''}`} placeholder="B.E. – Computer Engineering" />
                <ErrorMessage name="degree" component="p" className="mt-1 text-[12px] text-primary" />
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-medium text-dark">Institution</label>
                <Field name="institution" className={`input-field ${errors.institution && touched.institution ? 'input-error' : ''}`} placeholder="Prime Institute of Engineering and Technology" />
                <ErrorMessage name="institution" component="p" className="mt-1 text-[12px] text-primary" />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Year or Status</label>
                  <Field name="yearOrStatus" className={`input-field ${errors.yearOrStatus && touched.yearOrStatus ? 'input-error' : ''}`} placeholder="2024 or Currently Pursuing" />
                  <ErrorMessage name="yearOrStatus" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Order</label>
                  <Field name="order" type="number" min="1" className="input-field" />
                  <p className="mt-1 text-[11px] text-light">Auto-shifts others (no duplicates).</p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary rounded-lg py-2 text-[14px]">
                  {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Add Education'}
                </button>
              </div>
            </Form>
          )}
        </Formik>
      </AdminModal>
    </div>
  );
}
