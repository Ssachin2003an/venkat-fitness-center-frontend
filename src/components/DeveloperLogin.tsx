import React, { useState, useEffect, useRef } from 'react';

import { Code, Eye, EyeOff, Terminal, Zap, Database, UserPlus, LogIn, Key, Mail } from 'lucide-react';

import { loginDeveloper, registerDeveloper } from '../utils/apiConfig';

import './DeveloperLogin.css';

import './ButtonAnimations.css';

import Toast from './ui/Toast';



interface DeveloperLoginProps {

  onLogin: (userData: any) => void;

}



const DeveloperLogin: React.FC<DeveloperLoginProps> = ({ onLogin }) => {

  // Toggle between login and signup modes

  const [isLoginMode, setIsLoginMode] = useState(true);



  // Form data for both login and signup

  const [formData, setFormData] = useState({

    username: '',

    email: '',

    password: '',

    confirmPassword: '', // Only used in signup mode

    accessToken: ''  // Only used in signup mode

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

    type: 'success'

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



  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {

    const { name, value } = e.target;

    setFormData(prev => ({

      ...prev,

      [name]: value

    }));

    if (error) setError('');

  };



  // Toggle between login and signup modes

  const toggleMode = (mode: boolean) => {

    setIsLoginMode(mode);

    // Reset form data and errors when switching modes

    setFormData({

      username: '',

      email: '',

      password: '',

      confirmPassword: '',

      accessToken: ''

    });

    setError('');

  };



  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();



    if (isLoginMode && (!formData.username || !formData.password)) {

      setError('Please fill in all required fields');

      return;

    }



    if (!isLoginMode && (!formData.username || !formData.email || !formData.password || !formData.confirmPassword || !formData.accessToken)) {

      setError('Please fill in all required fields');

      return;

    }



    // Additional validation for signup mode

    if (!isLoginMode && formData.password !== formData.confirmPassword) {

      setError('Passwords do not match');

      return;

    }



    setIsLoading(true);

    setError('');



    try {

      if (isLoginMode) {

        // Login mode (using email)

        const credentials = {

          username: formData.username, // This will now be the email value in login mode

          password: formData.password

        };



        const response = await loginDeveloper(credentials);



        const userData = {

          ...response.user,

          role: 'Developer',

          isDeveloper: true

        };



        localStorage.setItem('user', JSON.stringify(userData));

        localStorage.setItem('token', response.token);

        localStorage.setItem('isDeveloper', 'true');



        // Directly log in without showing success toast

        onLogin(userData);

      } else {

        // Signup mode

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



        // Validate email format

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {

          setError('Please enter a valid email address');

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



        // Directly log in without showing success toast

        onLogin(userData);

      }

    } catch (err: any) {

      setError(err.message || 'Authentication failed');

      // Also show toast for errors

      showToast(err.message || 'Authentication failed', 'error');

    } finally {

      setIsLoading(false);

    }

  };



  // Add useEffect for animated stars and button pulse

  useEffect(() => {

    // Create random stars in the background

    const createStars = () => {

      const starContainer = document.querySelector('.comet-container');

      if (!starContainer) return;



      // Clear existing stars

      const existingStars = starContainer.querySelectorAll('.star');

      existingStars.forEach(star => star.remove());



      // Create new stars

      for (let i = 0;i < 20;i++) {

        const star = document.createElement('div');

        star.classList.add('star');

        star.style.top = `${Math.random() * 100}%`;

        star.style.left = `${Math.random() * 100}%`;

        star.style.width = `${1 + Math.random() * 2}px`;

        star.style.height = star.style.width;

        star.style.opacity = `${0.3 + Math.random() * 0.7}`;

        star.style.animationDelay = `${Math.random() * 5}s`;

        starContainer.appendChild(star);

      }

    };



    createStars();

    // Add pulse animation to button when component mounts

    if (buttonRef.current) {

      buttonRef.current.classList.add('btn-pulse');

      // Remove pulse after a short delay

      setTimeout(() => {

        if (buttonRef.current) {

          buttonRef.current.classList.remove('btn-pulse');

        }

      }, 3000);

    }



    // Clean up

    return () => {

      const starContainer = document.querySelector('.comet-container');

      if (starContainer) {

        const existingStars = starContainer.querySelectorAll('.star');

        existingStars.forEach(star => star.remove());

      }

    };

  }, []);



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



  const handleBackToMain = () => {

    window.location.href = '/';

  };



  return (

    <div className="relative isolate min-h-screen overflow-hidden bg-[#080D18] flex items-center justify-center p-4 sm:p-6">

      {/* Background Effects */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">

        <div className="absolute -top-40 -right-40 w-80 h-80 bg-[#087BEB]/15 rounded-full blur-3xl"></div>

        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-[#FF6500]/15 rounded-full blur-3xl"></div>

        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#087BEB]/10 rounded-full blur-3xl"></div>

      </div>



      <div className="relative z-10 w-full max-w-[440px]">

        {/* Developer Badge */}

        <div className="text-center mb-7">

          <div className="inline-flex items-center gap-2 rounded-full border border-[#168BFF]/30 bg-[#111B2B] px-4 py-2 text-xs font-semibold tracking-wide text-[#DCEBFF] shadow-[0_0_24px_rgba(8,123,235,0.14)] mb-4">

            <Code className="w-4 h-4 mr-2" />

            Developer Access Portal

          </div>

          <h1 className="text-3xl font-bold text-white mb-2">

            Dev Console

          </h1>

          <p className="text-gray-300">

            Secure developer authentication required

          </p>

        </div>



        {/* Login Card with Comet Animation */}

        <div className="relative isolate overflow-hidden rounded-2xl border border-[#1D3553] bg-[#101927]/95 p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl before:pointer-events-none before:absolute before:left-8 before:right-8 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-[#168BFF] before:to-[#FF6500]">

          {/* Comet Animation */}

          <div className="comet-container pointer-events-none absolute inset-0 z-0 overflow-hidden">

            <div className="comet comet-1"></div>

            <div className="comet comet-2"></div>

            <div className="comet comet-3"></div>

            <div className="nebula nebula-1"></div>

            <div className="nebula nebula-2"></div>

            <div className="glow"></div>

          </div>

          <div className="relative z-10">

            {/* Toggle Buttons */}

            <div className="flex rounded-lg bg-[#080F1B] border border-[#24364D] p-1 mb-6">

              <button

                type="button"

                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center btn-click ${isLoginMode

                  ? 'bg-gradient-to-r from-[#087BEB] via-[#168BFF] to-[#FF6500] text-white shadow-lg btn-animated'

                  : 'text-slate-400 hover:text-white hover:bg-[#17263A]'

                  }`}

                onClick={(e) => {

                  if (!isLoginMode) {

                    createRipple(e as React.MouseEvent<HTMLButtonElement>);

                    toggleMode(true);

                  }

                }}

              >

                <LogIn className="w-4 h-4 mr-2" />

                Login

              </button>

              <button

                type="button"

                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center btn-click ${!isLoginMode

                  ? 'bg-gradient-to-r from-[#087BEB] via-[#168BFF] to-[#FF6500] text-white shadow-lg btn-animated'

                  : 'text-slate-400 hover:text-white hover:bg-[#17263A]'

                  }`}

                onClick={(e) => {

                  if (isLoginMode) {

                    createRipple(e as React.MouseEvent<HTMLButtonElement>);

                    toggleMode(false);

                  }

                }}

              >

                <UserPlus className="w-4 h-4 mr-2" />

                Signup

              </button>

            </div>



            {/* Header Icons */}

            <div className="flex justify-center space-x-4 mb-6">

              <div className="bg-[#087BEB]/15 p-3 rounded-lg">

                <Terminal className="w-6 h-6 text-[#FF8A00]" />

              </div>

              <div className="bg-[#FF6500]/15 p-3 rounded-lg">

                <Database className="w-6 h-6 text-[#FF8A00]" />

              </div>

              <div className="bg-[#087BEB]/15 p-3 rounded-lg">

                <Zap className="w-6 h-6 text-[#168BFF]" />

              </div>

            </div>



            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Email/Username Field - shows Email label in login mode, Username in signup mode */}

              <div>

                <label htmlFor="username" className="block text-sm font-semibold text-white mb-2">

                  {isLoginMode ? 'Email' : 'Username'}

                </label>

                <div className="relative">

                  <input

                    type={isLoginMode ? "email" : "text"}

                    id="username"

                    name="username"

                    value={formData.username}

                    onChange={handleInputChange}

                    className={`w-full px-4 py-3 ${isLoginMode ? 'bg-[#0A1220] border border-[#26374D]' : 'bg-[#1a1a1a]/20 border-2 border-[#087BEB]/40'} rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#168BFF] focus:border-transparent transition-all duration-200`}

                    placeholder={isLoginMode ? "Enter your email" : "Choose a username"}

                    required

                    autoFocus

                  />

                  <span className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${isLoginMode ? 'text-slate-400' : 'text-[#FF8A00]'}`}>

                    {isLoginMode ?

                      <Mail className="w-4 h-4" /> :

                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>

                    }

                  </span>

                </div>

                {!isLoginMode && <p className="text-xs text-[#FF8A00] mt-1">This will be your developer identification</p>}

              </div>







              {/* Password Field */}

              <div>

                <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">

                  Password

                </label>

                <div className="relative">

                  <input

                    type={showPassword ? 'text' : 'password'}

                    id="password"

                    name="password"

                    value={formData.password}

                    onChange={handleInputChange}

                    className="w-full px-4 py-3 bg-[#0A1220] border border-[#26374D] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#168BFF] focus:border-transparent transition-all duration-200 pr-12"

                    placeholder="Enter your password"

                    required

                  />

                  <button

                    type="button"

                    onClick={() => setShowPassword(!showPassword)}

                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white transition-colors"

                  >

                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}

                  </button>

                </div>

              </div>



              {/* Confirm Password Field - Only shown in signup mode */}

              {!isLoginMode && (

                <>

                  <div>

                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-300 mb-2">

                      Confirm Password

                    </label>

                    <div className="relative">

                      <input

                        type={showPassword ? 'text' : 'password'}

                        id="confirmPassword"

                        name="confirmPassword"

                        value={formData.confirmPassword}

                        onChange={handleInputChange}

                        className="w-full px-4 py-3 bg-[#0A1220] border border-[#26374D] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#168BFF] focus:border-transparent transition-all duration-200 pr-12"

                        placeholder="Confirm your password"

                        required

                      />

                    </div>

                  </div>



                  {/* Email Field - Only for signup */}

                  <div>

                    <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">

                      Email Address

                    </label>

                    <div className="relative">

                      <input

                        type="email"

                        id="email"

                        name="email"

                        value={formData.email}

                        onChange={handleInputChange}

                        className="w-full px-4 py-3 bg-[#0A1220] border border-[#26374D] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#168BFF] focus:border-transparent transition-all duration-200"

                        placeholder="Enter your email address"

                        required

                      />

                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400">

                        <Mail className="w-4 h-4" />

                      </span>

                    </div>

                    <p className="text-xs text-slate-400 mt-1">Required for account verification</p>

                  </div>



                  {/* Access Token Field - Only for signup */}

                  <div>

                    <label htmlFor="accessToken" className="block text-sm font-medium text-slate-300 mb-2">

                      Access Token

                    </label>

                    <div className="relative">

                      <input

                        type="text"

                        id="accessToken"

                        name="accessToken"

                        value={formData.accessToken}

                        onChange={handleInputChange}

                        className="w-full px-4 py-3 bg-[#0A1220] border border-[#26374D] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#168BFF] focus:border-transparent transition-all duration-200"

                        placeholder="Enter developer access token"

                        required

                      />

                      <Key className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400" />

                    </div>

                    <p className="text-xs text-slate-400 mt-1">Required for developer account creation</p>

                  </div>

                </>

              )}



              {/* Error Display */}

              {error && (

                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">

                  <p className="text-red-400 text-sm">{error}</p>

                </div>

              )}



              {/* Submit Button */}

              <button

                ref={buttonRef}

                type="submit"

                disabled={isLoading}

                onClick={createRipple}

                className="w-full bg-gradient-to-r from-[#087BEB] via-[#168BFF] to-[#FF6500] hover:from-[#0668CC] hover:via-[#087BEB] hover:to-[#E85B00] text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center btn-animated btn-glow-blue btn-click btn-shine"

              >

                {isLoading ? (

                  <div className="flex items-center">

                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>

                    {isLoginMode ? 'Authenticating...' : 'Creating account...'}

                  </div>

                ) : (

                  <div className="flex items-center">

                    <Code className="w-5 h-5 mr-2" />

                    {isLoginMode ? 'Access Developer Console' : 'Create Developer Account'}

                  </div>

                )}

              </button>

            </form>



            {/* Footer */}

            <div className="mt-6 text-center">

              <p className="text-xs text-slate-400">

                {isLoginMode

                  ? "Developer access for authorized personnel only"

                  : "Sign up for developer access to Future Fitness systems"

                }

              </p>

            </div>

          </div>

        </div>



        {/* Back to Main Login */}

        <div className="text-center mt-6">

          <button

            onClick={handleBackToMain}

            className="text-gray-300 hover:text-white text-sm transition-colors duration-200"

          >

            ← Back to Main Login

          </button>

        </div>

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



export default DeveloperLogin;
