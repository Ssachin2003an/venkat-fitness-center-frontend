import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, X, Info, XCircle } from 'lucide-react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  isVisible: boolean;
  onClose: () => void;
  duration?: number;
}

const Toast: React.FC<ToastProps> = ({
  message,
  type = 'success',
  isVisible,
  onClose,
  duration = 3000,
}) => {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose, duration]);

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-white font-bold" strokeWidth={2.5} />;
      case 'error':
        return <XCircle className="w-5 h-5 text-white" strokeWidth={2.5} />;
      case 'info':
        return <Info className="w-5 h-5 text-white" strokeWidth={2.5} />;
      default:
        return <CheckCircle className="w-5 h-5 text-white font-bold" strokeWidth={2.5} />;
    }
  };

  const getBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-white border-green-200 shadow-green-100/50';
      case 'error':
        return 'bg-white border-red-200 shadow-red-100/50';
      case 'info':
        return 'bg-white border-blue-200 shadow-blue-100/50';
      default:
        return 'bg-white border-green-200 shadow-green-100/50';
    }
  };

  const getIconBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-500';
      case 'info':
        return 'bg-blue-500';
      default:
        return 'bg-green-500';
    }
  };

  if (!isVisible) return null;

  const toastContent = (
    <div className="fixed inset-0 z-[9999] pointer-events-none">
      <div className="absolute bottom-4 right-4 pointer-events-auto animate-slide-in-right">
        <div className={`flex items-center px-5 py-4 rounded-xl shadow-2xl border ${getBgColor()} backdrop-blur-sm transition-all duration-300 hover:shadow-xl`}>
          <div className={`flex items-center justify-center w-9 h-9 rounded-full ${getIconBgColor()} shadow-lg mr-4 flex-shrink-0 transition-transform duration-200 hover:scale-105`}>
            {getIcon()}
          </div>
          <p className="text-gray-800 font-semibold mr-6 text-sm whitespace-nowrap">{message}</p>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 flex-shrink-0 transition-all duration-200 hover:bg-gray-100 rounded-full p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(toastContent, document.body);
};

export default Toast;
