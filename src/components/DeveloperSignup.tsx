import React, { useState, useEffect, useRef } from 'react';

import { Eye, EyeOff, UserPlus, ArrowLeft, Key, Mail } from 'lucide-react';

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



const DeveloperSignup: React.FC<DeveloperSignupProps> = ({ onSignup, onSwitchToLogin }) => {

  // Initialize with username field first to ensure proper field order

  const [formData, setFormData] = useState({

    username: '',

    email: '',

    password: '',

    confirmPassword: '',

    accessToken: ''

  });



  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState('');

  const buttonRef = useRef<HTMLButtonElement>(null);

  const [passwordValidation, setPasswordValidation] = useState<PasswordValidation>({

    minLength: false,

    hasUppercase: false,

    hasLowercase: false,

    hasNumber: false,

    hasSpecialChar: false

  });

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



  // Check password strength whenever password changes

  useEffect(() => {

    validatePassword(formData.password);

  }, [formData.password]);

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

    // Focus on username field when component mounts

    const usernameField = document.getElementById('username');

    if (usernameField) {

      usernameField.focus();

    }

  }, []);



  const validatePassword = (password: string): void => {

    setPasswordValidation({

      minLength: password.length >= 8,

      hasUppercase: /[A-Z]/.test(password),

      hasLowercase: /[a-z]/.test(password),

      hasNumber: /[0-9]/.test(password),

      hasSpecialChar: /[^A-Za-z0-9]/.test(password)

    });

  };



  // Password strength is now directly calculated in the UI



  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {

    const { name, value } = e.target;

    setFormData(prev => ({

      ...prev,

      [name]: value

    }));

    if (error) setError('');

  };



  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();



    if (!formData.username || !formData.email || !formData.password || !formData.confirmPassword || !formData.accessToken) {

      setError('Please fill in all required fields');

      return;

    }



    if (formData.password !== formData.confirmPassword) {

      setError('Passwords do not match');

      return;

    }



    // Check if password meets all strength criteria

    const validationCount = Object.values(passwordValidation).filter(Boolean).length;

    if (validationCount < 3) {

      setError('Password is too weak. Please create a stronger password.');

      return;

    }



    // Validate email format

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {

      setError('Please enter a valid email address');

      return;

    }



    setIsLoading(true);

    setError('');



    try {

      // Validate access token is present

      if (!formData.accessToken) {

        setError('Access token is required for developer signup');

        setIsLoading(false);

        return;

      }



      const credentials = {

        username: formData.username,

        email: formData.email,

        password: formData.password,

        accessToken: formData.accessToken

      };



      const response = await registerDeveloper(credentials);



      const userData = {

        ...response.user,

        role: 'Developer',

        isDeveloper: true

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



  return (

    <div className="relative z-10 w-full max-w-[440px]">

      <div className="relative isolate overflow-hidden rounded-2xl border border-[#1D3553] bg-[#101927]/95 p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl">

        <div className="flex items-center justify-between mb-6">

          <button

            onClick={onSwitchToLogin}

            className="text-slate-300 hover:text-white flex items-center text-sm"

          >

            <ArrowLeft className="w-4 h-4 mr-1" />

            Back to Login

          </button>



          <div className="bg-gradient-to-r from-[#087BEB] via-[#168BFF] to-[#FF6500] rounded-full p-2">

            <UserPlus className="w-5 h-5 text-white" />

          </div>

        </div>



        <h2 className="text-2xl font-bold text-white mb-2">Developer Signup</h2>

        <p className="text-slate-300 mb-6">Create your developer account to access Future Fitness systems</p>



        {error && (

          <div className="bg-red-500/20 border border-red-500/50 text-red-100 px-4 py-2 rounded-lg mb-4">

            {error}

          </div>

        )}



        <form onSubmit={handleSubmit}>

          <div className="mb-4">

            <label htmlFor="username" className="block text-sm font-semibold text-white mb-1">

              Username

            </label>

            <div className="relative">

              <input

                type="text"

                id="username"

                name="username"

                value={formData.username}

                onChange={handleInputChange}

                className="w-full bg-[#0A1220] border border-[#087BEB]/50 rounded-lg py-2 px-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-[#168BFF]/50 focus:border-[#168BFF] transition-all duration-200"

                placeholder="Choose a username"

                required

                autoFocus

              />

              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#FF8A00]">

                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>

              </span>

            </div>

            <p className="text-xs text-[#FF8A00] mt-1">This will be your developer identification</p>

          </div>



          <div className="mb-4">

            <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1">

              Email Address

            </label>

            <div className="relative">

              <input

                type="email"

                id="email"

                name="email"

                value={formData.email}

                onChange={handleInputChange}

                className="w-full bg-[#0A1220] border border-[#26374D] rounded-lg py-2 px-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-[#168BFF]/50 focus:border-[#168BFF] transition-all duration-200"

                placeholder="Enter your email address"

                required

              />

              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">

                <Mail className="w-4 h-4" />

              </span>

            </div>

            <p className="text-xs text-slate-400 mt-1">Required for account verification</p>

          </div>



          <div className="mb-4">

            <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-1">

              Password

            </label>

            <div className="relative">

              <input

                type={showPassword ? 'text' : 'password'}

                id="password"

                name="password"

                value={formData.password}

                onChange={handleInputChange}

                className="w-full bg-[#0A1220] border border-[#26374D] rounded-lg py-2 px-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-[#168BFF]/50 focus:border-[#168BFF] transition-all duration-200"

                placeholder="Create a secure password"

                required

              />

              <button

                type="button"

                onClick={() => setShowPassword(!showPassword)}

                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"

              >

                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}

              </button>

            </div>



            {/* Password strength indicators */}

            <div className="mt-2">

              <div className="flex items-center justify-between mb-1">

                <span className="text-xs font-medium">Password Strength:</span>

                <span className={`text-xs font-medium ${Object.values(passwordValidation).filter(Boolean).length <= 2

                  ? 'text-red-500'

                  : Object.values(passwordValidation).filter(Boolean).length <= 4

                    ? 'text-yellow-500'

                    : 'text-green-500'

                  }`}>

                  {Object.values(passwordValidation).filter(Boolean).length <= 2

                    ? 'Weak'

                    : Object.values(passwordValidation).filter(Boolean).length <= 4

                      ? 'Moderate'

                      : 'Strong'}

                </span>

              </div>

              <div className="w-full bg-gray-700 rounded-full h-1.5">

                <div

                  className={`h-1.5 rounded-full ${Object.values(passwordValidation).filter(Boolean).length <= 2

                    ? 'bg-red-500 w-1/3'

                    : Object.values(passwordValidation).filter(Boolean).length <= 4

                      ? 'bg-yellow-500 w-2/3'

                      : 'bg-green-500 w-full'

                    }`}

                ></div>

              </div>



              <div className="grid grid-cols-2 gap-2 mt-2">

                <div className={`text-xs ${passwordValidation.minLength ? 'text-[#168BFF]' : 'text-slate-400'}`}>

                  ✓ At least 8 characters

                </div>

                <div className={`text-xs ${passwordValidation.hasUppercase ? 'text-[#168BFF]' : 'text-slate-400'}`}>

                  ✓ Uppercase letter

                </div>

                <div className={`text-xs ${passwordValidation.hasLowercase ? 'text-[#168BFF]' : 'text-slate-400'}`}>

                  ✓ Lowercase letter

                </div>

                <div className={`text-xs ${passwordValidation.hasNumber ? 'text-[#168BFF]' : 'text-slate-400'}`}>

                  ✓ Number

                </div>

                <div className={`text-xs ${passwordValidation.hasSpecialChar ? 'text-[#168BFF]' : 'text-slate-400'}`}>

                  ✓ Special character

                </div>

              </div>

            </div>

          </div>



          <div className="mb-4">

            <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-300 mb-1">

              Confirm Password

            </label>

            <input

              type={showPassword ? 'text' : 'password'}

              id="confirmPassword"

              name="confirmPassword"

              value={formData.confirmPassword}

              onChange={handleInputChange}

              className="w-full bg-[#0A1220] border border-[#26374D] rounded-lg py-2 px-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-[#168BFF]/50 focus:border-[#168BFF] transition-all duration-200"

              placeholder="Confirm your password"

              required

            />

            {formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword && (

              <p className="text-xs text-red-500 mt-1">Passwords do not match</p>

            )}

          </div>



          <div className="mb-6">

            <label htmlFor="accessToken" className="block text-sm font-medium text-slate-300 mb-1">

              Access Token

            </label>

            <div className="relative">

              <input

                type="text"

                id="accessToken"

                name="accessToken"

                value={formData.accessToken}

                onChange={handleInputChange}

                className="w-full bg-[#0A1220] border border-[#26374D] rounded-lg py-2 px-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-[#168BFF]/50 focus:border-[#168BFF] transition-all duration-200 pr-10"

                placeholder="Enter developer access token"

                required

              />

              <Key className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />

            </div>

            <p className="text-xs text-slate-400 mt-1">Required for developer account creation</p>

          </div>



          <button

            ref={buttonRef}

            type="submit"

            disabled={isLoading}

            onClick={createRipple}

            className="w-full bg-gradient-to-r from-[#087BEB] via-[#168BFF] to-[#FF6500] hover:from-[#0668CC] hover:via-[#087BEB] hover:to-[#E85B00] text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center btn-animated btn-glow-purple btn-click btn-shine"

          >

            {isLoading ? (

              <div className="flex items-center">

                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>

                Creating account...

              </div>

            ) : (

              <div className="flex items-center">

                <UserPlus className="w-5 h-5 mr-2" />

                Create Developer Account

              </div>

            )}

          </button>

        </form>



        <div className="mt-6 text-center">

          <p className="text-xs text-slate-400">

            By creating an account, you agree to the Future Fitness Developer Terms and Conditions

          </p>

        </div>

      </div>

    </div>

  );

};



export default DeveloperSignup;
