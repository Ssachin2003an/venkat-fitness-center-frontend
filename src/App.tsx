import { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  ClipboardCheck,
  CreditCard,
  Package,
  BarChart3,
  Settings as SettingsIcon,
  LogOut,
  X,
  MapPin,
  ChevronDown,
  User,
  Lock,
  HelpCircle
} from 'lucide-react';
import { FiSidebar } from "react-icons/fi";
import logoImage from './components/Images/logo.png';
import Login from './components/Login';
import DeveloperLogin from './components/DeveloperLogin';
import DeveloperSignup from './components/DeveloperSignup';
import Dashboard from './components/Dashboard';
import GymUsers from './components/GymUsers';
import Trainers from './components/Trainers';
import Payments from './components/Payments';
import Subscriptions from './components/Subscriptions';
import Reports from './components/Reports';
import AppSettings from './components/Settings';
import { fetchBranches as apiFetchBranches, fetchBranchesSimple as apiFetchBranchesSimple, removeAuthToken, isAuthenticated as checkAuthentication, subscribeToBranchRefresh, logout, fetchCurrentUser } from './utils/apiConfig';
import Toast from './components/ui/Toast';
import ProfileModal from './components/ProfileModal';
import ChangePasswordModal from './components/ChangePasswordModal';

const menuItems = [
  {
    section: 'Main Menu',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'users', label: 'Gym Users', icon: Users },
      { id: 'trainers', label: 'Trainers / Staff', icon: UserCheck },
    ]
  },
  {
    section: 'Business',
    items: [
      { id: 'payments', label: 'Payments & Billing', icon: CreditCard },
      { id: 'subscriptions', label: 'Subscription Plans', icon: Package },
      { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    ]
  },
  {
    section: 'System',
    items: [
      { id: 'settings', label: 'Settings', icon: SettingsIcon },
    ]
  }
];


function App() {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true); // Start with sidebar open
  const [selectedBranch, setSelectedBranch] = useState('All Branches');
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    id?: number;
    fullName?: string;
    email?: string;
    name?: string;
    phone?: string;
    role?: string;
    roleTitle?: string;
    branchName?: string;
    branchId?: number;
    isDeveloper?: boolean;
    gender?: string;
    dateOfBirth?: string;
    createdDate?: string;
    dob?: string;
    joinDate?: string;
  } | null>(null);

  // Pre-processed user data for the profile modal to avoid calculations during render
  const [profileData, setProfileData] = useState({
    id: 0,
    fullName: '',
    gender: '-',
    email: '-',
    phone: '-',
    role: '-',
    roleTitle: '-',
    branchName: '-',
    branchId: 0,
    joinDate: '',
    dob: '',
    createdDate: '',
    dateOfBirth: '',
  });
  const [branches, setBranches] = useState<{ id: number, name: string }[]>([]);
  const [accessiblePaymentBranches, setAccessiblePaymentBranches] = useState<string[]>([]);
  const [accessibleSubscriptionBranches, setAccessibleSubscriptionBranches] = useState<string[]>([]);
  const [accessibleUsersBranches, setAccessibleUsersBranches] = useState<string[]>([]);
  const [accessibleTrainersBranches, setAccessibleTrainersBranches] = useState<string[]>([]);
  const [accessDeniedComponents, setAccessDeniedComponents] = useState<Set<string>>(new Set());
  const [isLoadingBranches, setIsLoadingBranches] = useState(false);
  const [dashboardHasSingleBranch, setDashboardHasSingleBranch] = useState(false);
  const [usersHasSingleBranch, setUsersHasSingleBranch] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // State for enquiry data to pre-fill in GymUsers add member modal
  const [enquiryDataForMember, setEnquiryDataForMember] = useState<{
    name: string;
    phone: string;
    email: string;
    branchId: number;
    branchName: string;
    subscriptionId: number;
  } | null>(null);

  // State for non-member data to pre-fill in GymUsers add member modal
  const [nonMemberDataForMember, setNonMemberDataForMember] = useState<{
    fullName: string;
    phone: string;
    email: string;
    dob: string | null;
    gender: string | null;
  } | null>(null);
  const [toast, setToast] = useState<{
    isVisible: boolean;
    message: string;
    type: 'success' | 'error' | 'info';
  }>({
    isVisible: false,
    message: '',
    type: 'success'
  });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Close the dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowBranchDropdown(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setShowProfileDropdown(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Function to fetch branches from API
  const fetchBranches = async () => {
    console.log('App.tsx: Fetching branches for navbar dropdown using simple endpoint...');
    setIsLoadingBranches(true);
    try {
      const data = await apiFetchBranchesSimple();

      // Check for a 404 "No branches found" response, which we'll treat silently
      if (data.statusCode === 404 && data.message && data.message.toLowerCase().includes('no branches found')) {
        console.log('App.tsx: No branches found. Setting empty array.');
        setBranches([]);
      } else if (data.statusCode === 200 && Array.isArray(data.branches)) {
        // Only keep branches with isActive true and map to id and name
        const formattedBranches = data.branches
          .filter((branch: { id: number, name: string, address?: string, isActive?: boolean }) => branch.isActive)
          .map((branch: { id: number, name: string, address?: string, isActive?: boolean }) => ({
            id: branch.id,
            name: branch.name
          }));
        setBranches(formattedBranches);
        console.log('App.tsx: Branches fetched successfully for navbar:', formattedBranches);

        // Auto-select the single branch if there's only one available
        if (formattedBranches.length === 1 && selectedBranch === 'All Branches') {
          setSelectedBranch(formattedBranches[0].name);
          console.log('App.tsx: Auto-selected single branch:', formattedBranches[0].name);
        }
      } else {
        console.error('App.tsx: Failed to fetch branches:', data.message);
      }
    } catch (error) {
      // Check if this is a 404 "No branches found" error that we want to handle silently
      const errorMessage = error?.toString() || '';
      if (!(errorMessage.includes('404') && errorMessage.toLowerCase().includes('branches'))) {
        console.error('App.tsx: Error fetching branches:', error);
      } else {
        console.log('App.tsx: No branches found (404 error). Setting empty array.');
        setBranches([]);
      }
    } finally {
      setIsLoadingBranches(false);
    }
  };

  // Handler for when accessible payment branches change
  const handleAccessibleBranchesChange = (accessibleBranches: string[]) => {
    setAccessiblePaymentBranches(accessibleBranches);

    // If we're on payments page and current selected branch is not accessible, 
    // auto-select the first accessible branch or "All Branches"
    if (activeMenu === 'payments' && accessibleBranches.length > 0) {
      if (selectedBranch !== 'All Branches' && !accessibleBranches.includes(selectedBranch)) {
        // If only one accessible branch, select it; otherwise, default to "All Branches"
        if (accessibleBranches.length === 1) {
          setSelectedBranch(accessibleBranches[0]);
        } else {
          setSelectedBranch('All Branches');
        }
      }
    }
  };

  // Handler for when accessible subscription branches change
  const handleAccessibleSubscriptionBranchesChange = (accessibleBranches: string[]) => {
    setAccessibleSubscriptionBranches(accessibleBranches);

    // If we're on subscriptions page and current selected branch is not accessible, 
    // auto-select the first accessible branch or "All Branches"
    if (activeMenu === 'subscriptions' && accessibleBranches.length > 0) {
      if (selectedBranch !== 'All Branches' && !accessibleBranches.includes(selectedBranch)) {
        // If only one accessible branch, select it; otherwise, default to "All Branches"
        if (accessibleBranches.length === 1) {
          setSelectedBranch(accessibleBranches[0]);
        } else {
          setSelectedBranch('All Branches');
        }
      }
    }
  };

  // Handler for when accessible users branches change
  const handleAccessibleUsersBranchesChange = (accessibleBranches: string[]) => {
    console.log('Users accessible branches changed:', accessibleBranches);
    setAccessibleUsersBranches(accessibleBranches);
    // Update single branch state for hiding dropdown
    setUsersHasSingleBranch(accessibleBranches.length === 1);
    // Auto-select single branch if available
    if (accessibleBranches.length === 1 && selectedBranch === 'All Branches') {
      setSelectedBranch(accessibleBranches[0]);
      console.log('App.tsx: Auto-selected single branch from users data:', accessibleBranches[0]);
    }
  };

  // Handler for when accessible trainers branches change
  const handleAccessibleTrainersBranchesChange = (accessibleBranches: string[]) => {
    console.log('Trainers accessible branches changed:', accessibleBranches);
    setAccessibleTrainersBranches(accessibleBranches);
    // No auto-selection logic - users can freely choose any branch or "All Branches"
  };

  // Handler for tracking access denied status
  const handleAccessDeniedChange = (componentName: string, isAccessDenied: boolean) => {
    setAccessDeniedComponents(prev => {
      const newSet = new Set(prev);
      if (isAccessDenied) {
        newSet.add(componentName);
      } else {
        newSet.delete(componentName);
      }
      return newSet;
    });
  };

  // Handler for when dashboard detects only one branch
  const handleSingleBranchDetected = (branchName: string) => {
    console.log('App.tsx: Single branch detected from dashboard API:', branchName);
    if (selectedBranch === 'All Branches') {
      setSelectedBranch(branchName);
      console.log('App.tsx: Auto-selected single branch from dashboard stats:', branchName);
    }
  };

  // Handler for dashboard branch count changes
  const handleDashboardBranchCountChange = (hasSingleBranch: boolean) => {
    setDashboardHasSingleBranch(hasSingleBranch);
    console.log('App.tsx: Dashboard branch count changed, single branch:', hasSingleBranch);
  };

  // Handler for navigating to GymUsers with enquiry data to register as member
  const handleEnquiryToMember = (enquiryData: {
    name: string;
    phone: string;
    email: string;
    branchId: number;
    branchName: string;
    subscriptionId: number;
  }) => {
    setEnquiryDataForMember(enquiryData);
    setActiveMenu('users');
  };

  // Handler to clear enquiry data after modal is closed or success
  const handleClearEnquiryData = () => {
    setEnquiryDataForMember(null);
  };

  // Handler for navigating to GymUsers with non-member data to register as member
  const handleNonMemberToMember = (nonMemberData: {
    fullName: string;
    phone: string;
    email: string;
    dob: string | null;
    gender: string | null;
  }) => {
    setNonMemberDataForMember(nonMemberData);
    setActiveMenu('users');
  };

  // Handler to clear non-member data after modal is closed or success
  const handleClearNonMemberData = () => {
    setNonMemberDataForMember(null);
  };

  // Check if we're on the developer login path
  const isDeveloperLoginPath = window.location.pathname === '/developer/login';

  // Check for saved authentication state on component mount
  useEffect(() => {
    // Check for existing token
    if (checkAuthentication()) {
      setIsAuthenticated(true);
      // Try to restore user from localStorage
      const savedUser = localStorage.getItem('currentUser');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
      fetchBranches(); // Fetch branches when authenticated
    }
  }, []);

  // Update profile data whenever currentUser changes
  useEffect(() => {
    if (currentUser) {
      // Try to get extra fields from localStorage user if not present in currentUser
      let localUser: any = {};
      try {
        localUser = JSON.parse(localStorage.getItem('user') || '{}');
      } catch { }

      setProfileData({
        id: currentUser?.id || localUser.id || 0,
        fullName: currentUser?.fullName || currentUser?.name || localUser.fullName || localUser.name || '',
        gender: currentUser?.gender || localUser.gender || '-',
        email: localUser.email || currentUser?.email || '-', // Prioritize email from localStorage to get original value
        phone: currentUser?.phone || localUser.phone || '-',
        role: currentUser?.role || localUser.role || '-',
        roleTitle: currentUser?.role || localUser.role || '-',
        branchName: currentUser?.branchName || localUser.branchName || '-',
        branchId: currentUser?.branchId || localUser.branchId || 0,
        joinDate: currentUser?.createdDate || localUser.createdDate || '',
        dob: currentUser?.dateOfBirth || currentUser?.dob || localUser.dateOfBirth || localUser.dob || '',
        createdDate: currentUser?.createdDate || localUser.createdDate || '',
        dateOfBirth: currentUser?.dateOfBirth || localUser.dateOfBirth || currentUser?.dob || localUser.dob || '',
      });
    }
  }, [currentUser]);

  // Subscribe to branch refresh notifications from Settings component
  useEffect(() => {
    if (isAuthenticated) {
      const unsubscribe = subscribeToBranchRefresh(() => {
        console.log('Branch refresh notification received in App component (navbar)');
        // Refresh branches in navbar dropdown when notification is received
        fetchBranches();
      });

      // Cleanup subscription on component unmount or when authentication changes
      return unsubscribe;
    }
  }, [isAuthenticated]);

  // Handle auto-selection of branch when switching to pages with restricted access
  useEffect(() => {
    if (activeMenu === 'payments' && accessiblePaymentBranches.length === 1) {
      // If user only has access to one branch, auto-select it
      const accessibleBranch = accessiblePaymentBranches[0];
      if (selectedBranch !== accessibleBranch) {
        setSelectedBranch(accessibleBranch);
      }
    } else if (activeMenu === 'subscriptions' && accessibleSubscriptionBranches.length === 1) {
      // If user only has access to one branch, auto-select it
      const accessibleBranch = accessibleSubscriptionBranches[0];
      if (selectedBranch !== accessibleBranch) {
        setSelectedBranch(accessibleBranch);
      }
    }
    // Removed auto-selection for users, trainers, and classes to prevent flickering
    // Users can freely select "All Branches" or any specific branch
  }, [activeMenu, accessiblePaymentBranches, accessibleSubscriptionBranches, selectedBranch]);

  const handleLogin = (phone: string, _token: string) => {
    console.log('App handleLogin called with:', { phone, token: _token });

    // Get user data from localStorage (stored during login)
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      const user = {
        ...userData,
        name: userData.fullName || phone, // Fallback to phone if fullName not available
        email: userData.email || phone, // Use actual email if available, fallback to phone for backward compatibility
        // Map API response fields to our state
        dateOfBirth: userData.dateOfBirth || userData.dob,
        createdDate: userData.createdDate || userData.joinDate,
        dob: userData.dateOfBirth || userData.dob,
        joinDate: userData.createdDate || userData.joinDate
      };
      setCurrentUser(user);
      localStorage.setItem('currentUser', JSON.stringify(user));

      // Pre-calculate profile data to make modal display faster
      setProfileData({
        id: user.id || 0,
        fullName: user.fullName || user.name || '',
        gender: user.gender || '-',
        email: userData.email || '-', // Use original email from userData, not the modified user object
        phone: user.phone || '-',
        role: user.role || '-',
        roleTitle: user.role || '-',
        branchName: user.branchName || '-',
        branchId: user.branchId || 0,
        joinDate: user.createdDate || user.joinDate || '',
        dob: user.dateOfBirth || user.dob || '',
        createdDate: user.createdDate || '',
        dateOfBirth: user.dateOfBirth || user.dob || '',
      });
    } else {
      // Fallback to old format if no user data in localStorage
      const user = { email: phone, name: phone };
      setCurrentUser(user);
      localStorage.setItem('currentUser', JSON.stringify(user));

      // Set basic profile data
      setProfileData({
        id: 0,
        fullName: phone,
        gender: '-',
        email: phone,
        phone: phone,
        role: '-',
        roleTitle: '-',
        branchName: '-',
        branchId: 0,
        joinDate: '',
        dob: '',
        createdDate: '',
        dateOfBirth: '',
      });
    }

    setIsAuthenticated(true);
    console.log('User authenticated, fetching branches...');
    fetchBranches(); // Fetch branches when authenticated
  };

  // Handler for developer login which accepts a userData object directly
  const handleDeveloperLogin = (userData: any) => {
    console.log('Developer login successful');
    // Map API response fields to our state format
    const user = {
      ...userData,
      dateOfBirth: userData.dateOfBirth || userData.dob,
      createdDate: userData.createdDate || userData.joinDate,
      dob: userData.dateOfBirth || userData.dob,
      joinDate: userData.createdDate || userData.joinDate
    };
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user));

    // Pre-calculate profile data to make modal display faster
    setProfileData({
      id: user.id || 0,
      fullName: user.fullName || user.name || '',
      gender: user.gender || '-',
      email: user.email || '-',
      phone: user.phone || '-',
      role: user.role || '-',
      roleTitle: user.role || '-',
      branchName: user.branchName || '-',
      branchId: user.branchId || 0,
      joinDate: user.createdDate || user.joinDate || '',
      dob: user.dateOfBirth || user.dob || '',
      createdDate: user.createdDate || '',
      dateOfBirth: user.dateOfBirth || user.dob || '',
    });

    setIsAuthenticated(true);
    fetchBranches(); // Fetch branches when authenticated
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

  const handleChangePassword = async (data: { currentPassword: string, newPassword: string }) => {
    try {
      // Get user ID from currentUser or localStorage
      const userId = currentUser?.id || JSON.parse(localStorage.getItem('user') || '{}').id;

      if (!userId) {
        throw new Error('User ID not found. Please try logging in again.');
      }

      console.log('Changing password for user ID:', userId);
      console.log('Password change data:', data);

      // Get auth token
      const token = localStorage.getItem('authToken');
      if (!token) {
        throw new Error('Authentication token not found. Please try logging in again.');
      }

      // Prepare request options
      const requestOptions = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          existingPassword: data.currentPassword,
          newPassword: data.newPassword
        })
      };

      // Make API call to reset password
      const baseUrl = import.meta.env.MODE === 'development' ? '' : 'http://fitness.tigerjeshy.live';
      const response = await fetch(`${baseUrl}/api/auth/reset-password`, requestOptions);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update password');
      }

      const responseData = await response.json();
      console.log('Password change response:', responseData);

      // Show success toast with the message from the API
      showToast(responseData.message, 'success');
      setShowChangePasswordModal(false);

      // If the API response suggests logging in again, log the user out after a delay
      if (responseData.message && responseData.message.toLowerCase().includes('login again')) {
        setTimeout(() => {
          handleLogout();
        }, 3000);
      }
    } catch (error: any) {
      console.error('Error changing password:', error);
      throw new Error(error.message || 'Failed to update password. Please try again.');
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      console.log('Logging out user');
      const response = await logout();

      if (response.success) {
        showToast(response.message || 'Logged out successfully', 'success');
      } else {
        showToast(response.message || 'Logout failed', 'error');
      }
    } catch (error) {
      console.error('Logout error:', error);
      showToast('Logout failed. Please try again.', 'error');
      // Force logout locally even if API call fails
      removeAuthToken();
      localStorage.removeItem('user');
      localStorage.removeItem('currentUser');
      localStorage.removeItem('isDeveloper');
    } finally {
      // Always clear local state regardless of API response
      setCurrentUser(null);
      setIsAuthenticated(false);
      setActiveMenu('dashboard');
      setIsLoggingOut(false);
    }
  };

  const renderContent = () => {
    switch (activeMenu) {
      case 'dashboard': return <Dashboard selectedBranch={selectedBranch} onAccessDeniedChange={(isAccessDenied) => handleAccessDeniedChange('dashboard', isAccessDenied)} onSingleBranchDetected={handleSingleBranchDetected} onDashboardBranchCountChange={handleDashboardBranchCountChange} onEnquiryToMember={handleEnquiryToMember} />;
      case 'users': return <GymUsers selectedBranch={selectedBranch} onAccessibleBranchesChange={handleAccessibleUsersBranchesChange} onAccessDeniedChange={(isAccessDenied) => handleAccessDeniedChange('users', isAccessDenied)} enquiryDataForMember={enquiryDataForMember} onClearEnquiryData={handleClearEnquiryData} nonMemberDataForMember={nonMemberDataForMember} onClearNonMemberData={handleClearNonMemberData} />;
      case 'trainers': return <Trainers selectedBranch={selectedBranch} accessibleBranchesCount={accessibleTrainersBranches.length} onAccessibleBranchesChange={handleAccessibleTrainersBranchesChange} onAccessDeniedChange={(isAccessDenied) => handleAccessDeniedChange('trainers', isAccessDenied)} />;
      case 'payments': return <Payments selectedBranch={selectedBranch} onAccessibleBranchesChange={handleAccessibleBranchesChange} onAccessDeniedChange={(isAccessDenied) => handleAccessDeniedChange('payments', isAccessDenied)} />;
      case 'subscriptions': return <Subscriptions selectedBranch={selectedBranch} onAccessDeniedChange={(isAccessDenied) => handleAccessDeniedChange('subscriptions', isAccessDenied)} onAccessibleBranchesChange={handleAccessibleSubscriptionBranchesChange} />;
      case 'reports': return <Reports />;
      case 'settings': return <AppSettings />;
      default: return <Dashboard selectedBranch={selectedBranch} />;
    }
  };

  return (
    <>
      {!isAuthenticated ? (
        // Show DeveloperLogin for /developer/login path, otherwise show regular Login
        isDeveloperLoginPath ? (
          <DeveloperLogin onLogin={handleDeveloperLogin} />
        ) : (
          <Login onLogin={handleLogin} />
        )
      ) : (
        <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#080D18] flex">
          {/* Sidebar Overlay (only for mobile screens) */}
          <div
            className={`fixed inset-0 bg-[#020711]/75 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${sidebarOpen ? 'z-40 opacity-100' : 'pointer-events-none -z-10 opacity-0'}`}
            onClick={() => setSidebarOpen(false)}
          />

          {/* Sidebar */}
          <aside
            className={`
              fixed inset-y-0 left-0 z-50 flex flex-col
              bg-[#0D1626] text-white
              border-r border-[#1E3550]
              shadow-[12px_0_40px_rgba(0,0,0,0.22)]
              transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
              ${sidebarOpen
                ? 'w-[288px] translate-x-0'
                : 'w-[78px] -translate-x-full lg:translate-x-0'}
              lg:translate-x-0
            `}
          >
            {/* Brand */}
            <div className={`
              relative flex flex-shrink-0 items-center border-b border-[#1E3550]/80
              ${sidebarOpen ? 'h-[128px] justify-center px-5' : 'h-[112px] justify-center px-2'}
            `}>
              {sidebarOpen ? (
                <div className="flex h-full w-full items-center justify-center py-3">
                  <img
                    src={logoImage}
                    alt="RC Fitness Studio"
                    className="h-[104px] w-[142px] object-contain drop-shadow-[0_8px_18px_rgba(8,123,235,0.16)]"
                  />
                </div>
              ) : (
                <img
                  src={logoImage}
                  alt="RC Fitness"
                  className="h-[48px] w-[54px] object-contain"
                />
              )}
            </div>

            {/* Navigation */}
            <nav className={`
              min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-7
              scrollbar-thin scrollbar-thumb-[#263B56] scrollbar-track-transparent
              ${sidebarOpen ? 'px-4' : 'px-3'}
            `}>
              {menuItems.map((group, groupIndex) => (
                <div
                  key={group.section}
                  className={groupIndex === menuItems.length - 1 ? 'mb-0' : 'mb-8'}
                >
                  {sidebarOpen && (
                    <div className="mb-3 flex items-center gap-2 px-3">
                      <span className="text-[10px] font-bold uppercase tracking-[0.19em] text-slate-500">
                        {group.section}
                      </span>
                      <span className="h-px flex-1 bg-gradient-to-r from-[#087BEB]/30 to-transparent" />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeMenu === item.id;

                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveMenu(item.id);
                            if (window.innerWidth < 1024) setSidebarOpen(false);
                          }}
                          title={!sidebarOpen ? item.label : undefined}
                          aria-current={isActive ? 'page' : undefined}
                          className={`
                            group relative flex w-full items-center rounded-xl
                            transition-all duration-200 ease-out
                            focus-visible:outline-none focus-visible:ring-2
                            focus-visible:ring-[#168BFF] focus-visible:ring-offset-2
                            focus-visible:ring-offset-[#0D1626]
                            ${sidebarOpen
                              ? 'min-h-[48px] gap-3.5 px-3.5 text-left'
                              : 'mx-auto h-[48px] max-w-[52px] justify-center'}
                            ${isActive
                              ? 'border border-[#168BFF]/30 bg-gradient-to-r from-[#087BEB]/20 via-[#13243A] to-[#FF6500]/10 text-white shadow-[0_8px_22px_rgba(0,0,0,0.18)]'
                              : 'border border-transparent text-slate-300 hover:border-[#244361] hover:bg-[#142238] hover:text-white'}
                          `}
                        >
                          {isActive && (
                            <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-gradient-to-b from-[#168BFF] to-[#FF6500]" />
                          )}
                          <span className={`
                            flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg
                            transition-all duration-200
                            ${isActive
                              ? 'bg-[#087BEB]/15 text-[#45A4FF]'
                              : 'text-slate-400 group-hover:bg-[#087BEB]/10 group-hover:text-[#45A4FF]'}
                          `}>
                            <Icon className="h-[19px] w-[19px]" strokeWidth={1.9} />
                          </span>
                          {sidebarOpen && (
                            <span className="min-w-0 flex-1 truncate text-[13px] font-medium tracking-[0.01em]">
                              {item.label}
                            </span>
                          )}
                          {isActive && sidebarOpen && (
                            <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gradient-to-r from-[#168BFF] to-[#FF6500] shadow-[0_0_10px_rgba(22,139,255,0.55)]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            {/* Sidebar footer */}
            <div className={`
              flex-shrink-0 border-t border-[#1E3550]/80 bg-[#0A1321]/70
              ${sidebarOpen ? 'p-4' : 'px-3 py-4'}
            `}>
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                title={!sidebarOpen ? 'Logout' : undefined}
                className={`
                  group flex min-h-[48px] w-full items-center rounded-xl
                  text-slate-300 transition-all duration-200
                  hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-300
                  disabled:cursor-not-allowed disabled:opacity-60
                  ${sidebarOpen ? 'gap-3.5 border border-transparent px-3.5 text-left' : 'justify-center'}
                `}
              >
                {isLoggingOut ? (
                  <>
                    <span className="h-5 w-5 flex-shrink-0 animate-spin rounded-full border-2 border-slate-500 border-t-white" />
                    {sidebarOpen && <span className="text-[13px] font-medium">Logging out...</span>}
                  </>
                ) : (
                  <>
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors group-hover:bg-red-500/10 group-hover:text-red-300">
                      <LogOut className="h-[19px] w-[19px]" />
                    </span>
                    {sidebarOpen && <span className="text-[13px] font-medium">Logout</span>}
                  </>
                )}
              </button>
            </div>
          </aside>

          {/* Main Content */}
          <div className={`min-w-0 flex-1 flex flex-col overflow-hidden bg-[#080D18] transition-[margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${sidebarOpen ? 'ml-0 lg:ml-[288px]' : 'ml-0 lg:ml-[78px]'}`}>
            {/* Header */}
            <header className="sticky top-0 z-30 min-h-[76px] flex items-center justify-between gap-3 border-b border-[#1E3550]/50 bg-[#080D18]/95 px-3 shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-xl sm:px-6">
              <div className="flex items-center space-x-4">
                {/* Sidebar Toggle Button (visible on all screens) */}
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="text-gray-300 hover:text-white flex items-center justify-center p-2 rounded-lg hover:bg-[#1B2638] transition-colors"
                  aria-label="Toggle Sidebar"
                  title={sidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
                >
                  <FiSidebar className="h-6 w-6 text-white" />
                </button>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white capitalize truncate">
                  {menuItems.flatMap(section => section.items).find(item => item.id === activeMenu)?.label || 'Dashboard'}
                </h2>
              </div>
              <div className="flex items-center space-x-4">
                {/* Branch Display/Dropdown - Show on Dashboard, Gym Users, Trainers, Payments, and Subscriptions pages */}
                {(activeMenu === 'users' || activeMenu === 'dashboard' || activeMenu === 'trainers' || activeMenu === 'payments' || activeMenu === 'subscriptions') &&
                  !accessDeniedComponents.has(activeMenu) && (
                    // For dashboard, show branch info only if dashboard has multiple branches or specific branch selected
                    activeMenu === 'dashboard' ? (!dashboardHasSingleBranch && (branches.length > 0 || (selectedBranch && selectedBranch !== 'All Branches'))) :
                      // For users page, show dropdown only if there are multiple branches in the data
                      activeMenu === 'users' ? !usersHasSingleBranch : branches.length > 1
                  ) &&
                  !((activeMenu === 'payments' && accessiblePaymentBranches.length === 1) ||
                    (activeMenu === 'subscriptions' && accessibleSubscriptionBranches.length === 1) ||
                    (activeMenu === 'trainers' && accessibleTrainersBranches.length === 1)) && (
                    <div className="relative" ref={dropdownRef}>
                      {/* Show dropdown button for multiple branches, hide completely for dashboard with single branch stats */}
                      {(activeMenu === 'dashboard' && dashboardHasSingleBranch) ? (
                        // Hidden for dashboard with single branch stats - no display at all
                        null
                      ) : (
                        // Dropdown button for all other cases
                        <button
                          onClick={() => setShowBranchDropdown(!showBranchDropdown)}
                          className="flex items-center space-x-2 px-3 py-2 bg-[#111827] text-gray-300 text-sm rounded-lg hover:bg-[#1B2638] transition-colors border border-[#087BEB] border-opacity-20"
                        >
                          <MapPin className="h-4 w-4 text-[#087BEB]" />
                          <span className="hidden sm:inline">{selectedBranch}</span>
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      )}

                      {showBranchDropdown && !(activeMenu === 'dashboard' && dashboardHasSingleBranch) && (
                        <div className="absolute right-0 z-10 mt-2 w-56 rounded-md shadow-lg bg-[#111827] ring-1 ring-[#087BEB] ring-opacity-30">
                          <div className="py-1" role="menu" aria-orientation="vertical">
                            {/* Show "All Branches" option only when appropriate */}
                            {((activeMenu !== 'payments' && activeMenu !== 'subscriptions') ||
                              (activeMenu === 'payments' && (accessiblePaymentBranches.length === 0 || accessiblePaymentBranches.length > 1)) ||
                              (activeMenu === 'subscriptions' && (accessibleSubscriptionBranches.length === 0 || accessibleSubscriptionBranches.length > 1))
                            ) && (
                                <button
                                  key="all-branches"
                                  onClick={() => {
                                    setSelectedBranch('All Branches');
                                    setShowBranchDropdown(false);
                                  }}
                                  className={`block px-4 py-2 text-sm w-full text-left ${selectedBranch === 'All Branches'
                                    ? 'bg-[#1B2638] text-[#00A6FF]'
                                    : 'text-gray-300 hover:bg-[#1B2638] hover:text-[#00A6FF]'
                                    }`}
                                  role="menuitem"
                                >
                                  All Branches
                                </button>
                              )}

                            {isLoadingBranches ? (
                              <div className="px-4 py-2 text-sm text-gray-400">Loading branches...</div>
                            ) : branches.length === 0 ? (
                              <div className="px-4 py-2 text-sm text-gray-400">No branches available</div>
                            ) : (
                              // Filter branches based on accessible branches when on payments or subscriptions page
                              (activeMenu === 'payments' && accessiblePaymentBranches.length > 0
                                ? branches.filter(branch => accessiblePaymentBranches.includes(branch.name))
                                : activeMenu === 'subscriptions' && accessibleSubscriptionBranches.length > 0
                                  ? branches.filter(branch => accessibleSubscriptionBranches.includes(branch.name))
                                  : branches
                              ).map((branch) => {
                                return (
                                  <button
                                    key={branch.id}
                                    onClick={() => {
                                      setSelectedBranch(branch.name);
                                      setShowBranchDropdown(false);
                                    }}
                                    className={`block px-4 py-2 text-sm w-full text-left ${selectedBranch === branch.name
                                      ? 'bg-[#1B2638] text-[#00A6FF]'
                                      : 'text-gray-300 hover:bg-[#1B2638] hover:text-[#00A6FF]'
                                      }`}
                                    role="menuitem"
                                  >
                                    {branch.name}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                <div className="hidden md:flex items-center space-x-2 text-sm text-gray-300 relative" ref={profileDropdownRef}>
                  <div
                    onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                    className="group flex cursor-pointer items-center gap-2.5 rounded-full border border-[#1E3550] bg-[#101B2B] py-1.5 pl-1.5 pr-3 shadow-[0_4px_14px_rgba(0,0,0,0.16)] transition-all duration-200 hover:border-[#087BEB]/60 hover:bg-[#142238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168BFF]/70"
                  >
                    <div className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#087BEB] via-[#168BFF] to-[#FF6500] p-[1.5px] shadow-[0_0_14px_rgba(8,123,235,0.22)]">
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-[#101B2B]">
                        <span className="text-sm font-semibold text-white">
                          {(currentUser?.fullName || currentUser?.name || 'User').charAt(0).toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="flex min-w-0 flex-col items-start leading-tight">
                      <span className="max-w-[150px] truncate text-[13px] font-semibold tracking-[0.01em] text-slate-100 transition-colors group-hover:text-white">
                        {currentUser?.fullName || currentUser?.name || 'User'}
                      </span>
                      <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">
                        {currentUser?.roleTitle || currentUser?.role || 'Account'}
                      </span>
                    </div>
                    <span className="ml-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-slate-400 transition-all duration-200 group-hover:bg-[#087BEB]/15 group-hover:text-[#45A4FF]">
                      <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showProfileDropdown ? 'rotate-180' : ''}`} />
                    </span>
                  </div>

                  {/* Profile Dropdown Menu */}
                  {showProfileDropdown && (
                    <div className="absolute right-0 top-full mt-2 min-w-[18rem] max-w-md w-auto rounded-xl shadow-lg bg-[#111827] border border-[#087BEB] border-opacity-30 z-50 overflow-hidden">
                      {/* Profile Section */}
                      <div className="p-4 bg-[#1B2638]">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 flex-shrink-0 bg-[#087BEB] rounded-full flex items-center justify-center">
                            <span className="text-white font-semibold text-lg">
                              {currentUser?.name?.charAt(0) || currentUser?.fullName?.charAt(0) || 'A'}
                            </span>
                          </div>
                          <div className="flex flex-col flex-grow overflow-hidden">
                            <span className="text-white font-bold text-lg truncate">
                              {currentUser?.fullName || currentUser?.name || 'User'}
                            </span>
                            {currentUser?.roleTitle && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-600 text-white mt-1 w-fit">
                                {currentUser.roleTitle}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Divider */}
                      <div className="border-t border-[#087BEB] border-opacity-20"></div>

                      {/* Menu Options */}
                      <div className="py-2 whitespace-normal">
                        <button
                          className="flex items-center space-x-3 px-4 py-3 text-sm text-gray-300 w-full text-left hover:bg-gray-800 hover:text-white transition-colors duration-200"
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent event bubbling
                            setShowProfileModal(true);
                            setShowProfileDropdown(false);
                          }}
                        >
                          <User className="h-4 w-4 flex-shrink-0" />
                          <span className="flex-grow break-words">My Profile</span>
                        </button>
                        {/* Profile Modal */}
                        {/* Profile Modal - rendered at the root level for better modal behavior */}

                        <button
                          className="flex items-center space-x-3 px-4 py-3 text-sm text-gray-300 w-full text-left hover:bg-gray-800 hover:text-white transition-colors duration-200"
                          onClick={() => {
                            setShowChangePasswordModal(true);
                            setShowProfileDropdown(false);
                          }}
                        >
                          <Lock className="h-4 w-4 flex-shrink-0" />
                          <span className="flex-grow break-words">Change Password</span>
                        </button>

                        <button
                          className="flex items-center space-x-3 px-4 py-3 text-sm text-gray-300 w-full text-left hover:bg-gray-800 hover:text-white transition-colors duration-200"
                          onClick={() => {
                            alert('Help and Support clicked');
                            setShowProfileDropdown(false);
                          }}
                        >
                          <HelpCircle className="h-4 w-4 flex-shrink-0" />
                          <span className="flex-grow break-words">Help & Support</span>
                        </button>

                        <button
                          className="flex items-center space-x-3 px-4 py-3 text-sm w-full text-left hover:bg-red-600 transition-colors duration-200 group"
                          onClick={() => {
                            handleLogout();
                            setShowProfileDropdown(false);
                          }}
                        >
                          <LogOut className="h-4 w-4 text-red-400 group-hover:text-white flex-shrink-0" />
                          <span className="text-red-400 group-hover:text-white flex-grow break-words">Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* Page Content */}
            <main className="flex-1 min-w-0 overflow-auto p-3 sm:p-6 bg-[#080D18]">
              {renderContent()}
            </main>
          </div>
        </div>
      )}

      {/* Toast Component */}
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />

      {/* Profile Modal - rendered at the root level for better behavior */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onUserUpdated={() => {
          // Refetch user details when profile is updated
          const storedUser = localStorage.getItem('user');
          if (storedUser) {
            // Re-fetch latest user data from API and update localStorage
            fetchCurrentUser().then((responseData: any) => {
              if (responseData.success && responseData.data) {
                const updatedUserData = responseData.data;
                localStorage.setItem('user', JSON.stringify(updatedUserData));

                // Update currentUser and profileData with fresh data
                const user = {
                  ...updatedUserData,
                  name: updatedUserData.fullName || updatedUserData.phone,
                  email: updatedUserData.email || updatedUserData.phone,
                  dateOfBirth: updatedUserData.dob,
                  createdDate: updatedUserData.createdAt,
                  joinDate: updatedUserData.createdAt,
                  roleTitle: updatedUserData.role // Ensure roleTitle is set from the role field
                };
                setCurrentUser(user);
                localStorage.setItem('currentUser', JSON.stringify(user));

                setProfileData({
                  id: user.id || 0,
                  fullName: user.fullName || user.name || '',
                  gender: user.gender || '-',
                  email: updatedUserData.email || '-',
                  phone: user.phone || '-',
                  role: user.role || '-',
                  roleTitle: user.role || '-',
                  branchName: user.branchName || '-',
                  branchId: 0,
                  joinDate: user.createdAt || '',
                  dob: user.dob || '',
                  createdDate: user.createdAt || '',
                  dateOfBirth: user.dob || '',
                });
              }
            }).catch((error: any) => {
              console.error('Failed to refresh user data:', error);
            });
          }
        }}
        user={profileData}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
        onSave={handleChangePassword}
      />
    </>
  );
}

export default App;