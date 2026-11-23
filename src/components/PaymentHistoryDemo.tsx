import React, { useState } from 'react';
import PaymentHistoryModal from './PaymentHistoryModal';
import { History } from 'lucide-react';

const PaymentHistoryDemo: React.FC = () => {
  const [showModal, setShowModal] = useState(false);

  const sampleData = [
    {
      paymentDate: "2025-09-02T13:07:00.88639",
      amountPaid: 14600.00,
      remainingAmount: 0.00,
      totalAmount: 18000.00,
      paymentMethod: "Card" as const
    },
    {
      paymentDate: "2025-09-01T23:26:54.044808",
      amountPaid: 200.00,
      remainingAmount: 14600.00,
      totalAmount: 18000.00,
      paymentMethod: "UPI" as const
    },
    {
      paymentDate: "2025-09-01T23:26:37.258863",
      amountPaid: 500.00,
      remainingAmount: 14800.00,
      totalAmount: 18000.00,
      paymentMethod: "UPI" as const
    },
    {
      paymentDate: "2025-09-01T23:15:44.638856",
      amountPaid: 200.00,
      remainingAmount: 15300.00,
      totalAmount: 18000.00,
      paymentMethod: "Cash" as const
    }
  ];

  return (
    <div className="p-8 bg-black min-h-screen">
      <div className="max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6">Payment History Modal Demo</h1>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-6 py-3 bg-[#7BC843] hover:bg-[#6AB732] text-black rounded-lg font-medium transition-colors duration-200"
        >
          <History className="h-5 w-5" />
          <span>Show Payment History</span>
        </button>
      </div>

      <PaymentHistoryModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        memberName="John Doe"
        invoiceNumber="INV-2025-09-70100"
        totalAmount={18000.00}
        paymentHistories={sampleData}
        isLoading={false}
        error={null}
      />
    </div>
  );
};

export default PaymentHistoryDemo;
