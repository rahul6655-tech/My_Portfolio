import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaEnvelope, FaMapMarkerAlt, FaPaperPlane, FaPhoneAlt } from 'react-icons/fa';
import { publicApi } from '../services/api.js';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import PageTransition from '../components/PageTransition.jsx';

const contactValidationSchema = Yup.object({
  name: Yup.string().trim().min(2, 'Please enter at least 2 characters').max(80).required('Your name is required'),
  email: Yup.string().trim().email('Enter a valid email address').required('Email is required'),
  subject: Yup.string().trim().min(3, 'Subject must be at least 3 characters').max(120).required('Subject is required'),
  message: Yup.string().trim().min(10, 'Message must be at least 10 characters').max(2000).required('Message is required'),
});

export default function ContactPage() {
  const { profile } = usePortfolio();

  const contactCards = [
    profile?.phone?.trim()
      ? {
          Icon: FaPhoneAlt,
          label: 'Phone',
          value: profile.phone.trim(),
          href: `tel:${profile.phone.trim()}`,
        }
      : null,
    profile?.email?.trim()
      ? {
          Icon: FaEnvelope,
          label: 'Email',
          value: profile.email.trim(),
          href: `mailto:${profile.email.trim()}`,
        }
      : null,
    profile?.address?.trim()
      ? {
          Icon: FaMapMarkerAlt,
          label: 'Address',
          value: profile.address.trim(),
          href: null,
        }
      : null,
  ].filter(Boolean);

  return (
    <PageTransition>
      <section className="mx-auto max-w-[1152px] px-5 pb-20 pt-8 sm:px-8 sm:pt-14 lg:px-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <span className="section-eyebrow">Get In Touch</span>
            <h1 className="mt-1 text-[34px] font-black text-dark dark:text-white sm:text-[44px]">
              Let&apos;s <span className="text-primary">connect.</span>
            </h1>
            <p className="mt-4 text-[16px] leading-[1.65] text-dark/80 dark:text-slate-300">
              Looking for a Web Developer or want to collaborate on a React.js / MERN project? Reach out directly or send a validated message.
            </p>

            <div className="mt-8 space-y-4">
              {contactCards.map(({ Icon, label, value, href }) => (
                <motion.div
                  key={label}
                  whileHover={{ x: 4 }}
                  className="flex items-start gap-3.5 rounded-xl border border-divider/60 bg-tint/70 p-4 dark:border-white/10 dark:bg-surface"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-secondary shadow-sm dark:bg-surfaceAlt">
                    <Icon />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-dark dark:text-white">{label}</p>
                    {href ? (
                      <a href={href} className="break-all text-[14px] text-secondary hover:underline">
                        {value}
                      </a>
                    ) : (
                      <p className="text-[14px] text-dark/80 dark:text-slate-300">{value}</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl border border-divider/70 bg-white p-6 shadow-card dark:border-white/10 dark:bg-surface sm:p-8 lg:col-span-3"
          >
            <Formik
              initialValues={{ name: '', email: '', subject: '', message: '' }}
              validationSchema={contactValidationSchema}
              onSubmit={async (values, { resetForm, setSubmitting, setErrors }) => {
                try {
                  const res = await publicApi.sendMessage(values);
                  toast.success(res.message || 'Message sent successfully!');
                  resetForm();
                } catch (err) {
                  if (err.details) setErrors(err.details);
                  toast.error(err.message || 'Could not send message.');
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {({ errors, touched, isSubmitting }) => (
                <Form className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="mb-1.5 block text-[14px] font-medium text-dark dark:text-slate-200">
                        Full Name
                      </label>
                      <Field
                        id="contact-name"
                        name="name"
                        placeholder="Your name"
                        className={`input-field ${errors.name && touched.name ? 'input-error' : ''}`}
                      />
                      <ErrorMessage name="name" component="p" className="mt-1 text-[13px] text-primary" />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="mb-1.5 block text-[14px] font-medium text-dark dark:text-slate-200">
                        Email Address
                      </label>
                      <Field
                        id="contact-email"
                        name="email"
                        type="email"
                        placeholder="you@example.com"
                        className={`input-field ${errors.email && touched.email ? 'input-error' : ''}`}
                      />
                      <ErrorMessage name="email" component="p" className="mt-1 text-[13px] text-primary" />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="mb-1.5 block text-[14px] font-medium text-dark dark:text-slate-200">
                      Subject
                    </label>
                    <Field
                      id="contact-subject"
                      name="subject"
                      placeholder="React.js / Web Development Inquiry"
                      className={`input-field ${errors.subject && touched.subject ? 'input-error' : ''}`}
                    />
                    <ErrorMessage name="subject" component="p" className="mt-1 text-[13px] text-primary" />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="mb-1.5 block text-[14px] font-medium text-dark dark:text-slate-200">
                      Message
                    </label>
                    <Field
                      id="contact-message"
                      name="message"
                      as="textarea"
                      rows="5"
                      placeholder="Write your message here..."
                      className={`input-field resize-none ${errors.message && touched.message ? 'input-error' : ''}`}
                    />
                    <ErrorMessage name="message" component="p" className="mt-1 text-[13px] text-primary" />
                  </div>

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    className="btn-primary w-full rounded-lg py-3 sm:w-auto sm:px-8"
                  >
                    <FaPaperPlane className="h-4 w-4" />
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </motion.button>
                </Form>
              )}
            </Formik>
          </motion.div>
        </div>
      </section>
    </PageTransition>
  );
}
