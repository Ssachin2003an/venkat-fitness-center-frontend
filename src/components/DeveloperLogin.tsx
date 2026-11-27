import React, { useState, useRef } from 'react';

import {

  Code,

  Eye,

  EyeOff,

  Terminal,

  Zap,

  Database,

  UserPlus,

  LogIn,

  Key,

  Mail,

  User,

  ArrowLeft,

  ShieldCheck,

} from 'lucide-react';

import { loginDeveloper, registerDeveloper } from '../utils/apiConfig';

import './DeveloperLogin.css';

import './ButtonAnimations.css';

import Toast from './ui/Toast';

interface DeveloperLoginProps {

  onLogin: (userData: any) => void;

}

const DeveloperLogin: React.FC<DeveloperLoginProps> = ({ onLogin }) => {

  const [isLoginMode, setIsLoginMode] = useState(true);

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

  const [toast, setToast] = useState<{

    isVisible: boolean;

    message: string;

    type: 'success' | 'error' | 'info';

  }>({

    isVisible: false,

    message: '',

    type: 'success',

  });

  const createRipple = (event: React.MouseEvent<HTMLButtonElement>) => {

    const button = event.currentTarget;

    const circle = document.createElement('span');

    const diameter = Math.max(button.clientWidth, button.clientHeight);

    const radius = diameter / 2;

    circle.style.width = circle.style.height = `${diameter}px`;

    circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;

    circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;

    circle.classList.add('ripple');

    const existingRipples = button.getElementsByClassName('ripple');

    if (existingRipples.length > 0) {

      existingRipples[0].remove();

    }

    button.appendChild(circle);

    setTimeout(() => {

      if (circle.parentNode === button) {

        button.removeChild(circle);

      }

    }, 600);

  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {

    const { name, value } = e.target;

    setFormData(prev => ({

      ...prev,

      [name]: value,

    }));

    if (error) setError('');

  };

  const toggleMode = (mode: boolean) => {

    setIsLoginMode(mode);

    setFormData({

      username: '',

      email: '',

      password: '',

      confirmPassword: '',

      accessToken: '',

    });

    setError('');

    setShowPassword(false);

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

    setToast(prev => ({

      ...prev,

      isVisible: false,

    }));

  };

  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();

    if (isLoginMode && (!formData.username || !formData.password)) {

      setError('Please fill in all required fields');

      return;

    }

    if (

      !isLoginMode &&

      (

        !formData.username ||

        !formData.email ||

        !formData.password ||

        !formData.confirmPassword ||

        !formData.accessToken

      )

    ) {

      setError('Please fill in all required fields');

      return;

    }

    if (!isLoginMode && formData.password !== formData.confirmPassword) {

      setError('Passwords do not match');

      return;

    }

    setIsLoading(true);

    setError('');

    try {

      if (isLoginMode) {

        const credentials = {

          username: formData.username,

          password: formData.password,

        };

        const response = await loginDeveloper(credentials);

        const userData = {

          ...response.user,

          role: 'Developer',

          isDeveloper: true,

        };

        localStorage.setItem('user', JSON.stringify(userData));

        localStorage.setItem('token', response.token);

        localStorage.setItem('isDeveloper', 'true');

        onLogin(userData);

      } else {

        if (formData.password.length < 8) {

          setError('Password must be at least 8 characters long');

          setIsLoading(false);

          return;

        }

        if (!formData.accessToken) {

          setError('Access token is required for developer signup');

          setIsLoading(false);

          return;

        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {

          setError('Please enter a valid email address');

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

        onLogin(userData);

      }

    } catch (err: any) {

      setError(err.message || 'Authentication failed');

      showToast(err.message || 'Authentication failed', 'error');

    } finally {

      setIsLoading(false);

    }

  };

  const handleBackToMain = () => {

    window.location.href = '/';

  };

  const inputClass =

    'w-full rounded-xl border border-[#514638] bg-[#211B16] px-4 py-3.5 text-sm text-white placeholder-[#A69A88] outline-none transition-all duration-300 hover:border-[#8F8066] focus:border-[#D5A64A] focus:ring-2 focus:ring-[#D5A64A]/15';

  const labelClass =

    'mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#F5F0E7]';

  return (

    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#171411] px-4 py-10 sm:px-6">

      {/* Background atmosphere \*/}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">

        <div className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-[#D5A64A]/[0.07] blur-[130px]" />

        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-[#D5A64A]/[0.05] blur-[140px]" />

        <div

          className="absolute inset-0 opacity-[0.035]"

          style={{

            backgroundImage:

              'linear-gradient(rgba(213,166,74,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(213,166,74,0.35) 1px, transparent 1px)',

            backgroundSize: '55px 55px',

          }}

        />

        <div className="absolute left-1/2 top-0 h-px w-[70%] -translate-x-1/2 bg-gradient-to-r from-transparent via-[#D5A64A]/50 to-transparent" />

      </div>

      <div className="relative z-10 w-full max-w-[460px]">

        {/* Brand heading \*/}

        <div className="mb-8 text-center">

          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D5A64A]/30 bg-[#D5A64A]/10 shadow-[0_0_35px_rgba(213,166,74,0.12)]">

            <Code className="h-8 w-8 text-[#D5A64A]" strokeWidth={1.8} />

          </div>

          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#D5A64A]/25 bg-[#D5A64A]/[0.07] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D5A64A]">

            <ShieldCheck className="h-3.5 w-3.5" />

            Authorized Personnel Only

          </div>

          <h1 className="font-display text-4xl font-bold uppercase tracking-wide text-white sm:text-5xl">

            Developer <span className="text-[#D5A64A]">Console</span>

          </h1>

          <p className="mt-3 text-sm text-[#B9AFA1]">

            Secure access to Venkat Fitness Center systems

          </p>

        </div>

        {/* Authentication card \*/}

        <div className="relative overflow-hidden rounded-2xl border border-[#514638] bg-[#211B16]/95 shadow-[0_25px_90px_rgba(0,0,0,0.65)] backdrop-blur-xl">

          <div className="absolute left-8 right-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D5A64A] to-transparent" />

          <div className="p-6 sm:p-8">

            {/* Mode selector \*/}

            <div className="mb-7 grid grid-cols-2 gap-1 rounded-xl border border-[#514638] bg-[#211B16] p-1.5">

              <button

                type="button"

                onClick={() => toggleMode(true)}

                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-all duration-300 ${

                  isLoginMode

                    ? 'bg-gradient-to-r from-[#E6BC68] to-[#B98732] text-black shadow-[0_4px_18px_rgba(213,166,74,0.18)]'

                    : 'text-[#B9AFA1] hover:bg-[#302820] hover:text-white'

                }`}

              >

                <LogIn className="h-4 w-4" />

                Login

              </button>

              <button

                type="button"

                onClick={() => toggleMode(false)}

                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-all duration-300 ${

                  !isLoginMode

                    ? 'bg-gradient-to-r from-[#E6BC68] to-[#B98732] text-black shadow-[0_4px_18px_rgba(213,166,74,0.18)]'

                    : 'text-[#B9AFA1] hover:bg-[#302820] hover:text-white'

                }`}

              >

                <UserPlus className="h-4 w-4" />

                Signup

              </button>

            </div>

            {/* Console identity \*/}

            <div className="mb-7 flex items-center gap-4 rounded-xl border border-[#514638] bg-[#211B16] p-4">

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D5A64A]/10 text-[#D5A64A]">

                <Terminal className="h-5 w-5" />

              </div>

              <div className="min-w-0 flex-1">

                <h2 className="text-sm font-bold text-white">

                  {isLoginMode ? 'Developer Authentication' : 'Create Developer Account'}

                </h2>

                <p className="mt-1 text-xs text-[#B9AFA1]">

                  {isLoginMode

                    ? 'Sign in with your developer credentials'

                    : 'Register using your authorized access token'}

                </p>

              </div>

              <div className="h-2 w-2 rounded-full bg-[#D5A64A] shadow-[0_0_12px_rgba(213,166,74,0.8)]" />

            </div>

            {/* Feature indicators \*/}

            <div className="mb-7 grid grid-cols-3 gap-3">

              {[

                { icon: Terminal, label: 'Console' },

                { icon: Database, label: 'Systems' },

                { icon: Zap, label: 'Secure' },

              ].map(({ icon: Icon, label }) => (

                <div

                  key={label}

                  className="flex flex-col items-center gap-2 rounded-xl border border-[#514638] bg-[#302820]/60 py-3 transition-all duration-300 hover:border-[#D5A64A]/40 hover:bg-[#D5A64A]/[0.05]"

                >

                  <Icon className="h-5 w-5 text-[#D5A64A]" />

                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B9AFA1]">

                    {label}

                  </span>

                </div>

              ))}

            </div>

            {/* Form \*/}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Username / Email \*/}

              <div>

                <label htmlFor="username" className={labelClass}>

                  {isLoginMode ? 'Email Address' : 'Username'}

                </label>

                <div className="relative">

                  <input

                    type={isLoginMode ? 'email' : 'text'}

                    id="username"

                    name="username"

                    value={formData.username}

                    onChange={handleInputChange}

                    className={`${inputClass} pr-12`}

                    placeholder={isLoginMode ? 'Enter your email address' : 'Choose a username'}

                    required

                    autoFocus

                  />

                  {isLoginMode ? (

                    <Mail className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B9AFA1]" />

                  ) : (

                    <User className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B9AFA1]" />

                  )}

                </div>

                {!isLoginMode && (

                  <p className="mt-2 text-xs text-[#B9AFA1]">

                    This will be your developer identification.

                  </p>

                )}

              </div>

              {/* Password \*/}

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

                    className={`${inputClass} pr-12`}

                    placeholder="Enter your password"

                    required

                  />

                  <button

                    type="button"

                    onClick={() => setShowPassword(!showPassword)}

                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#B9AFA1] transition-colors hover:text-[#D5A64A]"

                    aria-label={showPassword ? 'Hide password' : 'Show password'}

                  >

                    {showPassword ? (

                      <EyeOff className="h-5 w-5" />

                    ) : (

                      <Eye className="h-5 w-5" />

                    )}

                  </button>

                </div>

              </div>

              {/* Signup-only fields \*/}

              {!isLoginMode && (

                <>

                  <div>

                    <label htmlFor="confirmPassword" className={labelClass}>

                      Confirm Password

                    </label>

                    <div className="relative">

                      <input

                        type={showPassword ? 'text' : 'password'}

                        id="confirmPassword"

                        name="confirmPassword"

                        value={formData.confirmPassword}

                        onChange={handleInputChange}

                        className={`${inputClass} pr-12`}

                        placeholder="Confirm your password"

                        required

                      />

                      <LockIcon />

                    </div>

                  </div>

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

                        className={`${inputClass} pr-12`}

                        placeholder="Enter your email address"

                        required

                      />

                      <Mail className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B9AFA1]" />

                    </div>

                    <p className="mt-2 text-xs text-[#B9AFA1]">

                      Required for account verification.

                    </p>

                  </div>

                  <div>

                    <label htmlFor="accessToken" className={labelClass}>

                      Developer Access Token

                    </label>

                    <div className="relative">

                      <input

                        type="text"

                        id="accessToken"

                        name="accessToken"

                        value={formData.accessToken}

                        onChange={handleInputChange}

                        className={`${inputClass} pr-12`}

                        placeholder="Enter developer access token"

                        required

                      />

                      <Key className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D5A64A]" />

                    </div>

                    <p className="mt-2 text-xs text-[#B9AFA1]">

                      Required for developer account creation.

                    </p>

                  </div>

                </>

              )}

              {/* Error \*/}

              {error && (

                <div

                  role="alert"

                  className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/[0.08] p-4"

                >

                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />

                  <p className="text-sm text-red-400">{error}</p>

                </div>

              )}

              {/* Submit \*/}

              <button

                ref={buttonRef}

                type="submit"

                disabled={isLoading}

                onClick={createRipple}

                className="btn-animated btn-click btn-shine group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-[#E6BC68] via-[#D5A64A] to-[#B98732] px-5 py-4 text-sm font-bold text-black shadow-[0_8px_25px_rgba(213,166,74,0.16)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_35px_rgba(213,166,74,0.28)] disabled:cursor-not-allowed disabled:opacity-50"

              >

                {isLoading ? (

                  <>

                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-black/30 border-t-black" />

                    {isLoginMode ? 'Authenticating...' : 'Creating account...'}

                  </>

                ) : (

                  <>

                    <Code className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12" />

                    {isLoginMode

                      ? 'Access Developer Console'

                      : 'Create Developer Account'}

                  </>

                )}

              </button>

            </form>

            {/* Footer \*/}

            <div className="mt-7 border-t border-[#514638] pt-5 text-center">

              <p className="text-xs leading-relaxed text-[#B9AFA1]">

                {isLoginMode

                  ? 'Developer access for authorized personnel only.'

                  : 'Sign up for authorized developer access to Venkat Fitness Center systems.'}

              </p>

            </div>

          </div>

        </div>

        {/* Back to login \*/}

        <div className="mt-7 text-center">

          <button

            type="button"

            onClick={handleBackToMain}

            className="group inline-flex items-center gap-2 text-sm font-medium text-[#B9AFA1] transition-colors duration-200 hover:text-[#D5A64A]"

          >

            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />

            Back to Main Login

          </button>

        </div>

        <p className="mt-8 text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8F8066]">

          VENKAT FITNESS CENTER · DEVELOPER PORTAL

        </p>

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

const LockIcon = () => (

  <Key className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B9AFA1]" />

);

export default DeveloperLogin;
