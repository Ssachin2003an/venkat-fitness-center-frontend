import React, { useState, useEffect } from 'react';
import { Save, Shield, Building, X, PlusCircle, RefreshCw, Search, User as UserIcon, Info, Clock } from 'lucide-react';
import { buildApiUrl, API_CONFIG, setGymId, getGymId, createFetchOptions, notifyBranchRefresh } from '../utils/apiConfig';
import { Toast, AccessDenied } from './ui/index';

const AppSettings: React.FC = () => {
  const [activeSection, setActiveSection] = useState('general');
  const [showAddBranchForm, setShowAddBranchForm] = useState(false);
  const [showCreateGymModal, setShowCreateGymModal] = useState(false);
  const [newBranch, setNewBranch] = useState({ name: '', address: '', active: true, openingTime: '', closingTime: '' });
  const [newGym, setNewGym] = useState({ name: '', phoneNumber: '', email: '' });
  // Define branch interface
  interface Branch {
    id?: number;
    name: string;
    address: string;
    active: boolean;
    openingTime?: string;
    closingTime?: string;
  }

  const [branches, setBranches] = useState<Branch[]>([]);
  const [editingBranch, setEditingBranch] = useState<{ index: number, data: { name: string, address: string, active: boolean, openingTime?: string, closingTime?: string } } | null>(null);

  // Gym data state
  const [gymData, setGymData] = useState({
    id: null as number | null,
    name: '',
    phoneNumber: '',
    email: ''
  });
  const [validationErrors, setValidationErrors] = useState({
    phoneNumber: '',
    email: ''
  });
  const [isLoadingGymData, setIsLoadingGymData] = useState(false);
  const [gymDataLoaded, setGymDataLoaded] = useState(false);
  const [branchesLoaded, setBranchesLoaded] = useState(false);
  const [isRefreshingBranches, setIsRefreshingBranches] = useState(false);

  // Toast notification state
  const [toast, setToast] = useState({
    visible: false,
    message: '',
    type: 'success' as 'success' | 'error' | 'info'
  });

  // Helper function to format time from HH:mm:ss to 12-hour format
  const formatTime = (timeString: string | undefined) => {
    if (!timeString) return null;
    
    try {
      // Handle both HH:mm:ss and HH:mm formats
      const timeParts = timeString.split(':');
      let hours = parseInt(timeParts[0]);
      const minutes = timeParts[1];
      
      const period = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12; // Convert 0 to 12 for midnight
      
      return `${hours}:${minutes} ${period}`;
    } catch (error) {
      return null;
    }
  };

  // User Permissions state
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [usersAccessDenied, setUsersAccessDenied] = useState(false);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [isLoadingUserPermissions, setIsLoadingUserPermissions] = useState(false);
  const [isSavingPermissions, setIsSavingPermissions] = useState(false);

  // Filter users based on search term - only show results when user types something
  const filteredUsers = userSearchTerm.trim()
    ? users.filter(user =>
      user.name.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
      (user.email && user.email.toLowerCase().includes(userSearchTerm.toLowerCase()))
    )
    : [];

  // Function to fetch user permissions
  const fetchUserPermissions = async (userId: number) => {
    setIsLoadingUserPermissions(true);
    try {
      const response = await fetch(
        buildApiUrl(`/api/modules/name-id?userId=${userId}`),
        createFetchOptions('GET')
      );

      const data = await response.json();

      if (data.statusCode === 200 && data.modules) {
        // Transform API response to match our permission modules structure
        const transformedModules = data.modules.map((module: any) => ({
          id: module.id,
          name: module.name,
          description: getModuleDescription(module.name), // Helper function to get description
          permissions: {
            fullBranchAccess: module.permissions.fullBranchAccess,
            branchWiseAccess: module.permissions.branchWiseAccess,
            writeAccess: module.permissions.writeAccess,
            updateAccess: module.permissions.updateAccess
          }
        }));

        setPermissionModules(transformedModules);
        console.log('User permissions fetched successfully:', transformedModules);
      } else {
        console.error('Failed to fetch user permissions:', data);
        setToast({
          visible: true,
          message: 'Failed to load user permissions',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error fetching user permissions:', error);
      setToast({
        visible: true,
        message: 'Error loading user permissions',
        type: 'error'
      });
    } finally {
      setIsLoadingUserPermissions(false);
    }
  };

  // Helper function to get module descriptions
  const getModuleDescription = (moduleName: string) => {
    const descriptions: { [key: string]: string } = {
      'Gym Users': 'Manage gym member accounts and profiles',
      'Class Schedule': 'Manage workout classes and schedules',
      'Payments and Billing': 'Handle payments, billing, and financial transactions',
      'Subscription Plans': 'Manage membership plans and subscriptions',
      'Reports and Analytics': 'Access reports and analytics data',
      'Staff and Trainers': 'Manage staff and trainer accounts'
    };
    return descriptions[moduleName] || 'Module access and management';
  };

  // Function to fetch staff and admin users
  const fetchStaffAdminUsers = async () => {
    if (usersLoaded || isLoadingUsers) return;

    setIsLoadingUsers(true);
    setUsersAccessDenied(false);
    try {
      const response = await fetch(
        buildApiUrl('/api/user-roles/staff-admin'),
        createFetchOptions('GET')
      );

      const data = await response.json();

      // Check for 403 access denied response
      if (data.statusCode === 403 && data.message && data.message.includes("Access denied. Only Admins and Developers can access this resource.")) {
        setUsersAccessDenied(true);
        setUsers([]);
        return;
      }

      if (data.statusCode === 200 && data.users) {
        // Transform the API response to match our expected format
        const transformedUsers = data.users.map((user: any) => ({
          id: user.userId,
          name: user.name,
          email: user.email || `${user.name.toLowerCase().replace(/\s+/g, '.')}@gym.com`, // Generate email if null
          role: user.roleTitle || user.role // Use roleTitle if available, otherwise use role
        }));

        setUsers(transformedUsers);
        setUsersLoaded(true);
        setUsersAccessDenied(false);
        console.log('Staff/Admin users fetched successfully:', transformedUsers);
      } else {
        console.error('Failed to fetch users:', data);
        setToast({
          visible: true,
          message: 'Failed to load users',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error fetching staff/admin users:', error);
      setToast({
        visible: true,
        message: 'Error loading users',
        type: 'error'
      });
    } finally {
      setIsLoadingUsers(false);
    }
  };

  // Load users when permissions section becomes active
  useEffect(() => {
    if (activeSection === 'permissions') {
      fetchStaffAdminUsers();
    }
  }, [activeSection]);

  // Permission modules data - will be populated from API
  const [permissionModules, setPermissionModules] = useState<any[]>([]);

  // Function to toggle module permissions
  const toggleModulePermission = (moduleId: number, permissionType: string) => {
    setPermissionModules(prev => prev.map(module => {
      if (module.id === moduleId) {
        // Handle the mutual exclusivity between fullBranchAccess and branchWiseAccess
        if (permissionType === 'fullBranchAccess' || permissionType === 'branchWiseAccess') {
          const newValue = !module.permissions[permissionType as keyof typeof module.permissions];
          
          // If toggling ON, turn the other option OFF
          if (newValue) {
            // When turning ON fullBranchAccess, turn OFF branchWiseAccess and vice versa
            const otherPermission = permissionType === 'fullBranchAccess' ? 'branchWiseAccess' : 'fullBranchAccess';
            
            return {
              ...module,
              permissions: {
                ...module.permissions,
                [permissionType]: newValue,
                [otherPermission]: false
              }
            };
          } else {
            // Just toggle the selected permission
            return {
              ...module,
              permissions: {
                ...module.permissions,
                [permissionType]: newValue
              }
            };
          }
        } else {
          // For other permission types (writeAccess, updateAccess), just toggle them
          return {
            ...module,
            permissions: {
              ...module.permissions,
              [permissionType]: !module.permissions[permissionType as keyof typeof module.permissions]
            }
          };
        }
      }
      return module;
    }));
  };

  // Function to save user permissions
  const saveUserPermissions = async () => {
    if (!selectedUser || !selectedUser.id) {
      setToast({
        visible: true,
        message: 'No user selected',
        type: 'error'
      });
      return;
    }

    if (permissionModules.length === 0) {
      setToast({
        visible: true,
        message: 'No permissions to save',
        type: 'error'
      });
      return;
    }

    setIsSavingPermissions(true);
    try {
      // Transform permissions to match API format
      // Always sending complete data for all modules, regardless of toggle state (on/off)
      const modulePermissions = permissionModules.map(module => ({
        moduleId: module.id,
        fullBranchAccess: module.permissions.fullBranchAccess,
        branchWiseAccess: module.permissions.branchWiseAccess,
        writeAccess: module.permissions.writeAccess,
        updateAccess: module.permissions.updateAccess
      }));

      const requestBody = {
        modulePermissions: modulePermissions
      };

      console.log('Saving permissions for user:', selectedUser.id);
      console.log('Request body with all module permissions:', requestBody);
      
      // Log each module's permissions for clearer debugging
      modulePermissions.forEach(module => {
        console.log(`Module ID ${module.moduleId} permissions:`, {
          fullBranchAccess: module.fullBranchAccess,
          branchWiseAccess: module.branchWiseAccess,
          writeAccess: module.writeAccess,
          updateAccess: module.updateAccess
        });
      });

      const response = await fetch(
        buildApiUrl(`/api/permissions/admin/${selectedUser.id}/modules/multiple`),
        createFetchOptions('POST', requestBody)
      );

      const data = await response.json();

      if (response.status === 201) {
        setToast({
          visible: true,
          message: 'Permissions set successfully!',
          type: 'success'
        });
        console.log('Permissions saved successfully:', data);
        
        // Clear selected user and reset permission modules
        setSelectedUser(null);
        setPermissionModules([]);
      } else {
        console.error('Failed to save permissions:', data);
        setToast({
          visible: true,
          message: data?.message || 'Failed to save permissions',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error saving permissions:', error);
      setToast({
        visible: true,
        message: 'Error saving permissions',
        type: 'error'
      });
    } finally {
      setIsSavingPermissions(false);
    }
  };


  // Function to fetch gym details
  const fetchGymDetails = async () => {
    // Only fetch if we haven't loaded data yet and aren't currently loading
    if (gymDataLoaded || isLoadingGymData || gymData.id) return;

    setIsLoadingGymData(true);
    try {
      const response = await fetch(
        buildApiUrl(API_CONFIG.ENDPOINTS.GYMS),
        createFetchOptions('GET')
      );

      const data = await response.json();

      if (data.statusCode === 200 && data.id) {
        setGymData({
          id: data.id,
          name: data.name,
          phoneNumber: data.phoneNumber,
          email: data.email
        });
        // Store gym ID for future API calls
        setGymId(data.id);
        setGymDataLoaded(true); // Mark as loaded successfully
        console.log('Gym details fetched successfully:', data);
      } else if (data.statusCode === 404 && data.message === "No gym found in the system") {
        // Handle 404 case - No gym exists, show create gym UI
        console.log('No gym found in system, showing create gym UI');
        setGymData({
          id: null,
          name: '',
          phoneNumber: '',
          email: ''
        });
        setGymDataLoaded(true); // Mark as loaded to prevent further fetch attempts
      } else {
        console.error('Failed to fetch gym details:', data.message);
        // Don't mark as loaded if we didn't get valid data
        setGymData({
          id: null,
          name: 'Failed to load',
          phoneNumber: 'Failed to load',
          email: 'Failed to load'
        });
      }
    } catch (error) {
      console.error('Error fetching gym details:', error);
      // Don't mark as loaded if there was an error
      setGymData({
        id: null,
        name: 'Error loading data',
        phoneNumber: 'Error loading data',
        email: 'Error loading data'
      });
    } finally {
      setIsLoadingGymData(false);
    }
  };

  // Function to fetch branches
  const fetchBranches = async (forceRefresh: boolean = false) => {
    console.log(`fetchBranches called with forceRefresh: ${forceRefresh}, gymId: ${getGymId()}, branchesLoaded: ${branchesLoaded}, branches.length: ${branches.length}`);

    // Skip if gym ID is not available
    if (!getGymId()) {
      console.log('Skipping fetch: No gym ID available');
      return;
    }

    // If not forcing refresh, check if we should skip
    if (!forceRefresh && branchesLoaded && branches.length > 0) {
      console.log('Skipping fetch: Already loaded and not forcing refresh');
      return;
    }

    try {
      console.log(`Fetching branches from API (forceRefresh: ${forceRefresh})...`);
      const response = await fetch(
        buildApiUrl(`${API_CONFIG.ENDPOINTS.BRANCHES}`),
        createFetchOptions('GET')
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('Raw API response:', data);

      // Handle the correct response format:
      // { statusCode: 200, message: "Branches fetched successfully", branches: [...] }
      if (data.statusCode === 200 && Array.isArray(data.branches)) {
        // Map API data to the format needed by the frontend
        const formattedBranches = data.branches.map((branch: { id: number, name: string, address: string, isActive: boolean, openingTime?: string, closingTime?: string }) => ({
          id: branch.id,
          name: branch.name,
          address: branch.address,
          active: branch.isActive !== undefined ? branch.isActive : true, // Note: API uses isActive, not active
          openingTime: branch.openingTime,
          closingTime: branch.closingTime
        }));

        // Smart update: only update state if data has actually changed
        if (forceRefresh && branches.length > 0) {
          const hasChanges = JSON.stringify(formattedBranches) !== JSON.stringify(branches);
          if (hasChanges) {
            console.log('Changes detected, updating branches:', formattedBranches);
            setBranches(formattedBranches);
            return { updated: true, newData: formattedBranches };
          } else {
            console.log('No changes detected, keeping current branches');
            return { updated: false, newData: formattedBranches };
          }
        } else {
          console.log('Setting branches to:', formattedBranches);
          setBranches(formattedBranches);
          setBranchesLoaded(true); // Mark as loaded successfully
          console.log('Branches state updated successfully');
          return { updated: true, newData: formattedBranches };
        }
      } else {
        console.error('Failed to fetch branches: Unexpected data format', data);
        return { updated: false, newData: [] };
      }
    } catch (error) {
      console.error('Error fetching branches:', error);
      return { updated: false, newData: [] };
    }
  };

  // Fetch gym details on component mount - no auto-refresh
  useEffect(() => {
    // Only fetch if we don't already have gym data and haven't loaded yet
    if (!gymDataLoaded && !isLoadingGymData) {
      fetchGymDetails();
    }
  }, []); // Empty dependency array - only run once on mount

  // Fetch branches when gym ID is available - no auto-refresh
  useEffect(() => {
    if (gymData.id && !branchesLoaded) {
      fetchBranches();
    }
  }, [gymData.id, branchesLoaded]); // Only depend on gymData.id and branchesLoaded

  const sections = [
    { id: 'general', label: 'General Settings', icon: Building },
    { id: 'permissions', label: 'User Permissions', icon: Shield },
    { id: 'branches', label: 'Multi-Branch', icon: Building },
    { id: 'about', label: 'About', icon: Info }
  ];

  return (
    <div className="space-y-6">
      {/* Toast notification */}
      <Toast
        isVisible={toast.visible}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, visible: false }))}
      />
      {/* Header with Save Button - Only show for general settings */}
      {activeSection === 'general' && (
        <div className="flex flex-col sm:flex-row justify-end items-start sm:items-center space-y-4 sm:space-y-0">
          <button
            className="bg-gradient-to-r from-[#D5A64A] to-[#D5A64A] hover:from-[#B88622] hover:to-[#B88622] active:brightness-95 text-[#171411] px-6 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-200 inline-flex items-center justify-center gap-2 border border-white/10 shadow-[0_5px_18px_rgba(213,166,74,0.18)] hover:shadow-[0_7px_22px_rgba(213,166,74,0.20)] focus:outline-none focus:ring-2 focus:ring-[#D5A64A]/50 focus:ring-offset-2 focus:ring-offset-[#0D0B09]"
            onClick={async () => {
              if (activeSection === 'general' && gymData.id) {
                // Validate email and phone number before saving
                let hasErrors = false;
                const newValidationErrors = { email: '', phoneNumber: '' };

                // Validate email
                if (!gymData.email.includes('@') || !gymData.email.includes('.com')) {
                  newValidationErrors.email = 'Email must contain @ and .com';
                  hasErrors = true;
                }

                // Validate phone number
                if (gymData.phoneNumber.length !== 10 || !/^\d+$/.test(gymData.phoneNumber)) {
                  newValidationErrors.phoneNumber = 'Phone number must be exactly 10 digits';
                  hasErrors = true;
                }

                // Update validation errors
                setValidationErrors(newValidationErrors);

                // If there are errors, don't proceed with the API call
                if (hasErrors) {
                  setToast({
                    visible: true,
                    message: 'Please fix validation errors before saving',
                    type: 'error'
                  });
                  return;
                }

                try {
                  // Using the format /api/gyms/1 where 1 is the gym ID
                  const updateUrl = `${API_CONFIG.BASE_URL}/api/gyms/${gymData.id}`;
                  console.log('Updating gym data at URL:', updateUrl);

                  const response = await fetch(updateUrl, createFetchOptions('PUT', {
                    name: gymData.name,
                    email: gymData.email,
                    phoneNumber: gymData.phoneNumber
                  }));

                  const data = await response.json();
                  if (data.statusCode === 200) {
                    console.log('Update successful:', data);
                    // Show success toast
                    setToast({
                      visible: true,
                      message: 'Settings updated successfully',
                      type: 'success'
                    });
                    // Automatically refresh the data after successful update
                    fetchGymDetails();
                  } else {
                    // Show error toast
                    setToast({
                      visible: true,
                      message: 'Failed to update settings',
                      type: 'error'
                    });
                    console.error('Update failed:', data);
                  }
                } catch (error) {
                  console.error('Error updating gym details:', error);
                  setToast({
                    visible: true,
                    message: 'An error occurred while updating',
                    type: 'error'
                  });
                }
              }
            }}
          >
            <Save className="h-5 w-5" />
            <span>Save Changes</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-4 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-[0_12px_35px_rgba(0,0,0,0.18)]">
          <nav className="space-y-2">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors duration-200 ${activeSection === section.id
                    ? 'bg-[#D5A64A]/15 text-[#E7C477] font-semibold ring-1 ring-[#D5A64A]/35 shadow-[inset_3px_0_0_#D5A64A]'
                    : 'text-gray-300 hover:bg-[#D5A64A]/10 hover:text-[#E7C477]'
                    }`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#E7C477] via-[#B9AFA1] to-[#D5A64A] text-[#171411] shadow-md shadow-black/20"><Icon className="h-4 w-4" /></span>
                  <span className="text-sm">{section.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3 relative overflow-hidden bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-[0_12px_35px_rgba(0,0,0,0.22)]">
          {activeSection === 'general' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold text-gray-100">General Settings</h3>
              </div>

              {(!gymData.name || gymData.name === '' || gymData.name === 'Failed to load' || gymData.name === 'Error loading data') &&
                (!gymData.email || gymData.email === '') &&
                (!gymData.phoneNumber || gymData.phoneNumber === '') ? (
                <div className="flex flex-col items-center justify-center py-10">
                  <div className="text-center mb-6">
                    <Building className="h-16 w-16 text-[#D5A64A] mx-auto mb-4" />
                    <h4 className="text-xl font-semibold text-white mb-2">No Gym Created Yet</h4>
                    <p className="text-gray-400">Get started by creating your gym to manage memberships and trainers.</p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <button
                      className="bg-[#D5A64A] hover:bg-[#B88622] text-[#171411] shadow-lg shadow-[#D5A64A]/15 px-8 py-4 rounded-lg font-medium transition-colors duration-200 flex items-center space-x-2"
                      onClick={() => {
                        setNewGym({ name: '', phoneNumber: '', email: '' }); // Reset form
                        setShowCreateGymModal(true); // Show modal
                      }}
                    >
                      <PlusCircle className="h-5 w-5" />
                      <span>Create Gym</span>
                    </button>
                    <button
                      className="bg-gray-600 hover:bg-gray-500 text-white px-6 py-4 rounded-lg font-medium transition-colors duration-200 flex items-center space-x-2"
                      onClick={() => {
                        // Force refresh by resetting state flags and then fetching
                        setGymDataLoaded(false);
                        setGymData({ id: null, name: '', phoneNumber: '', email: '' });
                        fetchGymDetails(); // Fetch gym data from /api/gyms
                      }}
                      title="Refresh gym data"
                    >
                      <RefreshCw className="h-5 w-5" />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Gym Name</label>
                    <input
                      type="text"
                      value={gymData.name || ''}
                      onChange={(e) => setGymData({ ...gymData, name: e.target.value })}
                      disabled={isLoadingGymData}
                      className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Contact Email</label>
                    <input
                      type="email"
                      value={gymData.email || ''}
                      onChange={(e) => {
                        const email = e.target.value;
                        setGymData({ ...gymData, email });

                        // Validate email
                        if (email && (!email.includes('@') || !email.includes('.com'))) {
                          setValidationErrors(prev => ({
                            ...prev,
                            email: 'Email must contain @ and .com'
                          }));
                        } else {
                          setValidationErrors(prev => ({ ...prev, email: '' }));
                        }
                      }}
                      disabled={isLoadingGymData}
                      className={`w-full px-4 py-3 bg-[#101010] border ${validationErrors.email ? 'border-red-500' : 'border-[#D5A64A] border-opacity-30'} text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
                    />
                    {validationErrors.email && (
                      <p className="mt-1 text-sm text-red-500">{validationErrors.email}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Phone Number</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={gymData.phoneNumber || ''}
                      onChange={(e) => {
                        const phoneNumber = e.target.value;
                        // Only allow digits and ensure max length of 10
                        if (/^\d*$/.test(phoneNumber) && phoneNumber.length <= 10) {
                          setGymData({ ...gymData, phoneNumber });

                          // Validate phone number length
                          if (phoneNumber && phoneNumber.length !== 10) {
                            setValidationErrors(prev => ({
                              ...prev,
                              phoneNumber: 'Phone number must be exactly 10 digits'
                            }));
                          } else {
                            setValidationErrors(prev => ({ ...prev, phoneNumber: '' }));
                          }
                        }
                      }}
                      onKeyPress={(e) => {
                        // Prevent typing more than 10 digits
                        const phoneNumber = gymData.phoneNumber || '';
                        if (phoneNumber.length >= 10 && e.key !== 'Backspace' && e.key !== 'Delete') {
                          e.preventDefault();
                        }
                        // Only allow digits
                        if (!/\d/.test(e.key)) {
                          e.preventDefault();
                        }
                      }}
                      disabled={isLoadingGymData}
                      className={`w-full px-4 py-3 bg-[#101010] border ${validationErrors.phoneNumber ? 'border-red-500' : 'border-[#D5A64A] border-opacity-30'} text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
                      placeholder="Enter exactly 10 digits"
                    />
                    {validationErrors.phoneNumber && (
                      <p className="mt-1 text-sm text-red-500">{validationErrors.phoneNumber}</p>
                    )}
                  </div>
                  {/* Gym ID hidden from UI but kept in state */}
                </div>
              )}
            </div>
          )}

          {activeSection === 'permissions' && (
            <div className="space-y-6">
              {/* Header Section */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-white">User Permissions</h3>
                  <p className="text-gray-400 mt-2">Manage user access and permissions across modules</p>
                </div>
                <div className="bg-[#D5A64A]/10 p-3 rounded-xl">
                  <Shield className="h-6 w-6 text-[#D5A64A]" />
                </div>
              </div>

              {/* Access Denied Check */}
              {usersAccessDenied ? (
                <AccessDenied 
                  message="Access denied. Only Admins and Developers can access this resource."
                  icon={<Shield className="h-8 w-8 text-yellow-400" />}
                />
              ) : (
              /* User Search and Selection */
              <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-lg shadow-black/10">
                {/* Search Bar */}
                <div className="relative mb-6">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search users by name, email, or ID..."
                    value={userSearchTerm}
                    onChange={(e) => setUserSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors"
                  />
                </div>

                {/* Search Results - Always show when searching */}
                {userSearchTerm.trim() && (
                  <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] p-4 mb-6 max-h-60 overflow-y-auto">
                    {isLoadingUsers ? (
                      <div className="text-center py-4">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#D5A64A] mx-auto mb-2"></div>
                        <p className="text-gray-400">Loading users...</p>
                      </div>
                    ) : filteredUsers.length > 0 ? (
                      <div className="space-y-2">
                        {filteredUsers.map((user) => (
                          <div
                            key={user.id}
                            onClick={() => {
                              setSelectedUser(user);
                              setUserSearchTerm(''); // Clear search when user is selected
                              fetchUserPermissions(user.id); // Fetch permissions for the selected user
                            }}
                            className="flex items-center space-x-3 p-3 hover:bg-[#D5A64A] hover:bg-opacity-10 rounded-lg cursor-pointer transition-colors"
                          >
                            <div className="w-10 h-10 bg-[#D5A64A] rounded-full flex items-center justify-center text-[#171411]">
                              <span className="text-white font-medium text-sm">
                                {user.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <div className="text-white font-medium">{user.name}</div>
                              <div className="text-gray-400 text-sm">{user.email}</div>
                              <div className="text-[#D5A64A] text-xs">{user.role}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-gray-400">No users found matching your search</p>
                      </div>
                    )}
                  </div>
                )}

                {/* User Selection Area */}
                {!selectedUser ? (
                  /* No User Selected State */
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-4">
                      <UserIcon className="h-8 w-8 text-gray-400" />
                    </div>
                    <h4 className="text-lg font-medium text-white mb-2">No User Selected</h4>
                    <p className="text-gray-400 mb-6">Search and select a user above to manage their permissions</p>

                    {/* Show message when no search term */}
                    {!userSearchTerm.trim() && (
                      <div className="text-center py-4">
                        <p className="text-gray-500 text-sm">Start typing to search for users...</p>
                      </div>
                    )}
                  </div>
                ) : (
                  /* User Selected State */
                  <div className="space-y-6">
                    {/* Selected User Info */}
                    <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] p-6 shadow-lg shadow-black/10">
                      <div className="flex items-center justify-between">
                        <h4 className="text-lg font-semibold text-white mb-4">Selected User</h4>
                        <button
                          onClick={() => setSelectedUser(null)}
                          className="text-gray-400 hover:text-white transition-colors"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-[#D5A64A] rounded-full flex items-center justify-center text-[#171411]">
                          <span className="text-white font-medium">
                            {selectedUser.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <div className="text-lg font-medium text-white">{selectedUser.name}</div>
                          <div className="text-gray-400">{selectedUser.email}</div>
                          <div className="inline-block bg-[#D5A64A] text-white text-xs px-2 py-1 rounded mt-1">
                            {selectedUser.role}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Module Permissions */}
                    <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] p-6 shadow-lg shadow-black/10">
                      <div className="mb-6">
                        <h4 className="text-lg font-semibold text-white mb-2">Module Permissions</h4>
                        <p className="text-gray-400 text-sm">Configure access levels for each module</p>
                      </div>

                      {/* Permissions Table */}
                      <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] overflow-hidden">
                        {/* Table Header */}
                        <div className="grid grid-cols-5 bg-[#24201B] border-b border-[#D5A64A]/30">
                          <div className="px-6 py-4">
                            <span className="text-sm font-semibold text-[#D5A64A] uppercase tracking-wider">Module Name</span>
                          </div>
                          <div className="px-6 py-4 text-center">
                            <span className="text-sm font-semibold text-[#D5A64A] uppercase tracking-wider">Full Access</span>
                          </div>
                          <div className="px-6 py-4 text-center">
                            <span className="text-sm font-semibold text-[#D5A64A] uppercase tracking-wider">Branch Wise</span>
                          </div>
                          <div className="px-6 py-4 text-center">
                            <span className="text-sm font-semibold text-[#D5A64A] uppercase tracking-wider">Create</span>
                          </div>
                          <div className="px-6 py-4 text-center">
                            <span className="text-sm font-semibold text-[#D5A64A] uppercase tracking-wider">Update</span>
                          </div>
                        </div>

                        {/* Table Body */}
                        {isLoadingUserPermissions ? (
                          <div className="bg-[#101010] px-6 py-12">
                            <div className="text-center">
                              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#D5A64A] mx-auto mb-4"></div>
                              <p className="text-gray-400">Loading user permissions...</p>
                            </div>
                          </div>
                        ) : permissionModules.length === 0 ? (
                          <div className="bg-[#101010] px-6 py-12">
                            <div className="text-center">
                              <div className="w-16 h-16 bg-[#171411] rounded-full flex items-center justify-center mx-auto mb-4">
                                <Shield className="h-8 w-8 text-[#D5A64A] text-opacity-50" />
                              </div>
                              <p className="text-gray-400">Select a user to view their module permissions</p>
                            </div>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#353535]">
                            {permissionModules.map((module, index) => (
                              <div key={module.id} className={`grid grid-cols-5 px-6 py-5 hover:bg-[#D5A64A] hover:bg-opacity-5 transition-colors duration-200 ${index % 2 === 0 ? 'bg-[#181818] border-l-2 border-l-[#D5A64A]' : 'bg-[#181818] border-l-2 border-l-[#D5A64A]'}`}>
                                <div className="flex items-center">
                                  <div>
                                    <div className="text-white font-medium text-sm">{module.name}</div>
                                    <div className="text-gray-400 text-xs mt-1">{module.description}</div>
                                  </div>
                                </div>

                                {/* Full Branch Access Toggle */}
                                <div className="flex justify-center items-center">
                                  <button
                                    onClick={() => toggleModulePermission(module.id, 'fullBranchAccess')}
                                    className={`relative inline-flex h-6 w-12 items-center rounded-full transition-all duration-200 focus:outline-none ${module.permissions.fullBranchAccess
                                      ? 'bg-[#D5A64A]'
                                      : 'bg-[#171411] border border-[#D5A64A] border-opacity-30'
                                      }`}
                                  >
                                    <span
                                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 ${module.permissions.fullBranchAccess ? 'translate-x-6' : 'translate-x-0.5'
                                        }`}
                                    />
                                  </button>
                                </div>

                                {/* Branch Wise Access Toggle */}
                                <div className="flex justify-center items-center">
                                  <button
                                    onClick={() => toggleModulePermission(module.id, 'branchWiseAccess')}
                                    className={`relative inline-flex h-6 w-12 items-center rounded-full transition-all duration-200 focus:outline-none ${module.permissions.branchWiseAccess
                                      ? 'bg-[#D5A64A]'
                                      : 'bg-[#171411] border border-[#D5A64A] border-opacity-30'
                                      }`}
                                  >
                                    <span
                                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 ${module.permissions.branchWiseAccess ? 'translate-x-6' : 'translate-x-0.5'
                                        }`}
                                    />
                                  </button>
                                </div>

                                {/* Write Access Toggle */}
                                <div className="flex justify-center items-center">
                                  <button
                                    onClick={() => toggleModulePermission(module.id, 'writeAccess')}
                                    className={`relative inline-flex h-6 w-12 items-center rounded-full transition-all duration-200 focus:outline-none ${module.permissions.writeAccess
                                      ? 'bg-[#D5A64A]'
                                      : 'bg-[#171411] border border-[#D5A64A] border-opacity-30'
                                      }`}
                                  >
                                    <span
                                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 ${module.permissions.writeAccess ? 'translate-x-6' : 'translate-x-0.5'
                                        }`}
                                    />
                                  </button>
                                </div>

                                {/* Update Access Toggle */}
                                <div className="flex justify-center items-center">
                                  <button
                                    onClick={() => toggleModulePermission(module.id, 'updateAccess')}
                                    className={`relative inline-flex h-6 w-12 items-center rounded-full transition-all duration-200 focus:outline-none ${module.permissions.updateAccess
                                      ? 'bg-[#D5A64A]'
                                      : 'bg-[#171411] border border-[#D5A64A] border-opacity-30'
                                      }`}
                                  >
                                    <span
                                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 ${module.permissions.updateAccess ? 'translate-x-6' : 'translate-x-0.5'
                                        }`}
                                    />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Save Button - Only show when permissions are loaded */}
                      {!isLoadingUserPermissions && permissionModules.length > 0 && (
                        <div className="flex justify-end mt-6">
                          <button
                            onClick={saveUserPermissions}
                            disabled={isSavingPermissions}
                            className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2 ${isSavingPermissions
                                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                : 'bg-[#D5A64A] hover:bg-[#B88622] text-[#171411] shadow-lg shadow-[#D5A64A]/15'
                              }`}
                          >
                            {isSavingPermissions ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-400 border-t-transparent"></div>
                                <span>Saving...</span>
                              </>
                            ) : (
                              <>
                                <Save className="h-4 w-4" />
                                <span>Save Permissions</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              )}
            </div>
          )}

          {activeSection === 'payments' && (
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-gray-100">Payment Gateway Settings</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] p-6 shadow-lg shadow-black/10">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-semibold text-white">Razorpay</h4>
                    <div className="flex items-center">
                      <input type="checkbox" className="rounded border-[#D5A64A] border-opacity-30 bg-[#101010] text-[#D5A64A] focus:ring-[#D5A64A]" defaultChecked />
                      <span className="ml-2 text-sm text-gray-400">Enabled</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">API Key</label>
                      <input
                        type="password"
                        placeholder="Enter Razorpay API Key"
                        className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Secret Key</label>
                      <input
                        type="password"
                        placeholder="Enter Razorpay Secret Key"
                        className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] p-6 shadow-lg shadow-black/10">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-semibold text-white">Stripe</h4>
                    <div className="flex items-center">
                      <input type="checkbox" className="rounded border-[#D5A64A] border-opacity-30 bg-[#101010] text-[#D5A64A] focus:ring-[#D5A64A]" />
                      <span className="ml-2 text-sm text-gray-400">Disabled</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Publishable Key</label>
                      <input
                        type="text"
                        placeholder="Enter Stripe Publishable Key"
                        className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Secret Key</label>
                      <input
                        type="password"
                        placeholder="Enter Stripe Secret Key"
                        className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] p-6">
                <h4 className="text-lg font-semibold text-gray-100 mb-4">Payment Settings</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Default Currency</label>
                    <select className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors">
                      <option>INR (₹)</option>
                      <option>USD ($)</option>
                      <option>EUR (€)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Late Payment Fee</label>
                    <input
                      type="number"
                      defaultValue="100"
                      className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'branches' && (
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-gray-100">Multi-Branch Management</h3>

              <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] p-6 mb-6 shadow-lg shadow-black/10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="text-lg font-semibold text-gray-100">Current Branches</h4>
                    <p className="text-sm text-gray-400">{branches.length} branch{branches.length !== 1 ? 'es' : ''} found</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={async () => {
                        console.log('Manual refresh button clicked');
                        setIsRefreshingBranches(true);
                        try {
                          // Smart refresh: don't clear existing data, just check for changes
                          const result = await fetchBranches(true);

                          if (result?.updated) {
                            // Show success toast only if data was actually updated
                            setToast({
                              visible: true,
                              message: 'Branch list updated with latest changes',
                              type: 'success'
                            });
                            console.log('Branches updated successfully');
                          } else {
                            // Show info toast if no changes were found
                            setToast({
                              visible: true,
                              message: 'Branch list is already up to date',
                              type: 'info'
                            });
                            console.log('No changes found, branches are up to date');
                          }
                        } catch (error) {
                          console.error('Error refreshing branches:', error);
                          setToast({
                            visible: true,
                            message: 'Failed to refresh branch list',
                            type: 'error'
                          });
                        } finally {
                          setIsRefreshingBranches(false);
                        }
                      }}
                      disabled={isRefreshingBranches}
                      className={`px-3 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-1 ${isRefreshingBranches
                        ? 'bg-[#24201B] text-gray-400 cursor-not-allowed'
                        : 'bg-[#302820] hover:bg-[#40372E] text-[#F5F0E7] border border-[#D5A64A]/25'
                        }`}
                      title="Refresh branch list">
                      <RefreshCw size={16} className={isRefreshingBranches ? 'animate-spin' : ''} />
                      <span>{isRefreshingBranches ? 'Refreshing...' : 'Refresh'}</span>
                    </button>
                    <button
                      onClick={() => {
                        console.log('Add Branch button clicked - clearing form data');
                        // Clear previous data when opening modal
                        setNewBranch({ name: '', address: '', active: true, openingTime: '', closingTime: '' });
                        setShowAddBranchForm(true);
                      }}
                      className="bg-gradient-to-r from-[#D5A64A] to-[#D5A64A] hover:from-[#B88622] hover:to-[#B88622] active:brightness-95 text-[#171411] px-6 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-200 inline-flex items-center justify-center gap-2 border border-white/10 shadow-[0_5px_18px_rgba(213,166,74,0.18)] hover:shadow-[0_7px_22px_rgba(213,166,74,0.20)] focus:outline-none focus:ring-2 focus:ring-[#D5A64A]/50 focus:ring-offset-2 focus:ring-offset-[#0D0B09]">
                      Add Branch
                    </button>
                  </div>
                </div>

                <Modal isOpen={showAddBranchForm} onClose={() => {
                  setShowAddBranchForm(false);
                  // Reset form data when modal is closed
                  setNewBranch({ name: '', address: '', active: true, openingTime: '', closingTime: '' });
                }} title="Add New Branch">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Branch Name <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={newBranch.name}
                        onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
                        className={`w-full px-4 py-3 bg-[#101010] border ${!newBranch.name && 'border-red-500'} ${!newBranch.name ? '' : 'border-[#D5A64A] border-opacity-30'} text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
                        placeholder="Enter branch name"
                        required
                      />
                      {!newBranch.name && <p className="text-red-500 text-xs mt-1">Branch name is required</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Branch Address <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={newBranch.address}
                        onChange={(e) => setNewBranch({ ...newBranch, address: e.target.value })}
                        className={`w-full px-4 py-3 bg-[#101010] border ${!newBranch.address && 'border-red-500'} ${!newBranch.address ? '' : 'border-[#D5A64A] border-opacity-30'} text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
                        placeholder="Enter branch address"
                        required
                      />
                      {!newBranch.address && <p className="text-red-500 text-xs mt-1">Branch address is required</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Opening Time</label>
                      <input
                        type="time"
                        value={newBranch.openingTime}
                        onChange={(e) => setNewBranch({ ...newBranch, openingTime: e.target.value })}
                        className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors [color-scheme:dark]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Closing Time</label>
                      <input
                        type="time"
                        value={newBranch.closingTime}
                        onChange={(e) => setNewBranch({ ...newBranch, closingTime: e.target.value })}
                        className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors [color-scheme:dark]"
                      />
                    </div>
                    <div>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newBranch.active}
                          onChange={(e) => setNewBranch({ ...newBranch, active: e.target.checked })}
                          className="rounded border-[#D5A64A] border-opacity-30 bg-[#101010] text-[#D5A64A] focus:ring-[#D5A64A]"
                        />
                        <span className="text-sm font-medium text-gray-300">Branch Active</span>
                      </label>
                    </div>
                    <div className="flex space-x-3 pt-4">
                      <button
                        onClick={async () => {
                          if (newBranch.name && newBranch.address) {
                            console.log('Add Branch button clicked:', newBranch);

                            // Close the modal immediately
                            setShowAddBranchForm(false);

                            try {
                              console.log('Creating branch via API...');
                              // Create branch via API
                              const requestBody: any = {
                                gymId: getGymId() || "1", // Use the function to get gym ID, default to "1" if not available
                                name: newBranch.name,
                                address: newBranch.address,
                                isActive: newBranch.active
                              };
                              
                              // Add opening time if provided (convert to HH:mm:ss format)
                              if (newBranch.openingTime) {
                                requestBody.openingTime = newBranch.openingTime + ':00';
                              }
                              
                              // Add closing time if provided (convert to HH:mm:ss format)
                              if (newBranch.closingTime) {
                                requestBody.closingTime = newBranch.closingTime + ':00';
                              }
                              
                              const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.BRANCHES), createFetchOptions('POST', requestBody));

                              const data = await response.json();
                              console.log('Branch creation API response:', data);

                              if (data && data.statusCode === 200) {
                                console.log('Branch creation successful, starting smart refresh...');

                                // Show success toast immediately
                                setToast({
                                  visible: true,
                                  message: 'Branch added successfully',
                                  type: 'success'
                                });

                                // Reset form only (modal already closed)
                                setNewBranch({ name: '', address: '', active: true, openingTime: '', closingTime: '' });

                                // Smart refresh: only update if there are actual changes
                                console.log('Starting smart branch refresh...');
                                const result = await fetchBranches(true);
                                if (result?.updated) {
                                  console.log('Branch list updated with new branch');
                                } else {
                                  console.log('Branch list was already up to date');
                                }

                                // Notify other components that branches have been updated
                                console.log('Notifying other components...');
                                notifyBranchRefresh();
                              } else {
                                // Show error toast
                                setToast({
                                  visible: true,
                                  message: data.message || 'Failed to add branch',
                                  type: 'error'
                                });
                              }
                            } catch (error) {
                              console.error('Error adding branch:', error);
                              setToast({
                                visible: true,
                                message: 'Error occurred while adding branch',
                                type: 'error'
                              });
                            }
                          }
                        }}
                        className="bg-gradient-to-r from-[#D5A64A] to-[#D5A64A] hover:from-[#B88622] hover:to-[#B88622] active:brightness-95 text-[#171411] px-6 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-200 inline-flex items-center justify-center gap-2 border border-white/10 shadow-[0_5px_18px_rgba(213,166,74,0.18)] hover:shadow-[0_7px_22px_rgba(213,166,74,0.20)] focus:outline-none focus:ring-2 focus:ring-[#D5A64A]/50 focus:ring-offset-2 focus:ring-offset-[#0D0B09]">
                        Add Branch
                      </button>
                    </div>
                  </div>
                </Modal>

                <Modal
                  isOpen={editingBranch !== null}
                  onClose={() => {
                    setEditingBranch(null);
                  }}
                  title="Edit Branch"
                >
                  {editingBranch && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Branch Name <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={editingBranch.data.name}
                          onChange={(e) => setEditingBranch({
                            ...editingBranch,
                            data: { ...editingBranch.data, name: e.target.value }
                          })}
                          className={`w-full px-4 py-3 bg-[#101010] border ${!editingBranch.data.name && 'border-red-500'} border-[#D5A64A] border-opacity-30 text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
                          placeholder="Enter branch name"
                          required
                        />
                        {!editingBranch.data.name && <p className="text-red-500 text-xs mt-1">Branch name is required</p>}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Branch Address <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={editingBranch.data.address}
                          onChange={(e) => setEditingBranch({
                            ...editingBranch,
                            data: { ...editingBranch.data, address: e.target.value }
                          })}
                          className={`w-full px-4 py-3 bg-[#101010] border ${!editingBranch.data.address && 'border-red-500'} border-[#D5A64A] border-opacity-30 text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
                          placeholder="Enter branch address"
                          required
                        />
                        {!editingBranch.data.address && <p className="text-red-500 text-xs mt-1">Branch address is required</p>}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Opening Time</label>
                        <input
                          type="time"
                          value={editingBranch.data.openingTime || ''}
                          onChange={(e) => setEditingBranch({
                            ...editingBranch,
                            data: { ...editingBranch.data, openingTime: e.target.value }
                          })}
                          className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors [color-scheme:dark]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Closing Time</label>
                        <input
                          type="time"
                          value={editingBranch.data.closingTime || ''}
                          onChange={(e) => setEditingBranch({
                            ...editingBranch,
                            data: { ...editingBranch.data, closingTime: e.target.value }
                          })}
                          className="w-full px-4 py-3 bg-[#0D0B09] border border-[#353535] text-gray-100 rounded-xl focus:ring-2 focus:ring-[#D5A64A]/60 focus:border-[#D5A64A] placeholder:text-gray-500 transition-colors [color-scheme:dark]"
                        />
                      </div>
                      <div>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingBranch.data.active}
                            onChange={(e) => setEditingBranch({
                              ...editingBranch,
                              data: { ...editingBranch.data, active: e.target.checked }
                            })}
                            className="rounded border-[#D5A64A] border-opacity-30 bg-[#101010] text-[#D5A64A] focus:ring-[#D5A64A]"
                          />
                          <span className="text-sm font-medium text-gray-300">Branch Active</span>
                        </label>
                      </div>
                      <div className="flex space-x-3 pt-4">
                        <button
                          onClick={async () => {
                            if (editingBranch && editingBranch.data.name && editingBranch.data.address) {
                              // Capture the data before closing modal
                              const branchToUpdate = branches[editingBranch.index];
                              const branchId = branchToUpdate.id;
                              const updateData: any = {
                                name: editingBranch.data.name,
                                address: editingBranch.data.address,
                                isActive: editingBranch.data.active
                              };
                              
                              // Add opening time if provided (convert to HH:mm:ss format)
                              if (editingBranch.data.openingTime) {
                                updateData.openingTime = editingBranch.data.openingTime + ':00';
                              }
                              
                              // Add closing time if provided (convert to HH:mm:ss format)
                              if (editingBranch.data.closingTime) {
                                updateData.closingTime = editingBranch.data.closingTime + ':00';
                              }

                              // Close the modal immediately
                              setEditingBranch(null);

                              try {
                                if (!branchId) {
                                  setToast({
                                    visible: true,
                                    message: 'Error: Branch ID not found',
                                    type: 'error'
                                  });
                                  return;
                                }

                                // Update branch via API
                                const response = await fetch(buildApiUrl(`${API_CONFIG.ENDPOINTS.BRANCHES}/${branchId}`), createFetchOptions('PUT', updateData));

                                const data = await response.json();

                                if (data && data.statusCode === 200) {
                                  console.log('Branch update successful, starting smart refresh...');

                                  // Show success toast immediately
                                  setToast({
                                    visible: true,
                                    message: 'Branch updated successfully',
                                    type: 'success'
                                  });

                                  // Smart refresh: only update if there are actual changes
                                  console.log('Starting smart branch refresh after update...');
                                  const result = await fetchBranches(true);
                                  if (result?.updated) {
                                    console.log('Branch list updated with changes');
                                  } else {
                                    console.log('Branch list was already up to date');
                                  }

                                  // Notify other components that branches have been updated
                                  console.log('Notifying other components after update...');
                                  notifyBranchRefresh();
                                } else {
                                  // Show error toast
                                  setToast({
                                    visible: true,
                                    message: data.message || 'Failed to update branch',
                                    type: 'error'
                                  });
                                }
                              } catch (error) {
                                console.error('Error updating branch:', error);
                                setToast({
                                  visible: true,
                                  message: 'Error occurred while updating branch',
                                  type: 'error'
                                });
                              }
                            }
                          }}
                          className="w-full bg-[#D5A64A] hover:bg-[#B88622] active:bg-[#9A701F] text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 inline-flex items-center justify-center gap-2 border border-[#E7C477]/40 shadow-[0_4px_14px_rgba(213,166,74,0.18)] hover:shadow-[0_6px_18px_rgba(8,123,235,0.32)] focus:outline-none focus:ring-2 focus:ring-[#D5A64A]/50 focus:ring-offset-2 focus:ring-offset-[#0D0B09]">
                          Save Changes
                        </button>
                      </div>
                    </div>
                  )}
                </Modal>

                <div className="space-y-4">
                  {branches.map((branch, index) => {
                    const openingTimeFormatted = formatTime(branch.openingTime);
                    const closingTimeFormatted = formatTime(branch.closingTime);
                    const showTimings = openingTimeFormatted && closingTimeFormatted;
                    
                    return (
                      <div key={branch.id || index} className="flex items-center justify-between p-4 bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] transition-colors">
                        <div>
                          <h5 className="font-semibold text-gray-100">{branch.name}</h5>
                          <p className="text-sm text-gray-400">{branch.address}</p>
                          {showTimings && (
                            <p className="text-sm text-[#D5A64A] mt-1 flex items-center gap-1.5">
                              <Clock size={14} className="flex-shrink-0" />
                              <span>Opens: {openingTimeFormatted} to {closingTimeFormatted}</span>
                            </p>
                          )}
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${branch.active ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400'}`}>
                            {branch.active ? 'Active' : 'Inactive'}
                          </span>
                          <button
                            className="text-[#D5A64A] hover:text-[#E7C477] font-medium text-sm transition-colors"
                            onClick={() => {
                              setEditingBranch({ index, data: { ...branch } });
                            }}
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'about' && (
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-gray-100">About RC Fitness Studio</h3>

              <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] p-6 shadow-lg shadow-black/10">
                <div className="space-y-6">
                  {/* App Version */}
                  <div className="flex items-start justify-between pb-4 border-b border-[#D5A64A]/30">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-100 mb-1">Application Version</h4>
                      <p className="text-sm text-gray-400">Current version of the software</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-[#D5A64A]">v1.0</div>
                    </div>
                  </div>

                  {/* Release Date */}
                  <div className="flex items-start justify-between pb-4 border-b border-[#D5A64A]/30">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-100 mb-1">Release Date</h4>
                      <p className="text-sm text-gray-400">Latest version release information</p>
                    </div>
                    <div className="text-right">
                      <div className="text-base text-gray-200">March 20, 2026</div>
                      <div className="text-sm text-gray-400">{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</div>
                    </div>
                  </div>

                  {/* Application Info */}
                  <div className="pt-2 border-l-2 border-l-[#D5A64A] pl-4">
                    <h4 className="text-lg font-semibold text-gray-100 mb-3">Application Information</h4>
                    <div className="space-y-2 text-sm text-gray-300">
                      <p><span className="text-gray-400">Platform:</span> Web Application</p>
                      <p><span className="text-gray-400">Developer:</span> RC Fitness Studio Team</p>
                      <p><span className="text-gray-400">License:</span> Proprietary</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Gym Modal */}
      <Modal
        isOpen={showCreateGymModal}
        onClose={() => {
          setShowCreateGymModal(false);
          setNewGym({ name: '', phoneNumber: '', email: '' }); // Reset form when modal is closed
        }}
        title="Create New Gym"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Gym Name <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={newGym.name}
              onChange={(e) => setNewGym({ ...newGym, name: e.target.value })}
              className={`w-full px-4 py-3 bg-[#101010] border ${!newGym.name ? 'border-red-500' : 'border-[#D5A64A] border-opacity-30'} text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
              placeholder="Enter gym name"
              required
            />
            {!newGym.name && <p className="text-red-500 text-xs mt-1">Gym name is required</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Phone Number <span className="text-red-500">*</span></label>
            <input
              type="tel"
              maxLength={10}
              value={newGym.phoneNumber}
              onChange={(e) => {
                const phoneNumber = e.target.value;
                // Only allow digits and ensure max length of 10
                if (/^\d*$/.test(phoneNumber) && phoneNumber.length <= 10) {
                  setNewGym({ ...newGym, phoneNumber });
                }
              }}
              onKeyPress={(e) => {
                // Prevent typing more than 10 digits
                if (newGym.phoneNumber.length >= 10 && e.key !== 'Backspace' && e.key !== 'Delete') {
                  e.preventDefault();
                }
                // Only allow digits
                if (!/\d/.test(e.key)) {
                  e.preventDefault();
                }
              }}
              className={`w-full px-4 py-3 bg-[#101010] border ${!newGym.phoneNumber || newGym.phoneNumber.length !== 10 ? 'border-red-500' : 'border-[#D5A64A] border-opacity-30'} text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
              placeholder="Enter exactly 10 digits"
              required
            />
            {(!newGym.phoneNumber || newGym.phoneNumber.length !== 10) && (
              <p className="text-red-500 text-xs mt-1">Phone number must be exactly 10 digits</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Email <span className="text-red-500">*</span></label>
            <input
              type="email"
              value={newGym.email}
              onChange={(e) => setNewGym({ ...newGym, email: e.target.value })}
              className={`w-full px-4 py-3 bg-[#101010] border ${!newGym.email || !newGym.email.includes('@') || !newGym.email.includes('.com') ? 'border-red-500' : 'border-[#D5A64A] border-opacity-30'} text-gray-200 rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent`}
              placeholder="Enter email address"
              required
            />
            {(!newGym.email || !newGym.email.includes('@') || !newGym.email.includes('.com')) && (
              <p className="text-red-500 text-xs mt-1">Email must contain @ and .com</p>
            )}
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              onClick={async () => {
                // Validate all fields before submitting
                if (newGym.name &&
                  newGym.phoneNumber &&
                  newGym.phoneNumber.length === 10 &&
                  newGym.email &&
                  newGym.email.includes('@') &&
                  newGym.email.includes('.com')) {

                  // Close the modal immediately
                  setShowCreateGymModal(false);

                  try {
                    // Create gym via API
                    const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.GYMS), createFetchOptions('POST', {
                      name: newGym.name,
                      phoneNumber: newGym.phoneNumber,
                      email: newGym.email
                    }));

                    const data = await response.json();

                    if (data && data.statusCode === 200) {
                      // Show success toast
                      setToast({
                        visible: true,
                        message: 'Gym created successfully!',
                        type: 'success'
                      });

                      // Reset form
                      setNewGym({ name: '', phoneNumber: '', email: '' });

                      // Set the new gym ID for use in the application
                      if (data.gym && data.gym.id) {
                        setGymId(data.gym.id);
                      }

                      // Refresh gym details to show the new gym
                      fetchGymDetails();

                      // Trigger /api/branches API to fetch branches for the new gym
                      fetchBranches();
                    } else {
                      // Show error toast
                      setToast({
                        visible: true,
                        message: data.message || 'Failed to create gym',
                        type: 'error'
                      });
                    }
                  } catch (error) {
                    console.error('Error creating gym:', error);
                    setToast({
                      visible: true,
                      message: 'Error occurred while creating gym',
                      type: 'error'
                    });
                  }
                } else {
                  // Show validation error toast
                  setToast({
                    visible: true,
                    message: 'Please fill all required fields correctly',
                    type: 'error'
                  });
                }
              }}
              className="w-full bg-[#D5A64A] hover:bg-[#B88622] active:bg-[#9A701F] text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 inline-flex items-center justify-center gap-2 border border-[#E7C477]/40 shadow-[0_4px_14px_rgba(213,166,74,0.18)] hover:shadow-[0_6px_18px_rgba(8,123,235,0.32)] focus:outline-none focus:ring-2 focus:ring-[#D5A64A]/50 focus:ring-offset-2 focus:ring-offset-[#0D0B09]"
            >
              Create Gym
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Modal component for adding new branch
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-2xl w-full max-w-md">
        <div className="flex justify-between items-center p-5 border-b border-[#353535]">
          <h3 className="text-xl font-semibold text-gray-100">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AppSettings;
