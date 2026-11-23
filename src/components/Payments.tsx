import React, { useState, useEffect, useRef } from 'react';
import {
  Search, Filter, Eye, Download, AlertTriangle, CheckCircle, Clock,
  IndianRupee, CreditCard,
  Smartphone, Banknote, Building2,
  SortAsc, SortDesc, ChevronDown, User, MapPin, History, Loader, RefreshCw,
  Activity
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { fetchBranches, fetchPaymentHistoryByMember, fetchSubscriptionsByBranch, purchaseAdditionalSubscription, fetchDashboardSummary, fetchMembershipHistory } from '../utils/apiConfig';
import CustomCalendar from './ui/CustomCalendar';
import Toast from './ui/Toast';
import { AccessDenied } from './ui/index';

// New API fetch function for member payment details
const fetchMemberPaymentDetails = async () => {
  const endpoint = '/api/payment-transactions/details';
  const token = localStorage.getItem('authToken');
  if (!token) throw new Error('No authentication token found. Please login again.');
  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  });

  const data = await response.json();

  // Check for specific 403 access denied response
  if (data.statusCode === 403 && data.message && data.message.includes("You do not have permission to access payment details")) {
    throw new Error('ACCESS_DENIED_PAYMENTS');
  }

  if (!response.ok) throw new Error('Failed to fetch member payment details');
  return data;
};
import PaymentHistoryModal from './PaymentHistoryModal';
import MembershipTimelineModal from './MembershipTimelineModal';

interface PaymentsProps {
  selectedBranch?: string;
  onAccessibleBranchesChange?: (branches: string[]) => void;
  onAccessDeniedChange?: (isAccessDenied: boolean) => void;
}


interface Branch {
  id: string;
  name: string;
  isActive: boolean;
}

interface GymInfo {
  name: string;
  address: string;
  phone: string;
}

const Payments: React.FC<PaymentsProps> = ({ selectedBranch = 'All Branches', onAccessibleBranchesChange, onAccessDeniedChange }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [branchFilter, setBranchFilter] = useState(selectedBranch);
  const [sortBy, setSortBy] = useState('memberId');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [showActionDropdown, setShowActionDropdown] = useState<number | null>(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [payments, setPayments] = useState<any[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [gymInfo] = useState<GymInfo>({
    name: 'RC FITNESS STUDIO',
    address: '123 Fitness Street, Nellore',
    phone: '+91 98765 43210'
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [accessibleBranches, setAccessibleBranches] = useState<string[]>([]);
  const [showPartialPaymentModal, setShowPartialPaymentModal] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [toastDuration, setToastDuration] = useState(3000);
  const [showPaymentHistoryModal, setShowPaymentHistoryModal] = useState(false);
  const [selectedPaymentForHistory, setSelectedPaymentForHistory] = useState<any>(null);
  const [paymentHistoryData, setPaymentHistoryData] = useState<any[]>([]);
  const [isLoadingPaymentHistory, setIsLoadingPaymentHistory] = useState(false);
  const [paymentHistoryError, setPaymentHistoryError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Membership Timeline Modal State
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [membershipTimelineData, setMembershipTimelineData] = useState<any>(null);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);

  // Multiple Payment Methods Modal State
  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false);
  const [selectedPaymentMethodDetails, setSelectedPaymentMethodDetails] = useState('');

  // Multiple Payment Methods for Make Payment Modal
  const [isMultiplePaymentMethods, setIsMultiplePaymentMethods] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<{ paymentMethod: string, amount: string }[]>([{ paymentMethod: '', amount: '' }]);

  // Date Range Filter State
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Renew/Upgrade Modal State
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [renewBranch, setRenewBranch] = useState('');
  const [renewBranchId, setRenewBranchId] = useState<number | null>(null);
  const [renewMembership, setRenewMembership] = useState('');
  const [renewPaymentMethod, setRenewPaymentMethod] = useState('');
  const [renewPaymentMethod1, setRenewPaymentMethod1] = useState('');
  const [renewPaymentMethod2, setRenewPaymentMethod2] = useState('');
  const [renewPaymentAmount1, setRenewPaymentAmount1] = useState('');
  const [renewPaymentAmount2, setRenewPaymentAmount2] = useState('');
  const [renewPaymentReceived, setRenewPaymentReceived] = useState('');
  const [renewDiscount, setRenewDiscount] = useState('');
  const [renewDueDate, setRenewDueDate] = useState('');
  const [renewNotes, setRenewNotes] = useState('');
  const [renewStartingDate, setRenewStartingDate] = useState('');
  const [renewTargetPayment, setRenewTargetPayment] = useState<any>(null);
  const [renewSubscriptions, setRenewSubscriptions] = useState<any[]>([]);
  const [loadingSubscriptions, setLoadingSubscriptions] = useState(false);

  // Upgrade Modal State
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeBranch, setUpgradeBranch] = useState('');
  const [upgradeBranchId, setUpgradeBranchId] = useState<number | null>(null);
  const [upgradeMembership, setUpgradeMembership] = useState('');
  const [upgradePaymentMethod, setUpgradePaymentMethod] = useState('');
  const [upgradePaymentReceived, setUpgradePaymentReceived] = useState('');
  const [upgradeDiscount, setUpgradeDiscount] = useState('');
  const [upgradeTargetPayment, setUpgradeTargetPayment] = useState<any>(null);
  const [upgradeSubscriptions, setUpgradeSubscriptions] = useState<any[]>([]);
  const [loadingUpgradeSubscriptions, setLoadingUpgradeSubscriptions] = useState(false);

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

  // Renew/Upgrade Modal Functions
  const openRenewModal = (payment: any) => {
    setRenewTargetPayment(payment);
    setRenewBranch(payment.branchName || '');

    // Find the branch ID from the branch name
    const currentBranch = branches.find(branch => branch.name === payment.branchName);
    if (currentBranch) {
      setRenewBranchId(parseInt(currentBranch.id));
      // Fetch subscriptions for this branch
      fetchSubscriptionsForBranch(parseInt(currentBranch.id));
    }

    setRenewMembership(''); // Don't pre-select existing membership, let user choose
    setRenewPaymentMethod('');
    setRenewPaymentReceived('');
    setShowRenewModal(true);
    setShowActionDropdown(null);
  };

  const closeRenewModal = () => {
    setShowRenewModal(false);
    setRenewBranch('');
    setRenewBranchId(null);
    setRenewMembership('');
    setRenewPaymentMethod('');
    setRenewPaymentMethod1('');
    setRenewPaymentMethod2('');
    setRenewPaymentAmount1('');
    setRenewPaymentAmount2('');
    setRenewPaymentReceived('');
    setRenewDueDate('');
    setRenewNotes('');
    setRenewTargetPayment(null);
    setRenewSubscriptions([]);
    setLoadingSubscriptions(false);
  };

  // Function to fetch subscriptions for a specific branch
  const fetchSubscriptionsForBranch = async (branchId: number) => {
    try {
      setLoadingSubscriptions(true);
      console.log('Fetching subscriptions for branch ID:', branchId);

      const response = await fetchSubscriptionsByBranch(branchId);
      console.log('Subscriptions response:', response);

      // Handle the response based on its structure and filter for active plans only
      let allSubscriptions: any[] = [];
      if (response && response.subscriptions && Array.isArray(response.subscriptions)) {
        allSubscriptions = response.subscriptions;
      } else if (response && Array.isArray(response)) {
        allSubscriptions = response;
      } else {
        console.warn('Unexpected subscriptions response format:', response);
        setRenewSubscriptions([]);
        return;
      }

      // Filter to show only active subscriptions
      const activeSubscriptions = allSubscriptions.filter(subscription =>
        subscription.isActive === true || subscription.isActive === 'true'
      );

      console.log(`Filtered ${activeSubscriptions.length} active subscriptions out of ${allSubscriptions.length} total subscriptions`);
      setRenewSubscriptions(activeSubscriptions);
    } catch (error) {
      console.error('Error fetching subscriptions for branch:', error);
      setRenewSubscriptions([]);
    } finally {
      setLoadingSubscriptions(false);
    }
  };

  // Handle branch change in renew modal
  const handleRenewBranchChange = (branchName: string) => {
    setRenewBranch(branchName);
    setRenewMembership(''); // Reset membership selection
    setRenewPaymentReceived(''); // Reset payment amount

    if (branchName) {
      const selectedBranch = branches.find(branch => branch.name === branchName);
      if (selectedBranch) {
        const branchId = parseInt(selectedBranch.id);
        setRenewBranchId(branchId);
        fetchSubscriptionsForBranch(branchId);
      }
    } else {
      setRenewBranchId(null);
      setRenewSubscriptions([]);
    }
  };

  // Handle membership plan change in renew modal
  const handleRenewMembershipChange = (planType: string) => {
    setRenewMembership(planType);

    if (planType && renewSubscriptions.length > 0) {
      // Find the selected subscription - don't auto-fill, let user enter amount
      const selectedSubscription = renewSubscriptions.find(sub => sub.planType === planType);
      if (selectedSubscription) {
        // Clear payment amount to allow manual entry
        setRenewPaymentReceived('');
      }
    } else {
      // Clear payment amount if no plan selected
      setRenewPaymentReceived('');
    }
  };

  // Helper function to get selected subscription plan details
  const getSelectedSubscription = () => {
    if (!renewMembership || renewSubscriptions.length === 0) return null;
    return renewSubscriptions.find(sub => sub.planType === renewMembership);
  };

  // Helper function to calculate payment validation
  const getPaymentValidation = () => {
    const selectedPlan = getSelectedSubscription();

    // For multiple payment methods, calculate total from individual amounts
    let paymentAmount: number;
    if (renewPaymentMethod === 'Multiple') {
      const amount1 = parseFloat(renewPaymentAmount1 || '0');
      const amount2 = parseFloat(renewPaymentAmount2 || '0');
      paymentAmount = amount1 + amount2;
    } else {
      paymentAmount = parseFloat(renewPaymentReceived);
    }

    if (!selectedPlan || isNaN(paymentAmount) || paymentAmount === 0) {
      return null;
    }

    const originalPrice = selectedPlan.finalPrice || selectedPlan.price;
    const discountAmount = renewDiscount ? parseFloat(renewDiscount) : 0;
    const planPrice = Math.max(0, originalPrice - discountAmount);
    const difference = paymentAmount - planPrice;

    return {
      planPrice,
      paymentAmount,
      difference,
      dueAmount: Math.max(0, planPrice - paymentAmount),
      overpaid: difference > 0,
      fullyPaid: difference === 0,
      underpaid: difference < 0
    };
  };

  const paymentValidation = getPaymentValidation();

  // Handle renew/upgrade subscription submission
  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!renewTargetPayment || !renewBranchId || !renewMembership || !renewStartingDate) {
      return;
    }

    // Get payment validation
    const validation = getPaymentValidation();

    if (!validation) {
      setToastMessage('Please enter payment details.');
      setToastType('error');
      setToastDuration(3000);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      return;
    }

    // Check if partial payment and due date is required
    if (validation && validation.underpaid && !renewDueDate) {
      setToastMessage('Due date is required for partial payment.');
      setToastType('error');
      setToastDuration(3000);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      return;
    }

    // Validate payment method selection
    if (renewPaymentMethod === 'Multiple') {
      if (!renewPaymentMethod1 || !renewPaymentMethod2 || !renewPaymentAmount1 || !renewPaymentAmount2) {
        setToastMessage('Please fill in both payment methods and amounts.');
        setToastType('error');
        setToastDuration(3000);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
        return;
      }
      // Validation passed - amounts are available in renewPaymentAmount1 and renewPaymentAmount2
    } else if (!renewPaymentMethod) {
      setToastMessage('Please select a payment method.');
      setToastType('error');
      setToastDuration(3000);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      return;
    } else if (!renewPaymentReceived) {
      setToastMessage('Please enter payment amount.');
      setToastType('error');
      setToastDuration(3000);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      return;
    }

    try {
      setIsProcessingPayment(true);

      // Get the selected subscription details
      const selectedSubscription = getSelectedSubscription();
      if (!selectedSubscription) {
        throw new Error('Selected subscription not found');
      }

      // Calculate payment received based on payment method
      const paymentReceived = renewPaymentMethod === 'Multiple'
        ? parseFloat(renewPaymentAmount1) + parseFloat(renewPaymentAmount2)
        : parseFloat(renewPaymentReceived);

      // Prepare the API data
      const subscriptionData: any = {
        memberId: renewTargetPayment.memberId || renewTargetPayment.id,
        branchId: renewBranchId,
        subscriptionId: selectedSubscription.id,
        paymentReceived: paymentReceived,
        discount: renewDiscount ? parseFloat(renewDiscount) : undefined,
        notes: renewNotes || `Purchase of additional ${selectedSubscription.planType} plan`,
        startingDate: renewStartingDate ? `${renewStartingDate}T09:00:00` : undefined
      };

      // Add payment method(s)
      if (renewPaymentMethod === 'Multiple') {
        subscriptionData.paymentMethods = [
          { paymentMethod: renewPaymentMethod1, amount: parseFloat(renewPaymentAmount1) },
          { paymentMethod: renewPaymentMethod2, amount: parseFloat(renewPaymentAmount2) }
        ];
      } else {
        subscriptionData.paymentMethod = renewPaymentMethod;
      }

      // Add due date if partial payment
      if (validation && validation.underpaid && renewDueDate) {
        subscriptionData.dueDate = `${renewDueDate}T00:00:00`;
      }

      console.log('Submitting additional subscription purchase:', subscriptionData);

      // Call the API
      const response = await purchaseAdditionalSubscription(subscriptionData);

      // Show success message
      setToastMessage(response.message || 'Additional subscription purchased successfully');
      setToastType('success');
      setToastDuration(3000);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);

      // Close modal and refresh data
      closeRenewModal();

      // Refresh revenue cards after successful subscription purchase
      await refreshRevenueData();

    } catch (error: any) {
      console.error('Error purchasing additional subscription:', error);
      setToastMessage(error.message || 'Failed to purchase additional subscription');
      setToastType('error');

      // Show toast for 10 seconds if it's about clearing existing subscription payment
      const isUpcomingSubscriptionError = error.message &&
        (error.message.includes('Please clear existing upcoming subscription payment first') ||
          error.message.includes('clear existing upcoming subscription payment'));
      const duration = isUpcomingSubscriptionError ? 10000 : 3000;

      if (isUpcomingSubscriptionError) {
        console.log('Showing extended 10-second toast for upcoming subscription payment error');
      }

      setToastDuration(duration);
      setShowToast(true);
      setTimeout(() => setShowToast(false), duration);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Upgrade Modal Functions
  const openUpgradeModal = (payment: any) => {
    setUpgradeTargetPayment(payment);
    setUpgradeBranch(payment.branchName || '');

    // Find the branch ID from the branch name
    const currentBranch = branches.find(branch => branch.name === payment.branchName);
    if (currentBranch) {
      setUpgradeBranchId(parseInt(currentBranch.id));
      // Fetch subscriptions for this branch
      fetchSubscriptionsForUpgrade(parseInt(currentBranch.id));
    }

    setUpgradeMembership('');
    setUpgradePaymentMethod('');
    setUpgradePaymentReceived('');
    setUpgradeDiscount('');
    setShowUpgradeModal(true);
    setShowActionDropdown(null);
  };

  const closeUpgradeModal = () => {
    setShowUpgradeModal(false);
    setUpgradeBranch('');
    setUpgradeBranchId(null);
    setUpgradeMembership('');
    setUpgradePaymentMethod('');
    setUpgradePaymentReceived('');
    setUpgradeDiscount('');
    setUpgradeTargetPayment(null);
    setUpgradeSubscriptions([]);
    setLoadingUpgradeSubscriptions(false);
  };

  // Function to fetch subscriptions for upgrade
  const fetchSubscriptionsForUpgrade = async (branchId: number) => {
    try {
      setLoadingUpgradeSubscriptions(true);
      const response = await fetchSubscriptionsByBranch(branchId);
      
      let allSubscriptions: any[] = [];
      if (response && response.subscriptions && Array.isArray(response.subscriptions)) {
        allSubscriptions = response.subscriptions;
      } else if (response && Array.isArray(response)) {
        allSubscriptions = response;
      }

      const activeSubscriptions = allSubscriptions.filter(subscription =>
        subscription.isActive === true || subscription.isActive === 'true'
      );

      setUpgradeSubscriptions(activeSubscriptions);
    } catch (error) {
      console.error('Error fetching subscriptions for upgrade:', error);
      setUpgradeSubscriptions([]);
    } finally {
      setLoadingUpgradeSubscriptions(false);
    }
  };

  // Handle branch change in upgrade modal
  const handleUpgradeBranchChange = (branchName: string) => {
    setUpgradeBranch(branchName);
    setUpgradeMembership('');
    setUpgradePaymentReceived('');

    if (branchName) {
      const selectedBranch = branches.find(branch => branch.name === branchName);
      if (selectedBranch) {
        const branchId = parseInt(selectedBranch.id);
        setUpgradeBranchId(branchId);
        fetchSubscriptionsForUpgrade(branchId);
      }
    } else {
      setUpgradeBranchId(null);
      setUpgradeSubscriptions([]);
    }
  };

  // Helper function to get selected upgrade subscription
  const getSelectedUpgradeSubscription = () => {
    if (!upgradeMembership || upgradeSubscriptions.length === 0) return null;
    return upgradeSubscriptions.find(sub => sub.planType === upgradeMembership);
  };

  // Handle upgrade submission
  const handleUpgradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!upgradeTargetPayment || !upgradeBranchId || !upgradeMembership || !upgradePaymentMethod || !upgradePaymentReceived) {
      setToastMessage('Please fill in all required fields.');
      setToastType('error');
      setToastDuration(3000);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      return;
    }

    try {
      setIsProcessingPayment(true);

      const selectedSubscription = getSelectedUpgradeSubscription();
      if (!selectedSubscription) {
        throw new Error('Selected subscription not found');
      }

      const requestData = {
        memberId: upgradeTargetPayment.memberId || upgradeTargetPayment.id,
        branchId: upgradeBranchId,
        planId: selectedSubscription.id,
        paymentReceived: parseFloat(upgradePaymentReceived),
        paymentMethod: upgradePaymentMethod,
        discount: upgradeDiscount ? parseFloat(upgradeDiscount) : 0
      };

      const token = localStorage.getItem('authToken');
      if (!token) throw new Error('No authentication token found. Please login again.');

      const response = await fetch('/api/subscriptions/upgrade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to upgrade subscription');
      }

      // Show success message
      setToastMessage(data.message || 'Subscription upgraded successfully');
      setToastType('success');
      setToastDuration(3000);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);

      // Close modal and refresh data
      closeUpgradeModal();

      // Refresh payments data
      const paymentsData = await fetchMemberPaymentDetails();
      const members = paymentsData.members || [];
      setPayments(members);

      // Refresh revenue data
      await refreshRevenueData();

    } catch (error: any) {
      console.error('Error upgrading subscription:', error);
      setToastMessage(error.message || 'Failed to upgrade subscription');
      setToastType('error');
      setToastDuration(3000);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Fetch payments data from new API
  useEffect(() => {
    const getPayments = async () => {
      const startTime = Date.now();
      try {
        setIsLoading(true);
        setError(null);
        const data = await fetchMemberPaymentDetails();
        const members = data.members || [];
        setPayments(members);

        // Extract accessible branches from the payment data
        if (members.length > 0) {
          const branchNames: string[] = [];
          members.forEach((member: any) => {
            if (member.branchName && typeof member.branchName === 'string' && member.branchName.trim() !== '') {
              branchNames.push(member.branchName);
            }
          });
          const uniqueAccessibleBranches = [...new Set(branchNames)];
          setAccessibleBranches(uniqueAccessibleBranches);

          // Notify parent component
          if (onAccessibleBranchesChange) {
            onAccessibleBranchesChange(uniqueAccessibleBranches);
          }
        }
      } catch (err) {
        console.error(err);
        // Check for specific access denied error
        if (err instanceof Error && err.message === 'ACCESS_DENIED_PAYMENTS') {
          setError("You don't have permission to view payments and billing");
          if (onAccessDeniedChange) {
            onAccessDeniedChange(true);
          }
        } else {
          setError("Failed to load payment data");
          if (onAccessDeniedChange) {
            onAccessDeniedChange(false);
          }
        }

        // Add some mock data for testing if API fails
        const mockData = [
          {
            memberId: 1,
            memberName: "anand",
            totalAmount: "5400",
            paidAmount: "5400",
            remainingAmount: "0",
            dueDate: "2025-12-18",
            paymentDate: "2025-09-18",
            memberStatus: "Paid",
            paymentMethod: "Card",
            branchName: "Current Office Center",
            planType: "Premium",
            planName: "Premium",
            memberEmail: "anand@email.com",
            memberPhone: "+91 98765 43210",
            email: "anand@email.com",
            phoneNumber: "+91 98765 43210",
            invoiceNumber: "INV-2025-001"
          },
          {
            memberId: 2,
            memberName: "Prasad",
            totalAmount: "1700",
            paidAmount: "1700",
            remainingAmount: "0",
            dueDate: "2025-11-18",
            paymentDate: "2025-09-18",
            memberStatus: "Paid",
            paymentMethod: "Card",
            branchName: "Jagthalapuram",
            planType: "Basic",
            planName: "Basic",
            memberEmail: "prasad@email.com",
            memberPhone: "+91 98765 43211",
            email: "prasad@email.com",
            phoneNumber: "+91 98765 43211",
            invoiceNumber: "INV-2025-002"
          },
          {
            memberId: 3,
            memberName: "Priya",
            totalAmount: "1800",
            paidAmount: "1800",
            remainingAmount: "0",
            dueDate: "2025-10-18",
            paymentDate: "2025-09-18",
            memberStatus: "Paid",
            paymentMethod: "Cash",
            branchName: "Stonehousepet",
            planType: "Standard",
            planName: "Standard",
            memberEmail: "priya@email.com",
            memberPhone: "+91 98765 43212",
            email: "priya@email.com",
            phoneNumber: "+91 98765 43212",
            invoiceNumber: "INV-2025-003"
          },
          {
            memberId: 4,
            memberName: "vikas",
            totalAmount: "17500",
            paidAmount: "17500",
            remainingAmount: "0",
            dueDate: "2025-11-03",
            paymentDate: "2025-09-03",
            memberStatus: "Paid",
            paymentMethod: "Cash",
            branchName: "Stonehousepet",
            planType: "Premium",
            planName: "Premium",
            memberEmail: "vikas@email.com",
            memberPhone: "+91 98765 43213",
            email: "vikas@email.com",
            phoneNumber: "+91 98765 43213",
            invoiceNumber: "INV-2025-004"
          },
          {
            memberId: 5,
            memberName: "ranjith",
            totalAmount: "9500",
            paidAmount: "9500",
            remainingAmount: "0",
            dueDate: "2025-08-17",
            paymentDate: "2025-07-17",
            memberStatus: "Paid",
            paymentMethod: "Cash",
            branchName: "Vedayapalem",
            planType: "Basic",
            planName: "Basic",
            memberEmail: "ranjith@email.com",
            memberPhone: "+91 98765 43214",
            email: "ranjith@email.com",
            phoneNumber: "+91 98765 43214",
            invoiceNumber: "INV-2025-005"
          },
          {
            memberId: 6,
            memberName: "Googly",
            totalAmount: "17500",
            paidAmount: "17500",
            remainingAmount: "0",
            dueDate: "2025-11-10",
            paymentDate: "2025-07-10",
            memberStatus: "Paid",
            paymentMethod: "Cash",
            branchName: "Stonehousepet",
            planType: "Premium",
            planName: "Premium",
            memberEmail: "googly@email.com",
            memberPhone: "+91 98765 43215",
            email: "googly@email.com",
            phoneNumber: "+91 98765 43215",
            invoiceNumber: "INV-2025-006"
          },
          {
            memberId: 7,
            memberName: "likith",
            totalAmount: "5000",
            paidAmount: "5000",
            remainingAmount: "0",
            dueDate: "2025-09-08",
            paymentDate: "2025-07-08",
            memberStatus: "Paid",
            paymentMethod: "Card",
            branchName: "Vanamthopu Center",
            planType: "Standard",
            planName: "Standard",
            memberEmail: "likith@email.com",
            memberPhone: "+91 98765 43216",
            email: "likith@email.com",
            phoneNumber: "+91 98765 43216",
            invoiceNumber: "INV-2025-007"
          },
          {
            memberId: 8,
            memberName: "srikanth",
            totalAmount: "9500",
            paidAmount: "9500",
            remainingAmount: "0",
            dueDate: "2025-12-11",
            paymentDate: "2025-06-11",
            memberStatus: "Paid",
            paymentMethod: "Cash",
            branchName: "Vedayapalem",
            planType: "Basic",
            planName: "Basic",
            memberEmail: "srikanth@email.com",
            memberPhone: "+91 98765 43217",
            email: "srikanth@email.com",
            phoneNumber: "+91 98765 43217",
            invoiceNumber: "INV-2025-008"
          }
        ];
        setPayments(mockData);
      } finally {
        // Ensure skeleton shows for at least 1 second
        const elapsedTime = Date.now() - startTime;
        const remainingTime = Math.max(1000 - elapsedTime, 0);
        setTimeout(() => {
          setIsLoading(false);
        }, remainingTime);
      }
    };

    const getBranches = async () => {
      try {
        const response = await fetchBranches();
        // Make sure we always have a valid array of branches
        const branchesData = response.branches || [];
        setBranches(Array.isArray(branchesData) ? branchesData : []);
      } catch (err) {
        console.error("Failed to load branches", err);
        // Set fallback branches in case of error
        setBranches([
          { id: '1', name: 'Current Office Center', isActive: true },
          { id: '2', name: 'Jagthalapuram', isActive: true },
          { id: '3', name: 'Stonehousepet', isActive: true },
          { id: '4', name: 'Vedayapalem', isActive: true },
          { id: '5', name: 'Vanamthopu Center', isActive: true }
        ]);
      }
    };

    getPayments();
    getBranches();
  }, []);

  // Auto-select branch in renew modal when only one branch is available
  useEffect(() => {
    if (branches.length === 1 && showRenewModal && !renewBranch) {
      const singleBranch = branches[0];
      setRenewBranch(singleBranch.name);
      setRenewBranchId(parseInt(singleBranch.id));
      // Fetch subscriptions for the auto-selected branch
      fetchSubscriptionsForBranch(parseInt(singleBranch.id));
    }
  }, [branches, showRenewModal, renewBranch]);

  // Sync branch filter with selected branch from navbar
  useEffect(() => {
    // Update branch filter to match the selected branch from navbar
    if (selectedBranch) {
      setBranchFilter(selectedBranch);
    }
  }, [selectedBranch]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
    // Force re-calculation of stats when branch filter changes
    const forceUpdate = () => { };
    forceUpdate();
  }, [searchTerm, statusFilter, methodFilter, branchFilter, sortBy, sortOrder, startDate, endDate]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.action-dropdown')) {
        setShowActionDropdown(null);
      }
    };

    if (showActionDropdown !== null) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showActionDropdown]);

  // Fetch revenue data when component mounts or selectedBranch changes
  useEffect(() => {
    const getRevenueData = async () => {
      try {
        setIsLoadingRevenue(true);
        setRevenueError(null);
        const data = await fetchDashboardSummary();
        console.log('Dashboard summary data fetched:', data);
        setRevenueData(data);
      } catch (err) {
        console.error('Failed to load dashboard summary data:', err);
        setRevenueError('Failed to load dashboard summary data');
      } finally {
        setIsLoadingRevenue(false);
      }
    };

    getRevenueData();
  }, [selectedBranch]);

  // Helper function to refresh revenue data after payment operations
  const refreshRevenueData = async () => {
    try {
      console.log('Refreshing dashboard summary data after payment operation...');
      const data = await fetchDashboardSummary();
      console.log('Dashboard summary data refreshed:', data);
      setRevenueData(data);
    } catch (err) {
      console.error('Failed to refresh dashboard summary data:', err);
      setRevenueError('Failed to refresh dashboard summary data');
    }
  };

  // Helper function to get the actual status considering expiry date and due date
  const getActualStatus = (payment: any) => {
    const memberStatus = payment.memberStatus || 'Pending';

    // Check if payment is overdue based on dueDate
    if (payment.dueDate && isOverdue(payment.dueDate)) {
      const remainingAmount = parseFloat(payment.remainingAmount || payment.amountRemaining || '0');
      if (remainingAmount > 0) {
        return 'Overdue';
      }
    }

    // Check if membership has expired based on planExpiry date
    if (payment.planExpiry) {
      const expiry = new Date(payment.planExpiry);
      const now = new Date();
      const diff = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      // If membership has expired (diff <= 0)
      if (diff <= 0) {
        const remainingAmount = parseFloat(payment.remainingAmount || payment.amountRemaining || '0');

        // If there's remaining amount to pay, it's "Overdue"
        if (remainingAmount > 0) {
          return 'Overdue';
        }
        // If no remaining amount, it's "Expired"
        else {
          return 'Expired';
        }
      }
    }

    return memberStatus;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Paid':
      case 'Active':
        return 'bg-[#087BEB] bg-opacity-20 text-[#087BEB]';
      case 'Pending': return 'bg-yellow-900 text-yellow-300';
      case 'Overdue': return 'bg-red-900 text-red-300';
      case 'Expired': return 'bg-orange-900 text-orange-300';
      default: return 'bg-gray-700 text-gray-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Paid':
      case 'Active':
        return <CheckCircle className="h-4 w-4" />;
      case 'Pending': return <Clock className="h-4 w-4" />;
      case 'Overdue': return <AlertTriangle className="h-4 w-4 animate-pulse" />;
      case 'Expired': return <AlertTriangle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getMethodIcon = (method: string | null) => {
    if (!method) return null;
    switch (method) {
      case 'UPI': return <Smartphone className="h-4 w-4 text-[#087BEB]" />;
      case 'Card': return <CreditCard className="h-4 w-4 text-purple-400" />;
      case 'Cash': return <Banknote className="h-4 w-4 text-[#087BEB]" />;
      case 'Bank Transfer': return <Building2 className="h-4 w-4 text-orange-400" />;
      default: return <IndianRupee className="h-4 w-4 text-gray-400" />;
    }
  };

  const isMultiplePaymentMethod = (method: string | null) => {
    if (!method) return false;
    // Check if payment method contains comma (e.g., "Cash: 1000, UPI: 500")
    return method.includes(',');
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';

    // Format date as DD-MM-YYYY
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const isOverdue = (dateString: string | undefined) => {
    if (!dateString) return false;
    const dueDate = new Date(dateString);
    if (isNaN(dueDate.getTime())) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to beginning of day for fair comparison
    dueDate.setHours(0, 0, 0, 0);

    return dueDate.getTime() <= today.getTime();
  };

  const openPartialPaymentModal = (payment: any) => {
    setSelectedPayment(payment);
    setPaymentAmount('');
    setPaymentMethod('');
    setPaymentNotes('');
    setShowPartialPaymentModal(true);
    setShowActionDropdown(null);
  };

  const closePartialPaymentModal = () => {
    setShowPartialPaymentModal(false);
    setPaymentAmount('');
    setPaymentMethod('');
    setPaymentNotes('');
    setSelectedPayment(null);
    setIsMultiplePaymentMethods(false);
    setPaymentMethods([{ paymentMethod: '', amount: '' }]);
  };

  // Export to Excel function
  const exportToExcel = async () => {
    try {
      setIsExporting(true);

      // Add a small delay to show the loading animation
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Prepare data for Excel export
      const exportData = filteredPayments.map((payment, index) => ({
        'S.No': index + 1,
        'Member Name': payment.memberName || 'N/A',
        'Plan': payment.planName || payment.planType || 'N/A',
        'Branch': payment.branchName || 'N/A',
        'Total Amount (₹)': parseFloat(payment.totalAmount || 0).toLocaleString(),
        'Paid Amount (₹)': parseFloat(payment.paidAmount || 0).toLocaleString(),
        'Remaining Amount (₹)': parseFloat(payment.remainingAmount || 0).toLocaleString(),
        'Due Date': formatDate(payment.dueDate),
        'Payment Date': payment.paymentDate ? formatDate(payment.paymentDate) : 'Not Paid',
        'Status': getActualStatus(payment) === 'Active' ? 'Paid' : getActualStatus(payment),
        'Payment Method': payment.paymentMethod || 'N/A',
        'Member Phone': payment.memberPhone || payment.phoneNumber || 'N/A',
        'Member Email': payment.memberEmail || payment.email || 'N/A',
        'Invoice Number': payment.invoiceNumber || 'N/A'
      }));

      // Create workbook and worksheet
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();

      // Set column widths
      const colWidths = [
        { wch: 8 },   // S.No
        { wch: 20 },  // Member Name
        { wch: 25 },  // Plan
        { wch: 15 },  // Branch
        { wch: 15 },  // Total Amount
        { wch: 15 },  // Paid Amount
        { wch: 18 },  // Remaining Amount
        { wch: 12 },  // Due Date
        { wch: 12 },  // Payment Date
        { wch: 12 },  // Status
        { wch: 15 },  // Payment Method
        { wch: 15 },  // Member Phone
        { wch: 25 },  // Member Email
        { wch: 18 }   // Invoice Number
      ];
      ws['!cols'] = colWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, 'Payments Report');

      // Generate filename with current date
      const today = new Date();
      const dateStr = `${today.getDate().toString().padStart(2, '0')}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getFullYear()}`;
      const filename = `Payments_Report_${dateStr}.xlsx`;

      // Save file
      XLSX.writeFile(wb, filename);

      // Show success message
      setToastMessage('Excel report exported successfully!');
      setToastType('success');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);

    } catch (error) {
      console.error('Error exporting to Excel:', error);
      setToastMessage('Failed to export Excel report. Please try again.');
      setToastType('error');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  const openPaymentHistoryModal = async (payment: any) => {
    setSelectedPaymentForHistory(payment);
    setShowPaymentHistoryModal(true);
    setIsLoadingPaymentHistory(true);
    setPaymentHistoryError(null);
    setPaymentHistoryData([]);

    try {
      // Extract member ID from the payment object
      const memberId = payment.memberId || payment.id;
      if (!memberId) {
        throw new Error('Member ID not found in payment object');
      }

      console.log('Opening payment history for payment:', payment);
      console.log(`Fetching payment history for member ID: ${memberId}`);

      // Call the API to fetch payment history
      const result = await fetchPaymentHistoryByMember(memberId);

      console.log('Payment history API result:', result);

      if (result.status === 200) {
        setPaymentHistoryData(result.paymentHistories);
        console.log('Payment history data set:', result.paymentHistories);
      } else {
        const errorMsg = result.message || 'Failed to load payment history';
        console.error('API returned error status:', result.status, errorMsg);
        setPaymentHistoryError(errorMsg);
      }
    } catch (error) {
      console.error('Error fetching payment history:', error);
      setPaymentHistoryError('Failed to load payment history. Please try again.');
    } finally {
      setIsLoadingPaymentHistory(false);
    }
  };

  const openMembershipTimelineModal = async (payment: any) => {
    const memberId = payment.memberId || payment.id;
    if (!memberId) {
      setToastMessage('Member ID not found');
      setToastType('error');
      setShowToast(true);
      return;
    }

    setShowTimelineModal(true);
    setIsLoadingTimeline(true);
    setMembershipTimelineData(null);

    try {
      const data = await fetchMembershipHistory(memberId);
      setMembershipTimelineData(data);
    } catch (error: any) {
      console.error('Error fetching membership history:', error);
      setToastMessage('Failed to load membership timeline');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsLoadingTimeline(false);
    }
  };

  const closePaymentHistoryModal = () => {
    setShowPaymentHistoryModal(false);
    setSelectedPaymentForHistory(null);
    setPaymentHistoryData([]);
    setPaymentHistoryError(null);
  };

  const handlePartialPayment = async () => {
    if (!selectedPayment || !paymentAmount) return;

    // Validate based on payment mode
    if (isMultiplePaymentMethods) {
      // Validate multiple payment methods
      const hasEmptyFields = paymentMethods.some(pm => !pm.paymentMethod || !pm.amount);
      if (hasEmptyFields) return;
    } else {
      // Validate single payment method
      if (!paymentMethod) return;
    }

    setIsProcessingPayment(true);
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found. Please login again.');
      }

      const requestBody: any = {
        memberId: selectedPayment.memberId || selectedPayment.id,
        amountPaying: parseFloat(paymentAmount),
        notes: paymentNotes || '',
      };

      if (isMultiplePaymentMethods) {
        requestBody.paymentMethods = paymentMethods.map(pm => ({
          paymentMethod: pm.paymentMethod,
          amount: parseFloat(pm.amount)
        }));
      } else {
        requestBody.paymentMethod = paymentMethod;
      }

      const response = await fetch('/api/payment-transactions/remaining-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (response.ok && data.statusCode === 201) {
        setToastType('success');
        setToastMessage(data.message || 'Payment processed successfully.');
        setShowToast(true);
        setShowPartialPaymentModal(false);

        // Reset form fields
        setPaymentAmount('');
        setPaymentMethod('');
        setPaymentNotes('');
        setSelectedPayment(null);
        setIsMultiplePaymentMethods(false);
        setPaymentMethods([{ paymentMethod: '', amount: '' }]);
        setIsMultiplePaymentMethods(false);
        setPaymentMethods([{ paymentMethod: '', amount: '' }]);

        // Refresh payment data
        try {
          const refreshedData = await fetchMemberPaymentDetails();
          setPayments(refreshedData.members || []);
        } catch (refreshError) {
          console.error('Error refreshing payment data:', refreshError);
          // Handle access denied error during refresh
          if (refreshError instanceof Error && refreshError.message === 'ACCESS_DENIED_PAYMENTS') {
            setError("You don't have permission to view payments and billing");
            return;
          }
          // For other errors, we'll just log them and not update the payments list
        }

        // Refresh revenue cards after successful payment
        await refreshRevenueData();

        setTimeout(() => setShowToast(false), 3000);
      } else {
        setToastType('error');
        setToastMessage(data.message || 'Failed to process payment.');
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (error: any) {
      console.error('Payment processing error:', error);
      setToastType('error');
      setToastMessage(error.message || 'An error occurred while processing payment.');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const downloadInvoiceAsPdf = (payment: any) => {
    const invoiceElement = document.getElementById('invoice-content');
    if (!invoiceElement) return;

    // Set background color for PDF
    const originalBackground = invoiceElement.style.background;
    invoiceElement.style.background = '#111827';

    html2canvas(invoiceElement, {
      scale: 2, // Higher scale for better quality
      backgroundColor: '#111827',
      logging: false,
      useCORS: true
    }).then(canvas => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

      // Generate filename with invoice number and date
      const invoiceNumber = payment.invoiceNumber || 'invoice';
      const date = new Date().toISOString().split('T')[0];
      const filename = `${invoiceNumber}-${date}.pdf`;

      pdf.save(filename);

      // Reset background
      invoiceElement.style.background = originalBackground;
    });
  };

  const getMethodColor = (method: string | null) => {
    if (!method) return 'bg-gray-700 text-gray-300';
    switch (method) {
      case 'UPI': return 'bg-[#111827] text-gray-300';
      case 'Card': return 'bg-purple-900 text-purple-300';
      case 'Cash': return 'bg-[#087BEB] bg-opacity-20 text-[#087BEB]';
      default: return 'bg-gray-700 text-gray-300';
    }
  };

  // Skeleton Loading Component with Shimmer Effect
  const SkeletonLoader = () => (
    <div className="space-y-6 animate-pulse">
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
            background: linear-gradient(90deg, #111827 25%, #243247 50%, #111827 75%);
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite;
          }
        `}
      </style>

      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-3 flex-1">
                <div className="shimmer h-4 w-24 rounded"></div>
                <div className="shimmer h-8 w-32 rounded"></div>
              </div>
              <div className="shimmer h-8 w-8 rounded-full"></div>
            </div>
          </div>
        ))}
      </div>

      {/* Revenue Progress Skeleton */}
      <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
        <div className="flex justify-between items-center mb-4">
          <div className="space-y-2">
            <div className="shimmer h-5 w-48 rounded"></div>
            <div className="shimmer h-4 w-64 rounded"></div>
          </div>
          <div className="text-right space-y-2">
            <div className="shimmer h-8 w-20 rounded ml-auto"></div>
            <div className="shimmer h-4 w-24 rounded ml-auto"></div>
          </div>
        </div>
        <div className="shimmer h-3 w-full rounded-full"></div>
      </div>

      {/* Search and Filter Bar Skeleton */}
      <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <div className="shimmer h-10 w-64 rounded-lg"></div>
          <div className="flex gap-3">
            <div className="shimmer h-10 w-32 rounded-lg"></div>
            <div className="shimmer h-10 w-32 rounded-lg"></div>
            <div className="shimmer h-10 w-24 rounded-lg"></div>
          </div>
        </div>
      </div>

      {/* Table Skeleton */}
      <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 overflow-hidden">
        {/* Table Header */}
        <div className="bg-[#1B2638] p-4 flex gap-4">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="shimmer h-4 flex-1 rounded"></div>
          ))}
        </div>

        {/* Table Rows */}
        {[...Array(8)].map((_, rowIndex) => (
          <div key={rowIndex} className="p-4 border-t border-[#087BEB] border-opacity-30 flex gap-4 items-center">
            <div className="flex items-center gap-3 flex-1">
              <div className="shimmer h-10 w-10 rounded-full"></div>
              <div className="space-y-2">
                <div className="shimmer h-4 w-32 rounded"></div>
                <div className="shimmer h-3 w-20 rounded"></div>
              </div>
            </div>
            <div className="shimmer h-4 w-24 rounded flex-1"></div>
            <div className="shimmer h-6 w-16 rounded-full flex-1"></div>
            <div className="shimmer h-4 w-20 rounded flex-1"></div>
            <div className="shimmer h-4 w-24 rounded flex-1"></div>
            <div className="shimmer h-4 w-20 rounded flex-1"></div>
            <div className="shimmer h-8 w-8 rounded flex-shrink-0"></div>
          </div>
        ))}

        {/* Pagination Skeleton */}
        <div className="bg-[#1B2638] p-4 flex justify-between items-center">
          <div className="shimmer h-4 w-48 rounded"></div>
          <div className="flex gap-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="shimmer h-8 w-8 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // Show loading indicator while data is being fetched
  if (isLoading) {
    return <SkeletonLoader />;
  }

  // Show error if there was an issue fetching data
  if (error) {
    // Check if it's an access denied error
    if (error === "You don't have permission to view payments and billing") {
      return (
        <AccessDenied
          message="You don't have permission to view payments and billing"
          icon={<CreditCard className="h-8 w-8 text-yellow-400" />}
        />
      );
    }

    // Show general error
    return (
      <div>
        <AccessDenied
          title="Error Loading Payments"
          message={error}
          subtitle="Please try refreshing the page or contact support if the issue persists"
        />
        <div className="mt-4 text-center">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[#087BEB] hover:bg-[#0665C5] text-white rounded-lg transition-colors duration-200"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Define items per page constant - will show 8 members per page
  const itemsPerPage = 8;

  const allFilteredPayments = payments.filter(payment => {
    const memberName = payment.memberName || '';
    const membershipId = String(payment.memberId || '');
    const invoiceNumber = payment.invoiceNumber || '';

    const matchesSearch =
      memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      membershipId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase());

    // Get actual memberStatus considering expiry date
    let memberStatus = getActualStatus(payment);
    if (memberStatus === 'Active') {
      memberStatus = 'Paid';
    }
    // Preserve "Expired" status as is

    // Check if we need to apply overdue filter based on due date
    let matchesStatus = true;
    if (statusFilter === 'Overdue') {
      // Check if the actual status is Overdue (considers both dueDate and planExpiry)
      matchesStatus = memberStatus === 'Overdue';
    } else {
      matchesStatus = statusFilter === 'All' || memberStatus === statusFilter;
    }

    const matchesMethod = methodFilter === 'All' || (payment.paymentMethod || '') === methodFilter;
    const matchesBranch = branchFilter === 'All Branches' || (payment.branchName && payment.branchName === branchFilter);

    // Date range filter for paid date
    let matchesDateRange = true;
    if (startDate || endDate) {
      const paidDate = payment.paidDate || payment.paymentDate || payment.lastPaymentDate;
      if (paidDate) {
        const paymentDate = new Date(paidDate);
        const start = startDate ? new Date(startDate) : null;
        const end = endDate ? new Date(endDate) : null;

        if (start && end) {
          matchesDateRange = paymentDate >= start && paymentDate <= end;
        } else if (start) {
          matchesDateRange = paymentDate >= start;
        } else if (end) {
          matchesDateRange = paymentDate <= end;
        }
      } else {
        // If no paid date and date filter is active, exclude this payment
        matchesDateRange = false;
      }
    }

    return matchesSearch && matchesStatus && matchesMethod && matchesBranch && matchesDateRange;
  }).sort((a, b) => {
    // Special handling: If status filter is "Expired", sort by expiry date descending
    if (statusFilter === 'Expired') {
      const aExpiryDate = a.planExpiry ? new Date(a.planExpiry).getTime() : 0;
      const bExpiryDate = b.planExpiry ? new Date(b.planExpiry).getTime() : 0;
      return bExpiryDate - aExpiryDate; // Descending order (most recent expiry first)
    }

    let aValue, bValue;

    switch (sortBy) {
      case 'memberId':
        aValue = parseInt(a.memberId || a.id || '0');
        bValue = parseInt(b.memberId || b.id || '0');
        break;
      case 'dueDate':
        aValue = new Date(a.dueDate || '').getTime() || 0;
        bValue = new Date(b.dueDate || '').getTime() || 0;
        break;
      case 'amount':
        aValue = parseFloat(a.totalAmount || 0);
        bValue = parseFloat(b.totalAmount || 0);
        break;
      case 'memberName':
        aValue = (a.memberName || '').toLowerCase();
        bValue = (b.memberName || '').toLowerCase();
        break;
      case 'status':
        aValue = a.memberStatus || '';
        bValue = b.memberStatus || '';
        break;
      case 'paymentDate':
        // Get the most recent payment date for sorting
        const aPaymentDate = a.paidDate || a.paymentDate || a.lastPaymentDate;
        const bPaymentDate = b.paidDate || b.paymentDate || b.lastPaymentDate;
        aValue = aPaymentDate ? new Date(aPaymentDate).getTime() : 0;
        bValue = bPaymentDate ? new Date(bPaymentDate).getTime() : 0;
        break;
      default:
        // Default to sorting by member ID (highest first)
        aValue = parseInt(a.memberId || a.id || '0');
        bValue = parseInt(b.memberId || b.id || '0');
    }

    if (sortOrder === 'asc') {
      return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    } else {
      return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
    }
  });

  // Calculate pagination values
  const indexOfLastPayment = currentPage * itemsPerPage;
  const indexOfFirstPayment = indexOfLastPayment - itemsPerPage;
  const filteredPayments = allFilteredPayments.slice(indexOfFirstPayment, indexOfLastPayment);
  const totalPages = Math.ceil(allFilteredPayments.length / itemsPerPage);

  // Handle page navigation
  const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const goToPrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  // Helper function to get current branch revenue stats from API
  const getCurrentBranchRevenue = () => {
    // Calculate counts from actual payments data for accuracy
    const relevantPayments = branchFilter === 'All Branches'
      ? payments
      : payments.filter(p => p.branchName === branchFilter);

    let overdueCount = 0;
    let pendingCount = 0;

    relevantPayments.forEach(payment => {
      const actualStatus = getActualStatus(payment);
      if (actualStatus === 'Overdue') {
        overdueCount++;
      } else if (actualStatus === 'Pending') {
        pendingCount++;
      }
    });

    if (!revenueData) {
      return {
        grandTotalRevenue: 0,
        grandTotalDue: 0,
        countOfOverduePayments: overdueCount,
        countOfPendingPayments: pendingCount,
        totalMembers: relevantPayments.length,
        activeMembers: relevantPayments.filter(p => getActualStatus(p) === 'Active' || getActualStatus(p) === 'Paid').length
      };
    }

    if (branchFilter === 'All Branches') {
      return {
        grandTotalRevenue: revenueData.grandTotalRevenue,
        grandTotalDue: revenueData.grandTotalDue,
        countOfOverduePayments: overdueCount,
        countOfPendingPayments: pendingCount,
        totalMembers: revenueData.totalMembers,
        activeMembers: revenueData.activeMembers
      };
    } else {
      const branchStats = revenueData.branchWiseRevenue.find(
        branch => branch.branchName === branchFilter
      );
      // For branch-specific, calculate counts from table data
      return branchStats ? {
        grandTotalRevenue: branchStats.grandTotalRevenue,
        grandTotalDue: branchStats.grandTotalDue,
        countOfOverduePayments: overdueCount,
        countOfPendingPayments: pendingCount,
        totalMembers: relevantPayments.length,
        activeMembers: relevantPayments.filter(p => getActualStatus(p) === 'Active' || getActualStatus(p) === 'Paid').length
      } : {
        grandTotalRevenue: 0,
        grandTotalDue: 0,
        countOfOverduePayments: overdueCount,
        countOfPendingPayments: pendingCount,
        totalMembers: relevantPayments.length,
        activeMembers: relevantPayments.filter(p => getActualStatus(p) === 'Active' || getActualStatus(p) === 'Paid').length
      };
    }
  };

  const getPaymentStats = () => {
    // Filter payments by branch if a specific branch is selected
    const relevantPayments = (payments || []).filter(payment => {
      if (branchFilter === 'All Branches') {
        return true; // Include all payments when 'All Branches' is selected
      } else {
        // Include only payments from the selected branch
        return payment.branchName === branchFilter;
      }
    });

    console.log('Debug - relevantPayments for branch', branchFilter, ':', relevantPayments);
    console.log('Debug - filtered payments count:', relevantPayments.length);

    // Calculate totals with better error handling
    const totalDue = relevantPayments.reduce((sum, payment) => {
      const amount = parseFloat(payment?.totalAmount || payment?.amount || '0');
      return sum + (isNaN(amount) ? 0 : amount);
    }, 0);

    const totalRevenue = relevantPayments.reduce((sum, payment) => {
      const totalAmount = parseFloat(payment?.totalAmount || payment?.amount || '0');
      const remainingAmount = parseFloat(payment?.remainingAmount || payment?.amountRemaining || '0');
      const paidAmount = totalAmount - remainingAmount;
      console.log('Debug - Payment:', payment.memberName, 'Total:', totalAmount, 'Remaining:', remainingAmount, 'Paid:', paidAmount);
      return sum + (isNaN(paidAmount) ? 0 : paidAmount);
    }, 0);

    // Calculate outstanding as sum of remaining amounts
    const totalOutstanding = relevantPayments.reduce((sum, payment) => {
      const remaining = parseFloat(payment?.remainingAmount || payment?.amountRemaining || '0');
      return sum + (isNaN(remaining) ? 0 : remaining);
    }, 0);

    console.log('Debug - totalDue:', totalDue, 'totalRevenue:', totalRevenue, 'totalOutstanding:', totalOutstanding);
    console.log('Debug - Validation (totalRevenue + totalOutstanding should equal totalDue):', totalRevenue + totalOutstanding, '===', totalDue);

    // Count status based on memberStatus field or derive from payment data
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    const overdue = relevantPayments.filter(p => {
      try {
        // Check for due date first
        if (p.dueDate) {
          const dueDate = new Date(p.dueDate);
          dueDate.setHours(0, 0, 0, 0);
          const remainingAmount = parseFloat(p?.remainingAmount || p?.amountRemaining || '0');

          if (dueDate <= currentDate && remainingAmount > 0) {
            return true;
          }
        }

        // Also check plan expiry as fallback
        if (p.planExpiry) {
          const expiryDate = new Date(p.planExpiry);
          expiryDate.setHours(0, 0, 0, 0);
          const remainingAmount = parseFloat(p?.remainingAmount || p?.amountRemaining || '0');

          if (expiryDate < currentDate && remainingAmount > 0) {
            return true;
          }
        }

        return false;
      } catch (e) {
        return false;
      }
    }).length;

    const pending = relevantPayments.filter(p => {
      try {
        const actualStatus = getActualStatus(p);
        const remainingAmount = parseFloat(p?.remainingAmount || p?.amountRemaining || '0');
        return actualStatus === 'Pending' ||
          (actualStatus !== 'Paid' &&
            actualStatus !== 'Active' &&
            actualStatus !== 'Overdue' &&
            actualStatus !== 'Expired' &&
            remainingAmount > 0);
      } catch (e) {
        return false;
      }
    }).length;

    const paid = relevantPayments.filter(p => {
      try {
        const totalAmount = parseFloat(p?.totalAmount || p?.amount || '0');
        const remainingAmount = parseFloat(p?.remainingAmount || p?.amountRemaining || '0');
        const paidAmount = totalAmount - remainingAmount;

        // Consider it paid if the paid amount equals total amount (remaining is 0)
        return remainingAmount === 0 || paidAmount >= totalAmount;
      } catch (e) {
        return false;
      }
    }).length;

    const active = relevantPayments.filter(p => {
      try {
        const actualStatus = getActualStatus(p);
        return actualStatus === 'Active';
      } catch (e) {
        return false;
      }
    }).length;

    // Calculate collection rate based on what has been collected vs total due
    // Collection rate = (Amount Paid / Total Due) * 100
    // OR alternatively: Collection rate = ((Total Due - Outstanding) / Total Due) * 100
    const collectionRate = totalDue > 0 ? ((totalDue - totalOutstanding) / totalDue) * 100 : 0;

    // Payment method breakdown
    const methodBreakdown = relevantPayments.reduce((acc, payment) => {
      const method = payment?.paymentMethod || 'Unknown';
      const remainingAmount = parseFloat(payment?.remainingAmount || payment?.amountRemaining || '0');
      let amount = 0;

      // Use same logic as total revenue calculation
      if (remainingAmount === 0) {
        amount = parseFloat(payment?.totalAmount || payment?.amount || '0');
      } else {
        amount = parseFloat(payment?.paidAmount || payment?.amountPaid || '0');
      }

      if (!acc[method]) acc[method] = { count: 0, amount: 0 };
      acc[method].count++;
      acc[method].amount += isNaN(amount) ? 0 : amount;
      return acc;
    }, {} as Record<string, { count: number; amount: number }>);

    const stats = {
      totalDue: totalDue || 0,
      totalPaid: totalRevenue || 0,
      totalOutstanding: totalOutstanding || 0,
      overdue: overdue || 0,
      pending: pending || 0,
      paid: paid || 0,
      active: active || 0,
      collectionRate: collectionRate || 0,
      totalMembers: relevantPayments.length || 0,
      methodBreakdown: methodBreakdown || {}
    };

    console.log('Debug - final stats:', stats);
    return stats;
  };

  const stats = getPaymentStats();

  return (
    <>
      <style>
        {`
          .date-input-white::-webkit-calendar-picker-indicator {
            filter: invert(1);
            cursor: pointer;
          }
          .date-input-white::-webkit-inner-spin-button,
          .date-input-white::-webkit-clear-button {
            display: none;
          }
        `}
      </style>
      <div className="space-y-6">
        {/* Branch Indicator - Only show when a specific branch is selected and there are multiple accessible branches */}
        {branchFilter !== 'All Branches' && accessibleBranches.length > 1 && (
          <div className="bg-[#243247] p-4 rounded-xl mb-2 flex items-center justify-between">
            <div className="flex items-center">
              <div className="bg-[#087BEB] bg-opacity-20 p-2 rounded-full mr-3">
                <MapPin className="h-5 w-5 text-[#087BEB]" />
              </div>
              <div>
                <p className="text-gray-400 text-xs">Currently Viewing</p>
                <h3 className="text-white font-medium">{branchFilter} Branch</h3>
              </div>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Revenue</p>
                <p className="text-2xl font-bold text-[#087BEB]">
                  {isLoadingRevenue ? (
                    'Loading...'
                  ) : revenueError ? (
                    '₹0'
                  ) : (
                    `₹${getCurrentBranchRevenue().grandTotalRevenue.toLocaleString()}`
                  )}
                </p>
              </div>
              <IndianRupee className="h-8 w-8 text-[#087BEB]" />
            </div>
          </div>

          <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Outstanding</p>
                <p className="text-2xl font-bold text-[#087BEB]">
                  {isLoadingRevenue ? (
                    'Loading...'
                  ) : revenueError ? (
                    '₹0'
                  ) : (
                    `₹${getCurrentBranchRevenue().grandTotalDue.toLocaleString()}`
                  )}
                </p>
                <p className="text-xs text-gray-300 mt-1">
                  {isLoadingRevenue || revenueError ? (
                    'Loading...'
                  ) : (
                    (() => {
                      const revenue = getCurrentBranchRevenue();
                      const totalAmount = revenue.grandTotalRevenue + revenue.grandTotalDue;
                      return totalAmount > 0
                        ? `${((revenue.grandTotalDue / totalAmount) * 100).toFixed(1)}% of total amount`
                        : 'No outstanding';
                    })()
                  )}
                </p>
              </div>
              <Clock className="h-8 w-8 text-[#087BEB]" />
            </div>
          </div>

          <div
            onClick={() => setStatusFilter(statusFilter === 'Overdue' ? 'All' : 'Overdue')}
            className={`${statusFilter === 'Overdue'
              ? 'bg-[#1B2638] border-red-400 ring-2 ring-red-400/50'
              : 'bg-[#111827] border-red-500'
              } rounded-xl shadow-sm border p-6 cursor-pointer hover:bg-[#1B2638] transition-colors duration-200`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Overdue Payments {branchFilter !== 'All Branches' && `(${branchFilter})`}</p>
                <p className="text-2xl font-bold text-red-400">
                  {isLoadingRevenue ? '...' : revenueError ? '0' : getCurrentBranchRevenue().countOfOverduePayments}
                </p>
                <p className="text-xs text-red-300 mt-1">
                  {statusFilter === 'Overdue' ? 'Showing overdue only' : 'Click to filter by due date'}
                </p>
              </div>
              <div className={`${statusFilter === 'Overdue' ? 'animate-pulse' : ''}`}>
                <AlertTriangle className="h-8 w-8 text-red-400" />
              </div>
            </div>
          </div>

          <div
            onClick={() => setStatusFilter(statusFilter === 'Pending' ? 'All' : 'Pending')}
            className={`${statusFilter === 'Pending'
              ? 'bg-[#1B2638] border-yellow-500'
              : 'bg-[#111827] border-[#087BEB] border-opacity-30'
              } rounded-xl shadow-sm border p-6 cursor-pointer hover:bg-[#1B2638] transition-colors duration-200`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Pending Payments {branchFilter !== 'All Branches' && `(${branchFilter})`}</p>
                <p className="text-2xl font-bold text-yellow-400">
                  {isLoadingRevenue ? '...' : revenueError ? '0' : getCurrentBranchRevenue().countOfPendingPayments}
                </p>
                <p className="text-xs text-yellow-300 mt-1">
                  {statusFilter === 'Pending' ? 'Click to unfilter' : 'Click to filter'}
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-400" />
            </div>
          </div>

          <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Members {branchFilter !== 'All Branches' && `(${branchFilter})`}</p>
                <p className="text-2xl font-bold text-white">
                  {isLoadingRevenue ? '...' : revenueError ? '0' : getCurrentBranchRevenue().totalMembers}
                </p>
                <p className="text-xs text-gray-300 mt-1">
                  Active: {isLoadingRevenue ? '...' : revenueError ? '0' : getCurrentBranchRevenue().activeMembers}
                </p>
              </div>
              <User className="h-8 w-8 text-gray-400" />
            </div>
          </div>
        </div>

        {/* Revenue Collection Progress */}
        <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Revenue Collection Progress</h3>
              <p className="text-gray-400 text-sm">Overall payment collection status across all members</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-[#087BEB]">
                {isLoadingRevenue ? (
                  'Loading...'
                ) : revenueError ? (
                  '0%'
                ) : (
                  (() => {
                    const revenue = getCurrentBranchRevenue();
                    const totalAmount = revenue.grandTotalRevenue + revenue.grandTotalDue;
                    const collectionRate = totalAmount > 0
                      ? (revenue.grandTotalRevenue / totalAmount) * 100
                      : 0;
                    return `${collectionRate.toFixed(1)}%`;
                  })()
                )}
              </div>
              <p className="text-gray-400 text-sm">Collection Rate</p>
            </div>
          </div>

          <div className="space-y-3">
            {/* Overall Progress */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Payment Collection</span>
                <span className="text-gray-300">
                  {isLoadingRevenue ? (
                    'Loading...'
                  ) : revenueError ? (
                    '₹0 collected | ₹0 outstanding'
                  ) : (
                    `₹${getCurrentBranchRevenue().grandTotalRevenue.toLocaleString()} collected | ₹${getCurrentBranchRevenue().grandTotalDue.toLocaleString()} outstanding`
                  )}
                </span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-4">
                <div
                  className="bg-gradient-to-r from-[#087BEB] to-[#0665C5] h-4 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      isLoadingRevenue || revenueError ? 0 : (() => {
                        const revenue = getCurrentBranchRevenue();
                        const totalAmount = revenue.grandTotalRevenue + revenue.grandTotalDue;
                        return totalAmount > 0 ? (revenue.grandTotalRevenue / totalAmount) * 100 : 0;
                      })(),
                      100
                    )}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Action Bar */}
        <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 p-6">
          <div className="flex flex-col lg:flex-row gap-4 items-center">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search by member name, ID, plan, or invoice..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
              />
            </div>

            {/* Date Range Filter */}
            <div className="flex items-center gap-3">
              <span className="text-gray-400 text-sm whitespace-nowrap font-medium">Filter by Date:</span>

              <div className="flex items-center gap-2 bg-[#111827] rounded-lg p-2 border border-[#087BEB] border-opacity-20">
                <div className="min-w-[130px]">
                  <CustomCalendar
                    value={startDate}
                    onChange={setStartDate}
                    placeholder="Start Date"
                  />
                </div>

                <span className="text-gray-500 text-sm font-medium">to</span>

                <div className="min-w-[130px]">
                  <CustomCalendar
                    value={endDate}
                    onChange={setEndDate}
                    placeholder="End Date"
                    minDate={startDate}
                  />
                </div>
              </div>

              {(startDate || endDate) && (
                <button
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="px-3 py-2 bg-[#1B2638] hover:bg-[#243247] text-gray-300 hover:text-white border border-[#087BEB] border-opacity-30 hover:border-[#087BEB] hover:border-opacity-20 rounded-lg text-sm transition-all duration-200 flex items-center space-x-1"
                  title="Clear date filter"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 items-center">
              <button
                onClick={() => setShowFilterModal(true)}
                className="px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg hover:bg-[#243247] focus:ring-2 focus:ring-[#087BEB] focus:border-transparent transition-colors duration-200 flex items-center space-x-2"
              >
                <Filter className="h-5 w-5" />
                <span>Filters</span>
              </button>

              {/* Status Filter Dropdown */}
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="appearance-none px-4 py-3 pr-10 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg hover:bg-[#243247] focus:ring-2 focus:ring-[#087BEB] focus:border-transparent transition-colors duration-200 cursor-pointer"
                >
                  <option value="All">All Status</option>
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Expired">Expired</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Payments Table */}
        <div className="bg-[#111827] rounded-xl shadow-sm border border-[#087BEB] border-opacity-30 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#1B2638] border-b border-[#087BEB] border-opacity-30">
                <tr>
                  <th className="text-left py-4 px-6 font-semibold text-white">Member</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Plan</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Branch</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Amount</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Expiry Date</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Status</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Payment Method</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Contact</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Due Date</th>
                  <th className="text-left py-4 px-6 font-semibold text-white">Action Tools</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center">
                      <div className="flex flex-col items-center justify-center text-gray-400">
                        <Filter className="h-10 w-10 mb-2" />
                        <p className="text-lg">No payments found matching your filters</p>
                        <button
                          onClick={() => {
                            setStatusFilter('All');
                            setMethodFilter('All');
                            setBranchFilter(selectedBranch);
                            setSearchTerm('');
                            setCurrentPage(1);
                          }}
                          className="mt-4 px-4 py-2 border border-[#087BEB] border-opacity-20 rounded-lg hover:bg-[#243247] text-gray-300"
                        >
                          Clear filters
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((payment) => (
                    <tr key={payment.memberId} className="hover:bg-[#1B2638] transition-colors duration-200">
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                            <User className="h-5 w-5 text-white" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-white font-semibold leading-tight">{payment.memberName}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col">
                          <span className="text-white font-medium">{payment.planType || 'N/A'}</span>
                          {parseFloat(payment.amountRemaining || 0) > 0 && parseFloat(payment.amountPaid || 0) > 0 && (
                            <span className="text-xs text-[#087BEB] mt-1">Partial payment made</span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4 text-[#087BEB]" />
                          <span className="text-white font-medium">{payment.branchName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col gap-1">
                          <span className="text-white font-bold text-base">Total: ₹{parseFloat(payment.totalAmount || 0).toLocaleString()}</span>
                          <span className="text-[#087BEB] font-medium text-sm">Paid: ₹{parseFloat(payment.amountPaid || 0).toLocaleString()}</span>
                          {payment.discount != null && parseFloat(payment.discount) > 0 && (
                            <span className="text-purple-400 font-medium text-sm">
                              Discount: ₹{parseFloat(payment.discount).toLocaleString()}
                            </span>
                          )}
                          {parseFloat(payment.amountRemaining || 0) > 0 && (
                            <span className="text-orange-400 font-medium text-sm">
                              Remaining: ₹{parseFloat(payment.amountRemaining || 0).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col gap-1">
                          {payment.paymentDate && (
                            <span className="text-[#087BEB] text-sm">Paid: {formatDate(payment.paymentDate)}</span>
                          )}
                          {payment.planExpiry && (
                            <span className="text-white font-medium text-sm">Expiry: {formatDate(payment.planExpiry)}</span>
                          )}
                          {payment.planExpiry && (
                            <span className="text-[#087BEB] text-xs">{(() => {
                              const now = new Date();

                              // Check if membership has started based on joinedDate
                              if (payment.joinedDate) {
                                const joinedDate = new Date(payment.joinedDate);
                                const joinedDiff = Math.ceil((joinedDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

                                // If joinedDate is in the future, show "Starting at"
                                if (joinedDiff > 0) {
                                  return `Starting in ${joinedDiff} days`;
                                } else if (joinedDiff === 0) {
                                  return 'Starting today';
                                }
                              }

                              // If joined date is past or not available, show remaining days based on expiry
                              const expiry = new Date(payment.planExpiry);
                              const expiryDiff = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                              return expiryDiff > 0 ? `${expiryDiff} days remaining` : (expiryDiff === 0 ? 'Expires today' : 'Expired');
                            })()}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(getActualStatus(payment))}`}>
                          {getStatusIcon(getActualStatus(payment))}
                          <span>{getActualStatus(payment)}</span>
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {payment.paymentMethod ? (
                          isMultiplePaymentMethod(payment.paymentMethod) ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPaymentMethodDetails(payment.paymentMethod);
                                setShowPaymentMethodModal(true);
                              }}
                              className="flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 transition-colors cursor-pointer"
                            >
                              <CreditCard className="h-4 w-4" />
                              <span>Multiple</span>
                            </button>
                          ) : (
                            <div className="flex items-center space-x-2">
                              {getMethodIcon(payment.paymentMethod)}
                              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getMethodColor(payment.paymentMethod)}`}>
                                {payment.paymentMethod}
                              </span>
                            </div>
                          )
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col gap-1">
                          <span className="text-gray-300 text-sm">{payment.phoneNumber || '-'}</span>
                          <span className="text-gray-300 text-xs">{payment.email || '-'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        {payment.dueDate ? (
                          <div className="flex flex-col gap-1">
                            <span className={`text-sm font-medium ${isOverdue(payment.dueDate) ? 'text-red-400' : 'text-white'}`}>
                              {formatDate(payment.dueDate)}
                            </span>
                            {isOverdue(payment.dueDate) && (
                              <div className="flex items-center">
                                <AlertTriangle className="h-3 w-3 text-red-400 mr-1" />
                                <span className="text-red-400 text-xs font-semibold">OVERDUE</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedInvoice(payment);
                            }}
                            className="p-2 text-gray-400 hover:text-[#087BEB] hover:bg-[#1B2638] rounded-lg transition-colors duration-200"
                            title="View Invoice"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openPaymentHistoryModal(payment);
                            }}
                            className="p-2 text-gray-400 hover:text-purple-400 hover:bg-[#1B2638] rounded-lg transition-colors duration-200"
                            title="Show Payment History"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openMembershipTimelineModal(payment);
                            }}
                            className="p-2 text-gray-400 hover:text-[#087BEB] hover:bg-[#1B2638] rounded-lg transition-colors duration-200"
                            title="Show Membership Timeline"
                          >
                            <Activity className="h-4 w-4" />
                          </button>
                          <div className="relative action-dropdown">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowActionDropdown(showActionDropdown === payment.memberId ? null : payment.memberId);
                              }}
                              className="flex items-center space-x-1 text-[#087BEB] hover:text-[#0665C5] font-medium text-sm bg-[#1B2638] px-3 py-2 rounded-lg hover:bg-[#243247] transition-colors duration-200"
                            >
                              <span>Actions</span>
                              <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showActionDropdown === payment.memberId ? 'rotate-180' : ''}`} />
                            </button>
                            {showActionDropdown === payment.memberId && (
                              <div className="absolute right-0 mt-2 w-52 bg-[#1B2638] border border-[#087BEB] border-opacity-30 rounded-lg shadow-xl z-20 overflow-hidden">
                                {parseFloat(payment.amountRemaining || 0) > 0 && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openPartialPaymentModal(payment);
                                    }}
                                    className="w-full text-left px-4 py-3 text-[#087BEB] hover:bg-[#111827] flex items-center space-x-2 transition-colors duration-200"
                                  >
                                    <IndianRupee className="h-4 w-4" />
                                    <span>Make Payment</span>
                                  </button>
                                )}
                                {(payment.memberStatus || 'Pending') !== 'Pending' && (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openRenewModal(payment);
                                      }}
                                      className="w-full text-left px-4 py-3 text-[#087BEB] hover:bg-[#111827] flex items-center space-x-2 transition-colors duration-200"
                                    >
                                      <RefreshCw className="h-4 w-4" />
                                      <span>Renew</span>
                                    </button>
                                    {payment.memberStatus?.toUpperCase() !== 'EXPIRED' && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openUpgradeModal(payment);
                                        }}
                                        className="w-full text-left px-4 py-3 text-purple-400 hover:bg-[#111827] flex items-center space-x-2 transition-colors duration-200"
                                      >
                                        <Activity className="h-4 w-4" />
                                        <span>Upgrade</span>
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="py-4 px-6 flex items-center justify-between border-t border-[#087BEB] border-opacity-30">
              <div className="text-sm text-gray-400">
                Showing {indexOfFirstPayment + 1} to {Math.min(indexOfLastPayment, allFilteredPayments.length)} of {allFilteredPayments.length} payments
                {branchFilter !== 'All Branches' && (
                  <span className="ml-1 text-[#087BEB]"> from {branchFilter} branch</span>
                )}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={goToPrevPage}
                  disabled={currentPage === 1}
                  className={`p-2 rounded-lg flex items-center ${currentPage === 1
                    ? 'text-gray-500 cursor-not-allowed'
                    : 'text-gray-300 hover:bg-[#243247] hover:text-[#087BEB]'
                    } transition-colors duration-200`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span className="ml-1">Previous</span>
                </button>
                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className={`p-2 rounded-lg flex items-center ${currentPage === totalPages
                    ? 'text-gray-500 cursor-not-allowed'
                    : 'text-gray-300 hover:bg-[#243247] hover:text-[#087BEB]'
                    } transition-colors duration-200`}
                >
                  <span className="mr-1">Next</span>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Invoice Preview Modal */}
        {selectedInvoice && (
          <div className="fixed inset-0 bg-[#080D18] bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-[#111827] rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-[#087BEB] border-opacity-30">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Invoice Preview</h2>
                  <button
                    onClick={() => setSelectedInvoice(null)}
                    className="text-gray-400 hover:text-gray-300 text-2xl"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6">
                {/* Invoice content - this div will be converted to PDF */}
                <div id="invoice-content" ref={invoiceRef} className="bg-[#111827]">
                  {/* Invoice Header */}
                  <div className="flex justify-between items-start mb-8">
                    <div>
                      <h1 className="text-3xl font-bold text-[#087BEB]">{gymInfo.name}</h1>
                      <p className="text-gray-400 mt-2">
                        {(selectedInvoice.branchAddress || gymInfo.address)
                          .split(' ')
                          .reduce((lines: string[][], word: string, i: number) => {
                            const lineIndex = Math.floor(i / 4);
                            if (!lines[lineIndex]) lines[lineIndex] = [];
                            lines[lineIndex].push(word);
                            return lines;
                          }, [])
                          .map((line: string[], i: number) => (
                            <React.Fragment key={i}>
                              {i > 0 && <br />}
                              {line.join(' ')}
                            </React.Fragment>
                          ))
                        }
                        <br />Phone: {gymInfo.phone}
                      </p>
                    </div>
                    <div className="text-right">
                      <h2 className="text-xl font-bold text-white">INVOICE</h2>
                      <p className="text-gray-400 mt-2">
                        Invoice #: {selectedInvoice.invoiceNumber || 'N/A'}<br />
                        Date: {formatDate(selectedInvoice.paymentDate) || 'Pending'}
                      </p>
                    </div>
                  </div>

                  {/* Bill To */}
                  <div className="mb-8">
                    <h3 className="text-lg font-semibold text-white mb-2">Bill To:</h3>
                    <p className="text-gray-400">
                      {selectedInvoice.memberName || 'N/A'}<br />
                      Member ID: {selectedInvoice.memberId || 'N/A'}<br />
                      Branch: {selectedInvoice.branchName || 'N/A'}<br />
                      Email: {selectedInvoice.memberEmail || selectedInvoice.email || 'N/A'}<br />
                      Phone: {selectedInvoice.memberPhone || selectedInvoice.phoneNumber || 'N/A'}
                    </p>
                  </div>

                  {/* Invoice Items */}
                  <div className="mb-8">
                    <table className="w-full border border-[#087BEB] border-opacity-30">
                      <thead className="bg-[#1B2638]">
                        <tr>
                          <th className="text-left p-4 border-b border-[#087BEB] border-opacity-30 text-white">Description</th>
                          <th className="text-right p-4 border-b border-[#087BEB] border-opacity-30 text-white">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="p-4 border-b border-[#087BEB] border-opacity-30">
                            <div>
                              <div className="font-medium text-white">{selectedInvoice.planName || 'Membership Plan'}</div>
                              <div className="text-sm text-gray-400">Membership fee for the period</div>
                            </div>
                          </td>
                          <td className="text-right p-4 border-b border-[#087BEB] border-opacity-30 font-semibold text-white">
                            ₹{parseFloat(selectedInvoice.totalAmount || 0).toLocaleString()}
                          </td>
                        </tr>
                        {parseFloat(selectedInvoice.paidAmount || 0) > 0 && parseFloat(selectedInvoice.remainingAmount || 0) > 0 && (
                          <>
                            <tr>
                              <td className="p-4 border-b border-[#087BEB] border-opacity-30">
                                <div className="text-[#087BEB]">Payments Received</div>
                              </td>
                              <td className="text-right p-4 border-b border-[#087BEB] border-opacity-30 font-semibold text-[#087BEB]">
                                -₹{parseFloat(selectedInvoice.paidAmount || 0).toLocaleString()}
                              </td>
                            </tr>
                            <tr>
                              <td className="p-4 border-b border-[#087BEB] border-opacity-30">
                                <div className="text-orange-400">Outstanding Balance</div>
                              </td>
                              <td className="text-right p-4 border-b border-[#087BEB] border-opacity-30 font-semibold text-orange-400">
                                ₹{parseFloat(selectedInvoice.remainingAmount || 0).toLocaleString()}
                              </td>
                            </tr>
                          </>
                        )}
                      </tbody>
                      <tfoot className="bg-[#1B2638]">
                        <tr>
                          <td className="p-4 font-bold text-right text-white">
                            {parseFloat(selectedInvoice.remainingAmount || 0) > 0 ? 'Amount Due:' : 'Total Amount:'}
                          </td>
                          <td className="p-4 font-bold text-right text-lg text-white">
                            ₹{(parseFloat(selectedInvoice.remainingAmount || 0) > 0 ?
                              parseFloat(selectedInvoice.remainingAmount || 0) :
                              parseFloat(selectedInvoice.totalAmount || 0)).toLocaleString()}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Payment History */}
                  {selectedInvoice.paymentHistory && selectedInvoice.paymentHistory.length > 0 && (
                    <div className="mb-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Payment History</h4>
                      <div className="bg-[#1B2638] rounded-lg overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-[#111827]">
                            <tr>
                              <th className="text-left p-3 text-gray-400 text-sm">Date</th>
                              <th className="text-left p-3 text-gray-400 text-sm">Amount</th>
                              <th className="text-left p-3 text-gray-400 text-sm">Method</th>
                              <th className="text-left p-3 text-gray-400 text-sm">Transaction ID</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedInvoice.paymentHistory.map((history: any, index: number) => (
                              <tr key={index} className="border-b border-[#087BEB] border-opacity-30 last:border-b-0">
                                <td className="p-3 text-white">{history.paymentDate || history.date || 'N/A'}</td>
                                <td className="p-3 text-[#087BEB] font-semibold">₹{parseFloat(history.amount || 0).toLocaleString()}</td>
                                <td className="p-3 text-white">{history.paymentMethod || history.method || 'N/A'}</td>
                                <td className="p-3 text-gray-400 font-mono text-sm">{history.transactionId || 'N/A'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Payment Status */}
                  <div className="mb-8 p-4 bg-[#1B2638] rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white">Payment Status:</span>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedInvoice.memberStatus || 'Pending')}`}>
                        {selectedInvoice.memberStatus === 'Active' ? 'Paid' : (selectedInvoice.memberStatus || 'Pending')}
                      </span>
                    </div>
                    {selectedInvoice.paymentMethod && (
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-medium text-white">Payment Method:</span>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getMethodColor(selectedInvoice.paymentMethod)}`}>
                          {selectedInvoice.paymentMethod}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end space-x-4 mt-6">
                  <button
                    onClick={() => downloadInvoiceAsPdf(selectedInvoice)}
                    className="px-6 py-3 border border-[#087BEB] border-opacity-30 text-gray-300 rounded-lg hover:bg-[#1B2638] transition-colors duration-200 flex items-center space-x-2"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download PDF</span>
                  </button>
                  <button className="px-6 py-3 bg-[#087BEB] hover:bg-[#0665C5] text-white rounded-lg transition-colors duration-200 font-medium">
                    Send Invoice
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Partial Payment Modal */}
        {showPartialPaymentModal && selectedPayment && (
          <div className="fixed inset-0 bg-[#080D18] bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-[#111827] rounded-xl shadow-2xl max-w-lg w-full">
              <div className="p-6 border-b border-[#087BEB] border-opacity-30">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Make Payment</h2>
                  <button
                    onClick={closePartialPaymentModal}
                    className="text-gray-400 hover:text-gray-300 text-2xl"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6">
                {/* Payment Summary */}
                <div className="bg-[#1B2638] rounded-lg p-4 mb-6">
                  <div className="flex items-center space-x-3 mb-4">
                    <User className="h-10 w-10 text-gray-400 bg-gray-600 rounded-full p-2" />
                    <div>
                      <h3 className="text-lg font-semibold text-white">{selectedPayment.memberName || 'Member'}</h3>
                      <p className="text-gray-400">{selectedPayment.memberId || 'N/A'} • {selectedPayment.planName || 'N/A'}</p>
                      <div className="flex items-center space-x-1 text-sm text-gray-400 mt-1">
                        <MapPin className="h-3 w-3 text-[#087BEB]" />
                        <span>{selectedPayment.branchName || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-400">Total Amount</p>
                      <p className="text-white font-semibold">₹{parseFloat(selectedPayment.totalAmount || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Paid Amount</p>
                      <p className="text-[#087BEB] font-semibold">₹{parseFloat(selectedPayment.amountPaid || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Remaining Amount</p>
                      <p className="text-orange-400 font-semibold">₹{parseFloat(selectedPayment.amountRemaining || 0).toLocaleString()}</p>
                    </div>
                  </div>

                </div>

                {/* Payment Form */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      Payment Method *
                    </label>
                    <select
                      value={isMultiplePaymentMethods ? 'Multiple' : paymentMethod}
                      onChange={(e) => {
                        if (e.target.value === 'Multiple') {
                          setIsMultiplePaymentMethods(true);
                          setPaymentMethod('');
                          setPaymentMethods([{ paymentMethod: '', amount: '' }, { paymentMethod: '', amount: '' }]);
                          setPaymentAmount('');
                        } else {
                          setIsMultiplePaymentMethods(false);
                          setPaymentMethod(e.target.value);
                          setPaymentMethods([{ paymentMethod: '', amount: '' }]);
                          setPaymentAmount('');
                        }
                      }}
                      className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                    >
                      <option value="">Select payment method</option>
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                      <option value="Cash">Cash</option>
                      <option value="Multiple">Multiple</option>
                    </select>
                  </div>

                  {/* Single Payment Method - Amount Field */}
                  {!isMultiplePaymentMethods && paymentMethod && (
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">
                        Payment Amount *
                      </label>
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                        <input
                          type="number"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          placeholder="Enter amount to pay"
                          max={parseFloat(selectedPayment.remainingAmount || 0)}
                          className="w-full pl-10 pr-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                        />
                      </div>
                      <div className="flex justify-between mt-2 text-xs">
                        <span className="text-gray-400">Max: ₹{parseFloat(selectedPayment.remainingAmount || 0).toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() => setPaymentAmount((selectedPayment.amountRemaining ?? selectedPayment.remainingAmount ?? 0).toString())}
                          className="text-[#087BEB] hover:text-[#0665C5]"
                        >
                          Pay Full Amount
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Multiple Payment Methods Section */}
                  {isMultiplePaymentMethods && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-sm font-medium text-gray-400">
                          Payment Methods Breakdown *
                        </label>
                      </div>
                      {paymentMethods.map((pm, index) => (
                        <div key={index} className="flex gap-3 items-start">
                          <div className="flex-1">
                            <select
                              value={pm.paymentMethod}
                              onChange={(e) => {
                                const updated = [...paymentMethods];
                                updated[index].paymentMethod = e.target.value;
                                setPaymentMethods(updated);
                                // Update total amount
                                const total = updated.reduce((sum, p) => sum + parseFloat(p.amount || '0'), 0);
                                setPaymentAmount(total.toString());
                              }}
                              className="w-full px-4 py-2.5 bg-[#111827] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                            >
                              <option value="">Select method</option>
                              <option value="Cash">Cash</option>
                              <option value="Card">Card</option>
                              <option value="UPI">UPI</option>
                            </select>
                          </div>
                          <div className="flex-1">
                            <div className="relative">
                              <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                              <input
                                type="number"
                                value={pm.amount}
                                onChange={(e) => {
                                  const updated = [...paymentMethods];
                                  updated[index].amount = e.target.value;
                                  setPaymentMethods(updated);
                                  // Update total amount
                                  const total = updated.reduce((sum, p) => sum + parseFloat(p.amount || '0'), 0);
                                  setPaymentAmount(total.toString());
                                }}
                                placeholder="Amount"
                                className="w-full pl-10 pr-4 py-2.5 bg-[#111827] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                      {paymentMethods.length > 0 && (
                        <div className="flex justify-between text-sm mt-2">
                          <span className="text-gray-400">Total Payment Amount:</span>
                          <span className={`font-semibold ${paymentMethods.reduce((sum, pm) => sum + parseFloat(pm.amount || '0'), 0) > parseFloat(selectedPayment.remainingAmount || '0')
                            ? 'text-red-400'
                            : 'text-[#087BEB]'
                            }`}>
                            ₹{paymentMethods.reduce((sum, pm) => sum + parseFloat(pm.amount || '0'), 0).toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div className="text-xs text-gray-400">
                        Max: ₹{parseFloat(selectedPayment.remainingAmount || 0).toLocaleString()}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      placeholder="Add payment notes..."
                      rows={3}
                      className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Payment History */}
                {selectedPayment.paymentHistory && selectedPayment.paymentHistory.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-sm font-medium text-gray-400 mb-3">Payment History</h4>
                    <div className="bg-[#1B2638] rounded-lg p-3 max-h-32 overflow-y-auto">
                      {selectedPayment.paymentHistory.map((history: any, index: number) => (
                        <div key={index} className="flex justify-between items-center py-2 border-b border-[#087BEB] border-opacity-30 last:border-b-0">
                          <div>
                            <p className="text-white text-sm">₹{history.amount.toLocaleString()}</p>
                            <p className="text-gray-400 text-xs">{history.date} • {history.method}</p>
                          </div>
                          {history.transactionId && (
                            <p className="text-gray-500 text-xs">{history.transactionId}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 flex justify-end space-x-4">
                  <button
                    onClick={closePartialPaymentModal}
                    disabled={isProcessingPayment}
                    className="px-6 py-3 border border-[#087BEB] border-opacity-30 text-gray-300 rounded-lg hover:bg-[#1B2638] transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handlePartialPayment}
                    disabled={
                      !paymentAmount ||
                      parseFloat(paymentAmount) <= 0 ||
                      parseFloat(paymentAmount) > selectedPayment.remainingAmount ||
                      isProcessingPayment ||
                      (isMultiplePaymentMethods
                        ? paymentMethods.some(pm => !pm.paymentMethod || !pm.amount)
                        : !paymentMethod
                      )
                    }
                    className="px-6 py-3 bg-[#087BEB] hover:bg-[#0665C5] text-white rounded-lg transition-colors duration-200 font-medium disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed flex items-center"
                  >
                    {isProcessingPayment ? (
                      <>
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      'Process Payment'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Multiple Payment Methods Modal */}
        {showPaymentMethodModal && (
          <div className="fixed inset-0 bg-[#080D18] bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-[#111827] rounded-xl shadow-2xl max-w-md w-full">
              <div className="p-6 border-b border-[#087BEB] border-opacity-30">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white">Payment Method Details</h2>
                  <button
                    onClick={() => {
                      setShowPaymentMethodModal(false);
                      setSelectedPaymentMethodDetails('');
                    }}
                    className="text-gray-400 hover:text-gray-300 text-2xl"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6">
                <div className="bg-[#1B2638] rounded-lg p-4 space-y-3">
                  {selectedPaymentMethodDetails.split(',').map((method, index) => {
                    const [methodName, amount] = method.trim().split(':');
                    return (
                      <div key={index} className="flex items-center justify-between py-2 border-b border-[#087BEB] border-opacity-30 last:border-b-0">
                        <div className="flex items-center space-x-3">
                          {getMethodIcon(methodName.trim())}
                          <span className="text-white font-medium">{methodName.trim()}</span>
                        </div>
                        <span className="text-[#087BEB] font-semibold">₹{parseFloat(amount.trim()).toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => {
                      setShowPaymentMethodModal(false);
                      setSelectedPaymentMethodDetails('');
                    }}
                    className="px-6 py-2 bg-[#087BEB] hover:bg-[#0665C5] text-white rounded-lg transition-colors duration-200 font-medium"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filter Modal */}
        {showFilterModal && (
          <div className="fixed inset-0 bg-[#080D18] bg-opacity-70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-[#111827] rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-[#087BEB] border-opacity-30">
              <div className="p-6 border-b border-[#087BEB] border-opacity-30 bg-gradient-to-r from-[#1B2638] to-[#111827]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Filter className="h-5 w-5 text-[#087BEB]" />
                    <h2 className="text-xl font-bold text-white">Filter Payments</h2>
                  </div>
                  <button
                    onClick={() => setShowFilterModal(false)}
                    className="text-gray-400 hover:text-gray-300 text-2xl"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Status Filter */}
                <div className="bg-[#1B2638] p-5 rounded-lg border border-[#087BEB] border-opacity-30">
                  <label className="text-sm font-medium text-[#087BEB] mb-3 flex items-center">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Payment Status
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {['All', 'Paid', 'Pending', 'Overdue'].map((status) => (
                      <button
                        key={status}
                        onClick={() => setStatusFilter(status)}
                        className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${statusFilter === status
                          ? 'bg-[#087BEB] text-white shadow-lg'
                          : 'bg-[#111827] text-gray-300 hover:bg-[#1B2638] border border-[#087BEB] border-opacity-30'
                          }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Payment Method Filter */}
                <div className="bg-[#1B2638] p-5 rounded-lg border border-[#087BEB] border-opacity-30">
                  <label className="text-sm font-medium text-[#087BEB] mb-3 flex items-center">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Payment Method
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {['All', 'UPI', 'Card', 'Cash'].map((method) => (
                      <button
                        key={method}
                        onClick={() => setMethodFilter(method)}
                        className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${methodFilter === method
                          ? 'bg-[#087BEB] text-white shadow-lg'
                          : 'bg-[#111827] text-gray-300 hover:bg-[#1B2638] border border-[#087BEB] border-opacity-30'
                          }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Branch Filter */}
                <div className="bg-[#1B2638] p-5 rounded-lg border border-[#087BEB] border-opacity-30">
                  <label className="text-sm font-medium text-[#087BEB] mb-3 flex items-center">
                    <MapPin className="h-4 w-4 mr-2" />
                    Branch Location
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-52 overflow-y-auto pr-1">
                    <button
                      onClick={() => setBranchFilter('All Branches')}
                      className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${branchFilter === 'All Branches'
                        ? 'bg-[#087BEB] text-white shadow-lg'
                        : 'bg-[#111827] text-gray-300 hover:bg-[#1B2638] border border-[#087BEB] border-opacity-30'
                        }`}
                    >
                      All Branches
                    </button>
                    {branches && branches.length > 0 && branches.map((branch) => (
                      <button
                        key={branch.id}
                        onClick={() => setBranchFilter(branch.name)}
                        className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 text-left ${branchFilter === branch.name
                          ? 'bg-[#087BEB] text-white shadow-lg'
                          : 'bg-[#111827] text-gray-300 hover:bg-[#1B2638] border border-[#087BEB] border-opacity-30'
                          }`}
                      >
                        {branch.name}
                      </button>
                    ))}
                    {(!branches || branches.length === 0) && (
                      <div className="col-span-2 text-center py-4 text-gray-400">
                        No branches available
                      </div>
                    )}
                  </div>
                </div>

                {/* Sort Options */}
                <div className="bg-[#1B2638] p-5 rounded-lg border border-[#087BEB] border-opacity-30">
                  <label className="text-sm font-medium text-[#087BEB] mb-3 flex items-center">
                    <SortAsc className="h-4 w-4 mr-2" />
                    Sort By
                  </label>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { value: 'dueDate', label: 'Expiry Date' },
                        { value: 'amount', label: 'Amount' },
                        { value: 'memberName', label: 'Member Name' },
                        { value: 'status', label: 'Status' }
                      ].map((sort) => (
                        <button
                          key={sort.value}
                          onClick={() => setSortBy(sort.value)}
                          className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${sortBy === sort.value
                            ? 'bg-[#087BEB] text-white shadow-lg'
                            : 'bg-[#111827] text-gray-300 hover:bg-[#1B2638] border border-[#087BEB] border-opacity-30'
                            }`}
                        >
                          {sort.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => setSortOrder('asc')}
                        className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${sortOrder === 'asc'
                          ? 'bg-[#087BEB] text-white shadow-lg'
                          : 'bg-[#111827] text-gray-300 hover:bg-[#1B2638] border border-[#087BEB] border-opacity-30'
                          }`}
                      >
                        <SortAsc className="h-4 w-4" />
                        <span>Ascending</span>
                      </button>
                      <button
                        onClick={() => setSortOrder('desc')}
                        className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${sortOrder === 'desc'
                          ? 'bg-[#087BEB] text-white shadow-lg'
                          : 'bg-[#111827] text-gray-300 hover:bg-[#1B2638] border border-[#087BEB] border-opacity-30'
                          }`}
                      >
                        <SortDesc className="h-4 w-4" />
                        <span>Descending</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-between pt-6 mt-2 border-t border-[#087BEB] border-opacity-30">
                  <button
                    onClick={() => {
                      setStatusFilter('All');
                      setMethodFilter('All');
                      setBranchFilter(selectedBranch); // Respect the selectedBranch prop
                      setSortBy('dueDate');
                      setSortOrder('asc');
                      setShowFilterModal(false); // Close the modal after clearing filters
                    }}
                    className="px-6 py-3 border border-[#087BEB] border-opacity-20 text-gray-300 rounded-lg hover:bg-[#1B2638] transition-colors duration-200 flex items-center space-x-2"
                  >
                    <Filter className="h-4 w-4" />
                    <span>Clear All Filters</span>
                  </button>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => setShowFilterModal(false)}
                      className="px-6 py-3 border border-[#087BEB] border-opacity-30 text-gray-300 rounded-lg hover:bg-[#1B2638] transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => setShowFilterModal(false)}
                      className="px-6 py-3 bg-[#087BEB] hover:bg-[#0665C5] text-white rounded-lg transition-colors duration-200 font-medium shadow-lg flex items-center space-x-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      <span>Apply Filters</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Renew / Upgrade Modal */}
        {showRenewModal && renewTargetPayment && (
          <div className="fixed inset-0 bg-[#080D18] bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-[#111827] rounded-xl shadow-2xl max-w-4xl w-full max-h-[85vh] overflow-y-auto">
              <div className="p-4 border-b border-[#087BEB] border-opacity-30 flex items-center justify-between sticky top-0 bg-[#111827] z-10">
                <h2 className="text-xl font-bold text-white">Renew / Upgrade Membership</h2>
                <button
                  onClick={closeRenewModal}
                  className="text-gray-400 hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>
              <div className="p-4">
                <form className="space-y-4" onSubmit={handleRenewSubmit}>
                  {/* Branch Selection - Hidden when only one branch */}
                  {branches.length > 1 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">Branch *</label>
                      <select
                        value={renewBranch}
                        onChange={e => handleRenewBranchChange(e.target.value)}
                        className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                      >
                        <option value="">Select branch</option>
                        {branches.map(branch => (
                          <option key={branch.id} value={branch.name}>{branch.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {/* Hidden input to maintain branch value when dropdown is hidden */}
                  {branches.length === 1 && (
                    <input type="hidden" name="renewBranch" value={renewBranch} />
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Membership Plan *</label>
                    {loadingSubscriptions ? (
                      <div className="w-full px-4 py-3 bg-[#1B2638] text-gray-400 border border-[#087BEB] border-opacity-30 rounded-lg flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-[#087BEB] mr-2"></div>
                        Loading membership plans...
                      </div>
                    ) : (
                      <select
                        value={renewMembership}
                        onChange={e => handleRenewMembershipChange(e.target.value)}
                        disabled={!renewBranch || renewSubscriptions.length === 0}
                        className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="">
                          {!renewBranch ? 'Select a branch first' :
                            renewSubscriptions.length === 0 ? 'No plans available for this branch' :
                              'Select membership plan'}
                        </option>
                        {renewSubscriptions.map(subscription => (
                          <option key={subscription.id} value={subscription.planType}>
                            {subscription.planType} - ₹{subscription.finalPrice || subscription.price}
                            {subscription.discount > 0 && ` (${subscription.discount}% off)`}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Discount Amount (₹)</label>
                    <input
                      type="number"
                      value={renewDiscount}
                      onChange={e => setRenewDiscount(e.target.value)}
                      placeholder="Enter discount amount"
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Payment Method *</label>
                    <select
                      value={renewPaymentMethod}
                      onChange={e => setRenewPaymentMethod(e.target.value)}
                      className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                    >
                      <option value="">Select payment method</option>
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                      <option value="Cash">Cash</option>
                      <option value="Multiple">Multiple Methods</option>
                    </select>
                  </div>

                  {/* Multiple Payment Methods Section */}
                  {renewPaymentMethod === 'Multiple' && (
                    <div className="space-y-4 p-4 bg-[#111827] rounded-lg border border-[#087BEB] border-opacity-30">
                      <h3 className="text-sm font-medium text-gray-300">Payment Method Details</h3>

                      {/* Payment Method 1 */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-400 mb-1">Method 1 *</label>
                          <select
                            value={renewPaymentMethod1}
                            onChange={e => setRenewPaymentMethod1(e.target.value)}
                            className="w-full px-3 py-2 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent text-sm"
                          >
                            <option value="">Select</option>
                            <option value="UPI">UPI</option>
                            <option value="Card">Card</option>
                            <option value="Cash">Cash</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-400 mb-1">Amount 1 *</label>
                          <input
                            type="number"
                            value={renewPaymentAmount1}
                            onChange={e => setRenewPaymentAmount1(e.target.value)}
                            placeholder="0.00"
                            className="w-full px-3 py-2 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent text-sm"
                          />
                        </div>
                      </div>

                      {/* Payment Method 2 */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-400 mb-1">Method 2 *</label>
                          <select
                            value={renewPaymentMethod2}
                            onChange={e => setRenewPaymentMethod2(e.target.value)}
                            className="w-full px-3 py-2 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent text-sm"
                          >
                            <option value="">Select</option>
                            <option value="UPI">UPI</option>
                            <option value="Card">Card</option>
                            <option value="Cash">Cash</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-400 mb-1">Amount 2 *</label>
                          <input
                            type="number"
                            value={renewPaymentAmount2}
                            onChange={e => setRenewPaymentAmount2(e.target.value)}
                            placeholder="0.00"
                            className="w-full px-3 py-2 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent text-sm"
                          />
                        </div>
                      </div>

                      {/* Total Display */}
                      {renewPaymentAmount1 && renewPaymentAmount2 && (
                        <div className="flex justify-between items-center pt-2 border-t border-[#087BEB] border-opacity-30">
                          <span className="text-sm text-gray-400">Total Payment Amount:</span>
                          <span className="text-sm font-medium text-white">
                            ₹{(parseFloat(renewPaymentAmount1 || '0') + parseFloat(renewPaymentAmount2 || '0')).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Payment Amount - Only show when not using Multiple payment methods */}
                  {renewPaymentMethod !== 'Multiple' && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-medium text-gray-400">Payment Amount *</label>
                      </div>
                      <div className="space-y-3">
                        <input
                          type="number"
                          value={renewPaymentReceived}
                          onChange={e => setRenewPaymentReceived(e.target.value)}
                          placeholder="Enter payment amount"
                          className={`w-full px-4 py-3 bg-[#1B2638] text-white border rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent ${paymentValidation?.underpaid ? 'border-yellow-500' :
                            paymentValidation?.fullyPaid ? 'border-green-500' :
                              paymentValidation?.overpaid ? 'border-red-500' :
                                'border-[#087BEB] border-opacity-30'
                            }`}
                        />

                        {/* Real-time validation display */}
                        {paymentValidation && (
                          <div className="space-y-2">
                            {/* Plan price display */}
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-400">Plan Price:</span>
                              <span className="text-white font-medium">₹{paymentValidation.planPrice.toLocaleString()}</span>
                            </div>

                            {/* Payment status */}
                            {paymentValidation.fullyPaid && (
                              <div className="flex items-center text-[#087BEB] text-sm">
                                <CheckCircle className="h-4 w-4 mr-2" />
                                <span>Full payment - No due date required</span>
                              </div>
                            )}

                            {paymentValidation.underpaid && (
                              <div className="space-y-1">
                                <div className="flex items-center text-yellow-400 text-sm">
                                  <AlertTriangle className="h-4 w-4 mr-2" />
                                  <span>Partial payment - Due date required</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-400">Remaining Due:</span>
                                  <span className="text-yellow-400 font-medium">₹{paymentValidation.dueAmount.toLocaleString()}</span>
                                </div>
                              </div>
                            )}

                            {paymentValidation.overpaid && (
                              <div className="space-y-1">
                                <div className="flex items-center text-red-400 text-sm">
                                  <AlertTriangle className="h-4 w-4 mr-2" />
                                  <span>Amount exceeds plan price</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-400">Excess Amount:</span>
                                  <span className="text-red-400 font-medium">₹{Math.abs(paymentValidation.difference).toLocaleString()}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Show plan price when membership is selected but no payment entered */}
                        {renewMembership && !renewPaymentReceived && getSelectedSubscription() && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm text-gray-400">
                              <span>Plan Amount:</span>
                              <span className="text-[#087BEB] font-medium">
                                ₹{(renewDiscount && parseFloat(renewDiscount) > 0
                                  ? Math.max(0, (getSelectedSubscription()?.finalPrice || getSelectedSubscription()?.price || 0) - parseFloat(renewDiscount))
                                  : (getSelectedSubscription()?.finalPrice || getSelectedSubscription()?.price || 0)
                                ).toLocaleString()}
                              </span>
                            </div>
                            {renewDiscount && parseFloat(renewDiscount) > 0 && (
                              <div className="flex justify-between text-xs text-gray-500">
                                <span>Original Price:</span>
                                <span className="line-through">₹{(getSelectedSubscription()?.finalPrice || getSelectedSubscription()?.price || 0).toLocaleString()}</span>
                              </div>
                            )}
                            <div className="text-xs text-[#087BEB] bg-[#087BEB] bg-opacity-10 p-2 rounded border border-[#087BEB] border-opacity-30">
                              Enter the payment amount. Full or partial payments are accepted.
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Due Date Field - Only show when payment is less than plan amount */}
                  {(() => {
                    const selectedSub = getSelectedSubscription();
                    if (!selectedSub) return null;

                    const planPrice = selectedSub?.finalPrice || selectedSub?.price || 0;
                    const discountAmount = renewDiscount ? parseFloat(renewDiscount) : 0;
                    const totalAmount = Math.max(0, planPrice - discountAmount);
                    const paymentAmount = renewPaymentMethod === 'Multiple'
                      ? (parseFloat(renewPaymentAmount1 || '0') + parseFloat(renewPaymentAmount2 || '0'))
                      : parseFloat(renewPaymentReceived || '0');

                    const isPartialPayment = paymentAmount > 0 && paymentAmount < totalAmount;

                    if (!isPartialPayment) return null;

                    return (
                      <div className="p-4 bg-yellow-500 bg-opacity-10 border border-yellow-500 border-opacity-30 rounded-lg">
                        <label className="block text-sm font-medium text-yellow-400 mb-2">
                          Due Date * (Required for partial payment)
                        </label>
                        <CustomCalendar
                          value={renewDueDate}
                          onChange={(date) => setRenewDueDate(date)}
                          placeholder="Select due date for remaining payment"
                        />
                        <p className="text-xs text-yellow-300 mt-2">
                          Remaining amount of ₹{(totalAmount - paymentAmount).toLocaleString()} must be paid by this date.
                        </p>
                      </div>
                    );
                  })()}

                  {/* Notes Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Notes (Optional)</label>
                    <textarea
                      value={renewNotes}
                      onChange={e => setRenewNotes(e.target.value)}
                      placeholder="Add any notes about this subscription purchase..."
                      rows={3}
                      className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent resize-none"
                    />
                  </div>

                  {/* Starting Date Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Starting Date *</label>
                    <CustomCalendar
                      value={renewStartingDate}
                      onChange={(date) => setRenewStartingDate(date)}
                      placeholder="Select subscription start date"
                      initialDate={(() => {
                        // Open calendar at the member's plan expiry month/year
                        if (renewTargetPayment && renewTargetPayment.planExpiry) {
                          return renewTargetPayment.planExpiry;
                        }
                        return undefined;
                      })()}
                      minDate={(() => {
                        // Calculate minimum date as the day after the member's plan expiry
                        if (renewTargetPayment && renewTargetPayment.planExpiry) {
                          const expiryDate = new Date(renewTargetPayment.planExpiry);
                          // Add 1 day to expiry date
                          expiryDate.setDate(expiryDate.getDate() + 1);
                          // Format as YYYY-MM-DD for the calendar
                          return expiryDate.toISOString().split('T')[0];
                        }
                        return undefined;
                      })()}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {renewTargetPayment && renewTargetPayment.planExpiry ? (
                        <>Current plan expires on {new Date(renewTargetPayment.planExpiry).toLocaleDateString()}. New subscription can start from the next day onwards.</>
                      ) : (
                        'When should this subscription become active?'
                      )}
                    </p>
                  </div>

                  <div className="flex justify-end space-x-4 pt-4">
                    <button
                      type="button"
                      onClick={closeRenewModal}
                      className="px-6 py-3 border border-[#087BEB] border-opacity-30 text-gray-300 rounded-lg hover:bg-[#1B2638] transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={
                        !renewBranch ||
                        !renewMembership ||
                        !renewPaymentMethod ||
                        !renewStartingDate ||
                        isProcessingPayment ||
                        (renewPaymentMethod === 'Multiple' && (!renewPaymentMethod1 || !renewPaymentMethod2 || !renewPaymentAmount1 || !renewPaymentAmount2)) ||
                        (renewPaymentMethod !== 'Multiple' && !renewPaymentReceived) ||
                        (paymentValidation?.underpaid && !renewDueDate) ||
                        paymentValidation?.overpaid ||
                        !paymentValidation
                      }
                      className={`px-6 py-3 rounded-lg transition-colors duration-200 font-medium flex items-center space-x-2 ${!renewBranch ||
                        !renewMembership ||
                        !renewPaymentMethod ||
                        !renewStartingDate ||
                        isProcessingPayment ||
                        (renewPaymentMethod === 'Multiple' && (!renewPaymentMethod1 || !renewPaymentMethod2 || !renewPaymentAmount1 || !renewPaymentAmount2)) ||
                        (renewPaymentMethod !== 'Multiple' && !renewPaymentReceived) ||
                        (paymentValidation?.underpaid && !renewDueDate) ||
                        paymentValidation?.overpaid ||
                        !paymentValidation
                        ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                        : 'bg-[#087BEB] hover:bg-[#0665C5] text-white'
                        }`}
                    >
                      {isProcessingPayment ? (
                        <>
                          <Loader className="h-4 w-4 animate-spin" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          {paymentValidation?.fullyPaid && <CheckCircle className="h-4 w-4" />}
                          {paymentValidation?.underpaid && <AlertTriangle className="h-4 w-4" />}
                          {paymentValidation?.overpaid && <AlertTriangle className="h-4 w-4" />}
                          <span>
                            {paymentValidation?.fullyPaid ? 'Process Full Payment' :
                              paymentValidation?.underpaid ? (renewDueDate ? 'Process Partial Payment' : 'Due Date Required') :
                                paymentValidation?.overpaid ? 'Amount Exceeds Plan Price' : 'Submit'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Upgrade Subscription Modal */}
        {showUpgradeModal && upgradeTargetPayment && (
          <div className="fixed inset-0 bg-[#080D18] bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-[#111827] rounded-xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto">
              <div className="p-4 border-b border-[#087BEB] border-opacity-30 flex items-center justify-between sticky top-0 bg-[#111827] z-10">
                <h2 className="text-xl font-bold text-white">Upgrade Membership</h2>
                <button
                  onClick={closeUpgradeModal}
                  className="text-gray-400 hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>
              <div className="p-4">
                <form className="space-y-4" onSubmit={handleUpgradeSubmit}>
                  {/* Member Info */}
                  <div className="bg-[#1B2638] p-4 rounded-lg border border-[#087BEB] border-opacity-30">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">Member: </span>
                        <span className="text-white font-medium">{upgradeTargetPayment.memberName}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Current Plan: </span>
                        <span className="text-white font-medium">{upgradeTargetPayment.planType || 'N/A'}</span>
                      </div>
                      {upgradeTargetPayment.amountPaid && parseFloat(upgradeTargetPayment.amountPaid) > 0 && (
                        <div className="col-span-2 mt-2 pt-3 border-t border-[#087BEB] border-opacity-30">
                          <div className="flex items-center justify-between bg-[#087BEB] bg-opacity-10 border border-[#087BEB] border-opacity-30 rounded-lg p-3">
                            <div className="flex items-center space-x-2">
                              <svg className="w-5 h-5 text-[#087BEB]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="text-[#087BEB] font-semibold text-sm">Auto Credit Applied</span>
                            </div>
                            <span className="text-[#087BEB] font-bold text-lg">₹{parseFloat(upgradeTargetPayment.amountPaid).toLocaleString()}</span>
                          </div>
                          <p className="text-xs text-gray-400 mt-2 text-center">
                            This amount will be automatically deducted from your new plan
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Branch Selection - Hidden when only one branch */}
                  {branches.length > 1 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">Branch *</label>
                      <select
                        value={upgradeBranch}
                        onChange={e => handleUpgradeBranchChange(e.target.value)}
                        className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                      >
                        <option value="">Select branch</option>
                        {branches.map(branch => (
                          <option key={branch.id} value={branch.name}>{branch.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Membership Plan */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">New Membership Plan *</label>
                    {loadingUpgradeSubscriptions ? (
                      <div className="w-full px-4 py-3 bg-[#1B2638] text-gray-400 border border-[#087BEB] border-opacity-30 rounded-lg flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-[#087BEB] mr-2"></div>
                        Loading membership plans...
                      </div>
                    ) : (
                      <>
                        <select
                          value={upgradeMembership}
                          onChange={e => setUpgradeMembership(e.target.value)}
                          disabled={!upgradeBranch || upgradeSubscriptions.length === 0}
                          className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="">
                            {!upgradeBranch ? 'Select a branch first' :
                              upgradeSubscriptions.length === 0 ? 'No plans available for this branch' :
                                'Select membership plan'}
                          </option>
                          {upgradeSubscriptions.map(subscription => {
                            const subscriptionPrice = subscription.finalPrice || subscription.price;
                            const currentPlanPrice = upgradeTargetPayment?.totalAmount ? parseFloat(upgradeTargetPayment.totalAmount) : 0;
                            const isLowerOrEqual = subscriptionPrice <= currentPlanPrice;
                            
                            return (
                              <option 
                                key={subscription.id} 
                                value={subscription.planType}
                                disabled={isLowerOrEqual}
                                style={isLowerOrEqual ? { opacity: 0.4, color: '#6b7280' } : {}}
                              >
                                {subscription.planType} - ₹{subscriptionPrice}
                                {subscription.discount > 0 && ` (${subscription.discount}% off)`}
                                {isLowerOrEqual && ' ❌ Cannot downgrade'}
                              </option>
                            );
                          })}
                        </select>
                        {upgradeTargetPayment?.totalAmount && (
                          <p className="text-xs text-gray-400 mt-2">
                            💡 Only plans above ₹{parseFloat(upgradeTargetPayment.totalAmount).toLocaleString()} are available for upgrade
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* Discount Amount */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Discount Amount (₹)</label>
                    <input
                      type="number"
                      value={upgradeDiscount}
                      onChange={e => setUpgradeDiscount(e.target.value)}
                      placeholder="Enter discount amount"
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                    />
                  </div>

                  {/* Payment Method */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Payment Method *</label>
                    <select
                      value={upgradePaymentMethod}
                      onChange={e => setUpgradePaymentMethod(e.target.value)}
                      className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                    >
                      <option value="">Select payment method</option>
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>

                  {/* Payment Amount */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Payment Amount *</label>
                    <input
                      type="number"
                      value={upgradePaymentReceived}
                      onChange={e => setUpgradePaymentReceived(e.target.value)}
                      placeholder="Enter payment amount"
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-3 bg-[#1B2638] text-white border border-[#087BEB] border-opacity-30 rounded-lg focus:ring-2 focus:ring-[#087BEB] focus:border-transparent"
                    />
                    {/* Show plan price when membership is selected */}
                    {upgradeMembership && getSelectedUpgradeSubscription() && (
                      <div className="mt-3 bg-[#111827] border border-[#087BEB] border-opacity-30 rounded-lg p-3 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">New Plan Price:</span>
                          <span className="text-white font-medium">
                            ₹{(getSelectedUpgradeSubscription()?.finalPrice || getSelectedUpgradeSubscription()?.price || 0).toLocaleString()}
                          </span>
                        </div>
                        
                        {/* Auto Credit from Previous Plan */}
                        {upgradeTargetPayment?.amountPaid && parseFloat(upgradeTargetPayment.amountPaid) > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-[#087BEB]">− Auto Credit:</span>
                            <span className="text-[#087BEB] font-medium">
                              ₹{parseFloat(upgradeTargetPayment.amountPaid).toLocaleString()}
                            </span>
                          </div>
                        )}
                        
                        {/* Manual Discount */}
                        {upgradeDiscount && parseFloat(upgradeDiscount) > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-purple-400">− Manual Discount:</span>
                            <span className="text-purple-400 font-medium">
                              ₹{parseFloat(upgradeDiscount).toLocaleString()}
                            </span>
                          </div>
                        )}
                        
                        <div className="border-t border-[#087BEB] border-opacity-30 pt-2">
                          <div className="flex justify-between text-base font-semibold">
                            <span className="text-[#087BEB]">Amount to Pay:</span>
                            <span className="text-[#087BEB]">
                              ₹{Math.max(0, 
                                (getSelectedUpgradeSubscription()?.finalPrice || getSelectedUpgradeSubscription()?.price || 0) 
                                - (upgradeTargetPayment?.amountPaid ? parseFloat(upgradeTargetPayment.amountPaid) : 0)
                                - (upgradeDiscount ? parseFloat(upgradeDiscount) : 0)
                              ).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        
                        {/* Show warning if payment doesn't match exact amount */}
                        {upgradePaymentReceived && !upgradeDiscount && (() => {
                          const requiredAmount = Math.max(0, 
                            (getSelectedUpgradeSubscription()?.finalPrice || getSelectedUpgradeSubscription()?.price || 0) 
                            - (upgradeTargetPayment?.amountPaid ? parseFloat(upgradeTargetPayment.amountPaid) : 0)
                            - (upgradeDiscount ? parseFloat(upgradeDiscount) : 0)
                          );
                          const enteredAmount = parseFloat(upgradePaymentReceived);
                          
                          if (enteredAmount !== requiredAmount) {
                            return (
                              <div className="mt-3 flex items-start space-x-2 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                                <svg className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <div className="flex-1">
                                  <p className="text-sm font-semibold text-red-400">
                                    {enteredAmount > requiredAmount ? 'Payment exceeds required amount' : 'Payment is less than required amount'}
                                  </p>
                                  <p className="text-xs text-red-300 mt-1">
                                    Please enter exactly ₹{requiredAmount.toLocaleString()} to proceed with the upgrade
                                  </p>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end space-x-4 pt-4">
                    <button
                      type="button"
                      onClick={closeUpgradeModal}
                      className="px-6 py-3 border border-[#087BEB] border-opacity-30 text-gray-300 rounded-lg hover:bg-[#1B2638] transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={
                        !upgradeBranch ||
                        !upgradeMembership ||
                        !upgradePaymentMethod ||
                        !upgradePaymentReceived ||
                        isProcessingPayment ||
                        // Only enforce exact payment if NO manual discount is given
                        (!upgradeDiscount && upgradePaymentReceived && getSelectedUpgradeSubscription() && 
                          parseFloat(upgradePaymentReceived) !== Math.max(0, 
                            (getSelectedUpgradeSubscription()?.finalPrice || getSelectedUpgradeSubscription()?.price || 0) 
                            - (upgradeTargetPayment?.amountPaid ? parseFloat(upgradeTargetPayment.amountPaid) : 0)
                            - (upgradeDiscount ? parseFloat(upgradeDiscount) : 0)
                          )
                        )
                      }
                      className={`px-6 py-3 rounded-lg transition-colors duration-200 font-medium flex items-center space-x-2 ${!upgradeBranch ||
                        !upgradeMembership ||
                        !upgradePaymentMethod ||
                        !upgradePaymentReceived ||
                        isProcessingPayment ||
                        (!upgradeDiscount && upgradePaymentReceived && getSelectedUpgradeSubscription() && 
                          parseFloat(upgradePaymentReceived) !== Math.max(0, 
                            (getSelectedUpgradeSubscription()?.finalPrice || getSelectedUpgradeSubscription()?.price || 0) 
                            - (upgradeTargetPayment?.amountPaid ? parseFloat(upgradeTargetPayment.amountPaid) : 0)
                            - (upgradeDiscount ? parseFloat(upgradeDiscount) : 0)
                          )
                        )
                        ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                        : 'bg-purple-600 hover:bg-purple-700 text-white'
                        }`}
                    >
                      {isProcessingPayment ? (
                        <>
                          <Loader className="h-4 w-4 animate-spin" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <Activity className="h-4 w-4" />
                          <span>Upgrade Subscription</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Payment History Modal */}
        <PaymentHistoryModal
          isOpen={showPaymentHistoryModal}
          onClose={closePaymentHistoryModal}
          memberName={selectedPaymentForHistory?.memberName}
          memberId={selectedPaymentForHistory?.memberId || selectedPaymentForHistory?.id}
          paymentHistories={paymentHistoryData}
          isLoading={isLoadingPaymentHistory}
          error={paymentHistoryError}
        />

        {/* Membership Timeline Modal */}
        <MembershipTimelineModal
          isOpen={showTimelineModal}
          onClose={() => setShowTimelineModal(false)}
          data={membershipTimelineData}
          isLoading={isLoadingTimeline}
        />

        {/* Toast Notification */}
        <Toast
          message={toastMessage}
          type={toastType}
          isVisible={showToast}
          onClose={() => setShowToast(false)}
          duration={toastDuration}
        />
      </div>
    </>
  );
}


export default Payments;
