import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  FaArrowLeft,
  FaClock,
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaLock,
  FaRedoAlt,
  FaShieldAlt,
} from 'react-icons/fa';
import { authApi, setAdminToken } from '../services/api.js';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import BrandLogo from '../components/BrandLogo.jsx';

const step1Schema = Yup.object({
  email: Yup.string().trim().email('Enter a valid email').required('Email is required'),
  password: Yup.string().min(6, 'At least 6 characters').required('Password is required'),
});

function OtpDigitInput({ value, onChange, disabled, onComplete }) {
  const inputRefs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const updateAt = (nextArr) => {
    const joined = nextArr.join('').slice(0, 6);
    onChange(joined);
    if (joined.length === 6 && /^\d{6}$/.test(joined) && onComplete) {
      onComplete(joined);
    }
  };

  const handleDigitChange = (idx, raw) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[idx] = '';
      updateAt(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      cleaned.split('').forEach((ch, offset) => {
        if (idx + offset < 6) next[idx + offset] = ch;
      });
      updateAt(next);
      const focusIdx = Math.min(5, idx + cleaned.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[idx] = cleaned;
    updateAt(next);
    if (idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      e.preventDefault();
      const next = [...digits];
      next[idx - 1] = '';
      updateAt(next);
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      e.preventDefault();
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] || '');
    updateAt(next);
    const focusIdx = Math.min(5, pasted.length);
    inputRefs.current[focusIdx]?.focus();
  };

  return (
    <div
      className="flex w-full items-center justify-center gap-1.5 min-[380px]:gap-2 sm:gap-2.5"
      role="group"
      aria-label="6-digit verification code"
      onPaste={handlePaste}
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          disabled={disabled}
          value={digit}
          placeholder="0"
          aria-label={`Digit ${idx + 1}`}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onFocus={(e) => e.target.select()}
          className={`h-12 w-10 rounded-2xl border bg-[#F6F8FB] text-center font-mono text-[20px] font-bold text-[#1A2138] placeholder:text-slate-300 transition focus:border-[#0096C7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0096C7]/20 disabled:opacity-50 min-[380px]:h-[52px] min-[380px]:w-11 sm:h-[56px] sm:w-[48px] sm:text-[22px] ${
            digit ? 'border-[#0096C7]/60 bg-white shadow-sm' : 'border-slate-200'
          }`}
        />
      ))}
    </div>
  );
}

export default function AdminAuthGate({ onAuthenticated }) {
  const { profile } = usePortfolio();
  const [stage, setStage] = useState('password'); // 'password' | 'otp'
  const [showPassword, setShowPassword] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);
  const [resending, setResending] = useState(false);

  const brandName = profile?.name || 'Portfolio';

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
    setOtpError('');
    try {
      const res = await authApi.resendOtp(challenge.tempToken);
      setChallenge((prev) => ({
        ...prev,
        deliveredVia: res.deliveredVia,
        maskedEmail: res.maskedEmail,
      }));
      setOtpCode('');
      setCooldown(30);
      setExpiresIn(res.expiresInSeconds || 300);
      toast.success(res.message || 'New 6-digit code sent!');
    } catch (err) {
      toast.error(err.message || 'Could not resend code.');
    } finally {
      setResending(false);
    }
  };

  const submitOtp = async (codeToVerify = otpCode) => {
    const clean = String(codeToVerify || '').trim();
    if (!/^\d{6}$/.test(clean)) {
      setOtpError('Please enter all 6 digits from your email.');
      return;
    }
    if (expiresIn === 0) {
      setOtpError('This code has expired. Click Resend code to get a new one.');
      return;
    }
    setOtpError('');
    setVerifyingOtp(true);
    try {
      const res = await authApi.verify2fa({
        tempToken: challenge.tempToken,
        code: clean,
      });
      setAdminToken(res.token);
      toast.success('Verification complete. Welcome back!');
      onAuthenticated(res.admin);
    } catch (err) {
      setOtpError(err.message || 'Invalid verification code.');
      toast.error(err.message || 'Verification failed.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {stage === 'password' ? (
        /* ================= STEP 1: SPLIT-SCREEN LOGIN (Travel Login Figma inspired) ================= */
        <motion.div
          key="auth-login-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="grid min-h-[100dvh] w-full grid-cols-1 bg-white lg:grid-cols-2"
        >
          {/* Left Editorial Visual Panel */}
          <div className="relative hidden overflow-hidden bg-[#162133] lg:flex lg:flex-col lg:justify-between">
            <picture className="absolute inset-0 block h-full w-full">
              <source srcSet="/images/admin-login-bg.webp" type="image/webp" />
              <img
                src="/images/admin-login-bg.jpg"
                alt="Minimalist developer workspace"
                className="h-full w-full object-cover object-center"
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-b from-[#0E1826]/80 via-[#102537]/40 to-[#0E1826]/88" />

            <div className="relative z-10 p-10 xl:p-12">
              <Link to="/" className="inline-flex items-center focus:outline-none">
                <BrandLogo profile={profile} size="md" tone="light" showWordmark subtitle="Studio CMS" />
              </Link>

              <div className="mt-10 max-w-md">
                <h2 className="text-[36px] font-black leading-[1.15] tracking-tight text-white xl:text-[42px]">
                  {brandName} Workspace
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-200/90">
                  Manage your projects, skills, experience, resume, and visitor inquiries from one clean, two-factor protected console.
                </p>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between gap-4 p-10 text-[13px] text-slate-300 xl:p-12">
              <Link
                to="/"
                className="inline-flex items-center gap-2 font-medium text-white transition hover:text-[#67E8F9]"
              >
                <FaArrowLeft className="h-3 w-3" /> Back to Portfolio
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11.5px] font-semibold text-white backdrop-blur-sm">
                <FaShieldAlt className="h-3 w-3 text-[#67E8F9]" /> Email 2FA Active
              </span>
            </div>
          </div>

          {/* Right Pure White Login Form Panel — clean, zero disjointed clip-art */}
          <div className="relative flex min-h-[100dvh] flex-col items-center justify-center bg-white px-5 py-10 sm:px-10 lg:px-14">
            <div className="relative z-10 w-full max-w-[390px]">
              {/* Mobile/Tablet brand bar */}
              <div className="mb-8 flex items-center justify-between lg:hidden">
                <Link to="/" className="inline-flex items-center">
                  <BrandLogo profile={profile} size="md" tone="dark" showWordmark />
                </Link>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-[#008CA8]"
                >
                  <FaArrowLeft className="h-3 w-3" /> Site
                </Link>
              </div>

              <div className="text-center">
                <h1 className="text-[34px] font-black tracking-tight text-[#19223B] sm:text-[42px]">
                  Welcome<span className="text-primary">.</span>
                </h1>
                <p className="mt-1.5 text-[14px] font-medium text-slate-600">
                  Sign in with your admin email
                </p>
              </div>

              <Formik
                initialValues={{ email: '', password: '' }}
                validationSchema={step1Schema}
                onSubmit={async (values, { setSubmitting }) => {
                  try {
                    const res = await authApi.login(values);
                    setChallenge(res);
                    setOtpCode('');
                    setOtpError('');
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
                  <Form className="mt-9 space-y-6" noValidate>
                    {/* Notched Email Field */}
                    <div>
                      <div className={`notched-field ${errors.email && touched.email ? 'notched-field-error' : ''}`}>
                        <label
                          htmlFor="admin-email"
                          className={`notched-label ${errors.email && touched.email ? 'notched-label-error' : ''}`}
                        >
                          Email Address
                        </label>
                        <div className="flex items-center gap-3 px-4 py-3.5">
                          <FaEnvelope className="h-4 w-4 shrink-0 text-slate-500" />
                          <Field
                            id="admin-email"
                            name="email"
                            type="email"
                            autoComplete="username"
                            placeholder="Enter admin email"
                            className="w-full bg-transparent text-[14.5px] font-medium text-[#1A2138] placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                      </div>
                      <ErrorMessage name="email" component="p" className="mt-1.5 pl-1 text-[12px] font-medium text-primary" />
                    </div>

                    {/* Notched Password Field */}
                    <div>
                      <div className={`notched-field ${errors.password && touched.password ? 'notched-field-error' : ''}`}>
                        <label
                          htmlFor="admin-password"
                          className={`notched-label ${errors.password && touched.password ? 'notched-label-error' : ''}`}
                        >
                          Password
                        </label>
                        <div className="flex items-center gap-3 px-4 py-3.5">
                          <FaLock className="h-4 w-4 shrink-0 text-slate-500" />
                          <Field
                            id="admin-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            placeholder="Enter password"
                            className="w-full bg-transparent text-[14.5px] font-medium text-[#1A2138] placeholder:text-slate-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="shrink-0 text-slate-400 transition hover:text-[#1A2138]"
                          >
                            {showPassword ? <FaEyeSlash className="h-4 w-4" /> : <FaEye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                      <ErrorMessage name="password" component="p" className="mt-1.5 pl-1 text-[12px] font-medium text-primary" />
                    </div>

                    <div className="pt-1 text-center">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex h-[48px] min-w-[180px] items-center justify-center gap-2 rounded-lg bg-[#19223B] px-8 text-[14px] font-bold uppercase tracking-[0.08em] text-white shadow-sm transition hover:bg-[#008CA8] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSubmitting ? 'Sending OTP...' : 'Login'}
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>

              <div className="mt-9 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                <span className="h-px flex-1 bg-slate-200" />
                <span>2FA Protected</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              <p className="mt-3.5 text-center text-[13px] leading-relaxed text-slate-600">
                A 6-digit verification code is emailed on every sign-in. Closing this tab ends your session automatically.
              </p>
            </div>
          </div>
        </motion.div>
      ) : (
        /* ================= STEP 2: CURVED WAVE OTP VERIFICATION (OTP Figma inspired) ================= */
        <motion.div
          key="auth-otp-screen"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.28 }}
          className="flex min-h-[100dvh] w-full items-center justify-center bg-[#EEF3F7] p-0 min-[460px]:p-6"
        >
          <div className="flex min-h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-white shadow-xl min-[460px]:min-h-[620px] min-[460px]:rounded-[30px]">
            {/* Organic Curved Wave Teal-to-Navy Header */}
            <div className="relative h-[180px] shrink-0 overflow-hidden sm:h-[210px]">
              <div
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(150deg, #1E4B68 0%, #2B7A8C 48%, #5CC4B8 100%)',
                }}
              />
              {/* Organic wave cutout */}
              <svg
                aria-hidden="true"
                viewBox="0 0 430 90"
                preserveAspectRatio="none"
                className="absolute inset-x-0 -bottom-px h-[62px] w-full sm:h-[72px]"
              >
                <path
                  d="M0,48 C58,12 108,82 174,56 C240,30 296,68 354,36 C388,18 412,26 430,34 L430,90 L0,90 Z"
                  fill="#FFFFFF"
                />
              </svg>

              {/* Centered Logo & Security Emblem */}
              <div className="relative z-10 flex h-full flex-col items-center justify-center pb-8">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-lg backdrop-blur-md">
                  <BrandLogo profile={profile} size="md" tone="light" />
                </div>
              </div>
            </div>

            {/* White OTP Form Body */}
            <div className="flex flex-1 flex-col items-center justify-between px-5 pb-8 pt-2 sm:px-8">
              <div className="w-full text-center">
                <h1 className="text-[26px] font-black tracking-tight text-[#111827] sm:text-[28px]">
                  OTP Verification
                </h1>

                <p className="mx-auto mt-2.5 max-w-[300px] text-[13.5px] leading-relaxed text-[#5F6B7A]">
                  {challenge?.deliveredVia === 'email' ? (
                    <>
                      We sent a 6-digit code to <strong className="text-[#1A2138]">{challenge?.maskedEmail}</strong>. Check your email and enter the code below.
                    </>
                  ) : (
                    <>
                      SMTP is not set yet, so your 6-digit code was printed in the <strong>backend terminal</strong> for <strong className="text-[#1A2138]">{challenge?.maskedEmail}</strong>.
                    </>
                  )}
                </p>

                {/* Live Countdown Pill */}
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#EDF7FA] px-3 py-1 text-[12px] font-semibold text-[#22577A]">
                  <FaClock className="h-3 w-3" />
                  {expiresIn > 0 ? `Expires in ${formatTimer(expiresIn)}` : 'Code expired — resend below'}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitOtp();
                  }}
                  className="mt-6 space-y-5"
                >
                  <OtpDigitInput
                    value={otpCode}
                    onChange={(next) => {
                      setOtpCode(next);
                      if (otpError) setOtpError('');
                    }}
                    disabled={verifyingOtp}
                    onComplete={(full) => {
                      if (!verifyingOtp && expiresIn > 0) submitOtp(full);
                    }}
                  />

                  {otpError && (
                    <p className="text-[12.5px] font-medium text-primary" role="alert">
                      {otpError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={verifyingOtp || expiresIn === 0 || otpCode.length !== 6}
                    className="mx-auto flex h-[48px] w-full max-w-[300px] items-center justify-center rounded-full bg-[#22577A] px-6 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#19415D] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {verifyingOtp ? 'Verifying...' : 'Confirm'}
                  </button>

                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldown > 0 || resending}
                    className="inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[#22577A] transition hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                  >
                    <FaRedoAlt className={`h-3 w-3 ${resending ? 'animate-spin' : ''}`} />
                    {resending
                      ? 'Sending new code...'
                      : cooldown > 0
                        ? `Resend code in ${cooldown}s`
                        : 'Resend 6-digit code'}
                  </button>
                </form>
              </div>

              <div className="mt-8 text-center text-[13.5px] text-[#5F6B7A]">
                Want to switch account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setStage('password');
                    setChallenge(null);
                    setOtpCode('');
                    setOtpError('');
                  }}
                  className="font-semibold text-[#22577A] underline underline-offset-2 transition hover:text-[#0096C7]"
                >
                  Back to Login
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
