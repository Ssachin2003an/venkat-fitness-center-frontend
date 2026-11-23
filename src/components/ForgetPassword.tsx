import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Key, Lock, Mail, Eye, EyeOff, Check } from 'lucide-react';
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
    type: 'success'
  });

  // Add pulse animation when component mounts
  useEffect(() => {
    if (buttonRef.current) {
      buttonRef.current.classList.add('btn-pulse');
      
      setTimeout(() => {
        if (buttonRef.current) {
          buttonRef.current.classList.remove('btn-pulse');
        }
      }, 3000);
    }
  }, [currentStep]);

  // Timer effect for resend OTP cooldown
  useEffect(() => {
    let interval: number;
    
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

  // Function to create ripple effect on button click
  const createRipple = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - button.offsetLeft - radius}px`;
    circle.style.top = `${event.clientY - button.offsetTop - radius}px`;
    circle.classList.add('ripple');

    const ripple = button.getElementsByClassName('ripple')[0];
    if (ripple) {
      ripple.remove();
    }

    button.appendChild(circle);
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({
      isVisible: true,
      message,
      type
    });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }));
  };

  const validateEmail = () => {
    const newErrors: any = {};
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
    const newErrors: any = {};
    
    if (!otp) {
      newErrors.otp = 'OTP is required';
    } else if (otp.length !== 6) {
      newErrors.otp = 'OTP must be 6 digits';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePasswords = () => {
    const newErrors: any = {};
    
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
        showToast(data.message || 'OTP sent successfully to your email', 'success');
        setCurrentStep('otp');
        setResendTimer(60); // 1 minute cooldown
        setCanResend(false);
        setResendAttempts(1); // First attempt is the initial send
      } else {
        // Check if it's rate limit exceeded
        if (data.statusCode === 429) {
          setRateLimitMessage(data.message);
          setShowRateLimitModal(true);
        } else {
          showToast(data.message || 'Failed to send OTP. Please try again.', 'error');
        }
      }
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      showToast('Failed to send OTP. Please check your connection and try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendAttempts >= 3) {
      showToast('Maximum resend attempts reached. Please try again later.', 'error');
      return;
    }

    if (!canResend) {
      showToast(`Please wait ${resendTimer} seconds before requesting another OTP`, 'info');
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
        setResendTimer(60); // Reset 1 minute cooldown
        setCanResend(false);
        showToast(data.message || 'OTP resent successfully to your email', 'success');
      } else {
        // Check if it's rate limit exceeded
        if (data.statusCode === 429) {
          setRateLimitMessage(data.message);
          setShowRateLimitModal(true);
        } else {
          showToast(data.message || 'Failed to resend OTP. Please try again.', 'error');
        }
      }
    } catch (error: any) {
      console.error('Error resending OTP:', error);
      showToast('Failed to resend OTP. Please check your connection and try again.', 'error');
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
          email: email,
          otp: otp 
        }),
      });

      const data = await response.json();

      if (data.success && data.statusCode === 200) {
        // Store the reset token for password reset
        setResetToken(data.data.resetToken);
        showToast(data.message || 'OTP verified successfully', 'success');
        setCurrentStep('reset');
      } else {
        // Handle invalid/expired OTP or other errors
        showToast(data.message || 'Invalid or expired OTP. Please try again.', 'error');
        
        // Clear the OTP field on error
        setOtp('');
      }
    } catch (error: any) {
      console.error('Error verifying OTP:', error);
      showToast('Failed to verify OTP. Please check your connection and try again.', 'error');
      
      // Clear the OTP field on network error
      setOtp('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!validatePasswords()) return;

    // Check if we have a reset token
    if (!resetToken) {
      showToast('Invalid session. Please start the password reset process again.', 'error');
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
          resetToken: resetToken,
          newPassword: newPassword 
        }),
      });

      const data = await response.json();

      if (data.success && data.statusCode === 200) {
        // Show success toast
        showToast(data.message || 'Password has been reset successfully. Please login with your new password.', 'success');
        
        // Set success step briefly
        setCurrentStep('success');
        
        // Auto-redirect to login after 2 seconds
        setTimeout(() => {
          onBackToLogin();
        }, 2000);
      } else {
        // Handle invalid/expired token or other errors
        if (data.statusCode === 400) {
          showToast(data.message || 'Invalid or expired reset token. Please request a new OTP.', 'error');
          
          // Reset to email step if token is invalid
          setCurrentStep('email');
          setResetToken('');
          setEmail('');
          setOtp('');
          setNewPassword('');
          setConfirmPassword('');
        } else {
          showToast(data.message || 'Failed to reset password. Please try again.', 'error');
        }
      }
    } catch (error: any) {
      console.error('Error resetting password:', error);
      showToast('Failed to reset password. Please check your connection and try again.', 'error');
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
        return 'Success';
      default:
        return 'Forgot Password';
    }
  };

  const getStepSubtitle = () => {
    switch (currentStep) {
      case 'email':
        return 'Enter your email to receive a verification code';
      case 'otp':
        return 'Enter the 6-digit code sent to your email';
      case 'reset':
        return 'Create a new secure password';
      case 'success':
        return 'Your password has been reset successfully';
      default:
        return '';
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 'email':
        return (
          <div className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-200 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 bg-[#242424] border rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-all duration-200 ${
                    errors.email ? 'border-red-500' : 'border-[#D4AF37] border-opacity-30'
                  }`}
                  placeholder="Enter your email address"
                />
              </div>
              {errors.email && (
                <p className="text-red-400 text-sm mt-1">{errors.email}</p>
              )}
            </div>

            <button
              ref={buttonRef}
              type="button"
              disabled={isLoading}
              onClick={(e) => {
                createRipple(e);
                handleSendOTP();
              }}
              className="w-full bg-[#D4AF37] hover:bg-[#c9a02a] text-black font-bold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#1a1a1a] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] btn-animated btn-glow btn-click btn-shine"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin mr-2"></div>
                  Sending OTP...
                </div>
              ) : (
                'Send OTP'
              )}
            </button>
          </div>
        );

      case 'otp':
        return (
          <div className="space-y-6">
            <div>
              <label htmlFor="otp" className="block text-sm font-medium text-gray-200 mb-2">
                Verification Code
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Key className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  id="otp"
                  name="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={`w-full pl-10 pr-4 py-3 bg-[#242424] border rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-all duration-200 text-center tracking-widest text-lg ${
                    errors.otp ? 'border-red-500' : 'border-[#D4AF37] border-opacity-30'
                  }`}
                  placeholder="000000"
                  maxLength={6}
                />
              </div>
              {errors.otp && (
                <p className="text-red-400 text-sm mt-1">{errors.otp}</p>
              )}
            </div>

            <button
              ref={buttonRef}
              type="button"
              disabled={isLoading}
              onClick={(e) => {
                createRipple(e);
                handleVerifyOTP();
              }}
              className="w-full bg-[#D4AF37] hover:bg-[#c9a02a] text-black font-bold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#1a1a1a] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] btn-animated btn-glow btn-click btn-shine"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin mr-2"></div>
                  Verifying...
                </div>
              ) : (
                'Verify OTP'
              )}
            </button>

            {/* Resend OTP and Back to Login */}
            <div className="text-center space-y-4">
              {/* Resend OTP Section */}
              <div className="border-t border-[#D4AF37] border-opacity-30 pt-4">
                {resendAttempts < 3 ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={!canResend || isLoading}
                      onClick={handleResendOTP}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 min-w-[140px] ${
                        canResend && !isLoading
                          ? 'bg-[#242424] hover:bg-[#2a2a2a] text-[#D4AF37] hover:text-[#c9a02a] cursor-pointer'
                          : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {isLoading ? (
                        'Resending...'
                      ) : resendTimer > 0 ? (
                        `Resend OTP (${Math.floor(resendTimer / 60)}:${(resendTimer % 60).toString().padStart(2, '0')})`
                      ) : (
                        'Resend OTP'
                      )}
                    </button>
                    
                    <div className="text-xs text-gray-400">
                      <p>
                        Attempts remaining: {3 - resendAttempts}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-red-400 text-sm">
                    Maximum resend attempts reached. Please try again later.
                  </p>
                )}
              </div>
              
              <button
                type="button"
                onClick={onBackToLogin}
                className="text-[#D4AF37] hover:text-[#c9a02a] transition-colors text-sm font-medium"
              >
                Back to Login
              </button>
            </div>
          </div>
        );

      case 'reset':
        return (
          <div className="space-y-6">
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-gray-200 mb-2">
                New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  id="newPassword"
                  name="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`w-full pl-10 pr-12 py-3 bg-[#242424] border rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-all duration-200 ${
                    errors.newPassword ? 'border-red-500' : 'border-[#D4AF37] border-opacity-30'
                  }`}
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-[#D4AF37] transition-colors"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
              {errors.newPassword && (
                <p className="text-red-400 text-sm mt-1">{errors.newPassword}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-200 mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-10 pr-12 py-3 bg-[#242424] border rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-all duration-200 ${
                    errors.confirmPassword ? 'border-red-500' : 'border-[#D4AF37] border-opacity-30'
                  }`}
                  placeholder="Confirm new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-[#D4AF37] transition-colors"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-red-400 text-sm mt-1">{errors.confirmPassword}</p>
              )}
            </div>

            <button
              ref={buttonRef}
              type="button"
              disabled={isLoading}
              onClick={(e) => {
                createRipple(e);
                handleResetPassword();
              }}
              className="w-full bg-[#D4AF37] hover:bg-[#c9a02a] text-black font-bold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#1a1a1a] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] btn-animated btn-glow btn-click btn-shine"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin mr-2"></div>
                  Resetting Password...
                </div>
              ) : (
                'Reset Password'
              )}
            </button>
          </div>
        );

      case 'success':
        return (
          <div className="text-center space-y-6">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-[#D4AF37] to-[#c9a02a] rounded-full flex items-center justify-center animate-pulse">
                <Check className="h-8 w-8 text-black" />
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-white text-lg font-medium">Password Reset Successful!</p>
              <p className="text-gray-300 text-sm">
                Your password has been successfully updated. You can now login with your new password.
              </p>
            </div>

            <button
              type="button"
              onClick={onBackToLogin}
              className="w-full bg-[#D4AF37] hover:bg-[#c9a02a] text-black font-bold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#1a1a1a] transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] btn-animated btn-glow btn-click btn-shine"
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
      {/* Rate Limit Exceeded Modal */}
      {showRateLimitModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-[#1a1a1a] rounded-xl shadow-2xl border border-[#D4AF37] border-opacity-20 p-8 max-w-md w-full mx-4 transform transition-all duration-300 scale-100">
            {/* Modal Header */}
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Rate Limit Exceeded</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                {rateLimitMessage}
              </p>
            </div>

            {/* Modal Actions */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowRateLimitModal(false)}
                className="w-full bg-[#D4AF37] hover:bg-[#c9a02a] text-black font-bold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#1a1a1a] transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Try Again Later
              </button>
              
              <button
                type="button"
                onClick={() => {
                  setShowRateLimitModal(false);
                  onBackToLogin();
                }}
                className="w-full bg-transparent border border-gray-600 text-gray-300 font-medium py-3 px-4 rounded-lg hover:bg-gray-700 hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-800 transition-all duration-200"
              >
                Back to Login
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="min-h-screen bg-black flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%23374151%22 fill-opacity=%220.05%22%3E%3Ccircle cx=%2230%22 cy=%2230%22 r=%222%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20"></div>

      <div className="relative w-full max-w-md">
        {/* Forget Password Card */}
        <div className="bg-[#1a1a1a] backdrop-blur-lg rounded-xl shadow-2xl border border-[#D4AF37] border-opacity-20 p-8 transform transition-all duration-500 ease-in-out">
          {/* Header */}
          <div className="text-center mb-8">
            {/* Back Button - only show on email step */}
            {currentStep === 'email' && (
              <div className="flex justify-start mb-4">
                <button
                  onClick={onBackToLogin}
                  className="flex items-center text-gray-400 hover:text-[#D4AF37] transition-colors group"
                >
                  <ArrowLeft className="h-4 w-4 mr-2 transition-transform group-hover:-translate-x-1" />
                  <span className="text-sm">Back to Login</span>
                </button>
              </div>
            )}

            {currentStep === 'success' && (
              <div className="inline-flex items-center justify-center mb-4">
                <div className="w-16 h-16 bg-gradient-to-r from-[#D4AF37] to-[#c9a02a] rounded-full flex items-center justify-center">
                  <Check className="h-8 w-8 text-black" />
                </div>
              </div>
            )}
            
            <img src={logoImage} alt="Dream Fit Logo" className="h-20 w-24 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">{getStepTitle()}</h1>
            <p className="text-gray-300 text-sm">{getStepSubtitle()}</p>
          </div>

          {/* Step Content */}
          <div className="transition-all duration-300 ease-in-out">
            {renderStepContent()}
          </div>


        </div>

        {/* Bottom Decorative Elements */}
        <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-60"></div>
      </div>

        {/* Toast Component */}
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
