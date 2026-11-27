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
        return <CheckCircle className="h-5 w-5" strokeWidth={2.4} />;
      case 'error':
        return <XCircle className="h-5 w-5" strokeWidth={2.4} />;
      case 'info':
        return <Info className="h-5 w-5" strokeWidth={2.4} />;
      default:
        return <CheckCircle className="h-5 w-5" strokeWidth={2.4} />;
    }
  };

  const getToastClass = () => {
    switch (type) {
      case 'success':
        return 'vfc-toast-success';
      case 'error':
        return 'vfc-toast-error';
      case 'info':
        return 'vfc-toast-info';
      default:
        return 'vfc-toast-success';
    }
  };

  const getIconClass = () => {
    switch (type) {
      case 'success':
        return 'bg-vfc-success/15 text-[#5FD16F]';
      case 'error':
        return 'bg-red-500/15 text-red-400';
      case 'info':
        return 'bg-vfc-yellow/15 text-vfc-yellow';
      default:
        return 'bg-vfc-success/15 text-[#5FD16F]';
    }
  };

  if (!isVisible) return null;

  const toastContent = (
    <div className="pointer-events-none fixed inset-0 z-[9999]">
      <div className="pointer-events-auto absolute bottom-4 right-4 max-sm:left-4 max-sm:right-4">
        <div
          role={type === 'error' ? 'alert' : 'status'}
          className={`vfc-toast items-center ${getToastClass()} max-sm:max-w-none`}
        >
          <div className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${getIconClass()}`}>
            {getIcon()}
          </div>
          <p className="mr-2 min-w-0 flex-1 text-sm font-semibold leading-snug text-white">{message}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss notification"
            className="flex-shrink-0 rounded-full p-1 text-vfc-grey transition-colors duration-200 hover:bg-vfc-hover hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(toastContent, document.body);
};

export default Toast;