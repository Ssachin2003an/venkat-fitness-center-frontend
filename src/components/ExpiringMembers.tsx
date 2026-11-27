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
        if (days <= 7) return 'text-[#FFC400] bg-[#FFC400]/15';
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
        <div className="flex h-full min-h-0 w-full flex-col gap-5 overflow-y-auto text-white sm:gap-6">
            {/* Expiry statistics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                {[
                    { key: 'expired', label: 'Expired Members', value: stats.expired },
                    { key: 'today', label: 'Expiring Today', value: stats.today },
                    { key: 'tomorrow', label: 'Expiring Tomorrow', value: stats.tomorrow },
                    { key: 'week', label: 'Expiring This Week', value: stats.week },
                    { key: 'all', label: 'Expiring This Month', value: stats.month },
                ].map((item) => {
                    const active = filterType === item.key;
                    return (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => setFilterType(active && item.key !== 'all' ? 'all' : item.key as typeof filterType)}
                            className={`min-w-0 rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFC400]/70 hover:shadow-lg hover:shadow-[#FFC400]/10 focus:outline-none focus:ring-2 focus:ring-[#FFC400]/60 ${
                                active
                                    ? 'border-[#FFC400] bg-gradient-to-br from-[#FFC400]/20 to-[#302820]/70'
                                    : 'border-[#FFC400]/25 bg-[#181818]'
                            }`}
                        >
                            <p className="min-h-9 text-[10px] font-semibold uppercase leading-4 tracking-wider text-slate-400 sm:text-xs">{item.label}</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-[#FFC400] sm:text-3xl">{item.value}</p>
                        </button>
                    );
                })}
            </div>

            {/* Follow-up statistics */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                    { key: 'today', label: 'Followed Up Today', value: stats.followedUpToday },
                    { key: 'week', label: 'Followed Up This Week', value: stats.followedUpThisWeek },
                ].map((item) => {
                    const active = followUpFilter === item.key;
                    return (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => setFollowUpFilter(active ? 'all' : item.key as typeof followUpFilter)}
                            className={`rounded-xl border p-4 text-left transition-all duration-200 hover:border-[#FFC400]/70 focus:outline-none focus:ring-2 focus:ring-[#FFC400]/60 sm:p-5 ${
                                active ? 'border-[#FFC400] bg-[#FFC400]/15' : 'border-[#FFC400]/25 bg-[#181818]'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 sm:text-sm">{item.label}</p>
                                <span className="text-2xl font-bold tabular-nums text-[#FFC400] sm:text-3xl">{item.value}</span>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Search */}
            <div className="relative w-full flex-shrink-0">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    placeholder="Search by name, plan, or branch..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-[#FFC400]/40 bg-[#181818] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-[#FFC400] focus:ring-2 focus:ring-[#FFC400]/20 sm:py-3.5 sm:text-base"
                />
            </div>

            {/* Desktop / tablet table */}
            <div className="hidden min-h-0 flex-1 overflow-hidden rounded-xl border border-[#FFC400]/30 bg-[#181818] md:flex md:flex-col">
                <div className="min-h-0 flex-1 overflow-auto">
                    <table className="w-full min-w-[1120px] border-collapse text-left">
                        <thead className="sticky top-0 z-10 bg-[#302820]">
                            <tr className="border-b border-[#FFC400]/30">
                                {['Name', 'Phone', 'Email', 'Gender', 'Branch', 'Plan', 'Expiry Date', 'Status', 'Followed Up Date', 'Notes', 'History', 'Actions'].map((heading) => (
                                    <th key={heading} className="whitespace-nowrap px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-400">{heading}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan={12} className="py-16 text-center text-slate-400"><span className="inline-flex items-center gap-3"><span className="h-5 w-5 animate-spin rounded-full border-2 border-[#FFC400] border-t-transparent" />Loading members...</span></td></tr>
                            ) : error ? (
                                <tr><td colSpan={12} className="py-16 text-center text-red-400"><AlertTriangle className="mx-auto mb-2 h-6 w-6" />{error}</td></tr>
                            ) : paginatedMembers.length === 0 ? (
                                <tr><td colSpan={12} className="py-16 text-center text-slate-400"><UserCheck className="mx-auto mb-2 h-8 w-8 text-emerald-400" />No expiring members match the selected filter{(searchQuery || filterType !== 'all') && <p className="mt-1 text-sm text-slate-500">Try adjusting your search or filters</p>}</td></tr>
                            ) : paginatedMembers.map((member) => {
                                const daysRemaining = calculateDaysRemaining(member.expiryDate);
                                const latestFollowUp = member.followUpHistory?.length
                                    ? [...member.followUpHistory].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
                                    : null;
                                return (
                                    <tr key={member.userId} className="border-b border-slate-800/90 transition-colors hover:bg-[#302820]/70">
                                        <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-white">{member.memberName}</td>
                                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-300">{member.phone}</td>
                                        <td className="px-4 py-4 text-sm text-slate-300">{member.email || '-'}</td>
                                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-300">{member.gender}</td>
                                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-300"><span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#FFC400]" />{member.branchName}</span></td>
                                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-300"><span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-[#FFC400]" />{member.planName}</span></td>
                                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-300">{formatDate(member.expiryDate)}</td>
                                        <td className="whitespace-nowrap px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getDaysRemainingColor(daysRemaining)}`}>{getDaysRemainingText(daysRemaining)}</span></td>
                                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-300">{latestFollowUp ? formatDate(latestFollowUp.followedUpDate) : <span className="text-slate-500">—</span>}</td>
                                        <td className="max-w-[180px] px-4 py-4 text-sm text-slate-300"><span className="block truncate" title={latestFollowUp?.notes || ''}>{latestFollowUp?.notes || '—'}</span></td>
                                        <td className="whitespace-nowrap px-4 py-4">
                                            <button type="button" onClick={() => { setSelectedHistory(member.followUpHistory || []); setSelectedMemberName(member.memberName); setHistoryModalOpen(true); }} className="inline-flex items-center gap-2 rounded-lg border border-[#FFC400]/30 bg-[#FFC400]/10 px-3 py-2 text-sm font-medium text-[#FFC400] transition hover:bg-[#FFC400]/20">
                                                <History className="h-4 w-4" />{member.followUpHistory?.length || 0}
                                            </button>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-4">
                                            <button type="button" onClick={() => handleUpdateClick(member.userId)} className="inline-flex items-center gap-2 rounded-lg bg-[#FFC400] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#E6A800]">
                                                <Edit2 className="h-4 w-4" />Update
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {!isLoading && !error && sortedMembers.length > 0 && (
                    <div className="flex flex-col gap-3 border-t border-[#FFC400]/25 bg-[#181818] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-slate-400 sm:text-sm">Showing {currentPage * membersPerPage + 1} to {Math.min((currentPage + 1) * membersPerPage, sortedMembers.length)} of {sortedMembers.length} members</p>
                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <button type="button" onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))} disabled={currentPage === 0} className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-5 w-5" /></button>
                            <span className="text-sm text-slate-300">Page {currentPage + 1} of {totalPages || 1}</span>
                            <button type="button" onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))} disabled={currentPage >= totalPages - 1} className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight className="h-5 w-5" /></button>
                        </div>
                    </div>
                )}
            </div>

            {/* Mobile member cards */}
            <div className="flex flex-col gap-3 md:hidden">
                {isLoading ? (
                    <div className="rounded-xl border border-[#FFC400]/25 bg-[#181818] py-12 text-center text-slate-400"><span className="inline-flex items-center gap-3"><span className="h-5 w-5 animate-spin rounded-full border-2 border-[#FFC400] border-t-transparent" />Loading members...</span></div>
                ) : error ? (
                    <div className="rounded-xl border border-red-500/30 bg-[#181818] p-6 text-center text-red-400"><AlertTriangle className="mx-auto mb-2 h-6 w-6" />{error}</div>
                ) : paginatedMembers.length === 0 ? (
                    <div className="rounded-xl border border-[#FFC400]/25 bg-[#181818] px-4 py-12 text-center text-slate-400"><UserCheck className="mx-auto mb-2 h-8 w-8 text-emerald-400" />No expiring members match the selected filter<p className="mt-1 text-sm text-slate-500">Try adjusting your search or filters</p></div>
                ) : paginatedMembers.map((member) => {
                    const daysRemaining = calculateDaysRemaining(member.expiryDate);
                    const latestFollowUp = member.followUpHistory?.length
                        ? [...member.followUpHistory].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
                        : null;
                    return (
                        <article key={member.userId} className="rounded-xl border border-[#FFC400]/30 bg-[#181818] p-4 shadow-lg shadow-black/10">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h3 className="break-words text-base font-semibold text-white">{member.memberName}</h3>
                                    <p className="mt-1 text-sm text-slate-400">{member.phone}</p>
                                </div>
                                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${getDaysRemainingColor(daysRemaining)}`}>{getDaysRemainingText(daysRemaining)}</span>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-slate-800 pt-4">
                                <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Email</p><p className="mt-1 break-all text-sm text-slate-300">{member.email || '—'}</p></div>
                                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Gender</p><p className="mt-1 text-sm text-slate-300">{member.gender || '—'}</p></div>
                                <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Branch</p><p className="mt-1 break-words text-sm text-slate-300">{member.branchName}</p></div>
                                <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Plan</p><p className="mt-1 break-words text-sm text-slate-300">{member.planName}</p></div>
                                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Expiry Date</p><p className="mt-1 text-sm text-slate-300">{formatDate(member.expiryDate)}</p></div>
                                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Followed Up</p><p className="mt-1 text-sm text-slate-300">{latestFollowUp ? formatDate(latestFollowUp.followedUpDate) : '—'}</p></div>
                                <div className="col-span-2 min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Notes</p><p className="mt-1 break-words text-sm text-slate-300">{latestFollowUp?.notes || '—'}</p></div>
                            </div>
                            <div className="mt-4 flex gap-2 border-t border-slate-800 pt-4">
                                <button type="button" onClick={() => { setSelectedHistory(member.followUpHistory || []); setSelectedMemberName(member.memberName); setHistoryModalOpen(true); }} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#FFC400]/40 bg-[#FFC400]/10 px-3 py-2.5 text-sm font-semibold text-[#FFC400]"><History className="h-4 w-4" />History ({member.followUpHistory?.length || 0})</button>
                                <button type="button" onClick={() => handleUpdateClick(member.userId)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#FFC400] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#E6A800]"><Edit2 className="h-4 w-4" />Update</button>
                            </div>
                        </article>
                    );
                })}
                {!isLoading && !error && sortedMembers.length > 0 && (
                    <div className="flex flex-col gap-3 rounded-xl border border-[#FFC400]/25 bg-[#181818] p-3">
                        <p className="text-center text-xs text-slate-400">Showing {currentPage * membersPerPage + 1} to {Math.min((currentPage + 1) * membersPerPage, sortedMembers.length)} of {sortedMembers.length} members</p>
                        <div className="flex items-center justify-center gap-4">
                            <button type="button" onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))} disabled={currentPage === 0} className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-white disabled:opacity-40"><ChevronLeft className="h-5 w-5" /></button>
                            <span className="text-sm text-slate-300">Page {currentPage + 1} of {totalPages || 1}</span>
                            <button type="button" onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))} disabled={currentPage >= totalPages - 1} className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-white disabled:opacity-40"><ChevronRight className="h-5 w-5" /></button>
                        </div>
                    </div>
                )}
            </div>

            {/* Follow-up modal */}
            {editingUserId !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(e) => { if (e.target === e.currentTarget && !isSaving) handleCancelEdit(); }}>
                    <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-[#FFC400]/35 bg-[#181818] shadow-2xl shadow-black/50">
                        <div className="flex items-center justify-between border-b border-slate-700/80 px-5 py-4 sm:px-6">
                            <div><p className="text-xs font-semibold uppercase tracking-widest text-[#FFC400]">Member management</p><h3 className="mt-1 text-lg font-bold text-white sm:text-xl">Record Follow-up</h3></div>
                            <button type="button" onClick={handleCancelEdit} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"><X className="h-5 w-5" /></button>
                        </div>
                        <div className="space-y-4 p-5 sm:p-6">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-300">Follow-up Date <span className="text-red-400">*</span></label>
                                <input type="date" value={followedUpDate} onChange={(e) => setFollowedUpDate(e.target.value)} className="w-full rounded-xl border border-[#FFC400]/35 bg-[#101010] px-4 py-3 text-white outline-none focus:border-[#FFC400] focus:ring-2 focus:ring-[#FFC400]/20" />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-300">Notes</label>
                                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add notes about the follow-up (optional)" rows={4} className="w-full resize-y rounded-xl border border-[#FFC400]/35 bg-[#101010] px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-[#FFC400] focus:ring-2 focus:ring-[#FFC400]/20" />
                            </div>
                        </div>
                        <div className="flex flex-col-reverse gap-3 border-t border-slate-700/80 p-5 sm:flex-row sm:justify-end sm:px-6">
                            <button type="button" onClick={handleCancelEdit} disabled={isSaving} className="rounded-xl border border-slate-600 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50 sm:min-w-28">Cancel</button>
                            <button type="button" onClick={() => handleSaveFollowUp(editingUserId)} disabled={isSaving || !followedUpDate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E6A800] disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-36">
                                {isSaving ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Saving...</> : <><Save className="h-4 w-4" />Save</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Follow-up history modal */}
            {historyModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(e) => { if (e.target === e.currentTarget) setHistoryModalOpen(false); }}>
                    <div className="my-auto flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#FFC400]/35 bg-[#181818] shadow-2xl shadow-black/50">
                        <div className="flex items-center justify-between border-b border-slate-700/80 bg-[#181818] px-5 py-4 sm:px-6">
                            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-widest text-[#FFC400]">Member activity</p><h3 className="mt-1 text-lg font-bold text-white sm:text-xl">Follow-up History</h3><p className="mt-1 truncate text-sm text-slate-400">{selectedMemberName} · {selectedHistory.length} record(s)</p></div>
                            <button type="button" onClick={() => setHistoryModalOpen(false)} className="ml-3 rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"><X className="h-5 w-5" /></button>
                        </div>
                        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
                            {selectedHistory.length === 0 ? (
                                <div className="py-12 text-center text-slate-400"><History className="mx-auto mb-3 h-9 w-9 text-slate-500" /><p className="font-medium">No follow-up history found</p><p className="mt-1 text-sm text-slate-500">Records will appear here once follow-ups are logged</p></div>
                            ) : [...selectedHistory].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((record, index) => (
                                <article key={record.id} className="rounded-xl border border-slate-700/80 bg-[#181818] p-4 sm:p-5">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFC400]/20 text-sm font-bold text-[#FFC400]">{selectedHistory.length - index}</span><div><p className="text-sm font-semibold text-white">{formatDate(record.followedUpDate)}</p><p className="text-xs text-slate-500">Follow-up Date</p></div></div>
                                        <Calendar className="h-5 w-5 shrink-0 text-[#FFC400]" />
                                    </div>
                                    <div className="mt-4 rounded-lg border border-slate-700/70 bg-[#101010] p-3 sm:p-4"><p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">Notes</p><p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">{record.notes || <span className="italic text-slate-500">No notes provided</span>}</p></div>
                                    <p className="mt-3 border-t border-slate-700/70 pt-3 text-xs text-slate-500">Recorded: {new Date(record.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                                </article>
                            ))}
                        </div>
                        <div className="border-t border-slate-700/80 p-4"><button type="button" onClick={() => setHistoryModalOpen(false)} className="w-full rounded-xl bg-[#FFC400] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#E6A800]">Close</button></div>
                    </div>
                </div>
            )}

            <Toast message={toastMessage} type={toastType} isVisible={toastVisible} onClose={() => setToastVisible(false)} />
        </div>
    );
};

export default ExpiringMembers;
