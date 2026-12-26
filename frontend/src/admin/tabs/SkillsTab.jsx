import { useEffect, useMemo, useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaArrowDown, FaArrowUp, FaEdit, FaPlus, FaSearch, FaTrash } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';
import { getSkillIcon, SKILL_ICON_OPTIONS } from '../../utils/iconMap.js';
import AdminModal from '../components/AdminModal.jsx';

const skillValidationSchema = Yup.object({
  name: Yup.string().trim().min(2).max(60).required('Skill name is required'),
  category: Yup.string().trim().min(2).max(40).required('Category is required'),
  level: Yup.number().integer().min(1, 'Min 1%').max(100, 'Max 100%').required('Level is required'),
  icon: Yup.string().required('Choose an icon'),
  description: Yup.string().trim().max(260),
  order: Yup.number().integer().min(1, 'Min order is 1').max(999).required('Order is required'),
});

const emptySkill = {
  name: '',
  category: 'Frontend',
  level: 85,
  icon: 'FaReact',
  description: '',
  order: 1,
};

export default function SkillsTab({ skills, onChanged, searchQuery = '', openAddCount = 0, onAddConsumed }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    if (openAddCount > 0) {
      setEditing(null);
      setModalOpen(true);
      onAddConsumed?.();
    }
  }, [openAddCount, onAddConsumed]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(skills.map((s) => s.category)))], [skills]);

  const visibleSkills = useMemo(() => {
    const q = (search.trim() || searchQuery.trim()).toLowerCase();
    return skills.filter((s) => {
      const catOk = categoryFilter === 'All' || s.category === categoryFilter;
      const qOk = !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [skills, search, searchQuery, categoryFilter]);

  const handleMove = async (skill, delta) => {
    const targetOrder = skill.order + delta;
    if (targetOrder < 1 || targetOrder > skills.length) return;
    try {
      await adminApi.updateSkill(skill.id, {
        name: skill.name,
        category: skill.category,
        level: skill.level,
        icon: skill.icon || 'FaCode',
        description: skill.description || '',
        order: targetOrder,
      });
      await onChanged();
    } catch (err) {
      toast.error(err.message || 'Could not reorder skill.');
    }
  };

  const handleDelete = async (skill) => {
    if (!window.confirm(`Delete skill "${skill.name}"?`)) return;
    try {
      await adminApi.deleteSkill(skill.id);
      toast.success('Skill deleted!');
      await onChanged();
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-dark">Skills Manager</h1>
          <p className="text-[14px] text-light">Search, filter, reorder with arrows, or update skills on your portfolio.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="btn-primary rounded-lg py-2.5 text-[14px]"
        >
          <FaPlus className="h-3.5 w-3.5" /> Add New Skill
        </button>
      </div>

      {/* Quick Search & Category Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills..."
            className="input-field !pl-10 py-2 text-[14px]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                categoryFilter === cat ? 'bg-dark text-white' : 'bg-white text-dark border border-divider/70 hover:bg-tint'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence>
          {visibleSkills.map((skill) => {
            const Icon = getSkillIcon(skill.icon);
            return (
              <motion.div
                key={skill.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.16 }}
                className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-tint text-[20px] text-secondary">
                      <Icon />
                    </span>
                    <div>
                      <h3 className="text-[16px] font-bold text-dark">{skill.name}</h3>
                      <span className="text-[12px] text-light">
                        {skill.category} · Order #{skill.order}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-badge px-2.5 py-0.5 text-[12px] font-bold text-white">
                    {skill.level}%
                  </span>
                </div>
                {skill.description && <p className="mt-3 text-[13px] text-dark/80">{skill.description}</p>}
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-tint">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-secondary to-primary"
                    style={{ width: `${skill.level}%` }}
                  />
                </div>
                <div className="mt-4 flex items-center gap-1.5 border-t border-divider/60 pt-3">
                  <button
                    type="button"
                    onClick={() => handleMove(skill, -1)}
                    disabled={skill.order <= 1}
                    title="Move earlier"
                    className="rounded-lg border border-divider/80 p-2 text-dark transition hover:bg-tint disabled:opacity-35"
                  >
                    <FaArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(skill, 1)}
                    disabled={skill.order >= skills.length}
                    title="Move later"
                    className="rounded-lg border border-divider/80 p-2 text-dark transition hover:bg-tint disabled:opacity-35"
                  >
                    <FaArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(skill);
                      setModalOpen(true);
                    }}
                    className="btn-outline flex-1 justify-center py-1.5 text-[13px]"
                  >
                    <FaEdit className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(skill)}
                    aria-label={`Delete ${skill.name}`}
                    className="inline-flex items-center justify-center rounded-lg border border-primary/30 px-3 py-2 text-[13px] font-medium text-primary transition hover:bg-primary hover:text-white"
                  >
                    <FaTrash className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {visibleSkills.length === 0 && (
        <p className="rounded-xl bg-white p-8 text-center text-[14px] text-light shadow-card">
          No skills match your search/filter.
        </p>
      )}

      <AdminModal open={modalOpen} title={editing ? 'Edit Skill' : 'Add New Skill'} onClose={() => setModalOpen(false)}>
        <Formik
          enableReinitialize
          initialValues={
            editing
              ? {
                  name: editing.name,
                  category: editing.category,
                  level: editing.level,
                  icon: editing.icon || 'FaCode',
                  description: editing.description || '',
                  order: editing.order ?? 1,
                }
              : { ...emptySkill, order: skills.length + 1 }
          }
          validationSchema={skillValidationSchema}
          onSubmit={async (values, { setSubmitting }) => {
            try {
              const payload = { ...values, level: Number(values.level), order: Number(values.order) };
              if (editing) {
                await adminApi.updateSkill(editing.id, payload);
                toast.success('Skill updated!');
              } else {
                await adminApi.createSkill(payload);
                toast.success('Skill added!');
              }
              setModalOpen(false);
              await onChanged();
            } catch (err) {
              toast.error(err.message || 'Could not save skill.');
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ values, errors, touched, isSubmitting }) => {
            const PreviewIcon = getSkillIcon(values.icon);
            return (
              <Form className="space-y-4" noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-dark">Skill Name</label>
                    <Field name="name" className={`input-field ${errors.name && touched.name ? 'input-error' : ''}`} placeholder="e.g. TypeScript" />
                    <ErrorMessage name="name" component="p" className="mt-1 text-[12px] text-primary" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-dark">Category</label>
                    <Field name="category" className={`input-field ${errors.category && touched.category ? 'input-error' : ''}`} placeholder="Frontend / Backend / Database / Soft Skills" />
                    <ErrorMessage name="category" component="p" className="mt-1 text-[12px] text-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[13px] font-medium text-dark">Icon</label>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-tint text-[20px] text-secondary">
                        <PreviewIcon />
                      </span>
                      <Field as="select" name="icon" className="input-field">
                        {SKILL_ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </Field>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-dark">Display Order</label>
                    <Field name="order" type="number" min="1" className="input-field" />
                    <p className="mt-1 text-[11px] text-light">Auto-shifts others (no duplicates).</p>
                    <ErrorMessage name="order" component="p" className="mt-1 text-[12px] text-primary" />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[13px] font-medium text-dark">
                    <label>Proficiency Level</label>
                    <span className="font-bold text-secondary">{values.level}%</span>
                  </div>
                  <Field name="level" type="range" min="1" max="100" className="w-full accent-primary" />
                  <ErrorMessage name="level" component="p" className="mt-1 text-[12px] text-primary" />
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Short Description</label>
                  <Field name="description" as="textarea" rows="3" className="input-field resize-none" placeholder="Briefly describe how you use this skill..." />
                  <ErrorMessage name="description" component="p" className="mt-1 text-[12px] text-primary" />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSubmitting} className="btn-primary rounded-lg py-2 text-[14px]">
                    {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Skill'}
                  </button>
                </div>
              </Form>
            );
          }}
        </Formik>
      </AdminModal>
    </div>
  );
}
