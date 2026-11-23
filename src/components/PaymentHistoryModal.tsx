import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CreditCard, Smartphone, Banknote, Calendar, IndianRupee, FileText, MapPin, Package, Clock } from 'lucide-react';
import { fetchUpcomingSubscriptionsByMember } from '../utils/apiConfig';

interface PaymentHistory {
  paymentId: number;
  invoiceNumber: string;
  amountPaid: number;
  remainingAmount: number;
  totalAmount: number;
  paymentMethod: string; // Changed from union type to string to support multiple methods
  paymentDate: string;
  notes: string;
  branchName: string;
  planType: string;
}

interface UpcomingSubscription {
  id: number;
  startDate: string;
  planType: string;
  branchName: string;
}

interface PaymentHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  memberName?: string;
  memberId?: number;
  paymentHistories: PaymentHistory[];
  isLoading?: boolean;
  error?: string | null;
}

const PaymentHistoryModal: React.FC<PaymentHistoryModalProps> = ({
  isOpen,
  onClose,
  memberName = "John Doe",
  memberId,
  paymentHistories = [],
  isLoading = false,
  error = null
}) => {
  const [upcomingSubscriptions, setUpcomingSubscriptions] = useState<UpcomingSubscription[]>([]);
  const [isLoadingUpcoming, setIsLoadingUpcoming] = useState(false);

  // Fetch upcoming subscriptions when modal opens
  useEffect(() => {
    if (isOpen && memberId) {
      fetchUpcomingSubscriptions();
    }
  }, [isOpen, memberId]);

  const fetchUpcomingSubscriptions = async () => {
    if (!memberId) return;
    
    try {
      setIsLoadingUpcoming(true);
      const response = await fetchUpcomingSubscriptionsByMember(memberId);
      setUpcomingSubscriptions(response.upcomingSubscriptions || []);
    } catch (error) {
      console.error('Error fetching upcoming subscriptions:', error);
      setUpcomingSubscriptions([]);
    } finally {
      setIsLoadingUpcoming(false);
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    });
  };

  const getPaymentMethodBadge = (method: string) => {
    const styles = {
      Card: 'bg-[#D4AF37]/20 text-[#D4AF37] border-[#D4AF37]/30',
      UPI: 'bg-green-100 text-green-800 border-green-200',
      Cash: 'bg-orange-100 text-orange-800 border-orange-200'
    };

    const icons = {
      Card: <CreditCard className="h-3 w-3" />,
      UPI: <Smartphone className="h-3 w-3" />,
      Cash: <Banknote className="h-3 w-3" />
    };

    const methodName = method.trim() as 'Card' | 'UPI' | 'Cash';

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${styles[methodName] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
        {icons[methodName] || <IndianRupee className="h-3 w-3" />}
        {methodName}
      </span>
    );
  };

  const isMultiplePaymentMethod = (method: string) => {
    return method && method.includes(',');
  };

  const renderPaymentMethod = (paymentMethod: string) => {
    if (!paymentMethod) {
      return <span className="text-gray-400">N/A</span>;
    }

    // Check if it's multiple payment methods (contains comma)
    if (isMultiplePaymentMethod(paymentMethod)) {
      const methods = paymentMethod.split(',').map(m => m.trim());
      
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold text-purple-400 uppercase tracking-wide">Multiple Methods</span>
          </div>
          <div className="bg-[#1A1F25] rounded-lg p-3 border border-purple-500/30 space-y-2">
            {methods.map((method, index) => {
              const [methodName, amount] = method.split(':').map(s => s.trim());
              const icons = {
                Card: <CreditCard className="h-4 w-4 text-[#D4AF37]" />,
                UPI: <Smartphone className="h-4 w-4 text-green-400" />,
                Cash: <Banknote className="h-4 w-4 text-orange-400" />
              };
              
              const icon = icons[methodName as keyof typeof icons] || <IndianRupee className="h-4 w-4 text-gray-400" />;
              
              return (
                <div key={index} className="flex items-center justify-between py-2 px-3 bg-[#23292F] rounded-lg hover:bg-[#2A3037] transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-gray-700/50 rounded">
                      {icon}
                    </div>
                    <span className="text-white font-medium text-sm">{methodName}</span>
                  </div>
                  <span className="text-green-400 font-semibold flex items-center">
                    <IndianRupee className="h-3 w-3 mr-0.5" />
                    {parseFloat(amount).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Single payment method
    return (
      <div className="flex items-center gap-2">
        {getPaymentMethodBadge(paymentMethod)}
      </div>
    );
  };

  const backdropVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 }
  };

  const modalVariants = {
    hidden: {
      opacity: 0,
      scale: 0.8,
      y: 50
    },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        type: "spring" as const,
        stiffness: 300,
        damping: 30
      }
    },
    exit: {
      opacity: 0,
      scale: 0.8,
      y: 50,
      transition: {
        duration: 0.2
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            className="relative w-full max-w-2xl max-h-[90vh] bg-[#2A3037] border border-gray-700 rounded-xl shadow-2xl overflow-hidden"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-700 bg-gradient-to-r from-[#23292F] to-[#2A3037]">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-[#7BC843]/20 rounded-lg">
                  <IndianRupee className="h-6 w-6 text-[#7BC843]" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Payment History</h2>
                  <p className="text-sm text-gray-400">Member: {memberName}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Upcoming Subscriptions Card */}
            {(isLoadingUpcoming || upcomingSubscriptions.length > 0) && (
              <div className="px-6 py-4 border-b border-gray-700">
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-[#D4AF37]/20 to-purple-600/20 border border-[#D4AF37]/30 rounded-xl p-4"
                >
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="p-2 bg-[#D4AF37]/20 rounded-lg">
                      <Clock className="h-5 w-5 text-[#D4AF37]" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">Upcoming Subscription</h3>
                      <p className="text-sm text-gray-300">Next subscription renewal</p>
                    </div>
                  </div>
                  
                  {isLoadingUpcoming ? (
                    <div className="bg-[#1A1F25]/50 rounded-lg p-4 border border-[#D4AF37]/20">
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-2 border-[#D4AF37] border-t-transparent mr-3"></div>
                        <p className="text-gray-300">Loading upcoming subscriptions...</p>
                      </div>
                    </div>
                  ) : (
                    upcomingSubscriptions.map((subscription) => (
                      <div key={subscription.id} className="bg-[#1A1F25]/50 rounded-lg p-4 border border-[#D4AF37]/20">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-xs text-gray-300 mb-1 uppercase tracking-wide">Plan Type</p>
                            <p className="text-white font-semibold flex items-center">
                              <Package className="h-4 w-4 mr-2 text-[#D4AF37]" />
                              {subscription.planType}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-xs text-gray-300 mb-1 uppercase tracking-wide">Branch</p>
                            <p className="text-white font-semibold flex items-center">
                              <MapPin className="h-4 w-4 mr-2 text-[#D4AF37]" />
                              {subscription.branchName}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-xs text-gray-300 mb-1 uppercase tracking-wide">Start Date</p>
                            <p className="text-white font-semibold flex items-center">
                              <Calendar className="h-4 w-4 mr-2 text-[#D4AF37]" />
                              {new Date(subscription.startDate).toLocaleDateString('en-US', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </p>
                          </div>
                        </div>
                        
                        {/* Countdown or status indicator */}
                        <div className="mt-3 pt-3 border-t border-[#D4AF37]/20">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-300">Status</span>
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/30">
                              📅 Scheduled
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </motion.div>
              </div>
            )}

            {/* Payment History List */}
            <div className="p-6">
              <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                {isLoading ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#7BC843] border-t-transparent mx-auto mb-4"></div>
                    <p className="text-gray-400">Loading payment history...</p>
                  </div>
                ) : error ? (
                  <div className="text-center py-12">
                    <div className="p-4 bg-gray-700/50 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                      <IndianRupee className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">No Payment History Found</h3>
                    <p className="text-gray-400">This member doesn't have any payment records yet.</p>
                  </div>
                ) : paymentHistories.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="p-4 bg-gray-700/50 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                      <IndianRupee className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">No Payment History</h3>
                    <p className="text-gray-400">This invoice doesn't have any payment records yet.</p>
                  </div>
                ) : (
                  paymentHistories.map((payment, index) => (
                    <motion.div
                      key={payment.paymentId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-[#23292F] border border-gray-700 rounded-xl p-6 hover:bg-[#2A3037] transition-colors duration-200"
                    >
                      {/* Payment Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-[#7BC843]/20 rounded-lg">
                            <Calendar className="h-5 w-5 text-[#7BC843]" />
                          </div>
                          <div>
                            <p className="text-white font-semibold text-lg">
                              {formatDate(payment.paymentDate)}
                            </p>
                            <p className="text-sm text-gray-400 font-mono">
                              {payment.invoiceNumber}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {/* Payment Status Badge */}
                          <div>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              payment.remainingAmount === 0 
                                ? 'bg-green-100 text-green-800 border border-green-200' 
                                : payment.amountPaid > 0 
                                ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                                : 'bg-red-100 text-red-800 border border-red-200'
                            }`}>
                              {payment.remainingAmount === 0 ? '✓ Fully Paid' : payment.amountPaid > 0 ? '⚠ Partial' : '⏳ Pending'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Payment Method Display */}
                      <div className="mb-4">
                        {renderPaymentMethod(payment.paymentMethod)}
                      </div>

                      {/* Payment Details Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                        {/* Left Column */}
                        <div className="space-y-4">
                          <div>
                            <p className="text-sm text-gray-400 mb-1 flex items-center">
                              <IndianRupee className="h-3 w-3 mr-1" />
                              Amount Paid
                            </p>
                            <p className="text-xl font-bold text-green-400">
                              ₹{payment.amountPaid.toLocaleString()}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-sm text-gray-400 mb-1 flex items-center">
                              <Package className="h-3 w-3 mr-1" />
                              Plan Type
                            </p>
                            <p className="text-white font-medium">
                              {payment.planType}
                            </p>
                          </div>
                        </div>

                        {/* Right Column */}
                        <div className="space-y-4">
                          <div>
                            <p className="text-sm text-gray-400 mb-1 flex items-center">
                              <IndianRupee className="h-3 w-3 mr-1" />
                              Remaining Amount
                            </p>
                            <p className={`text-xl font-bold ${payment.remainingAmount > 0 ? 'text-red-400' : 'text-gray-400'}`}>
                              ₹{payment.remainingAmount.toLocaleString()}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-sm text-gray-400 mb-1 flex items-center">
                              <MapPin className="h-3 w-3 mr-1" />
                              Branch
                            </p>
                            <p className="text-white font-medium">
                              {payment.branchName}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Total Amount */}
                      <div className="mb-4 p-3 bg-[#2A3037] rounded-lg border border-gray-600">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-400">Total Amount</span>
                          <span className="text-lg font-bold text-white flex items-center">
                            <IndianRupee className="h-4 w-4 mr-1" />
                            {payment.totalAmount.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Notes Section */}
                      {payment.notes && payment.notes.trim() !== '' && (
                        <div className="mt-4 p-3 bg-[#1A1F25] rounded-lg border-l-4 border-[#7BC843]">
                          <p className="text-sm text-gray-400 mb-1 flex items-center">
                            <FileText className="h-3 w-3 mr-1" />
                            Notes
                          </p>
                          <p className="text-gray-300 text-sm leading-relaxed">
                            {payment.notes}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  ))
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-700 bg-[#23292F]">
              <div className="flex justify-end">
                <button
                  onClick={onClose}
                  className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors duration-200"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PaymentHistoryModal;
