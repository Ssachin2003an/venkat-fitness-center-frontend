import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Users, UserCheck, IndianRupee, AlertTriangle, TrendingUp, UserRoundX, Plus, X, UserIcon, CreditCard, User, Award, Calendar, Save, Cake, Edit, Search, MapPin } from 'lucide-react';
import { fetchBranches as apiFetchBranches, fetchSubscriptionsByBranch, fetchTrainersByBranch, registerMember as apiRegisterMember, fetchDashboardStats, fetchDashboardSummary, registerStaff, buildApiUrl, createFetchOptions, fetchCurrentMonthBirthdays } from '../utils/apiConfig';
import Toast from './ui/Toast';
import CustomCalendar from './ui/CustomCalendar';
import Activities from './Activities';
import ExpiringMembers from './ExpiringMembers';
import InactiveMembers from './InactiveMembers';
import ExpiringMembersStats from './ExpiringMembersStats';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement
} from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';

// Helper function to format time from API timestamp
export const formatTimeAgo = (timestamp: string) => {
  const now = new Date();
  const createdAt = new Date(timestamp);
  const diffInMinutes = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60));

  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;

  return createdAt.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Helper function to get days in month for calendar
const getDaysInMonth = (selectedDate?: string) => {
  const today = new Date();
  const currentDate = selectedDate ? new Date(selectedDate) : today;
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const startDate = new Date(firstDayOfMonth);
  startDate.setDate(startDate.getDate() - firstDayOfMonth.getDay());

  const days = [];

  // Generate 42 days (6 weeks)
  for (let i = 0; i < 42; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);

    const isCurrentMonth = date.getMonth() === month;
    const isToday = date.toDateString() === today.toDateString();
    const isSelected = selectedDate && date.toDateString() === new Date(selectedDate).toDateString();

    days.push({
      date: date.getTime(),
      day: isCurrentMonth ? date.getDate() : 0,
      isCurrentMonth,
      isToday,
      isSelected,
      disabled: !isCurrentMonth
    });
  }

  return days;
};

interface DashboardProps {
  selectedBranch: string;
  onAccessDeniedChange?: (isAccessDenied: boolean) => void;
  onSingleBranchDetected?: (branchName: string) => void;
  onDashboardBranchCountChange?: (hasSingleBranch: boolean) => void;
  onEnquiryToMember?: (enquiryData: {
    name: string;
    phone: string;
    email: string;
    branchId: number;
    branchName: string;
    subscriptionId: number;
  }) => void;
}

// Register the required Chart.js components
ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement
);

const Dashboard: React.FC<DashboardProps> = ({ selectedBranch, onAccessDeniedChange, onSingleBranchDetected, onDashboardBranchCountChange, onEnquiryToMember }) => {
  // Initial loading state for skeleton loader
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const initialLoadStartTime = useRef<number>(Date.now());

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

  // Full Page Skeleton Loader Component with Shimmer Effect
  const SkeletonLoader = () => (
    <div className="space-y-6 bg-[#080D18] p-6 rounded-lg animate-pulse">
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
            background: linear-gradient(90deg, #1B2638 25%, #243449 50%, #1B2638 75%);
            background-size: 200% 100%;
            animation: shimmer 2.5s infinite ease-in-out;
          }
        `}
      </style>

      {/* Branch Title Skeleton */}
      <div className="mb-4">
        <div className="shimmer h-7 w-48 rounded"></div>
      </div>

      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-[#111827] rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="shimmer h-12 w-12 rounded-lg"></div>
            </div>
            <div className="shimmer h-8 w-24 rounded mb-2"></div>
            <div className="shimmer h-4 w-32 rounded"></div>
          </div>
        ))}
      </div>

      {/* Charts and Quick Actions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Member Growth Chart Skeleton */}
        <div className="lg:col-span-5 bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="shimmer h-6 w-36 rounded"></div>
            <div className="shimmer h-5 w-5 rounded"></div>
          </div>
          <div className="h-52 flex items-end justify-between gap-2">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="shimmer flex-1 rounded" style={{ height: `${Math.random() * 70 + 30}%` }}></div>
            ))}
          </div>
          <div className="mt-20 grid grid-cols-2 gap-4 pt-4 border-t border-gray-600">
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="shimmer h-4 w-24 rounded mb-2"></div>
              <div className="shimmer h-6 w-16 rounded"></div>
            </div>
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="shimmer h-4 w-28 rounded mb-2"></div>
              <div className="shimmer h-6 w-16 rounded"></div>
            </div>
          </div>
        </div>

        {/* Quick Actions Skeleton */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-4 h-fit">
            <div className="shimmer h-6 w-32 rounded mb-4"></div>
            <div className="flex flex-col gap-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="shimmer h-12 w-full rounded-lg"></div>
              ))}
            </div>
          </div>
          {/* Birthday Card Skeleton */}
          <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-4 h-fit">
            <div className="flex items-center space-x-2 mb-4">
              <div className="shimmer h-8 w-8 rounded-lg"></div>
              <div>
                <div className="shimmer h-4 w-20 rounded mb-1"></div>
                <div className="shimmer h-3 w-16 rounded"></div>
              </div>
            </div>
            <div className="shimmer h-24 w-full rounded-lg"></div>
          </div>
        </div>

        {/* Recent Activities Skeleton */}
        <div className="lg:col-span-4 bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="shimmer h-6 w-36 rounded"></div>
            <div className="shimmer h-8 w-20 rounded"></div>
          </div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-gray-800/50 rounded-lg">
                <div className="shimmer h-8 w-8 rounded-full flex-shrink-0"></div>
                <div className="flex-1 space-y-2">
                  <div className="shimmer h-4 w-full rounded"></div>
                  <div className="shimmer h-3 w-24 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Revenue and Charts Row Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue Summary Skeleton */}
        <div className="lg:col-span-8 bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="shimmer h-6 w-40 rounded"></div>
            <div className="shimmer h-5 w-5 rounded"></div>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-gray-800 rounded-lg p-4">
                <div className="shimmer h-4 w-24 rounded mb-2"></div>
                <div className="shimmer h-8 w-28 rounded"></div>
              </div>
            ))}
          </div>
          <div className="shimmer h-4 w-full rounded-full"></div>
        </div>

        {/* Doughnut Chart Skeleton */}
        <div className="lg:col-span-4 bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
          <div className="shimmer h-6 w-36 rounded mb-4"></div>
          <div className="flex items-center justify-center">
            <div className="shimmer h-48 w-48 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );

  // State for Add New Member Modal
  const [showAddModal, setShowAddModal] = useState(false);

  // State for Create Class Modal
  const [showCreateClassModal, setShowCreateClassModal] = useState(false);

  // State for Add Staff Modal
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [isSavingStaff, setIsSavingStaff] = useState(false);

  // State for Enquiry Modal
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState({
    name: '',
    branchId: 0,
    phone: '',
    email: '',
    planId: 0,
    followedUpDate: '',
    remarks: ''
  });
  const [enquirySubscriptions, setEnquirySubscriptions] = useState<{ id: number, planType: string, finalPrice: number, isActive: boolean }[]>([]);
  const [isLoadingEnquirySubscriptions, setIsLoadingEnquirySubscriptions] = useState(false);

  // State for Enquiry Status Modal
  const [showEnquiryStatusModal, setShowEnquiryStatusModal] = useState(false);
  const [isLoadingEnquiries, setIsLoadingEnquiries] = useState(false);
  const [enquiryList, setEnquiryList] = useState<{
    id: number;
    name: string;
    phone: string;
    email: string;
    branchId: number;
    branchName: string;
    subscriptionId: number;
    planName: string;
    staffName: string;
    remarks: string;
    status: 'enquired' | 'interested' | 'not_interested' | 'registered';
    followedUpDate: string;
    createdAt: string;
    updatedAt: string;
    history?: {
      id: number;
      actionType: string;
      email: string;
      followedUpDate: string;
      phoneNumber: string;
      remarks: string;
      status: string;
      branchName: string;
      modifiedByUserName: string;
      subscriptionName: string;
      transactionDate: string;
    }[];
  }[]>([]);
  const [editingEnquiryId, setEditingEnquiryId] = useState<number | null>(null);
  const [editingEnquiryName, setEditingEnquiryName] = useState<string>('');
  const [editingEnquiryPhone, setEditingEnquiryPhone] = useState<string>('');
  const [editingEnquiryEmail, setEditingEnquiryEmail] = useState<string>('');
  const [editingEnquiryBranchId, setEditingEnquiryBranchId] = useState<number>(0);
  const [editingEnquirySubscriptionId, setEditingEnquirySubscriptionId] = useState<number>(0);
  const [editingEnquiryRemarks, setEditingEnquiryRemarks] = useState<string>('');
  const [editingEnquiryStatus, setEditingEnquiryStatus] = useState<'enquired' | 'interested' | 'not_interested' | 'registered'>('enquired');
  const [editingEnquiryFollowedUpDate, setEditingEnquiryFollowedUpDate] = useState<string>('');
  const [editingEnquirySubscriptions, setEditingEnquirySubscriptions] = useState<{ id: number, planType: string, finalPrice: number, isActive: boolean }[]>([]);
  const [isLoadingEditingSubscriptions, setIsLoadingEditingSubscriptions] = useState(false);
  const [viewingRemarksEnquiry, setViewingRemarksEnquiry] = useState<{ id: number; name: string; remarks: string } | null>(null);
  const [showEditEnquiryModal, setShowEditEnquiryModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentEnquiryPage, setCurrentEnquiryPage] = useState(1);
  const [selectedEnquiryFilter, setSelectedEnquiryFilter] = useState<'all' | 'enquired' | 'interested' | 'registered' | 'missed' | null>(null);
  const [viewingHistoryEnquiry, setViewingHistoryEnquiry] = useState<{
    id: number;
    name: string;
    history: {
      id: number;
      actionType: string;
      email: string;
      followedUpDate: string;
      phoneNumber: string;
      remarks: string;
      status: string;
      branchName: string;
      modifiedByUserName: string;
      subscriptionName: string;
      transactionDate: string;
    }[];
  } | null>(null);
  const itemsPerPage = 10;

  // State for Enquiry Reports Modal
  const [showEnquiryReportsModal, setShowEnquiryReportsModal] = useState(false);
  const [isLoadingEnquiryReports, setIsLoadingEnquiryReports] = useState(false);
  const [enquiryReportsStats, setEnquiryReportsStats] = useState({
    totalEnquired: 0,
    enquiredThisMonth: 0,
    totalInterested: 0,
    registeredSuccessfully: 0
  });
  const [upcomingFollowups, setUpcomingFollowups] = useState<{
    date: string;
    name: string;
    phone: string;
    notes: string;
  }[]>([]);
  const [followupsPage, setFollowupsPage] = useState(0);
  const followupsPerPage = 5;

  // State for Expiring Members Modal
  const [showExpiringMembersModal, setShowExpiringMembersModal] = useState(false);
  const [showInactiveMembersModal, setShowInactiveMembersModal] = useState(false);

  // Staff form state
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Receptionist',
    dob: '',
    gender: 'Male',
    availability: {
      monday: { selected: false, startTime: '09:00', endTime: '17:00' },
      tuesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      wednesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      thursday: { selected: false, startTime: '09:00', endTime: '17:00' },
      friday: { selected: false, startTime: '09:00', endTime: '17:00' },
      saturday: { selected: false, startTime: '09:00', endTime: '17:00' },
      sunday: { selected: false, startTime: '09:00', endTime: '17:00' }
    },
    branch: ''
  });

  // Interface for class form data
  interface ClassFormData {
    name: string;
    type: string;
    trainerId: number;
    roomName: string;
    date: string;
    time: string;
    duration: number;
    capacity: number;
    branchId: number;
    description: string;
  }

  // Helper function to get current date and time
  const getCurrentDateTime = () => {
    const now = new Date();
    const date = now.toISOString().split('T')[0]; // yyyy-mm-dd format
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');

    return {
      date,
      time: `${hours}:${minutes}`
    };
  };

  // Form data state with current date and time
  const [formData, setFormData] = useState<ClassFormData>({
    name: '',
    type: '',
    trainerId: 0,
    roomName: '',
    date: getCurrentDateTime().date,
    time: getCurrentDateTime().time,
    duration: 60,
    capacity: 20,
    branchId: 0,
    description: ''
  });

  // Chart visibility state for Member Growth chart
  const [chartVisibility, setChartVisibility] = useState({
    newMembers: true,
    cumulativeTotal: true
  });

  // Selected year for member growth chart
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  // Member registration state - matching GymUsers structure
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
    startingAt: '', // Date when the member starts
    paymentMethods: [{ paymentMethod: '', amount: '' }, { paymentMethod: '', amount: '' }]
  });

  // Additional state for date picker
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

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

  // Toast state
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');
  const [showToast, setShowToast] = useState(false);

  // Dashboard stats state
  const [dashboardStats, setDashboardStats] = useState<{
    statusCode: number;
    message: string;
    overallStats: {
      totalMembers: number;
      activeMembers: number;
      inactiveMembers: number;
      thisMonthRevenue: number;
      pendingPayments: number;
    };
    branchWiseStats: Array<{
      branchId: number;
      branchName: string;
      totalMembers: number;
      activeMembers: number;
      inactiveMembers: number;
      thisMonthRevenue: number;
      pendingPayments: number;
      memberGrowthData: {
        labels: string[];
        datasets: Array<{
          label: string;
          data: number[];
        }>;
      };
      yearlyMemberGrowthData: {
        labels: number[];
        datasets: Array<{
          label: string;
          data: number[];
        }>;
      };
      subscriptionRevenue: Array<{
        subscriptionType: string;
        revenue: number;
        memberCount: number;
      }>;
    }>;
    overallMemberGrowthData: {
      labels: string[];
      datasets: Array<{
        label: string;
        data: number[];
      }>;
    };
    overallYearlyMemberGrowthData: {
      labels: number[];
      datasets: Array<{
        label: string;
        data: number[];
      }>;
    };
    memberGrowthData: {
      labels: string[];
      datasets: Array<{
        label: string;
        data: number[];
      }>;
    };
  } | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Revenue data state
  const [revenueData, setRevenueData] = useState<{
    statusCode: number;
    message: string;
    grandTotalRevenue: number;
    grandTotalDue: number;
    countOfOverduePayments: number;
    countOfPendingPayments: number;
    totalMembers: number;
    activeMembers: number;
    branchWiseRevenue: Array<{
      branchId: number;
      branchName: string;
      grandTotalRevenue: number;
      grandTotalDue: number;
    }>;
  } | null>(null);
  const [isLoadingRevenue, setIsLoadingRevenue] = useState(true);
  const [revenueError, setRevenueError] = useState<string | null>(null);

  // Activities state
  interface Activity {
    description: string;
    createdAt: string;
  }

  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoadingActivities, setIsLoadingActivities] = useState(true);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [showActivitiesPage, setShowActivitiesPage] = useState(false);
  const activitiesScrollRef = useRef<HTMLDivElement>(null);
  const scrollIntervalRef = useRef<number | null>(null);
  const pauseTimerRef = useRef<number | null>(null);

  // Birthday state
  interface BirthdayUser {
    name: string;
    dateOfBirth: string;
    userRole: string;
    email: string;
    phoneNumber: string;
    branchName: string;
  }

  const [birthdays, setBirthdays] = useState<BirthdayUser[]>([]);
  const [isLoadingBirthdays, setIsLoadingBirthdays] = useState(true);
  const [birthdaysError, setBirthdaysError] = useState<string | null>(null);
  const [currentBirthdayIndex, setCurrentBirthdayIndex] = useState(0);
  const birthdayIntervalRef = useRef<number | null>(null);
  const [showBirthdayModal, setShowBirthdayModal] = useState(false);

  const handleAddUser = async () => {
    // Validate required fields
    let errors: { [key: string]: string } = {};
    let isValid = true;

    // Check DOB for age requirement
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
    } else {
      errors.dob = 'Date of Birth is required';
      isValid = false;
    }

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
      errors.subscriptionId = 'Subscription plan is required';
      isValid = false;
    }
    if (!newUser.paymentMethod) {
      errors.paymentMethod = 'Payment method is required';
      isValid = false;
    }
    if (!newUser.gender) {
      errors.gender = 'Gender is required';
      isValid = false;
    }

    // Validate amount received based on payment method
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
    }

    // Email validation
    if (newUser.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newUser.email)) {
        errors.email = 'Please enter a valid email address';
        isValid = false;
      }
    }

    // Update validation errors
    setValidationErrors(errors);

    // If form is valid, call the API
    if (isValid) {
      await registerMember();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'branch') {
      // Find the selected branch and set branchId
      const selectedBranchData = branches.find(branch => branch.name === value);
      setNewUser(prev => ({
        ...prev,
        branch: value,
        branchId: selectedBranchData ? selectedBranchData.id : 0,
        subscriptionId: 0, // Reset subscription when branch changes
        membershipPlan: '',
        membershipPrice: 0,
        remainingAmount: 0,
        trainer: '', // Reset trainer selection
        trainerId: 0
      }));
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
    else if (name === 'trainer') {
      // Find the selected trainer and set trainerId
      const selectedTrainerData = trainers.find(trainer => trainer.name === value);
      setNewUser(prev => ({
        ...prev,
        trainer: value,
        trainerId: selectedTrainerData ? selectedTrainerData.id : 0
      }));
    }
    else if (name === 'subscriptionId') {
      // When subscription changes, update the price
      const selectedSubscription = subscriptions.find(sub => sub.id === parseInt(value));
      if (selectedSubscription) {
        const planPrice = selectedSubscription.finalPrice;
        const cashReceived = parseFloat(newUser.cashReceived) || 0;
        const discount = parseFloat(String(newUser.discount)) || 0;
        const finalAmount = planPrice - discount;
        const remaining = finalAmount - cashReceived;

        setNewUser(prev => ({
          ...prev,
          subscriptionId: parseInt(value),
          membershipPlan: selectedSubscription.planType,
          membershipPrice: planPrice,
          remainingAmount: remaining >= 0 ? remaining : 0
        }));
        setValidationErrors(prev => ({ ...prev, [name]: '' }));
      } else {
        setNewUser(prev => ({
          ...prev,
          subscriptionId: parseInt(value) || 0,
          membershipPlan: '',
          membershipPrice: 0,
          remainingAmount: 0
        }));
      }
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
    else if (name === 'cashReceived' && newUser.membershipPrice > 0) {
      // When cash received changes, update the remaining amount
      const cashAmount = parseFloat(value) || 0;
      const discount = parseFloat(String(newUser.discount)) || 0;
      const finalAmount = newUser.membershipPrice - discount;
      const remaining = finalAmount - cashAmount;

      setNewUser(prev => ({
        ...prev,
        [name]: value,
        remainingAmount: remaining >= 0 ? remaining : 0
      }));
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
    else if (name === 'dob') {
      // Age validation for Date of Birth
      if (value) {
        const birthDate = new Date(value);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();

        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }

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
    else {
      // Default handler for other fields
      setNewUser(prev => ({
        ...prev,
        [name]: value
      }));
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // API Functions - copied from GymUsers
  // Fetch birthdays
  useEffect(() => {
    const fetchBirthdays = async () => {
      try {
        setIsLoadingBirthdays(true);
        setBirthdaysError(null);

        const data = await fetchCurrentMonthBirthdays();
        console.log('Birthday data received:', data);

        // Sort birthdays by date (day and month only)
        const sortedData = data.sort((a: BirthdayUser, b: BirthdayUser) => {
          const dateA = new Date(a.dateOfBirth);
          const dateB = new Date(b.dateOfBirth);

          // Compare month first, then day
          const monthDiff = dateA.getMonth() - dateB.getMonth();
          if (monthDiff !== 0) return monthDiff;

          return dateA.getDate() - dateB.getDate();
        });

        setBirthdays(sortedData);
        setBirthdaysError(null);
      } catch (error) {
        console.error('Error fetching birthdays:', error);
        setBirthdaysError('Error loading birthdays');
      } finally {
        setIsLoadingBirthdays(false);
      }
    };

    fetchBirthdays();
  }, [selectedBranch]); // Refresh when branch changes

  // Auto-scroll birthdays carousel
  useEffect(() => {
    if (birthdays.length > 1) {
      birthdayIntervalRef.current = window.setInterval(() => {
        setCurrentBirthdayIndex((prev) => (prev + 1) % birthdays.length);
      }, 5000);

      return () => {
        if (birthdayIntervalRef.current) {
          clearInterval(birthdayIntervalRef.current);
        }
      };
    }
  }, [birthdays.length]);

  const handlePreviousBirthday = () => {
    setCurrentBirthdayIndex((prev) =>
      prev === 0 ? birthdays.length - 1 : prev - 1
    );
    // Reset the auto-scroll timer
    if (birthdayIntervalRef.current) {
      clearInterval(birthdayIntervalRef.current);
      birthdayIntervalRef.current = window.setInterval(() => {
        setCurrentBirthdayIndex((prev) => (prev + 1) % birthdays.length);
      }, 5000);
    }
  };

  const handleNextBirthday = () => {
    setCurrentBirthdayIndex((prev) => (prev + 1) % birthdays.length);
    // Reset the auto-scroll timer
    if (birthdayIntervalRef.current) {
      clearInterval(birthdayIntervalRef.current);
      birthdayIntervalRef.current = window.setInterval(() => {
        setCurrentBirthdayIndex((prev) => (prev + 1) % birthdays.length);
      }, 5000);
    }
  };

  useEffect(() => {
    const loadBranches = async () => {
      setIsLoadingBranches(true);
      try {
        const response = await apiFetchBranches();
        console.log('Full branches API response:', response);

        if (response && Array.isArray(response.branches)) {
          const activeBranches = response.branches.filter((branch: any) =>
            branch.isActive === true || branch.isActive === 'true'
          );

          console.log('Filtered active branches (isActive = true):', activeBranches);
          setBranches(activeBranches.map((branch: any) => ({
            id: branch.id,
            name: branch.name
          })));

          // Auto-select branch for all forms when only one branch exists
          if (activeBranches.length === 1) {
            const singleBranch = activeBranches[0];

            // Set for member form
            setNewUser(prev => ({
              ...prev,
              branch: singleBranch.name,
              branchId: singleBranch.id
            }));

            // Set for staff form
            setNewStaff(prev => ({
              ...prev,
              branch: singleBranch.id.toString()
            }));

            // Set for class form
            setFormData(prev => ({
              ...prev,
              branchId: singleBranch.id
            }));
          } else if (activeBranches.length > 0) {
            // Set default branch for staff form if multiple branches available
            setNewStaff(prev => ({
              ...prev,
              branch: activeBranches[0].id.toString()
            }));
          }
        } else {
          console.error('Unexpected branches response format:', response);
        }
      } catch (error) {
        console.error('Error loading branches:', error);
      } finally {
        setIsLoadingBranches(false);
      }
    };

    loadBranches();
  }, []);

  // Load subscriptions when branch changes
  useEffect(() => {
    if (newUser.branchId && newUser.branchId > 0) {
      const loadSubscriptions = async () => {
        setIsLoadingSubscriptions(true);
        try {
          const response = await fetchSubscriptionsByBranch(newUser.branchId);
          console.log('Subscriptions response for branch', newUser.branchId, ':', response);

          if (response && Array.isArray(response.subscriptions)) {
            const activeSubs = response.subscriptions.filter((sub: any) => sub.isActive === true);
            console.log('Active subscriptions:', activeSubs);
            setSubscriptions(activeSubs);
          } else {
            console.log('No subscriptions found or unexpected format');
            setSubscriptions([]);
          }
        } catch (error) {
          console.error('Error loading subscriptions:', error);
          setSubscriptions([]);
        } finally {
          setIsLoadingSubscriptions(false);
        }
      };

      loadSubscriptions();
    } else {
      setSubscriptions([]);
    }
  }, [newUser.branchId]);

  // Load trainers when branch changes
  useEffect(() => {
    if (newUser.branchId && newUser.branchId > 0) {
      const loadTrainers = async () => {
        setIsLoadingTrainers(true);
        try {
          const response = await fetchTrainersByBranch(newUser.branchId);
          console.log('Trainers response for branch', newUser.branchId, ':', response);

          if (response && Array.isArray(response.trainers)) {
            setTrainers(response.trainers.map((trainer: any) => ({
              id: trainer.id,
              name: trainer.fullName || trainer.name
            })));
          } else {
            console.log('No trainers found or unexpected format');
            setTrainers([]);
          }
        } catch (error) {
          console.error('Error loading trainers:', error);
          setTrainers([]);
        } finally {
          setIsLoadingTrainers(false);
        }
      };

      loadTrainers();
    } else {
      setTrainers([]);
    }
  }, [newUser.branchId]);

  // Effect to handle initial loading state with 1 second minimum
  useEffect(() => {
    // Wait for all critical data to load, then ensure at least 1 second has passed
    if (!isLoadingStats && !isLoadingRevenue && !isLoadingActivities && !isLoadingBirthdays) {
      const elapsedTime = Date.now() - initialLoadStartTime.current;
      const remainingTime = Math.max(1000 - elapsedTime, 0);

      const timer = setTimeout(() => {
        setIsInitialLoading(false);
      }, remainingTime);

      return () => clearTimeout(timer);
    }
  }, [isLoadingStats, isLoadingRevenue, isLoadingActivities, isLoadingBirthdays]);

  // Load dashboard stats on component mount only
  useEffect(() => {
    const loadDashboardStats = async () => {
      setIsLoadingStats(true);
      setStatsError(null);
      try {
        const response = await fetchDashboardStats();
        console.log('Dashboard stats response:', response);

        if (response && response.statusCode === 200 && response.overallStats) {
          setDashboardStats(response);
          setStatsError(null);
          onAccessDeniedChange?.(false);

          // Check if there's only one branch in the response and auto-select it
          if (response.branchWiseStats && response.branchWiseStats.length === 1) {
            const singleBranch = response.branchWiseStats[0];
            onSingleBranchDetected?.(singleBranch.branchName);
            onDashboardBranchCountChange?.(true); // Notify that dashboard has single branch
            console.log('Dashboard: Single branch detected, auto-selecting:', singleBranch.branchName);
            console.log('Dashboard: Notifying App to hide branch dropdown in navbar');
          } else if (response.branchWiseStats && response.branchWiseStats.length > 1) {
            onDashboardBranchCountChange?.(false); // Notify that dashboard has multiple branches
            console.log('Dashboard: Multiple branches detected, showing branch dropdown');
          }
        } else if (response && response.statusCode === 403) {
          console.log('Access denied for dashboard statistics');
          setStatsError('Access denied to dashboard statistics');
          onAccessDeniedChange?.(true);
        } else {
          console.error('Unexpected dashboard stats response format:', response);
          setStatsError('Failed to load dashboard statistics');
          onAccessDeniedChange?.(true);
        }
      } catch (error: any) {
        console.error('Error loading dashboard stats:', error);
        const errorMessage = error.message || '';
        if (errorMessage.includes('403') || errorMessage.includes('HTTP error! status: 403')) {
          console.log('Access denied for dashboard statistics');
          setStatsError('Access denied to dashboard statistics');
          onAccessDeniedChange?.(true);
        } else {
          setStatsError('Failed to load dashboard statistics');
          onAccessDeniedChange?.(true);
        }
      } finally {
        setIsLoadingStats(false);
      }
    };

    loadDashboardStats();
  }, []);

  // Load revenue summary. Accept the API's direct response or a standard { data } wrapper.
  const loadRevenueData = async () => {
    setIsLoadingRevenue(true);
    setRevenueError(null);
    try {
      const response = await fetchDashboardSummary();
      console.log('Dashboard summary response:', response);
      const payload = response?.data ?? response?.result ?? response;
      const hasRevenueFields = payload && (
        payload.grandTotalRevenue !== undefined ||
        payload.grandTotalDue !== undefined ||
        Array.isArray(payload.branchWiseRevenue)
      );

      if (hasRevenueFields) {
        setRevenueData({
          ...payload,
          grandTotalRevenue: Number(payload.grandTotalRevenue ?? 0),
          grandTotalDue: Number(payload.grandTotalDue ?? 0),
          branchWiseRevenue: Array.isArray(payload.branchWiseRevenue) ? payload.branchWiseRevenue : []
        });
      } else {
        console.error('Unexpected summary response format:', response);
        setRevenueData(null);
        setRevenueError('Revenue summary is not available');
      }
    } catch (error) {
      console.error('Error loading revenue data:', error);
      setRevenueData(null);
      setRevenueError('Failed to load revenue data');
    } finally {
      setIsLoadingRevenue(false);
    }
  };

  // Function to fetch recent activities
  const fetchActivities = async () => {
    setIsLoadingActivities(true);
    setActivitiesError(null);
    try {
      const response = await fetch(
        buildApiUrl('/api/activities/latest'),
        createFetchOptions('GET', undefined, true)
      );

      if (response.ok) {
        const data = await response.json();
        if (data.statusCode === 200 && data.activities) {
          setActivities(data.activities);
        } else {
          setActivitiesError('Failed to load activities');
        }
      } else {
        setActivitiesError('Failed to load activities');
      }
    } catch (error) {
      console.error('Error fetching activities:', error);
      setActivitiesError('Failed to load activities');
    } finally {
      setIsLoadingActivities(false);
    }
  };

  // Combine all auto-scroll logic into a single effect for better control
  useEffect(() => {
    // Only auto-scroll when we have enough activities, they're loaded, and not hovering
    const shouldScroll = activities.length > 4 && !isLoadingActivities && !isHovering;

    if (shouldScroll) {
      // Short delay before starting scroll to ensure UI is ready
      const timer = setTimeout(() => {
        startAutoScroll();
      }, 500);

      return () => {
        clearTimeout(timer);
        stopAutoScroll();
      };
    } else {
      // Stop scrolling if conditions aren't met
      stopAutoScroll();
    }
  }, [activities, isLoadingActivities, isHovering]);

  // Cleanup auto-scroll on component unmount
  useEffect(() => {
    return () => {
      if (scrollIntervalRef.current) {
        clearInterval(scrollIntervalRef.current);
        scrollIntervalRef.current = null;
      }

      if (pauseTimerRef.current) {
        clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
    };
  }, []);

  // Function for smooth auto-scrolling with hover pause/resume
  const startAutoScroll = () => {
    // Stop any existing scroll operation
    stopAutoScroll();

    const container = activitiesScrollRef.current;
    if (!container || activities.length <= 4) return;

    // Use a simple interval to scroll by a fixed amount
    const scrollSpeed = 1.5; // pixels per interval - keep this low for smooth scrolling
    const scrollInterval = 25; // milliseconds between scrolls

    // Create the interval for scrolling
    const intervalId = window.setInterval(() => {
      // Skip if container is gone or we're hovering based on React state
      if (!container || isHovering) return;

      // Get current scroll position
      const { scrollTop, scrollHeight, clientHeight } = container;

      // If we've reached the bottom, reset to top and start again
      if (scrollTop + clientHeight >= scrollHeight - 5) {
        // When we reach the bottom, instantly jump to the top without animation
        container.scrollTop = 0;
      } else {
        // Otherwise continue scrolling down
        container.scrollTop += scrollSpeed;
      }
    }, scrollInterval);

    // Store the interval ID
    scrollIntervalRef.current = intervalId as unknown as number;
  };

  // Function to stop auto-scrolling
  const stopAutoScroll = () => {
    if (scrollIntervalRef.current) {
      clearInterval(scrollIntervalRef.current);
      scrollIntervalRef.current = null;
    }

    // Clear any pause timers
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  };

  // Refresh revenue whenever the selected branch changes.
  useEffect(() => {
    loadRevenueData();
  }, [selectedBranch]);

  // Fetch activities when component mounts or branch changes
  useEffect(() => {
    fetchActivities();
  }, [selectedBranch]);

  // Handle click outside date picker
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setShowDatePicker(false);
      }
    };

    if (showDatePicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDatePicker]);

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

      const data = await apiRegisterMember(requestBody);

      if (data && (data.statusCode === 201 || data.status === 201 || data.code === 201)) {
        console.log('Member registered successfully:', data);

        // Show success toast
        setToastMessage('Member registered successfully!');
        setToastType('success');
        setShowToast(true);

        // Refresh dashboard revenue data after successful registration
        try {
          await loadRevenueData();
          console.log('Dashboard revenue data refreshed after member registration');
        } catch (error) {
          console.error('Failed to refresh revenue data:', error);
        }

        // Close modal and reset form
        setShowAddModal(false);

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

        setValidationErrors({});
      } else {
        console.error('Failed to register member:', data);
        setToastMessage(data?.message || 'Failed to register member');
        setToastType('error');
        setShowToast(true);
      }
    } catch (error) {
      console.error('Error registering member:', error);
      setToastMessage('An error occurred while registering the member');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingMember(false);
    }
  };

  // Function to handle modal close
  const handleCloseModal = () => {
    setShowAddModal(false);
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
    setValidationErrors({});
  };

  // Class form handlers
  const handleClassInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // If branch is changed, fetch trainers for that branch
    if (name === 'branchId') {
      console.log('Branch selection changed:', value);

      // Reset trainer selection when branch changes
      setFormData(prev => ({
        ...prev,
        trainerId: 0
      }));

      // Fetch trainers for the selected branch if value is not empty
      if (value) {
        const branchId = parseInt(value);
        console.log(`Fetching trainers for branch ID: ${branchId}`);
        fetchTrainersByBranch(branchId).then(response => {
          console.log('Trainers response:', response);
          if (response && response.trainers && Array.isArray(response.trainers)) {
            setTrainers(response.trainers);
          }
        }).catch(error => {
          console.error('Error fetching trainers:', error);
          setTrainers([]);
        });
      }
    }
  };

  // Handle form submission to create class
  const handleCreateClass = async () => {
    try {
      // Validate required fields
      const validationData = {
        ...formData,
        branchId: typeof formData.branchId === 'string' ? parseInt(formData.branchId, 10) : formData.branchId || 0,
        trainerId: typeof formData.trainerId === 'string' ? parseInt(formData.trainerId, 10) : formData.trainerId || 0,
        duration: typeof formData.duration === 'string' ? parseInt(formData.duration, 10) : formData.duration || 0,
        capacity: typeof formData.capacity === 'string' ? parseInt(formData.capacity, 10) : formData.capacity || 0
      };

      if (!formData.name || !formData.type || validationData.branchId <= 0 || validationData.trainerId <= 0 ||
        !formData.roomName || !formData.date || !formData.time || validationData.duration <= 0 ||
        validationData.capacity <= 0) {

        const missingFields = [];
        if (!formData.name) missingFields.push('Name');
        if (!formData.type) missingFields.push('Type');
        if (validationData.branchId <= 0) missingFields.push('Branch');
        if (validationData.trainerId <= 0) missingFields.push('Trainer');
        if (!formData.roomName) missingFields.push('Room');
        if (!formData.date) missingFields.push('Date');
        if (!formData.time) missingFields.push('Time');
        if (validationData.duration <= 0) missingFields.push('Duration');
        if (validationData.capacity <= 0) missingFields.push('Capacity');

        setToastMessage(`Please fill in these fields: ${missingFields.join(', ')}`);
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Validate date is not in the past
      const selectedDate = new Date(formData.date);
      const currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0);

      if (selectedDate < currentDate) {
        setToastMessage('Please select today or a future date');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Format the data according to the API requirements
      const requestData = {
        name: formData.name,
        type: formData.type,
        trainerId: typeof formData.trainerId === 'string' ? parseInt(formData.trainerId) : formData.trainerId,
        roomName: formData.roomName,
        date: formData.date,
        time: formData.time + ':00', // Add seconds to match API format
        duration: typeof formData.duration === 'string' ? parseInt(formData.duration) : formData.duration,
        capacity: typeof formData.capacity === 'string' ? parseInt(formData.capacity) : formData.capacity,
        branchId: typeof formData.branchId === 'string' ? parseInt(formData.branchId) : formData.branchId,
        description: formData.description
      };

      // Make the API request
      const response = await fetch('/api/classes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      });
      const result = await response.json();

      if (result.statusCode === 201) {
        setToastMessage(result.message || 'Class created successfully');
        setToastType('success');
        setShowToast(true);

        // Close the modal
        setShowCreateClassModal(false);

        // Reset form data
        setFormData({
          name: '',
          type: '',
          trainerId: 0,
          roomName: '',
          date: getCurrentDateTime().date,
          time: getCurrentDateTime().time,
          duration: 60,
          capacity: 20,
          branchId: 0,
          description: ''
        });

        // Refresh the dashboard data if needed
        // fetchClasses(); // Could be implemented later for real-time updates
      } else {
        setToastMessage(result.message || 'Failed to create class');
        setToastType('error');
        setShowToast(true);
      }
    } catch (error: any) {
      console.error('Error creating class:', error);
      setToastMessage('Failed to create class. Please try again.');
      setToastType('error');
      setShowToast(true);
    }
  };

  // Staff handling functions
  const handleStaffInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    // Phone number validation: only allow digits and limit to 10 digits
    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '');
      if (digitsOnly.length <= 10) {
        setNewStaff({
          ...newStaff,
          [name]: digitsOnly
        });
      }
      return;
    }

    setNewStaff({
      ...newStaff,
      [name]: value
    });
  };

  type AvailabilityField = 'selected' | 'startTime' | 'endTime';

  const handleAvailabilityChange = (day: string, field: AvailabilityField, value: boolean | string) => {
    setNewStaff({
      ...newStaff,
      availability: {
        ...newStaff.availability,
        [day]: {
          ...newStaff.availability[day as keyof typeof newStaff.availability],
          [field]: value
        }
      }
    });
  };

  const handleAddStaff = async () => {
    try {
      setIsSavingStaff(true);

      // Validate required fields only
      if (!newStaff.name.trim()) {
        setToastMessage('Full name is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newStaff.phone.trim()) {
        setToastMessage('Phone number is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Validate phone number is exactly 10 digits
      if (newStaff.phone.length !== 10) {
        setToastMessage('Phone number must be exactly 10 digits');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newStaff.gender) {
        setToastMessage('Gender is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newStaff.role) {
        setToastMessage('Role is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newStaff.branch) {
        setToastMessage('Please select a branch');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Convert branch ID to number (since it comes from dropdown as string)
      const branchId = parseInt(newStaff.branch);
      if (isNaN(branchId)) {
        setToastMessage('Invalid branch selected');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Format availability array for API
      const availabilityArray = Object.entries(newStaff.availability)
        .filter(([_, value]) => value.selected)
        .map(([day, value]) => ({
          dayOfWeek: day.charAt(0).toUpperCase() + day.slice(1),
          startTime: value.startTime,
          endTime: value.endTime
        }));

      // Prepare API data
      const staffData = {
        user: {
          fullName: newStaff.name,
          phoneNumber: newStaff.phone,
          gender: newStaff.gender,
          role: "Staff",
          branchId: branchId,
          ...(newStaff.email && newStaff.email.trim() !== '' && { email: newStaff.email }),
          ...(newStaff.dob && newStaff.dob.trim() !== '' && { dob: newStaff.dob })
        },
        staffDetails: {
          roleTitle: newStaff.role
        },
        ...(availabilityArray.length > 0 && { availability: availabilityArray })
      };

      console.log('Staff data being sent to API:', staffData);

      const response = await registerStaff(staffData);

      if (response && response.statusCode === 201) {
        setToastMessage(response.message || 'Staff registered successfully');
        setToastType('success');
        setShowToast(true);

        // Close modal and reset form
        setShowAddStaffModal(false);
        setNewStaff({
          name: '',
          email: '',
          phone: '',
          role: 'Receptionist',
          dob: '',
          gender: 'Male',
          availability: {
            monday: { selected: false, startTime: '09:00', endTime: '17:00' },
            tuesday: { selected: false, startTime: '09:00', endTime: '17:00' },
            wednesday: { selected: false, startTime: '09:00', endTime: '17:00' },
            thursday: { selected: false, startTime: '09:00', endTime: '17:00' },
            friday: { selected: false, startTime: '09:00', endTime: '17:00' },
            saturday: { selected: false, startTime: '09:00', endTime: '17:00' },
            sunday: { selected: false, startTime: '09:00', endTime: '17:00' }
          },
          branch: ''
        });
      } else {
        setToastMessage(response?.message || 'Failed to register staff');
        setToastType('error');
        setShowToast(true);
      }
    } catch (error: any) {
      console.error('Error adding staff:', error);
      setToastMessage('Failed to add staff. Please try again.');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingStaff(false);
    }
  };

  // Helper function to get current branch stats
  const getCurrentBranchStats = () => {
    if (!dashboardStats) {
      return {
        totalMembers: 0,
        activeMembers: 0,
        inactiveMembers: 0,
        thisMonthRevenue: 0,
        pendingPayments: 0
      };
    }

    if (selectedBranch === 'All Branches') {
      return dashboardStats.overallStats;
    } else {
      const branchStats = dashboardStats.branchWiseStats.find(
        branch => branch.branchName === selectedBranch
      );

      // If branch data is found, return it; otherwise return zeros
      if (branchStats) {
        return {
          totalMembers: branchStats.totalMembers,
          activeMembers: branchStats.activeMembers,
          inactiveMembers: branchStats.inactiveMembers,
          thisMonthRevenue: branchStats.thisMonthRevenue,
          pendingPayments: branchStats.pendingPayments
        };
      } else {
        // Branch not found in API data, return zeros
        return {
          totalMembers: 0,
          activeMembers: 0,
          inactiveMembers: 0,
          thisMonthRevenue: 0,
          pendingPayments: 0
        };
      }
    }
  };

  // Get current branch stats from API
  const currentStats = getCurrentBranchStats();
  console.log('Current stats for branch', selectedBranch, ':', currentStats);

  // Use API data directly (no fallback to filteredUsers)
  const totalMembers = currentStats.totalMembers;
  const activeMembers = currentStats.activeMembers;
  const inactiveMembers = currentStats.inactiveMembers;
  const pendingPayments = currentStats.pendingPayments;

  console.log('Calculated values:', {
    totalMembers,
    activeMembers,
    inactiveMembers,
    thisMonthRevenue: currentStats.thisMonthRevenue,
    pendingPayments
  });

  // Create stats cards with API data
  const statsCards = [
    {
      title: 'Total Members',
      value: isLoadingStats ? 'Loading...' : totalMembers.toLocaleString(),
      trend: 'up',
      icon: Users,
      color: 'bg-[#087BEB]'
    },
    {
      title: 'Active Members',
      value: isLoadingStats ? 'Loading...' : activeMembers.toLocaleString(),
      trend: 'up',
      icon: UserCheck,
      color: 'bg-green-600'
    },
    {
      title: 'InActive Members',
      value: isLoadingStats ? 'Loading...' : inactiveMembers.toLocaleString(),
      trend: 'up',
      icon: UserRoundX,
      color: 'bg-orange-500'
    },
    {
      title: "This Month's Revenue",
      value: isLoadingStats ? 'Loading...' : `₹${currentStats.thisMonthRevenue.toLocaleString()}`,
      trend: 'up',
      icon: IndianRupee,
      color: 'bg-[#087BEB]'
    },
    {
      title: 'Pending Payments',
      value: isLoadingStats ? 'Loading...' : `₹${pendingPayments.toLocaleString()}`,
      trend: 'down',
      icon: AlertTriangle,
      color: 'bg-red-600'
    }
  ];

  // Get available years from dashboard stats (from 2025 onwards)
  const getAvailableYears = (): number[] => {
    if (!dashboardStats) return [new Date().getFullYear()];

    const yearlyData = selectedBranch === 'All Branches'
      ? dashboardStats.overallYearlyMemberGrowthData
      : dashboardStats.branchWiseStats.find(b => b.branchName === selectedBranch)?.yearlyMemberGrowthData;

    if (!yearlyData || yearlyData.labels.length === 0) {
      return [new Date().getFullYear()];
    }

    const years = new Set<number>();
    yearlyData.labels.forEach(label => {
      const year = Math.floor(label / 100);
      if (year >= 2025) { // Only include years from 2025 onwards
        years.add(year);
      }
    });

    return Array.from(years).sort((a, b) => b - a); // Sort descending (newest first)
  };

  // Get member growth chart data based on selected branch and API data
  const getMemberGrowthChartData = () => {
    console.log('getMemberGrowthChartData called with selectedBranch:', selectedBranch, 'selectedYear:', selectedYear);
    console.log('dashboardStats:', dashboardStats);

    // Helper function to filter datasets based on visibility
    const filterDatasetsByVisibility = (data: any) => {
      return {
        ...data,
        datasets: data.datasets.filter((dataset: any) => {
          if (dataset.label === 'New Members' && !chartVisibility.newMembers) return false;
          if (dataset.label === 'Cumulative Total' && !chartVisibility.cumulativeTotal) return false;
          return true;
        })
      };
    };

    // Helper to format yearMonth integer to month name
    const getMonthName = (yearMonth: number): string => {
      const month = yearMonth % 100;
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return monthNames[month - 1];
    };

    // Helper to check if a yearMonth is in the future
    const isFutureMonth = (yearMonth: number): boolean => {
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();
      const currentMonth = currentDate.getMonth() + 1; // getMonth() is 0-indexed
      const currentYearMonth = currentYear * 100 + currentMonth;
      return yearMonth > currentYearMonth;
    };

    // Get default zero data
    const getDefaultZeroData = () => {
      const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth(); // 0-indexed (0 = Jan, 1 = Feb, etc.)
      const zeroData = labels.map((_, index) => {
        // If selected year is current year and month is in the future, use null
        if (selectedYear === currentDate.getFullYear() && index > currentMonth) {
          return null;
        }
        return 0;
      });
      return {
        labels,
        datasets: [
          {
            label: 'New Members',
            data: zeroData,
            backgroundColor: 'rgba(212, 175, 55, 0.2)',
            borderColor: '#087BEB',
            pointBackgroundColor: '#087BEB',
            pointBorderColor: '#fff',
            pointRadius: 4,
            tension: 0.3,
            spanGaps: false,
          },
          {
            label: 'Cumulative Total',
            data: zeroData,
            backgroundColor: 'rgba(59, 130, 246, 0.2)',
            borderColor: '#3b82f6',
            pointBackgroundColor: '#3b82f6',
            pointBorderColor: '#fff',
            pointRadius: 4,
            tension: 0.3,
            fill: true,
            spanGaps: false,
          }
        ]
      };
    };

    if (!dashboardStats) {
      console.log('No dashboard stats, using zero data');
      return filterDatasetsByVisibility(getDefaultZeroData());
    }

    // Use API data - filter yearly data by selected year
    if (selectedBranch === 'All Branches') {
      console.log('Using overall yearly member growth data filtered by year');

      if (dashboardStats.overallYearlyMemberGrowthData && dashboardStats.overallYearlyMemberGrowthData.labels.length > 0) {
        // Filter data for selected year
        const yearStart = selectedYear * 100 + 1;  // e.g., 202501
        const yearEnd = selectedYear * 100 + 12;    // e.g., 202512

        const filteredIndices: number[] = [];
        dashboardStats.overallYearlyMemberGrowthData.labels.forEach((label, index) => {
          if (label >= yearStart && label <= yearEnd) {
            filteredIndices.push(index);
          }
        });

        if (filteredIndices.length > 0) {
          const labels = filteredIndices.map(i => getMonthName(dashboardStats.overallYearlyMemberGrowthData.labels[i]));
          const datasets = dashboardStats.overallYearlyMemberGrowthData.datasets.map((dataset, datasetIndex) => {
            const filteredData = filteredIndices.map(i => {
              const yearMonth = dashboardStats.overallYearlyMemberGrowthData.labels[i];
              // Return null for future months to prevent line connection
              if (isFutureMonth(yearMonth)) {
                return null;
              }
              return dataset.data[i];
            });
            return {
              ...dataset,
              data: filteredData,
              backgroundColor: datasetIndex === 0 ? 'rgba(212, 175, 55, 0.2)' : 'rgba(59, 130, 246, 0.2)',
              borderColor: datasetIndex === 0 ? '#087BEB' : '#3b82f6',
              pointBackgroundColor: datasetIndex === 0 ? '#087BEB' : '#3b82f6',
              pointBorderColor: '#fff',
              pointRadius: 4,
              tension: 0.3,
              fill: datasetIndex === 1,
              spanGaps: false,
            };
          });

          return filterDatasetsByVisibility({ labels, datasets });
        } else {
          return filterDatasetsByVisibility(getDefaultZeroData());
        }
      } else {
        return filterDatasetsByVisibility(getDefaultZeroData());
      }
    } else {
      // Use branch-specific yearly data filtered by selected year
      console.log('Looking for branch-specific data for:', selectedBranch);
      const branchData = dashboardStats.branchWiseStats.find(
        branch => branch.branchName === selectedBranch
      );

      console.log('Found branch data:', branchData);

      if (branchData && branchData.yearlyMemberGrowthData && branchData.yearlyMemberGrowthData.labels.length > 0) {
        console.log('Using branch-specific yearly member growth data filtered by year');

        // Filter data for selected year
        const yearStart = selectedYear * 100 + 1;
        const yearEnd = selectedYear * 100 + 12;

        const filteredIndices: number[] = [];
        branchData.yearlyMemberGrowthData.labels.forEach((label, index) => {
          if (label >= yearStart && label <= yearEnd) {
            filteredIndices.push(index);
          }
        });

        if (filteredIndices.length > 0) {
          const labels = filteredIndices.map(i => getMonthName(branchData.yearlyMemberGrowthData.labels[i]));
          const datasets = branchData.yearlyMemberGrowthData.datasets.map((dataset, datasetIndex) => {
            const filteredData = filteredIndices.map(i => {
              const yearMonth = branchData.yearlyMemberGrowthData.labels[i];
              // Return null for future months to prevent line connection
              if (isFutureMonth(yearMonth)) {
                return null;
              }
              return dataset.data[i];
            });
            return {
              ...dataset,
              data: filteredData,
              backgroundColor: datasetIndex === 0 ? 'rgba(212, 175, 55, 0.2)' : 'rgba(59, 130, 246, 0.2)',
              borderColor: datasetIndex === 0 ? '#087BEB' : '#3b82f6',
              pointBackgroundColor: datasetIndex === 0 ? '#087BEB' : '#3b82f6',
              pointBorderColor: '#fff',
              pointRadius: 4,
              tension: 0.3,
              fill: datasetIndex === 1,
              spanGaps: false,
            };
          });

          return filterDatasetsByVisibility({ labels, datasets });
        } else {
          return filterDatasetsByVisibility(getDefaultZeroData());
        }
      }

      // If branch data not found, return zeros
      console.log('Branch data not found, showing zeros');
      return filterDatasetsByVisibility(getDefaultZeroData());
    }
  };

  // Revenue Chart Component - Memoized to prevent unnecessary re-renders
  const RevenueChart = useMemo(() => {
    const getLocalRevenueChartData = () => {
      let totalRevenue = 0;
      let totalDue = 0;
      let labels = ['Total Revenue', 'Total Due'];

      if (revenueData) {
        if (selectedBranch === 'All Branches') {
          totalRevenue = Number(revenueData.grandTotalRevenue ?? 0);
          totalDue = Number(revenueData.grandTotalDue ?? 0);
        } else {
          const branchData = (revenueData.branchWiseRevenue || []).find(
            (branch: any) => branch.branchName === selectedBranch
          );
          totalRevenue = Number(branchData?.grandTotalRevenue ?? 0);
          totalDue = Number(branchData?.grandTotalDue ?? 0);
        }
      }

      // Use the already-loaded dashboard statistics as a safe fallback when the
      // summary endpoint is empty/unavailable; do not invent or estimate values.
      if (totalRevenue === 0 && totalDue === 0 && (currentStats.thisMonthRevenue > 0 || currentStats.pendingPayments > 0)) {
        labels = ["This Month's Revenue", 'Pending Payments'];
        totalRevenue = Number(currentStats.thisMonthRevenue || 0);
        totalDue = Number(currentStats.pendingPayments || 0);
      }

      return { labels, data: [totalRevenue, totalDue], total: totalRevenue + totalDue };
    };

    const chartData = getLocalRevenueChartData();

    const data = {
      labels: chartData.labels,
      datasets: [
        {
          data: chartData.data,
          backgroundColor: ['rgba(8, 123, 235, 0.92)', 'rgba(255, 101, 0, 0.92)'],
          borderColor: ['#087BEB', '#FF6500'],
          borderWidth: 2,
          hoverBackgroundColor: ['#1597FF', '#FF8A00'],
          hoverBorderWidth: 3,
        },
      ],
    };

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          enabled: true,
          backgroundColor: 'rgba(17, 24, 39, 0.95)',
          titleColor: '#fff',
          bodyColor: '#e5e7eb',
          borderColor: '#374151',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 12,
          displayColors: true,
          titleFont: {
            size: 14,
            weight: 'bold' as const
          },
          bodyFont: {
            size: 13
          },
          callbacks: {
            label: function (context: any) {
              const value = context.raw;
              const label = context.label;
              const percentage = chartData.total > 0 ? Math.round((value / chartData.total) * 100) : 0;
              return `${label}: ₹${value.toLocaleString()} (${percentage}%)`;
            }
          }
        }
      },
      animation: {
        animateRotate: true,
        animateScale: true,
        duration: 1000,
        easing: 'easeOutQuart' as const
      },
      interaction: {
        intersect: false,
        mode: 'index' as const
      }
    };

    if (isLoadingRevenue) {
      return (
        <div className="flex flex-col sm:flex-row items-center sm:items-center min-h-[12rem] gap-4 sm:gap-5">
          {/* Chart Section Shimmer */}
          <div className="w-full md:w-5/12 flex items-center justify-center py-2">
            <Shimmer className="w-44 h-44 rounded-full" />
          </div>

          {/* Legend Section Shimmer */}
          <div className="w-full md:w-7/12 flex flex-col justify-center py-2 space-y-4">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <Shimmer className="w-3 h-3 rounded-full flex-shrink-0" />
                    <Shimmer className="h-4 w-28" />
                  </div>
                  <Shimmer className="h-4 w-24" />
                </div>
                <div className="ml-6">
                  <Shimmer className="w-full h-2 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (chartData.total === 0) {
      return (
        <div className="flex items-center justify-center h-52">
          <div className="text-gray-400">No revenue data available</div>
        </div>
      );
    }

    const revenueItems = [
      {
        name: 'Total Revenue',
        value: chartData.data[0],
        color: '#087BEB',
        percentage: chartData.total > 0 ? Math.round((chartData.data[0] / chartData.total) * 100) : 0
      },
      {
        name: 'Total Due',
        value: chartData.data[1],
        color: '#EF4444',
        percentage: chartData.total > 0 ? Math.round((chartData.data[1] / chartData.total) * 100) : 0
      }
    ];

    return (
      <div className="flex flex-col sm:flex-row items-center sm:items-center min-h-[12rem] gap-4 sm:gap-5">
        {/* Chart Section */}
        <div className="w-full sm:w-[38%] flex items-center justify-center py-2 relative">
          <div className="h-44 w-full max-w-[220px] relative">
            <Doughnut data={data} options={options} />
            {/* Center Total Display */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center text-center">
              <span className="text-sm sm:text-base font-bold text-white leading-tight">₹{chartData.total.toLocaleString()}</span>
              <span className="text-xs text-gray-400 mt-0.5 whitespace-nowrap">Total Amount</span>
            </div>
          </div>
        </div>

        {/* Legend and Details Section */}
        <div className="w-full sm:flex-1 min-w-0 flex flex-col justify-center py-1">
          <div className="space-y-3">
            {revenueItems.map((item, index) => (
              <div key={index} className="group p-2 rounded-lg transition-colors duration-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0 shadow-sm"
                      style={{ backgroundColor: item.color }}
                    ></div>
                    <span className="text-sm font-medium text-gray-200">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-white">₹{item.value.toLocaleString()}</span>
                    <span className="text-xs text-gray-400 ml-2">({item.percentage}%)</span>
                  </div>
                </div>
                <div className="ml-6">
                  <div className="rc-revenue-progress-track">
                    <div
                      className="rc-revenue-progress-fill"
                      style={{
                        width: `${item.percentage}%`,
                        backgroundColor: '#ff6500',
                        ['--rc-revenue-fill' as any]: 'linear-gradient(90deg, #ff6500 0%, #ff9a3d 100%)'
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }, [revenueData, selectedBranch, isLoadingRevenue, revenueError, currentStats.thisMonthRevenue, currentStats.pendingPayments]);

  // Show skeleton loader during initial load
  if (isInitialLoading) {
    return <SkeletonLoader />;
  }

  return (
    <>
      {showActivitiesPage ? (
        <Activities onBack={() => setShowActivitiesPage(false)} />
      ) : (
        <div className="rc-dashboard-redesign space-y-7 bg-[#080D18] p-4 sm:p-6 lg:p-7 rounded-2xl">

          <style>{`
            .rc-dashboard-redesign {
              --rc-red: #e6321b;
              --rc-red-dark: #8f170e;
              --rc-black: #090909;
              --rc-card: #141414;
              --rc-muted: #aaa;
              color: #f7f5f2;
              background: #090909 !important;
              border-radius: 0 !important;
              padding: 0 !important;
              overflow: hidden;
            }
            /* Editorial fitness campaign hero */
            .rc-dashboard-redesign > .mb-4 {
              position: relative;
              isolation: isolate;
              overflow: hidden;
              min-height: clamp(210px, 23vw, 285px);
              display: flex;
              align-items: center;
              padding: clamp(24px, 3vw, 42px) !important;
              margin: 0 0 18px !important;
              border: 0 !important;
              border-radius: 0 !important;
              background:
                radial-gradient(ellipse at 78% 35%, rgba(8,123,235,.48), transparent 34%),
                linear-gradient(110deg,#080d18 0%,#152b48 38%,#9f2418 72%,#e6321b 100%) !important;
              box-shadow: inset 0 -90px 100px rgba(0,0,0,.25);
            }
            .rc-dashboard-redesign > .mb-4:before {
              content: "STRONGER";
              position: absolute;
              z-index: -1;
              right: -2%;
              top: 7%;
              color: rgba(8,123,235,.17);
              font-size: clamp(72px, 12vw, 170px);
              line-height: .78;
              font-weight: 1000;
              letter-spacing: -.095em;
              white-space: nowrap;
              transform: scaleY(1.12);
            }
            .rc-dashboard-redesign > .mb-4:after { content: none !important; }
            .rc-dashboard-redesign > .mb-4 h3 {
              position: relative;
              max-width: 610px;
              margin-top: 18px;
              color: #fff !important;
              font-size: clamp(38px, 4.6vw, 64px) !important;
              line-height: .91 !important;
              font-weight: 950 !important;
              letter-spacing: -.075em;
              text-transform: uppercase;
              text-wrap: balance;
            }
            .rc-dashboard-redesign > .mb-4 h3:after { content: none !important; }
            /* Metric strip */
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div:nth-child(odd) {
              box-shadow: inset 0 3px 0 rgba(8,123,235,.72) !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div:nth-child(even) {
              box-shadow: inset 0 3px 0 rgba(230,50,27,.72) !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 {
              gap: 14px !important;
              background: transparent !important;
              margin: 0 0 30px !important;
              align-items: stretch;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div {
              position: relative;
              overflow: hidden;
              min-height: 154px;
              min-width: 0;
              padding: 22px !important;
              border: 1px solid rgba(8,123,235,.24) !important;
              border-radius: 14px !important;
              background: linear-gradient(145deg,#14243a,#15191f 58%,#211714) !important;
              box-shadow: 0 8px 24px rgba(0,0,0,.18) !important;
              transition: background .2s ease, transform .2s ease;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div:hover {
              transform: translateY(-2px);
              border-color: rgba(8,123,235,.55) !important;
              background: linear-gradient(145deg,#18304a,#1c1b1d 58%,#2b1712) !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div h3 {
              margin-top: 22px;
              font-size: clamp(30px,3vw,42px) !important;
              line-height: 1;
              letter-spacing: -.06em;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div p {
              color: #b9b4b1 !important;
              font-size: 10px !important;
              text-transform: uppercase;
              letter-spacing: .14em;
            }
            .rc-dashboard-redesign .lg\\:col-span-5,
            .rc-dashboard-redesign .lg\\:col-span-7,
            .rc-dashboard-redesign .lg\\:col-span-3,
            .rc-dashboard-redesign .lg\\:col-span-4 { min-width: 0; }
            .rc-dashboard-redesign .lg\\:col-span-5 > div,
            .rc-dashboard-redesign .lg\\:col-span-3 > div,
            .rc-dashboard-redesign .lg\\:col-span-4 > div,
            .rc-dashboard-redesign .w-full > div,
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2 > div {
              border: 1px solid rgba(255,255,255,.09) !important;
              border-radius: 3px !important;
              background: #151515 !important;
              box-shadow: 0 18px 42px rgba(0,0,0,.24) !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.lg\\:grid-cols-12 > .lg\\:col-span-5 {
              border-top: 3px solid #087BEB !important;
              padding: 26px !important;
            }
            .rc-dashboard-redesign h3 { color: #fff; letter-spacing: -.035em; }
            .rc-dashboard-redesign button { transition: transform .18s ease, filter .18s ease; }
            .rc-dashboard-redesign button:hover { filter: brightness(1.1); transform: translateY(-2px); }
            .rc-dashboard-redesign .bg-\\[\\#087BEB\\] {
              background: #087BEB !important;
              border: 0 !important;
              border-radius: 8px !important;
            }
            /* Revenue chart: keep the chart clean and make progress fills visible. */
            .rc-dashboard-redesign .rc-revenue-progress-track {
              display: block !important;
              width: 100% !important;
              height: 11px !important;
              overflow: hidden !important;
              border: 0 !important;
              border-radius: 9999px !important;
              background: #263445 !important;
              box-shadow: inset 0 1px 2px rgba(0,0,0,.22) !important;
            }
            .rc-dashboard-redesign .rc-revenue-progress-track > .rc-revenue-progress-fill {
              display: block !important;
              height: 100% !important;
              min-width: 0 !important;
              border: 0 !important;
              border-radius: 9999px !important;
              background: linear-gradient(90deg, #ff6500 0%, #ff9a3d 100%) !important;
              opacity: 1 !important;
              box-shadow: none !important;
              transition: width .5s ease !important;
            }
            .rc-dashboard-redesign .rc-revenue-chart .w-full > div {
              border: 0 !important;
              border-radius: 0 !important;
              background: transparent !important;
              box-shadow: none !important;
            }
            .rc-dashboard-redesign .rc-revenue-chart .rc-revenue-progress-track {
              background: #263445 !important;
            }
            @media (max-width: 640px) {
              .rc-dashboard-redesign .rc-revenue-chart { min-height: 0 !important; }
              .rc-dashboard-redesign .rc-revenue-chart .flex-col { gap: 12px !important; }
              .rc-dashboard-redesign .rc-revenue-chart .sm\:w-\[38\%\] { width: 100% !important; }
            }
            .rc-dashboard-redesign .rc-subscription-breakdown-card {
              background: #151515 !important;
              border: 1px solid rgba(255,255,255,.09) !important;
              border-radius: 12px !important;
              padding: 28px 30px !important;
              box-shadow: 0 12px 30px rgba(0,0,0,.16) !important;
              font-family: inherit !important;
            }
            .rc-dashboard-redesign .rc-subscription-breakdown-card,
            .rc-dashboard-redesign .rc-subscription-breakdown-card * {
              font-family: inherit !important;
            }
            .rc-dashboard-redesign .rc-subscription-progress-track {
              display: block !important;
              position: relative !important;
              height: 11px !important;
              min-height: 11px !important;
              overflow: hidden !important;
              background: #263445 !important;
              box-shadow: inset 0 1px 2px rgba(0,0,0,.22) !important;
              border: 0 !important;
              border-radius: 9999px !important;
              isolation: isolate;
            }
            .rc-dashboard-redesign .rc-subscription-progress-track > .rc-subscription-progress-fill {
              display: block !important;
              position: absolute !important;
              inset: 0 auto 0 0 !important;
              height: 100% !important;
              min-height: 100% !important;
              background: linear-gradient(90deg, #ff6500 0%, #ff9a3d 100%) !important;
              background-image: linear-gradient(90deg, #ff6500 0%, #ff9a3d 100%) !important;
              opacity: 1 !important;
              border: 0 !important;
              border-radius: 9999px !important;
              box-shadow: none !important;
              z-index: 1 !important;
            }
            .rc-dashboard-redesign .rc-subscription-breakdown-title {
              color: #d6dbe5 !important;
              font-size: 20px !important;
              font-weight: 600 !important;
              letter-spacing: -.03em !important;
              text-transform: none;
            }
            .rc-dashboard-redesign .rc-subscription-breakdown-subtitle {
              color: #9ca6b5 !important;
              font-size: 14px !important;
              font-weight: 400 !important;
              margin-top: 6px !important;
            }
            .rc-dashboard-redesign .rc-subscription-period-label {
              color: #d4d9e2 !important;
              font-size: 15px !important;
              font-weight: 400 !important;
            }
            .rc-dashboard-redesign .rc-subscription-period-value {
              color: #f8fafc !important;
              font-size: 15px !important;
              font-weight: 600 !important;
            }
            .rc-dashboard-redesign .rc-subscription-period-percent {
              color: #9ca6b5 !important;
              font-weight: 400 !important;
              margin-left: 8px;
            }
            @media (max-width: 640px) {
              .rc-dashboard-redesign .rc-subscription-breakdown-card { padding: 22px 18px !important; border-radius: 16px !important; }
              .rc-dashboard-redesign .rc-subscription-breakdown-title { font-size: 18px !important; }
              .rc-dashboard-redesign .rc-subscription-breakdown-subtitle { font-size: 13px !important; }
            }
            .rc-dashboard-redesign .bg-\\[\\#111827\\] { background-color: #151515 !important; }
            .rc-dashboard-redesign .border-\\[\\#087BEB\\] { border-color: rgba(8,123,235,.48) !important; }
            .rc-dashboard-redesign .text-\\[\\#087BEB\\] { color: #1597ff !important; }
            .rc-dashboard-redesign select,
            .rc-dashboard-redesign input { background-color: #101010 !important; border-color: rgba(8,123,235,.45) !important; color: #fff !important; }
            .rc-dashboard-redesign .text-gray-400 { color: #aaa !important; }
            .rc-dashboard-redesign .text-white { color: #f7f5f2 !important; }
            .rc-dashboard-redesign .border-t { border-color: rgba(255,255,255,.13) !important; }
            @media (max-width: 1023px) {
              .rc-dashboard-redesign > .mb-4 { min-height: 230px; padding: 26px 24px !important; }
              .rc-dashboard-redesign > .mb-4:after { left: 24px; }
            }
            @media (max-width: 640px) {
              .rc-dashboard-redesign { padding: 0 !important; }
              .rc-dashboard-redesign > .mb-4 { min-height: 220px; padding: 24px 18px !important; }
              .rc-dashboard-redesign > .mb-4:after { left: 18px; top: 20px; font-size: 8px; }
              .rc-dashboard-redesign > .mb-4 h3 { margin-top: 24px; font-size: 38px !important; }
              .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 { gap: 10px !important; }
              .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div { min-height: 128px; padding: 16px !important; border-radius: 12px !important; }
            }

            /* RC FITNESS dashboard visual refresh — styling only */
            .rc-dashboard-redesign {
              --rc-blue: #087BEB;
              --rc-orange: #FF6500;
              color: #F8FAFC !important;
              background: #080D18 !important;
              padding: 16px !important;
              border-radius: 18px !important;
              overflow: visible !important;
            }
            .rc-dashboard-redesign > .mb-4 {
              min-height: clamp(150px, 17vw, 205px) !important;
              margin: 0 0 14px !important;
              padding: clamp(24px, 3vw, 38px) !important;
              border: 1px solid rgba(8,123,235,.28) !important;
              border-radius: 18px !important;
              background:
                radial-gradient(ellipse at 82% 20%, rgba(255,101,0,.28), transparent 38%),
                radial-gradient(ellipse at 25% 90%, rgba(8,123,235,.22), transparent 42%),
                linear-gradient(112deg,#101d31 0%,#13243b 48%,#261b1a 100%) !important;
              box-shadow: inset 0 1px 0 rgba(255,255,255,.06), 0 14px 34px rgba(0,0,0,.2) !important;
            }
            .rc-dashboard-redesign > .mb-4:before {
              content: "STRONGER";
              right: 1% !important;
              top: 12% !important;
              color: rgba(255,101,0,.13) !important;
              font-size: clamp(62px, 10vw, 142px) !important;
              letter-spacing: -.09em !important;
            }
            .rc-dashboard-redesign > .mb-4 h3 {
              margin-top: 0 !important;
              font-size: clamp(34px, 4vw, 56px) !important;
              line-height: .98 !important;
              letter-spacing: -.065em !important;
              text-shadow: 0 4px 24px rgba(0,0,0,.22);
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 {
              gap: 12px !important;
              margin: 0 0 18px !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div {
              min-height: 126px !important;
              padding: 16px !important;
              border: 1px solid rgba(8,123,235,.22) !important;
              border-radius: 14px !important;
              background:
                radial-gradient(ellipse at 100% 100%, rgba(255,101,0,.10), transparent 52%),
                linear-gradient(145deg,#142236 0%,#111827 72%,#17191e 100%) !important;
              box-shadow: inset 0 2px 0 rgba(8,123,235,.75), 0 8px 24px rgba(0,0,0,.18) !important;
              transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div:nth-child(even) {
              box-shadow: inset 0 2px 0 rgba(255,101,0,.85), 0 8px 24px rgba(0,0,0,.18) !important;
              border-color: rgba(255,101,0,.2) !important;
              background:
                radial-gradient(ellipse at 100% 100%, rgba(255,101,0,.14), transparent 54%),
                linear-gradient(145deg,#211c1a 0%,#17191e 70%,#111827 100%) !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div:hover {
              transform: translateY(-3px) !important;
              border-color: rgba(8,123,235,.58) !important;
              box-shadow: inset 0 2px 0 #087BEB, 0 14px 28px rgba(8,123,235,.12) !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div:nth-child(even):hover {
              border-color: rgba(255,101,0,.58) !important;
              box-shadow: inset 0 2px 0 #FF6500, 0 14px 28px rgba(255,101,0,.10) !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div h3 {
              margin-top: 14px !important;
              font-size: clamp(26px,2.2vw,34px) !important;
              letter-spacing: -.055em !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div p {
              color: #9BA8BA !important;
              font-size: 9px !important;
              letter-spacing: .16em !important;
            }
            /* Main dashboard panels */
            .rc-dashboard-redesign .lg\\:col-span-5,
            .rc-dashboard-redesign .lg\\:col-span-7,
            .rc-dashboard-redesign .lg\\:col-span-3,
            .rc-dashboard-redesign .lg\\:col-span-4 { min-width: 0; }
            .rc-dashboard-redesign .lg\\:col-span-5,
            .rc-dashboard-redesign .lg\\:col-span-3 > div,
            .rc-dashboard-redesign .lg\\:col-span-4 > div,
            .rc-dashboard-redesign .rc-subscription-breakdown-card,
            .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2 > div {
              border: 1px solid rgba(117,145,181,.17) !important;
              border-radius: 14px !important;
              background: linear-gradient(145deg,#121b29 0%,#111827 56%,#17191e 100%) !important;
              box-shadow: 0 10px 28px rgba(0,0,0,.20) !important;
            }
            .rc-dashboard-redesign > .grid.grid-cols-1.lg\\:grid-cols-12 > .lg\\:col-span-5 {
              border-top: 2px solid #087BEB !important;
              padding: 20px !important;
            }
            .rc-dashboard-redesign .lg\\:col-span-3 > div,
            .rc-dashboard-redesign .lg\\:col-span-4 > div {
              padding: 16px !important;
            }
            .rc-dashboard-redesign h3 {
              color: #F8FAFC !important;
              letter-spacing: -.035em;
            }
            .rc-dashboard-redesign button {
              transition: transform .18s ease, filter .18s ease, border-color .18s ease !important;
            }
            .rc-dashboard-redesign button:hover { filter: brightness(1.08); transform: translateY(-1px); }
            .rc-dashboard-redesign select,
            .rc-dashboard-redesign input {
              background-color: #0D1726 !important;
              border-color: rgba(8,123,235,.32) !important;
              color: #F8FAFC !important;
              border-radius: 8px !important;
            }
            .rc-dashboard-redesign .bg-gray-800 {
              background: #172538 !important;
            }
            .rc-dashboard-redesign .border-t,
            .rc-dashboard-redesign .border-b {
              border-color: rgba(148,163,184,.16) !important;
            }
            .rc-dashboard-redesign .rc-subscription-breakdown-card {
              padding: 20px 22px !important;
            }
            .rc-dashboard-redesign .rc-revenue-progress-track,
            .rc-dashboard-redesign .rc-subscription-progress-track {
              background: #26364A !important;
              border-radius: 999px !important;
            }
            .rc-dashboard-redesign .rc-revenue-progress-fill,
            .rc-dashboard-redesign .rc-subscription-progress-fill {
              background: linear-gradient(90deg,#087BEB 0%,#FF6500 100%) !important;
              border-radius: 999px !important;
            }
            .rc-dashboard-redesign .text-gray-400 { color: #9BA8BA !important; }
            .rc-dashboard-redesign .text-gray-300 { color: #C7D2E0 !important; }
            @media (max-width: 1023px) {
              .rc-dashboard-redesign { padding: 12px !important; }
              .rc-dashboard-redesign > .mb-4 { min-height: 170px !important; }
            }
            @media (max-width: 640px) {
              .rc-dashboard-redesign { padding: 8px !important; border-radius: 12px !important; }
              .rc-dashboard-redesign > .mb-4 { min-height: 150px !important; padding: 20px !important; border-radius: 14px !important; }
              .rc-dashboard-redesign > .mb-4 h3 { font-size: 34px !important; }
              .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 { gap: 10px !important; }
              .rc-dashboard-redesign > .grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-5 > div { min-height: 112px !important; padding: 13px !important; border-radius: 12px !important; }
              .rc-dashboard-redesign > .grid.grid-cols-1.lg\\:grid-cols-12 > .lg\\:col-span-5 { padding: 14px !important; }
            }

          `}</style>
          {/* Editorial hero: presentation only; branch context remains visible */}
          <div className="mb-4">
            <div className="relative z-10 max-w-2xl">
              <h3 className="text-xl text-gray-300 font-medium">FORGE<br />YOUR &nbsp; BEST  &nbsp;SELF</h3>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            {isLoadingStats ? (
              // Shimmer effect for loading stats cards
              Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="bg-[#111827] rounded-xl shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <Shimmer className="w-12 h-12 rounded-lg" />
                  </div>
                  <Shimmer className="h-8 w-24 mb-2" />
                  <Shimmer className="h-4 w-32" />
                </div>
              ))
            ) : (
              statsCards.map((card, index) => {
                const Icon = card.icon;
                const isInactiveCard = card.title === 'InActive Members';
                return (
                  <div
                    key={index}
                    className={`bg-[#111827] rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow duration-200 ${isInactiveCard ? 'cursor-pointer hover:bg-gray-800' : ''}`}
                    onClick={() => {
                      if (isInactiveCard) {
                        setShowInactiveMembersModal(true);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`${card.color} p-3 rounded-lg`}>
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">{card.value}</h3>
                    <p className="text-white text-sm">{card.title}</p>
                  </div>
                );
              })
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Member Growth Chart - Takes 5 columns (wider) */}
            <div className="lg:col-span-5 bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">Member Growth</h3>
                <div className="flex items-center gap-3">
                  {/* Year Dropdown */}
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    className="bg-[#111827] text-white text-sm rounded-lg px-3 py-1.5 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-[#087BEB] cursor-pointer"
                  >
                    {getAvailableYears().map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  <TrendingUp className="h-5 w-5 text-[#087BEB]" />
                </div>
              </div>
              <div className="h-52">
                {isLoadingStats ? (
                  <div className="space-y-3 h-full flex flex-col justify-end pb-6">
                    <div className="flex items-end justify-between h-full gap-2">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <Shimmer key={i} className="flex-1" style={{ height: `${Math.random() * 70 + 30}%` }} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <Line
                    key={`member-growth-${selectedBranch}-${selectedYear}-${dashboardStats ? 'api' : 'fallback'}`}
                    data={getMemberGrowthChartData()}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          display: false, // Hide default legend since we use custom cards
                        },
                        tooltip: {
                          backgroundColor: 'rgba(42, 48, 55, 0.9)',
                          titleColor: '#fff',
                          bodyColor: '#e5e7eb',
                          borderColor: '#374151',
                          borderWidth: 1,
                          padding: 10,
                          displayColors: true,
                          callbacks: {
                            title: function (tooltipItems) {
                              return tooltipItems[0].label;
                            },
                            label: function (context) {
                              const datasetLabel = context.dataset.label || '';
                              const value = context.parsed.y || 0;
                              return `${datasetLabel}: ${value} members`;
                            }
                          }
                        }
                      },
                      scales: {
                        x: {
                          grid: {
                            color: 'rgba(75, 85, 99, 0.2)',
                          },
                          ticks: {
                            color: '#9ca3af'
                          }
                        },
                        y: {
                          grid: {
                            color: 'rgba(75, 85, 99, 0.2)',
                          },
                          ticks: {
                            color: '#9ca3af',
                            callback: function (value) {
                              return value;
                            }
                          }
                        }
                      }
                    }}
                  />
                )}
              </div>

              {/* Member Statistics under the chart */}
              <div className="mt-20 grid grid-cols-2 gap-4 pt-4 border-t border-gray-600">
                {(() => {
                  const chartData = getMemberGrowthChartData();
                  const newMembersDataset = chartData.datasets.find((d: any) => d.label === 'New Members');
                  const cumulativeDataset = chartData.datasets.find((d: any) => d.label === 'Cumulative Total');

                  // Get the latest month's data (last non-zero value or last value)
                  const getLatestValue = (data: number[]) => {
                    for (let i = data.length - 1; i >= 0; i--) {
                      if (data[i] > 0) return data[i];
                    }
                    return data[data.length - 1] || 0;
                  };

                  const latestNewMembers = newMembersDataset ? getLatestValue(newMembersDataset.data as number[]) : 0;
                  const latestCumulative = cumulativeDataset ? getLatestValue(cumulativeDataset.data as number[]) : 0;

                  return (
                    <>
                      <button
                        onClick={() => setChartVisibility(prev => ({ ...prev, newMembers: !prev.newMembers }))}
                        className={`bg-gray-800 rounded-lg p-3 transition-all duration-200 hover:scale-105 cursor-pointer border-2 ${chartVisibility.newMembers
                          ? 'border-[#087BEB] shadow-lg shadow-[#087BEB]/20'
                          : 'border-[#087BEB] border-opacity-30 hover:border-gray-600'
                          }`}
                      >
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full transition-all duration-200 ${chartVisibility.newMembers ? 'bg-[#087BEB]' : 'bg-gray-500'
                            }`}></div>
                          <span className={`text-xs transition-colors duration-200 ${chartVisibility.newMembers ? 'text-[#087BEB]' : 'text-gray-400'
                            }`}>New Members</span>
                        </div>
                        <p className={`text-lg font-semibold mt-1 transition-colors duration-200 ${chartVisibility.newMembers ? 'text-white' : 'text-gray-500'
                          }`}>
                          {isLoadingStats ? <Shimmer className="h-6 w-16" /> : latestNewMembers.toLocaleString()}
                        </p>
                      </button>
                      <button
                        onClick={() => setChartVisibility(prev => ({ ...prev, cumulativeTotal: !prev.cumulativeTotal }))}
                        className={`bg-gray-800 rounded-lg p-3 transition-all duration-200 hover:scale-105 cursor-pointer border-2 ${chartVisibility.cumulativeTotal
                          ? 'border-[#3b82f6] shadow-lg shadow-[#3b82f6]/20'
                          : 'border-[#087BEB] border-opacity-30 hover:border-gray-600'
                          }`}
                      >
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full transition-all duration-200 ${chartVisibility.cumulativeTotal ? 'bg-[#3b82f6]' : 'bg-gray-500'
                            }`}></div>
                          <span className={`text-xs transition-colors duration-200 ${chartVisibility.cumulativeTotal ? 'text-[#3b82f6]' : 'text-gray-400'
                            }`}>Cumulative Total</span>
                        </div>
                        <p className={`text-lg font-semibold mt-1 transition-colors duration-200 ${chartVisibility.cumulativeTotal ? 'text-white' : 'text-gray-500'
                          }`}>
                          {isLoadingStats ? <Shimmer className="h-6 w-16" /> : latestCumulative.toLocaleString()}
                        </p>
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Right Column Wrapper - Takes 7 columns */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* Top Row: Enquiry and Expiring Members */}
              <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
                {/* Enquiry - Takes 3 of 7 columns */}
                <div className="lg:col-span-3">
                  {/* Enquiry Card */}
                  <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-4 h-fit">
                    <h3 className="text-lg font-semibold text-white mb-4">Enquiry</h3>
                    <div className="flex flex-col gap-3">
                      <button
                        onClick={async () => {
                          setShowEnquiryModal(true);
                          // Auto-select branch if only one exists
                          if (branches.length === 1) {
                            const branchId = branches[0].id;
                            setEnquiryForm(prev => ({ ...prev, branchId, planId: 0 }));
                            setIsLoadingEnquirySubscriptions(true);
                            try {
                              const response = await fetchSubscriptionsByBranch(branchId);
                              if (response && Array.isArray(response.subscriptions)) {
                                const activeSubs = response.subscriptions.filter((sub: any) => sub.isActive === true);
                                setEnquirySubscriptions(activeSubs);
                              } else {
                                setEnquirySubscriptions([]);
                              }
                            } catch (error) {
                              console.error('Error loading subscriptions:', error);
                              setEnquirySubscriptions([]);
                            } finally {
                              setIsLoadingEnquirySubscriptions(false);
                            }
                          }
                        }}
                        className="group w-full min-h-[54px] bg-[#17263A] hover:bg-[#1D3550] border border-[#087BEB]/35 hover:border-[#087BEB]/70 text-white px-4 py-3 rounded-xl flex items-center justify-start gap-3 transition-colors duration-200 shadow-none"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#087BEB] text-white"><Plus className="h-5 w-5" /></span>
                        <span className="text-sm font-semibold">Add a new enquiry</span>
                      </button>
                      <button
                        onClick={async () => {
                          setShowEnquiryStatusModal(true);
                          setIsLoadingEnquiries(true);
                          try {
                            const response = await fetch(
                              buildApiUrl('/api/enquiry/all'),
                              createFetchOptions('GET', undefined, true)
                            );
                            if (response.ok) {
                              const data = await response.json();
                              const mappedData = data.map((item: any) => ({
                                id: item.id,
                                name: item.name,
                                phone: item.phoneNumber,
                                email: item.email || '',
                                branchId: item.branchId,
                                branchName: item.branchName,
                                subscriptionId: item.subscriptionId,
                                planName: item.planName,
                                staffName: item.staffName,
                                remarks: item.remarks || '',
                                status: item.status.toLowerCase() as 'enquired' | 'interested' | 'not_interested',
                                followedUpDate: item.followedUpDate,
                                createdAt: item.createdAt,
                                updatedAt: item.updatedAt,
                                history: item.history || []
                              }));
                              setEnquiryList(mappedData);
                            } else {
                              setToastMessage('Failed to fetch enquiries');
                              setToastType('error');
                              setShowToast(true);
                            }
                          } catch (error) {
                            console.error('Error fetching enquiries:', error);
                            setToastMessage('An error occurred while fetching enquiries');
                            setToastType('error');
                            setShowToast(true);
                          } finally {
                            setIsLoadingEnquiries(false);
                          }
                        }}
                        className="group w-full min-h-[54px] bg-[#17263A] hover:bg-[#1D3550] border border-white/10 hover:border-[#087BEB]/60 text-white px-4 py-3 rounded-xl flex items-center justify-start gap-3 transition-colors duration-200 shadow-none"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#087BEB]/15 text-[#1597FF]"><Users className="h-5 w-5" /></span>
                        <span className="text-sm font-semibold">View enquiries</span>
                      </button>
                      <button
                        onClick={async () => {
                          setShowEnquiryReportsModal(true);
                          setIsLoadingEnquiryReports(true);
                          setFollowupsPage(0);
                          try {
                            const response = await fetch(
                              buildApiUrl('/api/enquiry/reports'),
                              createFetchOptions('GET', undefined, true)
                            );
                            if (response.ok) {
                              const data = await response.json();
                              setEnquiryReportsStats({
                                totalEnquired: data.totalEnquired || 0,
                                enquiredThisMonth: data.totalEnquiredThisMonth || 0,
                                totalInterested: data.totalInterested || 0,
                                registeredSuccessfully: data.totalRegistered || 0
                              });
                              const mappedFollowups = (data.upcomingFollowUps || []).map((item: any) => ({
                                date: item.date,
                                name: item.name,
                                phone: item.phoneNumber,
                                notes: item.notes || ''
                              }));
                              setUpcomingFollowups(mappedFollowups);
                            } else {
                              setToastMessage('Failed to fetch enquiry reports');
                              setToastType('error');
                              setShowToast(true);
                            }
                          } catch (error) {
                            console.error('Error fetching enquiry reports:', error);
                            setToastMessage('An error occurred while fetching enquiry reports');
                            setToastType('error');
                            setShowToast(true);
                          } finally {
                            setIsLoadingEnquiryReports(false);
                          }
                        }}
                        className="group w-full min-h-[54px] bg-[#17263A] hover:bg-[#1D3550] border border-white/10 hover:border-[#FF6500]/60 text-white px-4 py-3 rounded-xl flex items-center justify-start gap-3 transition-colors duration-200 shadow-none"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF6500]/15 text-[#FF8A00]"><TrendingUp className="h-5 w-5" /></span>
                        <span className="text-sm font-semibold">Enquiry insights</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expiring Members Stats - Takes 4 of 7 columns */}
                <div className="lg:col-span-4">
                  <ExpiringMembersStats
                    selectedBranch={selectedBranch}
                    onViewAll={() => setShowExpiringMembersModal(true)}
                  />
                </div>
              </div>

              {/* Birthday Card */}
              <div className="w-full">
                <div className="bg-gradient-to-br from-[#111827] via-[#111827] to-[#0f172a] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-4 relative overflow-hidden h-fit">
                  {/* Decorative elements */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-yellow-500/10 to-transparent rounded-full -translate-y-12 translate-x-12"></div>
                  <div className="absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-pink-500/10 to-transparent rounded-full translate-y-10 -translate-x-10"></div>

                  <div className="relative z-10">
                    <div className="flex items-center space-x-2 mb-4">
                      <div className="bg-gradient-to-br from-yellow-400 to-orange-500 p-2 rounded-lg shadow-lg">
                        <Award className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">🎉 Birthdays</h3>
                        <p className="text-xs text-gray-400">This month</p>
                      </div>
                    </div>

                    {isLoadingBirthdays ? (
                      <div className="bg-gradient-to-br from-yellow-400/10 via-pink-500/10 to-purple-500/10 rounded-lg p-6 border border-yellow-500/20">
                        <div className="flex items-center justify-between px-8">
                          <div className="flex-1 space-y-3">
                            <div className="flex items-center space-x-2">
                              <Shimmer className="h-6 w-32" />
                              <Shimmer className="h-5 w-16 rounded-full" />
                            </div>
                            <Shimmer className="h-4 w-24" />
                          </div>
                          <div className="flex flex-col items-center justify-center ml-4">
                            <Shimmer className="h-10 w-12 mb-2" />
                            <Shimmer className="h-3 w-12" />
                          </div>
                        </div>
                      </div>
                    ) : birthdaysError ? (
                      <div className="flex items-center justify-center h-32">
                        <div className="flex flex-col items-center space-y-2">
                          <AlertTriangle className="h-8 w-8 text-red-400" />
                          <div className="text-red-400 text-xs text-center">
                            <p className="font-medium">Failed to load</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-8 gap-4">
                        {/* 1. Carousel - Spans 4 columns */}
                        <div className="lg:col-span-4 relative min-h-[140px]">
                          {(() => {
                            const filteredBirthdays = birthdays.filter(b => selectedBranch === 'All Branches' || b.branchName === selectedBranch);

                            if (filteredBirthdays.length === 0) {
                              return (
                                <div className="flex items-center justify-center h-full bg-gray-800/30 rounded-lg border border-[#087BEB] border-opacity-30">
                                  <div className="flex flex-col items-center space-y-2">
                                    <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                                      <Award className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <div className="text-gray-400 text-xs text-center">
                                      <p className="font-medium">No birthdays</p>
                                    </div>
                                  </div>
                                </div>
                              );
                            }

                            // Ensure index is valid for filtered list
                            const safeIndex = currentBirthdayIndex >= filteredBirthdays.length ? 0 : currentBirthdayIndex;

                            return (
                              <div className="relative h-full flex flex-col justify-center">
                                <div className="overflow-hidden rounded-lg h-full">
                                  <div
                                    className="flex h-full transition-transform duration-500 ease-out"
                                    style={{ transform: `translateX(-${safeIndex * 100}%)` }}
                                  >
                                    {filteredBirthdays.map((birthday, index) => {
                                      const birthDate = new Date(birthday.dateOfBirth);
                                      const today = new Date();
                                      let age = today.getFullYear() - birthDate.getFullYear();
                                      const monthDiff = today.getMonth() - birthDate.getMonth();
                                      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                                        age--;
                                      }
                                      const fullDate = birthDate.toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric'
                                      });

                                      return (
                                        <div key={index} className="min-w-full h-full p-1">
                                          <div
                                            onClick={() => setShowBirthdayModal(true)}
                                            className="bg-[#111827] rounded-lg p-5 border border-[#087BEB] border-opacity-30 cursor-pointer hover:border-[#FF8A00]/50 transition-all duration-200 h-full flex flex-col justify-center relative overflow-hidden group shadow-lg"
                                          >
                                            {/* Gradient Overlay */}
                                            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-orange-500/5 opacity-50"></div>

                                            <div className="relative z-10 flex items-center justify-between px-4">
                                              {/* Left: Info */}
                                              <div className="flex flex-col items-start gap-2">
                                                <div className="flex items-center gap-3">
                                                  <h4 className="text-xl font-bold text-white uppercase tracking-wide">
                                                    {birthday.name.length > 15 ? birthday.name.substring(0, 15) + '...' : birthday.name}
                                                  </h4>
                                                  <span className="px-3 py-1 bg-[#243449] text-[#FF8A00] text-xs font-semibold rounded-full border border-[#FF8A00]/20">
                                                    {birthday.userRole}
                                                  </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-gray-400 text-sm">
                                                  <Calendar className="h-4 w-4 text-gray-500" />
                                                  <span className="font-medium tracking-wide">{fullDate}</span>
                                                </div>
                                              </div>

                                              {/* Right: Age */}
                                              <div className="flex flex-col items-center justify-center pl-4 border-l border-[#087BEB] border-opacity-30">
                                                <span className="text-5xl font-bold text-[#FF8A00] leading-none mb-1">
                                                  {age}
                                                </span>
                                                <span className="text-xs text-gray-400 font-medium tracking-wider uppercase">
                                                  years
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Navigation and Dots */}
                                {filteredBirthdays.length > 1 && (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setCurrentBirthdayIndex(prev => prev === 0 ? filteredBirthdays.length - 1 : prev - 1);
                                      }}
                                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-[#111827] text-gray-400 hover:text-white hover:bg-gray-700 border border-[#087BEB] border-opacity-30 shadow-lg z-20 transition-all"
                                    >
                                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                      </svg>
                                    </button>

                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setCurrentBirthdayIndex(prev => (prev + 1) % filteredBirthdays.length);
                                      }}
                                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-[#111827] text-gray-400 hover:text-white hover:bg-gray-700 border border-[#087BEB] border-opacity-30 shadow-lg z-20 transition-all"
                                    >
                                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                      </svg>
                                    </button>

                                    <div className="flex justify-center space-x-1.5 mt-3 absolute -bottom-1 left-0 right-0">
                                      {filteredBirthdays.map((_, index) => (
                                        <button
                                          key={index}
                                          onClick={(e) => { e.stopPropagation(); setCurrentBirthdayIndex(index); }}
                                          className={`h-1.5 rounded-full transition-all duration-300 ${index === safeIndex
                                            ? 'w-6 bg-[#FF8A00]'
                                            : 'w-1.5 bg-gray-600 hover:bg-gray-500'
                                            }`}
                                        />
                                      ))}
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })()}
                        </div>

                        {/* Calculate Stats */}
                        {(() => {
                          // Use local calendar dates and mutually exclusive ranges so each
                          // birthday is counted in exactly one card.
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);

                          // Filter birthdays by selected branch
                          const filteredBirthdays = birthdays.filter(birthday =>
                            selectedBranch === 'All Branches' || birthday.branchName === selectedBranch
                          );

                          const getUpcomingBirthdayDays = (dateOfBirth: string): number | null => {
                            const dob = new Date(dateOfBirth);
                            if (Number.isNaN(dob.getTime())) return null;

                            // Build this year's birthday using local date components.
                            let upcoming = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
                            upcoming.setHours(0, 0, 0, 0);

                            // If this year's birthday has passed, use next year's birthday.
                            if (upcoming < today) {
                              upcoming = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
                              upcoming.setHours(0, 0, 0, 0);
                            }

                            return Math.round((upcoming.getTime() - today.getTime()) / 86400000);
                          };

                          const birthdayDayOffsets = filteredBirthdays.map(birthday =>
                            getUpcomingBirthdayDays(birthday.dateOfBirth)
                          );

                          const todayCount = birthdayDayOffsets.filter(days => days === 0).length;
                          const tomorrowCount = birthdayDayOffsets.filter(days => days === 1).length;

                          // Week excludes today and tomorrow: birthdays 2–7 days away.
                          const weekCount = birthdayDayOffsets.filter(
                            days => days !== null && days >= 2 && days <= 7
                          ).length;

                          // Month excludes today, tomorrow, and the next 7 days.
                          // This counts the remaining birthdays in the current-month API result.
                          const daysRemainingInCurrentMonth = new Date(
                            today.getFullYear(), today.getMonth() + 1, 0
                          ).getDate() - today.getDate();
                          const monthCount = birthdayDayOffsets.filter(
                            days => days !== null && days >= 8 && days <= daysRemainingInCurrentMonth
                          ).length;

                          return (
                            <>
                              {/* 2. Today */}
                              <div className="bg-[#111827] rounded-lg border border-[#087BEB] border-opacity-30 p-4 flex flex-col items-center justify-center">
                                <p className="text-gray-400 text-xs font-medium uppercase mb-1">Today</p>
                                <p className="text-3xl font-bold text-yellow-400">{todayCount}</p>
                              </div>

                              {/* 3. Tomorrow */}
                              <div className="bg-[#111827] rounded-lg border border-[#087BEB] border-opacity-30 p-4 flex flex-col items-center justify-center">
                                <p className="text-gray-400 text-xs font-medium uppercase mb-1">Tomorrow</p>
                                <p className="text-3xl font-bold text-[#087BEB]">{tomorrowCount}</p>
                              </div>

                              {/* 4. Week */}
                              <div className="bg-[#111827] rounded-lg border border-[#087BEB] border-opacity-30 p-4 flex flex-col items-center justify-center">
                                <p className="text-gray-400 text-xs font-medium uppercase mb-1">Week</p>
                                <p className="text-3xl font-bold text-purple-400">{weekCount}</p>
                              </div>

                              {/* 5. Month */}
                              <div className="bg-[#1f2933] rounded-lg border border-[#087BEB] border-opacity-30 p-4 flex flex-col items-center justify-center">
                                <p className="text-gray-400 text-xs font-medium uppercase mb-1">Month</p>
                                <p className="text-3xl font-bold text-green-400">{monthCount}</p>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Revenue Charts Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Subscription Revenue */}
            <div className="rc-subscription-breakdown-card relative overflow-hidden">
              <div className="flex items-start gap-4 mb-9 relative z-10">
                <span className="mt-2.5 h-4 w-4 shrink-0 rounded-full bg-[#087BEB]"></span>
                <div>
                  <h3 className="rc-subscription-breakdown-title">Subscription Breakdown</h3>
                  <p className="rc-subscription-breakdown-subtitle mt-3">Distribution by duration</p>
                </div>
              </div>
              <div className="relative z-10 space-y-6">
                {isLoadingStats ? (
                  <div className="space-y-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Shimmer className="h-4 w-20" />
                          <Shimmer className="h-4 w-24" />
                        </div>
                        <Shimmer className="h-3 w-full rounded-full" />
                      </div>
                    ))}
                  </div>
                ) : (() => {
                  // Calculate revenue by time periods
                  const calculateRevenueByPeriod = () => {
                    const periods = {
                      daily: { revenue: 0, memberCount: 0, color: '#087BEB' },
                      weekly: { revenue: 0, memberCount: 0, color: '#3B82F6' },
                      monthly: { revenue: 0, memberCount: 0, color: '#FF6500' },
                      yearly: { revenue: 0, memberCount: 0, color: '#EF4444' }
                    };

                    if (!dashboardStats || !dashboardStats.branchWiseStats) {
                      return periods;
                    }

                    let subscriptionData: { [key: string]: { revenue: number; memberCount: number } } = {};

                    if (selectedBranch === 'All Branches') {
                      dashboardStats.branchWiseStats.forEach((branch: any) => {
                        if (branch.subscriptionRevenue && Array.isArray(branch.subscriptionRevenue)) {
                          branch.subscriptionRevenue.forEach((sub: any) => {
                            if (!subscriptionData[sub.subscriptionType]) {
                              subscriptionData[sub.subscriptionType] = { revenue: 0, memberCount: 0 };
                            }
                            subscriptionData[sub.subscriptionType].revenue += sub.revenue;
                            subscriptionData[sub.subscriptionType].memberCount += sub.memberCount;
                          });
                        }
                      });
                    } else {
                      const branchData = dashboardStats.branchWiseStats.find(
                        (branch: any) => branch.branchName === selectedBranch
                      );

                      if (branchData && branchData.subscriptionRevenue) {
                        branchData.subscriptionRevenue.forEach((sub: any) => {
                          subscriptionData[sub.subscriptionType] = {
                            revenue: sub.revenue,
                            memberCount: sub.memberCount
                          };
                        });
                      }
                    }

                    // Map subscription types to time periods
                    Object.entries(subscriptionData).forEach(([type, data]) => {
                      const lowerType = type.toLowerCase();
                      if (lowerType.includes('daily') || lowerType.includes('day')) {
                        periods.daily.revenue += data.revenue;
                        periods.daily.memberCount += data.memberCount;
                      } else if (lowerType.includes('weekly') || lowerType.includes('week')) {
                        periods.weekly.revenue += data.revenue;
                        periods.weekly.memberCount += data.memberCount;
                      } else if (lowerType.includes('monthly') || lowerType.includes('month')) {
                        periods.monthly.revenue += data.revenue;
                        periods.monthly.memberCount += data.memberCount;
                      } else if (lowerType.includes('yearly') || lowerType.includes('year') || lowerType.includes('annual')) {
                        periods.yearly.revenue += data.revenue;
                        periods.yearly.memberCount += data.memberCount;
                      } else {
                        // Default to monthly for quarterly or other types
                        periods.monthly.revenue += data.revenue;
                        periods.monthly.memberCount += data.memberCount;
                      }
                    });

                    return periods;
                  };

                  const periodData = calculateRevenueByPeriod();
                  const totalMembers = Object.values(periodData).reduce((sum, period) => sum + period.memberCount, 0);
                  const hasData = totalMembers > 0;

                  return hasData ? (
                    <div className="space-y-5">
                      {/* Daily Subscriptions */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="rc-subscription-period-label">Days</span>
                          <span className="rc-subscription-period-value">
                            {periodData.daily.memberCount}<span className="rc-subscription-period-percent">{totalMembers > 0 ? ((periodData.daily.memberCount / totalMembers) * 100).toFixed(1) : '0.0'}%</span>
                          </span>
                        </div>
                        <div className="rc-subscription-progress-track relative w-full h-3 overflow-hidden">
                          <div 
                            className="rc-subscription-progress-fill absolute top-0 left-0 h-full transition-all duration-500 ease-out"
                            style={{ 
                              width: `${totalMembers > 0 ? (periodData.daily.memberCount / totalMembers) * 100 : 0}%`,
                              backgroundImage: 'linear-gradient(90deg, #ff6500 0%, #ff9a3d 100%)' 
                            }}
                          >
                            
                          </div>
                        </div>
                      </div>

                      {/* Weekly Subscriptions */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="rc-subscription-period-label">Weeks</span>
                          <span className="rc-subscription-period-value">
                            {periodData.weekly.memberCount}<span className="rc-subscription-period-percent">{totalMembers > 0 ? ((periodData.weekly.memberCount / totalMembers) * 100).toFixed(1) : '0.0'}%</span>
                          </span>
                        </div>
                        <div className="rc-subscription-progress-track relative w-full h-3 overflow-hidden">
                          <div 
                            className="rc-subscription-progress-fill absolute top-0 left-0 h-full transition-all duration-500 ease-out"
                            style={{ 
                              width: `${totalMembers > 0 ? (periodData.weekly.memberCount / totalMembers) * 100 : 0}%`,
                              backgroundImage: 'linear-gradient(90deg, #ff6500 0%, #ff9a3d 100%)' 
                            }}
                          >
                            
                          </div>
                        </div>
                      </div>

                      {/* Monthly Subscriptions */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="rc-subscription-period-label">Months</span>
                          <span className="rc-subscription-period-value">
                            {periodData.monthly.memberCount}<span className="rc-subscription-period-percent">{totalMembers > 0 ? ((periodData.monthly.memberCount / totalMembers) * 100).toFixed(1) : '0.0'}%</span>
                          </span>
                        </div>
                        <div className="rc-subscription-progress-track relative w-full h-3 overflow-hidden">
                          <div 
                            className="rc-subscription-progress-fill rc-month-fill absolute top-0 left-0 h-full transition-all duration-500 ease-out"
                            style={{ 
                              width: `${totalMembers > 0 ? (periodData.monthly.memberCount / totalMembers) * 100 : 0}%`,
                              backgroundImage: 'linear-gradient(90deg, #ff6500 0%, #ff9a3d 100%)' 
                            }}
                          >
                            
                          </div>
                        </div>
                      </div>

                      {/* Yearly Subscriptions */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="rc-subscription-period-label">Years</span>
                          <span className="rc-subscription-period-value">
                            {periodData.yearly.memberCount}<span className="rc-subscription-period-percent">{totalMembers > 0 ? ((periodData.yearly.memberCount / totalMembers) * 100).toFixed(1) : '0.0'}%</span>
                          </span>
                        </div>
                        <div className="rc-subscription-progress-track relative w-full h-3 overflow-hidden">
                          <div 
                            className="rc-subscription-progress-fill rc-year-fill absolute top-0 left-0 h-full transition-all duration-500 ease-out"
                            style={{ 
                              width: `${totalMembers > 0 ? (periodData.yearly.memberCount / totalMembers) * 100 : 0}%`,
                              backgroundImage: 'linear-gradient(90deg, #ff6500 0%, #ff9a3d 100%)' 
                            }}
                          >
                            
                          </div>
                        </div>
                      </div>

                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-52">
                      <div className="text-center">
                        <div className="relative mb-4">
                          <div className="bg-gray-700/50 p-4 rounded-full inline-block">
                            <Users className="h-12 w-12 text-gray-500" />
                          </div>
                          <div className="absolute -top-1 -right-1 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                            <AlertTriangle className="h-3 w-3 text-white" />
                          </div>
                        </div>
                        <p className="text-gray-300 text-xl font-medium mb-1">No Subscription Data</p>
                        <p className="text-gray-500 text-base leading-relaxed">
                          {selectedBranch === 'All Branches'
                            ? 'No subscriptions recorded across all branches'
                            : `No subscriptions recorded for ${selectedBranch}`}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div >

            {/* Revenue Overview */}
            < div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6" >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-2.5 rounded-lg shadow-sm">
                    <IndianRupee className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Revenue Overview</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Financial performance summary</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 bg-gray-800/50 px-3 py-1.5 rounded-lg">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-gray-300 font-medium">Live Data</span>
                </div>
              </div>
              <div className="rc-revenue-chart w-full min-h-[13rem]">
                {RevenueChart}
              </div>
            </div >
          </div >

          {/* Add New User Modal */}
          {
            showAddModal && (
              <div className="fixed inset-0 bg-[#080D18] bg-opacity-70 z-50 flex items-center justify-center p-4">
                <div className="bg-[#111827] rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="p-6 border-b border-[#087BEB] border-opacity-30 flex justify-between items-center">
                    <div className="flex items-center space-x-3">
                      <div className="bg-[#087BEB] bg-opacity-20 p-2 rounded-full">
                        <Plus className="h-6 w-6 text-[#087BEB]" />
                      </div>
                      <h2 className="text-2xl font-bold text-white">Add New Member</h2>
                    </div>
                    <button
                      onClick={handleCloseModal}
                      className="text-gray-400 hover:text-white text-2xl"
                    >
                      <X />
                    </button>
                  </div>

                  <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                              className={`w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.name ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border-none'}`}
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
                              className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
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
                              className={`w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.email ? 'ring-1 ring-red-500' : 'focus:ring-[#087BEB]'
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
                                className={`w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-r-lg focus:outline-none focus:ring-1 ${validationErrors.phone ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border-none'}`}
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
                              className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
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
                          {/* Branch Location - Hidden when only one branch */}
                          {branches.length > 1 && (
                            <div>
                              <label className="block text-gray-400 text-sm mb-1">Branch Location</label>
                              <select
                                name="branch"
                                value={newUser.branch}
                                onChange={handleInputChange}
                                disabled={isLoadingBranches}
                                className={`w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.branch ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border-none'} disabled:opacity-50 disabled:cursor-not-allowed`}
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
                          {/* Hidden input to maintain branch value when dropdown is hidden */}
                          {branches.length === 1 && (
                            <input type="hidden" name="branch" value={newUser.branch} />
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
                              className={`w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.membershipPlan ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border-none'} disabled:opacity-50 disabled:cursor-not-allowed`}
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

                          {/* Discount Field */}
                          <div>
                            <div className="flex justify-between items-center">
                              <label className="block text-gray-400 text-sm mb-1">Discount (₹)</label>
                              {newUser.membershipPrice > 0 && newUser.discount && parseFloat(String(newUser.discount)) > 0 && (
                                <span className="text-yellow-400 text-sm font-medium mb-1 bg-yellow-400 bg-opacity-10 px-2 py-0.5 rounded">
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
                              className={`w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.discount ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border-none'} disabled:opacity-50 disabled:cursor-not-allowed`}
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

                          {/* Third: Assigned Trainer */}
                          <div>
                            <label className="block text-gray-400 text-sm mb-1">Assigned Trainer</label>
                            <select
                              name="trainer"
                              value={newUser.trainerId || ''}
                              onChange={handleInputChange}
                              disabled={!newUser.branch}
                              className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none disabled:opacity-50 disabled:cursor-not-allowed"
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

                          {/* Payment Details */}
                          <div>
                            <label className="block text-gray-400 text-sm mb-1">Payment Method</label>
                            <select
                              name="paymentMethod"
                              value={newUser.paymentMethod}
                              onChange={handleInputChange}
                              className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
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
                            <div className="space-y-4 p-4 bg-[#111827] rounded-lg border border-purple-500/30">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-sm font-semibold text-purple-400 uppercase tracking-wide">Payment Methods</span>
                              </div>

                              {newUser.paymentMethods.map((method, index) => (
                                <div key={index} className="space-y-2 p-3 bg-[#162235] rounded-lg">
                                  <label className="block text-gray-400 text-xs mb-1">Method {index + 1}</label>
                                  <select
                                    value={method.paymentMethod}
                                    onChange={(e) => {
                                      const updatedMethods = [...newUser.paymentMethods];
                                      updatedMethods[index].paymentMethod = e.target.value;
                                      setNewUser({ ...newUser, paymentMethods: updatedMethods });
                                    }}
                                    className="w-full h-10 bg-[#111827] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 border border-gray-600"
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
                                      className="w-full h-10 bg-[#111827] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 border border-gray-600"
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
                                className={`w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 ${validationErrors.cashReceived ? 'focus:ring-red-500 border border-red-500' : 'focus:ring-[#087BEB] border-none'}`}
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

                              {/* Due Date field - only show if there's a remaining amount */}
                              {newUser.membershipPrice > 0 && newUser.cashReceived && newUser.remainingAmount > 0 && (
                                <div className="mt-4">
                                  <label className="block text-gray-400 text-sm mb-1">Due Date</label>
                                  <div className="relative" ref={datePickerRef}>
                                    <input
                                      type="text"
                                      value={newUser.dueDate ? new Date(newUser.dueDate).toLocaleDateString() : ''}
                                      readOnly
                                      className="w-full h-10 bg-[#162235] text-white py-2 pl-3 pr-10 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none cursor-pointer"
                                      placeholder="Select due date"
                                      onClick={() => setShowDatePicker(!showDatePicker)}
                                    />
                                    <div
                                      className="absolute right-0 top-0 h-full pr-3 flex items-center cursor-pointer"
                                      onClick={() => setShowDatePicker(!showDatePicker)}
                                    >
                                      <Calendar className="h-5 w-5 text-[#087BEB]" />
                                    </div>

                                    {/* Custom Calendar Dropdown */}
                                    {showDatePicker && (
                                      <div className="absolute z-50 mt-1 w-full bg-[#111827] rounded-lg shadow-lg border border-[#087BEB] border-opacity-30 p-3">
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
                                        ${day.disabled ? 'text-gray-600 cursor-not-allowed' : 'text-white cursor-pointer hover:bg-[#243449]'} 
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
                            className="px-6 py-3 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-800 transition-colors duration-200"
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
                                : 'bg-[#087BEB] hover:bg-[#FF8A00] hover:scale-105 text-white font-bold shadow-lg'}`}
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
            )
          }

          {/* Create Class Modal */}
          {
            showCreateClassModal && (
              <div className="fixed inset-0 bg-[#080D18] bg-opacity-50 z-50 flex items-center justify-center p-4">
                <div className="bg-[#111827] rounded-xl shadow-2xl max-w-2xl w-full">
                  <div className="p-6 border-b border-[#087BEB] border-opacity-30">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-bold text-white">Create New Class</h2>
                      <button
                        onClick={() => setShowCreateClassModal(false)}
                        className="text-gray-400 hover:text-gray-200 text-2xl"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <div className="p-6 bg-[#111827] text-white">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-200 mb-2">Class Name</label>
                        <input
                          name="name"
                          type="text"
                          value={formData.name}
                          onChange={handleClassInputChange}
                          className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                          placeholder="Enter class name"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-200 mb-2">Class Type</label>
                        <select
                          name="type"
                          value={formData.type}
                          onChange={handleClassInputChange}
                          className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                          required
                        >
                          <option value="">Select type</option>
                          <option value="Yoga">Yoga</option>
                          <option value="HIIT">HIIT</option>
                          <option value="Strength">Strength</option>
                          <option value="Dance">Dance</option>
                          <option value="Cardio">Cardio</option>
                          <option value="Martial Arts">Martial Arts</option>
                          <option value="Pilates">Pilates</option>
                          <option value="CrossFit">CrossFit</option>
                        </select>
                      </div>
                      {/* Branch Selection - Hidden when only one branch */}
                      {branches.length > 1 && (
                        <div>
                          <label className="block text-sm font-medium text-gray-200 mb-2">Branch</label>
                          <select
                            name="branchId"
                            value={formData.branchId || ''}
                            onChange={handleClassInputChange}
                            className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                            required
                          >
                            <option value="">Select branch</option>
                            {isLoadingBranches ? (
                              <option disabled>Loading branches...</option>
                            ) : (
                              branches.map(branch => (
                                <option key={branch.id} value={branch.id}>
                                  {branch.name}
                                </option>
                              ))
                            )}
                          </select>
                        </div>
                      )}
                      {/* Hidden input to maintain branch value when dropdown is hidden */}
                      {branches.length === 1 && (
                        <input type="hidden" name="branchId" value={formData.branchId} />
                      )}
                      <div>
                        <label className="block text-sm font-medium text-gray-200 mb-2">Room</label>
                        <input
                          name="roomName"
                          type="text"
                          value={formData.roomName}
                          onChange={handleClassInputChange}
                          className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                          placeholder="Enter room name"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-200 mb-2">Date</label>
                        <CustomCalendar
                          value={formData.date}
                          onChange={(date) => handleClassInputChange({ target: { name: 'date', value: date } } as any)}
                          placeholder="Select class date"
                          minDate={new Date().toISOString().split('T')[0]}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-200 mb-2">Time</label>
                        <input
                          name="time"
                          type="time"
                          value={formData.time}
                          onChange={handleClassInputChange}
                          className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-200 mb-2">Duration (minutes)</label>
                        <input
                          name="duration"
                          type="number"
                          value={formData.duration}
                          onChange={handleClassInputChange}
                          className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                          required
                          min="1"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-200 mb-2">Capacity</label>
                          <input
                            type="number"
                            name="capacity"
                            value={formData.capacity}
                            onChange={handleClassInputChange}
                            className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                            placeholder="20"
                            min="1"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-200 mb-2">Branch</label>
                          <select
                            name="branchId"
                            value={formData.branchId}
                            onChange={handleClassInputChange}
                            className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                            required
                          >
                            <option value="">Select Branch</option>
                            {branches.map(branch => (
                              <option key={branch.id} value={branch.id}>{branch.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6">
                      <label className="block text-sm font-medium text-gray-200 mb-2">Description</label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleClassInputChange}
                        rows={3}
                        className="w-full px-4 py-3 bg-[#243449] border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#0665C5] focus:border-transparent text-white"
                        placeholder="Class description (optional)..."
                      />
                    </div>

                    <div className="mt-8 flex justify-end space-x-4">
                      <button
                        onClick={() => setShowCreateClassModal(false)}
                        className="px-6 py-3 border border-gray-600 text-gray-200 rounded-lg hover:bg-[#243449] transition-colors duration-200"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleCreateClass}
                        className="px-6 py-3 bg-[#087BEB] hover:bg-[#FF8A00] text-white rounded-lg transition-colors duration-200 font-medium"
                      >
                        Create Class
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          }

          {/* Add Staff Modal */}
          {
            showAddStaffModal && (
              <div className="fixed inset-0 bg-[#080D18] bg-opacity-70 z-50 flex items-center justify-center p-4">
                <div className="bg-[#111827] rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="p-6 border-b border-[#087BEB] border-opacity-30">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-bold text-white">Add New Staff</h2>
                      <button
                        onClick={() => setShowAddStaffModal(false)}
                        className="text-gray-400 hover:text-gray-300 text-2xl"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Personal Information */}
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                          <User className="h-5 w-5 mr-2 text-[#087BEB]" />
                          Personal Information
                        </h3>
                        <div className="space-y-4">
                          <div className="flex flex-col">
                            <label className="text-gray-400 text-sm mb-1">Full Name *</label>
                            <input
                              type="text"
                              name="name"
                              value={newStaff.name}
                              onChange={handleStaffInputChange}
                              placeholder="Enter full name"
                              className="w-full px-4 py-3 bg-[#162235] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                              required
                            />
                          </div>

                          <div className="flex flex-col">
                            <label className="text-gray-400 text-sm mb-1">Email Address</label>
                            <input
                              type="email"
                              name="email"
                              value={newStaff.email}
                              onChange={handleStaffInputChange}
                              placeholder="Enter email address (optional)"
                              className="w-full px-4 py-3 bg-[#162235] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                            />
                          </div>

                          <div className="flex flex-col">
                            <label className="text-gray-400 text-sm mb-1">Phone Number *</label>
                            <input
                              type="tel"
                              name="phone"
                              value={newStaff.phone}
                              onChange={handleStaffInputChange}
                              placeholder="Enter 10-digit phone number"
                              className="w-full px-4 py-3 bg-[#162235] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                              required
                            />
                          </div>

                          <div className="flex flex-col">
                            <label className="text-gray-400 text-sm mb-1">Date of Birth</label>
                            <CustomCalendar
                              value={newStaff.dob}
                              onChange={(date) => handleStaffInputChange({ target: { name: 'dob', value: date } } as any)}
                              placeholder="Select date of birth"
                            />
                          </div>

                          <div className="flex flex-col">
                            <label className="text-gray-400 text-sm mb-1">Gender *</label>
                            <select
                              name="gender"
                              value={newStaff.gender}
                              onChange={handleStaffInputChange}
                              className="w-full px-4 py-3 bg-[#162235] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                              required
                            >
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>

                          {/* Branch Selection - Hidden when only one branch */}
                          {branches.length > 1 && (
                            <div className="flex flex-col">
                              <label className="text-gray-400 text-sm mb-1">Branch *</label>
                              <select
                                name="branch"
                                value={newStaff.branch}
                                onChange={handleStaffInputChange}
                                className="w-full px-4 py-3 bg-[#162235] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                                required
                              >
                                <option value="">Select a branch</option>
                                {branches.map((branch) => (
                                  <option key={branch.id} value={branch.id}>{branch.name}</option>
                                ))}
                              </select>
                            </div>
                          )}
                          {/* Hidden input to maintain branch value when dropdown is hidden */}
                          {branches.length === 1 && (
                            <input type="hidden" name="branch" value={newStaff.branch} />
                          )}
                        </div>
                      </div>

                      {/* Professional Information */}
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                          <Award className="h-5 w-5 mr-2 text-[#087BEB]" />
                          Professional Details
                        </h3>
                        <div className="space-y-4">
                          <div className="flex flex-col">
                            <label className="text-gray-400 text-sm mb-1">Role *</label>
                            <select
                              name="role"
                              value={newStaff.role}
                              onChange={handleStaffInputChange}
                              className="w-full px-4 py-3 bg-[#162235] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                              required
                            >
                              <option value="Receptionist">Receptionist</option>
                              <option value="Admin">Admin</option>
                              <option value="Manager">Manager</option>
                            </select>
                          </div>

                          <div className="flex flex-col">
                            <label className="text-gray-400 text-sm mb-3">Availability</label>
                            <div className="bg-[#162235] border border-[#087BEB] border-opacity-30 rounded-lg p-4">
                              <div className="space-y-3">
                                {Object.entries(newStaff.availability).map(([day, dayValue]) => (
                                  <div key={day} className="flex flex-wrap items-center gap-3">
                                    <label className="flex items-center w-[120px] cursor-pointer text-gray-300 hover:text-white">
                                      <input
                                        type="checkbox"
                                        checked={dayValue.selected}
                                        onChange={(e) => handleAvailabilityChange(day, 'selected', e.target.checked)}
                                        className="rounded text-[#087BEB] h-4 w-4 focus:ring-[#087BEB] focus:ring-offset-gray-800 mr-2"
                                      />
                                      {day.charAt(0).toUpperCase() + day.slice(1)}
                                    </label>
                                    {dayValue.selected && (
                                      <div className="flex items-center space-x-2">
                                        <select
                                          value={dayValue.startTime}
                                          onChange={(e) => handleAvailabilityChange(day, 'startTime', e.target.value)}
                                          className="px-3 py-1.5 bg-[#111827] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent text-sm"
                                        >
                                          {Array.from({ length: 24 }).map((_, i) => (
                                            <option key={`start-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>
                                              {`${i.toString().padStart(2, '0')}:00`}
                                            </option>
                                          ))}
                                        </select>
                                        <span className="text-gray-400">to</span>
                                        <select
                                          value={dayValue.endTime}
                                          onChange={(e) => handleAvailabilityChange(day, 'endTime', e.target.value)}
                                          className="px-3 py-1.5 bg-[#111827] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent text-sm"
                                        >
                                          {Array.from({ length: 24 }).map((_, i) => (
                                            <option key={`end-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>
                                              {`${i.toString().padStart(2, '0')}:00`}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                              <div className="mt-3 text-xs text-gray-400">
                                Select days and set working hours for staff availability
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 flex justify-end space-x-4">
                      <button
                        onClick={() => setShowAddStaffModal(false)}
                        className="px-6 py-3 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-800 transition-colors duration-200"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleAddStaff}
                        disabled={isSavingStaff}
                        className={`px-6 py-3 rounded-lg transition-all duration-300 flex items-center justify-center space-x-2 font-medium
                    ${isSavingStaff
                            ? 'bg-[#087BEB]/70 text-white cursor-not-allowed opacity-70'
                            : 'bg-[#087BEB] hover:bg-[#FF8A00] hover:scale-105 text-white'}`}
                      >
                        {isSavingStaff ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-black"></div>
                            <span>Adding...</span>
                          </>
                        ) : (
                          <span>Add Staff</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          }

          {/* Toast Notification */}
          {
            showToast && (
              <Toast
                message={toastMessage}
                type={toastType}
                isVisible={showToast}
                onClose={() => setShowToast(false)}
              />
            )
          }

          {/* Enquiry Modal */}
          {
            showEnquiryModal && (
              <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="relative bg-[#151515] rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-[#343434] border-t-2 border-t-[#FF6500]">
                  <div className="p-6 sm:p-7 border-b border-[#303030] flex justify-between items-center sticky top-0 bg-[#151515] z-10">
                    <div className="flex items-center space-x-3">
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#087BEB] to-[#FF6500] flex items-center justify-center shadow-lg">
                        <Plus className="h-6 w-6 text-white" />
                      </div>
                      <h2 className="text-2xl font-bold text-white">Create New Enquiry</h2>
                    </div>
                    <button
                      onClick={() => {
                        setShowEnquiryModal(false);
                        setEnquiryForm({ name: '', branchId: 0, phone: '', email: '', planId: 0, followedUpDate: '', remarks: '' });
                        setEnquirySubscriptions([]);
                      }}
                      className="text-gray-400 hover:text-white text-2xl"
                    >
                      <X />
                    </button>
                  </div>

                  <div className="p-6 sm:p-7">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                      {/* Name */}
                      <div>
                        <label className="block text-[#A5A5A5] text-sm font-medium mb-2">Name *</label>
                        <input
                          type="text"
                          value={enquiryForm.name}
                          onChange={(e) => setEnquiryForm({ ...enquiryForm, name: e.target.value })}
                          className="w-full h-14 bg-[#0D111B] text-white py-3 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#2B3038] placeholder:text-[#89919E]"
                          placeholder="Enter name"
                        />
                      </div>

                      {/* Branch - Hide if only one branch */}
                      {branches.length > 1 && (
                        <div>
                          <label className="block text-[#A5A5A5] text-sm font-medium mb-2">Branch *</label>
                          <select
                            value={enquiryForm.branchId}
                            onChange={async (e) => {
                              const branchId = parseInt(e.target.value);
                              setEnquiryForm({ ...enquiryForm, branchId, planId: 0 });
                              if (branchId > 0) {
                                setIsLoadingEnquirySubscriptions(true);
                                try {
                                  const response = await fetchSubscriptionsByBranch(branchId);
                                  if (response && Array.isArray(response.subscriptions)) {
                                    const activeSubs = response.subscriptions.filter((sub: any) => sub.isActive === true);
                                    setEnquirySubscriptions(activeSubs);
                                  } else {
                                    setEnquirySubscriptions([]);
                                  }
                                } catch (error) {
                                  console.error('Error loading subscriptions:', error);
                                  setEnquirySubscriptions([]);
                                } finally {
                                  setIsLoadingEnquirySubscriptions(false);
                                }
                              } else {
                                setEnquirySubscriptions([]);
                              }
                            }}
                            className="w-full h-14 bg-[#0D111B] text-white py-3 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#2B3038] placeholder:text-[#89919E]"
                          >
                            <option value={0}>Select Branch</option>
                            {branches.map((branch) => (
                              <option key={branch.id} value={branch.id}>
                                {branch.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Plan Dropdown */}
                      <div>
                        <label className="block text-[#A5A5A5] text-sm font-medium mb-2">Plan *</label>
                        <select
                          value={enquiryForm.planId}
                          onChange={(e) => setEnquiryForm({ ...enquiryForm, planId: parseInt(e.target.value) })}
                          disabled={enquiryForm.branchId === 0 || isLoadingEnquirySubscriptions}
                          className="w-full h-14 bg-[#0D111B] text-white py-3 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#2B3038] disabled:opacity-50"
                        >
                          <option value={0}>
                            {enquiryForm.branchId === 0
                              ? 'Select a branch first'
                              : isLoadingEnquirySubscriptions
                                ? 'Loading plans...'
                                : 'Select Plan'}
                          </option>
                          {enquirySubscriptions.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.planType} - ₹{sub.finalPrice}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Phone Number */}
                      <div>
                        <label className="block text-[#A5A5A5] text-sm font-medium mb-2">Phone Number *</label>
                        <input
                          type="tel"
                          value={enquiryForm.phone}
                          onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                          className="w-full h-14 bg-[#0D111B] text-white py-3 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#2B3038] placeholder:text-[#89919E]"
                          placeholder="Enter phone number"
                        />
                      </div>

                      {/* Email */}
                      <div>
                        <label className="block text-[#A5A5A5] text-sm font-medium mb-2">Email (Optional)</label>
                        <input
                          type="email"
                          value={enquiryForm.email}
                          onChange={(e) => setEnquiryForm({ ...enquiryForm, email: e.target.value })}
                          className="w-full h-14 bg-[#0D111B] text-white py-3 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#2B3038] placeholder:text-[#89919E]"
                          placeholder="Enter email"
                        />
                      </div>

                      {/* Remarks */}
                      <div className="md:col-span-2">
                        <label className="block text-[#A5A5A5] text-sm font-medium mb-2">Remarks (Optional)</label>
                        <textarea
                          value={enquiryForm.remarks}
                          onChange={(e) => setEnquiryForm({ ...enquiryForm, remarks: e.target.value })}
                          className="w-full min-h-[112px] bg-[#0D111B] text-white py-3 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#2B3038] placeholder:text-[#89919E] resize-y"
                          placeholder="Enter any remarks"
                          rows={3}
                        />
                      </div>

                      {/* Followed Up Date */}
                      <div>
                        <label className="block text-[#A5A5A5] text-sm font-medium mb-2">Followed Up Date *</label>
                        <input
                          type="date"
                          value={enquiryForm.followedUpDate}
                          onChange={(e) => setEnquiryForm({ ...enquiryForm, followedUpDate: e.target.value })}
                          className="w-full h-14 bg-[#0D111B] text-white py-3 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#2B3038] placeholder:text-[#89919E]"
                        />
                      </div>

                      {/* Submit Button */}
                      <div className="pt-3 md:col-span-2 flex justify-end">
                        <button
                          onClick={async () => {
                            try {
                              const payload = {
                                name: enquiryForm.name,
                                branchId: enquiryForm.branchId,
                                subscriptionId: enquiryForm.planId,
                                phoneNumber: enquiryForm.phone,
                                email: enquiryForm.email,
                                followedUpDate: enquiryForm.followedUpDate,
                                remarks: enquiryForm.remarks
                              };

                              const response = await fetch(
                                buildApiUrl('/api/enquiry/add'),
                                createFetchOptions('POST', payload, true)
                              );

                              const data = await response.json();

                              if (response.ok) {
                                setToastMessage(data.message || 'Enquiry added successfully');
                                setToastType('success');
                                setShowToast(true);
                                setShowEnquiryModal(false);
                                setEnquiryForm({ name: '', branchId: 0, phone: '', email: '', planId: 0, followedUpDate: '', remarks: '' });
                                setEnquirySubscriptions([]);
                              } else {
                                setToastMessage(data.message || 'Failed to add enquiry');
                                setToastType('error');
                                setShowToast(true);
                              }
                            } catch (error) {
                              console.error('Error submitting enquiry:', error);
                              setToastMessage('An error occurred while adding enquiry');
                              setToastType('error');
                              setShowToast(true);
                            }
                          }}
                          className="w-full md:w-auto md:min-w-[190px] md:ml-auto bg-gradient-to-r from-[#087BEB] via-[#267DD8] to-[#FF6500] hover:brightness-110 text-white py-4 px-6 rounded-xl font-semibold transition-all duration-200 shadow-lg shadow-[#087BEB]/15"
                        >
                          Submit Enquiry
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          }

          {/* Enquiry Status Modal */}
          {
            showEnquiryStatusModal && (() => {
              // Calculate stats
              const filteredEnquiries = [...enquiryList].filter(enquiry => {
                const matchesBranch = selectedBranch === 'All Branches' || enquiry.branchName === selectedBranch;
                return matchesBranch;
              });

              const totalEnquired = filteredEnquiries.length;

              const currentDate = new Date();
              const currentMonth = currentDate.getMonth();
              const currentYear = currentDate.getFullYear();
              const enquiredThisMonth = filteredEnquiries.filter(enquiry => {
                const enquiryDate = new Date(enquiry.createdAt);
                return enquiryDate.getMonth() === currentMonth && enquiryDate.getFullYear() === currentYear;
              }).length;

              const totalInterested = filteredEnquiries.filter(enquiry => enquiry.status === 'interested').length;
              const registeredSuccessfully = filteredEnquiries.filter(enquiry => enquiry.status === 'registered').length;
              
              // Calculate missed follow-ups (follow-up date is in the past and status is not registered)
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const totalMissed = filteredEnquiries.filter(enquiry => {
                if (!enquiry.followedUpDate || enquiry.status === 'registered') return false;
                const followUpDate = new Date(enquiry.followedUpDate);
                followUpDate.setHours(0, 0, 0, 0);
                return followUpDate < today;
              }).length;

              // Apply status filter and search
              const filteredData = filteredEnquiries
                .sort((a, b) => {
                  // Sort by followedUpDate in descending order (latest first)
                  const dateA = a.followedUpDate ? new Date(a.followedUpDate).getTime() : 0;
                  const dateB = b.followedUpDate ? new Date(b.followedUpDate).getTime() : 0;
                  return dateB - dateA;
                })
                .filter(enquiry => {
                  let matchesStatus = false;
                  if (selectedEnquiryFilter === 'missed') {
                    // Show enquiries with past follow-up dates that are not registered
                    if (!enquiry.followedUpDate || enquiry.status === 'registered') {
                      matchesStatus = false;
                    } else {
                      const followUpDate = new Date(enquiry.followedUpDate);
                      followUpDate.setHours(0, 0, 0, 0);
                      matchesStatus = followUpDate < today;
                    }
                  } else {
                    matchesStatus = selectedEnquiryFilter === 'all' || selectedEnquiryFilter === null || enquiry.status === selectedEnquiryFilter;
                  }
                  const matchesSearch =
                    enquiry.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    enquiry.phone.includes(searchQuery) ||
                    enquiry.email?.toLowerCase().includes(searchQuery.toLowerCase());
                  return matchesStatus && matchesSearch;
                });

              // Pagination
              const totalPages = Math.ceil(filteredData.length / itemsPerPage);
              const startIndex = (currentEnquiryPage - 1) * itemsPerPage;
              const endIndex = startIndex + itemsPerPage;
              const paginatedData = filteredData.slice(startIndex, endIndex);

              return (
                <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div className="bg-[#151515] rounded-2xl shadow-2xl border border-[#343434] border-t-2 border-t-[#FF6500] max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                    <div className="p-6 sm:p-7 border-b border-[#303030] flex justify-between items-center shrink-0">
                      <div className="flex items-center space-x-3">
                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#087BEB] to-[#FF6500] flex items-center justify-center shadow-lg">
                          <Users className="h-6 w-6 text-white" />
                        </div>
                        <h2 className="text-2xl font-bold text-white">View Enquiries</h2>
                      </div>
                      <button
                        onClick={() => {
                          setShowEnquiryStatusModal(false);
                          setEditingEnquiryId(null);
                          setSearchQuery('');
                          setCurrentEnquiryPage(1);
                          setSelectedEnquiryFilter('all');
                        }}
                        className="text-gray-400 hover:text-white text-2xl"
                      >
                        <X />
                      </button>
                    </div>

                    {/* Stats Cards */}
                    <div className="px-6 pt-6 pb-4">
                      <div className="grid grid-cols-5 gap-4">
                        <div
                          onClick={() => {
                            setSelectedEnquiryFilter(selectedEnquiryFilter === 'all' ? null : 'all');
                            setCurrentEnquiryPage(1);
                          }}
                          className={`bg-[#162235] rounded-lg p-4 cursor-pointer transition-all hover:shadow-lg hover:scale-105 ${selectedEnquiryFilter === 'all' ? 'ring-2 ring-[#087BEB]' : ''}`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-sm">Total Enquired</p>
                              <p className="text-white text-2xl font-bold mt-1">{totalEnquired}</p>
                            </div>
                            <div className="bg-[#087BEB] bg-opacity-20 p-2 rounded-full">
                              <Users className="h-5 w-5 text-[#087BEB]" />
                            </div>
                          </div>
                        </div>

                        <div
                          onClick={() => {
                            setSelectedEnquiryFilter(selectedEnquiryFilter === 'all' ? null : 'all');
                            setCurrentEnquiryPage(1);
                          }}
                          className={`bg-[#162235] rounded-lg p-4 cursor-pointer transition-all hover:shadow-lg hover:scale-105 ${selectedEnquiryFilter === 'all' ? 'ring-2 ring-purple-500' : ''}`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-sm">Enquired This Month</p>
                              <p className="text-white text-2xl font-bold mt-1">{enquiredThisMonth}</p>
                            </div>
                            <div className="bg-purple-600 bg-opacity-20 p-2 rounded-full">
                              <Calendar className="h-5 w-5 text-purple-500" />
                            </div>
                          </div>
                        </div>

                        <div
                          onClick={() => {
                            setSelectedEnquiryFilter(selectedEnquiryFilter === 'interested' ? null : 'interested');
                            setCurrentEnquiryPage(1);
                          }}
                          className={`bg-[#162235] rounded-lg p-4 cursor-pointer transition-all hover:shadow-lg hover:scale-105 ${selectedEnquiryFilter === 'interested' ? 'ring-2 ring-green-500' : ''}`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-sm">Total Interested</p>
                              <p className="text-white text-2xl font-bold mt-1">{totalInterested}</p>
                            </div>
                            <div className="bg-green-600 bg-opacity-20 p-2 rounded-full">
                              <TrendingUp className="h-5 w-5 text-green-500" />
                            </div>
                          </div>
                        </div>

                        <div
                          onClick={() => {
                            setSelectedEnquiryFilter(selectedEnquiryFilter === 'registered' ? null : 'registered');
                            setCurrentEnquiryPage(1);
                          }}
                          className={`bg-[#162235] rounded-lg p-4 cursor-pointer transition-all hover:shadow-lg hover:scale-105 ${selectedEnquiryFilter === 'registered' ? 'ring-2 ring-[#087BEB]' : ''}`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-sm">Registered Successfully</p>
                              <p className="text-white text-2xl font-bold mt-1">{registeredSuccessfully}</p>
                            </div>
                            <div className="bg-[#087BEB] bg-opacity-20 p-2 rounded-full">
                              <Users className="h-5 w-5 text-[#087BEB]" />
                            </div>
                          </div>
                        </div>

                        <div
                          onClick={() => {
                            setSelectedEnquiryFilter(selectedEnquiryFilter === 'missed' ? null : 'missed');
                            setCurrentEnquiryPage(1);
                          }}
                          className={`bg-[#162235] rounded-lg p-4 cursor-pointer transition-all hover:shadow-lg hover:scale-105 ${selectedEnquiryFilter === 'missed' ? 'ring-2 ring-red-500' : ''}`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-sm">Missed Follow-ups</p>
                              <p className="text-white text-2xl font-bold mt-1">{totalMissed}</p>
                            </div>
                            <div className="bg-red-600 bg-opacity-20 p-2 rounded-full">
                              <AlertTriangle className="h-5 w-5 text-red-500" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-6 pb-4">
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Search by name, phone, or email..."
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentEnquiryPage(1);
                          }}
                          className="w-full bg-[#0D111B] text-white py-3 pl-11 pr-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#2B3038] placeholder:text-[#89919E]"
                        />
                        <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                      </div>
                    </div>

                    <div className="px-6 pb-4 overflow-y-auto flex-1">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="sticky top-0 bg-[#111827] z-10">
                            <tr className="border-b border-[#087BEB] border-opacity-30">
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Sl.No</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Name</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Phone Number</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Email</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Branch</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Plan Name</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Staff Name</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Remarks</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Status</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Followed Up Date</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">History</th>
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {isLoadingEnquiries ? (
                              <tr>
                                <td colSpan={12} className="py-8 text-center text-gray-400">
                                  <div className="flex items-center justify-center space-x-2">
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#087BEB]"></div>
                                    <span>Loading enquiries...</span>
                                  </div>
                                </td>
                              </tr>
                            ) : paginatedData.length === 0 ? (
                              <tr>
                                <td colSpan={12} className="py-8 text-center text-gray-400">
                                  No enquiries found
                                </td>
                              </tr>
                            ) : (
                              paginatedData.map((enquiry, index) => (
                                <tr
                                  key={enquiry.id}
                                  className="border-b border-[#087BEB] border-opacity-30 hover:bg-gray-700/30 transition-colors"
                                >
                                  <td className="py-4 px-4 text-white">{startIndex + index + 1}</td>
                                  <td className="py-4 px-4 text-white font-medium">{enquiry.name}</td>
                                  <td className="py-4 px-4 text-gray-300">{enquiry.phone}</td>
                                  <td className="py-4 px-4 text-gray-300">{enquiry.email || '-'}</td>
                                  <td className="py-4 px-4 text-gray-300">{enquiry.branchName}</td>
                                  <td className="py-4 px-4 text-gray-300">{enquiry.planName}</td>
                                  <td className="py-4 px-4 text-gray-300">{(!enquiry.staffName || enquiry.staffName === 'System/Public') ? 'Website' : enquiry.staffName}</td>
                                  <td className="py-4 px-4 text-gray-300">
                                    {enquiry.remarks && enquiry.remarks.length > 15 ? (
                                      <span
                                        onClick={() => setViewingRemarksEnquiry({ id: enquiry.id, name: enquiry.name, remarks: enquiry.remarks })}
                                        className="cursor-pointer hover:text-[#087BEB] transition-colors"
                                        title="Click to view full remarks"
                                      >
                                        {enquiry.remarks.substring(0, 15)}...
                                      </span>
                                    ) : (enquiry.remarks || '-')}
                                  </td>
                                  <td className="py-4 px-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${enquiry.status === 'enquired'
                                      ? 'bg-yellow-500/20 text-yellow-400'
                                      : enquiry.status === 'interested'
                                        ? 'bg-green-500/20 text-green-400'
                                        : enquiry.status === 'registered'
                                          ? 'bg-[#087BEB]/20 text-[#087BEB]'
                                          : 'bg-red-500/20 text-red-400'
                                      }`}>
                                      {enquiry.status === 'enquired' ? 'Enquired' : enquiry.status === 'interested' ? 'Interested' : enquiry.status === 'registered' ? 'Registered' : 'Not Interested'}
                                    </span>
                                  </td>
                                  <td className="py-4 px-4">
                                    <div className="flex items-center gap-2">
                                      <span className="text-gray-300">
                                        {enquiry.followedUpDate ? new Date(enquiry.followedUpDate).toLocaleDateString('en-IN', {
                                          year: 'numeric',
                                          month: 'short',
                                          day: 'numeric'
                                        }) : 'null'}
                                      </span>
                                      {(() => {
                                        const currentDate = new Date();
                                        currentDate.setHours(0, 0, 0, 0);
                                        const followedUpDate = enquiry.followedUpDate ? new Date(enquiry.followedUpDate) : null;
                                        if (followedUpDate) {
                                          followedUpDate.setHours(0, 0, 0, 0);
                                        }
                                        const hasNoHistory = !enquiry.history || enquiry.history.length === 0;
                                        const isMissed = followedUpDate && currentDate > followedUpDate && hasNoHistory;
                                        
                                        return isMissed ? (
                                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
                                            Missed
                                          </span>
                                        ) : null;
                                      })()}
                                    </div>
                                  </td>
                                  <td className="py-4 px-4">
                                    <button
                                      onClick={() => {
                                        if (enquiry.history && enquiry.history.length > 0) {
                                          setViewingHistoryEnquiry({
                                            id: enquiry.id,
                                            name: enquiry.name,
                                            history: enquiry.history
                                          });
                                        }
                                      }}
                                      disabled={!enquiry.history || enquiry.history.length === 0}
                                      className={`p-2 rounded-lg transition-colors ${
                                        enquiry.history && enquiry.history.length > 0
                                          ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer'
                                          : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                      }`}
                                      title={enquiry.history && enquiry.history.length > 0 ? 'View History' : 'No History Available'}
                                    >
                                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                    </button>
                                  </td>
                                  <td className="py-4 px-4">
                                    {enquiry.status !== 'registered' ? (
                                      <button
                                        onClick={async () => {
                                          setEditingEnquiryId(enquiry.id);
                                          setEditingEnquiryName(enquiry.name);
                                          setEditingEnquiryPhone(enquiry.phone);
                                          setEditingEnquiryEmail(enquiry.email);
                                          setEditingEnquiryBranchId(enquiry.branchId);
                                          setEditingEnquirySubscriptionId(enquiry.subscriptionId);
                                          setEditingEnquiryRemarks(enquiry.remarks);
                                          setEditingEnquiryStatus(enquiry.status);
                                          setEditingEnquiryFollowedUpDate(enquiry.followedUpDate || '');
                                          setShowEditEnquiryModal(true);

                                          // Load subscriptions for the branch
                                          if (enquiry.branchId > 0) {
                                            setIsLoadingEditingSubscriptions(true);
                                            try {
                                              const response = await fetchSubscriptionsByBranch(enquiry.branchId);
                                              if (response && Array.isArray(response.subscriptions)) {
                                                const activeSubs = response.subscriptions.filter((sub: any) => sub.isActive === true);
                                                setEditingEnquirySubscriptions(activeSubs);
                                              } else {
                                                setEditingEnquirySubscriptions([]);
                                              }
                                            } catch (error) {
                                              console.error('Error loading subscriptions:', error);
                                              setEditingEnquirySubscriptions([]);
                                            } finally {
                                              setIsLoadingEditingSubscriptions(false);
                                            }
                                          }
                                        }}
                                        className="bg-[#087BEB] hover:bg-[#0665C5] text-white px-3 py-1 rounded-lg text-sm font-medium transition-colors"
                                      >
                                        Update
                                      </button>
                                    ) : (
                                      <span className="text-gray-500 text-sm">-</span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Pagination Controls */}
                    {!isLoadingEnquiries && filteredData.length > 0 && (
                      <div className="px-6 pb-6 pt-2 border-t border-[#087BEB] border-opacity-30 flex items-center justify-between">
                        <div className="text-sm text-gray-400">
                          Showing {startIndex + 1} to {Math.min(endIndex, filteredData.length)} of {filteredData.length} entries
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setCurrentEnquiryPage(prev => Math.max(1, prev - 1))}
                            disabled={currentEnquiryPage === 1}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${currentEnquiryPage === 1
                              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                              : 'bg-[#087BEB] text-white hover:bg-[#FF8A00]'
                              }`}
                          >
                            Previous
                          </button>
                          <span className="text-white text-sm">
                            Page {currentEnquiryPage} of {totalPages}
                          </span>
                          <button
                            onClick={() => setCurrentEnquiryPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentEnquiryPage === totalPages}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${currentEnquiryPage === totalPages
                              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                              : 'bg-[#087BEB] text-white hover:bg-[#FF8A00]'
                              }`}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          }

          {/* Remarks View Modal */}
          {
            viewingRemarksEnquiry && (
              <div className="fixed inset-0 bg-[#080D18] bg-opacity-70 z-[60] flex items-center justify-center p-4">
                <div className="bg-[#111827] rounded-xl shadow-2xl max-w-md w-full">
                  <div className="p-4 border-b border-[#087BEB] border-opacity-30 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-white">
                      Remarks - {viewingRemarksEnquiry.name}
                    </h3>
                    <button
                      onClick={() => setViewingRemarksEnquiry(null)}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="p-4">
                    <p className="text-gray-300 whitespace-pre-wrap break-words">
                      {viewingRemarksEnquiry.remarks}
                    </p>
                  </div>
                </div>
              </div>
            )
          }

          {/* Enquiry History Modal */}
          {
            viewingHistoryEnquiry && (
              <div className="fixed inset-0 bg-[#080D18] bg-opacity-70 z-[60] flex items-center justify-center p-4">
                <div className="bg-[#111827] rounded-xl shadow-2xl w-[98vw] max-h-[90vh] overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-[#087BEB] border-opacity-30 flex justify-between items-center">
                    <div className="flex items-center space-x-3">
                      <div className="bg-purple-600 bg-opacity-20 p-2 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <h3 className="text-xl font-bold text-white">
                        Transaction History - {viewingHistoryEnquiry.name}
                      </h3>
                    </div>
                    <button
                      onClick={() => setViewingHistoryEnquiry(null)}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                  <div className="p-6 overflow-y-auto flex-1">
                    <table className="w-full table-auto">
                      <thead className="bg-gray-800 sticky top-0">
                        <tr className="border-b border-[#087BEB] border-opacity-30">
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Sl.No</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Action Type</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Status</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Phone Number</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Email</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Branch</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Subscription</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Followed Up Date</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Remarks</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Modified By</th>
                          <th className="text-left py-3 px-3 text-sm font-semibold text-gray-400 whitespace-nowrap">Transaction Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewingHistoryEnquiry.history.map((transaction, index) => (
                          <tr
                            key={transaction.id}
                            className="border-b border-[#087BEB] border-opacity-30 hover:bg-gray-700/30 transition-colors"
                          >
                            <td className="py-4 px-3 text-white whitespace-nowrap">{index + 1}</td>
                            <td className="py-4 px-3 whitespace-nowrap">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                transaction.actionType === 'CREATED'
                                  ? 'bg-green-500/20 text-green-400'
                                  : transaction.actionType === 'STATUS_CHANGED'
                                    ? 'bg-[#087BEB]/20 text-[#087BEB]'
                                    : 'bg-yellow-500/20 text-yellow-400'
                              }`}>
                                {transaction.actionType}
                              </span>
                            </td>
                            <td className="py-4 px-3 whitespace-nowrap">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                transaction.status === 'ENQUIRED'
                                  ? 'bg-yellow-500/20 text-yellow-400'
                                  : transaction.status === 'INTERESTED'
                                    ? 'bg-green-500/20 text-green-400'
                                    : transaction.status === 'REGISTERED'
                                      ? 'bg-[#087BEB]/20 text-[#087BEB]'
                                      : 'bg-red-500/20 text-red-400'
                              }`}>
                                {transaction.status}
                              </span>
                            </td>
                            <td className="py-4 px-3 text-gray-300 whitespace-nowrap">{transaction.phoneNumber}</td>
                            <td className="py-4 px-3 text-gray-300 whitespace-nowrap">{transaction.email || '-'}</td>
                            <td className="py-4 px-3 text-gray-300 whitespace-nowrap">{transaction.branchName}</td>
                            <td className="py-4 px-3 text-gray-300 whitespace-nowrap">{transaction.subscriptionName || '-'}</td>
                            <td className="py-4 px-3 text-gray-300 whitespace-nowrap">
                              {transaction.followedUpDate ? new Date(transaction.followedUpDate).toLocaleDateString('en-IN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              }) : '-'}
                            </td>
                            <td className="py-4 px-3 text-gray-300 max-w-[200px] truncate" title={transaction.remarks}>
                              {transaction.remarks || '-'}
                            </td>
                            <td className="py-4 px-3 text-gray-300 whitespace-nowrap">{transaction.modifiedByUserName}</td>
                            <td className="py-4 px-3 text-gray-300 whitespace-nowrap">
                              {new Date(transaction.transactionDate).toLocaleString('en-IN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )
          }

          {/* Edit Enquiry Modal */}
          {
            showEditEnquiryModal && (
              <div className="fixed inset-0 bg-[#080D18] bg-opacity-70 z-[60] flex items-center justify-center p-4">
                <div className="bg-[#111827] rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="p-6 border-b border-[#087BEB] border-opacity-30 flex justify-between items-center">
                    <div className="flex items-center space-x-3">
                      <div className="bg-[#087BEB] bg-opacity-20 p-2 rounded-full">
                        <Edit className="h-6 w-6 text-[#087BEB]" />
                      </div>
                      <h2 className="text-2xl font-bold text-white">Edit Enquiry</h2>
                    </div>
                    <button
                      onClick={() => {
                        setShowEditEnquiryModal(false);
                        setEditingEnquiryId(null);
                      }}
                      className="text-gray-400 hover:text-white text-2xl"
                    >
                      <X />
                    </button>
                  </div>

                  <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Left Column */}
                      {/* Name */}
                      <div>
                        <label className="block text-gray-400 text-sm mb-1">Name *</label>
                        <input
                          type="text"
                          value={editingEnquiryName}
                          onChange={(e) => setEditingEnquiryName(e.target.value)}
                          className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
                          placeholder="Enter name"
                        />
                      </div>

                      {/* Phone Number */}
                      <div>
                        <label className="block text-gray-400 text-sm mb-1">Phone Number *</label>
                        <input
                          type="tel"
                          value={editingEnquiryPhone}
                          onChange={(e) => setEditingEnquiryPhone(e.target.value)}
                          className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
                          placeholder="Enter phone number"
                        />
                      </div>

                      {/* Email */}
                      <div>
                        <label className="block text-gray-400 text-sm mb-1">Email (Optional)</label>
                        <input
                          type="email"
                          value={editingEnquiryEmail}
                          onChange={(e) => setEditingEnquiryEmail(e.target.value)}
                          className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
                          placeholder="Enter email"
                        />
                      </div>

                      {/* Branch */}
                      <div>
                        <label className="block text-gray-400 text-sm mb-1">Branch *</label>
                        <select
                          value={editingEnquiryBranchId}
                          onChange={async (e) => {
                            const branchId = parseInt(e.target.value);
                            setEditingEnquiryBranchId(branchId);
                            setEditingEnquirySubscriptionId(0);
                            if (branchId > 0) {
                              setIsLoadingEditingSubscriptions(true);
                              try {
                                const response = await fetchSubscriptionsByBranch(branchId);
                                if (response && Array.isArray(response.subscriptions)) {
                                  const activeSubs = response.subscriptions.filter((sub: any) => sub.isActive === true);
                                  setEditingEnquirySubscriptions(activeSubs);
                                } else {
                                  setEditingEnquirySubscriptions([]);
                                }
                              } catch (error) {
                                console.error('Error loading subscriptions:', error);
                                setEditingEnquirySubscriptions([]);
                              } finally {
                                setIsLoadingEditingSubscriptions(false);
                              }
                            } else {
                              setEditingEnquirySubscriptions([]);
                            }
                          }}
                          className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
                        >
                          <option value={0}>Select Branch</option>
                          {branches.map((branch) => (
                            <option key={branch.id} value={branch.id}>
                              {branch.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Right Column */}
                      {/* Plan */}
                      <div>
                        <label className="block text-gray-400 text-sm mb-1">Plan *</label>
                        <select
                          value={editingEnquirySubscriptionId}
                          onChange={(e) => setEditingEnquirySubscriptionId(parseInt(e.target.value))}
                          disabled={editingEnquiryBranchId === 0 || isLoadingEditingSubscriptions}
                          className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none disabled:opacity-50"
                        >
                          <option value={0}>
                            {editingEnquiryBranchId === 0
                              ? 'Select a branch first'
                              : isLoadingEditingSubscriptions
                                ? 'Loading plans...'
                                : 'Select Plan'}
                          </option>
                          {editingEnquirySubscriptions.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.planType} - ₹{sub.finalPrice}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Status */}
                      <div>
                        <label className="block text-gray-400 text-sm mb-1">Status *</label>
                        <select
                          value={editingEnquiryStatus}
                          onChange={(e) => {
                            const newStatus = e.target.value as 'enquired' | 'interested' | 'not_interested' | 'registered';
                            setEditingEnquiryStatus(newStatus);

                            // If "Registered" is selected, navigate to GymUsers and open add member modal
                            if (newStatus === 'registered' && onEnquiryToMember) {
                              // Get the branch name from the branches list
                              const selectedBranchForEnquiry = branches.find(b => b.id === editingEnquiryBranchId);

                              onEnquiryToMember({
                                name: editingEnquiryName,
                                phone: editingEnquiryPhone,
                                email: editingEnquiryEmail,
                                branchId: editingEnquiryBranchId,
                                branchName: selectedBranchForEnquiry?.name || '',
                                subscriptionId: editingEnquirySubscriptionId
                              });

                              // Close the edit modal
                              setShowEditEnquiryModal(false);
                              setShowEnquiryStatusModal(false);
                              setEditingEnquiryId(null);
                            }
                          }}
                          className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
                        >
                          <option value="enquired">Enquired</option>
                          <option value="interested">Interested</option>
                          <option value="not_interested">Not Interested</option>
                          <option value="registered">Registered</option>
                        </select>
                      </div>

                      {/* Followed Up Date */}
                      <div>
                        <label className="block text-gray-400 text-sm mb-1">Followed Up Date *</label>
                        <input
                          type="date"
                          value={editingEnquiryFollowedUpDate}
                          onChange={(e) => setEditingEnquiryFollowedUpDate(e.target.value)}
                          className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
                        />
                      </div>

                      {/* Remarks */}
                      <div>
                        <label className="block text-gray-400 text-sm mb-1">Remarks (Optional)</label>
                        <input
                          type="text"
                          value={editingEnquiryRemarks}
                          onChange={(e) => setEditingEnquiryRemarks(e.target.value)}
                          className="w-full h-10 bg-[#162235] text-white py-2 px-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border-none"
                          placeholder="Enter any remarks"
                        />
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-6 flex space-x-3">
                      <button
                        onClick={async () => {
                          try {
                            const payload = {
                              name: editingEnquiryName,
                              phoneNumber: editingEnquiryPhone,
                              email: editingEnquiryEmail,
                              branchId: editingEnquiryBranchId,
                              subscriptionId: editingEnquirySubscriptionId,
                              followedUpDate: editingEnquiryFollowedUpDate,
                              remarks: editingEnquiryRemarks,
                              status: editingEnquiryStatus.toUpperCase()
                            };

                            const response = await fetch(
                              buildApiUrl(`/api/enquiry/update/${editingEnquiryId}`),
                              createFetchOptions('PUT', payload, true)
                            );

                            const data = await response.json();

                            if (response.ok) {
                              // Find the selected branch and subscription names
                              const selectedBranch = branches.find(b => b.id === editingEnquiryBranchId);
                              const selectedSub = editingEnquirySubscriptions.find(s => s.id === editingEnquirySubscriptionId);

                              setEnquiryList(prev => prev.map(e =>
                                e.id === editingEnquiryId
                                  ? {
                                    ...e,
                                    name: editingEnquiryName,
                                    phone: editingEnquiryPhone,
                                    email: editingEnquiryEmail,
                                    branchId: editingEnquiryBranchId,
                                    branchName: selectedBranch?.name || e.branchName,
                                    subscriptionId: editingEnquirySubscriptionId,
                                    planName: selectedSub ? `${selectedSub.planType}` : e.planName,
                                    remarks: editingEnquiryRemarks,
                                    status: editingEnquiryStatus,
                                    followedUpDate: editingEnquiryFollowedUpDate
                                  }
                                  : e
                              ));
                              setShowEditEnquiryModal(false);
                              setEditingEnquiryId(null);
                              setToastMessage(data.message || 'Enquiry updated successfully');
                              setToastType('success');
                              setShowToast(true);
                            } else {
                              setToastMessage(data.message || 'Failed to update enquiry');
                              setToastType('error');
                              setShowToast(true);
                            }
                          } catch (error) {
                            console.error('Error updating enquiry:', error);
                            setToastMessage('An error occurred while updating enquiry');
                            setToastType('error');
                            setShowToast(true);
                          }
                        }}
                        className="flex-1 bg-[#087BEB] hover:bg-[#FF8A00] text-white py-3 px-4 rounded-lg font-medium transition-all duration-200 hover:shadow-lg"
                      >
                        Save Changes
                      </button>
                      <button
                        onClick={() => {
                          setShowEditEnquiryModal(false);
                          setEditingEnquiryId(null);
                        }}
                        className="flex-1 bg-gray-600 hover:bg-gray-500 text-white py-3 px-4 rounded-lg font-medium transition-all duration-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          }

          {/* Enquiry Reports Modal */}
          {
            showEnquiryReportsModal && (
              <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-[#151515] rounded-2xl shadow-2xl border border-[#343434] border-t-2 border-t-[#FF6500] max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                  <div className="p-6 sm:p-7 border-b border-[#303030] flex justify-between items-center shrink-0">
                    <div className="flex items-center space-x-3">
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#087BEB] to-[#FF6500] flex items-center justify-center shadow-lg">
                        <TrendingUp className="h-6 w-6 text-white" />
                      </div>
                      <h2 className="text-2xl font-bold text-white">Enquiry Insights</h2>
                    </div>
                    <button
                      onClick={() => setShowEnquiryReportsModal(false)}
                      className="text-gray-400 hover:text-white text-2xl"
                    >
                      <X />
                    </button>
                  </div>

                  <div className="p-6 sm:p-7 overflow-y-auto flex-1">
                    {/* Upcoming Follow-ups Section */}
                    <div className="bg-[#191919] rounded-xl border border-[#303030] p-5 sm:p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-white">Upcoming Follow-ups</h3>
                        <span className="text-sm text-gray-400">
                          Showing {followupsPage * followupsPerPage + 1}-{Math.min((followupsPage + 1) * followupsPerPage, upcomingFollowups.length)} of {upcomingFollowups.length}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-800">
                            <tr className="border-b border-[#087BEB] border-opacity-30">
                              <th className="text-left py-3 px-6 text-sm font-semibold text-gray-400">Date</th>
                              <th className="text-left py-3 px-6 text-sm font-semibold text-gray-400">Name</th>
                              <th className="text-left py-3 px-6 text-sm font-semibold text-gray-400">Phone Number</th>
                              <th className="text-left py-3 px-6 text-sm font-semibold text-gray-400">Notes</th>
                            </tr>
                          </thead>
                          <tbody>
                            {isLoadingEnquiryReports ? (
                              <tr>
                                <td colSpan={4} className="py-8 text-center text-gray-400">
                                  <div className="flex items-center justify-center space-x-2">
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#087BEB]"></div>
                                    <span>Loading follow-ups...</span>
                                  </div>
                                </td>
                              </tr>
                            ) : upcomingFollowups.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="py-8 text-center text-gray-400">
                                  No upcoming follow-ups
                                </td>
                              </tr>
                            ) : (
                              upcomingFollowups
                                .slice(followupsPage * followupsPerPage, (followupsPage + 1) * followupsPerPage)
                                .map((followup, index) => (
                                  <tr
                                    key={index}
                                    className="border-b border-[#087BEB] border-opacity-30 hover:bg-gray-700/30 transition-colors"
                                  >
                                    <td className="py-4 px-6 text-gray-300">
                                      {new Date(followup.date).toLocaleDateString('en-IN', {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric'
                                      })}
                                    </td>
                                    <td className="py-4 px-6 text-white font-medium">{followup.name}</td>
                                    <td className="py-4 px-6 text-gray-300">{followup.phone}</td>
                                    <td className="py-4 px-6 text-gray-300">{followup.notes || '-'}</td>
                                  </tr>
                                ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      {/* Pagination Controls */}
                      {upcomingFollowups.length > followupsPerPage && (
                        <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-[#087BEB] border-opacity-30">
                          <button
                            onClick={() => setFollowupsPage(prev => Math.max(0, prev - 1))}
                            disabled={followupsPage === 0}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 text-white rounded-lg text-sm font-medium transition-colors disabled:cursor-not-allowed"
                          >
                            Previous
                          </button>
                          <button
                            onClick={() => setFollowupsPage(prev => Math.min(Math.ceil(upcomingFollowups.length / followupsPerPage) - 1, prev + 1))}
                            disabled={followupsPage >= Math.ceil(upcomingFollowups.length / followupsPerPage) - 1}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 text-white rounded-lg text-sm font-medium transition-colors disabled:cursor-not-allowed"
                          >
                            Next
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          }

          {/* Expiring Members Modal */}
          {
            showExpiringMembersModal && (
              <div className="fixed inset-0 bg-[#080D18] bg-opacity-70 z-50 flex items-center justify-center p-4">
                <div className="bg-[#111827] rounded-xl shadow-2xl w-full max-w-4xl max-h-[76vh] overflow-hidden flex flex-col border border-[#087BEB]/25">
                  <div className="px-5 py-4 sm:px-6 border-b border-[#087BEB] border-opacity-30 flex justify-between items-center shrink-0">
                    <div className="flex items-center space-x-3">
                      <div className="bg-orange-600 bg-opacity-20 p-2 rounded-full">
                        <AlertTriangle className="h-6 w-6 text-orange-500" />
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-white">Expiring Members This Month</h2>
                    </div>
                    <button
                      onClick={() => setShowExpiringMembersModal(false)}
                      className="text-gray-400 hover:text-white text-2xl"
                    >
                      <X />
                    </button>
                  </div>

                  <div className="p-3 sm:p-4 overflow-y-auto flex-1 min-h-0">
                    {/* Display the full ExpiringMembers component */}
                    <ExpiringMembers selectedBranch={selectedBranch} />
                  </div>
                </div>
              </div>
            )
          }



          {/* Inactive Members Modal */}
          {
            showInactiveMembersModal && (
              <div className="fixed inset-0 bg-[#080D18] bg-opacity-70 z-50 flex items-center justify-center p-4">
                <div className="bg-[#111827] rounded-xl shadow-2xl w-full max-w-5xl max-h-[82vh] overflow-hidden flex flex-col border border-[#087BEB]/25">
                  <div className="px-5 py-4 sm:px-6 border-b border-[#087BEB] border-opacity-30 flex justify-between items-center shrink-0">
                    <div className="flex items-center space-x-3">
                      <div className="bg-red-600 bg-opacity-20 p-2 rounded-full">
                        <UserRoundX className="h-6 w-6 text-red-500" />
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-white">Inactive & Expired Members</h2>
                    </div>
                    <button
                      onClick={() => setShowInactiveMembersModal(false)}
                      className="text-gray-400 hover:text-white text-2xl"
                    >
                      <X />
                    </button>
                  </div>

                  <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0">
                    {/* Display the full InactiveMembers component */}
                    <InactiveMembers selectedBranch={selectedBranch} />
                  </div>
                </div>
              </div>
            )
          }

          {/* Birthday List Modal */}
          {
            showBirthdayModal && (
              <div
                className="fixed inset-0 bg-[#080D18]/50 backdrop-blur-sm flex items-center justify-center z-50"
                onClick={() => setShowBirthdayModal(false)}
              >
                <div
                  className={`bg-[#111827] rounded-lg p-6 w-full mx-4 border border-[#087BEB] border-opacity-30 max-h-[80vh] overflow-hidden flex flex-col ${selectedBranch === 'All Branches' ? 'max-w-6xl' : 'max-w-5xl'}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center space-x-2">
                      <h3 className="text-xl font-bold text-white">Birthday List - Current Month</h3>
                      <Cake className="h-5 w-5 text-yellow-400" />
                    </div>
                    <button
                      onClick={() => setShowBirthdayModal(false)}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="overflow-y-auto flex-1">
                    <table className="w-full">
                      <thead className="sticky top-0 bg-[#111827] z-10">
                        <tr className="border-b border-[#087BEB] border-opacity-30">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Name</th>
                          {selectedBranch === 'All Branches' && (
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Branch</th>
                          )}
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Age</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Date of Birth</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Role</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Email</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-400">Contact</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...birthdays]
                          .filter(birthday => selectedBranch === 'All Branches' || birthday.branchName === selectedBranch)
                          .sort((a, b) => {
                            // Sort by day of month in ascending order (1st to 31st)
                            const dayA = new Date(a.dateOfBirth).getDate();
                            const dayB = new Date(b.dateOfBirth).getDate();
                            return dayA - dayB;
                          })
                          .map((birthday, index) => {
                            const birthDate = new Date(birthday.dateOfBirth);
                            const today = new Date();
                            let age = today.getFullYear() - birthDate.getFullYear();
                            const monthDiff = today.getMonth() - birthDate.getMonth();

                            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                              age--;
                            }

                            return (
                              <tr
                                key={index}
                                className="border-b border-[#087BEB] border-opacity-30 hover:bg-gray-700/30 transition-colors"
                              >
                                <td className="py-4 px-4 text-white font-medium">{birthday.name}</td>
                                {selectedBranch === 'All Branches' && (
                                  <td className="py-4 px-4 text-gray-300">
                                    <div className="flex items-center gap-1">
                                      <MapPin className="h-3 w-3 text-gray-500" />
                                      {birthday.branchName}
                                    </div>
                                  </td>
                                )}
                                <td className="py-4 px-4 text-white">{age}</td>
                                <td className="py-4 px-4 text-gray-300">
                                  {birthDate.toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </td>
                                <td className="py-4 px-4">
                                  <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-medium">
                                    {birthday.userRole}
                                  </span>
                                </td>
                                <td className="py-4 px-4 text-gray-300 text-sm">{birthday.email}</td>
                                <td className="py-4 px-4 text-gray-300">{birthday.phoneNumber}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )
          }
        </div >
      )}
    </>
  );
};

export default Dashboard;



