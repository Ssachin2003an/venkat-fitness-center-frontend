
import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Key,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Check,
  ShieldCheck,
  Clock,
  AlertTriangle,
} from 'lucide-react';

import logoImage from './Images/logo.png';
import Toast from './ui/Toast';
import './ButtonAnimations.css';

interface ForgetPasswordProps {
  onBackToLogin: () => void;
}

type Step = 'email' | 'otp' | 'reset' | 'success';

const ForgetPassword: React.FC<ForgetPasswordProps> = ({ onBackToLogin }) => {
  const [currentStep, setCurrentStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [resendAttempts, setResendAttempts] = useState(0);
  const [resendTimer, setResendTimer] = useState(0);
  const [canResend, setCanResend] = useState(false);

  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitMessage, setRateLimitMessage] = useState('');
  const [resetToken, setResetToken] = useState('');

  const [errors, setErrors] = useState<{
    email?: string;
    otp?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  const buttonRef = useRef<HTMLButtonElement>(null);

  const [toast, setToast] = useState<{
    isVisible: boolean;
    message: string;
    type: 'success' | 'error' | 'info';
  }>({
    isVisible: false,
    message: '',
    type: 'success',
  });

  useEffect(() => {
    if (buttonRef.current) {
      buttonRef.current.classList.add('btn-pulse');

      const timer = setTimeout(() => {
        buttonRef.current?.classList.remove('btn-pulse');
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [currentStep]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }

          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [resendTimer]);

  const createRipple = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;
    const rect = button.getBoundingClientRect();

    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - rect.left - radius}px`;
    circle.style.top = `${event.clientY - rect.top - radius}px`;
    circle.classList.add('ripple');

    const existingRipple = button.getElementsByClassName('ripple')[0];

    if (existingRipple) {
      existingRipple.remove();
    }

    button.appendChild(circle);

    setTimeout(() => {
      if (circle.parentNode === button) {
        button.removeChild(circle);
      }
    }, 600);
  };

  const showToast = (
    message: string,
    type: 'success' | 'error' | 'info'
  ) => {
    setToast({
      isVisible: true,
      message,
      type,
    });
  };

  const hideToast = () => {
    setToast(prev => ({
      ...prev,
      isVisible: false,
    }));
  };

  const validateEmail = () => {
    const newErrors: { email?: string } = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!emailRegex.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateOTP = () => {
    const newErrors: { otp?: string } = {};

    if (!otp) {
      newErrors.otp = 'OTP is required';
    } else if (otp.length !== 6) {
      newErrors.otp = 'OTP must be 6 digits';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePasswords = () => {
    const newErrors: {
      newPassword?: string;
      confirmPassword?: string;
    } = {};

    if (!newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendOTP = async () => {
    if (!validateEmail()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (data.success) {
        showToast(
          data.message || 'OTP sent successfully to your email',
          'success'
        );

        setCurrentStep('otp');
        setResendTimer(60);
        setCanResend(false);
        setResendAttempts(1);
      } else {
        if (data.statusCode === 429) {
          setRateLimitMessage(data.message);
          setShowRateLimitModal(true);
        } else {
          showToast(
            data.message || 'Failed to send OTP. Please try again.',
            'error'
          );
        }
      }
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      showToast(
        'Failed to send OTP. Please check your connection and try again.',
        'error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendAttempts >= 3) {
      showToast(
        'Maximum resend attempts reached. Please try again later.',
        'error'
      );
      return;
    }

    if (!canResend) {
      showToast(
        `Please wait ${resendTimer} seconds before requesting another OTP`,
        'info'
      );
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (data.success) {
        setResendAttempts(prev => prev + 1);
        setResendTimer(60);
        setCanResend(false);

        showToast(
          data.message || 'OTP resent successfully to your email',
          'success'
        );
      } else {
        if (data.statusCode === 429) {
          setRateLimitMessage(data.message);
          setShowRateLimitModal(true);
        } else {
          showToast(
            data.message || 'Failed to resend OTP. Please try again.',
            'error'
          );
        }
      }
    } catch (error: any) {
      console.error('Error resending OTP:', error);
      showToast(
        'Failed to resend OTP. Please check your connection and try again.',
        'error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!validateOTP()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await fetch('/api/auth/verify-otp-only', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          otp,
        }),
      });

      const data = await response.json();

      if (data.success && data.statusCode === 200) {
        setResetToken(data.data.resetToken);

        showToast(data.message || 'OTP verified successfully', 'success');
        setCurrentStep('reset');
      } else {
        showToast(
          data.message || 'Invalid or expired OTP. Please try again.',
          'error'
        );

        setOtp('');
      }
    } catch (error: any) {
      console.error('Error verifying OTP:', error);

      showToast(
        'Failed to verify OTP. Please check your connection and try again.',
        'error'
      );

      setOtp('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!validatePasswords()) return;

    if (!resetToken) {
      showToast(
        'Invalid session. Please start the password reset process again.',
        'error'
      );

      setCurrentStep('email');
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const response = await fetch('/api/auth/reset-password-with-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          resetToken,
          newPassword,
        }),
      });

      const data = await response.json();

      if (data.success && data.statusCode === 200) {
        showToast(
          data.message ||
            'Password has been reset successfully. Please login with your new password.',
          'success'
        );

        setCurrentStep('success');

        setTimeout(() => {
          onBackToLogin();
        }, 2000);
      } else {
        if (data.statusCode === 400) {
          showToast(
            data.message ||
              'Invalid or expired reset token. Please request a new OTP.',
            'error'
          );

          setCurrentStep('email');
          setResetToken('');
          setEmail('');
          setOtp('');
          setNewPassword('');
          setConfirmPassword('');
        } else {
          showToast(
            data.message || 'Failed to reset password. Please try again.',
            'error'
          );
        }
      }
    } catch (error: any) {
      console.error('Error resetting password:', error);

      showToast(
        'Failed to reset password. Please check your connection and try again.',
        'error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case 'email':
        return 'Forgot Password';
      case 'otp':
        return 'Verify OTP';
      case 'reset':
        return 'Reset Password';
      case 'success':
        return 'Password Updated';
      default:
        return 'Forgot Password';
    }
  };

  const getStepSubtitle = () => {
    switch (currentStep) {
      case 'email':
        return 'Enter your registered email to receive a verification code';
      case 'otp':
        return 'Enter the 6-digit verification code sent to your email';
      case 'reset':
        return 'Create a new secure password for your account';
      case 'success':
        return 'Your account password has been updated successfully';
      default:
        return '';
    }
  };

  const inputClass =
    'w-full rounded-xl border bg-[#101010] py-3.5 pl-12 pr-4 text-sm text-white placeholder-[#777] outline-none transition-all duration-300 focus:border-[#FFC400] focus:ring-2 focus:ring-[#FFC400]/15';

  const labelClass =
    'mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#C7C7C7]';

  const renderStepContent = () => {
    switch (currentStep) {
      case 'email':
        return (
          <div className="space-y-6 animate-fade-in">
            <div>
              <label htmlFor="email" className={labelClass}>
                Email Address
              </label>

              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#FFC400]" />

                <input
                  type="email"
                  id="email"
                  name="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={`${inputClass} ${
                    errors.email ? 'border-red-500' : 'border-[#353535]'
                  }`}
                  placeholder="Enter your email address"
                />
              </div>

              {errors.email && (
                <p className="mt-2 text-xs text-red-400">{errors.email}</p>
              )}
            </div>

            <button
              ref={buttonRef}
              type="button"
              disabled={isLoading}
              onClick={e => {
                createRipple(e);
                handleSendOTP();
              }}
              className="btn-animated btn-click btn-shine btn-glow group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD43B] via-[#FFC400] to-[#E6A800] px-4 py-4 text-sm font-bold text-black shadow-[0_8px_25px_rgba(255,196,0,0.16)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_35px_rgba(255,196,0,0.28)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                  Sending OTP...
                </>
              ) : (
                <>
                  Send Verification Code
                  <ArrowLeft className="h-4 w-4 rotate-180 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </div>
        );

      case 'otp':
        return (
          <div className="space-y-6 animate-fade-in">
            <div>
              <label htmlFor="otp" className={labelClass}>
                Verification Code
              </label>

              <div className="relative">
                <Key className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#FFC400]" />

                <input
                  type="text"
                  id="otp"
                  name="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={e =>
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  className={`${inputClass} text-center text-lg font-bold tracking-[0.5em] ${
                    errors.otp ? 'border-red-500' : 'border-[#353535]'
                  }`}
                  placeholder="000000"
                  maxLength={6}
                />
              </div>

              {errors.otp && (
                <p className="mt-2 text-xs text-red-400">{errors.otp}</p>
              )}

              <p className="mt-3 text-xs text-[#858585]">
                Verification code sent to{' '}
                <span className="font-semibold text-[#FFC400]">{email}</span>
              </p>
            </div>

            <button
              ref={buttonRef}
              type="button"
              disabled={isLoading}
              onClick={e => {
                createRipple(e);
                handleVerifyOTP();
              }}
              className="btn-animated btn-click btn-shine btn-glow flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD43B] via-[#FFC400] to-[#E6A800] px-4 py-4 text-sm font-bold text-black shadow-[0_8px_25px_rgba(255,196,0,0.16)] transition-all duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                  Verifying...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5" />
                  Verify OTP
                </>
              )}
            </button>

            <div className="space-y-4 border-t border-[#353535] pt-5 text-center">
              {resendAttempts < 3 ? (
                <>
                  <button
                    type="button"
                    disabled={!canResend || isLoading}
                    onClick={handleResendOTP}
                    className={`inline-flex min-w-[170px] items-center justify-center gap-2 rounded-xl border px-5 py-3 text-xs font-bold transition-all duration-300 ${
                      canResend && !isLoading
                        ? 'border-[#FFC400]/40 bg-[#FFC400]/10 text-[#FFC400] hover:bg-[#FFC400]/20'
                        : 'cursor-not-allowed border-[#353535] bg-[#202020] text-[#666]'
                    }`}
                  >
                    <Clock className="h-4 w-4" />
                    {isLoading
                      ? 'Resending...'
                      : resendTimer > 0
                        ? `Resend OTP (${Math.floor(resendTimer / 60)}:${(resendTimer % 60).toString().padStart(2, '0')})`
                        : 'Resend OTP'}
                  </button>

                  <p className="text-xs text-[#858585]">
                    Attempts remaining:{' '}
                    <span className="font-semibold text-[#FFC400]">
                      {3 - resendAttempts}
                    </span>
                  </p>
                </>
              ) : (
                <p className="text-sm text-red-400">
                  Maximum resend attempts reached. Please try again later.
                </p>
              )}

              <button
                type="button"
                onClick={onBackToLogin}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#858585] transition-colors hover:text-[#FFC400]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Login
              </button>
            </div>
          </div>
        );

      case 'reset':
        return (
          <div className="space-y-5 animate-fade-in">
            <div>
              <label htmlFor="newPassword" className={labelClass}>
                New Password
              </label>

              <div className="relative">
                <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#FFC400]" />

                <input
                  type={showNewPassword ? 'text' : 'password'}
                  id="newPassword"
                  name="newPassword"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className={`${inputClass} pr-12 ${
                    errors.newPassword ? 'border-red-500' : 'border-[#353535]'
                  }`}
                  placeholder="Enter new password"
                />

                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858585] transition-colors hover:text-[#FFC400]"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>

              {errors.newPassword && (
                <p className="mt-2 text-xs text-red-400">
                  {errors.newPassword}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm Password
              </label>

              <div className="relative">
                <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#FFC400]" />

                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className={`${inputClass} pr-12 ${
                    errors.confirmPassword
                      ? 'border-red-500'
                      : 'border-[#353535]'
                  }`}
                  placeholder="Confirm new password"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword ? 'Hide password' : 'Show password'
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858585] transition-colors hover:text-[#FFC400]"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>

              {errors.confirmPassword && (
                <p className="mt-2 text-xs text-red-400">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <button
              ref={buttonRef}
              type="button"
              disabled={isLoading}
              onClick={e => {
                createRipple(e);
                handleResetPassword();
              }}
              className="btn-animated btn-click btn-shine btn-glow flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD43B] via-[#FFC400] to-[#E6A800] px-4 py-4 text-sm font-bold text-black shadow-[0_8px_25px_rgba(255,196,0,0.16)] transition-all duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                  Resetting Password...
                </>
              ) : (
                <>
                  <Lock className="h-5 w-5" />
                  Reset Password
                </>
              )}
            </button>
          </div>
        );

      case 'success':
        return (
          <div className="space-y-6 text-center animate-fade-in">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#FFC400]/30 bg-[#FFC400]/10 shadow-[0_0_35px_rgba(255,196,0,0.15)]">
              <Check className="h-10 w-10 text-[#FFC400]" strokeWidth={2.5} />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white">
                Password Reset Successful!
              </h2>

              <p className="text-sm leading-relaxed text-[#858585]">
                Your password has been successfully updated. You can now log in
                using your new password.
              </p>
            </div>

            <button
              type="button"
              onClick={onBackToLogin}
              className="btn-animated btn-click btn-shine w-full rounded-xl bg-gradient-to-r from-[#FFD43B] to-[#E6A800] px-4 py-4 text-sm font-bold text-black transition-all duration-300 hover:-translate-y-0.5"
            >
              Back to Login
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <>
      {/* Rate limit modal */}
      {showRateLimitModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#353535] bg-[#181818] p-7 shadow-[0_25px_90px_rgba(0,0,0,0.75)]">
            <div className="absolute left-8 right-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-red-500 to-transparent" />

            <div className="mb-6 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/10">
                <AlertTriangle className="h-8 w-8 text-red-400" />
              </div>

              <h3 className="mb-3 text-xl font-bold text-white">
                Rate Limit Exceeded
              </h3>

              <p className="text-sm leading-relaxed text-[#858585]">
                {rateLimitMessage}
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowRateLimitModal(false)}
                className="w-full rounded-xl bg-gradient-to-r from-[#FFD43B] to-[#E6A800] px-4 py-3.5 text-sm font-bold text-black transition-all hover:brightness-110"
              >
                Try Again Later
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowRateLimitModal(false);
                  onBackToLogin();
                }}
                className="w-full rounded-xl border border-[#353535] bg-[#202020] px-4 py-3.5 text-sm font-semibold text-[#C7C7C7] transition-all hover:border-[#FFC400]/40 hover:text-[#FFC400]"
              >
                Back to Login
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main page */}
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080808] px-4 py-10 sm:px-6">

        {/* Background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-[#FFC400]/[0.07] blur-[130px]" />
          <div className="absolute -bottom-40 -right-40 h-[450px] w-[450px] rounded-full bg-[#FFC400]/[0.05] blur-[130px]" />

          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,196,0,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,196,0,0.35) 1px, transparent 1px)',
              backgroundSize: '55px 55px',
            }}
          />
        </div>

        <div className="relative z-10 w-full max-w-[460px]">

          {/* Back button */}
          {currentStep === 'email' && (
            <button
              type="button"
              onClick={onBackToLogin}
              className="group mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#858585] transition-colors hover:text-[#FFC400]"
            >
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              Back to Login
            </button>
          )}

          {/* Main card */}
          <div className="relative overflow-hidden rounded-2xl border border-[#353535] bg-[#181818]/95 p-6 shadow-[0_25px_90px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8">

            <div className="absolute left-8 right-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#FFC400] to-transparent" />

            {/* Header */}
            <div className="mb-8 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#FFC400]/25 bg-[#FFC400]/10">
                {currentStep === 'success' ? (
                  <Check className="h-8 w-8 text-[#FFC400]" />
                ) : currentStep === 'reset' ? (
                  <Lock className="h-8 w-8 text-[#FFC400]" />
                ) : currentStep === 'otp' ? (
                  <Key className="h-8 w-8 text-[#FFC400]" />
                ) : (
                  <Mail className="h-8 w-8 text-[#FFC400]" />
                )}
              </div>

              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#FFC400]/25 bg-[#FFC400]/[0.07] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFC400]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Secure Account Recovery
              </div>

              <img
                src={logoImage}
                alt="Venkat Fitness Center Logo"
                className="mx-auto mb-5 h-16 max-w-[150px] object-contain"
              />

              <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white">
                {getStepTitle()}
              </h1>

              <p className="mx-auto mt-3 max-w-[310px] text-sm leading-relaxed text-[#858585]">
                {getStepSubtitle()}
              </p>
            </div>

            {/* Progress indicator */}
            {currentStep !== 'success' && (
              <div className="mb-8 flex items-center justify-center gap-2">
                {(['email', 'otp', 'reset'] as Step[]).map((step, index) => {
                  const steps = ['email', 'otp', 'reset'];
                  const activeIndex = steps.indexOf(currentStep);
                  const completed = index < activeIndex;
                  const active = index === activeIndex;

                  return (
                    <React.Fragment key={step}>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition-all duration-300 ${
                          completed
                            ? 'border-[#FFC400] bg-[#FFC400] text-black'
                            : active
                              ? 'border-[#FFC400] bg-[#FFC400]/10 text-[#FFC400] shadow-[0_0_15px_rgba(255,196,0,0.15)]'
                              : 'border-[#353535] bg-[#202020] text-[#666]'
                        }`}
                      >
                        {completed ? <Check className="h-4 w-4" /> : index + 1}
                      </div>

                      {index < 2 && (
                        <div
                          className={`h-px w-10 transition-colors duration-300 ${
                            completed ? 'bg-[#FFC400]' : 'bg-[#353535]'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Step content */}
            <div>{renderStepContent()}</div>

            {/* Footer */}
            <div className="mt-8 border-t border-[#353535] pt-5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#666]">
                VENKAT FITNESS CENTER
              </p>
              <p className="mt-1 text-[10px] text-[#555]">
                Secure Account Protection
              </p>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#555]">
              Your security is our priority
            </p>
          </div>
        </div>

        <Toast
          message={toast.message}
          type={toast.type}
          isVisible={toast.isVisible}
          onClose={hideToast}
        />
      </div>
    </>
  );
};

export default ForgetPassword;
