import React, { useState, useEffect } from "react";
import { Users, IndianRupee, FileText, TrendingUp, Calendar, CreditCard, UserCheck, Activity, UserX, Clock, AlertTriangle, Target, Wallet, CreditCard as Card, Smartphone, Banknote, ArrowUpRight, Filter, RefreshCw, BarChart3 } from "lucide-react";
import { fetchMemberCountsReport, fetchPaymentReports, fetchMembershipReports } from '../utils/apiConfig';
import "./Reports.css"; // Import the CSS file for grid pattern
import { AccessDenied } from './ui/index';

const bodyGarageReportsStyles = `
  .body-garage-reports {
    --bg: #101114;
    --surface: #18191d;
    --surface-raised: #202126;
    --gold: #FF8A00;
    --gold-soft: rgba(212, 175, 55, .14);
    color: #f4f4f5;
  }
  .body-garage-reports .bg-\\[\\#1a1a1a\\],
  .body-garage-reports .bg-\\[\\#151A24\\],
  .body-garage-reports .bg-\\[\\#151a24\\] {
    background: linear-gradient(145deg, #1b1c20, #141518) !important;
  }
  .body-garage-reports .bg-\\[\\#242424\\],
  .body-garage-reports .bg-\\[\\#111722\\],
  .body-garage-reports .bg-\\[\\#202939\\] {
    background-color: #222328 !important;
  }
  .body-garage-reports .border-\\[\\#FF8A00\\] {
    border-color: rgba(212,175,55,.38) !important;
  }
  .body-garage-reports .text-\\[\\#FF8A00\\] {
    color: #FF8A00 !important;
  }
  .body-garage-reports button {
    transition: background-color .2s ease, border-color .2s ease, color .2s ease, transform .2s ease, box-shadow .2s ease;
  }
  .body-garage-reports button:focus-visible,
  .body-garage-reports select:focus-visible {
    outline: 2px solid #FF8A00;
    outline-offset: 3px;
  }
  .body-garage-reports select {
    background-color: #202126 !important;
    color: #f4f4f5 !important;
    border-color: rgba(212,175,55,.38) !important;
  }
  .body-garage-reports .rounded-xl {
    border-radius: 16px;
  }
  .body-garage-reports .shadow-lg,
  .body-garage-reports .shadow-xl,
  .body-garage-reports .shadow-2xl {
    box-shadow: 0 14px 34px rgba(0,0,0,.24);
  }
  .body-garage-reports .hover\\\\:border-gray-600:hover {
    border-color: rgba(212,175,55,.48) !important;
  }
  .body-garage-reports .bg-\\\\[\\\\#FF8A00\\\\] {
    background-color: #FF8A00 !important;
  }
  .body-garage-reports .text-purple-400,
  .body-garage-reports .text-purple-300 {
    color: #20A45A !important;
  }
  .body-garage-reports .bg-purple-500,
  .body-garage-reports .bg-purple-400 {
    background-color: #20A45A !important;
  }
  .body-garage-reports .text-orange-400,
  .body-garage-reports .text-orange-300 {
    color: #D62828 !important;
  }
  .body-garage-reports .bg-orange-500,
  .body-garage-reports .bg-orange-400 {
    background-color: #D62828 !important;
  }
  .body-garage-reports .bg-grid-pattern {
    opacity: .035 !important;
  }
  /* RC Fitness dashboard palette: blue cards alternate with warm orange cards. */
  .body-garage-reports .rc-blue-card {
    background: linear-gradient(145deg, rgba(20,31,46,.98), rgba(15,20,29,.98)) !important;
    border: 1px solid rgba(8,123,235,.34) !important;
    border-top: 2px solid #087BEB !important;
  }
  .body-garage-reports .rc-orange-card {
    background: linear-gradient(145deg, rgba(39,25,15,.96), rgba(17,19,23,.98)) !important;
    border: 1px solid rgba(255,101,0,.30) !important;
    border-top: 2px solid #FF6500 !important;
  }
  .body-garage-reports .rc-icon-tile {
    background: linear-gradient(135deg, #087BEB 0%, #71839a 52%, #FF6500 100%) !important;
    border: 0 !important;
    border-radius: 12px !important;
    color: #07111f !important;
    box-shadow: 0 5px 14px rgba(0,0,0,.22);
  }
  .body-garage-reports .rc-icon-tile svg { color: #07111f !important; stroke: #07111f !important; }
  .body-garage-reports .rc-blue-card .rc-value { color: #1593ff !important; }
  .body-garage-reports .rc-orange-card .rc-value { color: #FF8A00 !important; }
  .body-garage-reports .rc-section-panel {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
  }
  .body-garage-reports .rc-section-heading svg { color: #1593ff !important; }

  /* Payments & Billing + Membership Reports only. Member Reports is intentionally untouched. */
  .body-garage-reports .rc-payments-ux,
  .body-garage-reports .rc-membership-ux {
    color: #e5edf8;
  }
  .body-garage-reports .rc-payments-ux [class*="border-[#FF8A00]"],
  .body-garage-reports .rc-membership-ux [class*="border-[#FF8A00]"],
  .body-garage-reports .rc-payments-ux [class*="border-orange-"],
  .body-garage-reports .rc-membership-ux [class*="border-orange-"] {
    border-color: rgba(255,101,0,.34) !important;
  }
  .body-garage-reports .rc-payments-ux [class*="text-[#FF8A00]"],
  .body-garage-reports .rc-membership-ux [class*="text-[#FF8A00]"],
  .body-garage-reports .rc-payments-ux [class*="text-orange-"],
  .body-garage-reports .rc-membership-ux [class*="text-orange-"] {
    color: #ff8a00 !important;
  }
  .body-garage-reports .rc-payments-ux [class*="bg-[#FF8A00]"],
  .body-garage-reports .rc-membership-ux [class*="bg-[#FF8A00]"],
  .body-garage-reports .rc-payments-ux [class*="bg-orange-"] ,
  .body-garage-reports .rc-membership-ux [class*="bg-orange-"] {
    background-color: rgba(255,101,0,.16) !important;
  }
  .body-garage-reports .rc-payments-ux [class*="focus:ring-[#FF8A00]"],
  .body-garage-reports .rc-membership-ux [class*="focus:ring-[#FF8A00]"] {
    --tw-ring-color: #ff6500 !important;
  }
  .body-garage-reports .rc-payments-ux > .space-y-8 > .bg-[#0b101b],
  .body-garage-reports .rc-membership-ux > .space-y-8 > .bg-[#0b101b] {
    background: #101827 !important;
    border-color: rgba(8,123,235,.30) !important;
  }
  .body-garage-reports .rc-payments-ux button,
  .body-garage-reports .rc-membership-ux button,
  .body-garage-reports .rc-payments-ux select,
  .body-garage-reports .rc-membership-ux select {
    border-radius: 9px;
  }
  .body-garage-reports .rc-payments-ux button:focus-visible,
  .body-garage-reports .rc-membership-ux button:focus-visible,
  .body-garage-reports .rc-payments-ux select:focus-visible,
  .body-garage-reports .rc-membership-ux select:focus-visible {
    outline-color: #087BEB;
  }
  .body-garage-reports .rc-payments-ux [class*="bg-[#111722]"],
  .body-garage-reports .rc-membership-ux [class*="bg-[#111722]"],
  .body-garage-reports .rc-payments-ux [class*="bg-[#151A24]"],
  .body-garage-reports .rc-membership-ux [class*="bg-[#151A24]"] {
    background-color: #151f2e !important;
  }
  .body-garage-reports .rc-payments-ux [class*="border-[#26364a]"],
  .body-garage-reports .rc-membership-ux [class*="border-[#26364a]"] {
    border-color: #243b56 !important;
  }
  .body-garage-reports .rc-payments-ux .grid > div:nth-child(odd),
  .body-garage-reports .rc-membership-ux .grid > div:nth-child(odd) {
    border-color: rgba(8,123,235,.38) !important;
  }
  .body-garage-reports .rc-payments-ux .grid > div:nth-child(even),
  .body-garage-reports .rc-membership-ux .grid > div:nth-child(even) {
    border-color: rgba(255,101,0,.38) !important;
  }
  .body-garage-reports .rc-payments-ux .grid > div:nth-child(odd) [class*="text-[#FF8A00]"],
  .body-garage-reports .rc-membership-ux .grid > div:nth-child(odd) [class*="text-[#FF8A00]"] {
    color: #1593ff !important;
  }
  .body-garage-reports .rc-payments-ux .grid > div:nth-child(even) [class*="text-[#087BEB]"],
  .body-garage-reports .rc-membership-ux .grid > div:nth-child(even) [class*="text-[#087BEB]"] {
    color: #ff8a00 !important;
  }
  .body-garage-reports .rc-payments-ux [class*="text-yellow-"],
  .body-garage-reports .rc-membership-ux [class*="text-yellow-"],
  .body-garage-reports .rc-payments-ux [class*="bg-yellow-"],
  .body-garage-reports .rc-membership-ux [class*="bg-yellow-"] {
    color: #ff8a00 !important;
  }
  /* RC Fitness alternating card treatment for Payments & Billing and Membership Reports. */
  .body-garage-reports .rc-member-distribution-panel {
    background: linear-gradient(145deg, rgba(20,31,46,.98), rgba(15,20,29,.98)) !important;
    border: 1px solid rgba(8,123,235,.34) !important;
    border-top: 2px solid #087BEB !important;
    box-shadow: 0 14px 34px rgba(0,0,0,.24) !important;
  }
  .body-garage-reports .rc-payment-metric-grid > div:nth-child(odd),
  .body-garage-reports .rc-membership-key-metrics > div:nth-child(odd),
  .body-garage-reports .rc-membership-summary-grid > div:nth-child(odd),
  .body-garage-reports .rc-membership-plan-grid > div:nth-child(odd) {
    background: linear-gradient(145deg, rgba(20,31,46,.98), rgba(15,20,29,.98)) !important;
    border: 1px solid rgba(8,123,235,.34) !important;
    border-top: 2px solid #087BEB !important;
  }
  .body-garage-reports .rc-payment-metric-grid > div:nth-child(even),
  .body-garage-reports .rc-membership-key-metrics > div:nth-child(even),
  .body-garage-reports .rc-membership-summary-grid > div:nth-child(even),
  .body-garage-reports .rc-membership-plan-grid > div:nth-child(even) {
    background: linear-gradient(145deg, rgba(39,25,15,.96), rgba(17,19,23,.98)) !important;
    border: 1px solid rgba(255,101,0,.30) !important;
    border-top: 2px solid #FF6500 !important;
  }
  @media (max-width: 640px) {
    .body-garage-reports .overflow-x-auto { -webkit-overflow-scrolling: touch; }
    .body-garage-reports .px-6 { padding-left: 1rem; padding-right: 1rem; }
    .body-garage-reports .p-6 { padding: 1rem; }
    .body-garage-reports nav { gap: 1rem; overflow-x: auto; max-width: 100%; }
    .body-garage-reports nav button { white-space: nowrap; }
  }
`;


interface ReportsProps {
  onAccessDeniedChange?: (isAccessDenied: boolean) => void;
}

// Types for API response
interface BranchCount {
  branchId: number;
  branchName: string;
  totalMembers: number;
  activeMembers: number;
  inactiveMembers: number;
  pendingMembers: number;
  expiredMembers: number;
  newMembersThisMonth: number;
  overdueMembers: number;
}

interface MemberCountsResponse {
  statusCode: number;
  message: string;
  totalMembers: number;
  activeMembers: number;
  inactiveMembers: number;
  pendingMembers: number;
  expiredMembers: number;
  newMembersThisMonth: number;
  overdueMembers: number;
  branchCounts: BranchCount[];
  updatedAt: string;
}

// Payment Analytics Types
interface PaymentSummary {
  date?: string;
  month?: string;
  totalTransactions: number;
  totalAmount: number;
  cashPayments: {
    count: number;
    totalAmount: number;
  };
  cardPayments: {
    count: number;
    totalAmount: number;
  };
  upiPayments: {
    count: number;
    totalAmount: number;
  };
  onlinePayments: {
    count: number;
    totalAmount: number;
  };
  outstandingAmount: number;
}

interface BranchPaymentReport {
  branchId: number;
  branchName: string;
  todaySummary: PaymentSummary;
  monthlySummaries: PaymentSummary[];
}

interface PaymentReportsResponse {
  statusCode: number;
  message: string;
  todaySummary: PaymentSummary;
  monthlySummaries: PaymentSummary[];
  branchReports: BranchPaymentReport[];
  updatedAt: string;
}

// Membership Analytics Types
interface SubscriptionAnalytic {
  subscriptionId: number;
  planType: string;
  branchName: string;
  branchId: number;
  memberCount: number;
  totalRevenue: number;
  subscriptionPrice: number;
}

interface ExpiringMember {
  memberId: number;
  userId: number;
  memberName: string;
  phone: string;
  email: string | null;
  subscriptionId: number;
  planType: string;
  planExpiry: string;
  daysUntilExpiry: number;
}

interface UpcomingSubscription {
  upcomingSubscriptionId: number;
  memberId: number;
  userId: number;
  memberName: string;
  phone: string;
  email: string | null;
  subscriptionId: number;
  planType: string;
  startDate: string;
  branchId: number;
  branchName: string;
}

interface MembershipReportsResponse {
  statusCode: number;
  message: string;
  subscriptionAnalytics: SubscriptionAnalytic[];
  membersExpiringThisMonth: number;
  expiringMembers: ExpiringMember[];
  upcomingSubscriptions: UpcomingSubscription[];
  updatedAt: string;
}


const Reports: React.FC<ReportsProps> = ({ onAccessDeniedChange }) => {
  useEffect(() => {
    const styleElement = document.createElement("style");
    styleElement.setAttribute("data-body-garage-reports", "true");
    styleElement.textContent = bodyGarageReportsStyles;
    document.head.appendChild(styleElement);
    return () => {
      document.head.removeChild(styleElement);
    };
  }, []);

  // Helper function to format numbers with appropriate suffixes
  const formatNumber = (num: number): string => {
    if (!num || num === 0) return '0';

    if (num >= 10000000) {
      // 1 Crore and above
      const formatted = (num / 10000000).toFixed(1);
      return formatted.endsWith('.0') ? formatted.slice(0, -2) + 'Cr' : formatted + 'Cr';
    } else if (num >= 100000) {
      // 1 Lakh and above
      const formatted = (num / 100000).toFixed(1);
      return formatted.endsWith('.0') ? formatted.slice(0, -2) + 'L' : formatted + 'L';
    } else if (num >= 1000) {
      // 1 Thousand and above
      const formatted = (num / 1000).toFixed(1);
      return formatted.endsWith('.0') ? formatted.slice(0, -2) + 'k' : formatted + 'k';
    } else {
      // Less than 1000
      return Math.round(num).toString();
    }
  };

  const [reportType, setReportType] = useState("member-reports");
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [selectedMembershipBranch, setSelectedMembershipBranch] = useState("all");
  const [selectedPlan, setSelectedPlan] = useState("all");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [memberCounts, setMemberCounts] = useState<MemberCountsResponse | null>(null);
  const [paymentReports, setPaymentReports] = useState<PaymentReportsResponse | null>(null);
  const [membershipData, setMembershipData] = useState<MembershipReportsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [membershipError, setMembershipError] = useState<string | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<{
    type: string;
    count: number;
    percentage: string;
  } | null>(null);
  const [hoveredPaymentSegment, setHoveredPaymentSegment] = useState<{
    type: string;
    amount: number;
    count: number;
    percentage: string;
  } | null>(null);

  // Fetch member counts from API
  const fetchMemberCounts = async () => {
    setLoading(true);
    setError(null);

    try {
      const data: MemberCountsResponse = await fetchMemberCountsReport();
      
      // Check if the response indicates access denied
      if (data.statusCode === 403) {
        setError("You don't have access");
        if (onAccessDeniedChange) {
          onAccessDeniedChange(true);
        }
        setMemberCounts(null);
        return;
      }
      
      setMemberCounts(data);
      if (onAccessDeniedChange) {
        onAccessDeniedChange(false);
      }
    } catch (err) {
      console.error('Error fetching member counts:', err);
      
      // Check if it's a 403 HTTP error
      if (err instanceof Error && err.message.includes('403')) {
        setError("You don't have access");
        if (onAccessDeniedChange) {
          onAccessDeniedChange(true);
        }
      } else {
        setError(err instanceof Error ? err.message : 'Failed to fetch member counts');
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch data on component mount and when branch changes
  useEffect(() => {
    fetchMemberCounts();
  }, []);

  // Auto-select branch when there's only one branch available and it has data
  useEffect(() => {
    if (memberCounts?.branchCounts && memberCounts.branchCounts.length === 1 && selectedBranch === "all") {
      const singleBranch = memberCounts.branchCounts[0];
      // Only auto-select if the branch has some members
      if (singleBranch.totalMembers > 0) {
        setSelectedBranch(singleBranch.branchId.toString());
      }
    }
  }, [memberCounts, selectedBranch]);

  // Get current counts based on selected branch
  const getCurrentCounts = () => {
    if (!memberCounts) return null;

    if (selectedBranch === "all") {
      return {
        totalMembers: memberCounts.totalMembers,
        activeMembers: memberCounts.activeMembers,
        inactiveMembers: memberCounts.inactiveMembers,
        pendingMembers: memberCounts.pendingMembers,
        expiredMembers: memberCounts.expiredMembers,
        newMembersThisMonth: memberCounts.newMembersThisMonth,
        overdueMembers: memberCounts.overdueMembers,
      };
    } else {
      const branchData = memberCounts.branchCounts.find(
        branch => branch.branchId.toString() === selectedBranch
      );
      return branchData ? {
        totalMembers: branchData.totalMembers,
        activeMembers: branchData.activeMembers,
        inactiveMembers: branchData.inactiveMembers,
        pendingMembers: branchData.pendingMembers,
        expiredMembers: branchData.expiredMembers,
        newMembersThisMonth: branchData.newMembersThisMonth,
        overdueMembers: branchData.overdueMembers,
      } : null;
    }
  };

  const currentCounts = getCurrentCounts();

  // Fetch payment reports from API
  const fetchPaymentReportsData = async () => {
    setPaymentLoading(true);
    setPaymentError(null);

    try {
      const data: PaymentReportsResponse = await fetchPaymentReports();
      
      // Check if the response indicates access denied
      if (data.statusCode === 403) {
        // Check for specific access denied message
        if (data.message && data.message.includes("You do not have permission to access payment details")) {
          setPaymentError("You don't have permission to view payments and billing");
        } else {
          setPaymentError("You don't have access");
          if (onAccessDeniedChange) {
            onAccessDeniedChange(true);
          }
        }
        setPaymentReports(null);
        return;
      }
      
      setPaymentReports({
        ...data,
        monthlySummaries: Array.isArray(data.monthlySummaries) ? data.monthlySummaries : [],
        branchReports: Array.isArray(data.branchReports)
          ? data.branchReports.map((branch: any) => ({
              ...branch,
              monthlySummaries: Array.isArray(branch.monthlySummaries) ? branch.monthlySummaries : []
            }))
          : [],
        todaySummary: data.todaySummary || {
          totalTransactions: 0,
          totalAmount: 0,
          cashPayments: { count: 0, totalAmount: 0 },
          cardPayments: { count: 0, totalAmount: 0 },
          upiPayments: { count: 0, totalAmount: 0 },
          onlinePayments: { count: 0, totalAmount: 0 },
          outstandingAmount: 0
        }
      });
      if (onAccessDeniedChange) {
        onAccessDeniedChange(false);
      }
    } catch (err) {
      console.error('Error fetching payment reports:', err);
      
      // Check if it's a 403 HTTP error
      if (err instanceof Error && err.message.includes('403')) {
        setPaymentError("You don't have access");
        if (onAccessDeniedChange) {
          onAccessDeniedChange(true);
        }
      } else {
        setPaymentError(err instanceof Error ? err.message : 'Failed to fetch payment reports');
      }
    } finally {
      setPaymentLoading(false);
    }
  };

  // Fetch payment data when switching to payments tab
  useEffect(() => {
    if (reportType === "payments-billing") {
      fetchPaymentReportsData();
    }
  }, [reportType]);

  // Initialize year and month selections when payment data is loaded
  useEffect(() => {
    if (paymentReports && reportType === "payments-billing") {
      // Get available years and months from the data
      const years = getAvailableYears();
      const currentYear = new Date().getFullYear().toString();
      const currentMonth = (new Date().getMonth() + 1).toString().padStart(2, '0');
      
      // Set current year if available, otherwise the first available year
      if (years.includes(currentYear)) {
        setSelectedYear(currentYear);
      } else if (years.length > 0) {
        setSelectedYear(years[0]);
      }
      
      // Set current month if available for the selected year
      const availableMonths = getAvailableMonths(selectedYear || currentYear);
      if (availableMonths.includes(currentMonth)) {
        setSelectedMonth(currentMonth);
      } else if (availableMonths.length > 0) {
        setSelectedMonth(availableMonths[0]);
      }
    }
  }, [paymentReports, reportType]);

  // Get available years from payment data
  const getAvailableYears = (): string[] => {
    if (!paymentReports) return [];
    
    const years = new Set<string>();
    
    // Get years from global monthly summaries
    (paymentReports.monthlySummaries || []).forEach(summary => {
      if (summary.month) {
        const year = summary.month.split('-')[0];
        years.add(year);
      }
    });
    
    // Get years from branch reports
    (paymentReports.branchReports || []).forEach(branch => {
      branch.monthlySummaries.forEach(summary => {
        if (summary.month) {
          const year = summary.month.split('-')[0];
          years.add(year);
        }
      });
    });
    
    return Array.from(years).sort((a, b) => b.localeCompare(a)); // Sort descending (newest first)
  };

  // Get available months for a specific year
  const getAvailableMonths = (year: string): string[] => {
    if (!paymentReports || !year) return [];
    
    const months = new Set<string>();
    
    // Get months from global monthly summaries for the selected year
    (paymentReports.monthlySummaries || []).forEach(summary => {
      if (summary.month && summary.month.startsWith(year + '-')) {
        const month = summary.month.split('-')[1];
        months.add(month);
      }
    });
    
    // Get months from branch reports for the selected year
    if (selectedBranch !== "all") {
      const branchReport = (paymentReports.branchReports || []).find(
        branch => branch.branchId.toString() === selectedBranch
      );
      if (branchReport) {
        branchReport.monthlySummaries.forEach(summary => {
          if (summary.month && summary.month.startsWith(year + '-')) {
            const month = summary.month.split('-')[1];
            months.add(month);
          }
        });
      }
    }
    
    return Array.from(months).sort((a, b) => b.localeCompare(a)); // Sort descending (newest first)
  };

  // Helper function to get month name from month number
  const getMonthName = (month: string): string => {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const monthNum = parseInt(month, 10);
    return monthNames[monthNum - 1] || month;
  };

  // Update available months when year changes
  useEffect(() => {
    if (selectedYear && paymentReports) {
      const availableMonths = getAvailableMonths(selectedYear);
      if (availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
        setSelectedMonth(availableMonths[0]);
      }
    }
  }, [selectedYear, selectedBranch, paymentReports]);

  // Refetch payment data when branch selection changes (for payments tab only)
  useEffect(() => {
    if (reportType === "payments-billing" && paymentReports) {
      // No need to refetch from API since we already have branch-specific data
      // Just trigger a re-render by updating the state
      // But if we need fresh data, we could call fetchPaymentReports() here
    }
  }, [selectedBranch, reportType]);

  // Helper functions to calculate payment metrics
  const getCurrentMonthData = () => {
    if (!paymentReports) return null;

    // Use today's summary if no year/month is selected
    if (!selectedYear || !selectedMonth) {
      return paymentReports.todaySummary;
    }

    const targetMonth = `${selectedYear}-${selectedMonth}`;

    // If a specific branch is selected, get branch-specific data
    if (selectedBranch !== "all") {
      const branchReport = (paymentReports.branchReports || []).find(
        branch => branch.branchId.toString() === selectedBranch
      );

      if (branchReport) {
        // Get selected month data from branch's monthly summaries
        const selectedMonthData = (branchReport.monthlySummaries || []).find(
          summary => summary.month === targetMonth
        );

        return selectedMonthData || null;
      }
    }

    // Get global selected month data
    const selectedMonthData = (paymentReports.monthlySummaries || []).find(
      summary => summary.month === targetMonth
    );

    return selectedMonthData || null;
  };

  const calculateCollectionRate = () => {
    const currentMonth = getCurrentMonthData();
    if (!currentMonth || currentMonth.totalAmount === 0) return 0;

    const collected = currentMonth.totalAmount - currentMonth.outstandingAmount;
    return ((collected / currentMonth.totalAmount) * 100);
  };

  const calculateAverageTransaction = () => {
    const currentMonth = getCurrentMonthData();
    if (!currentMonth || currentMonth.totalTransactions === 0) return 0;

    return currentMonth.totalAmount / currentMonth.totalTransactions;
  };

  const getPaymentMethodsData = () => {
    const currentMonth = getCurrentMonthData();
    if (!currentMonth) return [];

    const total = currentMonth.totalAmount || 0;
    if (total === 0) return [];

    return [
      {
        method: "Cash Payments",
        amount: currentMonth.cashPayments?.totalAmount || 0,
        count: currentMonth.cashPayments?.count || 0,
        percentage: (((currentMonth.cashPayments?.totalAmount || 0) / total) * 100).toFixed(1),
        color: "#F97316",
        icon: Banknote
      },
      {
        method: "UPI Payments",
        amount: currentMonth.upiPayments?.totalAmount || 0,
        count: currentMonth.upiPayments?.count || 0,
        percentage: (((currentMonth.upiPayments?.totalAmount || 0) / total) * 100).toFixed(1),
        color: "#FF8A00",
        icon: Smartphone
      },
      {
        method: "Card Payments",
        amount: currentMonth.cardPayments?.totalAmount || 0,
        count: currentMonth.cardPayments?.count || 0,
        percentage: (((currentMonth.cardPayments?.totalAmount || 0) / total) * 100).toFixed(1),
        color: "#3B82F6",
        icon: Card
      },
      {
        method: "Online Payments",
        amount: currentMonth.onlinePayments?.totalAmount || 0,
        count: currentMonth.onlinePayments?.count || 0,
        percentage: (((currentMonth.onlinePayments?.totalAmount || 0) / total) * 100).toFixed(1),
        color: "#8B5CF6",
        icon: CreditCard
      }
    ].filter(method => method.amount > 0);
  };

  // Fetch membership reports from API
  const fetchMembershipData = async () => {
    setMembershipLoading(true);
    setMembershipError(null);

    try {
      const data: MembershipReportsResponse = await fetchMembershipReports();
      
      // Check if the response indicates access denied
      if (data.statusCode === 403) {
        setMembershipError("You don't have access");
        setMembershipData(null);
        return;
      }
      
      setMembershipData(data);
    } catch (err) {
      console.error('Error fetching membership reports:', err);
      
      // Check if it's a 403 HTTP error
      if (err instanceof Error && err.message.includes('403')) {
        setMembershipError("You don't have access");
      } else {
        setMembershipError(err instanceof Error ? err.message : 'Failed to fetch membership reports');
      }
    } finally {
      setMembershipLoading(false);
    }
  };

  // Fetch membership data when switching to membership reports tab
  useEffect(() => {
    if (reportType === "membership-reports") {
      fetchMembershipData();
    }
  }, [reportType]);

  // Auto-select single branch in membership reports when there's only one and it has data
  useEffect(() => {
    if (reportType === "membership-reports" && membershipData?.subscriptionAnalytics) {
      const uniqueBranches = Array.from(new Set(membershipData.subscriptionAnalytics.map((sub: SubscriptionAnalytic) => sub.branchName)));
      if (uniqueBranches.length === 1) {
        // Always auto-select the single branch to ensure data reflects properly
        if (membershipData.subscriptionAnalytics.length > 0) {
          setSelectedMembershipBranch(uniqueBranches[0]);
        }
      } else if (uniqueBranches.length > 1 && selectedMembershipBranch !== "all" && !uniqueBranches.includes(selectedMembershipBranch)) {
        // Reset only the membership report branch filter
        setSelectedMembershipBranch("all");
      }
    }
  }, [reportType, membershipData, selectedMembershipBranch]);

  const currentMonthData = getCurrentMonthData();
  const collectionRate = calculateCollectionRate();
  const averageTransaction = calculateAverageTransaction();
  const paymentMethods = getPaymentMethodsData();

  return (
    <div className="body-garage-reports space-y-6">
      {/* Report Type Tabs */}
      <div className="bg-[#0b101b] rounded-xl shadow-sm border border-[#087BEB]/20">
        <div className="border-b border-[#26364a]">
          <div className="flex justify-between items-center px-6">
            <nav className="flex space-x-8">
              {[
                { id: "member-reports", label: "Member Reports", icon: Users },
                { id: "payments-billing", label: "Payments & Billing", icon: CreditCard },
                { id: "membership-reports", label: "Membership Reports", icon: FileText }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setReportType(tab.id)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 flex items-center space-x-2 ${reportType === tab.id
                      ? "border-[#087BEB] text-[#1593ff]"
                      : "border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-600"
                      }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Branch Dropdown - Only show for member reports and payments & billing and when there are multiple branches */}
            {reportType !== "membership-reports" && memberCounts?.branchCounts && memberCounts.branchCounts.length > 1 && (
              <div className="py-4">
                <select
                  value={selectedBranch}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedBranch(e.target.value)}
                  className="px-3 py-2 bg-[#242424] border border-[#FF8A00] border-opacity-30 text-gray-200 rounded-lg focus:ring-2 focus:ring-[#FF8A00] focus:border-transparent text-sm"
                  disabled={loading}
                >
                  <option value="all">All Branches</option>
                  {memberCounts?.branchCounts.map((branch: any) => (
                    <option key={branch.branchId} value={branch.branchId.toString()}>
                      {branch.branchName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="p-6">
          {reportType === "member-reports" && (
            <div className="space-y-8">
              {/* Member Stats Cards */}
              {loading && (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF8A00]"></div>
                  <p className="text-gray-400 mt-2">Loading member data...</p>
                </div>
              )}

              {error && error === "You don't have access" && (
                <AccessDenied 
                  message="You don't have permission to view member reports"
                />
              )}

              {error && error !== "You don't have access" && (
                <div className="bg-red-900/20 border border-red-500 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-400" />
                    <p className="text-red-400">Error: {error}</p>
                  </div>
                  <button
                    onClick={fetchMemberCounts}
                    className="mt-2 px-4 py-2 bg-[#FF8A00] text-black rounded hover:bg-[#E65C00] transition-colors"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* No Data Message for Selected Branch */}
              {!loading && !error && memberCounts && currentCounts && currentCounts.totalMembers === 0 && selectedBranch !== "all" && (
                <div className="bg-[#1a1a1a] border border-[#FF8A00] rounded-lg p-6 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <div className="p-3 bg-[#FF8A00]/20 rounded-full">
                      <Users className="h-8 w-8 text-[#FF8A00]" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#FF8A00] mb-2">No Data Available</h3>
                      <p className="text-gray-300">
                        The selected branch "{memberCounts.branchCounts?.find(branch => branch.branchId.toString() === selectedBranch)?.branchName}" has no member data
                      </p>
                      <p className="text-[#FF8A00]/70 text-sm mt-1">This branch might be inactive or newly created</p>
                      <button
                        onClick={() => setSelectedBranch("all")}
                        className="mt-4 px-4 py-2 bg-[#FF8A00] text-white rounded hover:bg-[#E65C00] transition-colors text-sm"
                      >
                        View All Branches Data
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* No Data Message for All Branches */}
              {!loading && !error && memberCounts && currentCounts && currentCounts.totalMembers === 0 && selectedBranch === "all" && (
                <div className="bg-gray-900/20 border border-gray-500 rounded-lg p-6 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <div className="p-3 bg-gray-500/10 rounded-full">
                      <Users className="h-8 w-8 text-gray-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-400 mb-2">No Members Found</h3>
                      <p className="text-gray-300">No member data is available across all branches</p>
                      <p className="text-gray-400/70 text-sm mt-1">Start by adding members to see analytics here</p>
                    </div>
                  </div>
                </div>
              )}

              {currentCounts && !error && currentCounts.totalMembers > 0 && (
                <div className="space-y-8">
                  {/* Main Stats Overview */}
                  <div className="rc-section-panel rounded-xl shadow-lg p-6">
                    <div className="mb-5">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <Users className="h-5 w-5 text-[#087BEB]" />
                        Member Statistics
                        <span className="ml-2 px-2 py-0.5 bg-[#111722] text-xs text-[#FF8A00] rounded-md border border-[#FF8A00]/20">
                          {memberCounts?.updatedAt ? new Date(memberCounts.updatedAt).toLocaleDateString() : 'Current'}
                        </span>
                      </h3>
                      <div className="h-0.5 w-32 bg-gradient-to-r from-[#087BEB] to-transparent mt-2"></div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      {/* Primary Stats Group */}
                      <div className="col-span-1 flex flex-col space-y-6">
                        {/* Total Members - Main Card */}
                        <div className="rc-blue-card rounded-xl shadow-md p-6 relative overflow-hidden h-full">
                          <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                          <div className="relative flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-sm font-medium uppercase tracking-wide">Total Members</p>
                              <p className="rc-value text-3xl font-bold mt-2">{currentCounts.totalMembers.toLocaleString()}</p>
                              <div className="flex items-center mt-3">
                                <span className="inline-block h-2 w-2 rounded-full bg-[#FF8A00] mr-2"></span>
                                <p className="text-sm text-gray-300">All registered members</p>
                              </div>
                            </div>
                            <div className="rc-icon-tile p-3 rounded-xl">
                              <Users className="h-7 w-7" />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Status Group */}
                      <div className="col-span-1 lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Active Members */}
                        <div className="rc-orange-card rounded-xl shadow-md p-5 relative overflow-hidden">
                          <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                          <div className="relative flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Active Members</p>
                              <p className="rc-value text-2xl font-bold mt-1">{currentCounts.activeMembers.toLocaleString()}</p>
                              <div className="flex items-center mt-2">
                                <div className="w-full bg-gray-700/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                  <div
                                    className="h-full bg-[#FF8A00] rounded-full"
                                    style={{ width: `${currentCounts.totalMembers > 0 ? (currentCounts.activeMembers / currentCounts.totalMembers) * 100 : 0}%` }}
                                  ></div>
                                </div>
                              </div>
                              <p className="text-xs text-[#FF8A00] mt-1 font-medium">
                                {currentCounts.totalMembers > 0 ?
                                  `${((currentCounts.activeMembers / currentCounts.totalMembers) * 100).toFixed(1)}% of total` :
                                  '0% of total'
                                }
                              </p>
                            </div>
                            <div className="rc-icon-tile p-2 rounded-xl">
                              <UserCheck className="h-7 w-7" />
                            </div>
                          </div>
                        </div>

                        {/* Inactive Members */}
                        <div className="rc-blue-card rounded-xl shadow-md p-5 relative overflow-hidden">
                          <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                          <div className="relative flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Inactive Members</p>
                              <p className="rc-value text-2xl font-bold mt-1">{currentCounts.inactiveMembers.toLocaleString()}</p>
                              <div className="flex items-center mt-2">
                                <div className="w-full bg-gray-700/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                  <div
                                    className="h-full bg-gray-400 rounded-full"
                                    style={{ width: `${currentCounts.totalMembers > 0 ? (currentCounts.inactiveMembers / currentCounts.totalMembers) * 100 : 0}%` }}
                                  ></div>
                                </div>
                              </div>
                              <p className="text-xs text-gray-400 mt-1 font-medium">
                                {currentCounts.totalMembers > 0 ?
                                  `${((currentCounts.inactiveMembers / currentCounts.totalMembers) * 100).toFixed(1)}% of total` :
                                  '0% of total'
                                }
                              </p>
                            </div>
                            <div className="rc-icon-tile p-2 rounded-xl">
                              <UserX className="h-7 w-7" />
                            </div>
                          </div>
                        </div>

                        {/* Expired Members */}
                        <div className="rc-orange-card rounded-xl shadow-md p-5 relative overflow-hidden">
                          <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                          <div className="relative flex items-center justify-between">
                            <div>
                              <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Expired Members</p>
                              <p className="rc-value text-2xl font-bold mt-1">{currentCounts.expiredMembers.toLocaleString()}</p>
                              <div className="flex items-center mt-2">
                                <div className="w-full bg-gray-700/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                  <div
                                    className="h-full bg-[#FF8A00] rounded-full"
                                    style={{ width: `${currentCounts.totalMembers > 0 ? (currentCounts.expiredMembers / currentCounts.totalMembers) * 100 : 0}%` }}
                                  ></div>
                                </div>
                              </div>
                              <p className="text-xs text-[#FF8A00] mt-1 font-medium">
                                {currentCounts.totalMembers > 0 ?
                                  `${((currentCounts.expiredMembers / currentCounts.totalMembers) * 100).toFixed(1)}% of total` :
                                  '0% of total'
                                }
                              </p>
                            </div>
                            <div className="rc-icon-tile p-2 rounded-xl">
                              <Calendar className="h-7 w-7" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Secondary Stats */}
                  <div className="rc-section-panel rounded-xl shadow-lg p-6">
                    <div className="mb-5">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <Activity className="h-5 w-5 text-[#087BEB]" />
                        Member Activity
                      </h3>
                      <div className="h-0.5 w-32 bg-gradient-to-r from-[#087BEB] to-transparent mt-2"></div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Pending Members */}
                      <div className="rc-blue-card rounded-xl shadow-md p-5 relative overflow-hidden">
                        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                        <div className="relative flex items-center justify-between">
                          <div>
                            <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Pending Member Count</p>
                            <p className="text-2xl font-bold text-[#FF8A00] mt-1">{currentCounts.pendingMembers.toLocaleString()}</p>
                            <div className="flex items-center mt-2 space-x-1">
                              <Clock className="h-4 w-4 text-[#FF8A00]" />
                              <p className="text-xs text-[#FF8A00] font-medium">
                                waiting for customers to pay
                              </p>
                            </div>
                          </div>
                          <div className="rc-icon-tile p-2 rounded-xl">
                            <Clock className="h-7 w-7" />
                          </div>
                        </div>
                      </div>

                      {/* New Members This Month */}
                      <div className="rc-orange-card rounded-xl shadow-md p-5 relative overflow-hidden">
                        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                        <div className="relative flex items-center justify-between">
                          <div>
                            <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">New This Month</p>
                            <p className="text-2xl font-bold text-purple-400 mt-1">{currentCounts.newMembersThisMonth.toLocaleString()}</p>
                            <div className="flex items-center mt-2 space-x-1">
                              <TrendingUp className="h-4 w-4 text-purple-400" />
                              <p className="text-xs text-purple-300 font-medium">
                                Recent registrations
                              </p>
                            </div>
                          </div>
                          <div className="rc-icon-tile p-2 rounded-xl">
                            <TrendingUp className="h-7 w-7" />
                          </div>
                        </div>
                      </div>

                      {/* Overdue Members */}
                      <div className="rc-blue-card rounded-xl shadow-md p-5 relative overflow-hidden">
                        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                        <div className="relative flex items-center justify-between">
                          <div>
                            <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Payment Overdue</p>
                            <p className="text-2xl font-bold text-orange-400 mt-1">{currentCounts.overdueMembers.toLocaleString()}</p>
                            <div className="flex items-center mt-2 space-x-1">
                              <AlertTriangle className="h-4 w-4 text-orange-400" />
                              <p className="text-xs text-orange-300 font-medium">
                                Pending payments
                              </p>
                            </div>
                          </div>
                          <div className="rc-icon-tile p-2 rounded-xl">
                            <AlertTriangle className="h-7 w-7" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Member Distribution Analysis */}
              {currentCounts && !error && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Donut Chart */}
                <div className="lg:col-span-4 rc-member-distribution-panel rounded-xl shadow-xl p-6 relative overflow-hidden">
                  {/* Professional pattern background */}
                  <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>

                  {/* Header with subtle accent line */}
                  <div className="relative mb-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                          <Activity className="h-5 w-5 text-[#087BEB]" />
                          Member Distribution
                        </h3>
                        <div className="h-0.5 w-24 bg-gradient-to-r from-[#087BEB] to-transparent mt-2"></div>
                      </div>
                      <div className="px-3 py-1 bg-[#111722] border-l-2 border-[#FF8A00] rounded-r-md flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#FF8A00] animate-pulse"></span>
                        <span className="text-xs text-gray-200 font-medium">Live</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center">
                    {/* Donut Chart Container */}
                    <div
                      className="relative w-56 h-56 mb-6 group cursor-pointer"
                      onMouseMove={(e) => {
                        const tooltip = document.getElementById('chart-tooltip');
                        if (tooltip) {
                          tooltip.style.left = e.clientX + 10 + 'px';
                          tooltip.style.top = e.clientY - 10 + 'px';
                        }
                      }}
                    >
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <defs>
                          {/* Professional gradient definitions */}
                          <linearGradient id="activeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#FF8A00" />
                            <stop offset="100%" stopColor="#E65C00" />
                          </linearGradient>
                          <linearGradient id="inactiveGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#64748B" />
                            <stop offset="100%" stopColor="#475569" />
                          </linearGradient>
                          <linearGradient id="overdueGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#F97316" />
                            <stop offset="100%" stopColor="#EA580C" />
                          </linearGradient>
                          <linearGradient id="expiredGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#EF4444" />
                            <stop offset="100%" stopColor="#DC2626" />
                          </linearGradient>
                          <linearGradient id="pendingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#FBBF24" />
                            <stop offset="100%" stopColor="#F59E0B" />
                          </linearGradient>

                          {/* Professional shadow filter */}
                          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.3" />
                          </filter>

                          {/* Subtle glow effect */}
                          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
                            <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
                            <feMerge>
                              <feMergeNode in="coloredBlur" />
                              <feMergeNode in="SourceGraphic" />
                            </feMerge>
                          </filter>
                        </defs>

                        {/* Background track with professional styling */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="#1E2535"
                          strokeWidth="12"
                          className="opacity-60"
                        />

                        {/* Active Members */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="url(#activeGradient)"
                          strokeWidth="12"
                          strokeDasharray={`${((currentCounts?.activeMembers || 0) / (currentCounts?.totalMembers || 1)) * 238.76} 238.76`}
                          strokeDashoffset="0"
                          strokeLinecap="round"
                          filter="url(#shadow)"
                          className="transition-all duration-500 ease-in-out hover:opacity-90"
                          onMouseEnter={() => setHoveredSegment({
                            type: 'Active Members',
                            count: currentCounts?.activeMembers || 0,
                            percentage: (((currentCounts?.activeMembers || 0) / (currentCounts?.totalMembers || 1)) * 100).toFixed(1)
                          })}
                          onMouseLeave={() => setHoveredSegment(null)}
                        />

                        {/* Inactive Members */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="url(#inactiveGradient)"
                          strokeWidth="12"
                          strokeDasharray={`${((currentCounts?.inactiveMembers || 0) / (currentCounts?.totalMembers || 1)) * 238.76} 238.76`}
                          strokeDashoffset={`-${((currentCounts?.activeMembers || 0) / (currentCounts?.totalMembers || 1)) * 238.76}`}
                          strokeLinecap="round"
                          filter="url(#shadow)"
                          className="transition-all duration-500 ease-in-out hover:opacity-90"
                          onMouseEnter={() => setHoveredSegment({
                            type: 'Inactive Members',
                            count: currentCounts?.inactiveMembers || 0,
                            percentage: (((currentCounts?.inactiveMembers || 0) / (currentCounts?.totalMembers || 1)) * 100).toFixed(1)
                          })}
                          onMouseLeave={() => setHoveredSegment(null)}
                        />

                        {/* Overdue Members */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="url(#overdueGradient)"
                          strokeWidth="12"
                          strokeDasharray={`${((currentCounts?.overdueMembers || 0) / (currentCounts?.totalMembers || 1)) * 238.76} 238.76`}
                          strokeDashoffset={`-${(((currentCounts?.activeMembers || 0) + (currentCounts?.inactiveMembers || 0)) / (currentCounts?.totalMembers || 1)) * 238.76}`}
                          strokeLinecap="round"
                          filter="url(#shadow)"
                          className="transition-all duration-500 ease-in-out hover:opacity-90"
                          onMouseEnter={() => setHoveredSegment({
                            type: 'Overdue Members',
                            count: currentCounts?.overdueMembers || 0,
                            percentage: (((currentCounts?.overdueMembers || 0) / (currentCounts?.totalMembers || 1)) * 100).toFixed(1)
                          })}
                          onMouseLeave={() => setHoveredSegment(null)}
                        />

                        {/* Expired Members */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="url(#expiredGradient)"
                          strokeWidth="12"
                          strokeDasharray={`${((currentCounts?.expiredMembers || 0) / (currentCounts?.totalMembers || 1)) * 238.76} 238.76`}
                          strokeDashoffset={`-${(((currentCounts?.activeMembers || 0) + (currentCounts?.inactiveMembers || 0) + (currentCounts?.overdueMembers || 0)) / (currentCounts?.totalMembers || 1)) * 238.76}`}
                          strokeLinecap="round"
                          filter="url(#shadow)"
                          className="transition-all duration-500 ease-in-out hover:opacity-90"
                          onMouseEnter={() => setHoveredSegment({
                            type: 'Expired Members',
                            count: currentCounts?.expiredMembers || 0,
                            percentage: (((currentCounts?.expiredMembers || 0) / (currentCounts?.totalMembers || 1)) * 100).toFixed(1)
                          })}
                          onMouseLeave={() => setHoveredSegment(null)}
                        />

                        {/* Pending Approvals */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="url(#pendingGradient)"
                          strokeWidth="12"
                          strokeDasharray={`${((currentCounts?.pendingMembers || 0) / (currentCounts?.totalMembers || 1)) * 238.76} 238.76`}
                          strokeDashoffset={`-${(((currentCounts?.activeMembers || 0) + (currentCounts?.inactiveMembers || 0) + (currentCounts?.overdueMembers || 0) + (currentCounts?.expiredMembers || 0)) / (currentCounts?.totalMembers || 1)) * 238.76}`}
                          strokeLinecap="round"
                          filter="url(#shadow)"
                          className="transition-all duration-500 ease-in-out hover:opacity-90"
                          onMouseEnter={() => setHoveredSegment({
                            type: 'Pending Approvals',
                            count: currentCounts?.pendingMembers || 0,
                            percentage: (((currentCounts?.pendingMembers || 0) / (currentCounts?.totalMembers || 1)) * 100).toFixed(1)
                          })}
                          onMouseLeave={() => setHoveredSegment(null)}
                        />

                        {/* Professional inner circle with depth effect */}
                        <circle
                          cx="50"
                          cy="50"
                          r="26"
                          fill="#151A24"
                          stroke="#1E2535"
                          strokeWidth="1"
                          filter="url(#shadow)"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="24"
                          fill="#1A2028"
                          filter="url(#glow)"
                          className="opacity-80"
                        />
                      </svg>

                      {/* Professional center content */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="flex flex-col items-center">
                          <div className="text-3xl font-bold text-white">
                            {currentCounts?.totalMembers.toLocaleString() || 0}
                          </div>
                          <div className="text-xs text-gray-400 uppercase tracking-wider font-medium">Total Members</div>
                          <div className="mt-2 px-3 py-0.5 bg-[#202939] rounded-sm">
                            <span className="text-xs text-[#FF8A00] font-medium">
                              {currentCounts && currentCounts.totalMembers > 0 ?
                                `${((currentCounts.activeMembers / currentCounts.totalMembers) * 100).toFixed(0)}% Active` :
                                '0% Active'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Modern tooltip design */}
                    {hoveredSegment && (
                      <div
                        id="chart-tooltip"
                        className="fixed z-50 pointer-events-none transition-all duration-150 ease-out"
                        style={{
                          transform: 'translate(-50%, -100%)',
                        }}
                      >
                        <div className="bg-[#151A24] border-l-2 border-t border-r border-b border-l-[#FF8A00] border-gray-700 rounded-md shadow-2xl px-4 py-2.5">
                          <div className="flex items-center space-x-3">
                            <div className={`w-2.5 h-2.5 rounded-sm ${hoveredSegment.type === 'Active Members' ? 'bg-[#FF8A00]' :
                                hoveredSegment.type === 'Inactive Members' ? 'bg-[#64748B]' :
                                  hoveredSegment.type === 'Overdue Members' ? 'bg-[#F97316]' :
                                    hoveredSegment.type === 'Expired Members' ? 'bg-[#EF4444]' :
                                      hoveredSegment.type === 'Pending Approvals' ? 'bg-[#FBBF24]' :
                                        'bg-[#EF4444]'
                              }`}></div>
                            <div>
                              <div className="font-medium text-sm text-white">{hoveredSegment.type}</div>
                              <div className="text-xs text-gray-400 font-medium">
                                {hoveredSegment.count.toLocaleString()} ({hoveredSegment.percentage}%)
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Professional legend with clean design */}
                    <div className="w-full bg-[#151A24] rounded-lg p-4 border border-gray-700/50">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between px-1 py-1.5 hover:bg-[#1a1a1a] rounded transition-colors duration-200">
                          <div className="flex items-center gap-2.5">
                            <div className="w-3 h-3 bg-[#FF8A00] rounded-sm"></div>
                            <span className="text-sm text-gray-300 font-medium">Active</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold text-white">
                              {currentCounts?.activeMembers?.toLocaleString() || 0}
                            </span>
                            <div className="w-12 text-right">
                              <span className="text-xs text-[#FF8A00] font-medium px-1.5 py-0.5 bg-[#FF8A00]/10 rounded">
                                {currentCounts && currentCounts.totalMembers > 0 ?
                                  `${((currentCounts.activeMembers / currentCounts.totalMembers) * 100).toFixed(0)}%` : '0%'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between px-1 py-1.5 hover:bg-[#1a1a1a] rounded transition-colors duration-200">
                          <div className="flex items-center gap-2.5">
                            <div className="w-3 h-3 bg-[#F97316] rounded-sm"></div>
                            <span className="text-sm text-gray-300 font-medium">Overdue</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold text-white">
                              {currentCounts?.overdueMembers?.toLocaleString() || 0}
                            </span>
                            <div className="w-12 text-right">
                              <span className="text-xs text-[#F97316] font-medium px-1.5 py-0.5 bg-[#F97316]/10 rounded">
                                {currentCounts && currentCounts.totalMembers > 0 ?
                                  `${((currentCounts.overdueMembers / currentCounts.totalMembers) * 100).toFixed(0)}%` : '0%'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between px-1 py-1.5 hover:bg-[#1a1a1a] rounded transition-colors duration-200">
                          <div className="flex items-center gap-2.5">
                            <div className="w-3 h-3 bg-[#64748B] rounded-sm"></div>
                            <span className="text-sm text-gray-300 font-medium">Inactive</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold text-white">
                              {currentCounts?.inactiveMembers?.toLocaleString() || 0}
                            </span>
                            <div className="w-12 text-right">
                              <span className="text-xs text-gray-500 font-medium px-1.5 py-0.5 bg-gray-500/10 rounded">
                                {currentCounts && currentCounts.totalMembers > 0 ?
                                  `${((currentCounts.inactiveMembers / currentCounts.totalMembers) * 100).toFixed(0)}%` : '0%'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between px-1 py-1.5 hover:bg-[#1a1a1a] rounded transition-colors duration-200">
                          <div className="flex items-center gap-2.5">
                            <div className="w-3 h-3 bg-[#EF4444] rounded-sm"></div>
                            <span className="text-sm text-gray-300 font-medium">Expired</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold text-white">
                              {currentCounts?.expiredMembers?.toLocaleString() || 0}
                            </span>
                            <div className="w-12 text-right">
                              <span className="text-xs text-[#EF4444] font-medium px-1.5 py-0.5 bg-[#EF4444]/10 rounded">
                                {currentCounts && currentCounts.totalMembers > 0 ?
                                  `${((currentCounts.expiredMembers / currentCounts.totalMembers) * 100).toFixed(0)}%` : '0%'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between px-1 py-1.5 hover:bg-[#1a1a1a] rounded transition-colors duration-200">
                          <div className="flex items-center gap-2.5">
                            <div className="w-3 h-3 bg-[#FBBF24] rounded-sm"></div>
                            <span className="text-sm text-gray-300 font-medium">Pending Approvals</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold text-white">
                              {currentCounts?.pendingMembers?.toLocaleString() || 0}
                            </span>
                            <div className="w-12 text-right">
                              <span className="text-xs text-[#FBBF24] font-medium px-1.5 py-0.5 bg-[#FBBF24]/10 rounded">
                                {currentCounts && currentCounts.totalMembers > 0 ?
                                  `${((currentCounts.pendingMembers / currentCounts.totalMembers) * 100).toFixed(0)}%` : '0%'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>


              </div>
              )}
            </div>
          )}

          {reportType === "payments-billing" && (
            <div className="space-y-8 rc-payments-ux">
              {/* Branch Indicator - Only show when a specific branch is selected and there are multiple branches */}
              {selectedBranch !== "all" && memberCounts?.branchCounts && memberCounts.branchCounts.length > 1 && (
                <div className="bg-[#0b101b] p-4 rounded-xl border border-[#26364a] flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="bg-[#FF8A00] bg-opacity-20 p-2 rounded-full mr-3">
                      <BarChart3 className="h-5 w-5 text-[#FF8A00]" />
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Currently Viewing Payment Analytics For</p>
                      <h3 className="text-white font-medium">
                        {memberCounts.branchCounts.find(branch => branch.branchId.toString() === selectedBranch)?.branchName || 'Selected Branch'}
                      </h3>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-400 text-xs">Branch Specific Data</p>
                    <p className="text-[#FF8A00] text-sm font-medium">Filtered Results</p>
                  </div>
                </div>
              )}

              {/* Loading and Error States */}
              {paymentLoading && (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF8A00]"></div>
                  <p className="text-gray-400 mt-2">Loading payment analytics...</p>
                </div>
              )}

              {paymentError && (paymentError === "You don't have access" || paymentError === "You don't have permission to view payments and billing") && (
                <AccessDenied 
                  message={paymentError === "You don't have permission to view payments and billing" 
                    ? "You don't have permission to view payments and billing"
                    : "You don't have permission to view payment reports"
                  }
                />
              )}

              {paymentError && paymentError !== "You don't have access" && paymentError !== "You don't have permission to view payments and billing" && (
                <div className="bg-red-900/20 border border-red-500 rounded-lg p-4">
                  <p className="text-red-400">Error: {paymentError}</p>
                  <button
                    onClick={fetchPaymentReportsData}
                    className="mt-2 px-4 py-2 bg-[#FF8A00] text-black rounded hover:bg-[#E65C00] transition-colors"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Enhanced Payment Analytics Dashboard */}
              {!paymentLoading && !paymentError && (
                <div className="space-y-8">
                {/* Key Metrics Overview */}
                <div className="bg-[#0b101b] rounded-xl shadow-lg border border-[#26364a] p-6">
                  <div className="mb-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                          <IndianRupee className="h-5 w-5 text-[#FF8A00]" />
                          Payment Analytics Dashboard
                          {selectedBranch !== "all" && memberCounts?.branchCounts && (
                            <span className="text-sm font-normal text-gray-400">
                              - {memberCounts.branchCounts.find(branch => branch.branchId.toString() === selectedBranch)?.branchName}
                            </span>
                          )}
                        </h3>
                        <div className="h-0.5 w-32 bg-gradient-to-r from-[#FF8A00] to-transparent mt-2"></div>
                      </div>
                      <div className="flex items-center gap-4">
                        <button
                          onClick={fetchPaymentReportsData}
                          className="px-3 py-1 bg-[#111722] border border-[#087BEB]/30 text-[#FF8A00] rounded-md text-sm hover:bg-[#FF8A00]/10 transition-colors"
                        >
                          <RefreshCw className="h-4 w-4 inline mr-1" />
                          Refresh
                        </button>
                        <div className="px-3 py-1 bg-[#111722] border-l-2 border-[#FF8A00] rounded-r-md flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#FF8A00] animate-pulse"></span>
                          <span className="text-xs text-gray-200 font-medium">Live</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Time Period Selection */}
                  <div className="mb-6 bg-[#151A24] rounded-lg p-4 border border-gray-700/50">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-white mb-1">Time Period</h4>
                        <p className="text-xs text-gray-400">
                          {!selectedYear || !selectedMonth ? 
                            "Showing today's summary" : 
                            `Showing data for ${getMonthName(selectedMonth)} ${selectedYear}`
                          }
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {/* Today's Summary Button */}
                        <button
                          onClick={() => {
                            setSelectedYear("");
                            setSelectedMonth("");
                          }}
                          className={`px-3 py-2 text-sm rounded-md transition-colors ${
                            !selectedYear || !selectedMonth
                              ? "bg-[#FF8A00] text-black font-medium"
                              : "bg-[#0b101b] text-gray-300 hover:bg-[#242424] border border-[#26364a]"
                          }`}
                        >
                          Today's Summary
                        </button>

                        {/* Year Dropdown */}
                        <div className="flex items-center gap-2">
                          <label htmlFor="year-select" className="text-xs text-gray-400 font-medium">Year:</label>
                          <select
                            id="year-select"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="px-3 py-2 bg-[#0b101b] border border-[#26364a] text-gray-200 rounded-md focus:ring-2 focus:ring-[#FF8A00] focus:border-transparent text-sm min-w-[80px]"
                            disabled={paymentLoading || !paymentReports}
                          >
                            <option value="">Select Year</option>
                            {getAvailableYears().map((year) => (
                              <option key={year} value={year}>
                                {year}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Month Dropdown */}
                        <div className="flex items-center gap-2">
                          <label htmlFor="month-select" className="text-xs text-gray-400 font-medium">Month:</label>
                          <select
                            id="month-select"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="px-3 py-2 bg-[#0b101b] border border-[#26364a] text-gray-200 rounded-md focus:ring-2 focus:ring-[#FF8A00] focus:border-transparent text-sm min-w-[100px]"
                            disabled={paymentLoading || !paymentReports || !selectedYear}
                          >
                            <option value="">Select Month</option>
                            {selectedYear && getAvailableMonths(selectedYear).map((month) => (
                              <option key={month} value={month}>
                                {getMonthName(month)}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Clear Filters Button */}
                        {(selectedYear || selectedMonth) && (
                          <button
                            onClick={() => {
                              setSelectedYear("");
                              setSelectedMonth("");
                            }}
                            className="px-3 py-2 bg-red-600/20 text-red-400 border border-red-600/30 rounded-md text-sm hover:bg-red-600/30 transition-colors flex items-center gap-1"
                          >
                            <Filter className="h-3 w-3" />
                            Clear Filters
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Primary Metrics Cards */}
                  <div className="rc-payment-metric-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                    {/* Total Revenue */}
                    <div className="bg-[#111722] rounded-xl shadow-md border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Total Revenue</p>
                          <p className="text-2xl font-bold text-[#FF8A00] mt-1">
                            ₹{currentMonthData ? formatNumber(currentMonthData.totalAmount) : '0'}
                          </p>
                          <div className="flex items-center mt-2">
                            <ArrowUpRight className="h-3 w-3 text-[#FF8A00] mr-1" />
                            <p className="text-xs text-[#FF8A00] font-medium">
                              {!selectedYear || !selectedMonth ? 
                                `Today: ${paymentReports?.todaySummary?.date ? new Date(paymentReports.todaySummary.date).toLocaleDateString() : 'Current'}` :
                                `${getMonthName(selectedMonth)} ${selectedYear}`
                              }
                            </p>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <IndianRupee className="h-7 w-7 text-[#FF8A00]" />
                        </div>
                      </div>
                    </div>

                    {/* Total Transactions */}
                    <div className="bg-[#111722] rounded-xl shadow-md border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Transactions</p>
                          <p className="text-2xl font-bold text-[#FF8A00] mt-1">
                            {currentMonthData ? currentMonthData.totalTransactions.toLocaleString() : '0'}
                          </p>
                          <div className="flex items-center mt-2">
                            <Activity className="h-3 w-3 text-[#FF8A00] mr-1" />
                            <p className="text-xs text-[#FF8A00] font-medium">
                              {!selectedYear || !selectedMonth ? 'Today' : `${getMonthName(selectedMonth)} ${selectedYear}`}
                            </p>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <CreditCard className="h-7 w-7 text-[#FF8A00]" />
                        </div>
                      </div>
                    </div>

                    {/* Outstanding Amount */}
                    <div className="bg-[#111722] rounded-xl shadow-md border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Outstanding</p>
                          <p className="text-2xl font-bold text-red-400 mt-1">
                            ₹{currentMonthData ? formatNumber(currentMonthData.outstandingAmount) : '0'}
                          </p>
                          <div className="flex items-center mt-2">
                            <AlertTriangle className="h-3 w-3 text-red-400 mr-1" />
                            <p className="text-xs text-red-300 font-medium">
                              {currentMonthData && currentMonthData.outstandingAmount > 0 ? 'Needs attention' : 'All clear'}
                            </p>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <AlertTriangle className="h-7 w-7 text-red-400" />
                        </div>
                      </div>
                    </div>

                    {/* Collection Rate */}
                    <div className="bg-[#111722] rounded-xl shadow-md border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Collection Rate</p>
                          <p className="text-2xl font-bold text-purple-400 mt-1">{collectionRate.toFixed(1)}%</p>
                          <div className="w-full bg-gray-700/50 h-1.5 rounded-full mt-2 overflow-hidden">
                            <div className="h-full bg-purple-400 rounded-full" style={{ width: `${collectionRate}%` }}></div>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <Target className="h-7 w-7 text-purple-400" />
                        </div>
                      </div>
                    </div>

                    {/* Average Transaction */}
                    <div className="bg-[#111722] rounded-xl shadow-md border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Avg Transaction</p>
                          <p className="text-2xl font-bold text-orange-400 mt-1">
                            ₹{averageTransaction > 0 ? formatNumber(averageTransaction) : '0'}
                          </p>
                          <div className="flex items-center mt-2">
                            <TrendingUp className="h-3 w-3 text-orange-400 mr-1" />
                            <p className="text-xs text-orange-300 font-medium">Per transaction</p>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <BarChart3 className="h-7 w-7 text-orange-400" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Methods Analytics */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Payment Methods Distribution */}
                  <div className="lg:col-span-5 bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6 relative overflow-hidden">
                    <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>

                    <div className="relative mb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <Wallet className="h-5 w-5 text-[#FF8A00]" />
                            Payment Methods
                          </h3>
                          <div className="h-0.5 w-24 bg-gradient-to-r from-[#FF8A00] to-transparent mt-2"></div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center">
                      {/* Donut Chart */}
                      <div className="relative w-48 h-48 mb-6 group cursor-pointer">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                          <defs>
                            <linearGradient id="upiGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#FF8A00" />
                              <stop offset="100%" stopColor="#5EA32F" />
                            </linearGradient>
                            <linearGradient id="cardGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#3B82F6" />
                              <stop offset="100%" stopColor="#1D4ED8" />
                            </linearGradient>
                            <linearGradient id="cashGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#F97316" />
                              <stop offset="100%" stopColor="#EA580C" />
                            </linearGradient>
                          </defs>

                          <circle cx="50" cy="50" r="35" fill="none" stroke="#1E2535" strokeWidth="10" className="opacity-60" />

                          {/* Dynamic Payment Method Segments */}
                          {paymentMethods.map((method, index) => {
                            const totalAmount = currentMonthData?.totalAmount || 1;
                            const circumference = 219.9;
                            const percentage = method.amount / totalAmount;
                            const strokeDasharray = `${percentage * circumference} ${circumference}`;

                            // Calculate offset based on previous segments
                            let offset = 0;
                            for (let i = 0; i < index; i++) {
                              offset += (paymentMethods[i].amount / totalAmount) * circumference;
                            }
                            const strokeDashoffset = `-${offset}`;

                            return (
                              <circle
                                key={method.method}
                                cx="50" cy="50" r="35" fill="none"
                                stroke={method.color} strokeWidth="10"
                                strokeDasharray={strokeDasharray}
                                strokeDashoffset={strokeDashoffset}
                                strokeLinecap="round"
                                className="transition-all duration-500 hover:opacity-90"
                                onMouseEnter={() => setHoveredPaymentSegment({
                                  type: method.method,
                                  amount: method.amount,
                                  count: method.count,
                                  percentage: method.percentage
                                })}
                                onMouseLeave={() => setHoveredPaymentSegment(null)}
                              />
                            );
                          })}

                          <circle cx="50" cy="50" r="20" fill="#1A2028" />
                        </svg>

                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <div className="text-2xl font-bold text-white">
                            ₹{currentMonthData ? formatNumber(currentMonthData.totalAmount) : '0'}
                          </div>
                          <div className="text-xs text-gray-400 uppercase tracking-wider font-medium">Total</div>
                        </div>
                      </div>

                      {/* Tooltip */}
                      {hoveredPaymentSegment && (
                        <div className="absolute z-50 bg-[#151A24] border border-[#26364a] rounded-lg shadow-2xl px-4 py-3 pointer-events-none">
                          <div className="text-sm font-medium text-white">{hoveredPaymentSegment.type}</div>
                          <div className="text-xs text-gray-400">
                            ₹{hoveredPaymentSegment.amount.toLocaleString()} ({hoveredPaymentSegment.percentage}%)
                          </div>
                          <div className="text-xs text-gray-500">{hoveredPaymentSegment.count} transactions</div>
                        </div>
                      )}

                      {/* Dynamic Legend */}
                      <div className="w-full bg-[#151A24] rounded-lg p-4 border border-gray-700/50">
                        <div className="space-y-3">
                          {paymentMethods.map((method) => {
                            const Icon = method.icon;
                            return (
                              <div key={method.method} className="flex items-center justify-between px-1 py-2 hover:bg-[#0b101b] rounded transition-colors">
                                <div className="flex items-center gap-3">
                                  <Icon className="h-4 w-4" style={{ color: method.color }} />
                                  <span className="text-sm text-gray-300 font-medium">{method.method}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-sm font-semibold text-white">
                                    ₹{method.amount.toLocaleString()}
                                  </span>
                                  <div
                                    className="text-xs font-medium px-2 py-1 rounded"
                                    style={{
                                      color: method.color,
                                      backgroundColor: `${method.color}20`
                                    }}
                                  >
                                    {method.percentage}%
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                          {paymentMethods.length === 0 && (
                            <div className="text-center py-4 text-gray-500 text-sm">
                              No payment data available
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Revenue Trends */}
                  <div className="lg:col-span-7 bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6 relative overflow-hidden">
                    <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>

                    <div className="relative mb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-[#FF8A00]" />
                            Monthly Revenue Trends
                            {selectedYear && (
                              <span className="text-sm font-normal text-gray-400">- {selectedYear}</span>
                            )}
                          </h3>
                          <div className="h-0.5 w-24 bg-gradient-to-r from-[#FF8A00] to-transparent mt-2"></div>
                          {selectedYear ? (
                            <p className="text-xs text-gray-500 mt-1">
                              Showing all months for {selectedYear}
                            </p>
                          ) : (
                            <p className="text-xs text-gray-500 mt-1">
                              Showing last 6 months
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Monthly Revenue Chart */}
                    <div className="h-64 flex items-end justify-between space-x-3 px-4">
                      {(() => {
                        // Get the data to display based on selected year or show last 6 months
                        let monthsToShow = [];
                        
                        if (selectedYear) {
                          // If year is selected, show all months for that year
                          if (selectedBranch !== "all") {
                            const branchReport = paymentReports?.branchReports.find(
                              branch => branch.branchId.toString() === selectedBranch
                            );
                            monthsToShow = branchReport?.monthlySummaries.filter(summary => 
                              summary.month?.startsWith(selectedYear + '-')
                            ).sort((a, b) => (a.month || '').localeCompare(b.month || '')) || [];
                          } else {
                            monthsToShow = paymentReports?.monthlySummaries.filter(summary => 
                              summary.month?.startsWith(selectedYear + '-')
                            ).sort((a, b) => (a.month || '').localeCompare(b.month || '')) || [];
                          }
                        } else {
                          // Show last 6 months from all available data
                          if (selectedBranch !== "all") {
                            const branchReport = paymentReports?.branchReports.find(
                              branch => branch.branchId.toString() === selectedBranch
                            );
                            monthsToShow = branchReport?.monthlySummaries.slice(-6) || [];
                          } else {
                            monthsToShow = paymentReports?.monthlySummaries.slice(-6) || [];
                          }
                        }

                        // Calculate max amount for scaling
                        const maxAmount = monthsToShow.length > 0 ? 
                          Math.max(...monthsToShow.map(m => m.totalAmount)) * 1.1 : 250000;

                        return monthsToShow.map((monthData, index) => {
                          // Extract year and month from the month string (e.g., "2025-09")
                          const [year, month] = (monthData.month || '').split('-');
                          const monthName = getMonthName(month);
                          const displayText = selectedYear ? monthName : `${monthName} ${year}`;
                          
                          const collected = monthData.totalAmount - monthData.outstandingAmount;

                          return (
                            <div key={`${monthData.month}-${index}`} className="flex-1 flex flex-col items-center space-y-2">
                              <div className="text-xs text-gray-400 mb-2 text-center">
                                ₹{monthData.totalAmount > 0 ? formatNumber(monthData.totalAmount) : '0'}
                              </div>
                              <div className="w-full flex flex-col space-y-1 min-h-[180px] justify-end">
                                {monthData.totalAmount > 0 ? (
                                  <>
                                    <div
                                      className={`w-full bg-[#FF8A00] transition-all duration-700 hover:bg-[#E65C00] cursor-pointer ${
                                        monthData.outstandingAmount > 0 ? 'rounded-t-md' : 'rounded-md'
                                      }`}
                                      style={{ height: `${Math.max((collected / maxAmount) * 160, 4)}px` }}
                                      title={`Collected: ₹${collected.toLocaleString()}`}
                                    />
                                    {monthData.outstandingAmount > 0 && (
                                      <div
                                        className="w-full bg-red-400 transition-all duration-700 hover:bg-red-300 cursor-pointer"
                                        style={{ height: `${Math.max((monthData.outstandingAmount / maxAmount) * 160, 2)}px` }}
                                        title={`Outstanding: ₹${monthData.outstandingAmount.toLocaleString()}`}
                                      />
                                    )}
                                  </>
                                ) : (
                                  <div className="w-full h-2 bg-gray-700 rounded opacity-50"></div>
                                )}
                              </div>
                              <span className="text-xs text-gray-400 mt-2 font-medium text-center">{displayText}</span>
                            </div>
                          );
                        });
                      })()}
                      
                      {/* Show message when no data available */}
                      {(() => {
                        let hasData = false;
                        if (selectedYear) {
                          if (selectedBranch !== "all") {
                            const branchReport = paymentReports?.branchReports.find(
                              branch => branch.branchId.toString() === selectedBranch
                            );
                            hasData = (branchReport?.monthlySummaries.filter(summary => 
                              summary.month?.startsWith(selectedYear + '-')
                            ).length || 0) > 0;
                          } else {
                            hasData = (paymentReports?.monthlySummaries.filter(summary => 
                              summary.month?.startsWith(selectedYear + '-')
                            ).length || 0) > 0;
                          }
                        } else {
                          hasData = (paymentReports?.monthlySummaries.length || 0) > 0;
                        }
                        
                        if (!hasData) {
                          return (
                            <div className="flex-1 flex items-center justify-center h-64">
                              <div className="text-center">
                                <div className="text-gray-500 text-sm">No revenue data available</div>
                                {selectedYear && (
                                  <div className="text-gray-600 text-xs mt-1">for {selectedYear}</div>
                                )}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>

                    <div className="flex justify-center space-x-8 mt-6 pt-4 border-t border-gray-700/50">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-[#FF8A00] rounded-sm"></div>
                        <span className="text-sm text-gray-400 font-medium">Collected Revenue</span>
                      </div>
                      {(() => {
                        // Check if any of the displayed months have outstanding amounts
                        let monthsToShow = [];
                        if (selectedYear) {
                          if (selectedBranch !== "all") {
                            const branchReport = paymentReports?.branchReports.find(
                              branch => branch.branchId.toString() === selectedBranch
                            );
                            monthsToShow = branchReport?.monthlySummaries.filter(summary => 
                              summary.month?.startsWith(selectedYear + '-')
                            ) || [];
                          } else {
                            monthsToShow = paymentReports?.monthlySummaries.filter(summary => 
                              summary.month?.startsWith(selectedYear + '-')
                            ) || [];
                          }
                        } else {
                          if (selectedBranch !== "all") {
                            const branchReport = paymentReports?.branchReports.find(
                              branch => branch.branchId.toString() === selectedBranch
                            );
                            monthsToShow = branchReport?.monthlySummaries.slice(-6) || [];
                          } else {
                            monthsToShow = paymentReports?.monthlySummaries.slice(-6) || [];
                          }
                        }
                        
                        const hasOutstanding = monthsToShow.some(month => month.outstandingAmount > 0);
                        
                        if (hasOutstanding) {
                          return (
                            <div className="flex items-center space-x-2">
                              <div className="w-3 h-3 bg-red-400 rounded-sm"></div>
                              <span className="text-sm text-gray-400 font-medium">Outstanding Amount</span>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                </div>

                {/* Branch Performance & Outstanding Analytics */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Branch Performance - Show different content based on selection */}
                  <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6">
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <Users className="h-5 w-5 text-[#FF8A00]" />
                        {selectedBranch === "all" ? "Branch Performance" : "Selected Branch Details"}
                        {selectedBranch !== "all" && memberCounts?.branchCounts && (
                          <span className="text-sm font-normal text-gray-400">
                            - {memberCounts.branchCounts.find(branch => branch.branchId.toString() === selectedBranch)?.branchName}
                          </span>
                        )}
                      </h3>
                      <div className="h-0.5 w-24 bg-gradient-to-r from-[#FF8A00] to-transparent mt-2"></div>
                    </div>

                    <div className="space-y-4">
                      {selectedBranch === "all" ? (
                        // Show all branches when "all" is selected
                        <>
                          {paymentReports?.branchReports.map((branchReport, index) => {
                            // Get the appropriate month data based on selections
                            let currentMonthBranch = null;
                            
                            if (selectedYear && selectedMonth) {
                              // Use selected year and month
                              const targetMonth = `${selectedYear}-${selectedMonth}`;
                              currentMonthBranch = (branchReport.monthlySummaries || []).find(
                                summary => summary.month === targetMonth
                              );
                            } else {
                              // Use the latest available month
                              currentMonthBranch = (branchReport.monthlySummaries || []).find(
                                summary => summary.month === "2025-09"
                              ) || branchReport.monthlySummaries[branchReport.monthlySummaries.length - 1];
                            }

                            return (
                              <div key={index} className="bg-[#0b101b] rounded-lg p-4 border border-[#26364a]">
                                <div className="flex items-center justify-between mb-3">
                                  <h4 className="font-medium text-white">{branchReport.branchName}</h4>
                                  <div className="flex items-center text-[#FF8A00] text-sm">
                                    <ArrowUpRight className="h-3 w-3 mr-1" />
                                    {currentMonthBranch ? 'Active' : 'No Data'}
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-xs text-gray-400">Revenue</p>
                                    <p className="text-lg font-semibold text-[#FF8A00]">
                                      ₹{currentMonthBranch ? currentMonthBranch.totalAmount.toLocaleString() : '0'}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-gray-400">Transactions</p>
                                    <p className="text-lg font-semibold text-[#FF8A00]">
                                      {currentMonthBranch ? currentMonthBranch.totalTransactions : 0}
                                    </p>
                                  </div>
                                </div>
                                {selectedYear && selectedMonth && (
                                  <div className="mt-2 pt-2 border-t border-gray-600/30">
                                    <p className="text-xs text-gray-500">
                                      Data for {getMonthName(selectedMonth)} {selectedYear}
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          }) || []}

                          {(!paymentReports || paymentReports.branchReports.length === 0) && (
                            <div className="text-center py-8 text-gray-500">
                              No branch data available
                            </div>
                          )}
                        </>
                      ) : (
                        // Show detailed view for selected branch
                        <>
                          {(() => {
                            const selectedBranchReport = paymentReports?.branchReports.find(
                              branch => branch.branchId.toString() === selectedBranch
                            );
                            
                            if (!selectedBranchReport) {
                              return (
                                <div className="text-center py-8 text-gray-500">
                                  No data available for selected branch
                                </div>
                              );
                            }

                            // Get current month data
                            let currentMonthBranch = null;
                            if (selectedYear && selectedMonth) {
                              const targetMonth = `${selectedYear}-${selectedMonth}`;
                              currentMonthBranch = selectedBranchReport.monthlySummaries.find(
                                summary => summary.month === targetMonth
                              );
                            } else {
                              currentMonthBranch = selectedBranchReport.monthlySummaries.find(
                                summary => summary.month === "2025-09"
                              ) || selectedBranchReport.monthlySummaries[selectedBranchReport.monthlySummaries.length - 1];
                            }

                            return (
                              <>
                                {/* Current Period Summary */}
                                <div className="bg-[#0b101b] rounded-lg p-4 border border-[#26364a]">
                                  <div className="flex items-center justify-between mb-4">
                                    <h4 className="font-medium text-white">
                                      {!selectedYear || !selectedMonth ? 'Current Period' : `${getMonthName(selectedMonth)} ${selectedYear}`}
                                    </h4>
                                    <div className="flex items-center text-[#FF8A00] text-sm">
                                      <ArrowUpRight className="h-3 w-3 mr-1" />
                                      {currentMonthBranch ? 'Active' : 'No Data'}
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                    <div>
                                      <p className="text-xs text-gray-400">Revenue</p>
                                      <p className="text-xl font-bold text-[#FF8A00]">
                                        ₹{currentMonthBranch ? currentMonthBranch.totalAmount.toLocaleString() : '0'}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-400">Transactions</p>
                                      <p className="text-xl font-bold text-[#FF8A00]">
                                        {currentMonthBranch ? currentMonthBranch.totalTransactions : 0}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-400">Outstanding</p>
                                      <p className="text-xl font-bold text-red-400">
                                        ₹{currentMonthBranch ? currentMonthBranch.outstandingAmount.toLocaleString() : '0'}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-400">Collection Rate</p>
                                      <p className="text-xl font-bold text-purple-400">
                                        {currentMonthBranch && currentMonthBranch.totalAmount > 0 ? 
                                          `${(((currentMonthBranch.totalAmount - currentMonthBranch.outstandingAmount) / currentMonthBranch.totalAmount) * 100).toFixed(1)}%` : 
                                          '0%'
                                        }
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* Payment Methods Breakdown for Selected Branch */}
                                {currentMonthBranch && currentMonthBranch.totalAmount > 0 && (
                                  <div className="bg-[#0b101b] rounded-lg p-4 border border-[#26364a]">
                                    <h4 className="font-medium text-white mb-3">Payment Methods</h4>
                                    <div className="grid grid-cols-2 gap-3">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <Banknote className="h-4 w-4 text-orange-400" />
                                          <span className="text-sm text-gray-300">Cash</span>
                                        </div>
                                        <span className="text-sm font-semibold text-white">
                                          ₹{(currentMonthBranch.cashPayments?.totalAmount || 0).toLocaleString()}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <Smartphone className="h-4 w-4 text-[#FF8A00]" />
                                          <span className="text-sm text-gray-300">UPI</span>
                                        </div>
                                        <span className="text-sm font-semibold text-white">
                                          ₹{(currentMonthBranch.upiPayments?.totalAmount || 0).toLocaleString()}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <CreditCard className="h-4 w-4 text-[#FF8A00]" />
                                          <span className="text-sm text-gray-300">Card</span>
                                        </div>
                                        <span className="text-sm font-semibold text-white">
                                          ₹{(currentMonthBranch.cardPayments?.totalAmount || 0).toLocaleString()}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <CreditCard className="h-4 w-4 text-purple-400" />
                                          <span className="text-sm text-gray-300">Online</span>
                                        </div>
                                        <span className="text-sm font-semibold text-white">
                                          ₹{(currentMonthBranch.onlinePayments?.totalAmount || 0).toLocaleString()}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Recent Months Performance */}
                                <div className="bg-[#0b101b] rounded-lg p-4 border border-gray-600/50">
                                  <h4 className="font-medium text-white mb-3">Recent Performance</h4>
                                  <div className="space-y-2">
                                    {(selectedBranchReport.monthlySummaries || []).slice(-3).reverse().map((monthData, index) => {
                                      const [year, month] = (monthData.month || '').split('-');
                                      const monthName = getMonthName(month);
                                      
                                      return (
                                        <div key={index} className="flex items-center justify-between py-2 border-b border-gray-600/30 last:border-b-0">
                                          <span className="text-sm text-gray-400">{monthName} {year}</span>
                                          <div className="flex items-center gap-4">
                                            <span className="text-sm text-[#FF8A00]">
                                              ₹{monthData.totalAmount.toLocaleString()}
                                            </span>
                                            <span className="text-xs text-gray-500">
                                              {monthData.totalTransactions} txns
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </>
                            );
                          })()}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Outstanding Payments Analysis */}
                  <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6">
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-400" />
                        Outstanding Analysis
                      </h3>
                      <div className="h-0.5 w-24 bg-gradient-to-r from-red-400 to-transparent mt-2"></div>
                    </div>

                    <div className="space-y-6">
                      {/* Outstanding Summary */}
                      <div className="bg-[#0b101b] rounded-lg p-4 border border-red-500/20">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium text-red-400">Total Outstanding</h4>
                          <span className="text-2xl font-bold text-red-400">
                            ₹{currentMonthData ? currentMonthData.outstandingAmount.toLocaleString() : '0'}
                          </span>
                        </div>
                      </div>

                      {/* Collection Target */}
                      <div className="bg-[#0b101b] rounded-lg p-4 border border-gray-600/50">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-white">Collection Target</h4>
                          <span className="text-sm text-gray-400">{collectionRate.toFixed(1)}% achieved</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-3 mb-2">
                          <div
                            className="h-3 bg-gradient-to-r from-[#FF8A00] to-[#E65C00] rounded-full transition-all duration-500"
                            style={{ width: `${collectionRate}%` }}
                          ></div>
                        </div>
                        <div className="flex justify-between text-xs text-gray-400">
                          <span>
                            ₹{currentMonthData ? (currentMonthData.totalAmount - currentMonthData.outstandingAmount).toLocaleString() : '0'} collected
                          </span>
                          <span>
                            ₹{currentMonthData ? currentMonthData.totalAmount.toLocaleString() : '0'} target
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              )}
            </div>
          )}

          {reportType === "membership-reports" && (
            <div className="space-y-8 rc-membership-ux">
              {membershipLoading && (
                <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-12">
                  <div className="flex flex-col items-center justify-center">
                    <div className="animate-spin h-12 w-12 border-4 border-[#FF8A00] border-t-transparent rounded-full mb-4"></div>
                    <p className="text-gray-400">Loading membership analytics...</p>
                  </div>
                </div>
              )}

              {membershipError && membershipError === "You don't have access" && (
                <div className="bg-orange-900/20 border border-orange-500 rounded-xl p-6 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <div className="p-3 bg-orange-500/10 rounded-full">
                      <AlertTriangle className="h-8 w-8 text-[#FF8A00]" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#FF8A00] mb-2">Access Denied</h3>
                      <p className="text-[#FF8A00]">You don't have permission to view membership reports</p>
                      <p className="text-[#FF8A00]/70 text-sm mt-1">Please contact your administrator for access</p>
                    </div>
                  </div>
                </div>
              )}

              {membershipError && membershipError !== "You don't have access" && (
                <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-6">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-6 w-6 text-red-400" />
                    <div>
                      <h3 className="text-red-400 font-semibold">Error Loading Membership Data</h3>
                      <p className="text-red-300 text-sm mt-1">{membershipError}</p>
                    </div>
                  </div>
                  <button
                    onClick={fetchMembershipData}
                    className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!membershipLoading && !membershipError && (
                <>



                  {/* Key Metrics Cards */}
                  <div className="rc-membership-key-metrics grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Total Members</p>
                          <p className="text-2xl font-bold text-[#FF8A00] mt-1">
                            {(() => {
                              let filteredData = membershipData?.subscriptionAnalytics || [];
                              const uniqueBranches = Array.from(new Set(filteredData.map((sub: SubscriptionAnalytic) => sub.branchName)));
                              
                              // If "All Branches" is selected but only one branch exists, show that branch's data
                              if (selectedMembershipBranch === "all" && uniqueBranches.length === 1) {
                                filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.branchName === uniqueBranches[0]);
                              } else if (selectedMembershipBranch !== "all") {
                                filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.branchName === selectedMembershipBranch);
                              }
                              
                              if (selectedPlan !== "all") {
                                filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.planType === selectedPlan);
                              }
                              return filteredData.reduce((sum: number, sub: SubscriptionAnalytic) => sum + sub.memberCount, 0);
                            })()}
                          </p>
                          <div className="flex items-center mt-2">
                            <Users className="h-3 w-3 text-[#FF8A00] mr-1" />
                            <p className="text-xs text-[#FF8A00] font-medium">
                              {selectedMembershipBranch === "all" && selectedPlan === "all" ? "Across all branches" : "Filtered results"}
                            </p>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <Users className="h-7 w-7 text-[#FF8A00]" />
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Total Revenue</p>
                          <p className="text-2xl font-bold text-[#FF8A00] mt-1">
                            ₹{(() => {
                              let filteredData = membershipData?.subscriptionAnalytics || [];
                              const uniqueBranches = Array.from(new Set(filteredData.map((sub: SubscriptionAnalytic) => sub.branchName)));
                              
                              // If "All Branches" is selected but only one branch exists, show that branch's data
                              if (selectedMembershipBranch === "all" && uniqueBranches.length === 1) {
                                filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.branchName === uniqueBranches[0]);
                              } else if (selectedMembershipBranch !== "all") {
                                filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.branchName === selectedMembershipBranch);
                              }
                              
                              if (selectedPlan !== "all") {
                                filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.planType === selectedPlan);
                              }
                              return formatNumber(filteredData.reduce((sum: number, sub: SubscriptionAnalytic) => sum + sub.totalRevenue, 0));
                            })()}
                          </p>
                          <div className="flex items-center mt-2">
                            <IndianRupee className="h-3 w-3 text-[#FF8A00] mr-1" />
                            <p className="text-xs text-gray-300 font-medium">
                              {selectedMembershipBranch === "all" && selectedPlan === "all" ? "From subscriptions" : "Filtered revenue"}
                            </p>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <IndianRupee className="h-7 w-7 text-[#FF8A00]" />
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Expiring Soon</p>
                          <p className="text-2xl font-bold text-orange-400 mt-1">
                            {membershipData?.membersExpiringThisMonth || 0}
                          </p>
                          <div className="flex items-center mt-2">
                            <AlertTriangle className="h-3 w-3 text-orange-400 mr-1" />
                            <p className="text-xs text-orange-300 font-medium">This month</p>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <AlertTriangle className="h-7 w-7 text-orange-400" />
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="relative flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">Upcoming Renewals</p>
                          <p className="text-2xl font-bold text-purple-400 mt-1">
                            {membershipData?.upcomingSubscriptions?.length || 0}
                          </p>
                          <div className="flex items-center mt-2">
                            <Calendar className="h-3 w-3 text-purple-400 mr-1" />
                            <p className="text-xs text-purple-300 font-medium">Scheduled</p>
                          </div>
                        </div>
                        <div className="rc-icon-tile p-2 rounded-xl">
                          <Calendar className="h-7 w-7 text-purple-400" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subscription Analytics Cards */}
                  <div className="space-y-6">
                    <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] p-6">
                      <div className="flex items-center justify-between mb-8">
                        <div>
                          <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                            <Target className="h-5 w-5 text-[#FF8A00]" />
                            Subscription Analytics
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <p className="text-gray-400 text-sm">Plan metrics across all branches</p>
                            {(selectedMembershipBranch !== "all" || selectedPlan !== "all") && (
                              <div className="flex items-center gap-2">
                                {selectedMembershipBranch !== "all" && (
                                  <span className="px-2 py-1 bg-[#FF8A00]/20 text-[#FF8A00] text-xs rounded-full">
                                    Branch: {selectedMembershipBranch}
                                  </span>
                                )}
                                {selectedPlan !== "all" && (
                                  <span className="px-2 py-1 bg-[#FF8A00]/20 text-[#FF8A00] text-xs rounded-full">
                                    Plan: {selectedPlan}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-3">
                          {/* Branch Dropdown for Membership - Hidden when only one branch */}
                          {(() => {
                            const uniqueBranches = Array.from(new Set(membershipData?.subscriptionAnalytics?.map((sub: SubscriptionAnalytic) => sub.branchName) || []));
                            // Only show dropdown if there are multiple branches
                            if (uniqueBranches.length > 1) {
                              return (
                                <select
                                  value={selectedMembershipBranch}
                                  onChange={(e) => setSelectedBranch(e.target.value)}
                                  className="px-4 py-2 bg-[#0b101b] text-white border border-gray-700 rounded-lg text-sm hover:border-[#087BEB] transition-colors focus:ring-2 focus:ring-[#FF8A00] focus:border-transparent"
                                >
                                  <option value="all">All Branches</option>
                                  {uniqueBranches.map((branch: string) => (
                                    <option key={branch} value={branch}>{branch}</option>
                                  ))}
                                </select>
                              );
                            }
                            return null; // Don't render dropdown when only one branch
                          })()}

                          {/* Plan Dropdown for Membership */}
                          <select
                            value={selectedPlan}
                            onChange={(e) => setSelectedPlan(e.target.value)}
                            className="px-4 py-2 bg-[#0b101b] text-white border border-gray-700 rounded-lg text-sm hover:border-[#087BEB] transition-colors focus:ring-2 focus:ring-[#FF8A00] focus:border-transparent"
                          >
                            <option value="all">All Plans</option>
                            {Array.from(new Set(membershipData?.subscriptionAnalytics?.map((sub: SubscriptionAnalytic) => sub.planType) || [])).map((plan: string) => (
                              <option key={plan} value={plan}>{plan}</option>
                            ))}
                          </select>

                          {/* Clear Filters Button */}
                          {(selectedMembershipBranch !== "all" || selectedPlan !== "all") && (
                            <button
                              onClick={() => {
                                setSelectedBranch("all");
                                setSelectedPlan("all");
                              }}
                              className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-600/30 rounded-lg text-sm transition-colors duration-200 flex items-center gap-2"
                            >
                              <RefreshCw className="h-4 w-4" />
                              Clear Filters
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Summary Statistics */}
                      <div className="rc-membership-summary-grid grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                        {(() => {
                          // Filter data for summary statistics
                          let filteredData = membershipData?.subscriptionAnalytics || [];
                          const uniqueBranches = Array.from(new Set(filteredData.map((sub: SubscriptionAnalytic) => sub.branchName)));

                          // If "All Branches" is selected but only one branch exists, show that branch's data
                          if (selectedMembershipBranch === "all" && uniqueBranches.length === 1) {
                            filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.branchName === uniqueBranches[0]);
                          } else if (selectedMembershipBranch !== "all") {
                            filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.branchName === selectedMembershipBranch);
                          }

                          if (selectedPlan !== "all") {
                            filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.planType === selectedPlan);
                          }

                          const totalMembers = filteredData.reduce((sum: number, sub: SubscriptionAnalytic) => sum + sub.memberCount, 0);
                          const totalRevenue = filteredData.reduce((sum: number, sub: SubscriptionAnalytic) => sum + sub.totalRevenue, 0);

                          return (
                            <>
                              <div className="bg-[#111722] border border-[#26364a] rounded-lg p-4">
                                <div className="flex items-center space-x-2 mb-2">
                                  <Target className="h-4 w-4 text-[#FF8A00]" />
                                  <span className="text-xs text-[#FF8A00] uppercase tracking-wide font-medium">
                                    {selectedMembershipBranch === "all" && selectedPlan === "all" ? 
                                      (uniqueBranches.length === 1 ? `${uniqueBranches[0]} Plans` : "Total Plans") : 
                                      "Filtered Plans"
                                    }
                                  </span>
                                </div>
                                <div className="text-2xl font-bold text-white">
                                  {filteredData.length}
                                </div>
                              </div>

                              <div className="bg-[#111722] border border-[#26364a] rounded-lg p-4">
                                <div className="flex items-center space-x-2 mb-2">
                                  <Users className="h-4 w-4 text-[#FF8A00]" />
                                  <span className="text-xs text-[#FF8A00] uppercase tracking-wide font-medium">Active Members</span>
                                </div>
                                <div className="text-2xl font-bold text-white">
                                  {totalMembers}
                                </div>
                              </div>

                              <div className="bg-[#111722] border border-[#26364a] rounded-lg p-4">
                                <div className="flex items-center space-x-2 mb-2">
                                  <IndianRupee className="h-4 w-4 text-[#FF8A00]" />
                                  <span className="text-xs text-[#FF8A00] uppercase tracking-wide font-medium">Total Revenue</span>
                                </div>
                                <div className="text-2xl font-bold text-white">
                                  ₹{formatNumber(totalRevenue)}
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </div>

                      {/* Analytics Cards Grid */}
                      <div className="rc-membership-plan-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {(() => {
                          // Filter subscription analytics based on selected branch and plan
                          let filteredData = membershipData?.subscriptionAnalytics || [];
                          const uniqueBranches = Array.from(new Set(filteredData.map((sub: SubscriptionAnalytic) => sub.branchName)));

                          // If "All Branches" is selected but only one branch exists, show that branch's data
                          if (selectedMembershipBranch === "all" && uniqueBranches.length === 1) {
                            filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.branchName === uniqueBranches[0]);
                          } else if (selectedMembershipBranch !== "all") {
                            filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.branchName === selectedMembershipBranch);
                          }

                          if (selectedPlan !== "all") {
                            filteredData = filteredData.filter((sub: SubscriptionAnalytic) => sub.planType === selectedPlan);
                          }

                          return filteredData;
                        })()?.map((subscription: SubscriptionAnalytic) => {

                          return (
                            <div
                              key={subscription.subscriptionId}
                              className="bg-[#111722] rounded-xl border border-[#26364a] p-6 hover:border-[#087BEB]/50 hover:shadow-lg hover:shadow-[#087BEB]/10 transition-all duration-300 group"
                            >
                              {/* Plan Header */}
                              <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center space-x-3">
                                  <div className={`w-4 h-4 rounded-full flex-shrink-0 ${subscription.planType === 'Monthly' ? 'bg-gradient-to-r from-green-400 to-green-500' :
                                      subscription.planType === 'Quarterly' ? 'bg-gradient-to-r from-[#FF8A00] to-[#E65C00]' :
                                        subscription.planType === 'Half-Yearly' ? 'bg-gradient-to-r from-orange-400 to-orange-500' :
                                          'bg-gradient-to-r from-purple-400 to-purple-500'
                                    } shadow-lg`}></div>
                                  <div>
                                    <h4 className="text-lg font-semibold text-white group-hover:text-[#FF8A00] transition-colors">
                                      {subscription.planType}
                                    </h4>
                                    <p className="text-sm text-gray-400">{subscription.branchName}</p>
                                  </div>
                                </div>
                                <div className={`px-3 py-1 rounded-full text-xs font-medium ${subscription.memberCount > 0
                                    ? 'bg-[#FF8A00]/20 text-[#FF8A00]'
                                    : 'bg-gray-600/20 text-gray-400'
                                  }`}>
                                  {subscription.memberCount > 0 ? 'Active' : 'Inactive'}
                                </div>
                              </div>

                              {/* Metrics Grid */}
                              <div className="grid grid-cols-2 gap-4 mb-4">
                                {/* Members Count */}
                                <div className="bg-[#1A1F25] rounded-lg p-3 border border-gray-700/30">
                                  <div className="flex items-center space-x-2 mb-1">
                                    <Users className="h-4 w-4 text-[#FF8A00]" />
                                    <span className="text-xs text-gray-400 uppercase tracking-wide">Members</span>
                                  </div>
                                  <div className="text-xl font-bold text-white">{subscription.memberCount}</div>
                                </div>

                                {/* Plan Price */}
                                <div className="bg-[#1A1F25] rounded-lg p-3 border border-gray-700/30">
                                  <div className="flex items-center space-x-2 mb-1">
                                    <CreditCard className="h-4 w-4 text-purple-400" />
                                    <span className="text-xs text-gray-400 uppercase tracking-wide">Price</span>
                                  </div>
                                  <div className="text-xl font-bold text-white">₹{formatNumber(subscription.subscriptionPrice)}</div>
                                </div>
                              </div>

                              {/* Revenue Section */}
                              <div className="bg-[#1A1F25] rounded-lg p-4 border border-gray-700/30 mb-4">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center space-x-2">
                                    <IndianRupee className="h-4 w-4 text-[#FF8A00]" />
                                    <span className="text-sm text-gray-400">Total Revenue</span>
                                  </div>
                                  <span className="text-lg font-bold text-[#FF8A00]">₹{formatNumber(subscription.totalRevenue)}</span>
                                </div>
                              </div>
                            </div>
                          );
                        }) || (
                            <div className="col-span-full bg-[#0b101b] rounded-xl p-8 text-center">
                              <div className="text-gray-400 text-lg mb-2">No subscription data available</div>
                              <p className="text-gray-500 text-sm">Please check back later or contact your administrator.</p>
                            </div>
                          )}
                      </div>
                    </div>
                  </div>

                  {/* Expiring Members and Upcoming Subscriptions */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Expiring Members */}
                    <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] overflow-hidden">
                      <div className="p-6 border-b border-gray-700/40">
                        <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                          <AlertTriangle className="h-5 w-5 text-orange-400" />
                          Members Expiring This Month
                        </h3>
                        <p className="text-gray-400 text-sm mt-1">Members requiring renewal attention</p>
                      </div>
                      <div className="p-6">
                        {membershipData?.expiringMembers && membershipData.expiringMembers.length > 0 ? (
                          <div className="space-y-4">
                            {membershipData.expiringMembers.map((member) => (
                              <div key={member.memberId} className="p-4 bg-[#0b101b] rounded-lg border border-orange-400/20 hover:border-orange-400/40 transition-colors duration-200">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-orange-400/20 rounded-full flex items-center justify-center">
                                      <Users className="h-5 w-5 text-orange-400" />
                                    </div>
                                    <div>
                                      <h4 className="text-white font-semibold">{member.memberName}</h4>
                                      <p className="text-gray-400 text-sm">{member.phone}</p>
                                      <p className="text-orange-400 text-xs font-medium">{member.planType} Plan</p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-orange-400 font-semibold">{member.daysUntilExpiry} days</div>
                                    <div className="text-xs text-gray-400">
                                      Expires: {new Date(member.planExpiry).toLocaleDateString()}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <AlertTriangle className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                            <p className="text-gray-400">No members expiring this month</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Upcoming Subscriptions */}
                    <div className="bg-[#0b101b] rounded-xl shadow-xl border border-[#26364a] overflow-hidden">
                      <div className="p-6 border-b border-gray-700/40">
                        <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                          <Calendar className="h-5 w-5 text-purple-400" />
                          Upcoming Subscriptions
                        </h3>
                        <p className="text-gray-400 text-sm mt-1">Future scheduled memberships</p>
                      </div>
                      <div className="p-6">
                        {membershipData?.upcomingSubscriptions && membershipData.upcomingSubscriptions.length > 0 ? (
                          <div className="space-y-4">
                            {membershipData.upcomingSubscriptions.map((subscription) => (
                              <div key={subscription.upcomingSubscriptionId} className="p-4 bg-[#0b101b] rounded-lg border border-purple-400/20 hover:border-purple-400/40 transition-colors duration-200">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-purple-400/20 rounded-full flex items-center justify-center">
                                      <Calendar className="h-5 w-5 text-purple-400" />
                                    </div>
                                    <div>
                                      <h4 className="text-white font-semibold">{subscription.memberName}</h4>
                                      <p className="text-gray-400 text-sm">{subscription.phone}</p>
                                      <p className="text-purple-400 text-xs font-medium">{subscription.planType} Plan</p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-purple-400 font-semibold">{subscription.branchName}</div>
                                    <div className="text-xs text-gray-400">
                                      Starts: {new Date(subscription.startDate).toLocaleDateString()}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <Calendar className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                            <p className="text-gray-400">No upcoming subscriptions scheduled</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;
