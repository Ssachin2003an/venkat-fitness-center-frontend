import React, { useState, memo, useEffect } from 'react';
import { X, Save, Edit, User, AlertCircle } from 'lucide-react';
import Toast from './ui/Toast';
import CustomCalendar from './ui/CustomCalendar';
import { fetchCurrentUser, updateMe } from '../utils/apiConfig';

interface UserDetails {
  id: number;
  fullName: string;
  gender: string;
  email: string;
  phone: string;
  role: string;
  branchName: string;
  dob: string;
  createdAt: string;
  roleTitle?: string; // For backward compatibility
  joinDate?: string; // For backward compatibility
}

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUserUpdated?: () => void; // Optional callback when user data is updated
  user?: {
    id: number;
    fullName: string;
    gender?: string;
    email?: string;
    phone?: string;
    role?: string;
    roleTitle?: string;
    branchName?: string;
    dob?: string;
    joinDate?: string;
    createdDate?: string;
    dateOfBirth?: string;
  };
}

// Default user details to prevent null issues
const defaultUser: UserDetails = {
  id: 1,
  fullName: '',
  gender: '',
  email: '',
  phone: '',
  role: '',
  branchName: '',
  dob: '',
  createdAt: '',
  roleTitle: ''
};

// Memoize the component to prevent unnecessary re-renders
const ProfileModal: React.FC<ProfileModalProps> = memo(({ isOpen, onClose, onUserUpdated, user: userProp }) => {
  const [user, setUser] = useState<UserDetails>(defaultUser);
  const [isEditing, setIsEditing] = useState(false);
  const [editableUser, setEditableUser] = useState<UserDetails>(defaultUser);
  const [isLoading, setIsLoading] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);
  const [toastConfig, setToastConfig] = useState({
    message: '',
    type: 'success' as 'success' | 'error' | 'info',
    isVisible: false
  });
  const [error, setError] = useState<string | null>(null);

  // Initialize with user prop if available
  useEffect(() => {
    if (userProp) {
      setUser({
        id: userProp.id || 0,
        fullName: userProp.fullName || '',
        gender: userProp.gender || '',
        email: userProp.email || '',
        phone: userProp.phone || '',
        role: userProp.role || '',
        roleTitle: userProp.roleTitle || '',
        branchName: userProp.branchName || '',
        dob: userProp.dateOfBirth || userProp.dob || '',
        createdAt: userProp.createdDate || userProp.joinDate || ''
      });

      setEditableUser({
        id: userProp.id || 0,
        fullName: userProp.fullName || '',
        gender: userProp.gender || '',
        email: userProp.email || '',
        phone: userProp.phone || '',
        role: userProp.role || '',
        roleTitle: userProp.roleTitle || '',
        branchName: userProp.branchName || '',
        dob: userProp.dateOfBirth || userProp.dob || '',
        createdAt: userProp.createdDate || userProp.joinDate || ''
      });
    }
  }, [userProp]);

  // Apply animation when modal opens
  useEffect(() => {
    if (isOpen) {
      setAnimateIn(true);
      // Only fetch user details when modal opens and no user prop is provided
      // This will be triggered when user clicks "My Profile"
      if (!userProp) {
        loadUserDetails();
      }
    } else {
      setAnimateIn(false);
    }
  }, [isOpen, userProp]);

  // Set editable user when user data changes
  useEffect(() => {
    setEditableUser({ ...user });
  }, [user]);

  const loadUserDetails = async () => {
    // If user prop is available, don't fetch from API
    if (userProp) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Fetch user details from API
      const responseData = await fetchCurrentUser();

      if (responseData.success && responseData.data) {
        // Map API response to user object
        const userData: UserDetails = {
          id: responseData.data.id || 1,
          fullName: responseData.data.fullName || '',
          role: responseData.data.role || '',
          email: responseData.data.email || '', // Using the email field from API
          phone: responseData.data.phone || '',
          gender: responseData.data.gender || '',
          dob: responseData.data.dob || '',
          branchName: responseData.data.branchName || '',
          createdAt: responseData.data.createdAt || '',
          // For backward compatibility
          roleTitle: responseData.data.role || '',
          joinDate: responseData.data.createdAt || ''
        };

        setUser(userData);
        console.log('User details fetched successfully:', userData);
      } else {
        throw new Error(responseData.message || 'Failed to retrieve user details');
      }
    } catch (error: any) {
      console.error('Error fetching user details:', error);
      setError(error.message || 'An error occurred while fetching your profile');

      // Show error toast
      setToastConfig({
        message: error.message || 'Failed to load profile',
        type: 'error',
        isVisible: true
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Function to force fetch user details even when userProp is provided
  const fetchAndUpdateUserDetails = async () => {
    setError(null);

    try {
      // Fetch user details from API
      const responseData = await fetchCurrentUser();

      if (responseData.success && responseData.data) {
        // Map API response to user object
        const userData: UserDetails = {
          id: responseData.data.id || 1,
          fullName: responseData.data.fullName || '',
          role: responseData.data.role || '',
          email: responseData.data.email || '', // Using the email field from API
          phone: responseData.data.phone || '',
          gender: responseData.data.gender || '',
          dob: responseData.data.dob || '',
          branchName: responseData.data.branchName || '',
          createdAt: responseData.data.createdAt || '',
          // For backward compatibility
          roleTitle: responseData.data.role || '',
          joinDate: responseData.data.createdAt || ''
        };

        setUser(userData);
        console.log('User details refreshed after update:', userData);
      } else {
        throw new Error(responseData.message || 'Failed to retrieve updated user details');
      }
    } catch (error: any) {
      console.error('Error fetching updated user details:', error);
      // Don't show error toast here as user has already been notified of successful update
      // Just log the error for debugging
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditableUser(prev => ({ ...prev, [name]: value }));
    // Clear any previous error
    if (error) setError(null);
  };

  const handleSave = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Prepare the data to send to the API - only include changed fields
      const updateData: any = {};

      // Only include fields that have been modified
      if (editableUser.email !== user.email) {
        updateData.email = editableUser.email;
      }
      if (editableUser.phone !== user.phone) {
        updateData.phone = editableUser.phone;
      }
      if (editableUser.gender !== user.gender) {
        updateData.gender = editableUser.gender;
      }
      if (editableUser.dob !== user.dob) {
        updateData.dob = editableUser.dob;
      }

      // If no fields were changed, show message and return
      if (Object.keys(updateData).length === 0) {
        setToastConfig({
          message: 'No changes detected to save',
          type: 'info',
          isVisible: true
        });
        setIsLoading(false);
        return;
      }

      // Make the API call
      const response = await updateMe(updateData);

      if (response.success) {
        // Force refresh user data from API to show updated information
        await fetchAndUpdateUserDetails();

        // Notify parent component about the update
        if (onUserUpdated) {
          onUserUpdated();
        }

        // Show success toast
        setToastConfig({
          message: response.message || 'Profile updated successfully',
          type: 'success',
          isVisible: true
        });
        setIsEditing(false);
      } else {
        throw new Error(response.message || 'Failed to update profile');
      }
    } catch (error: any) {
      console.error('Error updating profile:', error);

      // Check if it's the email conflict error and display specific message
      const errorMessage = error.message || 'An error occurred while updating your profile';
      const isEmailConflictError = errorMessage === "Email already exists for another user";

      setError(errorMessage);

      // Show error toast with the specific message
      setToastConfig({
        message: errorMessage,
        type: 'error',
        isVisible: true
      });

      // If it's an email conflict error, refresh the user data from API
      if (isEmailConflictError) {
        try {
          await fetchAndUpdateUserDetails();
          console.log('User data refreshed after email conflict error');
        } catch (refreshError) {
          console.error('Failed to refresh user data after email conflict:', refreshError);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const readOnlyField = 'flex min-h-[48px] items-center rounded-xl border border-[#3A3024] bg-[#100E0B] px-4 py-3 text-sm font-medium text-[#F5F0E7] shadow-inner shadow-black/20';

  const roleBadgeClass =
    user.role === 'Trainer'
      ? 'vfc-badge-gold'
      : user.role === 'Admin'
        ? 'vfc-badge-neutral'
        : 'vfc-badge-gold';

  return (
    <div className="vfc-overlay z-50">
      <div
        className={`vfc-modal w-full max-w-2xl overflow-hidden rounded-2xl border border-[#5A4524] bg-[#171411] shadow-[0_28px_90px_rgba(0,0,0,0.7)] ${animateIn ? '' : 'opacity-0'}`}
        role="dialog"
        aria-modal="true"
        aria-label="My Profile"
      >
        {/* Header with close button */}
        <div className="vfc-modal-header border-b border-[#3A3024] bg-gradient-to-r from-[#211B12] via-[#171411] to-[#211B12] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D5A64A]/35 bg-[#D5A64A]/10 text-[#D5A64A] shadow-[0_0_24px_rgba(213,166,74,0.12)]">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#F5F0E7]">My Profile</h2>
              <p className="mt-1 text-xs text-[#B9AFA1]">
                {isEditing ? "Update your personal information below." : "View and manage your personal information."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#453927] bg-[#211B12] text-[#B9AFA1] transition hover:border-[#D5A64A] hover:bg-[#302820] hover:text-[#F5F0E7]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="vfc-modal-body scrollbar-thin max-h-[72vh] space-y-7 overflow-y-auto bg-[#171411] px-6 py-6">
          {/* Loading indicator */}
          {isLoading && !error && (
            <div className="my-12 flex items-center justify-center">
              <div className="vfc-spinner !h-8 !w-8 !border-[3px]"></div>
              <span className="ml-3 text-vfc-muted">Loading profile data...</span>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div role="alert" className="animate-fade-in flex items-start rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-400">
              <AlertCircle className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-red-400" />
              <div>{error}</div>
            </div>
          )}

          {!isLoading && !error && (
            <>
              {/* Profile Header */}
              <div className="relative mb-2 flex flex-col items-center rounded-2xl border border-[#4B3A22] bg-gradient-to-br from-[#241D13] via-[#191612] to-[#100E0B] px-8 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <div className="mb-3 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#F0C66A] bg-gradient-to-br from-[#FFD66B] via-[#D5A64A] to-[#9C6B20] font-display text-5xl font-bold text-[#171411] shadow-[0_0_35px_rgba(213,166,74,0.24)] ring-4 ring-[#D5A64A]/10">
                  {user.fullName.charAt(0) || 'U'}
                </div>
                <div className="mb-2 text-center font-display text-2xl font-bold tracking-wide text-[#F5F0E7]">
                  {isEditing ? (
                    <input
                      type="text"
                      name="fullName"
                      value={editableUser.fullName}
                      onChange={handleInputChange}
                      className="vfc-input text-center"
                      disabled // Name is not editable in this version
                    />
                  ) : (
                    user.fullName
                  )}
                </div>
                <span className={`vfc-badge ${roleBadgeClass} !border-[#D5A64A]/40 !bg-[#D5A64A]/10 !text-[#E6BC69]`}>
                  {user.role || 'Member'}
                </span>
              </div>

              {/* Profile Details */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="vfc-label">Gender</label>
                  {isEditing ? (
                    <select
                      name="gender"
                      value={editableUser.gender}
                      onChange={(e) => setEditableUser({ ...editableUser, gender: e.target.value })}
                      className="vfc-select"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  ) : (
                    <div className={readOnlyField}>{user.gender || '-'}</div>
                  )}
                </div>

                <div>
                  <label className="vfc-label">Email</label>
                  {isEditing ? (
                    <input
                      type="email"
                      name="email"
                      value={editableUser.email}
                      onChange={handleInputChange}
                      className="vfc-input"
                    />
                  ) : (
                    <div className={`${readOnlyField} break-all`}>{user.email || '-'}</div>
                  )}
                </div>

                <div>
                  <label className="vfc-label">Phone</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="phone"
                      value={editableUser.phone}
                      onChange={handleInputChange}
                      className="vfc-input"
                    />
                  ) : (
                    <div className={readOnlyField}>{user.phone || '-'}</div>
                  )}
                </div>

                <div>
                  <label className="vfc-label">Branch</label>
                  <div className={readOnlyField}>{user.branchName || '-'}</div>
                </div>

                <div>
                  <label className="vfc-label">Date of Joining</label>
                  <div className={readOnlyField}>
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
                  </div>
                </div>

                <div>
                  <label className="vfc-label">Date of Birth</label>
                  {isEditing ? (
                    <CustomCalendar
                      value={editableUser.dob ? editableUser.dob.split('T')[0] : ''}
                      onChange={(date) => handleInputChange({ target: { name: 'dob', value: date } } as any)}
                      placeholder="Select date of birth"
                    />
                  ) : (
                    <div className={readOnlyField}>
                      {user.dob ? new Date(user.dob).toLocaleDateString() : '-'}
                    </div>
                  )}
                </div>

                <div>
                  <label className="vfc-label">Role</label>
                  <div className={readOnlyField}>{user.role || '-'}</div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Action Buttons */}
        {!isLoading && !error && (
          <div className="vfc-modal-footer border-t border-[#3A3024] bg-[#100E0B] px-6 py-4">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setEditableUser({ ...user });
                  }}
                  className="vfc-btn vfc-btn-secondary"
                  disabled={isLoading}
                >
                  <X className="h-4 w-4" /> Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="vfc-btn vfc-btn-primary !rounded-xl !border-[#D5A64A] !bg-gradient-to-r !from-[#E8BD61] !to-[#C58E2D] !font-bold !text-[#171411] shadow-[0_8px_22px_rgba(213,166,74,0.18)] hover:!brightness-110"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" /> Save Changes
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="vfc-btn vfc-btn-primary"
              >
                <Edit className="h-4 w-4" /> Edit Profile
              </button>
            )}
          </div>
        )}
      </div>

      {/* Toast notification */}
      <Toast
        message={toastConfig.message}
        type={toastConfig.type}
        isVisible={toastConfig.isVisible}
        onClose={() => setToastConfig(prev => ({ ...prev, isVisible: false }))}
      />
    </div>
  );
});

export default ProfileModal;