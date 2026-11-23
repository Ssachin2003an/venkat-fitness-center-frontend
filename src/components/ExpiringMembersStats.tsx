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

const ExpiringMembersStats: React.FC<ExpiringMembersStatsProps> = ({ selectedBranch, onViewAll }) => {
    const [expiringMembers, setExpiringMembers] = useState<ExpiringMember[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
    }, [selectedBranch]);

    const calculateDaysRemaining = (expiryDate: string): number => {
        const expiry = new Date(expiryDate);
        const today = new Date();
        const diffTime = expiry.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    // Filter members by selected branch
    const filteredMembers = selectedBranch === 'All Branches'
        ? expiringMembers
        : expiringMembers.filter(member => member.branchName === selectedBranch);

    // Calculate stats
    const expiredCount = filteredMembers.filter(m => calculateDaysRemaining(m.expiryDate) < 0).length;
    const criticalCount = filteredMembers.filter(m => {
        const days = calculateDaysRemaining(m.expiryDate);
        return days >= 0 && days <= 3;
    }).length;
    const warningCount = filteredMembers.filter(m => {
        const days = calculateDaysRemaining(m.expiryDate);
        return days > 3 && days <= 7;
    }).length;

    return (
        <div className="bg-[#1a1a1a] rounded-xl shadow-sm border border-[#D4AF37] border-opacity-20 p-4 h-fit">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                    <div className="bg-orange-600 bg-opacity-20 p-2 rounded-full">
                        <AlertTriangle className="h-5 w-5 text-orange-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">Expiring Members</h3>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-3">
                    <div className="animate-pulse bg-gray-700 h-16 rounded-lg"></div>
                    <div className="animate-pulse bg-gray-700 h-16 rounded-lg"></div>
                    <div className="animate-pulse bg-gray-700 h-16 rounded-lg"></div>
                </div>
            ) : error ? (
                <div className="text-center py-8">
                    <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
                    <p className="text-red-400 text-sm">{error}</p>
                </div>
            ) : (
                <>
                    {/* Stats Grid */}
                    <div className="grid grid-cols-3 gap-2 mb-3">
                        {/* Expired */}
                        <div className="bg-[#1a1a1a] rounded-lg p-3 border border-[#D4AF37] border-opacity-20">
                            <div className="flex flex-col items-center text-center">
                                <div className="bg-red-500/20 p-1.5 rounded-lg mb-1.5">
                                    <AlertTriangle className="h-4 w-4 text-red-400" />
                                </div>
                                <p className="text-gray-400 text-xs mb-0.5">Expired</p>
                                <p className="text-xl font-bold text-red-400">{expiredCount}</p>
                            </div>
                        </div>

                        {/* Critical (≤3 days) */}
                        <div className="bg-[#1a1a1a] rounded-lg p-3 border border-[#D4AF37] border-opacity-20">
                            <div className="flex flex-col items-center text-center">
                                <div className="bg-orange-500/20 p-1.5 rounded-lg mb-1.5">
                                    <Clock className="h-4 w-4 text-orange-400" />
                                </div>
                                <p className="text-gray-400 text-xs mb-0.5">Critical</p>
                                <p className="text-xl font-bold text-orange-400">{criticalCount}</p>
                            </div>
                        </div>

                        {/* Warning (4-7 days) */}
                        <div className="bg-[#1a1a1a] rounded-lg p-3 border border-[#D4AF37] border-opacity-20">
                            <div className="flex flex-col items-center text-center">
                                <div className="bg-yellow-500/20 p-1.5 rounded-lg mb-1.5">
                                    <Calendar className="h-4 w-4 text-yellow-400" />
                                </div>
                                <p className="text-gray-400 text-xs mb-0.5">Warning</p>
                                <p className="text-xl font-bold text-yellow-400">{warningCount}</p>
                            </div>
                        </div>
                    </div>

                    {/* View All Button */}
                    <button
                        onClick={onViewAll}
                        className="w-full bg-orange-600 hover:bg-orange-700 text-white p-3 rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-105 hover:shadow-lg"
                    >
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        <span className="text-sm font-medium">View All Members</span>
                    </button>
                </>
            )}
        </div>
    );
};

export default ExpiringMembersStats;
