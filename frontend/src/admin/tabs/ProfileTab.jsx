import { useEffect, useState } from 'react';
import { Formik, Form, Field, ErrorMessage, FieldArray } from 'formik';
import * as Yup from 'yup';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  FaAddressCard,
  FaIdBadge,
  FaLayerGroup,
  FaPalette,
  FaPlus,
  FaSave,
  FaShareAlt,
  FaTrash,
  FaUser,
} from 'react-icons/fa';
import { adminApi } from '../../services/api.js';
import {
  DEFAULT_ENGINEERING_PILLARS,
  DEFAULT_HIGHLIGHTS_STRIP,
  DEFAULT_SERVICES,
  DEFAULT_WORKFLOW_STEPS,
  resolveProfileArray,
} from '../../utils/portfolioDefaults.js';
import BrandLogo from '../../components/BrandLogo.jsx';
import ImageField from '../components/ImageField.jsx';
import ResumeField from '../components/ResumeField.jsx';

const profileValidationSchema = Yup.object({
  name: Yup.string().trim().min(2).max(60).required('Name is required'),
  greeting: Yup.string().trim().min(2).max(80).required('Greeting is required'),
  role: Yup.string().trim().min(2).max(80).required('Role is required'),
  bio: Yup.string().trim().min(10).max(800).required('Hero bio is required'),
  aboutHeadline: Yup.string().trim().max(260),
  aboutText: Yup.string().trim().max(1200),
  phone: Yup.string().trim().max(30),
  email: Yup.string().trim().email('Enter a valid email').nullable().transform((v) => v || ''),
  address: Yup.string().trim().max(200),
  avatarUrl: Yup.string().trim().max(500),
  logoUrl: Yup.string().trim().max(500),
  brandInitials: Yup.string().trim().max(4),
  resumeUrl: Yup.string().trim(),
  copyrightText: Yup.string().trim().max(140),
  availabilityText: Yup.string().trim().max(60),
  projectsPerPage: Yup.number().integer().min(1, 'Min 1').max(24, 'Max 24').required('Required'),
  contactIntro: Yup.string().trim().max(320),
  ctaEyebrow: Yup.string().trim().max(50),
  ctaTitle: Yup.string().trim().max(120),
  ctaSubtitle: Yup.string().trim().max(260),
  ctaButtonText: Yup.string().trim().max(40),
});

const SUB_TABS = [
  {
    id: 'hero',
    label: 'Hero & Photo',
    Icon: FaIdBadge,
    fields: ['name', 'greeting', 'role', 'bio', 'avatarUrl', 'availabilityText'],
  },
  { id: 'about', label: 'About & Pillars', Icon: FaUser, fields: ['aboutHeadline', 'aboutText', 'engineeringPillars'] },
  {
    id: 'delivery',
    label: 'Services & Workflow',
    Icon: FaLayerGroup,
    fields: ['services', 'workflowSteps'],
  },
  {
    id: 'contact',
    label: 'Contact, Resume & CTA',
    Icon: FaAddressCard,
    fields: ['phone', 'email', 'address', 'contactIntro', 'ctaEyebrow', 'ctaTitle', 'ctaSubtitle', 'ctaButtonText'],
  },
  { id: 'social', label: 'Social & Footer', Icon: FaShareAlt, fields: ['socials', 'copyrightText'] },
  {
    id: 'brand',
    label: 'Brand & Sections',
    Icon: FaPalette,
    fields: ['brandInitials', 'logoUrl', 'projectsPerPage', 'sections'],
  },
];

const SECTION_ITEMS = [
  { key: 'highlights', label: 'Hero Highlights Strip', desc: 'Compact check-icon proof pills displayed under the hero.' },
  { key: 'about', label: 'About, Pillars & Stats', desc: 'Headline, bio, 4 engineering pillars, facts, and stat counters.' },
  { key: 'projects', label: 'Projects Section', desc: 'Paginated "Projects I\'ve built" showcase & Works link.' },
  { key: 'experience', label: 'Work Experience Timeline', desc: 'Internships and job history.' },
  { key: 'education', label: 'Education Timeline', desc: 'Degrees, diploma, and college details.' },
  { key: 'skills', label: 'Skills & Technologies (2×2 Grid)', desc: 'Grouped category cards with scannable skill tiles.' },
  { key: 'services', label: 'What I Build & Deliver', desc: '2×2 service cards with deliverables and contact links.' },
  { key: 'workflow', label: 'Engineering Workflow', desc: '5-step connected timeline from discovery to launch.' },
  { key: 'cta', label: 'Bottom Contact Banner', desc: 'Dark call-to-action card above the footer.' },
];

export default function ProfileTab({ profile, onChanged, initialSubTab = 'hero' }) {
  const [subTab, setSubTab] = useState(initialSubTab);

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-[#1A2138] sm:text-[24px]">Site &amp; Profile Settings</h1>
        <p className="text-[13.5px] text-slate-500">
          Every headline, chip, social link, logo, section toggle, and pagination count is controlled here.
        </p>
      </div>

      <Formik
        enableReinitialize
        initialValues={{
          name: profile?.name || '',
          greeting: profile?.greeting || '',
          role: profile?.role || '',
          bio: profile?.bio || '',
          aboutHeadline: profile?.aboutHeadline || '',
          aboutText: profile?.aboutText || '',
          phone: profile?.phone || '',
          email: profile?.email || '',
          address: profile?.address || '',
          avatarUrl: profile?.avatarUrl || '',
          logoUrl: profile?.logoUrl || '',
          brandInitials: profile?.brandInitials || '',
          resumeUrl: profile?.resumeUrl || '/api/public/resume',
          copyrightText: profile?.copyrightText || '',
          availabilityEnabled: profile?.availabilityEnabled !== false,
          availabilityText: profile?.availabilityText || 'Open to Opportunities',
          typedRoles: Array.isArray(profile?.typedRoles) && profile.typedRoles.length > 0 ? profile.typedRoles : [''],
          heroChips: Array.isArray(profile?.heroChips) ? profile.heroChips.slice(0, 3) : [],
          highlightsStrip: resolveProfileArray(profile?.highlightsStrip, DEFAULT_HIGHLIGHTS_STRIP),
          engineeringPillars: resolveProfileArray(profile?.engineeringPillars, DEFAULT_ENGINEERING_PILLARS).map((p) => ({
            title: p?.title || '',
            description: p?.description || '',
            accent: ['teal', 'coral', 'indigo', 'emerald'].includes(p?.accent) ? p.accent : 'teal',
          })),
          services: resolveProfileArray(profile?.services, DEFAULT_SERVICES).map((s) => ({
            title: s?.title || '',
            tag: s?.tag || '',
            target: s?.target || '',
            description: s?.description || '',
            deliverablesText: Array.isArray(s?.deliverables) ? s.deliverables.join(', ') : '',
          })),
          workflowSteps: resolveProfileArray(profile?.workflowSteps, DEFAULT_WORKFLOW_STEPS).map((w) => ({
            title: w?.title || '',
            description: w?.description || '',
            deliverable: w?.deliverable || '',
          })),
          projectsPerPage: profile?.projectsPerPage || 3,
          contactIntro: profile?.contactIntro || '',
          ctaEyebrow: profile?.ctaEyebrow || '',
          ctaTitle: profile?.ctaTitle || '',
          ctaSubtitle: profile?.ctaSubtitle || '',
          ctaButtonText: profile?.ctaButtonText || '',
          showEmailInSocials: profile?.showEmailInSocials !== false,
          socials: {
            github: profile?.socials?.github || '',
            linkedin: profile?.socials?.linkedin || '',
            instagram: profile?.socials?.instagram || '',
            twitter: profile?.socials?.twitter || '',
            website: profile?.socials?.website || '',
          },
          sections: {
            highlights: profile?.sections?.highlights !== false,
            about: profile?.sections?.about !== false,
            projects: profile?.sections?.projects !== false,
            experience: profile?.sections?.experience !== false,
            education: profile?.sections?.education !== false,
            skills: profile?.sections?.skills !== false,
            services: profile?.sections?.services !== false,
            workflow: profile?.sections?.workflow !== false,
            cta: profile?.sections?.cta !== false,
          },
        }}
        validationSchema={profileValidationSchema}
        onSubmit={async (values, { setSubmitting }) => {
          try {
            const payload = {
              ...values,
              projectsPerPage: Number(values.projectsPerPage) || 3,
              typedRoles: (values.typedRoles || []).map((s) => s.trim()).filter(Boolean),
              heroChips: (values.heroChips || []).map((s) => s.trim()).filter(Boolean).slice(0, 3),
              highlightsStrip: (values.highlightsStrip || []).map((s) => s.trim()).filter(Boolean).slice(0, 6),
              engineeringPillars: (values.engineeringPillars || [])
                .map((p) => ({
                  title: String(p?.title || '').trim(),
                  description: String(p?.description || '').trim(),
                  accent: ['teal', 'coral', 'indigo', 'emerald'].includes(p?.accent) ? p.accent : 'teal',
                }))
                .filter((p) => p.title.length >= 2)
                .slice(0, 6),
              services: (values.services || [])
                .map((s) => ({
                  title: String(s?.title || '').trim(),
                  tag: String(s?.tag || '').trim(),
                  target: String(s?.target || '').trim(),
                  description: String(s?.description || '').trim(),
                  deliverables: String(s?.deliverablesText || '')
                    .split(',')
                    .map((d) => d.trim())
                    .filter(Boolean)
                    .slice(0, 6),
                }))
                .filter((s) => s.title.length >= 2)
                .slice(0, 6),
              workflowSteps: (values.workflowSteps || [])
                .map((w) => ({
                  title: String(w?.title || '').trim(),
                  description: String(w?.description || '').trim(),
                  deliverable: String(w?.deliverable || '').trim(),
                }))
                .filter((w) => w.title.length >= 2)
                .slice(0, 8),
            };
            await adminApi.updateProfile(payload);
            toast.success('All site & profile settings saved live!');
            await onChanged();
          } catch (err) {
            toast.error(err.message || 'Could not update profile.');
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({ values, errors, touched, setFieldValue, isSubmitting }) => {
          const tabHasError = (tab) => tab.fields.some((f) => Boolean(errors[f]));

          return (
            <Form className="max-w-4xl space-y-4" noValidate>
              {/* Sub-tab Switcher */}
              <div className="flex flex-wrap gap-1.5 rounded-2xl bg-white p-2 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
                {SUB_TABS.map((tab) => {
                  const active = subTab === tab.id;
                  const hasErr = tabHasError(tab);
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSubTab(tab.id)}
                      className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition ${
                        active ? 'text-[#1D6FD8]' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="profile-subtab-pill"
                          className="absolute inset-0 rounded-xl bg-[#EBF3FE]"
                          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        />
                      )}
                      <tab.Icon className="relative z-10 h-3.5 w-3.5" />
                      <span className="relative z-10">{tab.label}</span>
                      {hasErr && (
                        <span className="relative z-10 h-2 w-2 rounded-full bg-primary" title="Has validation issue" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Card */}
              <div className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] sm:p-6">
                <AnimatePresence mode="wait">
                  {subTab === 'hero' && (
                    <motion.div
                      key="tab-hero"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-5"
                    >
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Full Name</label>
                          <Field name="name" className={`input-field ${errors.name && touched.name ? 'input-error' : ''}`} />
                          <ErrorMessage name="name" component="p" className="mt-1 text-[12px] text-primary" />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Hero Greeting</label>
                          <Field name="greeting" className={`input-field ${errors.greeting && touched.greeting ? 'input-error' : ''}`} />
                          <ErrorMessage name="greeting" component="p" className="mt-1 text-[12px] text-primary" />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Primary Role</label>
                          <Field name="role" className={`input-field ${errors.role && touched.role ? 'input-error' : ''}`} />
                          <ErrorMessage name="role" component="p" className="mt-1 text-[12px] text-primary" />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Hero Summary Bio</label>
                        <Field name="bio" as="textarea" rows="3" className={`input-field resize-none ${errors.bio && touched.bio ? 'input-error' : ''}`} />
                        <ErrorMessage name="bio" component="p" className="mt-1 text-[12px] text-primary" />
                      </div>

                      {/* Availability Badge Controls */}
                      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 sm:items-center">
                        <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] font-semibold text-[#1A2138]">
                          <Field type="checkbox" name="availabilityEnabled" className="h-4 w-4 accent-emerald-600" />
                          Show availability status badge
                        </label>
                        <div>
                          <Field
                            name="availabilityText"
                            placeholder="Open to Opportunities"
                            className="input-field py-2 text-[13.5px]"
                          />
                        </div>
                      </div>

                      {/* Animated Role Titles */}
                      <div className="rounded-xl border border-slate-200/80 p-4">
                        <FieldArray name="typedRoles">
                          {({ push, remove }) => (
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[13.5px] font-bold text-[#1A2138]">Rotating Hero Titles</span>
                                <button
                                  type="button"
                                  onClick={() => push('')}
                                  disabled={(values.typedRoles || []).length >= 10}
                                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1D6FD8] hover:underline disabled:opacity-40"
                                >
                                  <FaPlus className="h-2.5 w-2.5" /> Add Title
                                </button>
                              </div>
                              {(values.typedRoles || []).map((_, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <Field
                                    name={`typedRoles.${idx}`}
                                    placeholder="e.g. React.js Developer"
                                    className="input-field py-2 text-[13.5px]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => remove(idx)}
                                    className="rounded-lg p-2 text-primary hover:bg-primary/10"
                                    aria-label="Remove title"
                                  >
                                    <FaTrash className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </FieldArray>
                      </div>

                      {/* Orbital Floating Chips */}
                      <div className="rounded-xl border border-slate-200/80 p-4">
                        <FieldArray name="heroChips">
                          {({ push, remove }) => (
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[13.5px] font-bold text-[#1A2138]">Hero Orbital Chips (Max 3)</span>
                                <button
                                  type="button"
                                  onClick={() => push('')}
                                  disabled={(values.heroChips || []).length >= 3}
                                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1D6FD8] hover:underline disabled:opacity-40"
                                >
                                  <FaPlus className="h-2.5 w-2.5" /> Add Chip
                                </button>
                              </div>
                              {(values.heroChips || []).length === 0 ? (
                                <p className="text-[12.5px] text-slate-400">No floating chips shown around your hero emblem.</p>
                              ) : (
                                (values.heroChips || []).map((_, idx) => (
                                  <div key={idx} className="flex items-center gap-2">
                                    <Field
                                      name={`heroChips.${idx}`}
                                      placeholder="e.g. React.js"
                                      maxLength={28}
                                      className="input-field py-2 text-[13.5px]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => remove(idx)}
                                      className="rounded-lg p-2 text-primary hover:bg-primary/10"
                                      aria-label="Remove chip"
                                    >
                                      <FaTrash className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </FieldArray>
                      </div>

                      {/* Hero Highlights Strip */}
                      <div className="rounded-xl border border-slate-200/80 p-4">
                        <FieldArray name="highlightsStrip">
                          {({ push, remove }) => (
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[13.5px] font-bold text-[#1A2138]">Highlights Strip Under Hero (Max 6)</span>
                                <button
                                  type="button"
                                  onClick={() => push('')}
                                  disabled={(values.highlightsStrip || []).length >= 6}
                                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1D6FD8] hover:underline disabled:opacity-40"
                                >
                                  <FaPlus className="h-2.5 w-2.5" /> Add Highlight
                                </button>
                              </div>
                              {(values.highlightsStrip || []).length === 0 ? (
                                <p className="text-[12.5px] text-slate-400">No highlight pills shown under the hero.</p>
                              ) : (
                                (values.highlightsStrip || []).map((_, idx) => (
                                  <div key={idx} className="flex items-center gap-2">
                                    <Field
                                      name={`highlightsStrip.${idx}`}
                                      placeholder="e.g. Hands-on React.js internship experience"
                                      maxLength={80}
                                      className="input-field py-2 text-[13.5px]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => remove(idx)}
                                      className="rounded-lg p-2 text-primary hover:bg-primary/10"
                                      aria-label="Remove highlight"
                                    >
                                      <FaTrash className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </FieldArray>
                      </div>

                      <ImageField
                        label="Hero Avatar Photo (Optional)"
                        value={values.avatarUrl}
                        onChange={(url) => setFieldValue('avatarUrl', url)}
                        shape="circle"
                        placeholder="Leave empty to show your RP monogram logo"
                        helperText="When empty, your portfolio hero displays your custom monogram logo emblem."
                        error={touched.avatarUrl ? errors.avatarUrl : null}
                      />
                    </motion.div>
                  )}

                  {subTab === 'about' && (
                    <motion.div
                      key="tab-about"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-5"
                    >
                      <div>
                        <label className="mb-1 block text-[13px] font-semibold text-[#334155]">About Tagline (Left Column)</label>
                        <Field
                          name="aboutHeadline"
                          as="textarea"
                          rows="2"
                          className={`input-field resize-none ${errors.aboutHeadline && touched.aboutHeadline ? 'input-error' : ''}`}
                          placeholder="Building clean, responsive, and user-focused web applications..."
                        />
                        <ErrorMessage name="aboutHeadline" component="p" className="mt-1 text-[12px] text-primary" />
                      </div>
                      <div>
                        <label className="mb-1 block text-[13px] font-semibold text-[#334155]">About Description (Right Column)</label>
                        <Field
                          name="aboutText"
                          as="textarea"
                          rows="5"
                          className={`input-field resize-none ${errors.aboutText && touched.aboutText ? 'input-error' : ''}`}
                          placeholder="Write about your background, goals, and strengths..."
                        />
                        <ErrorMessage name="aboutText" component="p" className="mt-1 text-[12px] text-primary" />
                        <p className="mt-2 rounded-xl bg-slate-50 p-3 text-[12px] text-slate-500">
                          Education, college, location, and email in the About facts grid pull automatically from the <strong>Education</strong> and <strong>Contact &amp; CTA</strong> tabs.
                        </p>
                      </div>

                      {/* Core Engineering Pillars */}
                      <div className="rounded-xl border border-slate-200/80 p-4">
                        <FieldArray name="engineeringPillars">
                          {({ push, remove }) => (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[13.5px] font-bold text-[#1A2138]">Core Engineering Pillars (Max 6)</span>
                                <button
                                  type="button"
                                  onClick={() => push({ title: '', description: '', accent: 'teal' })}
                                  disabled={(values.engineeringPillars || []).length >= 6}
                                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1D6FD8] hover:underline disabled:opacity-40"
                                >
                                  <FaPlus className="h-2.5 w-2.5" /> Add Pillar
                                </button>
                              </div>
                              {(values.engineeringPillars || []).map((_, idx) => (
                                <div key={idx} className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11.5px] font-bold uppercase tracking-wider text-slate-400">
                                      Pillar {idx + 1}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => remove(idx)}
                                      className="text-[12px] font-semibold text-primary hover:underline"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    <Field
                                      name={`engineeringPillars.${idx}.title`}
                                      placeholder="Pillar title"
                                      className="input-field py-2 text-[13px] sm:col-span-2"
                                    />
                                    <Field
                                      as="select"
                                      name={`engineeringPillars.${idx}.accent`}
                                      className="input-field py-2 text-[13px]"
                                    >
                                      <option value="teal">Teal Accent</option>
                                      <option value="coral">Coral Accent</option>
                                      <option value="indigo">Indigo Accent</option>
                                      <option value="emerald">Emerald Accent</option>
                                    </Field>
                                  </div>
                                  <Field
                                    name={`engineeringPillars.${idx}.description`}
                                    as="textarea"
                                    rows="2"
                                    placeholder="Short pillar description..."
                                    className="input-field resize-none py-2 text-[13px]"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </FieldArray>
                      </div>
                    </motion.div>
                  )}

                  {subTab === 'delivery' && (
                    <motion.div
                      key="tab-delivery"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-6"
                    >
                      {/* Services */}
                      <div className="rounded-xl border border-slate-200/80 p-4">
                        <FieldArray name="services">
                          {({ push, remove }) => (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[13.5px] font-bold text-[#1A2138]">What I Build &amp; Deliver (Max 6)</span>
                                <button
                                  type="button"
                                  onClick={() => push({ title: '', tag: '', target: '', description: '', deliverablesText: '' })}
                                  disabled={(values.services || []).length >= 6}
                                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1D6FD8] hover:underline disabled:opacity-40"
                                >
                                  <FaPlus className="h-2.5 w-2.5" /> Add Service
                                </button>
                              </div>
                              {(values.services || []).map((_, idx) => (
                                <div key={idx} className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11.5px] font-bold uppercase tracking-wider text-slate-400">
                                      Service {idx + 1}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => remove(idx)}
                                      className="text-[12px] font-semibold text-primary hover:underline"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    <Field
                                      name={`services.${idx}.title`}
                                      placeholder="Service title"
                                      className="input-field py-2 text-[13px] sm:col-span-2"
                                    />
                                    <Field
                                      name={`services.${idx}.tag`}
                                      placeholder="Tag (e.g. MERN Stack)"
                                      className="input-field py-2 text-[13px]"
                                    />
                                  </div>
                                  <Field
                                    name={`services.${idx}.target`}
                                    placeholder="Target audience (e.g. Startups, dashboards)"
                                    className="input-field py-2 text-[13px]"
                                  />
                                  <Field
                                    name={`services.${idx}.description`}
                                    as="textarea"
                                    rows="2"
                                    placeholder="Brief service description..."
                                    className="input-field resize-none py-2 text-[13px]"
                                  />
                                  <Field
                                    name={`services.${idx}.deliverablesText`}
                                    placeholder="Deliverables (comma-separated, up to 6)"
                                    className="input-field py-2 text-[13px]"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </FieldArray>
                      </div>

                      {/* Workflow Steps */}
                      <div className="rounded-xl border border-slate-200/80 p-4">
                        <FieldArray name="workflowSteps">
                          {({ push, remove }) => (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[13.5px] font-bold text-[#1A2138]">Engineering Workflow Steps (Max 8)</span>
                                <button
                                  type="button"
                                  onClick={() => push({ title: '', description: '', deliverable: '' })}
                                  disabled={(values.workflowSteps || []).length >= 8}
                                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1D6FD8] hover:underline disabled:opacity-40"
                                >
                                  <FaPlus className="h-2.5 w-2.5" /> Add Step
                                </button>
                              </div>
                              {(values.workflowSteps || []).map((_, idx) => (
                                <div key={idx} className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11.5px] font-bold uppercase tracking-wider text-slate-400">
                                      Phase {String(idx + 1).padStart(2, '0')}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => remove(idx)}
                                      className="text-[12px] font-semibold text-primary hover:underline"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    <Field
                                      name={`workflowSteps.${idx}.title`}
                                      placeholder="Step title"
                                      className="input-field py-2 text-[13px]"
                                    />
                                    <Field
                                      name={`workflowSteps.${idx}.deliverable`}
                                      placeholder="Deliverable label (e.g. Feature checklist)"
                                      className="input-field py-2 text-[13px]"
                                    />
                                  </div>
                                  <Field
                                    name={`workflowSteps.${idx}.description`}
                                    as="textarea"
                                    rows="2"
                                    placeholder="What happens in this phase..."
                                    className="input-field resize-none py-2 text-[13px]"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </FieldArray>
                      </div>
                    </motion.div>
                  )}

                  {subTab === 'contact' && (
                    <motion.div
                      key="tab-contact"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-5"
                    >
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Phone (Optional)</label>
                          <Field name="phone" className="input-field" placeholder="Your phone number" />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Public &amp; Notification Email</label>
                          <Field
                            name="email"
                            type="email"
                            className={`input-field ${errors.email && touched.email ? 'input-error' : ''}`}
                            placeholder="you@gmail.com"
                          />
                          <ErrorMessage name="email" component="p" className="mt-1 text-[12px] text-primary" />
                          <p className="mt-1 text-[11px] text-slate-400">Contact form emails also deliver here.</p>
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Address (Optional)</label>
                          <Field name="address" className="input-field" placeholder="City, State" />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Contact Page Intro Text</label>
                        <Field name="contactIntro" as="textarea" rows="2" className="input-field resize-none" />
                      </div>

                      <div className="space-y-3 rounded-xl border border-slate-200/80 p-4">
                        <p className="text-[13.5px] font-bold text-[#1A2138]">Home Page Bottom CTA Banner</p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-500">Eyebrow</label>
                            <Field name="ctaEyebrow" className="input-field py-2 text-[13.5px]" placeholder="05 / Get In Touch" />
                          </div>
                          <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-500">Button Label</label>
                            <Field name="ctaButtonText" className="input-field py-2 text-[13.5px]" placeholder="Say Hello" />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] font-medium text-slate-500">Banner Headline</label>
                          <Field name="ctaTitle" className="input-field py-2 text-[13.5px]" placeholder="Let's build something meaningful." />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] font-medium text-slate-500">Banner Subtitle</label>
                          <Field name="ctaSubtitle" as="textarea" rows="2" className="input-field resize-none py-2 text-[13.5px]" />
                        </div>
                      </div>

                      <ResumeField profile={profile} onUploaded={onChanged} />
                    </motion.div>
                  )}

                  {subTab === 'social' && (
                    <motion.div
                      key="tab-social"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-5"
                    >
                      <p className="rounded-xl bg-[#EBF3FE] p-3.5 text-[12.5px] text-[#1E3A5F]">
                        These social links stay <strong>100% synced</strong> between your Hero section and Footer automatically.
                      </p>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {[
                          { key: 'github', label: 'GitHub URL', ph: 'https://github.com/username' },
                          { key: 'linkedin', label: 'LinkedIn URL', ph: 'https://linkedin.com/in/username' },
                          { key: 'instagram', label: 'Instagram URL', ph: 'https://instagram.com/username' },
                          { key: 'twitter', label: 'X / Twitter URL', ph: 'https://x.com/username' },
                          { key: 'website', label: 'Personal Website URL', ph: 'https://example.com' },
                        ].map(({ key, label, ph }) => (
                          <div key={key}>
                            <label className="mb-1 block text-[13px] font-semibold text-[#334155]">{label}</label>
                            <Field name={`socials.${key}`} placeholder={ph} className="input-field" />
                          </div>
                        ))}
                      </div>

                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 p-3.5 text-[13.5px] font-medium text-[#1A2138]">
                        <Field type="checkbox" name="showEmailInSocials" className="h-4 w-4 accent-[#00A8CC]" />
                        Include Mail icon in Hero &amp; Footer social links (uses Public Email)
                      </label>

                      <div>
                        <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Footer Copyright Text</label>
                        <Field name="copyrightText" className="input-field" placeholder="Copyright ©2026 Your Name. All rights reserved." />
                      </div>
                    </motion.div>
                  )}

                  {subTab === 'brand' && (
                    <motion.div
                      key="tab-brand"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-6"
                    >
                      {/* Live Logo Preview */}
                      <div className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-5">
                          <div className="rounded-xl bg-white p-3 shadow-sm">
                            <BrandLogo
                              profile={{ name: values.name, brandInitials: values.brandInitials, logoUrl: values.logoUrl }}
                              size="md"
                              tone="dark"
                            />
                          </div>
                          <div className="rounded-xl bg-[#19223B] p-3 shadow-sm">
                            <BrandLogo
                              profile={{ name: values.name, brandInitials: values.brandInitials, logoUrl: values.logoUrl }}
                              size="md"
                              tone="light"
                            />
                          </div>
                        </div>
                        <p className="text-[12px] text-slate-500">Live preview (light &amp; dark headers)</p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Brand Initials (Monogram)</label>
                          <Field name="brandInitials" maxLength={4} placeholder="RP" className="input-field uppercase" />
                          <p className="mt-1 text-[11px] text-slate-400">Used across Header, Footer, Favicon, Admin &amp; Emails when no custom logo image is uploaded.</p>
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold text-[#334155]">Projects Per Page (Pagination)</label>
                          <Field name="projectsPerPage" type="number" min="1" max="24" className="input-field" />
                          <ErrorMessage name="projectsPerPage" component="p" className="mt-1 text-[12px] text-primary" />
                          <p className="mt-1 text-[11px] text-slate-400">Default is 3 — pagination appears automatically for more projects.</p>
                        </div>
                      </div>

                      <ImageField
                        label="Custom Logo Image (Optional)"
                        value={values.logoUrl}
                        onChange={(url) => setFieldValue('logoUrl', url)}
                        placeholder="Leave empty to use the custom vector RP monogram"
                        helperText="Upload a transparent PNG/SVG/WebP logo to override the built-in vector mark."
                        error={touched.logoUrl ? errors.logoUrl : null}
                      />

                      {/* Section Visibility Toggles */}
                      <div className="space-y-3 rounded-xl border border-slate-200/80 p-4">
                        <p className="text-[13.5px] font-bold text-[#1A2138]">Home Page Section Visibility</p>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {SECTION_ITEMS.map(({ key, label, desc }) => (
                            <label
                              key={key}
                              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 transition hover:border-[#1D6FD8]/40"
                            >
                              <Field
                                type="checkbox"
                                name={`sections.${key}`}
                                className="mt-0.5 h-4 w-4 shrink-0 accent-[#1D6FD8]"
                              />
                              <span>
                                <span className="block text-[13px] font-bold text-[#1A2138]">{label}</span>
                                <span className="block text-[11.5px] text-slate-500">{desc}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-[12px] text-slate-400">Saves changes across all {SUB_TABS.length} tabs together.</span>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    onClick={() => {
                      if (Object.keys(errors).length > 0) {
                        toast.error('Please fix the highlighted fields before saving.');
                      }
                    }}
                    className="btn-primary rounded-xl px-6 py-2.5 text-[14px]"
                  >
                    <FaSave className="h-3.5 w-3.5" />
                    {isSubmitting ? 'Saving...' : 'Save Settings'}
                  </button>
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
