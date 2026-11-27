
import React, { useState, useEffect } from 'react';
import { AlertTriangle, Calendar, Clock } from 'lucide-react';
import { buildApiUrl, getAuthToken } from '../config';

interface ExpiringMember {
    userId: number;
    memberName: string;
    expiryDate: string;
    planName: string;
    branchName: string;
}

interface ExpiringMembersResponse {
    statusCode: number;
    message: string;
    members: ExpiringMember[];
}

interface ExpiringMembersStatsProps {
    selectedBranch: string;
    onViewAll: () => void;
}

const ExpiringMembersStats: React.FC<ExpiringMembersStatsProps> = ({
    selectedBranch,
    onViewAll
}) => {
    const [expiringMembers, setExpiringMembers] = useState<ExpiringMember[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchExpiringMembers = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const token = getAuthToken();

            const response = await fetch(
                buildApiUrl('/api/members/expiring-this-month'),
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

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
    }, [selectedBranch]);

    const calculateDaysRemaining = (expiryDate: string): number => {
        const expiry = new Date(expiryDate);
        const today = new Date();
        const diffTime = expiry.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    const filteredMembers = selectedBranch === 'All Branches'
        ? expiringMembers
        : expiringMembers.filter(member => member.branchName === selectedBranch);

    const expiredCount = filteredMembers.filter(
        m => calculateDaysRemaining(m.expiryDate) < 0
    ).length;

    const criticalCount = filteredMembers.filter(m => {
        const days = calculateDaysRemaining(m.expiryDate);
        return days >= 0 && days <= 3;
    }).length;

    const warningCount = filteredMembers.filter(m => {
        const days = calculateDaysRemaining(m.expiryDate);
        return days > 3 && days <= 7;
    }).length;

    return (
        <div className="relative h-fit overflow-hidden rounded-2xl border border-[#353535] bg-[#181818] p-4 shadow-lg shadow-black/30 sm:p-5">

            {/* Gold top accent */}
            <div className="absolute left-0 top-0 h-[2px] w-full bg-gradient-to-r from-transparent via-[#FFC400] to-transparent" />

            {/* Header */}
            <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/10 p-2.5">
                        <AlertTriangle className="h-5 w-5 text-[#FFC400]" />
                    </div>

                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FFC400]">
                            Membership Overview
                        </p>
                        <h3 className="text-base font-bold text-white sm:text-lg">
                            Expiring Members
                        </h3>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-3">
                    <div className="h-16 animate-pulse rounded-xl bg-[#302820]/50" />
                    <div className="h-16 animate-pulse rounded-xl bg-[#302820]/50" />
                    <div className="h-16 animate-pulse rounded-xl bg-[#302820]/50" />
                </div>
            ) : error ? (
                <div className="py-8 text-center">
                    <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-400" />
                    <p className="text-sm text-red-400">{error}</p>
                </div>
            ) : (
                <>
                    {/* Statistics */}
                    <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">

                        {/* Expired */}
                        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.06] p-2.5 sm:p-3">
                            <div className="flex flex-col items-center text-center">
                                <div className="mb-2 rounded-lg bg-red-500/10 p-2">
                                    <AlertTriangle className="h-4 w-4 text-red-400" />
                                </div>

                                <p className="mb-1 text-[10px] font-medium text-[#858585] sm:text-xs">
                                    Expired
                                </p>

                                <p className="text-xl font-bold tabular-nums text-red-400 sm:text-2xl">
                                    {expiredCount}
                                </p>
                            </div>
                        </div>

                        {/* Critical */}
                        <div className="rounded-xl border border-orange-500/20 bg-orange-500/[0.06] p-2.5 sm:p-3">
                            <div className="flex flex-col items-center text-center">
                                <div className="mb-2 rounded-lg bg-orange-500/10 p-2">
                                    <Clock className="h-4 w-4 text-orange-400" />
                                </div>

                                <p className="mb-1 text-[10px] font-medium text-[#858585] sm:text-xs">
                                    Critical
                                </p>

                                <p className="text-xl font-bold tabular-nums text-orange-400 sm:text-2xl">
                                    {criticalCount}
                                </p>
                            </div>
                        </div>

                        {/* Warning */}
                        <div className="rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/[0.05] p-2.5 sm:p-3">
                            <div className="flex flex-col items-center text-center">
                                <div className="mb-2 rounded-lg bg-[#FFC400]/10 p-2">
                                    <Calendar className="h-4 w-4 text-[#FFC400]" />
                                </div>

                                <p className="mb-1 text-[10px] font-medium text-[#858585] sm:text-xs">
                                    Warning
                                </p>

                                <p className="text-xl font-bold tabular-nums text-[#FFC400] sm:text-2xl">
                                    {warningCount}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* View All */}
                    <button
                        onClick={onViewAll}
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD43B] to-[#E6A800] p-3 text-black shadow-md shadow-[#FFC400]/10 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#FFE078] hover:to-[#F0B900] hover:shadow-lg hover:shadow-[#FFC400]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400] focus-visible:ring-offset-2 focus-visible:ring-offset-[#181818]"
                    >
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-sm font-bold">
                            View All Members
                        </span>
                    </button>
                </>
            )}
        </div>
    );
};

export default ExpiringMembersStats;
