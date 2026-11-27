
import React, { useState, useEffect, useRef } from 'react';
import {
  Eye,
  EyeOff,
  UserPlus,
  ArrowLeft,
  Key,
  Mail,
  User,
  ShieldCheck,
  CheckCircle2,
  Dumbbell,
} from 'lucide-react';

import { registerDeveloper } from '../utils/apiConfig';
import './ButtonAnimations.css';

interface DeveloperSignupProps {
  onSignup: (userData: any) => void;
  onSwitchToLogin: () => void;
}

interface PasswordValidation {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

const DeveloperSignup: React.FC<DeveloperSignupProps> = ({
  onSignup,
  onSwitchToLogin,
}) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    accessToken: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [passwordValidation, setPasswordValidation] =
    useState<PasswordValidation>({
      minLength: false,
      hasUppercase: false,
      hasLowercase: false,
      hasNumber: false,
      hasSpecialChar: false,
    });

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

    const ripples = button.getElementsByClassName('ripple');
    if (ripples.length > 0) ripples[0].remove();

    button.appendChild(circle);

    setTimeout(() => {
      if (circle.parentNode === button) {
        button.removeChild(circle);
      }
    }, 600);
  };

  const validatePassword = (password: string): void => {
    setPasswordValidation({
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSpecialChar: /[^A-Za-z0-9]/.test(password),
    });
  };

  useEffect(() => {
    validatePassword(formData.password);
  }, [formData.password]);

  useEffect(() => {
    if (buttonRef.current) {
      buttonRef.current.classList.add('btn-pulse');

      const timeout = setTimeout(() => {
        buttonRef.current?.classList.remove('btn-pulse');
      }, 3000);

      return () => clearTimeout(timeout);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.username ||
      !formData.email ||
      !formData.password ||
      !formData.confirmPassword ||
      !formData.accessToken
    ) {
      setError('Please fill in all required fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const validationCount = Object.values(passwordValidation).filter(
      Boolean
    ).length;

    if (validationCount < 3) {
      setError('Password is too weak. Please create a stronger password.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (!formData.accessToken) {
        setError('Access token is required for developer signup');
        setIsLoading(false);
        return;
      }

      const credentials = {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        accessToken: formData.accessToken,
      };

      const response = await registerDeveloper(credentials);

      const userData = {
        ...response.user,
        role: 'Developer',
        isDeveloper: true,
      };

      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('token', response.token);
      localStorage.setItem('isDeveloper', 'true');

      onSignup(userData);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const strengthCount = Object.values(passwordValidation).filter(
    Boolean
  ).length;

  const strengthLabel =
    strengthCount <= 2
      ? 'Weak'
      : strengthCount <= 4
        ? 'Moderate'
        : 'Strong';

  const strengthColor =
    strengthCount <= 2
      ? 'bg-red-500'
      : strengthCount <= 4
        ? 'bg-[#D5A64A]'
        : 'bg-emerald-500';

  const inputClass =
    'w-full rounded-xl border border-[#353535] bg-[#101010] py-3 pl-4 pr-11 text-sm text-[#F5F0E7] placeholder-[#858585] outline-none transition-all duration-300 hover:border-[#D5A64A]/60 focus:border-[#D5A64A] focus:ring-4 focus:ring-[#D5A64A]/10';

  const labelClass =
    'mb-2 block text-[13px] font-semibold tracking-wide text-[#F5F0E7]';

  return (
    <div className="relative z-10 mx-auto w-full max-w-[480px] px-3 py-6">

      {/* Background Glow */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-[#D5A64A]/[0.06] blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#D5A64A]/[0.05] blur-[120px]" />
      </div>

      {/* Signup Card */}
      <div className="relative isolate overflow-hidden rounded-[26px] border border-[#353535] bg-[#171411]/95 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8">

        <div className="pointer-events-none absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D5A64A] to-transparent" />

        {/* Header */}
        <div className="mb-7 flex items-center justify-between">
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="flex items-center gap-2 text-sm font-medium text-[#B9AFA1] transition-colors hover:text-[#D5A64A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Login
          </button>

          <div className="rounded-xl border border-[#D5A64A]/30 bg-[#D5A64A]/10 p-2.5">
            <UserPlus className="h-5 w-5 text-[#D5A64A]" />
          </div>
        </div>

        {/* Title */}
        <div className="mb-7">
          <div className="mb-3 flex items-center gap-2">
            <Dumbbell className="h-4 w-4 text-[#D5A64A]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#D5A64A]">
              Venkat Fitness Center
            </span>
          </div>

          <h2 className="mb-2 text-2xl font-black tracking-wide text-[#F5F0E7]">
            Developer Signup
          </h2>

          <p className="text-sm leading-relaxed text-[#858585]">
            Create your developer account to access Future Fitness systems.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Username */}
          <div>
            <label htmlFor="username" className={labelClass}>
              Username
            </label>

            <div className="relative">
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                className={inputClass}
                placeholder="Choose a username"
                required
                autoFocus
              />

              <User className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D5A64A]" />
            </div>

            <p className="mt-1.5 text-xs text-[#858585]">
              This will be your developer identification.
            </p>
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className={labelClass}>
              Email Address
            </label>

            <div className="relative">
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={inputClass}
                placeholder="Enter your email address"
                required
              />

              <Mail className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D5A64A]" />
            </div>

            <p className="mt-1.5 text-xs text-[#858585]">
              Required for account verification.
            </p>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className={labelClass}>
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className={inputClass}
                placeholder="Create a secure password"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858585] transition-colors hover:text-[#D5A64A]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Password Strength */}
            <div className="mt-3 rounded-xl border border-[#353535] bg-[#101010] p-3">

              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#B9AFA1]">
                  Password Strength
                </span>

                <span
                  className={`text-xs font-bold ${
                    strengthCount <= 2
                      ? 'text-red-400'
                      : strengthCount <= 4
                        ? 'text-[#D5A64A]'
                        : 'text-emerald-400'
                  }`}
                >
                  {strengthLabel}
                </span>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-[#353535]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    strengthCount <= 2
                      ? 'w-1/3'
                      : strengthCount <= 4
                        ? 'w-2/3'
                        : 'w-full'
                  } ${strengthColor}`}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  ['minLength', 'At least 8 characters'],
                  ['hasUppercase', 'Uppercase letter'],
                  ['hasLowercase', 'Lowercase letter'],
                  ['hasNumber', 'Number'],
                  ['hasSpecialChar', 'Special character'],
                ].map(([key, label]) => {
                  const valid =
                    passwordValidation[key as keyof PasswordValidation];

                  return (
                    <div
                      key={key}
                      className={`flex items-center gap-1.5 text-[11px] ${
                        valid ? 'text-[#D5A64A]' : 'text-[#858585]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      {label}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className={labelClass}>
              Confirm Password
            </label>

            <input
              type={showPassword ? 'text' : 'password'}
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className={inputClass}
              placeholder="Confirm your password"
              required
            />

            {formData.password &&
              formData.confirmPassword &&
              formData.password !== formData.confirmPassword && (
                <p className="mt-1.5 text-xs text-red-400">
                  Passwords do not match.
                </p>
              )}
          </div>

          {/* Access Token */}
          <div>
            <label htmlFor="accessToken" className={labelClass}>
              Access Token
            </label>

            <div className="relative">
              <input
                type="text"
                id="accessToken"
                name="accessToken"
                value={formData.accessToken}
                onChange={handleInputChange}
                className={inputClass}
                placeholder="Enter developer access token"
                required
              />

              <Key className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D5A64A]" />
            </div>

            <p className="mt-1.5 text-xs text-[#858585]">
              Required for developer account creation.
            </p>
          </div>

          {/* Submit */}
          <button
            ref={buttonRef}
            type="submit"
            disabled={isLoading}
            onClick={createRipple}
            className="btn-animated btn-glow-purple btn-click btn-shine group relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-[#FFD43B] to-[#D5A64A] px-4 py-3.5 font-bold tracking-wide text-[#171411] shadow-[0_10px_28px_rgba(213,166,74,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(213,166,74,0.28)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <div className="flex items-center">
                <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-[#171411] border-t-transparent" />
                Creating account...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Create Developer Account
              </div>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 border-t border-[#353535] pt-5 text-center">
          <p className="text-xs leading-relaxed text-[#858585]">
            By creating an account, you agree to the Future Fitness Developer
            Terms and Conditions.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DeveloperSignup;
