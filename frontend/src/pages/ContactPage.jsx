import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { FaClock, FaEnvelope, FaMapMarkerAlt, FaPaperPlane, FaPhoneAlt } from 'react-icons/fa';
import { publicApi } from '../services/api.js';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { getSocialLinks } from '../utils/socialLinks.js';
import PageTransition from '../components/PageTransition.jsx';

const contactValidationSchema = Yup.object({
  name: Yup.string().trim().min(2, 'Please enter at least 2 characters').max(80).required('Your name is required'),
  email: Yup.string().trim().email('Enter a valid email address').required('Email is required'),
  subject: Yup.string().trim().min(3, 'Subject must be at least 3 characters').max(120).required('Subject is required'),
  message: Yup.string().trim().min(10, 'Message must be at least 10 characters').max(2000).required('Message is required'),
});

function formatPhoneDisplay(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  return String(raw || '').trim();
}

export default function ContactPage() {
  const { profile } = usePortfolio();
  const socialLinks = getSocialLinks(profile).filter((l) => l.key !== 'email');

  const contactCards = [
    profile?.phone?.trim()
      ? {
          Icon: FaPhoneAlt,
          label: 'Phone',
          value: formatPhoneDisplay(profile.phone),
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
          label: 'Location',
          value: profile.address.trim(),
          href: null,
        }
      : null,
  ].filter(Boolean);

  return (
    <PageTransition>
      <section className="mx-auto max-w-[1152px] px-4 pb-20 pt-8 sm:px-8 sm:pt-14 lg:px-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-5 lg:items-start lg:gap-12">
          <div className="flex flex-col lg:col-span-2">
            <span className="section-eyebrow">Get In Touch</span>
            <h1 className="mt-1 text-[32px] font-black text-dark dark:text-white sm:text-[44px]">
              Let&apos;s <span className="text-primary">connect.</span>
            </h1>
            {profile?.contactIntro && (
              <p className="mt-4 text-[15.5px] leading-[1.65] text-dark/80 dark:text-slate-300 sm:text-[16px]">
                {profile.contactIntro}
              </p>
            )}

            {contactCards.length > 0 && (
              <div className="mt-7 space-y-3.5">
                {contactCards.map(({ Icon, label, value, href }) => (
                  <div
                    key={label}
                    className="flex items-start gap-3.5 rounded-xl border border-divider/60 bg-tint/70 p-4 transition-transform duration-200 hover:translate-x-1 dark:border-white/10 dark:bg-surface"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-secondary shadow-sm dark:bg-surfaceAlt">
                      <Icon />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-dark dark:text-white">{label}</p>
                      {href ? (
                        <a href={href} className="break-all text-[14px] font-medium text-secondary hover:underline">
                          {value}
                        </a>
                      ) : (
                        <p className="break-words text-[14px] text-dark/80 dark:text-slate-300">{value}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex items-center gap-3 rounded-xl border border-divider/60 bg-white p-4 text-[13.5px] text-slate-600 shadow-sm dark:border-white/10 dark:bg-surface dark:text-slate-300">
              <FaClock className="h-4 w-4 shrink-0 text-primary" />
              <span>Typically responds within 24 hours.</span>
            </div>

            {socialLinks.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                {socialLinks.map(({ key, href, label, Icon }) => (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="inline-flex items-center gap-2 rounded-full border border-divider/80 bg-white px-3.5 py-2 text-[13px] font-semibold text-dark transition hover:border-secondary hover:text-secondary dark:border-white/15 dark:bg-surface dark:text-slate-200"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-divider/70 bg-white p-5 shadow-card dark:border-white/10 dark:bg-surface sm:p-8 lg:col-span-3">
            <Formik
              initialValues={{ name: '', email: '', subject: '', message: '', companyWebsite: '' }}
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
                  {/* Hidden anti-spam honeypot field */}
                  <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                    <label htmlFor="contact-company-website">Leave this field empty</label>
                    <Field
                      id="contact-company-website"
                      name="companyWebsite"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                    />
                  </div>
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
                      placeholder="Project inquiry or collaboration"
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

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary w-full rounded-lg py-3 transition-transform duration-200 hover:-translate-y-0.5 sm:w-auto sm:px-8"
                  >
                    <FaPaperPlane className="h-4 w-4" />
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </Form>
              )}
            </Formik>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
