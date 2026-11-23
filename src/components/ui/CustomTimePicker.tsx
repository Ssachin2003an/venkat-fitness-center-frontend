import React, { useState, useRef, useEffect } from 'react';
import { Clock } from 'lucide-react';

interface CustomTimePickerProps {
  value: string;
  onChange: (time: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const CustomTimePicker: React.FC<CustomTimePickerProps> = ({ value, onChange, placeholder, disabled }) => {
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setShow(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Generate time options in 30-minute intervals
  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute of [0, 30]) {
        const hourString = hour.toString().padStart(2, '0');
        const minuteString = minute.toString().padStart(2, '0');
        const timeString = `${hourString}:${minuteString}`;
        const displayTime = new Date(`2000-01-01T${timeString}:00`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        options.push({ value: timeString, display: displayTime });
      }
    }
    return options;
  };

  const formatDisplayTime = (timeString: string) => {
    if (!timeString) return '';
    try {
      return new Date(`2000-01-01T${timeString}:00`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return timeString;
    }
  };

  return (
    <div className="relative" ref={ref}>
      <input
        type="text"
        value={formatDisplayTime(value)}
        readOnly
        className="w-full px-5 py-4 pl-12 bg-[#2A3037] border-2 border-gray-600 hover:border-gray-500 text-gray-200 font-medium rounded-xl focus:ring-2 focus:ring-[#7BC843] focus:border-[#7BC843] transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer"
        placeholder={placeholder || 'Select time'}
        onClick={() => !disabled && setShow(!show)}
        disabled={disabled}
      />
      <div className="absolute left-4 top-0 h-full flex items-center pointer-events-none">
        <Clock className="h-5 w-5 text-[#7BC843]" />
      </div>
      {show && (
        <div className="absolute z-50 bottom-full mb-1 w-64 max-h-48 overflow-y-auto bg-[#2A3037] rounded-lg shadow-lg border border-gray-700 p-3">
          <div className="grid grid-cols-2 gap-2">
            {generateTimeOptions().map((option, index) => (
              <button
                key={index}
                type="button"
                className={`px-3 py-2 text-sm rounded-md text-white hover:bg-[#353c45] transition-colors ${
                  value === option.value ? 'bg-[#7BC843] text-white' : ''
                }`}
                onClick={() => {
                  onChange(option.value);
                  setShow(false);
                }}
              >
                {option.display}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomTimePicker;