import React, { useState, useEffect } from 'react';
import { AlertTriangle, Calendar, MapPin, Search, UserCheck, ChevronLeft, ChevronRight, Edit2, Save, X, History, Users, CheckCircle, XCircle } from 'lucide-react';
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

interface InactiveMembersProps {
    selectedBranch: string;
}

const InactiveMembers: React.FC<InactiveMembersProps> = ({ selectedBranch }) => {
    const [members, setMembers] = useState<ExpiringMember[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const [filterType] = useState<'all' | 'today' | 'tomorrow' | 'week' | 'expired'>('all');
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
    
    // Card filter state
    const [cardFilter, setCardFilter] = useState<'all' | 'followedUp' | 'missed'>('all');

    const fetchInactiveMembers = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const token = getAuthToken();
            const response = await fetch(buildApiUrl('/api/dashboard/expiring-members'), {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                // The API returns the list directly
                if (Array.isArray(data)) {
                    setMembers(data);
                } else {
                    console.error('Unexpected response format:', data);
                    setError('Unexpected data format received');
                }
            } else {
                setError('Failed to fetch inactive/expiring members');
            }
        } catch (err) {
            setError('An error occurred while fetching data');
            console.error('Error fetching inactive members:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchInactiveMembers();
    }, [selectedBranch]);

    useEffect(() => {
        setCurrentPage(0);
    }, [searchQuery, selectedBranch, filterType, cardFilter]);

    const calculateDaysRemaining = (expiryDate: string): number => {
        const expiry = new Date(expiryDate);
        const today = new Date();
        const diffTime = expiry.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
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
                setToastMessage(data.message || 'Successfully recorded follow-up for expired user');
                setToastType('success');
                setToastVisible(true);
                handleCancelEdit();
                // Refresh the table data to show updated follow-up history
                await fetchInactiveMembers();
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

    const filteredMembers = members.filter(member => {
        const matchesBranch = selectedBranch === 'All Branches' || member.branchName === selectedBranch;
        const matchesSearch =
            member.memberName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            member.phone.includes(searchQuery) ||
            (member.email && member.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (member.planName && member.planName.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (member.branchName && member.branchName.toLowerCase().includes(searchQuery.toLowerCase()));

        let matchesFilter = true;
        const daysRemaining = calculateDaysRemaining(member.expiryDate);

        if (filterType === 'today') {
            matchesFilter = daysRemaining === 0;
        } else if (filterType === 'tomorrow') {
            matchesFilter = daysRemaining === 1;
        } else if (filterType === 'week') {
            matchesFilter = daysRemaining >= 0 && daysRemaining < 7;
        } else if (filterType === 'expired') {
            matchesFilter = daysRemaining < 0;
        }
        
        // Apply card filter
        let matchesCardFilter = true;
        if (cardFilter === 'followedUp') {
            matchesCardFilter = member.followUpHistory && member.followUpHistory.length > 0;
        } else if (cardFilter === 'missed') {
            matchesCardFilter = !member.followUpHistory || member.followUpHistory.length === 0;
        }

        return matchesBranch && matchesSearch && matchesFilter && matchesCardFilter;
    });

    const sortedMembers = [...filteredMembers].sort((a, b) => {
        // Get the latest follow-up date for each member (by createdAt)
        const getLatestFollowUpDate = (member: ExpiringMember) => {
            if (!member.followUpHistory || member.followUpHistory.length === 0) {
                return null;
            }
            const latest = [...member.followUpHistory].sort((x, y) => 
                new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime()
            )[0];
            return new Date(latest.followedUpDate).getTime();
        };

        const dateA = getLatestFollowUpDate(a);
        const dateB = getLatestFollowUpDate(b);

        // Members with follow-up dates come first, sorted by date descending
        if (dateA !== null && dateB !== null) {
            return dateB - dateA; // Most recent first
        }
        if (dateA !== null) return -1; // a has follow-up, b doesn't
        if (dateB !== null) return 1;  // b has follow-up, a doesn't

        // If neither has follow-up, sort by expiry date
        if (filterType === 'expired') {
            return new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime();
        }
        const daysA = calculateDaysRemaining(a.expiryDate);
        const daysB = calculateDaysRemaining(b.expiryDate);

        if (daysA >= 0 && daysB >= 0) return daysA - daysB;
        if (daysA < 0 && daysB < 0) return new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime();
        return daysA >= 0 ? -1 : 1;
    });

    const totalPages = Math.ceil(sortedMembers.length / membersPerPage);
    const paginatedMembers = sortedMembers.slice(
        currentPage * membersPerPage,
        (currentPage + 1) * membersPerPage
    );

    // Calculate statistics from all members (before card filter)
    const allMembers = members.filter(member => {
        const matchesBranch = selectedBranch === 'All Branches' || member.branchName === selectedBranch;
        const matchesSearch =
            member.memberName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            member.phone.includes(searchQuery) ||
            (member.email && member.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (member.planName && member.planName.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (member.branchName && member.branchName.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesBranch && matchesSearch;
    });
    
    const totalMembers = allMembers.length;
    const followedUpMembers = allMembers.filter(member => 
        member.followUpHistory && member.followUpHistory.length > 0
    ).length;
    const missedMembers = allMembers.filter(member => 
        !member.followUpHistory || member.followUpHistory.length === 0
    ).length;

    return (
        <div className="flex min-h-0 w-full flex-col gap-4 sm:gap-5">

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {/* Total Members Card */}
                <div 
                    onClick={() => setCardFilter('all')}
                    role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setCardFilter('all')} className={`min-w-0 rounded-xl p-4 sm:p-5 cursor-pointer transition-all duration-200 border ${
                        cardFilter === 'all'
                            ? 'bg-gradient-to-br from-[#087BEB]/20 to-[#087BEB]/5 border-[#087BEB]'
                            : 'bg-[#080D18] border-[#087BEB] border-opacity-20 hover:border-[#087BEB]/50'
                    }`}
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-400 text-sm font-medium mb-1">Total Members</p>
                            <p className="text-white text-3xl font-bold">{totalMembers}</p>
                        </div>
                        <div className={`p-3 rounded-lg ${
                            cardFilter === 'all' ? 'bg-[#087BEB]/30' : 'bg-gray-700/50'
                        }`}>
                            <Users className={`h-8 w-8 ${
                                cardFilter === 'all' ? 'text-[#087BEB]' : 'text-gray-400'
                            }`} />
                        </div>
                    </div>
                </div>

                {/* Followed Up Members Card */}
                <div 
                    onClick={() => setCardFilter('followedUp')}
                    role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setCardFilter('followedUp')} className={`min-w-0 rounded-xl p-4 sm:p-5 cursor-pointer transition-all duration-200 border ${
                        cardFilter === 'followedUp'
                            ? 'bg-gradient-to-br from-[#087BEB]/20 to-[#087BEB]/5 border-[#087BEB]'
                            : 'bg-[#080D18] border-[#087BEB] border-opacity-20 hover:border-[#087BEB]/50'
                    }`}
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-400 text-sm font-medium mb-1">Followed Up</p>
                            <p className="text-white text-3xl font-bold">{followedUpMembers}</p>
                        </div>
                        <div className={`p-3 rounded-lg ${
                            cardFilter === 'followedUp' ? 'bg-[#087BEB]/30' : 'bg-gray-700/50'
                        }`}>
                            <CheckCircle className={`h-8 w-8 ${
                                cardFilter === 'followedUp' ? 'text-[#087BEB]' : 'text-gray-400'
                            }`} />
                        </div>
                    </div>
                </div>

                {/* Missed Members Card */}
                <div 
                    onClick={() => setCardFilter('missed')}
                    role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setCardFilter('missed')} className={`min-w-0 rounded-xl p-4 sm:p-5 cursor-pointer transition-all duration-200 border ${
                        cardFilter === 'missed'
                            ? 'bg-gradient-to-br from-[#087BEB]/20 to-[#087BEB]/5 border-[#087BEB]'
                            : 'bg-[#080D18] border-[#087BEB] border-opacity-20 hover:border-[#087BEB]/50'
                    }`}
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-400 text-sm font-medium mb-1">Missed Members</p>
                            <p className="text-white text-3xl font-bold">{missedMembers}</p>
                        </div>
                        <div className={`p-3 rounded-lg ${
                            cardFilter === 'missed' ? 'bg-[#087BEB]/30' : 'bg-gray-700/50'
                        }`}>
                            <XCircle className={`h-8 w-8 ${
                                cardFilter === 'missed' ? 'text-[#087BEB]' : 'text-gray-400'
                            }`} />
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-shrink-0">
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search by name, plan, or branch..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full min-w-0 bg-[#080D18] text-white py-3 pl-10 pr-4 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#087BEB] border border-[#087BEB] border-opacity-20"
                    />
                    <Search className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#080D18] rounded-xl border border-[#087BEB] border-opacity-20 flex flex-col">
                <div className="hidden md:block min-h-0 flex-1 overflow-x-auto overflow-y-auto">
                    <table className="w-full min-w-[1100px]">
                        <thead className="sticky top-0 bg-[#111827] z-10">
                            <tr className="border-b border-gray-700">
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Member Name</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Phone</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Email</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Gender</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Expiry Date</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Plan Name</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Branch Name</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Followed Up Date</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Notes</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">History</th>
                                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-400 whitespace-nowrap">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={11} className="py-12 text-center text-gray-400">
                                        <div className="flex items-center justify-center space-x-2">
                                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#FF6500]"></div>
                                            <span>Loading...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={11} className="py-12 text-center text-red-400">
                                        <div className="flex flex-col items-center">
                                            <AlertTriangle className="h-6 w-6 mb-2" />
                                            <span>{error}</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : paginatedMembers.length === 0 ? (
                                <tr>
                                    <td colSpan={11} className="py-12 text-center text-gray-400">
                                        <div className="flex flex-col items-center">
                                            <UserCheck className="h-8 w-8 mb-2 text-green-500" />
                                            <span>No members found</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                paginatedMembers.map((member) => {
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
                                            <td className="py-4 px-6 text-white font-medium whitespace-nowrap">{member.memberName}</td>
                                            <td className="py-4 px-6 text-gray-300 whitespace-nowrap">{member.phone}</td>
                                            <td className="py-4 px-6 text-gray-300 whitespace-nowrap">{member.email || '-'}</td>
                                            <td className="py-4 px-6 text-gray-300 whitespace-nowrap">{member.gender}</td>
                                            <td className="py-4 px-6 text-gray-300 whitespace-nowrap">
                                                <div className="text-sm">
                                                    {formatDate(member.expiryDate)}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-gray-300 whitespace-nowrap">
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="h-3 w-3 text-gray-500" />
                                                    {member.planName}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-gray-300 whitespace-nowrap">
                                                <div className="flex items-center gap-2">
                                                    <MapPin className="h-3 w-3 text-gray-500" />
                                                    {member.branchName}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-gray-300 whitespace-nowrap">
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
                                                            ? 'bg-[#087BEB] hover:bg-[#0665C5] text-black'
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
                                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors bg-[#087BEB] hover:bg-[#0665C5] text-black"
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

                {/* Mobile member cards: avoids a cramped, horizontally-scrolling table */}
                <div className="md:hidden flex-1 space-y-3 p-3 sm:p-4">
                    {isLoading ? (
                        <div className="py-10 text-center text-gray-400">Loading members...</div>
                    ) : error ? (
                        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-center text-red-300">{error}</div>
                    ) : paginatedMembers.length === 0 ? (
                        <div className="rounded-lg border border-gray-700 bg-[#111827] px-4 py-10 text-center text-gray-400">
                            <UserCheck className="mx-auto mb-2 h-8 w-8 text-[#00A6FF]" />
                            No members found
                        </div>
                    ) : paginatedMembers.map((member) => {
                        const latestFollowUp = member.followUpHistory?.length
                            ? [...member.followUpHistory].sort((a, b) =>
                                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                              )[0]
                            : null;
                        return (
                            <article key={member.userId} className="min-w-0 rounded-xl border border-[#087BEB]/30 bg-[#111827] p-4 shadow-sm">
                                <div className="flex min-w-0 items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="break-words text-base font-semibold text-white">{member.memberName}</h3>
                                        <p className="mt-1 text-sm text-gray-400">{member.phone}</p>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-[#087BEB]/15 px-2.5 py-1 text-xs font-medium text-[#4AA8FF]">
                                        {member.gender || 'Member'}
                                    </span>
                                </div>
                                <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                                    <div className="min-w-0"><p className="text-xs text-gray-500">Expiry date</p><p className="mt-1 break-words text-gray-200">{formatDate(member.expiryDate)}</p></div>
                                    <div className="min-w-0"><p className="text-xs text-gray-500">Plan</p><p className="mt-1 break-words text-gray-200">{member.planName || '-'}</p></div>
                                    <div className="min-w-0"><p className="text-xs text-gray-500">Branch</p><p className="mt-1 break-words text-gray-200">{member.branchName || '-'}</p></div>
                                    <div className="min-w-0"><p className="text-xs text-gray-500">Followed up</p><p className="mt-1 break-words text-gray-200">{latestFollowUp ? formatDate(latestFollowUp.followedUpDate) : 'Not yet'}</p></div>
                                    <div className="col-span-2 min-w-0"><p className="text-xs text-gray-500">Email</p><p className="mt-1 break-all text-gray-200">{member.email || '-'}</p></div>
                                    {latestFollowUp?.notes && <div className="col-span-2 min-w-0"><p className="text-xs text-gray-500">Latest note</p><p className="mt-1 break-words text-gray-200">{latestFollowUp.notes}</p></div>}
                                </div>
                                <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-700 pt-3">
                                    <button onClick={() => { setSelectedHistory(member.followUpHistory || []); setSelectedMemberName(member.memberName); setHistoryModalOpen(true); }}
                                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-gray-600 px-3 py-2 text-sm text-gray-200 transition hover:border-[#087BEB] hover:bg-[#087BEB]/10">
                                        <History className="h-4 w-4" /> History ({member.followUpHistory?.length || 0})
                                    </button>
                                    <button onClick={() => handleUpdateClick(member.userId)}
                                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#087BEB] px-3 py-2 text-sm font-medium text-white transition hover:bg-[#0665C5]">
                                        <Edit2 className="h-4 w-4" /> Follow up
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>

                {!isLoading && !error && sortedMembers.length > 0 && (
                    <div className="p-3 sm:p-4 border-t border-[#087BEB]/20 bg-[#111827] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="text-sm text-gray-400">
                            Showing {currentPage * membersPerPage + 1} to {Math.min((currentPage + 1) * membersPerPage, sortedMembers.length)} of {sortedMembers.length} members
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                                disabled={currentPage === 0}
                                className="p-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-white rounded-lg transition-colors min-h-[40px]"
                            >
                                <ChevronLeft className="h-5 w-5" />
                            </button>
                            <span className="text-gray-300 text-sm font-medium px-2">
                                Page {currentPage + 1} of {totalPages || 1}
                            </span>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
                                disabled={currentPage >= totalPages - 1}
                                className="p-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-white rounded-lg transition-colors min-h-[40px]"
                            >
                                <ChevronRight className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Follow-up Modal */}
            {editingUserId !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-2 sm:p-4 md:p-6 backdrop-blur-sm">
                    <div className="my-auto w-full max-w-md max-h-[calc(100dvh-1rem)] sm:max-h-[90dvh] overflow-y-auto rounded-xl border border-gray-700 bg-[#111827] shadow-2xl mx-auto">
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
                                    className="w-full bg-[#080D18] text-white px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#087BEB] border border-[#087BEB]/30"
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
                                    className="w-full bg-[#080D18] text-white px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#087BEB] border border-[#087BEB]/30 resize-none"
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
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#087BEB] hover:bg-[#0665C5] text-black disabled:bg-gray-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium"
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
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-2 sm:p-4 md:p-6 backdrop-blur-sm">
                    <div className="my-auto flex max-h-[calc(100dvh-1rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#087BEB]/20 bg-[#080D18] shadow-2xl sm:max-h-[90dvh]">
                        <div className="px-6 py-5 border-b border-gray-700 bg-gradient-to-r from-[#087BEB]/20 to-[#0665C5]/10">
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
                        
                        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 bg-[#080D18]">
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
                                            className="bg-[#111827] rounded-xl p-5 border border-gray-700 hover:border-[#087BEB]/50 transition-all hover:shadow-lg hover:shadow-[#087BEB]/10 relative"
                                        >
                                            {/* Number Badge */}
                                            <div className="absolute -top-3 -left-3 bg-gradient-to-br from-[#087BEB] to-[#0665C5] text-black rounded-full w-10 h-10 flex items-center justify-center text-lg font-bold shadow-lg border-4 border-[#080D18]">
                                                {selectedHistory.length - index}
                                            </div>
                                            
                                            <div className="ml-6">
                                                <div className="flex items-start justify-between mb-4">
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <Calendar className="h-4 w-4 text-[#00A6FF]" />
                                                            <p className="text-base text-white font-semibold">{record.followedUpDate}</p>
                                                        </div>
                                                        <p className="text-xs text-gray-500">Follow-up Date</p>
                                                    </div>
                                                </div>
                                                
                                                <div className="space-y-3">
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">Notes</p>
                                                        <div className="text-gray-300 text-sm bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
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
                                                            <span>Recorded: {record.createdAt}</span>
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
                                className="w-full px-4 py-2.5 bg-[#087BEB] hover:bg-[#0665C5] text-black border border-[#087BEB]/20 rounded-lg transition-colors font-medium"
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

export default InactiveMembers;
