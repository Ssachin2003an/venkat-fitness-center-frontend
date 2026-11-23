import React, { useState, useEffect, useRef } from 'react';
import { Search, Filter, Plus, Edit, Eye, User as UserIcon, Users, Phone, Mail, Calendar, CreditCard, X, Save, Activity } from 'lucide-react';
import { fetchBranches as apiFetchBranches, fetchSubscriptionsByBranch, fetchTrainersByBranch, registerMember as apiRegisterMember, registerExistingMember as apiRegisterExistingMember, fetchMembers as apiFetchMembers, updateMember as apiUpdateMember, fetchMemberById, fetchAllTrainers, fetchMembershipHistory } from '../utils/apiConfig';
import Toast from './ui/Toast';
import CustomCalendar from './ui/CustomCalendar';
import AccessDenied from './ui/AccessDenied';
import MembershipTimelineModal from './MembershipTimelineModal';

interface GymUsersProps {
  selectedBranch?: string;
  onAccessibleBranchesChange?: (accessibleBranches: string[]) => void;
  onAccessDeniedChange?: (isAccessDenied: boolean) => void;
  enquiryDataForMember?: {
    name: string;
    phone: string;
    email: string;
    branchId: number;
    branchName: string;
    subscriptionId: number;
  } | null;
  onClearEnquiryData?: () => void;
  nonMemberDataForMember?: {
    fullName: string;
    phone: string;
    email: string;
    dob: string | null;
    gender: string | null;
  } | null;
  onClearNonMemberData?: () => void;
}


const GymUsers: React.FC<GymUsersProps> = ({
  selectedBranch = 'All Branches',
  onAccessibleBranchesChange,
  onAccessDeniedChange,
  enquiryDataForMember,
  onClearEnquiryData,
  nonMemberDataForMember,
  onClearNonMemberData
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false); // New state for edit mode
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showAddExistingModal, setShowAddExistingModal] = useState(false); // State for add existing member modal
  const [invoiceData, setInvoiceData] = useState<any>(null);
  const [editUser, setEditUser] = useState<any>(null); // State to hold user being edited
  const [originalUserData, setOriginalUserData] = useState<any>(null); // State to track original data for comparison
  interface ExistingMemberType {
    name: string;
    fatherName: string;
    email: string;
    phone: string;
    gender: string;
    dob: string;
    branch: string;
    branchId: number;
    membership: string;
    subscriptionId: number;
    trainer: string;
    trainerId: number;
    paymentMethod: string;
    amountReceived: string;
    paymentDate: string;
    joinedAt: string; // Added for membership start date
    admissionDate: string;
    status: string;
    membershipPrice: number; // Added for price calculation
    discount: string | number; // Discount amount
    remainingAmount: number; // Added for price calculation
    dueDate: string; // Added for due date selection
    paymentMethods: { paymentMethod: string; amount: string }[];
  }

  const [existingMember, setExistingMember] = useState<ExistingMemberType>({
    name: '',
    fatherName: '',
    email: '',
    phone: '',
    gender: '',
    dob: '',
    branch: '',
    branchId: 0,
    membership: '',
    subscriptionId: 0,
    trainer: '',
    trainerId: 0,
    paymentMethod: 'Cash',
    amountReceived: '',
    paymentDate: '',
    joinedAt: new Date().toISOString().split('T')[0], // Membership start date - default to today
    admissionDate: new Date().toISOString().split('T')[0], // Default to current date, hidden from UI
    status: 'Active', // Default to Active, hidden from UI
    membershipPrice: 0,
    discount: '',
    remainingAmount: 0,
    dueDate: '',
    paymentMethods: [{ paymentMethod: '', amount: '' }, { paymentMethod: '', amount: '' }]
  }); // State for existing member data
  const [existingMemberErrors, setExistingMemberErrors] = useState<{ [key: string]: string }>({});
  const [isSavingExistingMember, setIsSavingExistingMember] = useState(false);
  const [dateRange, setDateRange] = useState<{ startDate: string | null, endDate: string | null }>({
    startDate: null,
    endDate: null
  });
  const [timeFilter, setTimeFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);

  // Member data state
  const [users, setUsers] = useState<any[]>([]);  // Start with empty array, no mock data
  const [isLoadingMembers, setIsLoadingMembers] = useState(true);  // Start with loading state true
  const [showSkeletonLoading, setShowSkeletonLoading] = useState(true); // Skeleton loading for 3 seconds
  const [showCardSkeletonLoading, setShowCardSkeletonLoading] = useState(true); // Card skeleton loading for 2 seconds

  // Branch data state
  const [branches, setBranches] = useState<{ id: number, name: string }[]>([]);
  const [isLoadingBranches, setIsLoadingBranches] = useState(false);

  // Subscriptions data state
  const [subscriptions, setSubscriptions] = useState<{ id: number, planType: string, finalPrice: number, isActive: boolean }[]>([]);
  const [isLoadingSubscriptions, setIsLoadingSubscriptions] = useState(false);

  // Trainers data state
  const [trainers, setTrainers] = useState<{ id: number, name: string }[]>([]);
  const [isLoadingTrainers, setIsLoadingTrainers] = useState(false);

  // Loading states for save operations
  const [isSavingMember, setIsSavingMember] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Access denied state
  const [isAccessDenied, setIsAccessDenied] = useState(false);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState('');
  const [hasMultipleBranches, setHasMultipleBranches] = useState(true); // Track if there are multiple branches available

  // Toast state
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');
  const [showToast, setShowToast] = useState(false);

  // Membership Timeline Modal State
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [membershipTimelineData, setMembershipTimelineData] = useState<any>(null);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);

  // Skeleton loading effect - cards for 2 seconds, table for 3 seconds
  useEffect(() => {
    const cardTimer = setTimeout(() => {
      setShowCardSkeletonLoading(false);
    }, 1000);
    const tableTimer = setTimeout(() => {
      setShowSkeletonLoading(false);
    }, 1000);
    return () => {
      clearTimeout(cardTimer);
      clearTimeout(tableTimer);
    };
  }, []);

  // Filter states - REMOVED DUPLICATES - using the detailed ones below

  const [newUser, setNewUser] = useState({
    name: '',
    fatherName: '',
    email: '',
    phone: '',
    branch: '',
    branchId: 0,
    trainer: '',
    trainerId: 0, // Store the trainer ID
    gender: '',
    dob: '',
    paymentMethod: '',
    cashReceived: '',
    membershipPlan: '', // Selected plan (1 month, 3 months, etc.)
    subscriptionId: 0, // The subscription ID
    membershipPrice: 0, // The full price of the selected plan
    discount: '', // Discount amount
    remainingAmount: 0, // The remaining amount to be paid
    dueDate: '', // Date when the remaining amount is due
    startingAt: new Date().toISOString().split('T')[0], // Date when the member starts - default to today
    // Multiple payment methods
    paymentMethods: [
      { paymentMethod: '', amount: '' },
      { paymentMethod: '', amount: '' }
    ]
  });
  // Filter states
  const [statusFilters, setStatusFilters] = useState<{ [key: string]: boolean }>({
    Active: false,
    InActive: false,
    pending: false,
    Expired: false
  });
  const [membershipFilters, setMembershipFilters] = useState<{ [key: string]: boolean }>({});
  const [membershipDurationFilters, setMembershipDurationFilters] = useState<{ [key: string]: boolean }>({
    'days': false,
    'weeks': false,
    'months': false,
    'years': false
  });
  const [trainerFilters, setTrainerFilters] = useState<{ [key: string]: boolean }>({});
  const [showPendingOnly, setShowPendingOnly] = useState(false);

  const itemsPerPage = 8;

  // Fetch members when component mounts, selected branch changes, or refreshTrigger is updated
  useEffect(() => {
    let branchId: number | undefined = undefined;

    // If a specific branch is selected, find its ID
    if (selectedBranch !== 'All Branches') {
      const selectedBranchObj = branches.find(branch => branch.name === selectedBranch);
      if (selectedBranchObj) {
        branchId = selectedBranchObj.id;
      }
    }

    fetchMembers(branchId);

    // If we have a specific branch, fetch its subscriptions for filter options
    if (branchId) {
      fetchSubscriptions(branchId);
    }
  }, [selectedBranch, branches, refreshTrigger]);

  // Initialize trainer and membership filters from data
  useEffect(() => {
    // Always initialize filters from user data first - using membershipDuration which now maps to membershipPlanName
    const uniqueMembershipsFromUsers = Array.from(new Set(users.map(user => user.membershipDuration)))
      .filter(membership => membership && membership !== 'N/A');

    const uniqueTrainers = Array.from(new Set(users.map(user => user.trainer)))
      .filter(trainer => trainer && trainer !== 'N/A');

    // Set trainer filters
    const initialTrainerFilters = uniqueTrainers.reduce((acc, trainer) => {
      acc[trainer] = false;
      return acc;
    }, {} as { [key: string]: boolean });

    // Start with memberships from users (these are the actual membershipPlanName values like "Monthly", "Quarterly")
    const initialMembershipFilters = uniqueMembershipsFromUsers.reduce((acc, membership) => {
      acc[membership] = false;
      return acc;
    }, {} as { [key: string]: boolean });

    // Add any additional memberships from active subscriptions
    if (subscriptions.length > 0) {
      subscriptions
        .filter(sub => sub.isActive)
        .forEach(sub => {
          // Map subscription planType to the format used in membershipPlanName
          const planDuration = sub.planType === 'Monthly' ? 'Monthly' :
            sub.planType === 'Quarterly' ? 'Quarterly' :
              sub.planType === 'Half-Yearly' ? 'Half-Yearly' :
                sub.planType === 'Yearly' ? 'Yearly' : sub.planType;
          if (!initialMembershipFilters.hasOwnProperty(planDuration)) {
            initialMembershipFilters[planDuration] = false;
          }
        });
    }

    // Update the filters
    setMembershipFilters(prevFilters => ({
      ...prevFilters,
      ...initialMembershipFilters
    }));
    setTrainerFilters(prevFilters => ({
      ...prevFilters,
      ...initialTrainerFilters
    }));

    // Log the available filters for debugging
    console.log('Available membership types from API:', Object.keys(initialMembershipFilters));
    console.log('Available trainers:', Object.keys(initialTrainerFilters));

  }, [users, subscriptions]); // Update when users or subscriptions change

  // Reset to first page when branch changes or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedBranch, showPendingOnly, statusFilters, membershipFilters, trainerFilters]);

  // Check for expired memberships and update status accordingly
  useEffect(() => {
    if (users.length > 0) {
      const currentDate = new Date();
      // Reset time to start of day for accurate comparison
      currentDate.setHours(0, 0, 0, 0);
      let hasExpiredMemberships = false;

      const updatedUsers = users.map(user => {
        // Skip if already expired, no plan expiry data, or status is not 'Active'
        // Only override to 'Expired' if current status is 'Active'
        if (user.status !== 'Active' || !user.planExpiryRaw) {
          return user;
        }

        try {
          // Use the raw date for better comparison
          const expiryDate = new Date(user.planExpiryRaw);
          expiryDate.setHours(0, 0, 0, 0);

          // Check if the plan has expired and status is Active
          if (currentDate > expiryDate) {
            hasExpiredMemberships = true;
            return { ...user, status: 'Expired' };
          }
        } catch (error) {
          console.warn('Could not parse expiry date for user:', user.name, user.planExpiryRaw);
        }

        return user;
      });

      // Only update state if there were changes
      if (hasExpiredMemberships) {
        setUsers(updatedUsers);
      }
    }
  }, [refreshTrigger]); // Run when refreshTrigger changes to avoid infinite loop

  // Periodically check for expired memberships (every 5 minutes)
  useEffect(() => {
    const interval = setInterval(() => {
      // Trigger a refresh check for expired memberships
      setRefreshTrigger(prev => prev + 1);
    }, 5 * 60 * 1000); // 5 minutes in milliseconds

    return () => clearInterval(interval);
  }, []);

  // Handle clicks outside the date picker to close it
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setShowDatePicker(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Handle enquiry data to pre-fill add member modal
  useEffect(() => {
    if (enquiryDataForMember) {
      // Pre-fill the newUser state with enquiry data
      setNewUser(prev => ({
        ...prev,
        name: enquiryDataForMember.name || '',
        email: enquiryDataForMember.email || '',
        phone: enquiryDataForMember.phone || '',
        branch: enquiryDataForMember.branchName || '',
        branchId: enquiryDataForMember.branchId || 0,
        subscriptionId: enquiryDataForMember.subscriptionId || 0
      }));

      // Fetch subscriptions for the branch if branchId is provided
      if (enquiryDataForMember.branchId > 0) {
        fetchSubscriptions(enquiryDataForMember.branchId);
        fetchTrainers(enquiryDataForMember.branchId);
      }

      // Open the add member modal
      setShowAddModal(true);
    }
  }, [enquiryDataForMember]);

  // Update newUser with subscription details when subscriptions are loaded and subscriptionId is set from enquiry
  useEffect(() => {
    if (enquiryDataForMember && enquiryDataForMember.subscriptionId > 0 && subscriptions.length > 0) {
      const selectedSubscription = subscriptions.find(sub => sub.id === enquiryDataForMember.subscriptionId);
      if (selectedSubscription) {
        setNewUser(prev => ({
          ...prev,
          subscriptionId: selectedSubscription.id,
          membershipPrice: selectedSubscription.finalPrice,
          remainingAmount: selectedSubscription.finalPrice
        }));
      }
    }
  }, [subscriptions, enquiryDataForMember]);

  // Handle non-member data to pre-fill add member modal
  useEffect(() => {
    if (nonMemberDataForMember) {
      // Format DOB to YYYY-MM-DD if it exists
      let formattedDob = '';
      if (nonMemberDataForMember.dob) {
        try {
          const dobDate = new Date(nonMemberDataForMember.dob);
          if (!isNaN(dobDate.getTime())) {
            formattedDob = dobDate.toISOString().split('T')[0];
          }
        } catch (error) {
          console.error('Error formatting DOB:', error);
        }
      }

      // Pre-fill the newUser state with non-member data
      setNewUser(prev => ({
        ...prev,
        name: nonMemberDataForMember.fullName || '',
        email: nonMemberDataForMember.email || '',
        phone: nonMemberDataForMember.phone || '',
        dob: formattedDob,
        gender: nonMemberDataForMember.gender || ''
      }));

      // Open the add member modal
      setShowAddModal(true);
    }
  }, [nonMemberDataForMember]);

  // Invoice preview functionality is implemented in Dashboard.tsx

  // Helper function to calculate days for calendar
  const getDaysInMonth = (dateString?: string) => {
    const date = dateString ? new Date(dateString) : new Date();
    const year = date.getFullYear();
    const month = date.getMonth();

    // First day of the month
    const firstDay = new Date(year, month, 1);
    // Last day of the month
    const lastDay = new Date(year, month + 1, 0);

    const daysInMonth = lastDay.getDate();
    const firstDayOfWeek = firstDay.getDay(); // 0 = Sunday, 1 = Monday, etc.

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push({
        day: 0,
        disabled: true,
        date: new Date(year, month, -firstDayOfWeek + i + 1).getTime(),
        isToday: false,
        isSelected: false
      });
    }

    // Today's date for comparison
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Selected date for comparison
    const selectedDate = dateString ? new Date(dateString) : null;
    if (selectedDate) {
      selectedDate.setHours(0, 0, 0, 0);
    }

    // Add the days of the month
    for (let i = 1; i <= daysInMonth; i++) {
      const currentDate = new Date(year, month, i);
      currentDate.setHours(0, 0, 0, 0);

      days.push({
        day: i,
        disabled: false,
        date: currentDate.getTime(),
        isToday: currentDate.getTime() === today.getTime(),
        isSelected: selectedDate ? currentDate.getTime() === selectedDate.getTime() : false
      });
    }

    // Add empty cells for days after the last day of the month to complete the grid
    const remainingCells = 42 - days.length; // 6 rows of 7 days
    for (let i = 1; i <= remainingCells; i++) {
      days.push({
        day: 0,
        disabled: true,
        date: new Date(year, month + 1, i).getTime(),
        isToday: false,
        isSelected: false
      });
    }

    return days;
  };

  // Calculate plan start date from expiry and membership plan
  const calculateStartDateFromExpiry = (expiryDate: string | null, membershipPlan: string): string => {
    if (!expiryDate || !membershipPlan) return 'N/A';

    try {
      // Parse the expiry date
      const expiry = new Date(expiryDate);
      if (isNaN(expiry.getTime())) return 'N/A';

      // Extract plan count and type from membership plan (e.g., "1 months", "2 weeks")
      const parts = membershipPlan.trim().split(' ');
      if (parts.length < 2) return 'N/A';

      const planCount = parseInt(parts[0]);
      const planType = parts[1].toLowerCase();

      if (isNaN(planCount)) return 'N/A';

      // Calculate start date by subtracting the duration from expiry
      const startDate = new Date(expiry);

      switch (planType) {
        case 'months':
        case 'month':
          startDate.setMonth(startDate.getMonth() - planCount);
          break;
        case 'weeks':
        case 'week':
          startDate.setDate(startDate.getDate() - (planCount * 7));
          break;
        case 'days':
        case 'day':
          startDate.setDate(startDate.getDate() - planCount);
          break;
        case 'years':
        case 'year':
          startDate.setFullYear(startDate.getFullYear() - planCount);
          break;
        default:
          return 'N/A';
      }

      return startDate.toLocaleDateString();
    } catch (error) {
      console.error('Error calculating start date:', error);
      return 'N/A';
    }
  };

  // Status and membership color functions removed as they're now inlined

  // Helper function to apply time filter
  const applyTimeFilter = (user: any, filterType: string | null) => {
    if (!filterType) return true;

    // Use pre-computed createdAtDate for better performance
    const userCreatedDate = user.createdAtDate;
    if (!userCreatedDate) return false; // If no createdAt date, exclude from filter

    const today = new Date(); // Use current date for real-time filtering

    switch (filterType) {
      case '1d':
        // Last 24 hours
        const oneDayAgo = new Date(today);
        oneDayAgo.setDate(today.getDate() - 1);
        return userCreatedDate >= oneDayAgo;

      case '3d':
        // Last 3 days
        const threeDaysAgo = new Date(today);
        threeDaysAgo.setDate(today.getDate() - 3);
        return userCreatedDate >= threeDaysAgo;

      case '1w':
        // Last week
        const oneWeekAgo = new Date(today);
        oneWeekAgo.setDate(today.getDate() - 7);
        return userCreatedDate >= oneWeekAgo;

      case '1m':
        // Last month
        const oneMonthAgo = new Date(today);
        oneMonthAgo.setMonth(today.getMonth() - 1);
        return userCreatedDate >= oneMonthAgo;

      default:
        return true;
    }
  };

  // Filter users based on search term, selected branch, and applied filters
  const filteredUsers = users
    .filter(user => {
      // Normalize phone numbers for search (remove spaces, hyphens, and country codes)
      const normalizePhone = (phone: string) => phone.replace(/[\s\-+]/g, '');
      const userPhone = normalizePhone(user.phone || '');
      const searchPhone = normalizePhone(searchTerm);
      
      // Search term filter - includes name, email, phone, membership, trainer, and plan expiry
      const matchesSearch =
        user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        userPhone.includes(searchPhone) ||
        user.membership?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.trainer?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.planExpiry?.toLowerCase().includes(searchTerm.toLowerCase());

      // Branch filter
      const matchesBranch = selectedBranch === 'All Branches' || user.branch === selectedBranch;

      // Status filter
      const anyStatusSelected = Object.values(statusFilters).some(value => value);
      // Handle case-insensitive matching for status
      const normalizedStatus = user.status || '';
      const matchesStatus = !anyStatusSelected ||
        (normalizedStatus.toLowerCase() === 'active' && statusFilters['Active']) ||
        (normalizedStatus.toLowerCase() === 'inactive' && statusFilters['InActive']) ||
        (normalizedStatus.toLowerCase() === 'pending' && statusFilters['pending']) ||
        (normalizedStatus.toLowerCase() === 'expired' && statusFilters['Expired']);

      // Check if any membership or duration filters are selected
      const membershipFiltersSelected = Object.values(membershipFilters).some(value => value);
      const durationFiltersSelected = Object.values(membershipDurationFilters).some(value => value);

      // Extract plan type from membership duration (e.g., "20 days" -> "days")
      const userDuration = user.membershipDuration || 'months'; // Default to months if not set
      const planType = userDuration.trim().split(' ').pop()?.toLowerCase() || 'months'; // Extract the last word (plan type)

      const matchesMembershipDuration = !membershipFiltersSelected ||
        membershipFilters[userDuration] === true;

      // Duration filter check from duration filters - now comparing with extracted plan type
      const matchesDurationFilter = !durationFiltersSelected ||
        membershipDurationFilters[planType] === true;

      // Combined membership filter result
      const matchesMembership = matchesMembershipDuration && matchesDurationFilter;

      // Trainer filter
      const anyTrainerSelected = Object.values(trainerFilters).some(value => value);
      const matchesTrainer = !anyTrainerSelected || trainerFilters[user.trainer] === true;

      // Pending only filter
      const matchesPending = !showPendingOnly || user.status.toLowerCase() === 'pending';

      // We're keeping track of updatedAt but not filtering by it anymore

      // Time filter (1d, 3d, 1w, 1m)
      const matchesTimeFilter = applyTimeFilter(user, timeFilter);

      // Date range filter - now using createdAt instead of joinDate
      let matchesDateRange = true;
      if (dateRange.startDate && dateRange.endDate) {
        // Use pre-computed createdAtDate for better performance
        const userCreatedDate = user.createdAtDate;

        if (userCreatedDate) {
          const startDate = new Date(dateRange.startDate);
          const endDate = new Date(dateRange.endDate);
          // Add one day to make the end date inclusive
          endDate.setDate(endDate.getDate() + 1);
          matchesDateRange = userCreatedDate >= startDate && userCreatedDate < endDate;
        } else {
          // If no createdAt date, exclude from filter results
          matchesDateRange = false;
        }
      }

      return matchesSearch && matchesBranch && matchesStatus && matchesMembership &&
        matchesTrainer && matchesPending && matchesDateRange && matchesTimeFilter;
    })
    // Sort users by userId in descending order (highest first)
    .sort((a, b) => {
      const userIdA = a.userId || 0;
      const userIdB = b.userId || 0;
      return userIdB - userIdA;
    });

  // Calculate pagination
  const indexOfLastUser = currentPage * itemsPerPage;
  const indexOfFirstUser = indexOfLastUser - itemsPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

  // Handle page navigation
  const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const goToPrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  const openUserModal = (user: any) => {
    console.log('Opening user modal with data:', {
      gender: user.gender,
      dob: user.dob
    });
    setSelectedUser(user);
    setShowModal(true);
  };

  // Function to open edit modal for a user with data fetching
  const openEditModal = async (user: any) => {
    try {
      // Clear previous edit user state first to prevent data carryover
      setEditUser(null);

      // Log the complete user object to inspect all fields
      console.log('Opening edit modal for user:', user);

      // Process phone number from row data - strip +91 prefix if it exists
      let phoneNumber = user.phone || '';
      if (phoneNumber.startsWith('+91')) {
        phoneNumber = phoneNumber.substring(3);
      }

      // Format date of birth from row data if needed - handle empty/null values explicitly
      let dob = '';
      console.log('Original DOB value:', user.dob, 'Type:', typeof user.dob);

      if (user.dob && user.dob !== 'N/A' && typeof user.dob === 'string') {
        try {
          const dateObj = new Date(user.dob);
          if (!isNaN(dateObj.getTime())) {
            dob = dateObj.toISOString().split('T')[0];
            console.log('Formatted DOB:', dob);
          } else {
            console.warn('Invalid date format for DOB:', user.dob);
            dob = ''; // Explicitly set to empty string for invalid dates
          }
        } catch (dateError) {
          console.warn('Could not parse date:', user.dob, dateError);
          dob = ''; // Explicitly set to empty string on error
        }
      } else {
        console.log('No DOB or DOB is N/A, setting to empty string');
        dob = ''; // Explicitly set to empty string when no DOB
      }

      // Parse gender value - ensure it matches one of our options
      let genderValue = user.gender || '';
      if (genderValue && !['Male', 'Female', 'Other'].includes(genderValue)) {
        // Try to normalize the gender value
        const normalizedGender = genderValue.charAt(0).toUpperCase() + genderValue.slice(1).toLowerCase();
        if (['Male', 'Female', 'Other'].includes(normalizedGender)) {
          genderValue = normalizedGender;
        }
      }

      // Parse status value - ensure it matches one of our options
      let statusValue = user.status || '';
      if (statusValue && !['Active', 'InActive', 'pending', 'Expired'].includes(statusValue)) {
        // Try to normalize the status value
        const normalizedStatus = statusValue.charAt(0).toUpperCase() + statusValue.slice(1).toLowerCase();
        if (normalizedStatus === 'Inactive') {
          statusValue = 'InActive'; // Match exact case in dropdown
        } else if (['Active', 'Pending', 'Expired'].includes(normalizedStatus)) {
          statusValue = normalizedStatus === 'Pending' ? 'pending' : normalizedStatus;
        }
      }

      // Find trainer ID if trainer name is provided
      let trainerId = null;
      if (user.trainer && trainers.length > 0) {
        const trainerObj = trainers.find(t => t.name === user.trainer);
        if (trainerObj) {
          trainerId = trainerObj.id;
        }
      }

      // Process join date to ensure proper format
      let joinDate = '';
      console.log('Processing joinDate for user:', user.id, 'Available date fields:', {
        joinDate: user.joinDate,
        joinDateObj: user.joinDateObj,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      });

      // Try multiple sources for join date
      let dateSource = null;
      if (user.joinDateObj && !isNaN(user.joinDateObj.getTime())) {
        dateSource = user.joinDateObj;
      } else if (user.joinDate && user.joinDate !== 'N/A') {
        try {
          dateSource = new Date(user.joinDate);
          if (isNaN(dateSource.getTime())) {
            dateSource = null;
          }
        } catch (error) {
          console.warn('Invalid joinDate format:', user.joinDate);
          dateSource = null;
        }
      }

      if (dateSource) {
        joinDate = dateSource.toISOString().split('T')[0];
        console.log('Set joinDate to:', joinDate);
      } else {
        console.log('No valid join date found, leaving empty');
      }

      // Immediately set the edit modal with the row data
      const initialEditData = {
        id: user.id,
        name: user.name || '',
        email: user.email || '',
        phone: phoneNumber || '',
        gender: genderValue || '',
        status: statusValue || 'Active',  // Default to Active if empty
        dob: dob || '',
        trainer: user.trainer || '',
        trainerId: trainerId,
        branch: user.branch || '',
        membership: user.membership || '',
        planStartDate: user.planStartDate || '',
        planExpiry: user.planExpiry || '',
        joinDate: joinDate
      };

      setEditUser(initialEditData);

      // Store the original data for comparison when saving
      setOriginalUserData({ ...initialEditData });

      // Debug information to check what data is being loaded
      console.log('Setting initial edit form data:', initialEditData);
      console.log('User object passed to edit modal:', user);

      // Show the edit modal with data from the row
      setShowEditModal(true);

      // Optionally fetch the latest user data from the API in background
      // This will not delay showing the modal, but can update it with fresher data if available
      try {
        // Make an API call to get the latest user data
        const response = await fetchMemberById(user.id);

        // Log the API response to understand its structure
        console.log('API response for member:', response);

        // For this API, the response itself contains the member data (not in a data property)
        if (response) {
          const memberData = response;
          console.log('Member data from API:', memberData);

          // Format phone number - ensure no +91 prefix
          let phoneNumber = memberData.contact || memberData.phone || memberData.phoneNumber || '';
          console.log('Original contact from API:', phoneNumber);
          if (phoneNumber && phoneNumber.startsWith('+91')) {
            phoneNumber = phoneNumber.substring(3);
            console.log('Stripped phone number:', phoneNumber);
          }

          // Process DOB to YYYY-MM-DD format if needed - handle empty/null values explicitly
          let dob = '';
          console.log('DOB from API response:', memberData.dob);

          // Only process DOB if it exists and is not 'N/A'
          if (memberData.dob && memberData.dob !== 'N/A' && typeof memberData.dob === 'string') {
            try {
              const dateObj = new Date(memberData.dob);
              if (!isNaN(dateObj.getTime())) {
                // Format to YYYY-MM-DD for the date input
                dob = dateObj.toISOString().split('T')[0];
                console.log('Formatted DOB for form:', dob);
              } else {
                console.warn('Invalid date format in API response for DOB:', memberData.dob);
                dob = ''; // Explicitly set to empty string for invalid dates
              }
            } catch (dateError) {
              console.warn('Could not parse fetched date:', memberData.dob, dateError);
              dob = ''; // Explicitly set to empty string on error
            }
          } else {
            console.log('No DOB from API or DOB is N/A, setting to empty string');
            dob = ''; // Explicitly set to empty string when no DOB
          }

          // Extract and log all relevant fields for debugging
          console.log('Extracted fields from API:');
          console.log('- userId:', memberData.userId);
          console.log('- userName:', memberData.userName);
          console.log('- contact/phone:', memberData.contact || memberData.phone);
          console.log('- email:', memberData.email);
          console.log('- memberStatus/status:', memberData.memberStatus || memberData.status);
          console.log('- gender:', memberData.gender);
          console.log('- dob:', memberData.dob);

          // Normalize gender value to match select options
          let genderValue = memberData.gender || '';
          if (genderValue && !['Male', 'Female', 'Other'].includes(genderValue)) {
            // Try to normalize the gender value
            const normalizedGender = genderValue.charAt(0).toUpperCase() + genderValue.slice(1).toLowerCase();
            if (['Male', 'Female', 'Other'].includes(normalizedGender)) {
              genderValue = normalizedGender;
            }
            console.log('Normalized gender from API:', genderValue);
          }

          // Normalize status value to match select options
          let statusValue = memberData.memberStatus || memberData.status || '';
          console.log('Original status from API:', statusValue);
          if (statusValue && !['Active', 'InActive', 'pending', 'Expired'].includes(statusValue)) {
            // Try to normalize the status value
            const normalizedStatus = statusValue.charAt(0).toUpperCase() + statusValue.slice(1).toLowerCase();
            if (normalizedStatus === 'Inactive') {
              statusValue = 'InActive'; // Match exact case in dropdown
            } else if (['Active', 'Pending', 'Expired'].includes(normalizedStatus)) {
              statusValue = normalizedStatus === 'Pending' ? 'pending' : normalizedStatus;
            }
            console.log('Normalized status from API:', statusValue);
          }

          // Map new API response fields to our form fields
          const updatedData = {
            id: memberData.userId || memberData.id || editUser.id,
            name: memberData.userName || memberData.fullName || editUser.name,
            email: memberData.email || editUser.email,
            phone: phoneNumber || editUser.phone,
            gender: genderValue || editUser.gender,
            status: statusValue || editUser.status,
            dob: dob || '', // Use empty string if no DOB, don't fallback to editUser.dob
            trainer: memberData.trainerName || editUser.trainer,
            branch: memberData.branchName || editUser.branch,
            membership: memberData.membershipPlanName || editUser.membership,
            planStartDate: memberData.planStartDate ? new Date(memberData.planStartDate).toISOString().split('T')[0] : editUser.planStartDate,
            planExpiry: memberData.planExpiry ? new Date(memberData.planExpiry).toISOString().split('T')[0] : editUser.planExpiry,
            joinDate: memberData.joinedAt ? new Date(memberData.joinedAt).toISOString().split('T')[0] : editUser.joinDate,
            updatedAt: memberData.updatedAt || null
          };

          // Debug information
          console.log('Updated user data from API:', updatedData);

          // Update both the edit form and the original data for comparison
          setEditUser(updatedData);
          setOriginalUserData({ ...updatedData });
        }
      } catch (fetchError) {
        console.error('Error fetching member data from API:', fetchError);
        // The form is already populated with row data, so no fallback needed
      }
    } catch (error) {
      console.error('Error opening edit modal:', error);
      setToastMessage('Error loading user data');
      setToastType('error');
      setShowToast(true);
    }
  };

  const handleAddUser = async () => {
    // Validate age requirement before submitting
    let errors: { [key: string]: string } = {};
    let isValid = true;

    // Check DOB for age requirement (only if DOB is provided)
    if (newUser.dob) {
      const birthDate = new Date(newUser.dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();

      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }

      if (age < 15) {
        errors.dob = 'Member must be at least 15 years old';
        isValid = false;
      }
    }
    // DOB is now optional - no else clause for required validation

    // Required fields validation
    if (!newUser.name) {
      errors.name = 'Name is required';
      isValid = false;
    }
    if (!newUser.branch) {
      errors.branch = 'Branch is required';
      isValid = false;
    }
    if (!newUser.subscriptionId) {
      errors.membershipPlan = 'Membership Plan is required';
      isValid = false;
    }

    // Validate phone format
    const phoneRegex = /^\d{10}$/;
    if (!newUser.phone) {
      errors.phone = 'Phone number is required';
      isValid = false;
    } else if (!phoneRegex.test(newUser.phone) || newUser.phone.length !== 10) {
      errors.phone = 'Phone number must be 10 digits';
      isValid = false;
    }

    // Validate amount received
    const discount = parseFloat(String(newUser.discount)) || 0;
    const finalAmount = newUser.membershipPrice - discount;

    if (newUser.paymentMethod === 'Multiple') {
      // Validate multiple payment methods
      const method1 = newUser.paymentMethods[0];
      const method2 = newUser.paymentMethods[1];

      if (!method1.paymentMethod) {
        errors.cashReceived = 'First payment method is required';
        isValid = false;
      } else if (!method1.amount) {
        errors.cashReceived = 'First payment amount is required';
        isValid = false;
      } else if (parseFloat(method1.amount) <= 0) {
        errors.cashReceived = 'First payment amount must be greater than 0';
        isValid = false;
      } else if (!method2.paymentMethod) {
        errors.cashReceived = 'Second payment method is required';
        isValid = false;
      } else if (!method2.amount) {
        errors.cashReceived = 'Second payment amount is required';
        isValid = false;
      } else if (parseFloat(method2.amount) <= 0) {
        errors.cashReceived = 'Second payment amount must be greater than 0';
        isValid = false;
      } else {
        const total = parseFloat(method1.amount) + parseFloat(method2.amount);
        if (total > finalAmount) {
          errors.cashReceived = `Total amount cannot exceed ₹${finalAmount.toLocaleString()} (after discount)`;
          isValid = false;
        }
      }
    } else {
      // Validate single payment method
      const cashReceived = parseFloat(newUser.cashReceived) || 0;

      if (!newUser.cashReceived) {
        errors.cashReceived = 'Amount received is required';
        isValid = false;
      } else if (cashReceived <= 0) {
        errors.cashReceived = 'Amount must be greater than 0';
        isValid = false;
      } else if (cashReceived > finalAmount) {
        errors.cashReceived = `Amount cannot exceed ₹${finalAmount.toLocaleString()} (after discount)`;
        isValid = false;
      }
    }

    // Update validation errors
    setValidationErrors(errors);

    // If form is valid, submit
    if (isValid) {
      // Call API to register the member
      await registerMember();
    }
  };

  // Function to register member via API
  const registerMember = async () => {
    try {
      setIsSavingMember(true);

      // Find the selected branch ID
      const selectedBranchData = branches.find(branch => branch.name === newUser.branch);
      if (!selectedBranchData) {
        setToastMessage('Selected branch not found');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Find the selected subscription
      const selectedSubscription = subscriptions.find(sub => sub.id === newUser.subscriptionId);
      if (!selectedSubscription) {
        setToastMessage('Selected subscription not found');
        setToastType('error');
        setShowToast(true);
        return;
      }

      const cashReceived = parseFloat(newUser.cashReceived) || 0;

      // Create the user object first
      const userObject: Record<string, any> = {
        branchId: selectedBranchData.id,
        role: "Member",
        fullName: newUser.name,
        fatherName: newUser.fatherName,
        phone: newUser.phone,
        dob: newUser.dob,
        gender: newUser.gender
      };

      // Only add email if it's not empty
      if (newUser.email && newUser.email.trim() !== '') {
        userObject.email = newUser.email.trim();
      }

      // Construct payment object based on payment method
      const paymentObject: Record<string, any> = {
        discount: parseFloat(String(newUser.discount)) || 0,
        paymentDate: new Date().toISOString(),
        notes: ""
      };

      if (newUser.paymentMethod === 'Multiple') {
        // Multiple payment methods
        paymentObject.amount = parseFloat(newUser.paymentMethods[0].amount) + parseFloat(newUser.paymentMethods[1].amount);
        paymentObject.paymentMethods = [
          {
            paymentMethod: newUser.paymentMethods[0].paymentMethod,
            amount: parseFloat(newUser.paymentMethods[0].amount)
          },
          {
            paymentMethod: newUser.paymentMethods[1].paymentMethod,
            amount: parseFloat(newUser.paymentMethods[1].amount)
          }
        ];
      } else {
        // Single payment method
        paymentObject.amount = cashReceived;
        paymentObject.paymentMethod = newUser.paymentMethod;
      }

      const requestBody = {
        user: userObject,
        memberDetails: {
          subscriptionId: newUser.subscriptionId,
          paymentMethod: newUser.paymentMethod === 'Multiple' ? null : newUser.paymentMethod,
          amountReceived: newUser.paymentMethod === 'Multiple'
            ? parseFloat(newUser.paymentMethods[0].amount) + parseFloat(newUser.paymentMethods[1].amount)
            : cashReceived,
          joinedAt: newUser.startingAt ? `${newUser.startingAt}T09:00:00` : new Date().toISOString(),
          ...(newUser.trainerId && { trainerId: newUser.trainerId }), // Include trainerId only if trainer is selected
          ...(newUser.dueDate && newUser.remainingAmount > 0 && { dueDate: new Date(newUser.dueDate).toISOString() }) // Include dueDate only if it exists and there's a remaining amount
        },
        payment: paymentObject
      };

      console.log('Registering member with data:', requestBody);

      console.log('Sending member registration request:', requestBody);
      const data = await apiRegisterMember(requestBody);

      if (data && (data.statusCode === 201 || data.status === 201 || data.code === 201)) {
        console.log('Member registered successfully:', data);

        // Show success toast
        setToastMessage('Member registered successfully!');
        setToastType('success');
        setShowToast(true);

        // Close modal and reset form
        setShowAddModal(false);

        // Clear enquiry data if it was pre-filled from dashboard
        if (onClearEnquiryData) {
          onClearEnquiryData();
        }

        // Clear non-member data if it was pre-filled from non-members page
        if (onClearNonMemberData) {
          onClearNonMemberData();
        }

        // Reset the form
        setNewUser({
          name: '',
          fatherName: '',
          email: '',
          phone: '',
          branch: '',
          branchId: 0,
          trainer: '',
          trainerId: 0,
          gender: '',
          dob: '',
          paymentMethod: '',
          cashReceived: '',
          membershipPlan: '',
          subscriptionId: 0,
          membershipPrice: 0,
          discount: '',
          remainingAmount: 0,
          dueDate: '',
          startingAt: todayStr, // Reset to today
          paymentMethods: [{ paymentMethod: '', amount: '' }, { paymentMethod: '', amount: '' }]
        });

        // Clear data arrays
        setTrainers([]);
        setSubscriptions([]);
        setBranches([]);

        // Clear validation errors
        setValidationErrors({});

        // Refresh members list after successful registration
        refreshMembers();
      } else if (data && data.statusCode === 403) {
        console.error('Permission denied:', data);
        setToastMessage(data.message || 'Permission denied: You do not have write access to register members');
        setToastType('error');
        setShowToast(true);
      } else {
        console.error('Unexpected response format:', data);
        const errorMsg = data?.message || 'Error registering member: Unexpected response';
        setToastMessage(errorMsg.includes('Transaction silently rolled back') ? 'Email or phone number exist' : errorMsg);
        setToastType('error');
        setShowToast(true);
      }
    } catch (error: any) {
      console.error('Error registering member:', error);

      // Check if error has response with statusCode and message
      if (error && typeof error === 'object' && 'statusCode' in error) {
        if (error.statusCode === 403) {
          setToastMessage(error.message || 'Permission denied: You do not have write access to register members');
        } else {
          const errorMsg = error.message || 'An error occurred while registering the member';
          setToastMessage(errorMsg.includes('Transaction silently rolled back') ? 'Email or phone number exist' : errorMsg);
        }
      } else {
        const errorMsg = error?.message || 'An error occurred while registering the member';
        setToastMessage(errorMsg.includes('Transaction silently rolled back') ? 'Email or phone number exist' : errorMsg);
      }

      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingMember(false);
    }
  };

  // State for validation errors
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

  // Function to fetch members from API
  const fetchMembers = async (branchId?: number) => {
    // Don't show loading state if we already have data
    // This prevents the table from disappearing during refresh
    const hasExistingData = users.length > 0;

    if (!hasExistingData) {
      setIsLoadingMembers(true);
    }

    try {
      const data = await apiFetchMembers(branchId);
      console.log('API response:', data);

      // Check for access denied response (403)
      if (data.statusCode === 403) {
        console.log('Access denied response received');
        setIsAccessDenied(true);
        setAccessDeniedMessage(data.message || 'Access denied. You don\'t have permission to view members.');
        setUsers([]);
        onAccessDeniedChange?.(true);
        return;
      }

      // Reset access denied state if we get a successful response
      setIsAccessDenied(false);
      setAccessDeniedMessage('');
      onAccessDeniedChange?.(false);

      if (data.statusCode === 200 && Array.isArray(data.members)) {
        try {
          const processMember = (member: any) => {
            if (!member || typeof member !== 'object') {
              console.error('Invalid member object:', member);
              return null;
            }

            return {
              id: member.userId,
              name: member.userName || 'Unknown',
              email: member.email || '',
              phone: member.contact || '',
              membership: member.membershipPlanName || 'N/A',
              membershipDuration: member.membershipPlanName || 'Monthly',
              // Normalize the status value to match our filter keys
              status: (() => {
                const status = member.memberStatus || 'Unknown';
                const lowercaseStatus = status.toLowerCase();


                // First normalize the status
                let normalizedStatus;
                if (lowercaseStatus === 'active') normalizedStatus = 'Active';
                else if (lowercaseStatus === 'inactive') normalizedStatus = 'InActive';
                else if (lowercaseStatus === 'pending') normalizedStatus = 'pending';
                else if (lowercaseStatus === 'expired') normalizedStatus = 'Expired';
                else normalizedStatus = status; // Keep the original if no match

                // Check if plan has expired and override status if needed
                // Only override to 'Expired' if current status is 'Active'
                if (member.paymentPlanExpiry && normalizedStatus === 'Active') {
                  const currentDate = new Date();
                  const expiryDate = new Date(member.paymentPlanExpiry);

                  // Reset time to start of day for accurate comparison
                  currentDate.setHours(0, 0, 0, 0);
                  expiryDate.setHours(0, 0, 0, 0);

                  // If current date is past the expiry date and status is Active, override to 'Expired'
                  if (currentDate > expiryDate) {
                    return 'Expired';
                  }
                }

                return normalizedStatus;
              })(),
              planExpiry: member.paymentPlanExpiry ? new Date(member.paymentPlanExpiry).toLocaleDateString() : 'N/A',
              planExpiryRaw: member.paymentPlanExpiry || null, // Store raw date for better comparison
              planStartDate: member.planStartDate ? new Date(member.planStartDate).toLocaleDateString() : 'N/A',
              dueDate: member.dueDate ? new Date(member.dueDate).toLocaleDateString() : 'N/A',
              dueDateRaw: member.dueDate || null, // Store raw due date
              trainer: member.trainerName || 'N/A',
              joinDate: member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : 'N/A',
              gender: member.gender || member.userGender || '',
              dob: member.dob || member.dateOfBirth || member.birthDate || '',
              lastPayment: '',
              avatar: '',
              branch: member.branchName || 'Unknown',
              updatedAt: member.updatedAt || null,
              createdAt: member.createdAt || null,
              updatedAtDate: member.updatedAt ? new Date(member.updatedAt) : null,
              createdAtDate: member.createdAt ? new Date(member.createdAt) : null,
              joinDateObj: member.joinedAt ? new Date(member.joinedAt) : null,
              memberId: member.memberId,
            };
          };

          if (data.members.length > 0) {
            // Process all members in one go
            const allMembers = data.members
              .map(processMember)
              .filter(Boolean);

            // Only update the UI once with the complete data
            setUsers(allMembers);
            console.log('All members processed:', allMembers.length);

            // Extract unique branches from member data and notify parent
            const memberBranches: string[] = allMembers
              .map((member: any) => member.branch)
              .filter((branch: any): branch is string =>
                typeof branch === 'string' && branch.length > 0 && branch !== 'Unknown'
              );
            const uniqueBranches = Array.from(new Set(memberBranches));
            console.log('Unique branches from members data:', uniqueBranches);

            // Only update hasMultipleBranches if we haven't already determined it from /api/branches
            // If /api/branches returned only one branch, keep hasMultipleBranches as false regardless of member data
            if (branches.length !== 1) {
              setHasMultipleBranches(uniqueBranches.length > 1);
            }
            onAccessibleBranchesChange?.(uniqueBranches);
          } else {
            // Only set empty array if we didn't have data before
            // This prevents showing "no members found" when there's a temporary API error
            if (!hasExistingData) {
              setUsers([]);
            } else {
              console.log('No members returned but keeping existing data');
            }
          }
        } catch (mappingError) {
          console.error('Error mapping API data:', mappingError);
          // Only clear data if we don't already have users displayed
          if (!hasExistingData) {
            setUsers([]);
          }
        }
      } else {
        console.error('Failed to fetch members:', data.message);
        // Only clear data if we don't already have users displayed
        if (!hasExistingData) {
          setUsers([]);
        }
      }
    } catch (error) {
      console.error('Error fetching members:', error);
      // Only clear data if we don't already have users displayed
      if (!hasExistingData) {
        setUsers([]);
      }
    } finally {
      // Always reset loading states regardless of outcome
      setIsLoadingMembers(false);
    }
  };

  // Refresh function to reload members data
  const refreshMembers = () => {
    console.log('Triggering members data refresh...');
    // Simply increment the refresh trigger to cause the useEffect to run
    setRefreshTrigger(prev => prev + 1);
  };

  const openMembershipTimelineModal = async (member: any) => {
    try {
      // Find the memberId - now explicitly available in our member objects
      const memberId = member.memberId;
      if (!memberId) {
        setToastMessage('Member ID not found for timeline');
        setToastType('error');
        setShowToast(true);
        return;
      }

      setIsLoadingTimeline(true);
      setShowTimelineModal(true);
      setMembershipTimelineData(null);

      const data = await fetchMembershipHistory(memberId);
      if (data && data.statusCode === 200) {
        setMembershipTimelineData(data);
      } else {
        setToastMessage(data?.message || 'Failed to fetch membership history');
        setToastType('error');
        setShowToast(true);
      }
    } catch (error: any) {
      console.error('Error fetching membership history:', error);
      setToastMessage(error.message || 'Error fetching membership history');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsLoadingTimeline(false);
    }
  };

  // Function to fetch branches from API
  const fetchBranches = async () => {
    setIsLoadingBranches(true);
    try {
      const data = await apiFetchBranches();

      // Check for a 404 "No branches found" response, which we'll treat silently
      if (data.statusCode === 404 && data.message && data.message.toLowerCase().includes('no branches found')) {
        console.log('No branches found. Setting empty array.');
        setBranches([]);
        setHasMultipleBranches(false);
        onAccessibleBranchesChange?.([]);
      } else if (data.statusCode === 200 && Array.isArray(data.branches)) {
        // Only keep branches with isActive true and map to id and name
        const formattedBranches = data.branches
          .filter((branch: { id: number, name: string, address?: string, isActive?: boolean }) => branch.isActive)
          .map((branch: { id: number, name: string, address?: string, isActive?: boolean }) => ({
            id: branch.id,
            name: branch.name
          }));
        setBranches(formattedBranches);
        console.log('Branches fetched successfully:', formattedBranches);

        // Notify parent component about accessible branches
        const branchNames = formattedBranches.map((branch: { id: number, name: string }) => branch.name);
        setHasMultipleBranches(branchNames.length > 1);
        onAccessibleBranchesChange?.(branchNames);

        // If only one branch is available, auto-select it in both forms
        if (formattedBranches.length === 1) {
          const singleBranch = formattedBranches[0];
          console.log('Auto-selecting single branch:', singleBranch);

          // Auto-select for new user form
          setNewUser(prev => ({
            ...prev,
            branch: singleBranch.name,
            branchId: singleBranch.id
          }));

          // Auto-select for existing member form
          setExistingMember(prev => ({
            ...prev,
            branch: singleBranch.name,
            branchId: singleBranch.id
          }));

          // Fetch subscriptions and trainers for the auto-selected branch
          fetchSubscriptions(singleBranch.id);
          fetchTrainers(singleBranch.id);
        }
      } else {
        console.error('Failed to fetch branches:', data.message);
      }
    } catch (error) {
      // Check if this is a 404 "No branches found" error that we want to handle silently
      const errorMessage = error?.toString() || '';
      if (!(errorMessage.includes('404') && errorMessage.toLowerCase().includes('branches'))) {
        console.error('Error fetching branches:', error);
      } else {
        console.log('No branches found (404 error). Setting empty array.');
        setBranches([]);
        setHasMultipleBranches(false);
        onAccessibleBranchesChange?.([]);
      }
    } finally {
      setIsLoadingBranches(false);
    }
  };

  // Function to fetch subscriptions from API
  const fetchSubscriptions = async (branchId: number) => {
    if (!branchId) return;

    console.log('Fetching subscriptions for branch ID:', branchId);
    setIsLoadingSubscriptions(true);
    try {
      const data = await fetchSubscriptionsByBranch(branchId);
      console.log('Subscriptions API response data:', data);

      if (data.statusCode === 200 && Array.isArray(data.subscriptions)) {
        setSubscriptions(data.subscriptions);
        console.log('Subscriptions fetched successfully:', data.subscriptions);
      } else {
        console.error('Failed to fetch subscriptions:', data.message);
        setSubscriptions([]);
      }
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      setSubscriptions([]);
    } finally {
      setIsLoadingSubscriptions(false);
    }
  };

  // Function to fetch trainers from API
  const fetchTrainers = async (branchId?: number) => {
    console.log(branchId ? `Fetching trainers for branch ID: ${branchId}` : 'Fetching all trainers');
    setIsLoadingTrainers(true);
    try {
      // Use fetchAllTrainers when branchId is not provided
      const data = branchId ? await fetchTrainersByBranch(branchId) : await fetchAllTrainers();
      console.log('Trainers API response data:', data);

      if (data.statusCode === 200 && Array.isArray(data.trainers)) {
        setTrainers(data.trainers);
        console.log('Trainers fetched successfully:', data.trainers);
      } else {
        console.error('Failed to fetch trainers:', data.message);
        setTrainers([]);
      }
    } catch (error) {
      console.error('Error fetching trainers:', error);
      setTrainers([]);
    } finally {
      setIsLoadingTrainers(false);
    }
  };

  // Fetch branches and trainers when component mounts
  useEffect(() => {
    fetchBranches(); // Always fetch branches when component mounts
    fetchTrainers(); // Fetch all trainers for later use
  }, []);

  // Ensure branches are loaded when add modal opens
  useEffect(() => {
    if (showAddModal) {
      fetchBranches(); // Fetch branches when the add modal opens
    }
  }, [showAddModal]);

  // Ensure trainers are loaded when edit modal opens
  useEffect(() => {
    if (showEditModal) {
      // Fetch all trainers without filtering by branch for the dropdown
      fetchTrainers(); // This will use the fetchAllTrainers function
    }
  }, [showEditModal]);

  // Fetch branches when the add existing member modal opens
  useEffect(() => {
    if (showAddExistingModal) {
      fetchBranches(); // Fetch branches when the modal opens
    }
  }, [showAddExistingModal]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'branch') {
      // When branch changes, reset plan selection and fetch subscriptions
      const selectedBranchData = branches.find(branch => branch.name === value);
      console.log('Branch selection changed:', value, 'Found branch data:', selectedBranchData);

      setNewUser(prev => ({
        ...prev,
        [name]: value,
        branchId: selectedBranchData?.id || 0,
        membershipPlan: '',
        subscriptionId: 0,
        membershipPrice: 0,
        discount: '',
        remainingAmount: 0,
        trainer: '', // Reset trainer when branch changes
        trainerId: 0 // Reset trainerId when branch changes
      }));

      // Fetch subscriptions and trainers for the selected branch
      if (selectedBranchData?.id) {
        console.log('Fetching data for branch ID:', selectedBranchData.id);
        fetchSubscriptions(selectedBranchData.id);
        fetchTrainers(selectedBranchData.id);
      } else {
        console.log('No branch ID found, not fetching trainer data');
      }

      // Clear branch-related validation errors
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
    else if (name === 'subscriptionId' && value) {
      // When subscription changes, update the price
      const selectedSubscription = subscriptions.find(sub => sub.id === parseInt(value));
      if (selectedSubscription) {
        const cashReceived = parseFloat(newUser.cashReceived) || 0;
        const discount = parseFloat(String(newUser.discount)) || 0;
        const finalAmount = selectedSubscription.finalPrice - discount;
        setNewUser(prev => ({
          ...prev,
          subscriptionId: parseInt(value),
          membershipPrice: selectedSubscription.finalPrice,
          remainingAmount: Math.max(0, finalAmount - cashReceived)
        }));
      }
      // Clear plan-related validation errors
      setValidationErrors(prev => ({ ...prev, membershipPlan: '' }));
    }
    else if (name === 'discount') {
      // When discount changes, recalculate remaining amount
      const discount = parseFloat(value) || 0;
      const membershipPrice = newUser.membershipPrice || 0;
      const cashReceived = parseFloat(newUser.cashReceived) || 0;

      if (discount < 0) {
        setValidationErrors(prev => ({
          ...prev,
          [name]: 'Discount cannot be negative'
        }));
      } else if (discount > membershipPrice) {
        setValidationErrors(prev => ({
          ...prev,
          [name]: `Discount cannot exceed ₹${membershipPrice.toLocaleString()}`
        }));
      } else {
        setValidationErrors(prev => ({ ...prev, [name]: '' }));
      }

      const finalAmount = membershipPrice - discount;
      const remainingAmount = Math.max(0, finalAmount - cashReceived);

      setNewUser(prev => ({
        ...prev,
        discount: value,
        remainingAmount: remainingAmount
      }));
    }
    else if (name === 'cashReceived') {
      // Validate amount received
      const cashReceived = parseFloat(value) || 0;
      const membershipPrice = newUser.membershipPrice || 0;
      const discount = parseFloat(String(newUser.discount)) || 0;
      const finalAmount = membershipPrice - discount;

      if (!membershipPrice) {
        // If no subscription is selected yet
        setValidationErrors(prev => ({
          ...prev,
          [name]: 'Please select a membership plan first'
        }));
      } else if (value === '') {
        // Empty input case
        setValidationErrors(prev => ({
          ...prev,
          [name]: 'Amount is required'
        }));
      } else if (isNaN(cashReceived)) {
        // Not a valid number
        setValidationErrors(prev => ({
          ...prev,
          [name]: 'Please enter a valid number'
        }));
      } else if (cashReceived <= 0) {
        // Zero or negative amount
        setValidationErrors(prev => ({
          ...prev,
          [name]: 'Amount must be greater than 0'
        }));
      } else if (cashReceived > finalAmount) {
        // Amount exceeds final amount (after discount)
        setValidationErrors(prev => ({
          ...prev,
          [name]: `Amount cannot exceed ₹${finalAmount.toLocaleString()}`
        }));
      } else {
        // Valid amount
        setValidationErrors(prev => ({ ...prev, [name]: '' }));
      }

      // Calculate remaining amount
      const remainingAmount = Math.max(0, finalAmount - cashReceived);

      // If the full amount is paid, clear the due date
      if (remainingAmount <= 0) {
        setNewUser(prev => ({
          ...prev,
          [name]: value,
          remainingAmount: 0,
          dueDate: '' // Clear due date when full amount is paid
        }));
      } else {
        setNewUser(prev => ({
          ...prev,
          [name]: value,
          remainingAmount: remainingAmount
        }));
      }
    }
    else if (name === 'phone') {
      // Skip phone input handling as it's now directly handled in the input element
      // This is kept for backwards compatibility with any other parts of the code
      // that might still use handleInputChange for phone
      return;
    }
    else if (name === 'dueDate') {
      // Due date - allow any date including past dates
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
      setNewUser(prev => ({ ...prev, [name]: value }));
    }
    else if (name === 'dob') {
      // Age validation for Date of Birth
      if (value) {
        const birthDate = new Date(value);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();

        // If birth month hasn't occurred yet this year or if birth month is current month but birth day hasn't occurred yet
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }

        // Check if age is at least 15 years
        if (age < 15) {
          setValidationErrors(prev => ({
            ...prev,
            [name]: 'Member must be at least 15 years old'
          }));
        } else {
          setValidationErrors(prev => ({ ...prev, [name]: '' }));
        }
      }

      setNewUser(prev => ({
        ...prev,
        [name]: value
      }));
    }
    else if (name === 'trainer') {
      // When trainer is selected, store both trainer name and ID
      if (value) {
        const selectedTrainer = trainers.find(trainer => trainer.id === parseInt(value));
        if (selectedTrainer) {
          setNewUser(prev => ({
            ...prev,
            trainer: selectedTrainer.name,
            trainerId: selectedTrainer.id
          }));
        }
      } else {
        // Clear trainer selection
        setNewUser(prev => ({
          ...prev,
          trainer: '',
          trainerId: 0
        }));
      }
      // Clear trainer-related validation errors
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
    else {
      // Default handler for other fields
      setNewUser(prev => ({
        ...prev,
        [name]: value
      }));
      // Clear field-specific validation errors
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Function to handle modal close with cleanup
  const handleCloseModal = () => {
    // Reset the form
    setNewUser({
      name: '',
      fatherName: '',
      email: '',
      phone: '',
      branch: '',
      branchId: 0,
      trainer: '',
      trainerId: 0,
      gender: '',
      dob: '',
      paymentMethod: '',
      cashReceived: '',
      membershipPlan: '',
      subscriptionId: 0,
      membershipPrice: 0,
      discount: '',
      remainingAmount: 0,
      dueDate: '',
      startingAt: '',
      paymentMethods: [{ paymentMethod: '', amount: '' }, { paymentMethod: '', amount: '' }]
    });

    // Clear trainer and subscription arrays only, not branches
    setTrainers([]);
    setSubscriptions([]);

    // Clear validation errors
    setValidationErrors({});

    // Close modal
    setShowAddModal(false);

    // Clear enquiry data if it was pre-filled from dashboard
    if (onClearEnquiryData) {
      onClearEnquiryData();
    }

    // Clear non-member data if it was pre-filled from non-members page
    if (onClearNonMemberData) {
      onClearNonMemberData();
    }
  };

  // Handle existing member input changes
  const handleExistingMemberInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'branch') {
      // When branch changes, reset plan selection and fetch subscriptions
      const selectedBranchData = branches.find(branch => branch.name === value);

      setExistingMember((prev: ExistingMemberType) => ({
        ...prev,
        [name]: value,
        branchId: selectedBranchData?.id || 0,
        membership: '',
        subscriptionId: 0,
        discount: 0,
        trainer: '',
        trainerId: 0
      }));

      // Fetch subscriptions and trainers for the selected branch
      if (selectedBranchData?.id) {
        fetchSubscriptions(selectedBranchData.id);
        fetchTrainers(selectedBranchData.id);
      }

      // Clear validation errors
      setExistingMemberErrors(prev => ({ ...prev, [name]: '' }));
    }
    else if (name === 'subscriptionId' && value) {
      // When subscription changes, update the plan name and price
      const selectedSubscription = subscriptions.find(sub => sub.id === parseInt(value));
      if (selectedSubscription) {
        const amountReceived = parseFloat(existingMember.amountReceived) || 0;
        const discount = parseFloat(String(existingMember.discount)) || 0;
        const finalAmount = selectedSubscription.finalPrice - discount;
        setExistingMember((prev: ExistingMemberType) => ({
          ...prev,
          subscriptionId: parseInt(value),
          membership: selectedSubscription.planType,
          membershipPrice: selectedSubscription.finalPrice,
          remainingAmount: Math.max(0, finalAmount - amountReceived)
        }));
      }
      // Clear validation errors
      setExistingMemberErrors(prev => ({ ...prev, [name]: '' }));
    }
    else if (name === 'discount') {
      // When discount changes, recalculate remaining amount
      const discount = parseFloat(value) || 0;
      const membershipPrice = existingMember.membershipPrice || 0;
      const amountReceived = parseFloat(existingMember.amountReceived) || 0;

      if (discount < 0) {
        setExistingMemberErrors(prev => ({
          ...prev,
          [name]: 'Discount cannot be negative'
        }));
      } else if (discount > membershipPrice) {
        setExistingMemberErrors(prev => ({
          ...prev,
          [name]: `Discount cannot exceed ₹${membershipPrice.toLocaleString()}`
        }));
      } else {
        setExistingMemberErrors(prev => ({ ...prev, [name]: '' }));
      }

      const finalAmount = membershipPrice - discount;
      const remainingAmount = Math.max(0, finalAmount - amountReceived);

      setExistingMember(prev => ({
        ...prev,
        discount: value,
        remainingAmount: remainingAmount
      }));
    }
    else if (name === 'trainer') {
      // When trainer is selected
      if (value) {
        const selectedTrainer = trainers.find(trainer => trainer.id === parseInt(value));
        if (selectedTrainer) {
          setExistingMember((prev: ExistingMemberType) => ({
            ...prev,
            trainer: selectedTrainer.name,
            trainerId: selectedTrainer.id
          }));
        }
      } else {
        setExistingMember((prev: ExistingMemberType) => ({
          ...prev,
          trainer: '',
          trainerId: 0
        }));
      }
      // Clear validation errors
      setExistingMemberErrors(prev => ({ ...prev, [name]: '' }));
    }
    else if (name === 'amountReceived') {
      // Validate amount received
      const amountReceived = parseFloat(value) || 0;
      const membershipPrice = existingMember.membershipPrice || 0;
      const discount = parseFloat(String(existingMember.discount)) || 0;
      const finalAmount = membershipPrice - discount;

      if (!membershipPrice) {
        // If no subscription is selected yet
        setExistingMemberErrors(prev => ({
          ...prev,
          [name]: 'Please select a membership plan first'
        }));
      } else if (value === '') {
        // Empty input case
        setExistingMemberErrors(prev => ({
          ...prev,
          [name]: 'Amount is required'
        }));
      } else if (isNaN(amountReceived)) {
        // Not a valid number
        setExistingMemberErrors(prev => ({
          ...prev,
          [name]: 'Please enter a valid number'
        }));
      } else if (amountReceived <= 0) {
        // Zero or negative amount
        setExistingMemberErrors(prev => ({
          ...prev,
          [name]: 'Amount must be greater than 0'
        }));
      } else if (amountReceived > finalAmount) {
        // Amount exceeds final amount (after discount)
        setExistingMemberErrors(prev => ({
          ...prev,
          [name]: `Amount cannot exceed ₹${finalAmount.toLocaleString()}`
        }));
      } else {
        // Valid amount
        setExistingMemberErrors(prev => ({ ...prev, [name]: '' }));
      }

      // Calculate remaining amount
      const remainingAmount = Math.max(0, finalAmount - amountReceived);

      // If the full amount is paid, clear the due date
      if (remainingAmount <= 0) {
        setExistingMember(prev => ({
          ...prev,
          [name]: value,
          remainingAmount: 0,
          dueDate: '' // Clear due date when full amount is paid
        }));
      } else {
        setExistingMember(prev => ({
          ...prev,
          [name]: value,
          remainingAmount: remainingAmount
        }));
      }
    }
    else if (name === 'paymentDate') {
      // When payment date changes, ensure starting date (joinedAt) is not before it
      setExistingMember((prev: ExistingMemberType) => {
        const newState = { ...prev, [name]: value };
        if (prev.joinedAt && value && new Date(prev.joinedAt) < new Date(value)) {
          newState.joinedAt = value;
        }
        return newState;
      });
      setExistingMemberErrors(prev => ({ ...prev, [name]: '' }));
    }
    else {
      // Default handler for other fields
      setExistingMember((prev: ExistingMemberType) => ({
        ...prev,
        [name]: value
      }));
      // Clear field-specific validation errors
      setExistingMemberErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Handle existing member form submission
  const handleAddExistingMember = async () => {
    try {
      // Validate form inputs
      let errors: { [key: string]: string } = {};
      let isValid = true;

      // Required fields validation
      if (!existingMember.name) {
        errors.name = 'Name is required';
        isValid = false;
      }
      if (!existingMember.branch) {
        errors.branch = 'Branch is required';
        isValid = false;
      }
      if (!existingMember.subscriptionId) {
        errors.subscriptionId = 'Membership Plan is required';
        isValid = false;
      }
      if (!existingMember.gender) {
        errors.gender = 'Gender is required';
        isValid = false;
      }
      if (!existingMember.paymentDate) {
        errors.paymentDate = 'Payment Date is required';
        isValid = false;
      }
      if (!existingMember.joinedAt) {
        errors.joinedAt = 'Starting date is required';
        isValid = false;
      }

      // Validate payment method
      if (!existingMember.paymentMethod) {
        errors.paymentMethod = 'Payment Method is required';
        isValid = false;
      }

      // Validate amount received based on payment method
      const discount = parseFloat(String(existingMember.discount)) || 0;
      const finalAmount = existingMember.membershipPrice - discount;

      if (existingMember.paymentMethod === 'Multiple') {
        // Validate multiple payment methods
        const method1 = existingMember.paymentMethods[0];
        const method2 = existingMember.paymentMethods[1];

        if (!method1.paymentMethod) {
          errors.amountReceived = 'First payment method is required';
          isValid = false;
        } else if (!method1.amount) {
          errors.amountReceived = 'First payment amount is required';
          isValid = false;
        } else if (parseFloat(method1.amount) <= 0) {
          errors.amountReceived = 'First payment amount must be greater than 0';
          isValid = false;
        } else if (!method2.paymentMethod) {
          errors.amountReceived = 'Second payment method is required';
          isValid = false;
        } else if (!method2.amount) {
          errors.amountReceived = 'Second payment amount is required';
          isValid = false;
        } else if (parseFloat(method2.amount) <= 0) {
          errors.amountReceived = 'Second payment amount must be greater than 0';
          isValid = false;
        } else {
          const total = parseFloat(method1.amount) + parseFloat(method2.amount);
          if (total > finalAmount) {
            errors.amountReceived = `Total amount cannot exceed ₹${finalAmount.toLocaleString()} (after discount)`;
            isValid = false;
          }
        }
      } else {
        // Validate single payment method
        if (!existingMember.amountReceived) {
          errors.amountReceived = 'Amount Received is required';
          isValid = false;
        } else if (isNaN(parseFloat(existingMember.amountReceived)) || parseFloat(existingMember.amountReceived) <= 0) {
          errors.amountReceived = 'Amount must be greater than 0';
          isValid = false;
        }
      }

      // Validate phone format if provided
      const phoneRegex = /^\d{10}$/;
      if (!existingMember.phone) {
        errors.phone = 'Phone number is required';
        isValid = false;
      } else if (!phoneRegex.test(existingMember.phone)) {
        errors.phone = 'Phone number must be 10 digits';
        isValid = false;
      }

      // Update validation errors
      setExistingMemberErrors(errors);

      // If form is valid, submit
      if (isValid) {
        setIsSavingExistingMember(true);

        // Find the selected branch ID
        const selectedBranchData = branches.find(branch => branch.name === existingMember.branch);
        if (!selectedBranchData) {
          setToastMessage('Selected branch not found');
          setToastType('error');
          setShowToast(true);
          setIsSavingExistingMember(false);
          return;
        }

        // Parse the amount received to float
        const amountReceived = parseFloat(existingMember.amountReceived || '0');

        // Format payment date correctly in ISO format
        const formattedPaymentDate = existingMember.paymentDate ?
          `${existingMember.paymentDate}T${new Date().toTimeString().slice(0, 8)}` :
          undefined;

        // Format joinedAt date correctly in ISO format
        const formattedJoinedAt = existingMember.joinedAt ?
          `${existingMember.joinedAt}T09:00:00` :
          undefined;

        // Construct payment object based on payment method
        const paymentObject: Record<string, any> = {
          discount: existingMember.discount || 0,
          paymentDate: formattedPaymentDate,
          notes: ""
        };

        if (existingMember.paymentMethod === 'Multiple') {
          // Multiple payment methods
          paymentObject.amount = parseFloat(existingMember.paymentMethods[0].amount) + parseFloat(existingMember.paymentMethods[1].amount);
          paymentObject.paymentMethods = [
            {
              paymentMethod: existingMember.paymentMethods[0].paymentMethod,
              amount: parseFloat(existingMember.paymentMethods[0].amount)
            },
            {
              paymentMethod: existingMember.paymentMethods[1].paymentMethod,
              amount: parseFloat(existingMember.paymentMethods[1].amount)
            }
          ];
        } else {
          // Single payment method
          paymentObject.amount = amountReceived;
          paymentObject.paymentMethod = existingMember.paymentMethod;
        }

        // Prepare data for API submission based on required JSON structure for existing members
        const requestBody = {
          user: {
            branchId: selectedBranchData.id,
            role: "Member",
            fullName: existingMember.name,
            fatherName: existingMember.fatherName,
            phone: existingMember.phone,
            gender: existingMember.gender,
            email: existingMember.email || undefined,
            dob: existingMember.dob || undefined
          },
          memberDetails: {
            subscriptionId: existingMember.subscriptionId,
            paymentMethod: existingMember.paymentMethod === 'Multiple' ? null : existingMember.paymentMethod,
            amountReceived: existingMember.paymentMethod === 'Multiple'
              ? parseFloat(existingMember.paymentMethods[0].amount) + parseFloat(existingMember.paymentMethods[1].amount)
              : amountReceived,
            joinedAt: formattedJoinedAt,
            trainerId: existingMember.trainerId && existingMember.trainerId > 0 ? existingMember.trainerId : undefined,
            ...(existingMember.dueDate && existingMember.remainingAmount > 0 ? { dueDate: new Date(existingMember.dueDate).toISOString() } : {})
          },
          payment: paymentObject
        };

        console.log('Selected trainer ID:', existingMember.trainerId, 'Selected trainer name:', existingMember.trainer);
        console.log('Sending request to register existing member:', requestBody);

        // Call API to register the existing member using the specific endpoint
        const response = await apiRegisterExistingMember(requestBody);

        if (response.statusCode === 200 || response.status === 200 || response.statusCode === 201 || response.status === 201) {
          // Show success message
          setToastMessage('Existing member added successfully!');
          setToastType('success');
          setShowToast(true);

          // Close modal
          setShowAddExistingModal(false);

          // Reset form
          setExistingMember({
            name: '',
            fatherName: '',
            email: '',
            phone: '',
            gender: '',
            dob: '',
            branch: '',
            branchId: 0,
            membership: '',
            subscriptionId: 0,
            trainer: '',
            trainerId: 0,
            paymentMethod: 'Cash',
            amountReceived: '',
            paymentDate: '',
            joinedAt: new Date().toISOString().split('T')[0], // Reset to today
            admissionDate: new Date().toISOString().split('T')[0], // Default to current date, hidden from UI
            status: 'Active', // Always set to Active
            membershipPrice: 0,
            discount: '',
            remainingAmount: 0,
            dueDate: '',
            paymentMethods: [{ paymentMethod: '', amount: '' }, { paymentMethod: '', amount: '' }]
          });

          // Refresh the members list
          refreshMembers();
        } else if (response.statusCode === 403) {
          // Handle permission denied error
          setToastMessage(response.message || 'Permission denied: You do not have write access to register members');
          setToastType('error');
          setShowToast(true);
        } else {
          // Show other error messages
          const errorMsg = response.message || 'Failed to add existing member';
          setToastMessage(errorMsg.includes('Transaction silently rolled back') ? 'Email or phone number exist' : errorMsg);
          setToastType('error');
          setShowToast(true);
        }
      }
    } catch (error: any) {
      console.error('Error adding existing member:', error);
      // Check if error has response with statusCode and message
      if (error && typeof error === 'object' && 'statusCode' in error && 'message' in error) {
        if (error.statusCode === 403) {
          setToastMessage(error.message || 'Permission denied: You do not have write access to register members');
        } else {
          const errorMsg = error.message || 'An error occurred while adding the existing member';
          setToastMessage(errorMsg.includes('Transaction silently rolled back') ? 'Email or phone number exist' : errorMsg);
        }
      } else {
        const errorMsg = 'An error occurred while adding the existing member';
        setToastMessage(errorMsg.includes('Transaction silently rolled back') ? 'Email or phone number exist' : errorMsg);
      }
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingExistingMember(false);
    }
  };

  // Function to close the existing member modal
  const handleCloseExistingMemberModal = () => {
    setExistingMember({
      name: '',
      fatherName: '',
      email: '',
      phone: '',
      gender: '',
      dob: '',
      branch: '',
      branchId: 0,
      membership: '',
      subscriptionId: 0,
      trainer: '',
      trainerId: 0,
      paymentMethod: 'Cash',
      amountReceived: '',
      paymentDate: '',
      joinedAt: '',
      admissionDate: new Date().toISOString().split('T')[0], // Default to current date, hidden from UI
      status: 'Active', // Always set to Active
      membershipPrice: 0,
      discount: '',
      remainingAmount: 0,
      dueDate: '',
      paymentMethods: [{ paymentMethod: '', amount: '' }, { paymentMethod: '', amount: '' }]
    });
    setExistingMemberErrors({});
    setShowAddExistingModal(false);
  };

  // Handle edit save with proper loading state
  const handleEditSave = async () => {
    try {
      setIsSavingEdit(true);

      // Minimal validation - only validate phone format if provided
      if (editUser.phone) {
        const phoneRegex = /^\d{10}$/;
        if (!phoneRegex.test(editUser.phone)) {
          setToastMessage('Phone must be exactly 10 digits');
          setToastType('error');
          setShowToast(true);
          return;
        }
      }

      // Compare current values with original values to determine which fields have changed
      const changedFields: Record<string, any> = {};

      console.log('Comparing for changes:');
      console.log('- Original name:', originalUserData?.name, '| Current:', editUser?.name);
      console.log('- Original email:', originalUserData?.email, '| Current:', editUser?.email);
      console.log('- Original phone:', originalUserData?.phone, '| Current:', editUser?.phone);
      console.log('- Original gender:', originalUserData?.gender, '| Current:', editUser?.gender);
      console.log('- Original status:', originalUserData?.status, '| Current:', editUser?.status);
      console.log('- Original dob:', originalUserData?.dob, '| Current:', editUser?.dob);
      console.log('- Original joinDate:', originalUserData?.joinDate, '| Current:', editUser?.joinDate);
      console.log('- joinDate type:', typeof editUser?.joinDate, '| Value:', editUser?.joinDate);

      // Check each field and only include those that have changed
      if (editUser.name !== originalUserData?.name) {
        changedFields.fullName = editUser.name;
      }

      if (editUser.email !== originalUserData?.email) {
        changedFields.email = editUser.email;
      }

      if (editUser.phone !== originalUserData?.phone) {
        changedFields.phone = editUser.phone;
      }

      if (editUser.gender !== originalUserData?.gender) {
        changedFields.gender = editUser.gender;
      }

      if (editUser.status !== originalUserData?.status) {
        changedFields.status = editUser.status;
      }

      if (editUser.dob !== originalUserData?.dob) {
        changedFields.dob = editUser.dob;
      }

      if (editUser.joinDate !== originalUserData?.joinDate) {
        // Convert joinDate (YYYY-MM-DD) to joinedAt (ISO DateTime format)
        if (editUser.joinDate) {
          try {
            // Ensure the date is in YYYY-MM-DD format before parsing
            let dateStr = editUser.joinDate;

            // If the date includes time, extract just the date part
            if (dateStr.includes('T')) {
              dateStr = dateStr.split('T')[0];
            }

            // Parse the date and set it to 10:30:00 AM as requested
            const joinedDateTime = new Date(dateStr + 'T10:30:00');

            // Check if the date is valid
            if (isNaN(joinedDateTime.getTime())) {
              console.error('Invalid join date:', editUser.joinDate);
              setToastMessage('Invalid joined date format');
              setToastType('error');
              setShowToast(true);
              return;
            }

            changedFields.joinedAt = joinedDateTime.toISOString();
            console.log('Converted joinDate to joinedAt:', dateStr, '->', changedFields.joinedAt);
          } catch (error) {
            console.error('Error parsing join date:', error);
            setToastMessage('Error processing joined date');
            setToastType('error');
            setShowToast(true);
            return;
          }
        } else {
          changedFields.joinedAt = null;
        }
      }

      // Check if trainer has changed
      if (editUser.trainerId !== originalUserData?.trainerId) {
        changedFields.trainerId = editUser.trainerId;
        console.log('Trainer changed to:', editUser.trainerId, editUser.trainer);
      }

      console.log('Changed fields to send:', changedFields);

      // Only make the API call if there are changes
      if (Object.keys(changedFields).length === 0) {
        console.log('No changes detected, skipping update');
        setShowEditModal(false);
        setToastMessage('No changes were made');
        setToastType('info');
        setShowToast(true);
        return;
      }

      console.log('Original data:', originalUserData);
      console.log('Current edit data:', editUser);
      console.log('Updating member with ID:', editUser.id, 'Changed fields:', changedFields);

      // Call the API endpoint with only the changed fields
      const response = await apiUpdateMember(editUser.id, changedFields);

      console.log('Update member response:', response);

      // API might return different status code formats
      if (response.statusCode === 200 || response.status === 200 || response.code === 200) {
        console.log('Update successful, updating UI');

        // Update the local state with all edited fields
        setUsers(users.map(u => {
          if (u.id === editUser.id) {
            const updatedUser = { ...u };

            // Apply all changes to our local users array
            if (changedFields.fullName) updatedUser.name = changedFields.fullName;
            if (changedFields.email) updatedUser.email = changedFields.email;
            if (changedFields.phone) updatedUser.phone = changedFields.phone;
            if (changedFields.status) updatedUser.status = changedFields.status;
            if (changedFields.gender) updatedUser.gender = changedFields.gender;
            if (changedFields.dob) updatedUser.dob = changedFields.dob;

            // If trainer was updated, update the trainer name from the trainers array
            if (changedFields.trainerId !== undefined) {
              const newTrainer = trainers.find(t => t.id === changedFields.trainerId);
              updatedUser.trainer = newTrainer ? newTrainer.name : null;
              updatedUser.trainerId = changedFields.trainerId;
            }

            return updatedUser;
          }
          return u;
        }));

        setShowEditModal(false);

        // Show success toast with the message from the API
        setToastMessage(response.message || 'Member updated successfully!');
        setToastType('success');
        setShowToast(true);

        // Refresh members list after successful update
        refreshMembers();
      } else if (response.statusCode === 403 || response.status === 403) {
        // Handle 403 Forbidden status specifically
        setToastMessage(response.message || 'Permission denied: You do not have access to update members');
        setToastType('error');
        setShowToast(true);
      } else if (response.statusCode === 401 || response.status === 401) {
        // Handle 401 Unauthorized status
        setToastMessage(response.message || 'Unauthorized: Authentication is required to access this resource');
        setToastType('error');
        setShowToast(true);
      } else {
        setToastMessage(response.message || 'Failed to update member');
        setToastType(response.message?.includes('No changes') ? 'info' : 'error');
        setShowToast(true);
      }
    } catch (error: any) {
      console.error('Error updating member:', error);

      // Check if error has a message property and if it includes "Unauthorized"
      if (error?.message && typeof error.message === 'string' && error.message.includes('Unauthorized')) {
        setToastMessage('Unauthorized: Authentication is required to access this resource');
      } else if (error?.statusCode === 401 || error?.status === 401) {
        setToastMessage('Unauthorized: Authentication is required to access this resource');
      } else {
        setToastMessage(error?.message || 'An error occurred while updating the member');
      }

      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Filter management functions
  const handleStatusFilterChange = (status: string) => {
    // Toggle the filter state when clicked
    setStatusFilters(prev => ({
      ...prev,
      [status]: !prev[status]
    }));

    // Log for debugging
    console.log(`Status filter changed: ${status} is now ${!statusFilters[status]}`);
  };

  const handleTrainerFilterChange = (trainer: string) => {
    setTrainerFilters(prev => ({
      ...prev,
      [trainer]: !prev[trainer]
    }));
  };

  const handleMembershipDurationFilterChange = (duration: string) => {
    setMembershipDurationFilters(prev => ({
      ...prev,
      [duration]: !prev[duration]
    }));
  };

  const clearAllFilters = () => {
    // Reset status filters
    setStatusFilters({
      Active: false,
      InActive: false,
      pending: false,
      Expired: false
    });

    // Reset membership filters while preserving keys
    setMembershipFilters(Object.keys(membershipFilters).reduce((acc, key) => {
      acc[key] = false;
      return acc;
    }, {} as { [key: string]: boolean }));

    // Reset trainer filters while preserving keys
    setTrainerFilters(Object.keys(trainerFilters).reduce((acc, key) => {
      acc[key] = false;
      return acc;
    }, {} as { [key: string]: boolean }));

    // Reset membership duration filters
    setMembershipDurationFilters({
      'days': false,
      'weeks': false,
      'months': false,
      'years': false
    });

    // Reset date range
    setDateRange({
      startDate: null,
      endDate: null
    });

    // Reset time filter
    setTimeFilter(null);

    // Reset pending only filter
    setShowPendingOnly(false);

    // Reset current page to 1
    setCurrentPage(1);
  };

  // Calculate total members based on branch selection
  const getTotalMembersForBranch = (branch: string) => {
    if (branch === 'All Branches') {
      return users.length; // Return total count of all users
    } else {
      // Count only users from the selected branch
      return users.filter(user => user.branch === branch).length;
    }
  };

  // Calculate new members (created in last 30 days) based on branch selection
  const getNewMembersForBranch = (branch: string) => {
    const today = new Date(); // Use current date
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);

    if (branch === 'All Branches') {
      // Count all members who were created in last 30 days
      return users.filter(user => {
        // Use pre-computed createdAtDate for better performance
        const userCreatedDate = user.createdAtDate;
        if (!userCreatedDate) return false; // If no createdAt date, exclude from count
        return userCreatedDate >= thirtyDaysAgo && userCreatedDate <= today;
      }).length;
    } else {
      // Count members from the selected branch who were created in last 30 days
      return users.filter(user => {
        // Use pre-computed createdAtDate for better performance
        const userCreatedDate = user.createdAtDate;
        if (!userCreatedDate) return false; // If no createdAt date, exclude from count
        return user.branch === branch && userCreatedDate >= thirtyDaysAgo && userCreatedDate <= today;
      }).length;
    }
  };

  // Get the total members count for the selected branch
  const totalMembersCount = isAccessDenied ? 0 : getTotalMembersForBranch(selectedBranch);

  // Get the new members count for the selected branch
  const newMembersCount = isAccessDenied ? 0 : getNewMembersForBranch(selectedBranch);

  // Shimmer component for loading states
  const Shimmer = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => (
    <div
      className={`bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 rounded ${className}`}
      style={{
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.5s infinite',
        ...style
      }}
    />
  );

  return (
    <div className="space-y-4 md:space-y-6 lg:space-y-8 bg-[#080D18] p-3 md:p-6 lg:p-8 xl:p-10 rounded-lg relative max-w-[2000px] mx-auto" style={{transition: 'none', animation: 'none'}}>
      <style>
        {`
          @keyframes shimmer {
            0% {
              background-position: -200% 0;
            }
            100% {
              background-position: 200% 0;
            }
          }
          .shimmer {
            background: linear-gradient(90deg, #151515 25%, #263445 50%, #151515 75%);
            background-size: 200% 100%;
            animation: shimmer 2.5s infinite ease-in-out;
          }
        `}
      </style>
      {/* Show AccessDenied component if access is denied */}
      {isAccessDenied ? (
        <AccessDenied
          message={accessDeniedMessage}
          subtitle="Please contact your administrator for access to view member information"
          icon={<Users className="h-8 w-8 text-[#00A6FF]" />}
        />
      ) : (
        <>
          {/* Non-intrusive loading indicator that doesn't disturb existing UI */}
          {isLoadingMembers && users.length > 0 && (
            <div className="absolute top-4 right-4 flex items-center space-x-2 bg-[#1B2430] bg-opacity-90 px-3 py-1.5 rounded-full z-10 border border-[#087BEB] border-opacity-20">
              <div className="animate-spin rounded-full h-3 w-3 border-2 border-t-[#087BEB] border-r-[#087BEB] border-b-transparent border-l-transparent"></div>
              <span className="text-xs text-gray-400">Refreshing...</span>
            </div>
          )}
          {/* Stats Cards */}
          {/* Branch Indicator - Only show when a specific branch is selected AND there are multiple branches available */}
          {selectedBranch !== 'All Branches' && hasMultipleBranches && (
            <div className="bg-[#151515] border border-[#087BEB] border-opacity-20 p-4 rounded-xl mb-6 flex items-center justify-between">
              <div className="flex items-center">
                <div className="bg-[#087BEB] bg-opacity-20 p-2 rounded-full mr-3">
                  <svg className="h-5 w-5 text-[#087BEB]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                </div>
                <div>
                  <p className="text-gray-400 text-xs">Currently Viewing</p>
                  <h3 className="text-white font-medium">{selectedBranch} Branch</h3>
                </div>
              </div>
              <div className="text-sm text-gray-400">
                {filteredUsers.length} {filteredUsers.length === 1 ? 'member' : 'members'}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-6 xl:gap-8 mb-4 md:mb-6 lg:mb-8" style={{transition: 'none', animation: 'none'}}>
            {showCardSkeletonLoading ? (
              <>
                {/* Skeleton Card 1 WITH SHIMMER */}
                <div className="bg-gradient-to-br from-[#111C27] to-[#111111] border-t-2 border-t-[#087BEB] border-x border-b border-x-[#263445] border-b-[#263445] p-8 rounded-xl flex justify-between items-center h-[130px]">
                  <div className="flex items-center">
                    <div className="mr-6">
                      <Shimmer className="h-12 w-12 rounded-full" />
                    </div>
                    <div>
                      <Shimmer className="h-4 w-24 mb-3" />
                      <Shimmer className="h-8 w-16" />
                    </div>
                  </div>
                  <Shimmer className="h-10 w-28 rounded-lg" />
                </div>
                {/* Skeleton Card 2 WITH SHIMMER */}
                <div className="bg-gradient-to-br from-[#111C27] to-[#111111] border-t-2 border-t-[#087BEB] border-x border-b border-x-[#263445] border-b-[#263445] p-8 rounded-xl flex justify-between items-center h-[130px]">
                  <div className="flex items-center">
                    <div className="mr-6">
                      <Shimmer className="h-12 w-12 rounded-full" />
                    </div>
                    <div>
                      <Shimmer className="h-4 w-24 mb-3" />
                      <Shimmer className="h-8 w-20" />
                    </div>
                  </div>
                  <Shimmer className="h-10 w-28 rounded-lg" />
                </div>
                {/* Skeleton Card 3 WITH SHIMMER */}
                <div className="bg-gradient-to-br from-[#111C27] to-[#111111] border-t-2 border-t-[#087BEB] border-x border-b border-x-[#263445] border-b-[#263445] p-8 rounded-xl flex justify-between items-center h-[130px]">
                  <div className="flex items-center">
                    <div className="mr-6">
                      <Shimmer className="h-12 w-12 rounded-full" />
                    </div>
                    <div>
                      <Shimmer className="h-4 w-24 mb-3" />
                      <Shimmer className="h-8 w-12" />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Total Members Card */}
                <div className="bg-gradient-to-br from-[#111C27] to-[#111111] border-t-2 border-t-[#087BEB] border-x border-b border-x-[#263445] border-b-[#263445] p-4 md:p-5 lg:p-6 rounded-xl flex flex-col justify-between items-stretch min-h-[190px] hover:from-[#162638] hover:to-[#151515] hover:border-opacity-80 group gap-4 shadow-lg hover:shadow-xl" style={{transition: 'none', animation: 'none'}}>
                  <div className="flex items-center min-w-0">
                    <div className="mr-3 md:mr-4 flex-shrink-0">
                      <UserIcon className="h-14 w-14 p-3 rounded-2xl bg-gradient-to-br from-[#087BEB] via-[#7C8796] to-[#FF6500] text-black" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-gray-400 text-sm md:text-base mb-1">Total Members</p>
                      <h2 className="text-white text-3xl md:text-4xl font-bold">{totalMembersCount}</h2>
                    </div>
                  </div>
                  <div className="flex justify-end w-full">
                    <button
                      onClick={() => setShowAddExistingModal(true)}
                      className="px-6 py-3 bg-gradient-to-r from-[#087BEB] to-[#FF6500] hover:from-[#0B8FFF] hover:to-[#FF8A00] text-black border border-transparent rounded-lg font-medium text-sm flex items-center justify-center whitespace-nowrap shadow-md transition-all duration-200"
                    >
                      <Plus className="h-4 w-4 mr-2 text-[#087BEB]" />
                      <span>Add Existing</span>
                    </button>
                  </div>
                </div>

                {/* New Members Card */}
                <div
                  className="bg-gradient-to-br from-[#21170F] to-[#111111] border-t-2 border-t-[#FF6500] border-x border-b border-x-[#3A2B20] border-b-[#3A2B20] p-4 md:p-5 lg:p-6 rounded-xl flex flex-col justify-between items-stretch min-h-[190px] hover:from-[#281A10] hover:to-[#151515] hover:border-opacity-80 group gap-4 shadow-lg hover:shadow-xl"
                  style={{transition: 'none', animation: 'none'}}
                >
                  <div className="flex items-center min-w-0">
                    <div className="mr-3 md:mr-4 flex-shrink-0">
                      <Plus className="h-14 w-14 p-3 rounded-2xl bg-gradient-to-br from-[#087BEB] via-[#7C8796] to-[#FF6500] text-black" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-gray-400 text-sm md:text-base mb-1">New Members</p>
                      <div className="flex items-end flex-wrap">
                        <h2 className="text-white text-3xl md:text-4xl font-bold">{newMembersCount}</h2>
                        <span className="text-gray-400 text-xs md:text-sm ml-2 mb-1 whitespace-nowrap">(last 30 days)</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end w-full">
                    <button
                      onClick={() => setShowAddModal(true)}
                      disabled={isAccessDenied}
                      className={`px-6 py-3 rounded-lg font-medium flex items-center justify-center text-sm whitespace-nowrap shadow-md transition-all duration-200 ${isAccessDenied
                        ? 'bg-gray-600 hover:bg-gray-600 text-gray-400 cursor-not-allowed opacity-50'
                        : 'bg-gradient-to-r from-[#087BEB] to-[#FF6500] hover:from-[#0B8FFF] hover:to-[#FF8A00] text-black'
                        }`}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Member
                    </button>
                  </div>
                </div>

                {/* Boys & Girls Count Card */}
                <div
                  className="bg-gradient-to-br from-[#111C27] to-[#111111] border-t-2 border-t-[#087BEB] border-x border-b border-x-[#263445] border-b-[#263445] p-4 md:p-6 lg:p-8 xl:p-10 rounded-xl flex flex-col lg:flex-row justify-between items-start lg:items-center min-h-[110px] lg:min-h-[130px] xl:min-h-[160px] hover:from-[#162638] hover:to-[#151515] hover:border-opacity-80 group gap-3 lg:gap-0 shadow-lg hover:shadow-xl"
                  style={{transition: 'none', animation: 'none'}}
                >
                  <div className="flex items-center w-full lg:w-auto">
                    <div className="mr-3 md:mr-4 lg:mr-6 flex-shrink-0">
                      <Users className="h-14 w-14 p-3 rounded-2xl bg-gradient-to-br from-[#087BEB] via-[#7C8796] to-[#FF6500] text-black" />
                    </div>
                    <div className="flex items-center gap-6 md:gap-8 lg:gap-12">
                      {/* Boys */}
                      <div className="min-w-0">
                        <p className="text-gray-400 text-xs md:text-sm lg:text-base mb-1">Boys</p>
                        <h2 className="text-white text-2xl md:text-3xl lg:text-4xl font-bold">
                          {selectedBranch === 'All Branches'
                            ? users.filter(user => user.gender && user.gender.toLowerCase() === 'male').length
                            : users.filter(user => user.gender && user.gender.toLowerCase() === 'male' && user.branch === selectedBranch).length}
                        </h2>
                      </div>

                      {/* Divider */}
                      <div className="h-10 md:h-12 w-px bg-[#087BEB] bg-opacity-20"></div>

                      {/* Girls */}
                      <div className="min-w-0">
                        <p className="text-gray-400 text-xs md:text-sm lg:text-base mb-1">Girls</p>
                        <h2 className="text-white text-2xl md:text-3xl lg:text-4xl font-bold">
                          {selectedBranch === 'All Branches'
                            ? users.filter(user => user.gender && user.gender.toLowerCase() === 'female').length
                            : users.filter(user => user.gender && user.gender.toLowerCase() === 'female' && user.branch === selectedBranch).length}
                        </h2>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Combined Search + Table Container */}
          <div className="bg-[#151515] border border-[#263445] border-t-2 border-t-[#087BEB] rounded-xl shadow-lg hover:shadow-xl overflow-hidden" style={{transition: 'none', animation: 'none'}}>
            {/* Header (Search + Filter) */}
            <div className="p-3 md:p-4 lg:p-5 xl:p-6 border-b border-[#2A3038]">
              <div className="flex flex-col space-y-3 md:space-y-0 md:flex-row md:items-center md:justify-between gap-3 lg:gap-4">
                <div className="flex items-center w-full md:w-64 lg:w-80 xl:w-96 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-[#087BEB]" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search members..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    disabled={isAccessDenied}
                    className={`w-full bg-[#1B2430] text-white pl-10 lg:pl-12 pr-4 py-2.5 lg:py-3 rounded-lg border-none text-sm lg:text-base focus:outline-none focus:ring-2 focus:ring-[#087BEB] ${isAccessDenied
                      ? 'cursor-not-allowed opacity-50'
                      : 'focus:outline-none focus:ring-2 focus:ring-[#087BEB]'
                      }`}
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto md:justify-end">
                  <button
                    onClick={() => {
                      setShowDateModal(true);
                      setTimeFilter(null);
                    }}
                    disabled={isAccessDenied}
                    className={`px-3 md:px-4 py-2 text-xs md:text-sm font-medium rounded transition-colors flex-1 sm:flex-initial ${isAccessDenied
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-50'
                      : dateRange.startDate
                        ? 'bg-[#087BEB] bg-opacity-20 text-[#087BEB] border border-[#087BEB]'
                        : 'bg-[#1B2430] text-gray-300 hover:bg-[#263445] hover:text-[#087BEB]'
                      }`}
                  >
                    <div className="flex items-center justify-center">
                      <Calendar className={`h-4 w-4 mr-1 md:mr-2 ${dateRange.startDate ? 'text-[#087BEB]' : ''}`} />
                      <span className="hidden sm:inline">
                        {dateRange.startDate && dateRange.endDate
                          ? `${dateRange.startDate.split('-')[2]}/${dateRange.startDate.split('-')[1]} - ${dateRange.endDate.split('-')[2]}/${dateRange.endDate.split('-')[1]}`
                          : 'Filter by Date'
                        }
                      </span>
                      <span className="sm:hidden">Date</span>
                      {dateRange.startDate && (
                        <svg className="ml-1 md:ml-2 h-4 w-4 text-[#087BEB]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </button>
                  <button
                    onClick={() => setShowFilterModal(true)}
                    disabled={isAccessDenied}
                    className={`px-3 md:px-4 py-2 text-xs md:text-sm rounded-lg transition-colors flex items-center ${isAccessDenied
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-50'
                      : Object.values({ ...statusFilters, ...membershipFilters, ...trainerFilters }).some(v => v)
                        ? 'bg-[#087BEB] bg-opacity-20 text-[#087BEB] border border-[#087BEB]'
                        : 'bg-[#1B2430] text-gray-300 hover:bg-[#263445]'
                      }`}
                  >
                    <Filter className="h-4 w-4 mr-1 md:mr-2 text-[#087BEB]" />
                    <span>Filter</span>
                    {Object.values({ ...statusFilters, ...membershipFilters, ...trainerFilters }).some(v => v) && (
                      <div className="flex items-center ml-1 md:ml-2">
                        <span className="bg-[#087BEB] text-black text-xs px-1.5 md:px-2 py-0.5 rounded-full font-medium">Active</span>
                        <span className="ml-1 text-xs">
                          ({Object.values({ ...statusFilters, ...membershipFilters, ...trainerFilters }).filter(v => v).length})
                        </span>
                      </div>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      refreshMembers();
                    }}
                    disabled={isAccessDenied}
                    className={`px-3 md:px-4 py-2 text-xs md:text-sm rounded-lg transition-colors flex items-center ${isAccessDenied
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-50'
                      : 'bg-[#1B2430] text-gray-300 hover:bg-[#263445] hover:text-[#087BEB]'
                      }`}
                    title="Refresh table"
                  >
                    <svg className="h-4 w-4 mr-1 md:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Users Table */}
            <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
              <table className="w-full min-w-[1000px]">
                <thead className="bg-[#151515] border-b border-[#087BEB] border-opacity-20">
                  <tr>
                    <th className="text-left py-3 md:py-4 lg:py-5 pl-10 pr-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[120px]">Member</th>
                    <th className="text-left py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[110px]">Contact</th>
                    <th className="text-left py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[100px]">Plan</th>
                    <th className="text-left py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[100px]">Branch</th>
                    <th className="text-left py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[100px]">Expires</th>
                    {showPendingOnly && (
                      <th className="text-left py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[90px]">Due</th>
                    )}
                    <th className="text-left py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[100px]">Trainer</th>
                    <th className="text-left py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[80px]">Status</th>
                    <th className="text-right py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8 font-semibold text-white text-xs md:text-sm lg:text-base min-w-[90px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A3038]">
                  {/* Skeleton loading with shimmer effect for initial 3 seconds */}
                  {showSkeletonLoading ? (
                    [...Array(8)].map((_, index) => (
                      <tr key={`skeleton-${index}`}>
                        <td className="py-4 pl-10 pr-2 md:px-6">
                          <Shimmer className="h-4 w-32" />
                        </td>
                        <td className="py-4 px-2 md:px-6">
                          <Shimmer className="h-4 w-24" />
                        </td>
                        <td className="py-4 px-2 md:px-6">
                          <Shimmer className="h-4 w-20" />
                        </td>
                        <td className="py-4 px-2 md:px-6">
                          <Shimmer className="h-4 w-24" />
                        </td>
                        <td className="py-4 px-2 md:px-6">
                          <Shimmer className="h-4 w-20" />
                        </td>
                        <td className="py-4 px-2 md:px-6">
                          <Shimmer className="h-4 w-28" />
                        </td>
                        <td className="py-4 px-2 md:px-6">
                          <Shimmer className="h-6 w-16 rounded-full" />
                        </td>
                        <td className="py-4 px-3 md:px-6">
                          <div className="flex items-center justify-end space-x-2">
                            <Shimmer className="h-8 w-8" />
                            <Shimmer className="h-8 w-8" />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : currentUsers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <div className="mb-4 p-4 rounded-full bg-gray-800">
                            <svg className="h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                            </svg>
                          </div>
                          <p className="text-gray-400 text-lg font-medium">
                            {selectedBranch !== 'All Branches' ? 'No data available' : 'No members found'}
                          </p>
                          <p className="text-gray-500 mt-2 max-w-md text-center">
                            {searchTerm
                              ? 'Try adjusting your search or filter criteria'
                              : Object.values({ ...statusFilters, ...membershipFilters, ...trainerFilters }).some(v => v)
                                ? 'Try clearing some filters to see more results'
                                : selectedBranch !== 'All Branches'
                                  ? `No members found in ${selectedBranch}. Select a different branch or add new members.`
                                  : 'No members have been added yet. Click "Add Member" to add your first member'}
                          </p>
                          {!searchTerm && !Object.values({ ...statusFilters, ...membershipFilters, ...trainerFilters }).some(v => v) && (
                            <button
                              onClick={() => setShowAddModal(true)}
                              className="mt-6 px-4 py-2 bg-gradient-to-r from-[#087BEB] to-[#00A6FF] hover:from-[#FF6500] hover:to-[#FF8A00] text-white rounded-lg transition-colors duration-200 font-bold flex items-center"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add Member
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    currentUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-[#20242A] transition-colors">
                        <td className="py-3 md:py-4 lg:py-5 pl-10 pr-2 md:px-4 lg:px-6 xl:px-8">
                          <div className="font-medium text-white text-xs md:text-sm lg:text-base whitespace-nowrap" title={user.name}>
                            {user.name}
                          </div>
                        </td>

                        <td className="py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8">
                          <div className="text-gray-300 text-xs md:text-sm lg:text-base whitespace-nowrap">{user.phone || 'N/A'}</div>
                        </td>
                        <td className="py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8">
                          <div className="text-white text-xs md:text-sm lg:text-base whitespace-nowrap" title={user.membership}>{user.membership}</div>
                        </td>
                        <td className="py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8">
                          <div className="text-gray-300 text-xs md:text-sm lg:text-base whitespace-nowrap" title={user.branch}>{user.branch || 'N/A'}</div>
                        </td>
                        <td className="py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8">
                          <div className="text-gray-300 text-xs md:text-sm lg:text-base whitespace-nowrap">{user.planExpiry}</div>
                        </td>
                        {showPendingOnly && (
                          <td className="py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8">
                            <div className="text-gray-300 text-xs md:text-sm lg:text-base whitespace-nowrap">{user.dueDate || 'N/A'}</div>
                          </td>
                        )}
                        <td className="py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8">
                          <div className="text-gray-300 text-xs md:text-sm lg:text-base whitespace-nowrap" title={user.trainer}>{user.trainer}</div>
                        </td>
                        <td className="py-3 md:py-4 lg:py-5 px-2 md:px-4 lg:px-6 xl:px-8">
                          <span className={`px-2 md:px-3 py-1 rounded-full text-xs font-medium ${user.status.toLowerCase() === 'active' ? 'bg-green-600 text-white' :
                            user.status.toLowerCase() === 'pending' ? 'bg-yellow-500 text-black' :
                              user.status.toLowerCase() === 'inactive' ? 'bg-orange-500 text-white' :
                                'bg-red-600 text-white'
                            }`}>
                            {user.status}
                          </span>
                        </td>
                        <td className="py-3 md:py-4 px-2 md:px-6">
                          <div className="flex items-center justify-end space-x-0.5 md:space-x-2">
                            <button
                              onClick={() => openMembershipTimelineModal(user)}
                              className="p-1.5 md:p-2 text-white hover:text-[#087BEB] rounded-lg transition-colors duration-200"
                              title="Membership Timeline"
                            >
                              <Activity className="h-4 w-4 md:h-5 md:w-5" />
                            </button>
                            <button
                              onClick={() => openUserModal(user)}
                              className="p-1.5 md:p-2 text-white hover:text-[#087BEB] rounded-lg transition-colors duration-200"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4 md:h-5 md:w-5" />
                            </button>
                            <button
                              onClick={() => openEditModal(user)}
                              className="p-1.5 md:p-2 text-white hover:text-[#087BEB] rounded-lg transition-colors duration-200"
                              title="Edit Member"
                            >
                              <Edit className="h-4 w-4 md:h-5 md:w-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="py-3 md:py-4 lg:py-5 xl:py-6 px-3 md:px-4 lg:px-6 xl:px-8 border-t border-[#2A3038]">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0">
                {/* Previous button on the left */}
                <button
                  onClick={goToPrevPage}
                  disabled={currentPage === 1 || totalPages <= 1}
                  className={`w-full sm:w-auto px-3 md:px-4 lg:px-6 py-2 lg:py-2.5 rounded-lg flex items-center justify-center font-medium text-sm lg:text-base ${currentPage === 1 || totalPages <= 1
                    ? 'bg-[#1B2430] text-gray-500 cursor-not-allowed'
                    : 'bg-[#1B2430] text-gray-300 hover:bg-[#263445] hover:text-[#087BEB]'
                    }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span className="ml-1">Previous</span>
                </button>

                {/* Showing entries info in the center */}
                <div className="text-xs sm:text-sm lg:text-base text-gray-400 text-center order-first sm:order-none">
                  {filteredUsers.length > 0 ? (
                    <>
                      <span className="block sm:inline">Showing {indexOfFirstUser + 1} to {Math.min(indexOfLastUser, filteredUsers.length)} of {filteredUsers.length}</span>
                      {selectedBranch !== 'All Branches' && (
                        <span className="ml-1 text-[#087BEB] hidden md:inline"> from {selectedBranch}</span>
                      )}
                    </>
                  ) : (
                    <span>No members found</span>
                  )}
                </div>

                {/* Next button on the right */}
                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages || totalPages <= 1}
                  className={`w-full sm:w-auto px-3 md:px-4 lg:px-6 py-2 lg:py-2.5 rounded-lg flex items-center justify-center font-medium text-sm lg:text-base ${currentPage === totalPages || totalPages <= 1
                    ? 'bg-[#1B2430] text-gray-500 cursor-not-allowed'
                    : 'bg-[#1B2430] text-gray-300 hover:bg-[#263445] hover:text-[#087BEB]'
                    }`}
                >
                  <span className="mr-1">Next</span>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Removed the Add Existing Member button from here as it's now in the Total Members card */}

          {/* Add New User Modal */}
          {showAddModal && (
            <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-2 md:p-4">
              <div className="bg-[#151515] border border-[#087BEB] border-opacity-20 rounded-xl shadow-2xl max-w-3xl w-full max-h-[95vh] md:max-h-[90vh] overflow-y-auto">
                <div className="p-4 md:p-6 border-b border-[#087BEB] border-opacity-20 flex justify-between items-center">
                  <div className="flex items-center space-x-2 md:space-x-3">
                    <div className="bg-[#087BEB] bg-opacity-20 p-1.5 md:p-2 rounded-full">
                      <Plus className="h-5 w-5 md:h-6 md:w-6 text-[#087BEB]" />
                    </div>
                    <h2 className="text-xl md:text-2xl font-bold text-white">Add New Member</h2>
                  </div>
                  <button
                    onClick={handleCloseModal}
                    className="text-gray-400 hover:text-white text-xl md:text-2xl"
                  >
                    <X />
                  </button>
                </div>

                <div className="p-4 md:p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    {/* Personal Information */}
                    <div className="space-y-6">
                      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                        <UserIcon className="h-5 w-5 mr-2 text-[#087BEB]" />
                        Personal Information
                      </h3>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Full Name</label>
                          <input
                            type="text"
                            name="name"
                            value={newUser.name}
                            onChange={handleInputChange}
                            className={`w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.name ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]'}`}
                            placeholder="Enter full name"
                          />
                          {validationErrors.name && (
                            <p className="text-red-500 text-xs mt-1">{validationErrors.name}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Father Name</label>
                          <input
                            type="text"
                            name="fatherName"
                            value={newUser.fatherName}
                            onChange={handleInputChange}
                            className="w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                            placeholder="Enter father's name (optional)"
                          />
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Email (Optional)</label>
                          <input
                            type="email"
                            name="email"
                            value={newUser.email}
                            onChange={(e) => {
                              const emailValue = e.target.value;
                              setNewUser({ ...newUser, email: emailValue });

                              // Real-time email validation
                              if (emailValue.trim() !== '') {
                                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                                if (!emailRegex.test(emailValue)) {
                                  setValidationErrors(prev => ({ ...prev, email: 'Please enter a valid email address' }));
                                } else {
                                  setValidationErrors(prev => {
                                    const newErrors = { ...prev };
                                    delete newErrors.email;
                                    return newErrors;
                                  });
                                }
                              } else {
                                // Clear error if field is empty (since it's optional)
                                setValidationErrors(prev => {
                                  const newErrors = { ...prev };
                                  delete newErrors.email;
                                  return newErrors;
                                });
                              }
                            }}
                            className={`w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.email ? 'ring-1 ring-red-500' : 'focus:ring-[#087BEB]'
                              } border-none`}
                            placeholder="Enter email address (optional)"
                          />
                          {validationErrors.email && (
                            <p className="text-red-500 text-xs mt-1">{validationErrors.email}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Phone</label>
                          <div className="flex">
                            <div className="flex items-center justify-center bg-gray-700 text-white px-3 rounded-l-lg">
                              +91
                            </div>
                            <input
                              type="text"
                              name="phone"
                              value={newUser.phone.startsWith('+91') ? newUser.phone.substring(3) : newUser.phone}
                              onChange={(e) => {
                                // Only allow digits and limit to 10 characters
                                const digits = e.target.value.replace(/\D/g, '');
                                const limitedDigits = digits.substring(0, 10);
                                // Store without +91 prefix in state
                                setNewUser({ ...newUser, phone: limitedDigits });
                                // Clear validation errors if any
                                if (validationErrors.phone) {
                                  setValidationErrors({ ...validationErrors, phone: '' });
                                }
                              }}
                              className={`w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-r-lg focus:outline-none focus:ring-1 ${validationErrors.phone ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]'}`}
                              placeholder="XXXXXXXXXX"
                              maxLength={10}
                            />
                          </div>
                          {validationErrors.phone && (
                            <p className="text-red-500 text-xs mt-1">{validationErrors.phone}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Date of Birth</label>
                          <CustomCalendar
                            value={newUser.dob}
                            onChange={(date) => handleInputChange({ target: { name: 'dob', value: date } } as any)}
                            placeholder="Select date of birth"
                          />
                          {validationErrors.dob && (
                            <p className="text-red-500 text-xs mt-1">{validationErrors.dob}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Gender</label>
                          <select
                            name="gender"
                            value={newUser.gender}
                            onChange={handleInputChange}
                            className="w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                          >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Membership Details */}
                    <div className="space-y-6">
                      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                        <CreditCard className="h-5 w-5 mr-2 text-[#087BEB]" />
                        Membership Details
                      </h3>

                      <div className="space-y-4">
                        {/* Branch Location - Only show when multiple branches available */}
                        {branches.length > 1 && (
                          <div>
                            <label className="block text-gray-400 text-sm mb-1">Branch Location</label>
                            <select
                              name="branch"
                              value={newUser.branch}
                              onChange={handleInputChange}
                              disabled={isLoadingBranches}
                              className={`w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.branch ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]'} disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                              {isLoadingBranches ? (
                                <option value="">Loading branches...</option>
                              ) : branches.length === 0 ? (
                                <option value="">No branches available</option>
                              ) : (
                                <>
                                  <option value="">Select Branch</option>
                                  {branches.map((branch) => (
                                    <option key={branch.id} value={branch.name}>{branch.name}</option>
                                  ))}
                                </>
                              )}
                            </select>
                            {validationErrors.branch && (
                              <p className="text-red-500 text-xs mt-1">{validationErrors.branch}</p>
                            )}
                            {isLoadingBranches && (
                              <p className="text-xs text-gray-500 mt-1">Fetching available branches...</p>
                            )}
                          </div>
                        )}


                        {/* Membership Plan */}
                        <div>
                          <div className="flex justify-between items-center">
                            <label className="block text-gray-400 text-sm mb-1">Membership Plan</label>
                            {newUser.membershipPrice > 0 && (
                              <span className="text-green-400 text-sm font-medium mb-1 bg-green-400 bg-opacity-10 px-2 py-0.5 rounded">
                                ₹{newUser.membershipPrice.toLocaleString()}
                              </span>
                            )}
                          </div>
                          <select
                            name="subscriptionId"
                            value={newUser.subscriptionId || ''}
                            onChange={handleInputChange}
                            disabled={!newUser.branch || isLoadingSubscriptions}
                            className={`w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.membershipPlan ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]'} disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {isLoadingSubscriptions ? (
                              <option value="">Loading plans...</option>
                            ) : !newUser.branch ? (
                              <option value="">Select branch first</option>
                            ) : subscriptions.length === 0 ? (
                              <option value="">No plans available</option>
                            ) : (
                              <>
                                <option value="">Select Membership Plan</option>
                                {subscriptions
                                  .filter(subscription => subscription.isActive)
                                  .map((subscription) => (
                                    <option key={subscription.id} value={subscription.id}>
                                      {subscription.planType} (₹{subscription.finalPrice.toLocaleString()})
                                    </option>
                                  ))}
                              </>
                            )}
                          </select>
                          {validationErrors.membershipPlan && (
                            <p className="text-red-500 text-xs mt-1">{validationErrors.membershipPlan}</p>
                          )}
                          {isLoadingSubscriptions && (
                            <p className="text-xs text-gray-500 mt-1">Fetching available plans...</p>
                          )}
                          {!isLoadingSubscriptions && subscriptions.length === 0 && newUser.branch && (
                            <p className="text-xs text-yellow-500 mt-1">No subscription plans found for selected branch</p>
                          )}
                        </div>

                        {/* Discount and Trainer in same row */}
                        <div className="grid grid-cols-2 gap-4">
                          {/* Discount Field */}
                          <div>
                            <div className="flex justify-between items-center">
                              <label className="block text-gray-400 text-sm mb-1">Discount (₹)</label>
                              {newUser.membershipPrice > 0 && newUser.discount && parseFloat(String(newUser.discount)) > 0 && (
                                <span className="text-yellow-400 text-xs font-medium mb-1 bg-yellow-400 bg-opacity-10 px-2 py-0.5 rounded">
                                  Final: ₹{(newUser.membershipPrice - parseFloat(String(newUser.discount)) || 0).toLocaleString()}
                                </span>
                              )}
                            </div>
                            <input
                              type="number"
                              name="discount"
                              value={newUser.discount === '' ? '' : newUser.discount}
                              onChange={handleInputChange}
                              min="0"
                              max={newUser.membershipPrice || 999999}
                              step="0.01"
                              disabled={!newUser.subscriptionId}
                              className={`w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.discount ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]'} disabled:opacity-50 disabled:cursor-not-allowed`}
                              placeholder="0"
                            />
                            {validationErrors.discount && (
                              <p className="text-red-500 text-xs mt-1">{validationErrors.discount}</p>
                            )}
                            {newUser.membershipPrice > 0 && (
                              <p className="text-xs text-gray-500 mt-1">
                                Max discount: ₹{newUser.membershipPrice.toLocaleString()}
                              </p>
                            )}
                          </div>

                          {/* Assigned Trainer */}
                          <div>
                            <label className="block text-gray-400 text-sm mb-1">Assigned Trainer</label>
                            <select
                              name="trainer"
                              value={newUser.trainerId || ''}
                              onChange={handleInputChange}
                              disabled={!newUser.branch}
                              className="w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <option value="">Select Trainer</option>
                              {isLoadingTrainers ? (
                                <option value="" disabled>Loading trainers...</option>
                              ) : (
                                <>
                                  {trainers.length > 0 ? (
                                    trainers.map((trainer) => (
                                      <option key={trainer.id} value={trainer.id}>
                                        {trainer.name}
                                      </option>
                                    ))
                                  ) : (
                                    <option value="" disabled>No trainers available for this branch</option>
                                  )}
                                </>
                              )}
                            </select>
                            {isLoadingTrainers && (
                              <p className="text-xs text-gray-500 mt-1">Fetching available trainers...</p>
                            )}
                            {!isLoadingTrainers && trainers.length === 0 && newUser.branch && (
                              <p className="text-xs text-yellow-500 mt-1">No trainers found for selected branch</p>
                            )}
                          </div>
                        </div>

                        {/* Payment Details */}
                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Payment Method</label>
                          <select
                            name="paymentMethod"
                            value={newUser.paymentMethod}
                            onChange={handleInputChange}
                            className="w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                          >
                            <option value="">Select Payment Method</option>
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="Card">Card</option>
                            <option value="Multiple">Multiple</option>
                          </select>
                        </div>

                        {/* Multiple Payment Methods Section */}
                        {newUser.paymentMethod === 'Multiple' && (
                          <div className="space-y-4 p-4 bg-[#111827] bg-opacity-20 border border-[#087BEB] border-opacity-30 rounded-lg p-4 transition-all hover:bg-opacity-30">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-sm font-semibold text-[#087BEB] font-semibold uppercase tracking-wide">Payment Methods</span>
                            </div>

                            {newUser.paymentMethods.map((method, index) => (
                              <div key={index} className="space-y-2 p-3 bg-[#1B2430] rounded-lg">
                                <label className="block text-gray-400 text-xs mb-1">Method {index + 1}</label>
                                <select
                                  value={method.paymentMethod}
                                  onChange={(e) => {
                                    const updatedMethods = [...newUser.paymentMethods];
                                    updatedMethods[index].paymentMethod = e.target.value;
                                    setNewUser({ ...newUser, paymentMethods: updatedMethods });
                                  }}
                                  className="w-full h-10 bg-[#263445] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 border border-gray-600"
                                >
                                  <option value="">Select Method</option>
                                  <option value="Cash">Cash</option>
                                  <option value="UPI">UPI</option>
                                  <option value="Card">Card</option>
                                </select>

                                <div>
                                  <label className="block text-gray-400 text-xs mb-1">Amount</label>
                                  <input
                                    type="number"
                                    value={method.amount}
                                    onChange={(e) => {
                                      const updatedMethods = [...newUser.paymentMethods];
                                      updatedMethods[index].amount = e.target.value;
                                      setNewUser({ ...newUser, paymentMethods: updatedMethods });

                                      // Calculate total from all methods
                                      const total = updatedMethods.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
                                      const finalAmount = newUser.membershipPrice - (parseFloat(String(newUser.discount)) || 0);
                                      const remaining = Math.max(0, finalAmount - total);

                                      setNewUser(prev => ({
                                        ...prev,
                                        paymentMethods: updatedMethods,
                                        cashReceived: total.toString(),
                                        remainingAmount: remaining
                                      }));
                                    }}
                                    min="0"
                                    step="0.01"
                                    className="w-full h-10 bg-[#263445] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 border border-gray-600"
                                    placeholder="Enter amount"
                                  />
                                </div>
                              </div>
                            ))}

                            {newUser.membershipPrice > 0 && newUser.paymentMethods.some(m => m.amount) && (
                              <div className="p-3 bg-purple-500/10 rounded-lg border border-purple-500/30">
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-400">Total Amount:</span>
                                  <span className="text-green-400 font-semibold">
                                    ₹{newUser.paymentMethods.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0).toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Single Payment Method - Amount Received */}
                        {newUser.paymentMethod && newUser.paymentMethod !== 'Multiple' && (
                          <div>
                            <div className="flex justify-between items-center">
                              <label className="block text-gray-400 text-sm mb-1">Amount Received</label>
                              {newUser.membershipPrice > 0 && (
                                <span className="text-green-400 text-xs mb-1">
                                  Max: ₹{(newUser.membershipPrice - (parseFloat(String(newUser.discount)) || 0)).toLocaleString()}
                                </span>
                              )}
                            </div>
                            <input
                              type="number"
                              name="cashReceived"
                              value={newUser.cashReceived}
                              onChange={handleInputChange}
                              min="0"
                              max={(newUser.membershipPrice - (parseFloat(String(newUser.discount)) || 0)) || 999999}
                              step="0.01"
                              className={`w-full h-10 bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.cashReceived ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]'}`}
                              placeholder={newUser.membershipPrice > 0 ? `Enter amount (max: ₹${(newUser.membershipPrice - (parseFloat(String(newUser.discount)) || 0)).toLocaleString()})` : "Enter amount received"}
                              disabled={!newUser.membershipPrice}
                            />
                            {validationErrors.cashReceived && (
                              <p className="text-red-500 text-xs mt-1">{validationErrors.cashReceived}</p>
                            )}

                            {/* Show remaining amount if any */}
                            {newUser.membershipPrice > 0 && newUser.cashReceived && newUser.remainingAmount > 0 && (
                              <p className="text-red-500 text-sm mt-2 font-medium">
                                Remaining amount: ₹{newUser.remainingAmount.toLocaleString()}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Due Date field - only show if there's a remaining amount */}
                        {newUser.membershipPrice > 0 && newUser.cashReceived && newUser.remainingAmount > 0 && (
                          <div className="mt-4">
                            <label className="block text-gray-400 text-sm mb-1">Due Date</label>
                            <div className="relative" ref={datePickerRef}>
                              <input
                                type="text"
                                value={newUser.dueDate ? new Date(newUser.dueDate).toLocaleDateString() : ''}
                                readOnly
                                className="w-full px-5 py-4 pl-12 bg-[#263445] border-2 border-gray-600 hover:border-gray-500 text-gray-200 font-medium rounded-xl focus:ring-2 focus:ring-[#087BEB] focus:border-[#087BEB] transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer"
                                placeholder="Select due date"
                                onClick={() => setShowDatePicker(!showDatePicker)}
                              />
                              <div className="absolute left-4 top-0 h-full flex items-center pointer-events-none">
                                <Calendar className="h-5 w-5 text-[#087BEB]" />
                              </div>

                              {/* Custom Calendar Dropdown */}
                              {showDatePicker && (
                                <div className="absolute z-50 bottom-full mb-1 w-full bg-[#263445] rounded-lg shadow-lg border border-[#2A3038] p-3">
                                  <div className="flex justify-between items-center mb-2">
                                    <button
                                      type="button"
                                      className="text-gray-400 hover:text-white"
                                      onClick={() => {
                                        // Calculate previous month
                                        const currentDate = newUser.dueDate ? new Date(newUser.dueDate) : new Date();
                                        currentDate.setMonth(currentDate.getMonth() - 1);

                                        const year = currentDate.getFullYear();
                                        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
                                        const dayOfMonth = String(currentDate.getDate()).padStart(2, '0');
                                        const formattedDate = `${year}-${month}-${dayOfMonth}`;

                                        setNewUser(prev => ({
                                          ...prev,
                                          dueDate: formattedDate
                                        }));
                                      }}
                                    >
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                      </svg>
                                    </button>
                                    <div className="text-white font-medium">
                                      {newUser.dueDate ?
                                        new Date(newUser.dueDate).toLocaleString('default', { month: 'long', year: 'numeric' }) :
                                        new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
                                    </div>
                                    <button
                                      type="button"
                                      className="text-gray-400 hover:text-white"
                                      onClick={() => {
                                        // Calculate next month
                                        const currentDate = newUser.dueDate ? new Date(newUser.dueDate) : new Date();
                                        currentDate.setMonth(currentDate.getMonth() + 1);

                                        const year = currentDate.getFullYear();
                                        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
                                        const dayOfMonth = String(currentDate.getDate()).padStart(2, '0');
                                        const formattedDate = `${year}-${month}-${dayOfMonth}`;

                                        setNewUser(prev => ({
                                          ...prev,
                                          dueDate: formattedDate
                                        }));
                                      }}
                                    >
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                      </svg>
                                    </button>
                                  </div>

                                  {/* Days of Week Header */}
                                  <div className="grid grid-cols-7 gap-1 mb-1">
                                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                                      <div key={day} className="text-center text-xs text-gray-500 font-medium py-1">
                                        {day}
                                      </div>
                                    ))}
                                  </div>

                                  {/* Calendar Days */}
                                  <div className="grid grid-cols-7 gap-1">
                                    {getDaysInMonth(newUser.dueDate).map((day, index) => (
                                      <button
                                        key={index}
                                        type="button"
                                        disabled={day.disabled}
                                        className={`
                                        py-1 text-sm rounded-md
                                        ${day.disabled ? 'text-gray-600 cursor-not-allowed' : 'text-white cursor-pointer hover:bg-[#353c45]'} 
                                        ${day.isToday ? 'border border-[#087BEB] text-[#087BEB]' : ''} 
                                        ${day.isSelected ? 'bg-[#087BEB] text-white' : ''}
                                      `}
                                        onClick={() => {
                                          if (!day.disabled) {
                                            const selectedDate = new Date(day.date);
                                            // Use UTC date to avoid timezone issues
                                            const year = selectedDate.getFullYear();
                                            const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                                            const dayOfMonth = String(selectedDate.getDate()).padStart(2, '0');
                                            const formattedDate = `${year}-${month}-${dayOfMonth}`;

                                            setNewUser(prev => ({
                                              ...prev,
                                              dueDate: formattedDate
                                            }));
                                            setShowDatePicker(false);
                                          }
                                        }}
                                      >
                                        {day.day > 0 ? day.day : ''}
                                      </button>
                                    ))}
                                  </div>

                                  {/* Today button */}
                                  <div className="mt-2 flex justify-between">
                                    <button
                                      type="button"
                                      className="text-sm text-[#087BEB] hover:text-white"
                                      onClick={() => {
                                        const today = new Date();
                                        const year = today.getFullYear();
                                        const month = String(today.getMonth() + 1).padStart(2, '0');
                                        const dayOfMonth = String(today.getDate()).padStart(2, '0');
                                        const formattedDate = `${year}-${month}-${dayOfMonth}`;

                                        setNewUser(prev => ({
                                          ...prev,
                                          dueDate: formattedDate
                                        }));
                                        setShowDatePicker(false);
                                      }}
                                    >
                                      Today
                                    </button>
                                    <button
                                      type="button"
                                      className="text-sm text-gray-400 hover:text-white"
                                      onClick={() => setShowDatePicker(false)}
                                    >
                                      Close
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                            {validationErrors.dueDate && (
                              <p className="text-red-500 text-xs mt-1">{validationErrors.dueDate}</p>
                            )}
                          </div>
                        )}

                        {/* Starting At field */}
                        <div className="mt-4">
                          <label className="block text-gray-400 text-sm mb-1">Starting At</label>
                          <CustomCalendar
                            value={newUser.startingAt}
                            onChange={(date) => handleInputChange({ target: { name: 'startingAt', value: date } } as any)}
                            placeholder="Select starting date"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8">
                    {/* Show remaining amount warning if needed */}
                    {newUser.membershipPrice > 0 && newUser.cashReceived && newUser.remainingAmount > 0 && (
                      <div className="mb-4 p-3 bg-red-500 bg-opacity-20 border border-red-500 rounded-lg">
                        <p className="text-red-500 font-medium flex items-center">
                          <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          Remaining Amount: ₹{newUser.remainingAmount.toLocaleString()}
                        </p>
                      </div>
                    )}

                    <div className="flex justify-end items-center">
                      {/* Cancel and Save Buttons */}
                      <div className="flex space-x-4">
                        <button
                          onClick={handleCloseModal}
                                                className="px-5 py-2.5 bg-[#111827] text-gray-300 border border-[#334155] rounded-lg hover:border-[#087BEB] hover:text-white hover:bg-[#172235] transition-all duration-200 font-medium"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleAddUser}
                          disabled={!newUser.name || !newUser.phone || !newUser.gender || !newUser.branch ||
                            !newUser.subscriptionId || !newUser.paymentMethod || !newUser.cashReceived || isSavingMember}
                          className={`px-6 py-3 transition-all duration-300 rounded-lg flex items-center justify-center space-x-2
                        ${(!newUser.name || !newUser.phone || !newUser.gender || !newUser.branch ||
                              !newUser.subscriptionId || !newUser.paymentMethod || !newUser.cashReceived || isSavingMember)
                              ? 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-70'
                              : 'bg-[#087BEB] hover:bg-[#FF8A00] hover:scale-105 text-black font-bold shadow-lg'}`}
                        >
                          {isSavingMember ? (
                            <>
                              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-black"></div>
                              <span>Saving...</span>
                            </>
                          ) : (
                            <>
                              <Save className="h-5 w-5" />
                              <span>Save Member</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* User Detail Modal */}
          {showModal && selectedUser && (
            <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-2 md:p-4">
              <div className="bg-[#151515] rounded-xl shadow-2xl max-w-4xl w-full max-h-[95vh] md:max-h-[90vh] overflow-y-auto border border-[#087BEB] border-opacity-20">
                <div className="p-4 md:p-6 border-b border-[#087BEB] border-opacity-20 relative">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 md:space-x-4">
                      <div className="w-12 h-12 md:w-16 md:h-16 bg-[#087BEB] bg-opacity-20 rounded-full flex items-center justify-center border-2 border-[#087BEB]">
                        <span className="text-[#087BEB] font-bold text-lg md:text-xl">{selectedUser.avatar || selectedUser.name.charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <h2 className="text-xl md:text-2xl font-bold text-white truncate">{selectedUser.name}</h2>
                          <span className={`px-2 md:px-3 py-1 rounded-full text-xs font-medium w-fit ${selectedUser.status.toLowerCase() === 'active' ? 'bg-green-600 text-white' :
                            selectedUser.status.toLowerCase() === 'pending' ? 'bg-yellow-500 text-black' :
                              selectedUser.status.toLowerCase() === 'inactive' ? 'bg-orange-500 text-white' :
                                'bg-red-600 text-white'
                            }`}>
                            {selectedUser.status}
                          </span>
                        </div>
                        <p className="text-gray-400 mt-1 flex items-center text-xs md:text-sm truncate">
                          <Mail className="h-3 w-3 md:h-4 md:w-4 mr-1 md:mr-2 text-gray-500 flex-shrink-0" />
                          <span className="truncate">{selectedUser.email}</span>
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowModal(false)}
                      className="absolute top-4 md:top-6 right-4 md:right-6 text-gray-400 hover:text-white text-xl md:text-2xl"
                    >
                      <X />
                    </button>
                  </div>
                </div>

                <div className="p-4 md:p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8">
                    {/* Personal Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                        <UserIcon className="h-5 w-5 mr-2 text-[#087BEB]" />
                        Personal Information
                      </h3>
                      <div className="bg-[#111827] rounded-lg p-4 space-y-3 border border-[#087BEB] border-opacity-10">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center">
                            <Phone className="h-4 w-4 text-[#087BEB] mr-2" />
                            <span className="text-gray-400">Phone:</span>
                          </div>
                          <span className="text-white">{selectedUser.phone}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <div className="flex items-center">
                            <Mail className="h-4 w-4 text-[#087BEB] mr-2" />
                            <span className="text-gray-400">Email:</span>
                          </div>
                          <span className="text-white text-right break-all max-w-xs">{selectedUser.email}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <div className="flex items-center">
                            <svg className="h-4 w-4 text-[#087BEB] mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M9 11.75c-.69 0-1.25.56-1.25 1.25s.56 1.25 1.25 1.25 1.25-.56 1.25-1.25-.56-1.25-1.25-1.25zm6 0c-.69 0-1.25.56-1.25 1.25s.56 1.25 1.25 1.25 1.25-.56 1.25-1.25-.56-1.25-1.25-1.25zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8 0-.29.02-.58.05-.86 2.36-1.05 4.23-2.98 5.21-5.37C11.07 8.33 14.05 10 17.42 10c.78 0 1.53-.09 2.25-.26.21.71.33 1.47.33 2.26 0 4.41-3.59 8-8 8z" />
                            </svg>
                            <span className="text-gray-400">Gender:</span>
                          </div>
                          <span className="text-white">
                            {selectedUser.gender ? selectedUser.gender : 'Not specified'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <div className="flex items-center">
                            <svg className="h-4 w-4 text-[#087BEB] mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                              <line x1="16" y1="2" x2="16" y2="6"></line>
                              <line x1="8" y1="2" x2="8" y2="6"></line>
                              <line x1="3" y1="10" x2="21" y2="10"></line>
                            </svg>
                            <span className="text-gray-400">Date of Birth:</span>
                          </div>
                          <span className="text-white">
                            {selectedUser.dob ? (() => {
                              try {
                                return new Date(selectedUser.dob).toLocaleDateString();
                              } catch (e) {
                                console.error("Error formatting date:", e);
                                return selectedUser.dob; // Fall back to original string if formatting fails
                              }
                            })() : 'Not specified'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Membership Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                        <CreditCard className="h-5 w-5 mr-2 text-[#087BEB]" />
                        Membership Details
                      </h3>
                      <div className="bg-[#111827] rounded-lg p-4 space-y-3 border border-[#087BEB] border-opacity-10">
                        {/* Branch information moved to Membership Details section */}
                        {selectedUser.branch && (
                          <div className="flex justify-between items-center">
                            <div className="flex items-center">
                              <svg className="h-4 w-4 text-[#087BEB] mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                                <polyline points="9 22 9 12 15 12 15 22"></polyline>
                              </svg>
                              <span className="text-gray-400">Branch:</span>
                            </div>
                            <span className="text-white">{selectedUser.branch}</span>
                          </div>
                        )}
                        <div className="flex justify-between items-center">
                          <span className="text-gray-400">Plan Type:</span>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium bg-opacity-20 ${selectedUser.membership === 'Premium' ? 'bg-[#087BEB] text-[#087BEB]' :
                            selectedUser.membership === 'Standard' ? 'bg-[#C0C0C0] text-[#C0C0C0]' :
                              'bg-gray-600 text-gray-300'
                            }`}>
                            {selectedUser.membership}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-400">Status:</span>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${selectedUser.status.toLowerCase() === 'active' ? 'bg-green-600 text-white' :
                            selectedUser.status.toLowerCase() === 'pending' ? 'bg-yellow-500 text-black' :
                              selectedUser.status.toLowerCase() === 'inactive' ? 'bg-orange-500 text-white' :
                                'bg-red-600 text-white'
                            }`}>
                            {selectedUser.status}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-400">Starting Date:</span>
                          <span className="text-white font-medium">
                            {selectedUser.planStartDate || 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-400">Expires:</span>
                          <span className="text-white font-medium">{selectedUser.planExpiry}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex justify-end space-x-4">
                    <button
                      onClick={() => setShowModal(false)}
                      className="px-5 py-2.5 bg-[#111827] text-gray-300 border border-[#334155] rounded-lg hover:border-[#087BEB] hover:text-white hover:bg-[#172235] transition-all duration-200 font-medium"
                    >
                      Close
                    </button>
                    <button
                      onClick={() => openMembershipTimelineModal(selectedUser)}
                      className="px-5 py-2.5 bg-[#111827] hover:bg-[#172235] text-white border border-[#087BEB]/40 hover:border-[#087BEB] rounded-lg font-medium flex items-center transition-all duration-200 shadow-sm"
                    >
                      <Activity className="h-5 w-5 mr-2 text-[#087BEB]" />
                      View Timeline
                    </button>
                    <button
                      onClick={() => {
                        setShowModal(false);
                        openEditModal(selectedUser);
                      }}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#087BEB] to-[#FF6500] hover:brightness-110 text-white rounded-lg font-semibold flex items-center shadow-lg shadow-[#087BEB]/10 transition-all duration-200"
                    >
                      <Edit className="h-5 w-5 mr-2" />
                      Edit Member
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Filter Modal */}
          {showFilterModal && (
            <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-2 md:p-4">
              <div className="bg-[#151515] border border-[#087BEB] border-opacity-20 rounded-xl shadow-2xl max-w-3xl w-full max-h-[95vh] md:max-h-[90vh] overflow-y-auto">
                <div className="p-4 md:p-6 border-b border-[#087BEB] border-opacity-20 flex justify-between items-center">
                  <div className="flex items-center space-x-2 md:space-x-3">
                    <div className="bg-[#087BEB] bg-opacity-20 p-1.5 md:p-2 rounded-full">
                      <Filter className="h-5 w-5 md:h-6 md:w-6 text-[#087BEB]" />
                    </div>
                    <h2 className="text-xl md:text-2xl font-bold text-white">Filter Members</h2>
                  </div>
                  <button
                    onClick={() => setShowFilterModal(false)}
                    className="text-gray-400 hover:text-white text-xl md:text-2xl"
                  >
                    <X />
                  </button>
                </div>

                <div className="p-4 md:p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                    {/* Status Filters */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white mb-4">Status</h3>
                      <div className="space-y-3">
                        {Object.keys(statusFilters).map(status => (
                          <label key={status} className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={statusFilters[status]}
                              onChange={() => handleStatusFilterChange(status)}
                              className="form-checkbox h-5 w-5 text-[#087BEB] rounded border-[#087BEB] border-opacity-20 bg-[#111827] focus:ring-[#087BEB] focus:ring-offset-gray-800"
                            />
                            <span className={`text-white ${status === 'Active' ? 'text-green-500' :
                              status === 'InActive' ? 'text-orange-500' :
                                status === 'Expired' ? 'text-red-500' :
                                  ''
                              }`}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Membership Filters */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white mb-4">Membership</h3>
                      <div className="space-y-3">
                        {/* Membership Duration Filters */}
                        {Object.keys(membershipDurationFilters).map(duration => (
                          <label key={duration} className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={membershipDurationFilters[duration]}
                              onChange={() => handleMembershipDurationFilterChange(duration)}
                              className="form-checkbox h-5 w-5 text-[#087BEB] rounded border-[#087BEB] border-opacity-20 bg-[#111827] focus:ring-[#087BEB] focus:ring-offset-gray-800"
                            />
                            <span className="text-white">{duration}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Trainer Filters */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white mb-4">Trainers</h3>
                      <div className="space-y-3 max-h-60 overflow-y-auto">
                        {Object.keys(trainerFilters).map(trainer => (
                          <label key={trainer} className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={trainerFilters[trainer]}
                              onChange={() => handleTrainerFilterChange(trainer)}
                              className="form-checkbox h-5 w-5 text-[#087BEB] rounded border-[#087BEB] border-opacity-20 bg-[#111827] focus:ring-[#087BEB] focus:ring-offset-gray-800"
                            />
                            <span className="text-white">{trainer}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 md:mt-8 flex flex-col sm:flex-row justify-end gap-3 sm:gap-0 sm:space-x-4">
                    <button
                      onClick={clearAllFilters}
                                            className="w-full sm:w-auto px-5 py-2.5 bg-[#111827] text-gray-300 border border-[#334155] rounded-lg hover:border-[#087BEB] hover:text-white hover:bg-[#172235] transition-all duration-200 font-medium"
                    >
                      Clear All
                    </button>
                    <button
                      onClick={() => setShowFilterModal(false)}
                      className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#087BEB] to-[#FF6500] hover:brightness-110 text-white rounded-lg font-semibold shadow-lg shadow-[#087BEB]/10 transition-all duration-200"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Custom Date Range Modal */}
          {showDateModal && (
            <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-2 md:p-4">
              <div className="bg-[#151515] rounded-xl shadow-2xl max-w-md w-full border border-[#087BEB] border-opacity-20">
                <div className="p-4 md:p-6 border-b border-[#087BEB] border-opacity-20 flex justify-between items-center">
                  <div className="flex items-center space-x-2 md:space-x-3">
                    <div className="bg-[#087BEB] bg-opacity-20 p-1.5 md:p-2 rounded-full">
                      <Calendar className="h-5 w-5 md:h-6 md:w-6 text-[#087BEB]" />
                    </div>
                    <h2 className="text-lg md:text-xl font-bold text-white">Filter by Date</h2>
                  </div>
                  <button
                    onClick={() => setShowDateModal(false)}
                    className="text-gray-400 hover:text-white text-xl md:text-2xl"
                  >
                    <X />
                  </button>
                </div>

                <div className="p-4 md:p-6">
                  <div className="space-y-6">
                    {/* Preset date ranges */}
                    <div>
                      <label className="block text-gray-400 text-sm mb-3">Quick Filters</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: 'Today', days: 0 },
                          { label: 'Yesterday', days: 1 },
                          { label: 'Last 7 days', days: 7 },
                          { label: 'Last 30 days', days: 30 },
                          { label: 'Last 90 days', days: 90 },
                          { label: 'This Year', days: 365 }
                        ].map((preset) => {
                          // Calculate date for this preset
                          const today = new Date();
                          const startDate = new Date();

                          if (preset.label === 'Yesterday') {
                            startDate.setDate(today.getDate() - 1);
                            today.setDate(today.getDate() - 1);
                          } else if (preset.label === 'This Year') {
                            startDate.setMonth(0);
                            startDate.setDate(1);
                          } else {
                            startDate.setDate(today.getDate() - preset.days);
                          }

                          const formatDate = (date: Date) => {
                            return date.toISOString().split('T')[0];
                          };

                          return (
                            <button
                              key={preset.label}
                              onClick={() => {
                                setDateRange({
                                  startDate: formatDate(startDate),
                                  endDate: formatDate(today)
                                });
                              }}
                              className="px-3 py-2 text-xs bg-[#111827] text-white rounded-lg hover:bg-[#087BEB] hover:text-black transition-colors"
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-[#2A3038] pt-4">
                      <label className="block text-gray-400 text-sm mb-3">Custom Date Range</label>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-gray-400 text-sm mb-2">Start Date</label>
                          <CustomCalendar
                            value={dateRange.startDate || ''}
                            onChange={(date) => setDateRange(prev => ({ ...prev, startDate: date }))}
                            placeholder="Select start date"
                          />
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-2">End Date</label>
                          <CustomCalendar
                            value={dateRange.endDate || ''}
                            onChange={(date) => setDateRange(prev => ({ ...prev, endDate: date }))}
                            placeholder="Select end date"
                            minDate={dateRange.startDate || undefined}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end space-x-4 mt-6">
                      <button
                        onClick={() => {
                          setDateRange({ startDate: null, endDate: null });
                          setShowDateModal(false);
                        }}
                                              className="px-4 py-2 border border-[#087BEB] border-opacity-20 text-gray-300 rounded-lg hover:bg-[#087BEB] hover:text-black transition-colors duration-200"
                      >
                        Clear
                      </button>
                      <button
                        onClick={() => {
                          if (dateRange.startDate && dateRange.endDate) {
                            // Date filtering logic is now handled in the filteredUsers function
                            setShowDateModal(false);
                          }
                        }}
                        disabled={!dateRange.startDate || !dateRange.endDate}
                        className={`px-4 py-2 rounded-lg transition-colors duration-200 font-medium ${dateRange.startDate && dateRange.endDate
                          ? 'bg-[#087BEB] hover:bg-[#FF6500] transition-colors duration-200 text-white'
                          : 'bg-gray-600 cursor-not-allowed text-gray-400'
                          }`}
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Edit User Modal */}
          {showEditModal && editUser && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#020617]/80 backdrop-blur-md">
              <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#087BEB]/30 bg-[#0F1726] shadow-[0_24px_80px_rgba(0,0,0,0.65)] ring-1 ring-white/[0.04]">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#087BEB]/20 bg-gradient-to-r from-[#111C2E] via-[#121B2B] to-[#1C1720] px-5 py-4 sm:px-6 sm:py-5 backdrop-blur-xl">
                  <div className="flex items-center space-x-2 md:space-x-3">
                    <div className="rounded-xl border border-[#087BEB]/30 bg-gradient-to-br from-[#087BEB]/20 to-[#FF6500]/15 p-2.5 shadow-lg shadow-[#087BEB]/10">
                      <Edit className="h-5 w-5 md:h-6 md:w-6 text-[#00A6FF]" />
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">Edit Member</h2>
                  </div>
                  <button
                    onClick={() => setShowEditModal(false)}
                    className="rounded-lg p-2 text-slate-400 transition-all hover:bg-white/[0.06] hover:text-white"
                  >
                    <X />
                  </button>
                </div>

                <div className="p-5 sm:p-6">
                  {/* Personal Information */}
                  <div className="space-y-6">
                    <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                      <UserIcon className="h-5 w-5 text-[#00A6FF]" />
                      Member Information
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Full Name</label>
                        <input
                          type="text"
                          name="name"
                          value={editUser.name}
                          onChange={(e) => setEditUser({ ...editUser, name: e.target.value })}
                          className="h-11 w-full rounded-xl border border-[#334155] bg-[#0B1220] px-3 py-2 text-sm text-white outline-none transition-all focus:border-[#168BFF] focus:ring-2 focus:ring-[#087BEB]/20"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Email</label>
                        <input
                          type="email"
                          name="email"
                          value={editUser.email}
                          onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
                          className="h-11 w-full rounded-xl border border-[#334155] bg-[#0B1220] px-3 py-2 text-sm text-white outline-none transition-all focus:border-[#168BFF] focus:ring-2 focus:ring-[#087BEB]/20"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Phone</label>
                        <div className="flex">
                          <div className="flex items-center justify-center rounded-l-xl border border-r-0 border-[#334155] bg-[#1B293D] px-3 text-sm font-semibold text-[#9CCBFF]">
                            +91
                          </div>
                          <input
                            type="text"
                            name="phone"
                            value={editUser.phone?.startsWith('+91') ? editUser.phone.substring(3) : editUser.phone || ''}
                            onChange={(e) => {
                              // Only allow digits and limit to 10 characters
                              const digits = e.target.value.replace(/\D/g, '');
                              const limitedDigits = digits.substring(0, 10);
                              // Store just the 10 digits in state (without +91 prefix)
                              setEditUser({ ...editUser, phone: limitedDigits });
                              console.log('Updated phone number:', limitedDigits);
                            }}
                            className="h-11 w-full rounded-r-xl border border-[#334155] bg-[#0B1220] px-3 py-2 text-sm text-white outline-none transition-all focus:border-[#168BFF] focus:ring-2 focus:ring-[#087BEB]/20"
                            maxLength={10}

                          />
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-500">Enter 10 digits (without +91 prefix)</p>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Gender</label>
                        <select
                          name="gender"
                          value={editUser.gender || ''}
                          onChange={(e) => setEditUser({ ...editUser, gender: e.target.value })}
                          className="h-11 w-full rounded-xl border border-[#334155] bg-[#0B1220] px-3 py-2 text-sm text-white outline-none transition-all focus:border-[#168BFF] focus:ring-2 focus:ring-[#087BEB]/20"
                          required
                        >
                          <option value="">Select Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                        {/* Debug info has been removed */}
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Date of Birth</label>
                        <CustomCalendar
                          value={editUser.dob || ''}
                          onChange={(date) => setEditUser({ ...editUser, dob: date })}
                          placeholder="Select date of birth"
                        />
                        <p className="mt-1.5 text-[11px] text-slate-500">Format: DD-MM-YYYY</p>
                        {/* Debug info has been removed */}
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Joined Date</label>
                        <CustomCalendar
                          value={editUser.joinDate || ''}
                          onChange={(date) => setEditUser({ ...editUser, joinDate: date })}
                          placeholder="Select joined date"
                        />
                        <p className="mt-1.5 text-[11px] text-slate-500">Format: DD-MM-YYYY</p>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Status</label>
                        <select
                          name="status"
                          value={editUser.status || ''}
                          onChange={(e) => {
                            let newStatus = e.target.value;

                            // Check if plan has expired and warn user if they try to set to Active
                            if (newStatus === 'Active' && editUser.planExpiry && editUser.planExpiry !== 'N/A') {
                              try {
                                const currentDate = new Date();
                                const expiryDate = new Date(editUser.planExpiry);
                                currentDate.setHours(0, 0, 0, 0);
                                expiryDate.setHours(0, 0, 0, 0);

                                if (currentDate > expiryDate) {
                                  // Plan has expired, warn user but allow the change
                                  setToastMessage('Warning: This member\'s plan expired on ' + editUser.planExpiry + '. The status will automatically change to "Expired" when data refreshes.');
                                  setToastType('info');
                                  setShowToast(true);
                                }
                              } catch (error) {
                                console.warn('Could not parse expiry date for status check:', editUser.planExpiry);
                              }
                            }

                            setEditUser({ ...editUser, status: newStatus });
                            console.log('Status changed to:', newStatus);
                          }}
                          className="h-11 w-full rounded-xl border border-[#334155] bg-[#0B1220] px-3 py-2 text-sm text-white outline-none transition-all focus:border-[#168BFF] focus:ring-2 focus:ring-[#087BEB]/20"
                        >
                          <option value="Active">Active</option>
                          <option value="InActive">InActive</option>
                        </select>
                        {/* Current status: */}
                        <p className="mt-1.5 text-[11px] text-slate-500">Current status: {editUser.status || 'Not set'}</p>
                      </div>

                      {/* Trainer dropdown removed as requested */}
                    </div>
                  </div>

                  <div className="sticky bottom-0 mt-7 flex flex-col-reverse gap-3 border-t border-white/[0.06] bg-[#0F1726] pt-5 sm:flex-row sm:justify-end">
                    <button
                      onClick={() => setShowEditModal(false)}
                                            className="w-full rounded-xl border border-[#334155] bg-[#111C2E] px-5 py-2.5 font-semibold text-slate-300 transition-all hover:border-[#087BEB]/60 hover:bg-[#17253B] hover:text-white sm:w-auto"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleEditSave}
                      disabled={isSavingEdit}
                      className={`w-full sm:w-auto px-5 py-2.5 rounded-lg transition-all duration-200 flex items-center justify-center space-x-2 font-semibold shadow-lg
                    ${isSavingEdit
                          ? 'bg-gradient-to-r from-[#087BEB]/60 to-[#FF6500]/60 text-white cursor-not-allowed opacity-70'
                          : 'bg-gradient-to-r from-[#087BEB] to-[#FF6500] hover:brightness-110 hover:-translate-y-0.5 text-white shadow-[#087BEB]/10'}`}
                    >
                      {isSavingEdit ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-black"></div>
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="h-5 w-5" />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Invoice Preview Modal */}
          {showInvoiceModal && invoiceData && (
            <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-gray-300 flex justify-between items-center bg-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="bg-[#087BEB] p-2 rounded-full">
                      <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800">Membership Invoice</h2>
                  </div>
                  <button
                    onClick={() => setShowInvoiceModal(false)}
                    className="text-gray-600 hover:text-gray-800 text-2xl"
                  >
                    <X />
                  </button>
                </div>

                <div className="p-8">
                  {/* Invoice Header */}
                  <div className="flex justify-between items-start mb-10">
                    <div>
                      <h1 className="text-3xl font-bold text-gray-800">Future Fitness</h1>
                      <p className="text-gray-600 mt-1">Your Path to a Healthier Tomorrow</p>
                      <p className="text-gray-600 mt-4">{invoiceData.branch} Branch</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-semibold text-gray-800">INVOICE</p>
                      <p className="text-gray-600 mt-1">#{invoiceData.invoiceNumber}</p>
                      <p className="text-gray-600 mt-1">Date: {invoiceData.date}</p>
                    </div>
                  </div>

                  {/* Member Information */}
                  <div className="bg-gray-100 p-6 rounded-lg mb-8">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Member Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                      <div>
                        <p className="text-sm text-gray-500">Name</p>
                        <p className="text-gray-800 font-medium">{invoiceData.memberName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="text-gray-800">{invoiceData.email}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Phone</p>
                        <p className="text-gray-800">{invoiceData.phone}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Gender</p>
                        <p className="text-gray-800">{invoiceData.gender}</p>
                      </div>
                    </div>
                  </div>

                  {/* Membership Details */}
                  <div className="mb-8">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Membership Details</h3>
                    <div className="overflow-hidden border border-gray-200 rounded-lg">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          <tr>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800">Membership Plan</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{invoiceData.membershipPlan}</td>
                          </tr>
                          <tr>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800">Assigned Trainer</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{invoiceData.trainer || 'N/A'}</td>
                          </tr>
                          <tr>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800">Start Date</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{invoiceData.startDate}</td>
                          </tr>
                          <tr>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800">End Date</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{invoiceData.endDate}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Payment Information */}
                  <div className="mb-8">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Information</h3>
                    <div className="bg-gray-100 p-6 rounded-lg">
                      <div className="flex justify-between mb-4">
                        <span className="text-gray-600">Total Amount:</span>
                        <span className="text-gray-800 font-semibold">₹{invoiceData.totalAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between mb-4">
                        <span className="text-gray-600">Payment Method:</span>
                        <span className="text-gray-800">{invoiceData.paymentMethod || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between mb-4">
                        <span className="text-gray-600">Paid Amount:</span>
                        <span className="text-green-600 font-semibold">₹{invoiceData.paidAmount.toLocaleString()}</span>
                      </div>
                      {invoiceData.remainingAmount > 0 && (
                        <div className="flex justify-between pt-4 border-t border-gray-300">
                          <span className="text-gray-600 font-medium">Remaining Amount:</span>
                          <span className="text-red-600 font-semibold">₹{invoiceData.remainingAmount.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Print/Download Buttons */}
                  <div className="mt-10 flex justify-end space-x-4">
                    <button
                      onClick={() => window.print()}
                      className="px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg transition-colors duration-200 font-medium flex items-center"
                    >
                      <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                      </svg>
                      Print Invoice
                    </button>
                    <button
                      onClick={() => setShowInvoiceModal(false)}
                      className="px-6 py-3 bg-[#087BEB] hover:bg-[#FF8A00] text-white rounded-lg transition-colors duration-200 font-medium"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Add Existing Member Modal */}
          {showAddExistingModal && (
            <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-2 md:p-4">
              <div className="bg-[#151515] border border-[#087BEB] border-opacity-20 rounded-xl shadow-2xl max-w-3xl w-full max-h-[95vh] md:max-h-[90vh] overflow-y-auto">
                <div className="p-4 md:p-6 border-b border-[#087BEB] border-opacity-20 flex justify-between items-center">
                  <div className="flex items-center space-x-2 md:space-x-3">
                    <div className="bg-[#087BEB] bg-opacity-20 p-1.5 md:p-2 rounded-full">
                      <Plus className="h-5 w-5 md:h-6 md:w-6 text-[#087BEB]" />
                    </div>
                    <h2 className="text-xl md:text-2xl font-bold text-white">Add Existing Member</h2>
                  </div>
                  <button
                    onClick={handleCloseExistingMemberModal}
                    className="text-gray-400 hover:text-white text-xl md:text-2xl"
                  >
                    <X />
                  </button>
                </div>

                <div className="p-4 md:p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    {/* Member Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">Member Information</h3>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Full Name*</label>
                          <input
                            type="text"
                            name="name"
                            value={existingMember.name}
                            onChange={handleExistingMemberInputChange}
                            className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                            placeholder="Enter member's full name"
                            required
                          />
                          {existingMemberErrors.name && (
                            <p className="text-red-500 text-xs mt-1">{existingMemberErrors.name}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Father Name</label>
                          <input
                            type="text"
                            name="fatherName"
                            value={existingMember.fatherName}
                            onChange={handleExistingMemberInputChange}
                            className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                            placeholder="Enter father's name (optional)"
                          />
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Email</label>
                          <input
                            type="email"
                            name="email"
                            value={existingMember.email}
                            onChange={(e) => {
                              const emailValue = e.target.value;
                              setExistingMember((prev: ExistingMemberType) => ({ ...prev, email: emailValue }));

                              // Real-time email validation
                              if (emailValue.trim() !== '') {
                                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                                if (!emailRegex.test(emailValue)) {
                                  setValidationErrors(prev => ({ ...prev, email: 'Please enter a valid email address' }));
                                } else {
                                  setValidationErrors(prev => {
                                    const newErrors = { ...prev };
                                    delete newErrors.email;
                                    return newErrors;
                                  });
                                }
                              } else {
                                // Clear error if field is empty (since it's optional)
                                setValidationErrors(prev => {
                                  const newErrors = { ...prev };
                                  delete newErrors.email;
                                  return newErrors;
                                });
                              }
                            }}
                            className={`w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.email ? 'ring-1 ring-red-500' : 'focus:ring-[#087BEB]'
                              } border-none`}
                            placeholder="Enter email address (optional)"
                          />
                          {validationErrors.email && (
                            <p className="text-red-500 text-xs mt-1">{validationErrors.email}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Phone</label>
                          <div className="flex">
                            <div className="flex items-center justify-center bg-gray-700 text-white px-3 rounded-l-lg">
                              +91
                            </div>
                            <input
                              type="text"
                              name="phone"
                              value={existingMember.phone}
                              onChange={(e) => {
                                // Only allow digits and limit to 10 characters
                                const digits = e.target.value.replace(/\D/g, '');
                                const limitedDigits = digits.substring(0, 10);
                                setExistingMember((prev: ExistingMemberType) => ({ ...prev, phone: limitedDigits }));
                              }}
                              className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-r-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                              placeholder="10-digit mobile number"
                              maxLength={10}
                            />
                          </div>
                          {existingMemberErrors.phone && (
                            <p className="text-red-500 text-xs mt-1">{existingMemberErrors.phone}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">Enter 10 digits (without +91 prefix)</p>
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Gender*</label>
                          <select
                            name="gender"
                            value={existingMember.gender}
                            onChange={handleExistingMemberInputChange}
                            className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                            required
                          >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                          {existingMemberErrors.gender && (
                            <p className="text-red-500 text-xs mt-1">{existingMemberErrors.gender}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Date of Birth</label>
                          <CustomCalendar
                            value={existingMember.dob}
                            onChange={(date) => handleExistingMemberInputChange({ target: { name: 'dob', value: date } } as any)}
                            placeholder="Select date of birth"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Membership Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">Membership Information</h3>

                      <div className="space-y-4">
                        {/* Branch - Only show when multiple branches available */}
                        {branches.length > 1 && (
                          <div>
                            <label className="block text-gray-400 text-sm mb-1">Branch*</label>
                            <select
                              name="branch"
                              value={existingMember.branch}
                              onChange={handleExistingMemberInputChange}
                              className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                              required
                            >
                              <option value="">Select Branch</option>
                              {branches.map(branch => (
                                <option key={branch.id} value={branch.name}>{branch.name}</option>
                              ))}
                            </select>
                            {existingMemberErrors.branch && (
                              <p className="text-red-500 text-xs mt-1">{existingMemberErrors.branch}</p>
                            )}
                            {isLoadingBranches && (
                              <p className="text-xs text-[#087BEB] mt-1">Loading branches...</p>
                            )}
                          </div>
                        )}

                        <div>
                          <div className="flex justify-between items-center">
                            <label className="block text-gray-400 text-sm mb-1">Membership Plan*</label>
                            {existingMember.membershipPrice > 0 && (
                              <span className="text-green-400 text-sm font-medium mb-1 bg-green-400 bg-opacity-10 px-2 py-0.5 rounded">
                                ₹{existingMember.membershipPrice.toLocaleString()}
                              </span>
                            )}
                          </div>
                          <select
                            name="subscriptionId"
                            value={existingMember.subscriptionId || ''}
                            onChange={handleExistingMemberInputChange}
                            className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                            required
                            disabled={!existingMember.branch || isLoadingSubscriptions}
                          >
                            <option value="">Select Membership Plan</option>
                            {subscriptions.filter(sub => sub.isActive).map(subscription => (
                              <option key={subscription.id} value={subscription.id}>
                                {subscription.planType} (₹{subscription.finalPrice.toLocaleString()})
                              </option>
                            ))}
                          </select>
                          {existingMemberErrors.subscriptionId && (
                            <p className="text-red-500 text-xs mt-1">{existingMemberErrors.subscriptionId}</p>
                          )}
                          {isLoadingSubscriptions && (
                            <p className="text-xs text-[#087BEB] mt-1">Loading membership plans...</p>
                          )}
                          {!existingMember.branch && (
                            <p className="text-xs text-gray-500 mt-1">Select a branch to view available plans</p>
                          )}
                        </div>

                        {/* Discount and Trainer in same row */}
                        <div className="grid grid-cols-2 gap-4">
                          {/* Discount Field */}
                          <div>
                            <div className="flex justify-between items-center">
                              <label className="block text-gray-400 text-sm mb-1">Discount (₹)</label>
                              {existingMember.membershipPrice > 0 && existingMember.discount && parseFloat(String(existingMember.discount)) > 0 && (
                                <span className="text-yellow-400 text-xs font-medium mb-1 bg-yellow-400 bg-opacity-10 px-2 py-0.5 rounded">
                                  Final: ₹{(existingMember.membershipPrice - parseFloat(String(existingMember.discount))).toLocaleString()}
                                </span>
                              )}
                            </div>
                            <input
                              type="number"
                              name="discount"
                              value={existingMember.discount || ''}
                              onChange={handleExistingMemberInputChange}
                              min="0"
                              max={existingMember.membershipPrice || 999999}
                              step="0.01"
                              disabled={!existingMember.subscriptionId}
                              className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827] disabled:opacity-50 disabled:cursor-not-allowed"
                              placeholder="0"
                            />
                            {existingMemberErrors.discount && (
                              <p className="text-red-500 text-xs mt-1">{existingMemberErrors.discount}</p>
                            )}
                            {existingMember.membershipPrice > 0 && (
                              <p className="text-xs text-gray-500 mt-1">
                                Max discount: ₹{existingMember.membershipPrice.toLocaleString()}
                              </p>
                            )}
                          </div>

                          {/* Trainer */}
                          <div>
                            <label className="block text-gray-400 text-sm mb-1">Trainer (Optional)</label>
                            <select
                              name="trainer"
                              value={existingMember.trainerId || ''}
                              onChange={handleExistingMemberInputChange}
                              className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                              disabled={!existingMember.branch || isLoadingTrainers}
                            >
                              <option value="">No Trainer</option>
                              {trainers.map(trainer => (
                                <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
                              ))}
                            </select>
                            {isLoadingTrainers && (
                              <p className="text-xs text-[#087BEB] mt-1">Loading trainers...</p>
                            )}
                          </div>
                        </div>


                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Payment Method*</label>
                          <select
                            name="paymentMethod"
                            value={existingMember.paymentMethod}
                            onChange={handleExistingMemberInputChange}
                            className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                            required
                          >
                            <option value="Cash">Cash</option>
                            <option value="Card">Card</option>
                            <option value="UPI">UPI</option>
                            <option value="Multiple">Multiple</option>
                          </select>
                          {existingMemberErrors.paymentMethod && (
                            <p className="text-red-500 text-xs mt-1">{existingMemberErrors.paymentMethod}</p>
                          )}
                        </div>

                        {/* Multiple Payment Methods Section */}
                        {existingMember.paymentMethod === 'Multiple' && (
                          <div className="space-y-4 p-4 bg-[#111827] bg-opacity-20 border border-[#087BEB] border-opacity-30 rounded-lg p-4 transition-all hover:bg-opacity-30">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-sm font-semibold text-[#087BEB] font-semibold uppercase tracking-wide">Payment Methods</span>
                            </div>

                            {existingMember.paymentMethods.map((method, index) => (
                              <div key={index} className="space-y-2 p-3 bg-[#1B2430] rounded-lg">
                                <label className="block text-gray-400 text-xs mb-1">Method {index + 1}</label>
                                <select
                                  value={method.paymentMethod}
                                  onChange={(e) => {
                                    const updatedMethods = [...existingMember.paymentMethods];
                                    updatedMethods[index].paymentMethod = e.target.value;
                                    setExistingMember({ ...existingMember, paymentMethods: updatedMethods });
                                  }}
                                  className="w-full h-10 bg-[#111827] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-20"
                                >
                                  <option value="">Select Method</option>
                                  <option value="Cash">Cash</option>
                                  <option value="UPI">UPI</option>
                                  <option value="Card">Card</option>
                                </select>

                                <div>
                                  <label className="block text-gray-400 text-xs mb-1">Amount</label>
                                  <input
                                    type="number"
                                    value={method.amount}
                                    onChange={(e) => {
                                      const updatedMethods = [...existingMember.paymentMethods];
                                      updatedMethods[index].amount = e.target.value;
                                      setExistingMember({ ...existingMember, paymentMethods: updatedMethods });

                                      // Calculate total from all methods
                                      const total = updatedMethods.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
                                      const finalAmount = existingMember.membershipPrice - (parseFloat(String(existingMember.discount)) || 0);
                                      const remaining = Math.max(0, finalAmount - total);

                                      setExistingMember(prev => ({
                                        ...prev,
                                        paymentMethods: updatedMethods,
                                        amountReceived: total.toString(),
                                        remainingAmount: remaining
                                      }));
                                    }}
                                    min="0"
                                    step="0.01"
                                    className="w-full h-10 bg-[#111827] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-20"
                                    placeholder="Enter amount"
                                  />
                                </div>
                              </div>
                            ))}

                            {existingMember.membershipPrice > 0 && existingMember.paymentMethods.some(m => m.amount) && (
                              <div className="p-3 bg-purple-500/10 rounded-lg border border-purple-500/30">
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-400">Total Amount:</span>
                                  <span className="text-green-400 font-semibold">
                                    ₹{existingMember.paymentMethods.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0).toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Single Payment Method - Amount Received */}
                        {existingMember.paymentMethod && existingMember.paymentMethod !== 'Multiple' && (
                          <div>
                            <div className="flex justify-between items-center">
                              <label className="block text-gray-400 text-sm mb-1">Amount Received*</label>
                              {existingMember.membershipPrice > 0 && (
                                <span className="text-green-400 text-xs mb-1">
                                  Max: ₹{(existingMember.membershipPrice - (parseFloat(String(existingMember.discount)) || 0)).toLocaleString()}
                                </span>
                              )}
                            </div>
                            <input
                              type="number"
                              name="amountReceived"
                              value={existingMember.amountReceived}
                              onChange={handleExistingMemberInputChange}
                              className="w-full bg-[#1B2430] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-30 bg-[#111827]"
                              placeholder="Enter amount received"
                              required
                              min="1"
                              step="0.01"
                            />
                            {existingMember.remainingAmount > 0 && (
                              <p className="text-yellow-400 text-xs mt-1">
                                Remaining: ₹{existingMember.remainingAmount.toLocaleString()}
                              </p>
                            )}
                            {existingMemberErrors.amountReceived && (
                              <p className="text-red-500 text-xs mt-1">{existingMemberErrors.amountReceived}</p>
                            )}
                            {!existingMember.subscriptionId && (
                              <p className="text-xs text-gray-500 mt-1">Select a membership plan first</p>
                            )}

                            {/* Due Date Picker - Only show when there's a remaining amount */}
                            {existingMember.remainingAmount > 0 && (
                              <div className="mt-4">
                                <label className="block text-gray-400 text-sm mb-1">Due Date</label>
                                <div className="relative" ref={datePickerRef}>
                                  <input
                                    type="text"
                                    value={existingMember.dueDate ? new Date(existingMember.dueDate).toLocaleDateString() : ''}
                                    readOnly
                                    className="w-full px-5 py-4 pl-12 bg-[#111827] border-2 border-[#087BEB] border-opacity-20 hover:border-opacity-40 text-gray-200 font-medium rounded-xl focus:ring-2 focus:ring-[#087BEB] focus:border-[#087BEB] transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer"
                                    placeholder="Select due date"
                                    onClick={() => setShowDatePicker(!showDatePicker)}
                                  />
                                  <div className="absolute left-4 top-0 h-full flex items-center pointer-events-none">
                                    <Calendar className="h-5 w-5 text-[#087BEB]" />
                                  </div>

                                  {/* Custom Calendar Dropdown */}
                                  {showDatePicker && (
                                    <div className="absolute z-50 bottom-full mb-1 w-full bg-[#111827] rounded-lg shadow-lg border border-[#087BEB] border-opacity-20 p-3">
                                      <div className="flex justify-between items-center mb-2">
                                        <button
                                          type="button"
                                          className="text-gray-400 hover:text-white"
                                          onClick={() => {
                                            // Calculate previous month
                                            const currentDate = existingMember.dueDate ? new Date(existingMember.dueDate) : new Date();
                                            currentDate.setMonth(currentDate.getMonth() - 1);

                                            const year = currentDate.getFullYear();
                                            const month = String(currentDate.getMonth() + 1).padStart(2, '0');
                                            const dayOfMonth = String(currentDate.getDate()).padStart(2, '0');
                                            const formattedDate = `${year}-${month}-${dayOfMonth}`;

                                            setExistingMember(prev => ({
                                              ...prev,
                                              dueDate: formattedDate
                                            }));
                                          }}
                                        >
                                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                          </svg>
                                        </button>
                                        <div className="text-white font-medium">
                                          {existingMember.dueDate ?
                                            new Date(existingMember.dueDate).toLocaleString('default', { month: 'long', year: 'numeric' }) :
                                            new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
                                        </div>
                                        <button
                                          type="button"
                                          className="text-gray-400 hover:text-white"
                                          onClick={() => {
                                            // Calculate next month
                                            const currentDate = existingMember.dueDate ? new Date(existingMember.dueDate) : new Date();
                                            currentDate.setMonth(currentDate.getMonth() + 1);

                                            const year = currentDate.getFullYear();
                                            const month = String(currentDate.getMonth() + 1).padStart(2, '0');
                                            const dayOfMonth = String(currentDate.getDate()).padStart(2, '0');
                                            const formattedDate = `${year}-${month}-${dayOfMonth}`;

                                            setExistingMember(prev => ({
                                              ...prev,
                                              dueDate: formattedDate
                                            }));
                                          }}
                                        >
                                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                          </svg>
                                        </button>
                                      </div>

                                      {/* Days of Week Header */}
                                      <div className="grid grid-cols-7 gap-1 mb-1">
                                        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                                          <div key={day} className="text-center text-xs text-gray-500 font-medium py-1">
                                            {day}
                                          </div>
                                        ))}
                                      </div>

                                      {/* Calendar Days */}
                                      <div className="grid grid-cols-7 gap-1">
                                        {getDaysInMonth(existingMember.dueDate).map((day, index) => (
                                          <button
                                            key={index}
                                            type="button"
                                            disabled={day.disabled}
                                            className={`
                                        py-1 text-sm rounded-md
                                        ${day.disabled ? 'text-gray-600 cursor-not-allowed' : 'text-white cursor-pointer hover:bg-[#353c45]'} 
                                        ${day.isToday ? 'border border-[#087BEB] text-[#087BEB]' : ''} 
                                        ${day.isSelected ? 'bg-[#087BEB] text-white' : ''}
                                      `}
                                            onClick={() => {
                                              if (!day.disabled) {
                                                const selectedDate = new Date(day.date);
                                                // Use UTC date to avoid timezone issues
                                                const year = selectedDate.getFullYear();
                                                const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                                                const dayOfMonth = String(selectedDate.getDate()).padStart(2, '0');
                                                const formattedDate = `${year}-${month}-${dayOfMonth}`;

                                                setExistingMember(prev => ({
                                                  ...prev,
                                                  dueDate: formattedDate
                                                }));
                                                setShowDatePicker(false);
                                              }
                                            }}
                                          >
                                            {day.day > 0 ? day.day : ''}
                                          </button>
                                        ))}
                                      </div>

                                      {/* Today button */}
                                      <div className="mt-2 flex justify-between">
                                        <button
                                          type="button"
                                          className="text-sm text-[#087BEB] hover:text-white"
                                          onClick={() => {
                                            const today = new Date();
                                            const year = today.getFullYear();
                                            const month = String(today.getMonth() + 1).padStart(2, '0');
                                            const dayOfMonth = String(today.getDate()).padStart(2, '0');
                                            const formattedDate = `${year}-${month}-${dayOfMonth}`;

                                            setExistingMember(prev => ({
                                              ...prev,
                                              dueDate: formattedDate
                                            }));
                                            setShowDatePicker(false);
                                          }}
                                        >
                                          Today
                                        </button>
                                        <button
                                          type="button"
                                          className="text-sm text-gray-400 hover:text-white"
                                          onClick={() => setShowDatePicker(false)}
                                        >
                                          Close
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                                {existingMemberErrors.dueDate && (
                                  <p className="text-red-500 text-xs mt-1">{existingMemberErrors.dueDate}</p>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Payment Date*</label>
                          <CustomCalendar
                            value={existingMember.paymentDate}
                            onChange={(date) => handleExistingMemberInputChange({ target: { name: 'paymentDate', value: date } } as any)}
                            placeholder="Select payment date"
                          />
                          {existingMemberErrors.paymentDate && (
                            <p className="text-red-500 text-xs mt-1">{existingMemberErrors.paymentDate}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-gray-400 text-sm mb-1">Starting At*</label>
                          <CustomCalendar
                            value={existingMember.joinedAt}
                            onChange={(date) => handleExistingMemberInputChange({ target: { name: 'joinedAt', value: date } } as any)}
                            placeholder="Select membership start date"
                          />
                          {existingMemberErrors.joinedAt && (
                            <p className="text-red-500 text-xs mt-1">{existingMemberErrors.joinedAt}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">Plan expiry will be calculated from this date</p>
                        </div>


                      </div>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="mt-8 flex justify-end space-x-4">
                    <button
                      onClick={handleCloseExistingMemberModal}
                                            className="px-5 py-2.5 bg-[#111827] text-gray-300 border border-[#334155] rounded-lg hover:border-[#087BEB] hover:text-white hover:bg-[#172235] transition-all duration-200 font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleAddExistingMember}
                      disabled={isSavingExistingMember}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#087BEB] to-[#FF6500] hover:brightness-110 text-white rounded-lg font-semibold flex items-center shadow-lg shadow-[#087BEB]/10 transition-all duration-200"
                    >
                      {isSavingExistingMember ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-black mr-2"></div>
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="h-5 w-5 mr-2" />
                          <span>Add Member</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Toast Notification */}
          <Toast
            message={toastMessage}
            type={toastType}
            isVisible={showToast}
            onClose={() => setShowToast(false)}
          />

          {/* Membership Timeline Modal */}
          <MembershipTimelineModal
            isOpen={showTimelineModal}
            onClose={() => setShowTimelineModal(false)}
            data={membershipTimelineData}
            isLoading={isLoadingTimeline}
          />
        </>
      )}
    </div>
  );
};

export default GymUsers;
