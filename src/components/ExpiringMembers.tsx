import React, { useState, useEffect } from 'react';
import { AlertTriangle, Calendar, MapPin, Search, UserCheck, ChevronLeft, ChevronRight, Edit2, Save, X, History } from 'lucide-react';
import { buildApiUrl, getAuthToken } from '../config';
import Toast from './ui/Toast';

interface FollowUpRecord {
    id: number;
    followedUpDate: string;
    notes: string | null;
    createdAt: string;
}

interface ExpiringMember {
    userId: number;
    memberName: string;
    phone: string;
    email: string | null;
    gender: string;
    expiryDate: string;
    planName: string;
    branchName: string;
    followUpHistory: FollowUpRecord[];
}

interface ExpiringMembersResponse {
    statusCode: number;
    message: string;
    members: ExpiringMember[];
}

interface ExpiringMembersProps {
    selectedBranch: string;
}

const ExpiringMembers: React.FC<ExpiringMembersProps> = ({ selectedBranch }) => {
    const [expiringMembers, setExpiringMembers] = useState<ExpiringMember[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const [filterType, setFilterType] = useState<'all' | 'today' | 'tomorrow' | 'week' | 'expired'>('all');
    const [followUpFilter, setFollowUpFilter] = useState<'all' | 'today' | 'week'>('all');
    const membersPerPage = 8;
    
    // Follow-up modal states
    const [editingUserId, setEditingUserId] = useState<number | null>(null);
    const [followedUpDate, setFollowedUpDate] = useState('');
    const [notes, setNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    // Toast states
    const [toastVisible, setToastVisible] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');
    
    // History modal states
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [selectedHistory, setSelectedHistory] = useState<FollowUpRecord[]>([]);
    const [selectedMemberName, setSelectedMemberName] = useState('');

    const fetchExpiringMembers = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const token = getAuthToken();
            const response = await fetch(buildApiUrl('/api/members/expiring-this-month'), {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data: ExpiringMembersResponse = await response.json();

            if (response.ok && data.statusCode === 200) {
                setExpiringMembers(data.members);
            } else {
                setError(data.message || 'Failed to fetch expiring members');
            }
        } catch (err) {
            setError('An error occurred while fetching data');
            console.error('Error fetching expiring members:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchExpiringMembers();
    }, [selectedBranch]); // Refetch when branch changes

    // Reset pagination when search or filters change
    useEffect(() => {
        setCurrentPage(0);
    }, [searchQuery, selectedBranch, filterType, followUpFilter]);

    const calculateDaysRemaining = (expiryDate: string): number => {
        const expiry = new Date(expiryDate);
        const today = new Date();
        const diffTime = expiry.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    const getDaysRemainingColor = (days: number): string => {
        if (days < 0) return 'text-red-400 bg-red-500/10';
        if (days === 0) return 'text-orange-400 bg-orange-500/10';
        if (days <= 3) return 'text-yellow-400 bg-yellow-500/10';
        if (days <= 7) return 'text-[#D4AF37] bg-[#D4AF37]/20';
        return 'text-green-400 bg-green-500/10';
    };

    const getDaysRemainingText = (days: number): string => {
        if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} ago`;
        if (days === 0) return 'Expires Today';
        if (days === 1) return 'Expires Tomorrow';
        return `${days} days left`;
    };

    const handleUpdateClick = (userId: number) => {
        setEditingUserId(userId);
        setFollowedUpDate('');
        setNotes('');
    };

    const handleCancelEdit = () => {
        setEditingUserId(null);
        setFollowedUpDate('');
        setNotes('');
    };

    const handleSaveFollowUp = async (userId: number) => {
        if (!followedUpDate) {
            setToastMessage('Please select a follow-up date');
            setToastType('error');
            setToastVisible(true);
            return;
        }

        setIsSaving(true);
        try {
            const token = getAuthToken();
            // Convert date to datetime format for backend
            const followedUpDateTime = followedUpDate ? `${followedUpDate}T00:00:00` : null;
            const response = await fetch(buildApiUrl('/api/expired-people-history/record-followup'), {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: userId,
                    followedUpDate: followedUpDateTime,
                    notes: notes || null
                })
            });

            const data = await response.json();

            if (response.ok) {
                setToastMessage(data.message || 'Successfully recorded follow-up');
                setToastType('success');
                setToastVisible(true);
                handleCancelEdit();
                // Refresh the table data
                await fetchExpiringMembers();
            } else {
                setToastMessage(data.message || 'Failed to record follow-up');
                setToastType('error');
                setToastVisible(true);
            }
        } catch (err) {
            console.error('Error recording follow-up:', err);
            setToastMessage('An error occurred while recording follow-up');
            setToastType('error');
            setToastVisible(true);
        } finally {
            setIsSaving(false);
        }
    };

    const formatDate = (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const getLatestFollowUpDate = (member: ExpiringMember): Date | null => {
        if (!member.followUpHistory || member.followUpHistory.length === 0) {
            return null;
        }
        // Sort by followedUpDate to get the most recent follow-up
        const latest = [...member.followUpHistory].sort((a, b) => 
            new Date(b.followedUpDate).getTime() - new Date(a.followedUpDate).getTime()
        )[0];
        
        const date = new Date(latest.followedUpDate);
        // Strip time component
        date.setHours(0, 0, 0, 0);
        return date;
    };

    const wasFollowedUpToday = (member: ExpiringMember): boolean => {
        const latestDate = getLatestFollowUpDate(member);
        if (!latestDate) return false;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        return latestDate.getTime() === today.getTime();
    };

    const wasFollowedUpThisWeek = (member: ExpiringMember): boolean => {
        const latestDate = getLatestFollowUpDate(member);
        if (!latestDate) return false;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Calculate start of week (7 days ago)
        const startOfWeek = new Date();
        startOfWeek.setHours(0, 0, 0, 0);
        startOfWeek.setDate(startOfWeek.getDate() - 6); // Last 7 days including today
        
        // Calculate end of week (7 days from now)
        const endOfWeek = new Date();
        endOfWeek.setHours(0, 0, 0, 0);
        endOfWeek.setDate(endOfWeek.getDate() + 6); // Next 7 days including today
        
        // Check if follow-up date is within the range (past 7 days to next 7 days)
        return latestDate.getTime() >= startOfWeek.getTime() && latestDate.getTime() <= endOfWeek.getTime();
    };

    // Filter members by selected branch, search query, and filter type
    const filteredMembers = expiringMembers.filter(member => {
        const matchesBranch = selectedBranch === 'All Branches' || member.branchName === selectedBranch;
        const matchesSearch =
            member.memberName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            member.phone.includes(searchQuery) ||
            (member.email && member.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
            member.planName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            member.branchName.toLowerCase().includes(searchQuery.toLowerCase());

        let matchesFilter = true;
        const daysRemaining = calculateDaysRemaining(member.expiryDate);

        if (filterType === 'today') {
            matchesFilter = daysRemaining === 0;
        } else if (filterType === 'tomorrow') {
            matchesFilter = daysRemaining === 1;
        } else if (filterType === 'week') {
            // "Expiring This Week" logic: next 7 days (0 to 6 days remaining)
            matchesFilter = daysRemaining >= 0 && daysRemaining < 7;
        } else if (filterType === 'expired') {
            matchesFilter = daysRemaining < 0;
        }
        // 'all' includes everyone in the fetched list (which is expiring this month)

        // Apply follow-up filter
        let matchesFollowUpFilter = true;
        if (followUpFilter === 'today') {
            matchesFollowUpFilter = wasFollowedUpToday(member);
        } else if (followUpFilter === 'week') {
            matchesFollowUpFilter = wasFollowedUpThisWeek(member);
        }

        return matchesBranch && matchesSearch && matchesFilter && matchesFollowUpFilter;
    });

    // Sort members based on filter type
    const sortedMembers = [...filteredMembers].sort((a, b) => {
        // If showing only expired members, sort by expiry date descending (most recent expiry first)
        if (filterType === 'expired') {
            // Parse dates and compare - descending order means latest date first
            return new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime();
        }

        const daysA = calculateDaysRemaining(a.expiryDate);
        const daysB = calculateDaysRemaining(b.expiryDate);

        // Both are active (not expired)
        if (daysA >= 0 && daysB >= 0) {
            return daysA - daysB; // Ascending: 0, 1, 2, 3...
        }

        // Both are expired (for mixed views)
        if (daysA < 0 && daysB < 0) {
            return new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime();
        }

        // One is active, one is expired - active comes first
        return daysA >= 0 ? -1 : 1;
    });

    // Pagination Logic
    const totalPages = Math.ceil(sortedMembers.length / membersPerPage);
    const paginatedMembers = sortedMembers.slice(
        currentPage * membersPerPage,
        (currentPage + 1) * membersPerPage
    );

    // Calculate stats for top cards (based on ALL expiring members in this month, regardless of search/filter)
    // IMPORTANT: Stats should reflect the branch selection but not the current 'filterType' selection itself (to act as buttons)
    // However, they should probably reflect search query? Usually dashboard stats are static summaries. 
    // Let's filter by branch first to calculate accurate stats for the current context.
    const branchFilteredMembers = expiringMembers.filter(member =>
        selectedBranch === 'All Branches' || member.branchName === selectedBranch
    );

    const stats = {
        today: branchFilteredMembers.filter(m => calculateDaysRemaining(m.expiryDate) === 0).length,
        tomorrow: branchFilteredMembers.filter(m => calculateDaysRemaining(m.expiryDate) === 1).length,
        week: branchFilteredMembers.filter(m => {
            const days = calculateDaysRemaining(m.expiryDate);
            return days >= 0 && days < 7;
        }).length,
        month: branchFilteredMembers.length, // Since API returns "expiring this month"
        expired: branchFilteredMembers.filter(m => calculateDaysRemaining(m.expiryDate) < 0).length,
        followedUpToday: branchFilteredMembers.filter(m => wasFollowedUpToday(m)).length,
        followedUpThisWeek: branchFilteredMembers.filter(m => wasFollowedUpThisWeek(m)).length
    };

    return (
        <div className="flex flex-col h-full space-y-6">
            {/* Top Stats Cards - Clickable for filtering */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 flex-shrink-0">
                <div
                    onClick={() => setFilterType(filterType === 'expired' ? 'all' : 'expired')}
                    className={`bg-[#1a1a1a] rounded-xl p-4 border cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        filterType === 'expired' ? 'bg-[#D4AF37]/20 border-[#D4AF37]' : 'border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
                    }`}
                >
                    <div className="flex flex-col items-center justify-center text-center">
                        <p className="text-gray-400 text-xs font-bold uppercase mb-1">Expired Members</p>
                        <p className={`text-3xl font-bold ${filterType === 'expired' ? 'text-[#D4AF37]' : 'text-[#D4AF37]'}`}>{stats.expired}</p>
                    </div>
                </div>

                <div
                    onClick={() => setFilterType(filterType === 'today' ? 'all' : 'today')}
                    className={`bg-[#1a1a1a] rounded-xl p-4 border cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        filterType === 'today' ? 'bg-[#D4AF37]/20 border-[#D4AF37]' : 'border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
                    }`}
                >
                    <div className="flex flex-col items-center justify-center text-center">
                        <p className="text-gray-400 text-xs font-bold uppercase mb-1">Expiring Today</p>
                        <p className={`text-3xl font-bold ${filterType === 'today' ? 'text-[#D4AF37]' : 'text-[#D4AF37]'}`}>{stats.today}</p>
                    </div>
                </div>

                <div
                    onClick={() => setFilterType(filterType === 'tomorrow' ? 'all' : 'tomorrow')}
                    className={`bg-[#1a1a1a] rounded-xl p-4 border cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        filterType === 'tomorrow' ? 'bg-[#D4AF37]/20 border-[#D4AF37]' : 'border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
                    }`}
                >
                    <div className="flex flex-col items-center justify-center text-center">
                        <p className="text-gray-400 text-xs font-bold uppercase mb-1">Expiring Tomorrow</p>
                        <p className={`text-3xl font-bold ${filterType === 'tomorrow' ? 'text-[#D4AF37]' : 'text-[#D4AF37]'}`}>{stats.tomorrow}</p>
                    </div>
                </div>

                <div
                    onClick={() => setFilterType(filterType === 'week' ? 'all' : 'week')}
                    className={`bg-[#1a1a1a] rounded-xl p-4 border cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        filterType === 'week' ? 'bg-[#D4AF37]/20 border-[#D4AF37]' : 'border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
                    }`}
                >
                    <div className="flex flex-col items-center justify-center text-center">
                        <p className="text-gray-400 text-xs font-bold uppercase mb-1">Expiring This Week</p>
                        <p className={`text-3xl font-bold ${filterType === 'week' ? 'text-[#D4AF37]' : 'text-[#D4AF37]'}`}>{stats.week}</p>
                    </div>
                </div>

                <div
                    onClick={() => setFilterType('all')}
                    className={`bg-[#1a1a1a] rounded-xl p-4 border cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        filterType === 'all' ? 'bg-[#D4AF37]/20 border-[#D4AF37]' : 'border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
                    }`}
                >
                    <div className="flex flex-col items-center justify-center text-center">
                        <p className="text-gray-400 text-xs font-bold uppercase mb-1">Expiring This Month</p>
                        <p className={`text-3xl font-bold ${filterType === 'all' ? 'text-[#D4AF37]' : 'text-[#D4AF37]'}`}>{stats.month}</p>
                    </div>
                </div>
            </div>

            {/* Follow-up Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-shrink-0">
                <div
                    onClick={() => setFollowUpFilter(followUpFilter === 'today' ? 'all' : 'today')}
                    className={`bg-[#1a1a1a] rounded-xl p-4 border cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        followUpFilter === 'today' ? 'bg-[#D4AF37]/20 border-[#D4AF37]' : 'border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
                    }`}
                >
                    <div className="flex flex-col items-center justify-center text-center">
                        <p className="text-gray-400 text-xs font-bold uppercase mb-1">Followed Up Today</p>
                        <p className={`text-3xl font-bold ${followUpFilter === 'today' ? 'text-[#D4AF37]' : 'text-[#D4AF37]'}`}>{stats.followedUpToday}</p>
                    </div>
                </div>

                <div
                    onClick={() => setFollowUpFilter(followUpFilter === 'week' ? 'all' : 'week')}
                    className={`bg-[#1a1a1a] rounded-xl p-4 border cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        followUpFilter === 'week' ? 'bg-[#D4AF37]/20 border-[#D4AF37]' : 'border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
                    }`}
                >
                    <div className="flex flex-col items-center justify-center text-center">
                        <p className="text-gray-400 text-xs font-bold uppercase mb-1">Followed Up This Week</p>
                        <p className={`text-3xl font-bold ${followUpFilter === 'week' ? 'text-[#D4AF37]' : 'text-[#D4AF37]'}`}>{stats.followedUpThisWeek}</p>
                    </div>
                </div>
            </div>

            {/* Search Bar */}
            <div className="flex-shrink-0">
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search by name, plan, or branch..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-[#1a1a1a] text-white py-3 pl-10 pr-4 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D4AF37] border border-[#D4AF37] border-opacity-20"
                    />
                    <Search className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto bg-[#1a1a1a] rounded-xl border border-[#D4AF37] border-opacity-20 flex flex-col">
                <div className="flex-1 overflow-auto">
                    <table className="w-full">
                        <thead className="sticky top-0 bg-[#111827] z-10">
                            <tr className="border-b border-gray-700">
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Name</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Phone</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Email</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Gender</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Branch</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Plan</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Expiry Date</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Status</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Followed Up Date</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Notes</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">History</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={12} className="py-12 text-center text-gray-400">
                                        <div className="flex items-center justify-center space-x-2">
                                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-orange-500"></div>
                                            <span>Loading members...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={12} className="py-12 text-center text-red-400">
                                        <div className="flex flex-col items-center">
                                            <AlertTriangle className="h-6 w-6 mb-2" />
                                            <span>{error}</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : paginatedMembers.length === 0 ? (
                                <tr>
                                    <td colSpan={12} className="py-12 text-center text-gray-400">
                                        <div className="flex flex-col items-center">
                                            <UserCheck className="h-8 w-8 mb-2 text-green-500" />
                                            <span>No expiring members match the selected filter</span>
                                            {(searchQuery || filterType !== 'all') && <span className="text-sm mt-1 text-gray-500">Try adjusting your search or filters</span>}
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                paginatedMembers.map((member) => {
                                    const daysRemaining = calculateDaysRemaining(member.expiryDate);
                                    
                                    // Get the latest follow-up record by createdAt (most recently created)
                                    const latestFollowUp = member.followUpHistory && member.followUpHistory.length > 0 
                                        ? [...member.followUpHistory].sort((a, b) => 
                                            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                                        )[0]
                                        : null;
                                    
                                    return (
                                        <tr
                                            key={member.userId}
                                            className="border-b border-gray-700 hover:bg-gray-700/30 transition-colors"
                                        >
                                            <td className="py-4 px-6 text-white font-medium">{member.memberName}</td>
                                            <td className="py-4 px-6 text-gray-300">{member.phone}</td>
                                            <td className="py-4 px-6 text-gray-300">{member.email || '-'}</td>
                                            <td className="py-4 px-6 text-gray-300">{member.gender}</td>
                                            <td className="py-4 px-6 text-gray-300">
                                                <div className="flex items-center gap-2">
                                                    <MapPin className="h-3 w-3 text-gray-500" />
                                                    {member.branchName}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-gray-300">
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="h-3 w-3 text-gray-500" />
                                                    {member.planName}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-gray-300">
                                                <div className="text-sm">
                                                    {formatDate(member.expiryDate)}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getDaysRemainingColor(daysRemaining)}`}>
                                                    {getDaysRemainingText(daysRemaining)}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 text-gray-300">
                                                {latestFollowUp ? (
                                                    <div className="text-sm">
                                                        {formatDate(latestFollowUp.followedUpDate)}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-500 text-sm">-</span>
                                                )}
                                            </td>
                                            <td className="py-4 px-6 text-gray-300">
                                                {latestFollowUp && latestFollowUp.notes ? (
                                                    <div className="text-sm max-w-xs truncate" title={latestFollowUp.notes}>
                                                        {latestFollowUp.notes}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-500 text-sm">-</span>
                                                )}
                                            </td>
                                            <td className="py-4 px-6 whitespace-nowrap">
                                                <button
                                                    onClick={() => {
                                                        setSelectedHistory(member.followUpHistory || []);
                                                        setSelectedMemberName(member.memberName);
                                                        setHistoryModalOpen(true);
                                                    }}
                                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
                                                        member.followUpHistory && member.followUpHistory.length > 0
                                                            ? 'bg-[#D4AF37] hover:bg-[#B8860B] text-black'
                                                            : 'bg-[#111827] text-gray-400'
                                                    }`}
                                                    title={member.followUpHistory && member.followUpHistory.length > 0 ? `${member.followUpHistory.length} follow-up record(s)` : 'No history'}
                                                >
                                                    <History className="h-4 w-4" />
                                                    {member.followUpHistory && member.followUpHistory.length > 0 ? member.followUpHistory.length : '0'}
                                                </button>
                                            </td>
                                            <td className="py-4 px-6 whitespace-nowrap">
                                                <button
                                                    onClick={() => handleUpdateClick(member.userId)}
                                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors bg-[#D4AF37] hover:bg-[#B8860B] text-black"
                                                    title="Record follow-up"
                                                >
                                                    <Edit2 className="h-4 w-4" />
                                                    Update
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {!isLoading && !error && sortedMembers.length > 0 && (
                    <div className="p-4 border-t border-[#D4AF37] border-opacity-20 bg-[#111827] flex items-center justify-between">
                        <div className="text-sm text-gray-400">
                            Showing {currentPage * membersPerPage + 1} to {Math.min((currentPage + 1) * membersPerPage, sortedMembers.length)} of {sortedMembers.length} members
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                                disabled={currentPage === 0}
                                className="p-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-white rounded-lg transition-colors"
                            >
                                <ChevronLeft className="h-5 w-5" />
                            </button>
                            <span className="text-gray-300 text-sm font-medium px-2">
                                Page {currentPage + 1} of {totalPages || 1}
                            </span>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
                                disabled={currentPage >= totalPages - 1}
                                className="p-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-white rounded-lg transition-colors"
                            >
                                <ChevronRight className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Follow-up Modal */}
            {editingUserId !== null && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-[#1f2933] rounded-xl shadow-2xl border border-gray-700 w-full max-w-md mx-4">
                        <div className="p-6 border-b border-gray-700">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-semibold text-white">Record Follow-up</h3>
                                <button
                                    onClick={handleCancelEdit}
                                    className="text-gray-400 hover:text-white transition-colors"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                        
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Follow-up Date <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    value={followedUpDate}
                                    onChange={(e) => setFollowedUpDate(e.target.value)}
                                    className="w-full bg-[#1a1a1a] text-white px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37] border border-[#D4AF37]/30"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Notes
                                </label>
                                <textarea
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Add notes about the follow-up (optional)"
                                    rows={4}
                                    className="w-full bg-[#1a1a1a] text-white px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37] border border-[#D4AF37]/30 resize-none"
                                />
                            </div>
                        </div>
                        
                        <div className="p-6 border-t border-gray-700 flex gap-3">
                            <button
                                onClick={handleCancelEdit}
                                disabled={isSaving}
                                className="flex-1 px-4 py-2.5 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleSaveFollowUp(editingUserId)}
                                disabled={isSaving || !followedUpDate}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#D4AF37] hover:bg-[#B8860B] text-black disabled:bg-gray-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium"
                                title={!followedUpDate ? 'Please select a follow-up date' : ''}
                            >
                                {isSaving ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Save className="h-4 w-4" />
                                        Save
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* History Modal */}
            {historyModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-[#1a1a1a] rounded-2xl shadow-2xl border border-[#D4AF37] border-opacity-20 w-full max-w-3xl flex flex-col overflow-hidden">
                        <div className="px-6 py-5 border-b border-gray-700 bg-gradient-to-r from-[#D4AF37]/20 to-[#D4AF37]/10">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xl font-bold text-white mb-1">Follow-up History</h3>
                                    <p className="text-sm text-gray-400">{selectedMemberName} • {selectedHistory.length} record(s)</p>
                                </div>
                                <button
                                    onClick={() => setHistoryModalOpen(false)}
                                    className="text-gray-400 hover:text-white transition-colors hover:bg-gray-700 rounded-lg p-2"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                        
                        <div className="p-6 overflow-auto max-h-[500px] bg-[#0a0a0a]">
                            {selectedHistory.length === 0 ? (
                                <div className="text-center py-16 text-gray-400">
                                    <div className="bg-gray-800/50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                                        <History className="h-10 w-10 opacity-50" />
                                    </div>
                                    <p className="text-lg font-medium">No follow-up history found</p>
                                    <p className="text-sm text-gray-500 mt-1">Records will appear here once follow-ups are logged</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {[...selectedHistory]
                                        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                                        .map((record, index) => (
                                        <div
                                            key={record.id}
                                            className="bg-[#23292F] rounded-xl p-5 border border-gray-700 hover:border-[#D4AF37]/50 transition-all hover:shadow-lg hover:shadow-[#D4AF37]/10 relative"
                                        >
                                            {/* Number Badge */}
                                            <div className="absolute -top-3 -left-3 bg-gradient-to-br from-[#D4AF37] to-[#B8860B] text-black rounded-full w-10 h-10 flex items-center justify-center text-lg font-bold shadow-lg border-4 border-[#1a2027]">
                                                {selectedHistory.length - index}
                                            </div>
                                            
                                            <div className="ml-6">
                                                <div className="flex items-start justify-between mb-4">
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <Calendar className="h-4 w-4 text-[#D4AF37]" />
                                                            <p className="text-base text-white font-semibold">{formatDate(record.followedUpDate)}</p>
                                                        </div>
                                                        <p className="text-xs text-gray-500">Follow-up Date</p>
                                                    </div>
                                                </div>
                                                
                                                <div className="space-y-3">
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">Notes</p>
                                                        <div className="text-gray-300 text-sm bg-[#111827] rounded-lg p-4 border border-[#D4AF37]/50">
                                                            {record.notes ? (
                                                                <p className="leading-relaxed">{record.notes}</p>
                                                            ) : (
                                                                <p className="italic text-gray-500">No notes provided</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    
                                                    <div className="flex items-center gap-2 text-xs text-gray-500 pt-2 border-t border-gray-700/50">
                                                        <div className="flex items-center gap-1.5">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                                                            <span>Recorded: {new Date(record.createdAt).toLocaleString('en-IN', {
                                                                day: '2-digit',
                                                                month: 'short',
                                                                year: 'numeric',
                                                                hour: '2-digit',
                                                                minute: '2-digit'
                                                            })}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        
                        <div className="p-4 border-t border-gray-700">
                            <button
                                onClick={() => setHistoryModalOpen(false)}
                                className="w-full px-4 py-2.5 bg-[#D4AF37] hover:bg-[#B8860B] text-black border border-[#D4AF37]/20 rounded-lg transition-colors font-medium"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            <Toast
                message={toastMessage}
                type={toastType}
                isVisible={toastVisible}
                onClose={() => setToastVisible(false)}
            />
        </div>
    );
};

export default ExpiringMembers;
