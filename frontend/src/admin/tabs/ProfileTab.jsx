import { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaAddressCard, FaIdBadge, FaSave, FaShareAlt, FaUser } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';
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
  resumeUrl: Yup.string().trim(),
  copyrightText: Yup.string().trim().max(140),
});

const SUB_TABS = [
  { id: 'hero', label: 'Hero & Photo', Icon: FaIdBadge, fields: ['name', 'greeting', 'role', 'bio', 'avatarUrl'] },
  { id: 'about', label: 'About Section', Icon: FaUser, fields: ['aboutHeadline', 'aboutText'] },
  { id: 'contact', label: 'Contact & Resume', Icon: FaAddressCard, fields: ['phone', 'email', 'address', 'resumeUrl'] },
  { id: 'social', label: 'Social & Footer', Icon: FaShareAlt, fields: ['socials', 'copyrightText'] },
];

export default function ProfileTab({ profile, onChanged }) {
  const [subTab, setSubTab] = useState('hero');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-dark">About &amp; Profile</h1>
        <p className="text-[14px] text-light">Organized into short sections so everything is clean and easy to edit.</p>
      </div>

      <Formik
        enableReinitialize
        initialValues={{
          name: profile?.name || '',
          greeting: profile?.greeting || '',
          role: profile?.role || '',
          bio: profile?.bio || '',
          aboutHeadline:
            profile?.aboutHeadline ||
            'Building clean, responsive, and user-focused web applications with modern React and MERN stack fundamentals.',
          aboutText: profile?.aboutText || profile?.bio || '',
          phone: profile?.phone || '',
          email: profile?.email || '',
          address: profile?.address || '',
          avatarUrl: profile?.avatarUrl || '',
          resumeUrl: profile?.resumeUrl || '/api/public/resume',
          copyrightText: profile?.copyrightText || '',
          socials: {
            github: profile?.socials?.github || '',
            linkedin: profile?.socials?.linkedin || '',
            instagram: profile?.socials?.instagram || '',
          },
        }}
        validationSchema={profileValidationSchema}
        onSubmit={async (values, { setSubmitting }) => {
          try {
            await adminApi.updateProfile(values);
            toast.success('Saved and live on your portfolio!');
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
            <Form className="max-w-3xl space-y-5" noValidate>
              {/* Sub-tab Switcher */}
              <div className="flex flex-wrap gap-2 rounded-xl border border-divider/70 bg-white p-2 shadow-card">
                {SUB_TABS.map((tab) => {
                  const active = subTab === tab.id;
                  const hasErr = tabHasError(tab);
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSubTab(tab.id)}
                      className={`relative inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition ${
                        active ? 'text-white' : 'text-dark hover:bg-tint/70'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="profile-subtab-pill"
                          className="absolute inset-0 rounded-lg bg-dark"
                          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        />
                      )}
                      <tab.Icon className="relative z-10 h-3.5 w-3.5" />
                      <span className="relative z-10">{tab.label}</span>
                      {hasErr && (
                        <span
                          className="relative z-10 h-2 w-2 rounded-full bg-primary"
                          title="Has validation issue"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Sub-tab Card */}
              <div className="rounded-xl border border-divider/70 bg-white p-6 shadow-card">
                <AnimatePresence mode="wait">
                  {subTab === 'hero' && (
                    <motion.div
                      key="tab-hero"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[13px] font-medium text-dark">Name</label>
                          <Field name="name" className={`input-field ${errors.name && touched.name ? 'input-error' : ''}`} />
                          <ErrorMessage name="name" component="p" className="mt-1 text-[12px] text-primary" />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-medium text-dark">Hero Greeting</label>
                          <Field name="greeting" className={`input-field ${errors.greeting && touched.greeting ? 'input-error' : ''}`} />
                          <ErrorMessage name="greeting" component="p" className="mt-1 text-[12px] text-primary" />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-medium text-dark">Role / Title</label>
                          <Field name="role" className={`input-field ${errors.role && touched.role ? 'input-error' : ''}`} />
                          <ErrorMessage name="role" component="p" className="mt-1 text-[12px] text-primary" />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[13px] font-medium text-dark">Hero Short Summary</label>
                        <Field name="bio" as="textarea" rows="3" className={`input-field resize-none ${errors.bio && touched.bio ? 'input-error' : ''}`} />
                        <ErrorMessage name="bio" component="p" className="mt-1 text-[12px] text-primary" />
                      </div>

                      <ImageField
                        label="Hero Avatar Photo (Optional)"
                        value={values.avatarUrl}
                        onChange={(url) => setFieldValue('avatarUrl', url)}
                        shape="circle"
                        placeholder="Leave empty to show initials badge"
                        helperText="Click Remove to clear your photo — your portfolio shows a clean initials circle instead."
                        error={touched.avatarUrl ? errors.avatarUrl : null}
                      />
                    </motion.div>
                  )}

                  {subTab === 'about' && (
                    <motion.div
                      key="tab-about"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div>
                        <label className="mb-1 block text-[13px] font-medium text-dark">About Tagline (Left Column)</label>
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
                        <label className="mb-1 block text-[13px] font-medium text-dark">About Description (Right Column)</label>
                        <Field
                          name="aboutText"
                          as="textarea"
                          rows="5"
                          className={`input-field resize-none ${errors.aboutText && touched.aboutText ? 'input-error' : ''}`}
                          placeholder="Write about your background, goals, and strengths..."
                        />
                        <ErrorMessage name="aboutText" component="p" className="mt-1 text-[12px] text-primary" />
                        <p className="mt-2 rounded-lg bg-tint/60 p-3 text-[12px] text-light">
                          Tip: Education, college, location, and email shown in the About facts grid pull automatically from <strong>Education</strong> and the <strong>Contact &amp; Resume</strong> tab.
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {subTab === 'contact' && (
                    <motion.div
                      key="tab-contact"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[13px] font-medium text-dark">Phone (Optional)</label>
                          <Field name="phone" className="input-field" placeholder="7778816655" />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-medium text-dark">Public Email (Optional)</label>
                          <Field name="email" type="email" className={`input-field ${errors.email && touched.email ? 'input-error' : ''}`} placeholder="rahul27303@gmail.com" />
                          <ErrorMessage name="email" component="p" className="mt-1 text-[12px] text-primary" />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-medium text-dark">Address (Optional)</label>
                          <Field name="address" className="input-field" placeholder="Leave empty to hide" />
                        </div>
                      </div>

                      <ResumeField profile={profile} onUploaded={onChanged} />
                    </motion.div>
                  )}

                  {subTab === 'social' && (
                    <motion.div
                      key="tab-social"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {['github', 'linkedin', 'instagram'].map((network) => (
                          <div key={network}>
                            <label className="mb-1 block text-[13px] font-medium capitalize text-dark">{network} URL</label>
                            <Field
                              name={`socials.${network}`}
                              placeholder={`https://${network}.com/your-username`}
                              className="input-field"
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className="mb-1 block text-[13px] font-medium text-dark">Footer Copyright Text</label>
                        <Field name="copyrightText" className="input-field" />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-6 flex items-center justify-between border-t border-divider/70 pt-5">
                  <span className="text-[12px] text-light">Changes save across all 4 tabs together.</span>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    onClick={() => {
                      if (Object.keys(errors).length > 0) {
                        toast.error('Please fix the highlighted tab fields before saving.');
                      }
                    }}
                    className="btn-primary rounded-lg px-6 py-2.5 text-[14px]"
                  >
                    <FaSave className="h-3.5 w-3.5" />
                    {isSubmitting ? 'Saving...' : 'Save Changes'}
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
