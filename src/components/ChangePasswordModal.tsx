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

  const strengthLabel =
    formData.newPassword.length < 3 ? 'Weak' : formData.newPassword.length < 5 ? 'Moderate' : 'Strong';
  const strengthText =
    formData.newPassword.length < 3 ? 'text-red-400' : formData.newPassword.length < 5 ? 'text-vfc-warning' : 'text-vfc-yellow';
  const strengthBar =
    formData.newPassword.length < 3 ? 'bg-red-400 w-1/3' : formData.newPassword.length < 5 ? 'bg-vfc-warning w-2/3' : 'bg-vfc-yellow w-full';

  const eyeButton = 'absolute inset-y-0 right-0 flex items-center pr-3.5 text-vfc-grey transition-colors hover:text-vfc-yellow';

  return (
    <div className="vfc-overlay z-50">
      <div
        className={`vfc-modal max-w-md ${animateIn ? '' : 'opacity-0'}`}
        role="dialog"
        aria-modal="true"
        aria-label="Change Password"
      >
        {/* Header with close button */}
        <div className="vfc-modal-header">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-vfc-yellow/10 text-vfc-yellow">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="vfc-modal-title leading-none">Change Password</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="vfc-btn vfc-btn-icon vfc-btn-sm"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="vfc-modal-body scrollbar-thin space-y-5">
            <p className="text-sm text-vfc-muted">
              For your security, please enter your current password before setting a new one.
            </p>

            {/* Error message */}
            {error && (
              <div role="alert" className="animate-fade-in flex items-start rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-400">
                <AlertCircle className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-red-400" />
                <div>{error}</div>
              </div>
            )}

            {/* Current Password Field */}
            <div>
              <label htmlFor="currentPassword" className="vfc-label">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  id="currentPassword"
                  name="currentPassword"
                  value={formData.currentPassword}
                  onChange={handleInputChange}
                  className="vfc-input !pr-12"
                  placeholder="Enter your current password"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  className={eyeButton}
                >
                  {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* New Password Field */}
            <div>
              <label htmlFor="newPassword" className="vfc-label">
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
                  className="vfc-input !pr-12"
                  placeholder="Enter your new password (max 6 chars)"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  className={eyeButton}
                >
                  {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <p className="text-xs text-vfc-grey">Maximum 6 characters</p>
                {formData.newPassword && (
                  <div className="flex items-center">
                    <span className={`text-xs font-semibold ${strengthText}`}>{strengthLabel}</span>
                    <div className="ml-2 h-1.5 w-12 overflow-hidden rounded-full bg-vfc-elevated">
                      <div className={`h-full rounded-full transition-all duration-300 ${strengthBar}`}></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Confirm Password Field */}
            <div>
              <label htmlFor="confirmPassword" className="vfc-label">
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
                  className={`vfc-input !pr-12 ${!passwordsMatch ? 'is-invalid' : ''}`}
                  placeholder="Confirm your new password (max 6 chars)"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className={eyeButton}
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {formData.confirmPassword && (
                passwordsMatch ? (
                  <div className="mt-2 flex items-center">
                    <CheckCircle className="mr-1.5 h-4 w-4 text-[#5FD16F]" />
                    <p className="text-xs text-[#5FD16F]">Passwords match</p>
                  </div>
                ) : (
                  <div className="mt-2 flex items-center">
                    <AlertCircle className="mr-1.5 h-4 w-4 text-red-400" />
                    <p className="text-xs text-red-400">Passwords do not match</p>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="vfc-modal-footer">
            <button
              type="button"
              onClick={onClose}
              className="vfc-btn vfc-btn-secondary"
              disabled={isLoading}
            >
              <X className="h-4 w-4" /> Cancel
            </button>
            <button
              type="submit"
              className="vfc-btn vfc-btn-primary"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent"></div>
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" /> Update Password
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