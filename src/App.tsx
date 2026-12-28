import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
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

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function App() {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true); // Start with sidebar open
  const [selectedBranch, setSelectedBranch] = useState('All Branches');
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [tenantStatus, setTenantStatus] = useState<
    'checking' | 'active' | 'suspended'
  >('checking');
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

  // Detect tenant suspension from any API response.
  useEffect(() => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      if (response.status === 423) setTenantStatus('suspended');
      return response;
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  // Check tenant status immediately and refresh it every 15 seconds.
  useEffect(() => {
    let isMounted = true;
    const checkTenantStatus = async () => {
      try {
        const response = await fetch('/api/tenant/status', {
          method: 'POST',
          credentials: 'include'
        });
        if (!isMounted) return;
        if (response.status === 423) {
          setTenantStatus('suspended');
          return;
        }
        if (response.ok) setTenantStatus('active');
      } catch (error) {
        console.error('Tenant status check failed:', error);
      }
    };

    checkTenantStatus();
    const interval = window.setInterval(checkTenantStatus, 15000);
    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, []);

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

  // ---- Presentation-only derived values ----
  const displayName = currentUser?.fullName || currentUser?.name || 'User';
  const displayRole = currentUser?.roleTitle || currentUser?.role || 'Account';
  const userInitial = displayName.charAt(0).toUpperCase();
  const activeItem = menuItems.flatMap(section => section.items).find(item => item.id === activeMenu);
  const activeSection = menuItems.find(section => section.items.some(item => item.id === activeMenu));

  return (
    <MotionConfig reducedMotion="user">
      {tenantStatus === 'checking' ? (
        <div className="flex min-h-screen w-full items-center justify-center bg-[#080808] px-6 text-white">
          <div className="flex flex-col items-center text-center">
            <img
              src={logoImage}
              alt="Venkat Fitness Center"
              className="mb-8 h-28 w-auto max-w-[240px] object-contain"
            />
            <span className="mb-4 h-10 w-10 animate-spin rounded-full border-2 border-[#D5A64A]/25 border-t-[#D5A64A]" />
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#D5A64A]">
              Verifying website access
            </p>
            <p className="mt-2 text-sm text-[#A9A29A]">
              Please wait while we check your gym account.
            </p>
          </div>
        </div>
      ) : tenantStatus === 'suspended' ? (
        <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#080808] px-5 py-12 text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(213,166,74,0.13),transparent_55%)]" />
          <div className="relative w-full max-w-xl text-center">
            <img
              src={logoImage}
              alt="Venkat Fitness Center"
              className="mx-auto mb-10 h-28 w-auto max-w-[250px] object-contain"
            />
            <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#D5A64A]/35 bg-[#D5A64A]/10 text-[#D5A64A] shadow-[0_0_45px_rgba(213,166,74,0.12)]">
              <Lock className="h-9 w-9" strokeWidth={1.6} />
            </div>
            <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.32em] text-[#D5A64A]">
              VENKAT FITNESS CENTER
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Website Temporarily Suspended
            </h1>
            <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#B9B3AA] sm:text-base">
              Access to this gym website has been temporarily suspended.
              Please contact the administrator for assistance.
            </p>
            <div className="mx-auto mt-9 h-px w-24 bg-gradient-to-r from-transparent via-[#D5A64A]/70 to-transparent" />
            <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#766D60]">
              Access restricted · Please contact support
            </p>
          </div>
        </div>
      ) : (
        <>
      {!isAuthenticated ? (
        // Show DeveloperLogin for /developer/login path, otherwise show regular Login
        isDeveloperLoginPath ? (
          <DeveloperLogin onLogin={handleDeveloperLogin} />
        ) : (
          <Login onLogin={handleLogin} />
        )
      ) : (
        <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-vfc-black text-white">
          {/* Sidebar Overlay (only for mobile screens) */}
          <div
            className={`fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${sidebarOpen ? 'z-40 opacity-100' : 'pointer-events-none -z-10 opacity-0'}`}
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />

          {/* Sidebar */}
          <aside
            aria-label="Primary navigation"
            className={`
              fixed inset-y-0 left-0 z-50 flex flex-col
              border-r border-[#D5A64A]/20
              bg-[radial-gradient(ellipse_at_0%_0%,rgba(213,166,74,0.13),transparent_34%),linear-gradient(180deg,#1D1913_0%,#12100D_48%,#0B0A08_100%)]
              text-white shadow-[18px_0_55px_rgba(0,0,0,0.48)]
              transition-[width,transform] duration-300 ease-vfc
              ${sidebarOpen
                ? 'w-[300px] translate-x-0'
                : 'w-[78px] -translate-x-full lg:translate-x-0'}
              lg:translate-x-0
            `}
          >
            {/* Brand */}
            <div
              className={`
                relative flex flex-shrink-0 items-center justify-center overflow-hidden
                border-b border-[#D5A64A]/20 bg-[radial-gradient(ellipse_at_50%_45%,rgba(213,166,74,0.16),transparent_68%)]
                ${sidebarOpen ? 'h-[154px] px-5 py-4' : 'h-[88px] px-2'}
              `}
            >
              <div className="pointer-events-none absolute inset-x-7 bottom-0 h-px bg-gradient-to-r from-transparent via-[#D5A64A]/70 to-transparent" />

              {sidebarOpen ? (
                <img
                  src={logoImage}
                  alt="Venkat Fitness Center"
                  className="relative h-[126px] w-auto max-w-[246px] object-contain drop-shadow-[0_10px_24px_rgba(213,166,74,0.20)]"
                />
              ) : (
                <img
                  src={logoImage}
                  alt="Venkat Fitness Center"
                  className="h-12 w-12 object-contain"
                />
              )}

              {/* Mobile close */}
              {sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close navigation"
                  className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-vfc-grey transition-colors hover:bg-white/10 hover:text-white lg:hidden"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Navigation */}
            <nav
              className={`
                scrollbar-thin min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-6
                ${sidebarOpen ? 'px-4' : 'px-3'}
              `}
            >
              {menuItems.map((group, groupIndex) => (
                <div
                  key={group.section}
                  className={groupIndex === menuItems.length - 1 ? 'mb-0' : 'mb-8'}
                >
                  {sidebarOpen ? (
                    <div className="mb-3 flex items-center gap-3 px-3">
                      <span className="text-[9px] font-extrabold uppercase tracking-[0.26em] text-[#D5A64A]/75">
                        {group.section}
                      </span>
                      <span className="h-px flex-1 bg-gradient-to-r from-[#6B5425]/65 to-transparent" />
                    </div>
                  ) : (
                    groupIndex > 0 && <div className="mx-auto mb-4 h-px w-7 bg-[#D5A64A]/35" />
                  )}

                  <div className="space-y-1.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeMenu === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveMenu(item.id);
                            if (window.innerWidth < 1024) setSidebarOpen(false);
                          }}
                          title={!sidebarOpen ? item.label : undefined}
                          aria-current={isActive ? 'page' : undefined}
                          className={`
                            group relative flex w-full items-center rounded-[16px]
                            border transition-all duration-200 ease-out
                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5A64A]
                            focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808]
                            ${sidebarOpen
                              ? 'min-h-[50px] gap-3 px-3 text-left'
                              : 'mx-auto h-11 w-11 justify-center'}
                            ${isActive
                              ? 'border-[#D5A64A]/45 bg-[linear-gradient(105deg,rgba(213,166,74,0.22),rgba(213,166,74,0.075))] text-[#F5D58C] shadow-[inset_0_1px_0_rgba(255,230,170,0.10),0_8px_22px_rgba(0,0,0,0.22)]'
                              : 'border-transparent text-[#B9B3AA] hover:border-[#D5A64A]/20 hover:bg-white/[0.045] hover:text-[#F5F0E7]'}
                          `}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="vfc-nav-indicator"
                              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                              className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-full bg-[#FFD36A] shadow-[0_0_14px_rgba(255,196,0,0.75)]"
                            />
                          )}
                          <span className={`
                            flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border transition-all duration-200
                            ${isActive
                              ? 'border-[#D5A64A]/35 bg-[#D5A64A]/20 text-[#FFD36A]'
                              : 'border-white/[0.045] bg-white/[0.035] text-[#AFA99F] group-hover:border-[#D5A64A]/20 group-hover:bg-[#D5A64A]/10 group-hover:text-[#F5D58C]'}
                          `}>
                            <Icon
                              className="h-[19px] w-[19px] transition-transform duration-200 group-hover:scale-110"
                              strokeWidth={isActive ? 2.25 : 1.9}
                            />
                          </span>
                          {sidebarOpen && (
                            <span className={`min-w-0 flex-1 truncate text-[12px] tracking-[0.025em] ${isActive ? 'font-bold' : 'font-medium'}`}>
                              {item.label}
                            </span>
                          )}
                          {sidebarOpen && isActive && (
                            <span className="mr-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#FFD36A] shadow-[0_0_8px_rgba(255,211,106,0.8)]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            {/* Sidebar footer: profile + logout */}
            <div className={`flex-shrink-0 border-t border-[#D5A64A]/20 bg-black/30 ${sidebarOpen ? 'space-y-3 p-4' : 'px-3 py-3'}`}>
              {sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="group flex w-full items-center gap-3 rounded-2xl border border-[#D5A64A]/25 bg-[linear-gradient(110deg,rgba(213,166,74,0.10),rgba(255,255,255,0.025))] p-3 text-left transition-all hover:border-[#D5A64A]/65 hover:bg-[#292319] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5A64A]"
                  title="My Profile"
                >
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-[#FFE09A]/40 bg-gradient-to-br from-[#FFE09A] via-[#D5A64A] to-[#A8751B] font-display text-lg font-bold text-[#171411] shadow-[0_3px_12px_rgba(213,166,74,0.2)]">
                    {userInitial}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-white">{displayName}</span>
                    <span className="mt-0.5 block truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B9AFA1]">{displayRole}</span>
                  </span>
                  <ChevronDown className="h-4 w-4 rotate-[-90deg] text-[#8F8066] transition-transform group-hover:translate-x-0.5 group-hover:text-[#FFD36A]" />
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                title={!sidebarOpen ? 'Logout' : undefined}
                className={`
                  group flex min-h-[46px] w-full items-center rounded-xl border border-transparent
                  text-[#B9B3AA] transition-all duration-200
                  hover:border-red-500/15 hover:bg-red-500/10 hover:text-red-400
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60
                  disabled:cursor-not-allowed disabled:opacity-60
                  ${sidebarOpen ? 'gap-3.5 px-3.5 text-left' : 'mx-auto h-11 w-11 justify-center'}
                `}
              >
                {isLoggingOut ? (
                  <>
                    <span className="h-5 w-5 flex-shrink-0 animate-spin rounded-full border-2 border-[#8F8066] border-t-[#FFD36A]" />
                    {sidebarOpen && <span className="text-[13px] font-medium">Logging out...</span>}
                  </>
                ) : (
                  <>
                    <LogOut className="h-[19px] w-[19px] flex-shrink-0" />
                    {sidebarOpen && <span className="text-[13px] font-medium">Logout</span>}
                  </>
                )}
              </button>
            </div>
          </aside>

          {/* Main Content */}
          <div
            className={`flex min-w-0 flex-1 flex-col overflow-hidden bg-vfc-black transition-[margin] duration-300 ease-vfc ${sidebarOpen ? 'ml-0 lg:ml-[280px]' : 'ml-0 lg:ml-[78px]'}`}
          >
            {/* Header */}
            <header className="sticky top-0 z-30 flex min-h-[68px] items-center justify-between gap-3 border-b border-vfc-border-soft bg-vfc-black/90 px-3 backdrop-blur-xl sm:px-6">
              <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                {/* Sidebar Toggle Button (visible on all screens) */}
                <button
                  type="button"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="flex flex-shrink-0 items-center justify-center rounded-lg border border-transparent p-2 text-vfc-muted transition-all duration-200 hover:border-vfc-border hover:bg-vfc-surface hover:text-vfc-yellow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vfc-yellow active:scale-95"
                  aria-label="Toggle Sidebar"
                  title={sidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
                >
                  <FiSidebar className="h-5 w-5" />
                </button>

                <div className="min-w-0">
                  {/* Breadcrumb */}
                  <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-vfc-grey sm:flex">
                    <span>Venkat Fitness</span>
                    <span className="text-vfc-border-strong">/</span>
                    <span>{activeSection?.section || 'Main Menu'}</span>
                  </nav>
                  <h2 className="truncate font-display text-2xl font-bold uppercase leading-none tracking-wide text-white sm:mt-1 sm:text-[1.7rem]">
                    {activeItem?.label || 'Dashboard'}
                  </h2>
                </div>
              </div>

              <div className="flex flex-shrink-0 items-center gap-2 sm:gap-3">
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
                          type="button"
                          onClick={() => setShowBranchDropdown(!showBranchDropdown)}
                          aria-haspopup="menu"
                          aria-expanded={showBranchDropdown}
                          className="flex h-10 items-center gap-2 rounded-lg border border-vfc-border bg-vfc-charcoal px-3 text-sm text-vfc-muted transition-all duration-200 hover:border-vfc-yellow/50 hover:bg-vfc-surface hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vfc-yellow active:scale-[0.98]"
                        >
                          <MapPin className="h-4 w-4 text-vfc-yellow" />
                          <span className="hidden max-w-[160px] truncate font-medium sm:inline">{selectedBranch}</span>
                          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showBranchDropdown ? 'rotate-180' : ''}`} />
                        </button>
                      )}

                      <AnimatePresence>
                        {showBranchDropdown && !(activeMenu === 'dashboard' && dashboardHasSingleBranch) && (
                          <motion.div
                            initial={{ opacity: 0, y: -8, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.98 }}
                            transition={{ duration: 0.18, ease: EASE_OUT }}
                            className="absolute right-0 z-50 mt-2 w-60 origin-top-right overflow-hidden rounded-xl border border-vfc-border bg-vfc-charcoal shadow-vfc-modal"
                          >
                            <div className="border-b border-vfc-border-soft bg-vfc-deep px-4 py-2.5">
                              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-vfc-grey">Select Branch</span>
                            </div>
                            <div className="scrollbar-thin max-h-72 overflow-y-auto py-1" role="menu" aria-orientation="vertical">
                              {/* Show "All Branches" option only when appropriate */}
                              {((activeMenu !== 'payments' && activeMenu !== 'subscriptions') ||
                                (activeMenu === 'payments' && (accessiblePaymentBranches.length === 0 || accessiblePaymentBranches.length > 1)) ||
                                (activeMenu === 'subscriptions' && (accessibleSubscriptionBranches.length === 0 || accessibleSubscriptionBranches.length > 1))
                              ) && (
                                  <button
                                    key="all-branches"
                                    type="button"
                                    onClick={() => {
                                      setSelectedBranch('All Branches');
                                      setShowBranchDropdown(false);
                                    }}
                                    className={`relative block w-full px-4 py-2.5 text-left text-sm transition-colors ${selectedBranch === 'All Branches'
                                      ? 'bg-vfc-yellow/10 font-semibold text-vfc-yellow'
                                      : 'text-vfc-muted hover:bg-vfc-surface hover:text-white'
                                      }`}
                                    role="menuitem"
                                  >
                                    {selectedBranch === 'All Branches' && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-vfc-yellow" />}
                                    All Branches
                                  </button>
                                )}

                              {isLoadingBranches ? (
                                <div className="px-4 py-2.5 text-sm text-vfc-grey">Loading branches...</div>
                              ) : branches.length === 0 ? (
                                <div className="px-4 py-2.5 text-sm text-vfc-grey">No branches available</div>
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
                                      type="button"
                                      onClick={() => {
                                        setSelectedBranch(branch.name);
                                        setShowBranchDropdown(false);
                                      }}
                                      className={`relative block w-full px-4 py-2.5 text-left text-sm transition-colors ${selectedBranch === branch.name
                                        ? 'bg-vfc-yellow/10 font-semibold text-vfc-yellow'
                                        : 'text-vfc-muted hover:bg-vfc-surface hover:text-white'
                                        }`}
                                      role="menuitem"
                                    >
                                      {selectedBranch === branch.name && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-vfc-yellow" />}
                                      {branch.name}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                {/* Profile menu */}
                <div className="relative flex items-center text-sm text-vfc-muted" ref={profileDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                    aria-haspopup="menu"
                    aria-expanded={showProfileDropdown}
                    className="group flex h-12 items-center gap-3 rounded-2xl border border-[#4A3921] bg-gradient-to-r from-[#211B12] to-[#171411] py-1 pl-1.5 pr-3 shadow-[0_5px_20px_rgba(0,0,0,0.24)] transition-all duration-200 hover:border-[#D5A64A]/70 hover:shadow-[0_0_22px_rgba(213,166,74,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5A64A]"
                  >
                    <span className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-[#F0C66A]/70 bg-gradient-to-br from-[#FFD66B] via-[#D5A64A] to-[#A87322] font-display text-lg font-bold text-[#171411] shadow-[0_0_16px_rgba(213,166,74,0.18)]">
                      {userInitial}
                    </span>
                    <span className="hidden min-w-0 flex-col items-start leading-tight md:flex">
                      <span className="max-w-[150px] truncate text-[13px] font-bold tracking-[0.01em] text-[#F5F0E7]">
                        {displayName}
                      </span>
                      <span className="mt-1 inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-[#D5A64A]">
                        {displayRole}
                      </span>
                    </span>
                    <ChevronDown className={`h-4 w-4 flex-shrink-0 text-vfc-grey transition-all duration-200 group-hover:text-vfc-yellow ${showProfileDropdown ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Profile Dropdown Menu */}
                  <AnimatePresence>
                    {showProfileDropdown && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="absolute right-0 top-full z-50 mt-3 w-[19rem] max-w-[calc(100vw-1.5rem)] origin-top-right overflow-hidden rounded-2xl border border-[#5A4524] bg-[#171411] shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
                      >
                        {/* Profile Section */}
                        <div className="relative border-b border-[#3A3024] bg-gradient-to-br from-[#2B2114] via-[#1C1812] to-[#100E0B] p-5">
                          <div className="absolute inset-x-6 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#D5A64A] to-transparent" />
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-[#F0C66A]/60 bg-gradient-to-br from-[#FFD66B] to-[#B77B22] font-display text-xl font-bold text-[#171411] shadow-[0_0_18px_rgba(213,166,74,0.16)]">
                              {currentUser?.name?.charAt(0) || currentUser?.fullName?.charAt(0) || 'A'}
                            </div>
                            <div className="flex min-w-0 flex-grow flex-col overflow-hidden">
                              <span className="truncate text-base font-bold text-white">
                                {currentUser?.fullName || currentUser?.name || 'User'}
                              </span>
                              {currentUser?.roleTitle && (
                                <span className="mt-1 inline-flex w-fit items-center rounded-full border border-vfc-yellow/30 bg-vfc-yellow/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-vfc-yellow">
                                  {currentUser.roleTitle}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Menu Options */}
                        <div className="whitespace-normal bg-[#14110D] p-2" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-left text-sm text-[#C9C0B4] transition-all duration-200 hover:border-[#5A4524]/70 hover:bg-[#282117] hover:text-[#F5F0E7]"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent event bubbling
                              setShowProfileModal(true);
                              setShowProfileDropdown(false);
                            }}
                          >
                            <User className="h-4 w-4 flex-shrink-0 text-vfc-yellow" />
                            <span className="flex-grow break-words">My Profile</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-left text-sm text-[#C9C0B4] transition-all duration-200 hover:border-[#5A4524]/70 hover:bg-[#282117] hover:text-[#F5F0E7]"
                            onClick={() => {
                              setShowChangePasswordModal(true);
                              setShowProfileDropdown(false);
                            }}
                          >
                            <Lock className="h-4 w-4 flex-shrink-0 text-vfc-yellow" />
                            <span className="flex-grow break-words">Change Password</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-left text-sm text-[#C9C0B4] transition-all duration-200 hover:border-[#5A4524]/70 hover:bg-[#282117] hover:text-[#F5F0E7]"
                            onClick={() => {
                              alert('Help and Support clicked');
                              setShowProfileDropdown(false);
                            }}
                          >
                            <HelpCircle className="h-4 w-4 flex-shrink-0 text-vfc-yellow" />
                            <span className="flex-grow break-words">Help & Support</span>
                          </button>

                          <div className="my-2 h-px bg-gradient-to-r from-transparent via-[#51412A] to-transparent" />

                          <button
                            type="button"
                            role="menuitem"
                            className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition-colors duration-200 hover:bg-red-500/10"
                            onClick={() => {
                              handleLogout();
                              setShowProfileDropdown(false);
                            }}
                          >
                            <LogOut className="h-4 w-4 flex-shrink-0 text-red-400" />
                            <span className="flex-grow break-words text-red-400">Logout</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </header>

            {/* Page Content */}
            <main className="relative min-w-0 flex-1 overflow-auto bg-vfc-black bg-[radial-gradient(ellipse_60%_35%_at_85%_0%,rgba(255,196,0,0.05),transparent_70%)] p-3 sm:p-6 lg:p-8">
              <motion.div
                key={activeMenu}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
              >
                {renderContent()}
              </motion.div>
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
      )}
    </MotionConfig>
  );
}

export default App;