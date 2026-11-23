//commet to push 

import React, { useState, useRef, useEffect } from 'react';
import { Eye, EyeOff, Lock, Phone } from 'lucide-react';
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
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState<string>('');
  const [showForgetPassword, setShowForgetPassword] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [toast, setToast] = useState<{
    isVisible: boolean;
    message: string;
    type: 'success' | 'error' | 'info';
  }>({
    isVisible: false,
    message: '',
    type: 'success'
  });
  
  // Add pulse animation when component mounts
  useEffect(() => {
    if (buttonRef.current) {
      buttonRef.current.classList.add('btn-pulse');
      
      // Remove pulse after a short delay
      setTimeout(() => {
        if (buttonRef.current) {
          buttonRef.current.classList.remove('btn-pulse');
        }
      }, 3000);
    }
  }, []);
  
  // Function to create ripple effect on button click
  const createRipple = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    
    const circle = document.createElement("span");
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;
    
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;
    circle.classList.add("ripple");
    
    // Remove existing ripples
    const ripples = button.getElementsByClassName("ripple");
    if (ripples.length > 0) {
      ripples[0].remove();
    }
    
    button.appendChild(circle);
    
    // Auto-remove ripple after animation completes
    setTimeout(() => {
      if (circle && circle.parentNode === button) {
        button.removeChild(circle);
      }
    }, 600);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error when user starts typing
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({
      isVisible: true,
      message,
      type
    });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }));
  };

  const validateForm = () => {
    const newErrors: { phone?: string; password?: string } = {};

    if (!formData.phone) {
      newErrors.phone = 'Phone number is required';
    }

    // Removed password validation - password is now optional

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    setLoginError('');

    try {
      console.log('Attempting login with:', { phone: formData.phone });
      const response = await loginUser({
        phone: formData.phone,
        password: formData.password
      });

      console.log('Login response:', response);

      if (response.success && response.token) {
        console.log('Login successful, calling onLogin...');
        
        // Directly call onLogin without showing any toast - user will be redirected to dashboard immediately
        onLogin(formData.phone, response.token);
      } else {
        console.log('Login failed with response:', response);
        setLoginError(response.message || 'Login failed');
        if (response.message) {
          showToast(response.message, 'error');
        }
      }
    } catch (error: any) {
      console.error('Login error:', error);
      const errorMessage = error.message || 'Login failed. Please check your credentials and try again.';
      setLoginError(errorMessage);
      showToast(errorMessage, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // If showing forget password, render ForgetPassword component
  if (showForgetPassword) {
    return (
      <ForgetPassword onBackToLogin={() => setShowForgetPassword(false)} />
    );
  }

  return (
    <div className="relative isolate min-h-screen bg-[#080D18] flex items-center justify-center px-4 py-8 sm:px-6 sm:py-10 overflow-hidden">
      {/* Background Pattern */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 top-[-10rem] h-[32rem] w-[32rem] rounded-full bg-[#087BEB]/10 blur-[110px]" />
        <div className="absolute -right-40 bottom-[-12rem] h-[34rem] w-[34rem] rounded-full bg-[#FF6500]/10 blur-[120px]" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%2300A6FF%22 fill-opacity=%220.045%22%3E%3Ccircle cx=%2230%22 cy=%2230%22 r=%222%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')]" />
      </div>

      <div className="relative w-full max-w-[460px]">
        {/* Login Card */}
        <div className="relative overflow-hidden rounded-[28px] border border-[#29415F]/80 bg-[#101927]/95 p-7 shadow-[0_28px_100px_rgba(0,0,0,0.58),0_0_45px_rgba(8,123,235,0.08)] backdrop-blur-2xl sm:p-9">
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#168BFF] to-[#FF6500]" />
          <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-[#087BEB]/[0.07] blur-3xl" />
          {/* Header */}
          <div className="relative mb-9 text-center">
            <div className="mx-auto mb-5 h-1 w-20 rounded-full bg-gradient-to-r from-[#087BEB] via-[#168BFF] to-[#FF6500] shadow-[0_0_18px_rgba(22,139,255,0.35)]" />
            <div className="mb-4 inline-flex h-24 w-24 items-center justify-center rounded-3xl border border-[#29415F]/70 bg-[#0B1422] shadow-[0_12px_32px_rgba(0,0,0,0.28)]">
              <img src={logoImage} alt="RC Fitness Studio Logo" className="h-[76px] w-[88px] object-contain drop-shadow-[0_8px_24px_rgba(8,123,235,0.28)]" />
            </div>
            <h1 className="mb-2 text-2xl font-extrabold sm:text-[28px]">
              <span className="bg-gradient-to-r from-[#168BFF] via-[#45A4FF] to-[#FF7A1A] bg-clip-text font-black tracking-[0.18em] text-transparent">RC FITNESS STUDIO</span>
            </h1>
            <p className="text-[13px] tracking-wide text-slate-400">Sign in to your RC Fitness Studio account</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="relative space-y-5">
            {/* Error Message */}
            {loginError && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                <p className="text-red-400 text-sm text-center">{loginError}</p>
              </div>
            )}

            {/* Phone Field */}
            <div>
              <label htmlFor="phone" className="mb-2 block text-[13px] font-semibold tracking-wide text-slate-200">
                Phone Number
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <Phone className="h-[18px] w-[18px] text-slate-500" />
                </div>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={`w-full rounded-xl border bg-[#0A1321] py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-500 shadow-inner shadow-black/10 outline-none transition-all duration-200 hover:border-[#426080] focus:border-[#168BFF] focus:ring-4 focus:ring-[#087BEB]/15 ${errors.phone ? 'border-red-500' : 'border-[#263B56]'}`}
                  placeholder="Enter your phone number"
                />
              </div>
              {errors.phone && (
                <p className="text-red-400 text-sm mt-1">{errors.phone}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="mb-2 block text-[13px] font-semibold tracking-wide text-slate-200">
                Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <Lock className="h-[18px] w-[18px] text-slate-500" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className={`w-full rounded-xl border bg-[#0A1321] py-3.5 pl-11 pr-12 text-sm text-white placeholder-slate-500 shadow-inner shadow-black/10 outline-none transition-all duration-200 hover:border-[#426080] focus:border-[#168BFF] focus:ring-4 focus:ring-[#087BEB]/15 ${errors.password ? 'border-red-500' : 'border-[#263B56]'}`}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 transition-colors hover:text-[#45A4FF]"
                >
                  {showPassword ? (
                    <EyeOff className="h-[18px] w-[18px]" />
                  ) : (
                    <Eye className="h-[18px] w-[18px]" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-400 text-sm mt-1">{errors.password}</p>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 cursor-pointer rounded border-[#334155] bg-[#0B1220] accent-[#168BFF] focus:ring-[#168BFF]"
                />
                <label htmlFor="remember-me" className="ml-2 block cursor-pointer text-xs font-medium text-slate-400">
                  Remember me
                </label>
              </div>
              <div className="text-xs">
                <button
                  type="button"
                  onClick={() => setShowForgetPassword(true)}
                  className="font-semibold text-[#45A4FF] underline-offset-4 transition-colors hover:text-[#FF8A3D] hover:underline"
                >
                  Forgot your password?
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              ref={buttonRef}
              type="submit"
              disabled={isLoading}
              onClick={createRipple}
              className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-[#087BEB] via-[#168BFF] to-[#FF6500] px-4 py-3.5 font-bold text-white shadow-[0_10px_28px_rgba(8,123,235,0.22)] outline-none transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(8,123,235,0.30)] focus:ring-2 focus:ring-[#45A4FF] focus:ring-offset-2 focus:ring-offset-[#101927] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 btn-animated btn-glow btn-click btn-shine"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Signing In...
                </div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-7 border-t border-[#263B56]/70 pt-5 text-center">
            <p className="text-xs tracking-wide text-slate-500">
              © 2026 RC Fitness Studio. All rights reserved.
            </p>

            
          </div>
        </div>

        {/* Bottom Decorative Elements */}
        <div className="absolute -bottom-5 left-1/2 h-px w-36 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#FF6500] to-transparent opacity-70" />
      </div>

      {/* Toast Component */}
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
