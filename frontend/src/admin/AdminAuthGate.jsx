import { useEffect, useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  FaArrowLeft,
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaKey,
  FaLock,
  FaRedoAlt,
  FaShieldAlt,
} from 'react-icons/fa';
import { authApi, setAdminToken } from '../services/api.js';

const step1Schema = Yup.object({
  email: Yup.string().trim().email('Enter a valid email').required('Email is required'),
  password: Yup.string().min(6, 'At least 6 characters').required('Password is required'),
});

const step2Schema = Yup.object({
  code: Yup.string()
    .trim()
    .matches(/^\d{6}$/, 'Enter the 6-digit code sent to your email')
    .required('Verification code is required'),
});

export default function AdminAuthGate({ onAuthenticated }) {
  const [stage, setStage] = useState('password'); // 'password' | 'otp'
  const [showPassword, setShowPassword] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    if (stage !== 'otp' || expiresIn <= 0) return undefined;
    const t = window.setInterval(() => setExpiresIn((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [stage, expiresIn]);

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleResend = async () => {
    if (!challenge?.tempToken || cooldown > 0) return;
    setResending(true);
    try {
      const res = await authApi.resendOtp(challenge.tempToken);
      setChallenge((prev) => ({
        ...prev,
        deliveredVia: res.deliveredVia,
        maskedEmail: res.maskedEmail,
      }));
      setCooldown(30);
      setExpiresIn(res.expiresInSeconds || 300);
      toast.success(res.message || 'New 6-digit code sent!');
    } catch (err) {
      toast.error(err.message || 'Could not resend code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-dark px-4 py-10">
      <motion.div
        animate={{ x: [0, 26, 0], y: [0, -18, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl"
      />
      <motion.div
        animate={{ x: [0, -24, 0], y: [0, 22, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-secondary/20 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl bg-white p-7 shadow-2xl sm:p-9"
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-dark text-white">
              <FaShieldAlt className="h-5 w-5 text-secondary" />
            </span>
            <div>
              <p className="text-[16px] font-bold leading-tight text-dark">Private Console</p>
              <p className="text-[12px] text-light">Tab-Session · Email 2FA</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className={`h-2 w-6 rounded-full transition-colors ${stage === 'password' ? 'bg-primary' : 'bg-secondary'}`} />
            <span className={`h-2 w-6 rounded-full transition-colors ${stage === 'password' ? 'bg-tint' : 'bg-primary'}`} />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {stage === 'password' && (
            <motion.div
              key="step-password"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className="text-[24px] font-bold text-dark">Step 1: Verify Identity</h1>
              <p className="mt-1 text-[14px] text-light">
                Sign in to receive a 6-digit login code on your email address. Closing this tab logs you out automatically.
              </p>

              <Formik
                initialValues={{ email: '', password: '' }}
                validationSchema={step1Schema}
                onSubmit={async (values, { setSubmitting }) => {
                  try {
                    const res = await authApi.login(values);
                    setChallenge(res);
                    setCooldown(30);
                    setExpiresIn(res.expiresInSeconds || 300);
                    setStage('otp');
                    toast.info(
                      res.deliveredVia === 'email'
                        ? `6-digit OTP sent to ${res.maskedEmail}`
                        : 'OTP generated! Check your backend terminal (SMTP not set yet).',
                    );
                  } catch (err) {
                    toast.error(err.message || 'Sign in failed.');
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {({ errors, touched, isSubmitting }) => (
                  <Form className="mt-6 space-y-4" noValidate>
                    <div>
                      <label htmlFor="admin-email" className="mb-1 block text-[13px] font-medium text-dark">
                        Admin Email
                      </label>
                      <Field
                        id="admin-email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        placeholder="rahul27303@gmail.com"
                        className={`input-field ${errors.email && touched.email ? 'input-error' : ''}`}
                      />
                      <ErrorMessage name="email" component="p" className="mt-1 text-[12px] text-primary" />
                    </div>

                    <div>
                      <label htmlFor="admin-password" className="mb-1 block text-[13px] font-medium text-dark">
                        Password
                      </label>
                      <div className="relative">
                        <Field
                          id="admin-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Enter password"
                          className={`input-field pr-11 ${errors.password && touched.password ? 'input-error' : ''}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-light hover:text-dark"
                        >
                          {showPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>
                      <ErrorMessage name="password" component="p" className="mt-1 text-[12px] text-primary" />
                    </div>

                    <button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full rounded-lg py-3">
                      <FaLock className="h-3.5 w-3.5" />
                      {isSubmitting ? 'Sending OTP...' : 'Send 6-Digit Email Code'}
                    </button>
                  </Form>
                )}
              </Formik>
            </motion.div>
          )}

          {stage === 'otp' && (
            <motion.div
              key="step-otp"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
            >
              <button
                type="button"
                onClick={() => {
                  setStage('password');
                  setChallenge(null);
                }}
                className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-light hover:text-dark"
              >
                <FaArrowLeft className="h-3 w-3" /> Back to Step 1
              </button>

              <h1 className="text-[24px] font-bold text-dark">Step 2: Email Verification</h1>

              <div className="mt-3 flex items-start gap-3 rounded-xl border border-secondary/30 bg-tint/60 p-3.5 text-[13px] text-dark">
                <FaEnvelope className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <div>
                  {challenge?.deliveredVia === 'email' ? (
                    <p>
                      We sent a 6-digit code to <strong>{challenge?.maskedEmail}</strong>. Check your inbox (or spam folder).
                    </p>
                  ) : (
                    <p>
                      Email SMTP is not configured yet, so your 6-digit code was printed in your <strong>backend terminal</strong>. Add <code>SMTP_USER</code> &amp; <code>SMTP_PASS</code> in <code>backend/.env</code> to receive real emails at <strong>{challenge?.maskedEmail}</strong>.
                    </p>
                  )}
                  <p className="mt-1 text-[12px] text-light">
                    {expiresIn > 0 ? `Code expires in ${formatTimer(expiresIn)}` : 'Code expired — click Resend Code.'}
                  </p>
                </div>
              </div>

              <Formik
                initialValues={{ code: '' }}
                validationSchema={step2Schema}
                onSubmit={async (values, { setSubmitting }) => {
                  try {
                    const res = await authApi.verify2fa({
                      tempToken: challenge.tempToken,
                      code: values.code,
                    });
                    setAdminToken(res.token);
                    toast.success('2FA verified! Closing this tab will sign you out.');
                    onAuthenticated(res.admin);
                  } catch (err) {
                    toast.error(err.message || 'Verification failed.');
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {({ errors, touched, isSubmitting }) => (
                  <Form className="mt-5 space-y-4" noValidate>
                    <div>
                      <label htmlFor="email-otp-code" className="mb-1 block text-[13px] font-medium text-dark">
                        6-Digit Email OTP
                      </label>
                      <Field
                        id="email-otp-code"
                        name="code"
                        autoFocus
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        maxLength="6"
                        placeholder="123456"
                        className={`input-field text-center font-mono text-[24px] tracking-[0.3em] ${
                          errors.code && touched.code ? 'input-error' : ''
                        }`}
                      />
                      <ErrorMessage name="code" component="p" className="mt-1 text-[12px] text-primary" />
                    </div>

                    <button type="submit" disabled={isSubmitting || expiresIn === 0} className="btn-primary w-full rounded-lg py-3">
                      <FaKey className="h-3.5 w-3.5" />
                      {isSubmitting ? 'Verifying...' : 'Verify & Enter Panel'}
                    </button>

                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={cooldown > 0 || resending}
                      className="flex w-full items-center justify-center gap-2 text-[13px] font-medium text-secondary hover:underline disabled:cursor-not-allowed disabled:text-light disabled:no-underline"
                    >
                      <FaRedoAlt className="h-3 w-3" />
                      {resending
                        ? 'Sending...'
                        : cooldown > 0
                          ? `Resend code in ${cooldown}s`
                          : 'Resend 6-digit code'}
                    </button>
                  </Form>
                )}
              </Formik>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
