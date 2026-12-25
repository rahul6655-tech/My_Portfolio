import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { FaClock, FaEnvelope, FaKey, FaShieldAlt } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';

const passwordSchema = Yup.object({
  currentPassword: Yup.string().required('Current password is required'),
  newPassword: Yup.string()
    .min(8, 'Minimum 8 characters')
    .matches(/[A-Z]/, 'Include at least one uppercase letter')
    .matches(/[0-9]/, 'Include at least one number')
    .required('New password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('newPassword')], 'Passwords do not match')
    .required('Confirm your new password'),
});

export default function SecurityTab({ admin }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-dark">Security &amp; Email 2FA</h1>
        <p className="text-[14px] text-light">
          Protected with <strong>Email OTP Two-Factor Authentication</strong> and tab-scoped auto-logout.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Session & 2FA Status */}
        <div className="space-y-4 rounded-xl border border-divider/70 bg-white p-6 shadow-card">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
              <FaShieldAlt />
            </span>
            <h2 className="text-[18px] font-bold text-dark">Active Protection</h2>
          </div>

          <div className="space-y-3 text-[14px]">
            <div className="flex items-start gap-3 rounded-lg bg-tint/60 p-3.5">
              <FaEnvelope className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
              <div>
                <p className="font-bold text-dark">Email 6-Digit OTP</p>
                <p className="text-[13px] text-light">
                  Codes are sent to <strong className="text-dark">{admin?.email}</strong> on every sign-in (5-minute expiry, hashed in MongoDB).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg bg-tint/60 p-3.5">
              <FaClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="font-bold text-dark">MongoDB Server Session + Close-Tab Logout</p>
                <p className="text-[13px] text-light">
                  Your session is tracked server-side in MongoDB (<code className="font-mono text-dark">adminsessions</code>) and held only in this tab&apos;s <code className="font-mono text-dark">sessionStorage</code>. Closing the tab, clicking Sign Out, or 30 min idle revokes it immediately.
                </p>
                {admin?.session?.idPrefix && (
                  <p className="mt-1.5 text-[12px] font-mono text-dark/80">
                    Active Session ID: {admin.session.idPrefix}…
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-divider/70 p-3.5 text-[12px] text-light">
            To send real OTP emails to Gmail, set <code className="font-mono text-dark">SMTP_USER</code> and a 16-char Gmail App Password in <code className="font-mono text-dark">backend/.env</code> as <code className="font-mono text-dark">SMTP_PASS</code>. Until then, codes print safely in the backend terminal.
          </div>
        </div>

        {/* Update Password */}
        <div className="rounded-xl border border-divider/70 bg-white p-6 shadow-card">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-tint text-dark">
              <FaKey />
            </span>
            <h2 className="text-[18px] font-bold text-dark">Update Admin Password</h2>
          </div>

          <Formik
            initialValues={{ currentPassword: '', newPassword: '', confirmPassword: '' }}
            validationSchema={passwordSchema}
            onSubmit={async (values, { resetForm, setSubmitting }) => {
              try {
                const res = await adminApi.changePassword({
                  currentPassword: values.currentPassword,
                  newPassword: values.newPassword,
                });
                toast.success(res.message || 'Password updated!');
                resetForm();
              } catch (err) {
                toast.error(err.message || 'Could not update password.');
              } finally {
                setSubmitting(false);
              }
            }}
          >
            {({ errors, touched, isSubmitting }) => (
              <Form className="space-y-4" noValidate>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Current Password</label>
                  <Field name="currentPassword" type="password" className={`input-field ${errors.currentPassword && touched.currentPassword ? 'input-error' : ''}`} />
                  <ErrorMessage name="currentPassword" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">New Password</label>
                  <Field name="newPassword" type="password" className={`input-field ${errors.newPassword && touched.newPassword ? 'input-error' : ''}`} />
                  <ErrorMessage name="newPassword" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-dark">Confirm New Password</label>
                  <Field name="confirmPassword" type="password" className={`input-field ${errors.confirmPassword && touched.confirmPassword ? 'input-error' : ''}`} />
                  <ErrorMessage name="confirmPassword" component="p" className="mt-1 text-[12px] text-primary" />
                </div>
                <button type="submit" disabled={isSubmitting} className="btn-dark w-full py-2.5 text-[14px]">
                  {isSubmitting ? 'Updating...' : 'Update Password'}
                </button>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
}
