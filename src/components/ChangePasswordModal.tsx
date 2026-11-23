import React, { useState, memo, useEffect } from 'react';
import { X, Save, Lock, EyeOff, Eye, CheckCircle, AlertCircle } from 'lucide-react';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { currentPassword: string, newPassword: string }) => Promise<void>;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = memo(({ isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordsMatch, setPasswordsMatch] = useState(true);
  const [animateIn, setAnimateIn] = useState(false);

  // Apply animation when modal opens
  useEffect(() => {
    if (isOpen) {
      setAnimateIn(true);
    } else {
      setAnimateIn(false);
    }
  }, [isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error when user types
    if (error) setError(null);

    // Check if passwords match when either newPassword or confirmPassword changes
    if (name === 'newPassword' || name === 'confirmPassword') {
      const otherField = name === 'newPassword' ? 'confirmPassword' : 'newPassword';
      setPasswordsMatch(value === formData[otherField as keyof typeof formData] || formData[otherField as keyof typeof formData] === '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('New passwords do not match');
      setPasswordsMatch(false);
      return;
    }

    if (formData.newPassword.length < 1) {
      setError('Please enter a new password');
      return;
    }

    if (formData.newPassword.length > 6) {
      setError('New password cannot exceed 6 characters');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await onSave({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      });

      // Reset form on success
      setFormData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });

      onClose();
    } catch (error: any) {
      setError(error.message || 'Failed to update password');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm">
      <div className={`bg-[#23292F] rounded-2xl shadow-2xl w-full max-w-md p-8 relative border border-gray-700 transition-all duration-300 ${animateIn ? 'opacity-100 transform-none' : 'opacity-0 -translate-y-4'}`}>
        {/* Header with close button */}
        <div className="flex justify-between items-center mb-3 pb-1">
          <div className="flex items-center">
            <div className="bg-[#D4AF37]/20 p-2 rounded-lg mr-3">
              <Lock className="h-6 w-6 text-[#D4AF37]" />
            </div>
            <h2 className="text-2xl font-bold text-white">
              Change Password
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-xl font-bold p-1.5 rounded-full hover:bg-gray-700 transition-all"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-gray-400 text-sm mb-6 border-b border-gray-700 pb-4">
          For your security, please enter your current password before setting a new one.
        </p>

        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/40 rounded-lg text-red-400 text-sm flex items-start animate-fadeIn">
            <AlertCircle className="h-5 w-5 mr-3 mt-0.5 text-red-400 flex-shrink-0" />
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Current Password Field */}
          <div>
            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-300 mb-2">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                id="currentPassword"
                name="currentPassword"
                value={formData.currentPassword}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-colors"
                placeholder="Enter your current password"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-[#D4AF37] transition-colors"
              >
                {showCurrentPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400" />
                )}
              </button>
            </div>
          </div>

          {/* New Password Field */}
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-300 mb-2">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                id="newPassword"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleInputChange}
                maxLength={6}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-colors"
                placeholder="Enter your new password (max 6 chars)"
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
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-gray-400">Maximum 6 characters</p>
              {formData.newPassword && (
                <div className="flex items-center">
                  <span className={`text-xs font-medium ${formData.newPassword.length < 3 ? 'text-red-400' : formData.newPassword.length < 5 ? 'text-yellow-400' : 'text-[#D4AF37]'}`}>
                    {formData.newPassword.length < 3 ? 'Weak' : formData.newPassword.length < 5 ? 'Moderate' : 'Strong'}
                  </span>
                  <div className="ml-2 w-8 h-1.5 rounded-full overflow-hidden bg-gray-700">
                    <div
                      className={`h-full ${formData.newPassword.length < 3 ? 'bg-red-400 w-1/3' : formData.newPassword.length < 5 ? 'bg-yellow-400 w-2/3' : 'bg-[#D4AF37] w-full'}`}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Confirm Password Field */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-2">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                maxLength={6}
                className={`w-full px-4 py-3 bg-gray-800/50 border text-white rounded-lg focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent ${!passwordsMatch ? 'border-red-500' : 'border-gray-600'
                  }`}
                placeholder="Confirm your new password (max 6 chars)"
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
            {formData.confirmPassword && (
              passwordsMatch ? (
                <div className="flex items-center mt-2">
                  <CheckCircle className="h-4 w-4 text-[#D4AF37] mr-1.5" />
                  <p className="text-[#D4AF37] text-xs">Passwords match</p>
                </div>
              ) : (
                <div className="flex items-center mt-2">
                  <AlertCircle className="h-4 w-4 text-red-400 mr-1.5" />
                  <p className="text-red-400 text-xs">Passwords do not match</p>
                </div>
              )
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end pt-5 mt-2 border-t border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 mr-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center shadow-sm"
              disabled={isLoading}
            >
              <X className="h-4 w-4 mr-2" /> Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#D4AF37] text-black rounded-lg hover:bg-[#c9a02a] transition-all flex items-center font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transform hover:scale-[1.02] active:scale-[0.98]"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin mr-2"></div>
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" /> Update Password
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

export default ChangePasswordModal;
