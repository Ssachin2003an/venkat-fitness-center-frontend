import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, MapPin, Package, Clock, UserCheck, Timer, ArrowRight, History, FileText } from 'lucide-react';

interface Membership {
    paymentId: number;
    membershipName: string;
    planType: string;
    planCount: number;
    startingDate: string;
    expiryDate: string;
    subscriptionType: string;
    branchName: string;
    notes?: string;
}

interface UpcomingSubscription {
    upcomingSubscriptionId: number;
    membershipName: string;
    planType: string;
    planCount: number;
    scheduledStartDate: string;
    branchName: string;
    paymentId: number;
}

interface MembershipHistoryData {
    memberId: number;
    memberName: string;
    totalMemberships: number;
    joinedDate: string;
    memberships: Membership[];
    upcomingSubscriptions: UpcomingSubscription[];
}

interface MembershipTimelineModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: MembershipHistoryData | null;
    isLoading: boolean;
}

const MembershipTimelineModal: React.FC<MembershipTimelineModalProps> = ({ isOpen, onClose, data, isLoading }) => {
    const formatDate = (dateString: string) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        } catch (e) {
            return dateString;
        }
    };

    const isUpcoming = (paymentId: number) => {
        return data?.upcomingSubscriptions.some(sub => sub.paymentId === paymentId);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={onClose}
                    />
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        className="relative w-full max-w-2xl bg-[#1a1a1a] border border-[#D4AF37] border-opacity-20 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-[#D4AF37] border-opacity-20 bg-gradient-to-r from-[#111827] to-[#1a1a1a] flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                                <div className="p-3 bg-[#D4AF37] bg-opacity-20 rounded-xl">
                                    <History className="h-6 w-6 text-[#D4AF37]" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-white">Membership Timeline</h2>
                                    <p className="text-gray-400 text-sm">Member: {data?.memberName || 'Loading...'}</p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 hover:bg-gray-800 rounded-full transition-colors group"
                            >
                                <X className="h-6 w-6 text-gray-400 group-hover:text-white" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-gray-800">
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center py-20 space-y-4">
                                    <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
                                    <p className="text-gray-400 animate-pulse">Retrieving membership timeline...</p>
                                </div>
                            ) : !data || (data.memberships.length === 0 && !data.joinedDate) ? (
                                <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
                                    <div className="p-4 bg-gray-800 rounded-full">
                                        <History className="h-10 w-10 text-gray-600" />
                                    </div>
                                    <h3 className="text-lg font-medium text-white">No history available</h3>
                                    <p className="text-gray-500 max-w-xs">We couldn't find any membership history for this member.</p>
                                </div>
                            ) : (
                                <div className="relative pt-4 pb-8">
                                    {/* Timeline Vertical Line */}
                                    <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-[#D4AF37] via-[#B8860B] to-[#D4AF37] rounded-full opacity-30" />

                                    <div className="space-y-10 relative">
                                        {(() => {
                                            const upcoming = data.memberships.filter(m => isUpcoming(m.paymentId));
                                            const history = data.memberships.filter(m => !isUpcoming(m.paymentId));

                                            // Sort history ascending (chronological)
                                            const sortedHistory = [...history].sort((a, b) =>
                                                new Date(a.startingDate).getTime() - new Date(b.startingDate).getTime()
                                            );

                                            // Construct the final list: Joined (First) -> History (Asc) -> Upcoming (Last)
                                            return (
                                                <>
                                                    {/* Joined Date Node (SHOUlD BE IN THE STARTING) */}
                                                    {data.joinedDate && (
                                                        <motion.div
                                                            initial={{ opacity: 0, x: -20 }}
                                                            animate={{ opacity: 1, x: 0 }}
                                                            className="flex items-start space-x-6"
                                                        >
                                                            <div className="relative z-10">
                                                                <div className="w-16 h-16 rounded-2xl bg-[#D4AF37] bg-opacity-20 border-4 border-[#1a1a1a] flex items-center justify-center shadow-lg shadow-[#D4AF37]/10">
                                                                    <UserCheck className="h-7 w-7 text-[#D4AF37]" />
                                                                </div>
                                                            </div>
                                                            <div className="flex-1 pt-2">
                                                                <div className="bg-[#111827] p-4 rounded-xl border border-[#D4AF37] border-opacity-20 shadow-xl">
                                                                    <p className="text-[#D4AF37] text-[10px] font-bold uppercase tracking-widest mb-1">Genesis</p>
                                                                    <h3 className="text-lg font-bold text-white">Joined Future Fitness</h3>
                                                                    <div className="flex items-center text-gray-400 mt-2 text-sm">
                                                                        <Calendar className="h-4 w-4 mr-2" />
                                                                        {formatDate(data.joinedDate)}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    )}

                                                    {/* History Items (Sorted Ascending) */}
                                                    {sortedHistory.map((membership, index) => {
                                                        return (
                                                            <React.Fragment key={membership.paymentId}>
                                                                <motion.div
                                                                    initial={{ opacity: 0, x: -20 }}
                                                                    animate={{ opacity: 1, x: 0 }}
                                                                    transition={{ delay: (index + 1) * 0.1 }}
                                                                    className="flex items-start space-x-6"
                                                                >
                                                                    <div className="relative z-10">
                                                                        <div className={`w-16 h-16 rounded-2xl bg-[#D4AF37] bg-opacity-20 border-4 border-[#1a1a1a] flex items-center justify-center shadow-lg ${
                                                                            membership.notes?.toLowerCase().includes('upgrade') 
                                                                            ? 'shadow-amber-500/50 animate-pulse-glow' 
                                                                            : 'shadow-[#D4AF37]/10'
                                                                        }`}>
                                                                            <Package className={`h-7 w-7 ${
                                                                                membership.notes?.toLowerCase().includes('upgrade')
                                                                                ? 'text-amber-400'
                                                                                : 'text-[#D4AF37]'
                                                                            }`} />
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex-1 pt-2 relative">
                                                                        {/* Glowing Left Border for Upgraded Memberships */}
                                                                        {membership.notes?.toLowerCase().includes('upgrade') && (
                                                                            <>
                                                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500 via-yellow-400 to-amber-500 rounded-full animate-glow-pulse" />
                                                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-r from-amber-400 to-transparent animate-shimmer" />
                                                                            </>
                                                                        )}
                                                                        <div className={`bg-[#111827] p-5 rounded-xl border shadow-xl transition-all hover:border-[#D4AF37] hover:border-opacity-40 ${
                                                                            membership.notes?.toLowerCase().includes('upgrade')
                                                                            ? 'border-amber-500/60 shadow-amber-500/20 animate-border-glow'
                                                                            : 'border-[#D4AF37] border-opacity-10'
                                                                        }`}>
                                                                            <div className="flex justify-between items-start mb-3">
                                                                                <div>
                                                                                    <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${
                                                                                        membership.notes?.toLowerCase().includes('upgrade')
                                                                                        ? 'text-amber-400 flex items-center gap-1'
                                                                                        : 'text-[#D4AF37]'
                                                                                    }`}>
                                                                                        {membership.notes?.toLowerCase().includes('upgrade') && (
                                                                                            <span className="animate-bounce">⬆️</span>
                                                                                        )}
                                                                                        {membership.notes?.toLowerCase().includes('upgrade') ? 'UPGRADED' : 'Membership Phase'}
                                                                                    </p>
                                                                                    <h3 className="text-lg font-bold text-white">{membership.membershipName}</h3>
                                                                                </div>
                                                                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-gray-800 text-gray-400 border border-gray-700">
                                                                                    {membership.subscriptionType}
                                                                                </span>
                                                                            </div>

                                                                            <div className="grid grid-cols-2 gap-4 mt-4">
                                                                                <div className="space-y-1">
                                                                                    <p className="text-[10px] text-gray-500 flex items-center uppercase tracking-wider">
                                                                                        <Clock className="h-3 w-3 mr-1" /> Start Date
                                                                                    </p>
                                                                                    <p className="text-white font-semibold text-sm">{formatDate(membership.startingDate)}</p>
                                                                                </div>
                                                                                <div className="space-y-1 text-right">
                                                                                    <p className="text-[10px] text-gray-500 flex items-center justify-end uppercase tracking-wider">
                                                                                        End Date <Timer className="h-3 w-3 ml-1" />
                                                                                    </p>
                                                                                    <p className="text-white font-semibold text-sm">{formatDate(membership.expiryDate)}</p>
                                                                                </div>
                                                                            </div>

                                                                            <div className="mt-4 pt-4 border-t border-gray-800/50">
                                                                                <div className="flex items-center text-xs text-gray-400">
                                                                                    <MapPin className="h-3.5 w-3.5 mr-1 text-red-500" />
                                                                                    {membership.branchName}
                                                                                </div>
                                                                                {membership.notes && (
                                                                                    <div className={`mt-3 flex items-start space-x-2 rounded-lg p-2.5 ${
                                                                                        membership.notes.toLowerCase().includes('upgrade')
                                                                                        ? 'bg-amber-500/10 border border-amber-500/40 animate-slide-in-left'
                                                                                        : 'bg-[#D4AF37]/10 border border-[#D4AF37]/20'
                                                                                    }`}>
                                                                                        <FileText className={`h-3.5 w-3.5 mt-0.5 flex-shrink-0 ${
                                                                                            membership.notes.toLowerCase().includes('upgrade')
                                                                                            ? 'text-amber-400'
                                                                                            : 'text-[#D4AF37]'
                                                                                        }`} />
                                                                                        <p className={`text-xs leading-relaxed ${
                                                                                            membership.notes.toLowerCase().includes('upgrade')
                                                                                            ? 'text-amber-200'
                                                                                            : 'text-gray-300'
                                                                                        }`}>{membership.notes}</p>
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </motion.div>
                                                            </React.Fragment>
                                                        );
                                                    })}

                                                    {/* Upcoming Membership (AT THE VERY LAST) */}
                                                    {upcoming.map((membership, index) => (
                                                        <motion.div
                                                            key={membership.paymentId}
                                                            initial={{ opacity: 0, x: -20 }}
                                                            animate={{ opacity: 1, x: 0 }}
                                                            transition={{ delay: (sortedHistory.length + index + 2) * 0.1 }}
                                                            className="flex items-start space-x-6"
                                                        >
                                                            <div className="relative z-10">
                                                                <div className={`w-16 h-16 rounded-2xl border-4 border-[#1A1F24] flex items-center justify-center shadow-lg ${
                                                                    membership.notes?.toLowerCase().includes('upgrade')
                                                                    ? 'bg-amber-500/20 shadow-amber-500/50 animate-pulse-glow'
                                                                    : 'bg-[#D4AF37]/20 border-[#D4AF37]/40 shadow-[#D4AF37]/20'
                                                                }`}>
                                                                    <Package className={`h-7 w-7 ${
                                                                        membership.notes?.toLowerCase().includes('upgrade')
                                                                        ? 'text-amber-400'
                                                                        : 'text-[#D4AF37] animate-pulse'
                                                                    }`} />
                                                                </div>
                                                            </div>
                                                            <div className="flex-1 pt-2 relative">
                                                                {/* Glowing Left Border for Upgraded Upcoming Memberships */}
                                                                {membership.notes?.toLowerCase().includes('upgrade') && (
                                                                    <>
                                                                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500 via-yellow-400 to-amber-500 rounded-full animate-glow-pulse" />
                                                                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-r from-amber-400 to-transparent animate-shimmer" />
                                                                    </>
                                                                )}
                                                                <div className={`bg-[#23292F] p-5 rounded-xl border shadow-xl transition-all hover:border-gray-700 ${
                                                                    membership.notes?.toLowerCase().includes('upgrade')
                                                                    ? 'border-amber-500/60 shadow-amber-500/20 bg-amber-500/5 animate-border-glow'
                                                                    : 'border-[#D4AF37] shadow-[#D4AF37]/20 bg-[#D4AF37]/10'
                                                                }`}>
                                                                    <div className="flex justify-between items-start mb-3">
                                                                        <div>
                                                                            <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${
                                                                                membership.notes?.toLowerCase().includes('upgrade')
                                                                                ? 'text-amber-400 flex items-center gap-1'
                                                                                : 'text-[#D4AF37]'
                                                                            }`}>
                                                                                {membership.notes?.toLowerCase().includes('upgrade') ? (
                                                                                    <>
                                                                                        <span className="animate-bounce">⬆️</span>
                                                                                        UPGRADED
                                                                                    </>
                                                                                ) : (
                                                                                    '🚀 Upcoming Sub'
                                                                                )}
                                                                            </p>
                                                                            <h3 className="text-lg font-bold text-white">{membership.membershipName}</h3>
                                                                        </div>
                                                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                                            membership.notes?.toLowerCase().includes('upgrade')
                                                                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50'
                                                                            : 'bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50'
                                                                        }`}>
                                                                            {membership.subscriptionType}
                                                                        </span>
                                                                    </div>

                                                                    <div className="grid grid-cols-2 gap-4 mt-4">
                                                                        <div className="space-y-1">
                                                                            <p className="text-[10px] text-gray-500 flex items-center uppercase tracking-wider">
                                                                                <Clock className="h-3 w-3 mr-1" /> Start Date
                                                                            </p>
                                                                            <p className="text-white font-semibold text-sm">{formatDate(membership.startingDate)}</p>
                                                                        </div>
                                                                        <div className="space-y-1 text-right">
                                                                            <p className="text-[10px] text-gray-500 flex items-center justify-end uppercase tracking-wider">
                                                                                End Date <Timer className="h-3 w-3 ml-1" />
                                                                            </p>
                                                                            <p className="text-white font-semibold text-sm">{formatDate(membership.expiryDate)}</p>
                                                                        </div>
                                                                    </div>

                                                                    <div className="mt-4 pt-4 border-t border-gray-800/50">
                                                                        <div className="flex items-center justify-between">
                                                                            <div className="flex items-center text-xs text-gray-400">
                                                                                <MapPin className="h-3.5 w-3.5 mr-1 text-red-500" />
                                                                                {membership.branchName}
                                                                            </div>
                                                                            <div className={`flex items-center text-[10px] font-bold px-2 py-1 rounded ${
                                                                                membership.notes?.toLowerCase().includes('upgrade')
                                                                                ? 'text-amber-400 bg-amber-400/10'
                                                                                : 'text-[#D4AF37] bg-[#D4AF37]/10'
                                                                            }`}>
                                                                                <ArrowRight className="h-3 w-3 mr-1 animate-bounce-x" /> ACTIVE SOON
                                                                            </div>
                                                                        </div>
                                                                        {membership.notes && (
                                                                            <div className={`mt-3 flex items-start space-x-2 rounded-lg p-2.5 ${
                                                                                membership.notes.toLowerCase().includes('upgrade')
                                                                                ? 'bg-amber-500/10 border border-amber-500/40 animate-slide-in-left'
                                                                                : 'bg-[#D4AF37]/10 border border-[#D4AF37]/20'
                                                                            }`}>
                                                                                <FileText className={`h-3.5 w-3.5 mt-0.5 flex-shrink-0 ${
                                                                                    membership.notes.toLowerCase().includes('upgrade')
                                                                                    ? 'text-amber-400'
                                                                                    : 'text-[#D4AF37]'
                                                                                }`} />
                                                                                <p className={`text-xs leading-relaxed ${
                                                                                    membership.notes.toLowerCase().includes('upgrade')
                                                                                    ? 'text-amber-200'
                                                                                    : 'text-gray-300'
                                                                                }`}>{membership.notes}</p>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    ))}
                                                </>
                                            );
                                        })()}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-6 border-t border-[#D4AF37] border-opacity-20 bg-[#111827] flex justify-between items-center">
                            <div className="text-xs text-gray-500">
                                Total <span className="text-[#D4AF37] font-bold">{data?.totalMemberships || 0}</span> membership record{(data?.totalMemberships || 0) !== 1 ? 's' : ''}
                            </div>
                            <button
                                onClick={onClose}
                                className="px-8 py-2.5 bg-[#D4AF37] hover:bg-[#B8860B] text-black font-bold rounded-xl transition-all shadow-lg shadow-[#D4AF37]/20"
                            >
                                Close
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default MembershipTimelineModal;
