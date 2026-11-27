
import React, { useState, useRef, useEffect } from 'react';
import { Eye, EyeOff, Lock, Phone, Dumbbell } from 'lucide-react';
import logoImage from './Images/logo.png';
import { loginUser } from '../utils/apiConfig';
import Toast from './ui/Toast';
import ForgetPassword from './ForgetPassword';
import './ButtonAnimations.css';

interface LoginProps {
  onLogin: (phone: string, token: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    phone: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showForgetPassword, setShowForgetPassword] = useState(false);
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

      const timeout = setTimeout(() => {
        buttonRef.current?.classList.remove('btn-pulse');
      }, 3000);

      return () => clearTimeout(timeout);
    }
  }, []);

  const createRipple = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const showToast = (
    message: string,
    type: 'success' | 'error' | 'info' = 'success'
  ) => {
    setToast({
      isVisible: true,
      message,
      type,
    });
  };

  const hideToast = () => {
    setToast((prev) => ({ ...prev, isVisible: false }));
  };

  const validateForm = () => {
    const newErrors: { phone?: string; password?: string } = {};

    if (!formData.phone) {
      newErrors.phone = 'Phone number is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    setLoginError('');

    try {
      const response = await loginUser({
        phone: formData.phone,
        password: formData.password,
      });

      if (response.success && response.token) {
        onLogin(formData.phone, response.token);
      } else {
        setLoginError(response.message || 'Login failed');

        if (response.message) {
          showToast(response.message, 'error');
        }
      }
    } catch (error: any) {
      console.error('Login error:', error);

      const errorMessage =
        error.message ||
        'Login failed. Please check your credentials and try again.';

      setLoginError(errorMessage);
      showToast(errorMessage, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (showForgetPassword) {
    return (
      <ForgetPassword
        onBackToLogin={() => setShowForgetPassword(false)}
      />
    );
  }

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#171411] px-4 py-8 sm:px-6">

      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-[#D5A64A]/[0.07] blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-[450px] w-[450px] rounded-full bg-[#D5A64A]/[0.05] blur-[120px]" />

        <div className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(#D5A64A 1px, transparent 1px), linear-gradient(90deg, #D5A64A 1px, transparent 1px)',
            backgroundSize: '45px 45px',
          }}
        />
      </div>

      <div className="relative w-full max-w-[460px]">

        {/* Login Card */}
        <div className="relative overflow-hidden rounded-[28px] border border-[#514538] bg-[#171411]/95 p-7 shadow-[0_28px_100px_rgba(0,0,0,0.7)] backdrop-blur-2xl sm:p-9">

          <div className="pointer-events-none absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D5A64A] to-transparent" />

          <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-[#D5A64A]/[0.06] blur-3xl" />

          {/* Header */}
          <div className="relative mb-9 text-center">

            <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-[#D5A64A]/35 bg-[#302820] shadow-[0_10px_35px_rgba(213,166,74,0.10)]">
              <img
                src={logoImage}
                alt="Venkat Fitness Center Logo"
                className="h-[76px] w-[88px] object-contain"
              />
            </div>

            <div className="mb-3 flex items-center justify-center gap-2">
              <Dumbbell className="h-4 w-4 text-[#D5A64A]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.35em] text-[#D5A64A]">
                Fitness • Strength • Lifestyle
              </span>
              <Dumbbell className="h-4 w-4 text-[#D5A64A]" />
            </div>

            <h1 className="mb-2 text-2xl font-black tracking-[0.12em] text-[#F5F0E7] sm:text-[28px]">
              VENKAT FITNESS CENTER
            </h1>

            <p className="text-[13px] tracking-wide text-[#B9AFA1]">
              Sign in to your fitness account
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="relative space-y-5">

            {loginError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
                <p className="text-center text-sm text-red-400">
                  {loginError}
                </p>
              </div>
            )}

            {/* Phone */}
            <div>
              <label
                htmlFor="phone"
                className="mb-2 block text-[13px] font-semibold tracking-wide text-[#F5F0E7]"
              >
                Phone Number
              </label>

              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                  <Phone className="h-[18px] w-[18px] text-[#D5A64A]" />
                </div>

                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={`w-full rounded-xl border bg-[#211C16] py-3.5 pl-12 pr-4 text-sm text-[#F5F0E7] placeholder-[#B9AFA1] outline-none transition-all duration-300 hover:border-[#D5A64A]/60 focus:border-[#D5A64A] focus:ring-4 focus:ring-[#D5A64A]/10 ${
                    errors.phone ? 'border-red-500' : 'border-[#514538]'
                  }`}
                  placeholder="Enter your phone number"
                />
              </div>

              {errors.phone && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.phone}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-[13px] font-semibold tracking-wide text-[#F5F0E7]"
              >
                Password
              </label>

              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                  <Lock className="h-[18px] w-[18px] text-[#D5A64A]" />
                </div>

                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full rounded-xl border border-[#514538] bg-[#211C16] py-3.5 pl-12 pr-12 text-sm text-[#F5F0E7] placeholder-[#B9AFA1] outline-none transition-all duration-300 hover:border-[#D5A64A]/60 focus:border-[#D5A64A] focus:ring-4 focus:ring-[#D5A64A]/10"
                  placeholder="Enter your password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#B9AFA1] transition-colors hover:text-[#D5A64A]"
                >
                  {showPassword ? (
                    <EyeOff className="h-[18px] w-[18px]" />
                  ) : (
                    <Eye className="h-[18px] w-[18px]" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me / Forgot Password */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">

              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 cursor-pointer rounded border-[#514538] bg-[#211C16] accent-[#D5A64A] focus:ring-[#D5A64A]"
                />

                <label
                  htmlFor="remember-me"
                  className="ml-2 cursor-pointer text-xs font-medium text-[#B9AFA1]"
                >
                  Remember me
                </label>
              </div>

              <button
                type="button"
                onClick={() => setShowForgetPassword(true)}
                className="text-xs font-semibold text-[#D5A64A] underline-offset-4 transition-colors hover:text-[#E8BD68] hover:underline"
              >
                Forgot your password?
              </button>
            </div>

            {/* Sign In */}
            <button
              ref={buttonRef}
              type="submit"
              disabled={isLoading}
              onClick={createRipple}
              className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-[#E8BD68] to-[#D5A64A] px-4 py-3.5 font-bold tracking-wide text-[#171411] shadow-[0_10px_28px_rgba(213,166,74,0.18)] outline-none transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(213,166,74,0.28)] focus:ring-2 focus:ring-[#D5A64A] focus:ring-offset-2 focus:ring-offset-[#171411] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 btn-animated btn-glow btn-click btn-shine"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-[#171411] border-t-transparent" />
                  Signing In...
                </div>
              ) : (
                'SIGN IN'
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-7 border-t border-[#514538] pt-5 text-center">
            <p className="text-xs tracking-wide text-[#B9AFA1]">
              © 2026 Venkat Fitness Center. All rights reserved.
            </p>
          </div>
        </div>

        <div className="absolute -bottom-5 left-1/2 h-px w-36 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#D5A64A] to-transparent opacity-70" />
      </div>

      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </div>
  );
};

export default Login;
