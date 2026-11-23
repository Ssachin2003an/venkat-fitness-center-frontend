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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm">
      <div className={`bg-[#23292F] rounded-2xl shadow-2xl w-full max-w-xl p-8 relative border border-gray-700 transition-all duration-300 ${animateIn ? 'opacity-100 transform-none' : 'opacity-0 -translate-y-4'}`}>
        {/* Header with close button */}
        <div className="flex justify-between items-center mb-3 pb-1">
          <div className="flex items-center">
            <div className="bg-[#7BC843]/20 p-2 rounded-lg mr-3">
              <User className="h-6 w-6 text-[#7BC843]" />
            </div>
            <h2 className="text-2xl font-bold text-white">
              My Profile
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
          {isEditing ? "Update your personal information below." : "View and manage your personal information."}
        </p>

        {/* Loading indicator */}
        {isLoading && !error && (
          <div className="flex items-center justify-center my-12">
            <div className="w-8 h-8 border-4 border-[#7BC843]/20 border-t-[#7BC843] rounded-full animate-spin"></div>
            <span className="ml-3 text-gray-300">Loading profile data...</span>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/40 rounded-lg text-red-400 text-sm flex items-start animate-fadeIn">
            <AlertCircle className="h-5 w-5 mr-3 mt-0.5 text-red-400 flex-shrink-0" />
            <div>{error}</div>
          </div>
        )}

        {!isLoading && !error && (
          <>
            {/* Profile Header */}
            <div className="flex flex-col items-center mb-8">
              <div className="w-20 h-20 bg-[#7BC843] rounded-full flex items-center justify-center text-3xl font-bold text-black mb-3 shadow-lg">
                {user.fullName.charAt(0) || 'U'}
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {isEditing ? (
                  <input
                    type="text"
                    name="fullName"
                    value={editableUser.fullName}
                    onChange={handleInputChange}
                    className="bg-gray-800/50 border border-gray-600 rounded-lg px-4 py-2 text-white text-center focus:ring-2 focus:ring-[#7BC843] focus:border-transparent transition-colors"
                    disabled // Name is not editable in this version
                  />
                ) : (
                  user.fullName
                )}
              </div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${user.role === 'Trainer' ? 'bg-[#D4AF37]/80 text-white' :
                user.role === 'Admin' ? 'bg-purple-600/80 text-white' : 'bg-green-600/80 text-white'
                }`}>
                {user.role || 'Member'}
              </span>
            </div>

            {/* Profile Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-gray-200 mb-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">Gender</label>
                {isEditing ? (
                  <select
                    name="gender"
                    value={editableUser.gender}
                    onChange={(e) => setEditableUser({ ...editableUser, gender: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg focus:ring-2 focus:ring-[#7BC843] focus:border-transparent transition-colors"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                ) : (
                  <div className="text-white px-4 py-3 bg-gray-800/30 rounded-lg border border-gray-700/50">{user.gender || '-'}</div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">Email</label>
                {isEditing ? (
                  <input
                    type="email"
                    name="email"
                    value={editableUser.email}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg focus:ring-2 focus:ring-[#7BC843] focus:border-transparent transition-colors"
                  />
                ) : (
                  <div className="text-white px-4 py-3 bg-gray-800/30 rounded-lg border border-gray-700/50">{user.email || '-'}</div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">Phone</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="phone"
                    value={editableUser.phone}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 text-white rounded-lg focus:ring-2 focus:ring-[#7BC843] focus:border-transparent transition-colors"
                  />
                ) : (
                  <div className="text-white px-4 py-3 bg-gray-800/30 rounded-lg border border-gray-700/50">{user.phone || '-'}</div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">Branch</label>
                <div className="text-white px-4 py-3 bg-gray-800/30 rounded-lg border border-gray-700/50">{user.branchName || '-'}</div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">Date of Joining</label>
                <div className="text-white px-4 py-3 bg-gray-800/30 rounded-lg border border-gray-700/50">
                  {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">Date of Birth</label>
                {isEditing ? (
                  <CustomCalendar
                    value={editableUser.dob ? editableUser.dob.split('T')[0] : ''}
                    onChange={(date) => handleInputChange({ target: { name: 'dob', value: date } } as any)}
                    placeholder="Select date of birth"
                  />
                ) : (
                  <div className="text-white px-4 py-3 bg-gray-800/30 rounded-lg border border-gray-700/50">
                    {user.dob ? new Date(user.dob).toLocaleDateString() : '-'}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">Role</label>
                <div className="text-white px-4 py-3 bg-gray-800/30 rounded-lg border border-gray-700/50">{user.role || '-'}</div>
              </div>
            </div>
          </>
        )}

        {/* Action Buttons */}
        {!isLoading && !error && (
          <div className="flex justify-end pt-5 mt-2 border-t border-gray-700">
            {isEditing ? (
              <>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditableUser({ ...user });
                  }}
                  className="px-5 py-2 mr-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center shadow-sm"
                  disabled={isLoading}
                >
                  <X className="h-4 w-4 mr-2" /> Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-5 py-2 bg-[#7BC843] text-black rounded-lg hover:bg-green-500 transition-all flex items-center font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transform hover:scale-[1.02] active:scale-[0.98]"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" /> Save Changes
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                onClick={() => setIsEditing(true)}
                className="px-5 py-2 bg-[#7BC843] text-black rounded-lg hover:bg-green-500 transition-all flex items-center font-medium shadow-lg transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Edit className="h-4 w-4 mr-2" /> Edit Profile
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
