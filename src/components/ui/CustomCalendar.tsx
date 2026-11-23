import React, { useState, useRef, useEffect } from 'react';
import { Calendar } from 'lucide-react';

interface CustomCalendarProps {
  value: string;
  onChange: (date: string) => void;
  minDate?: string;
  initialDate?: string;
  placeholder?: string;
  disabled?: boolean;
}

function getDaysInMonth(dateString?: string) {
  const date = dateString ? new Date(dateString) : new Date();
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const firstDayOfWeek = firstDay.getDay();
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = dateString ? new Date(dateString) : null;
  if (selectedDate) selectedDate.setHours(0, 0, 0, 0);
  for (let i = 0; i < firstDayOfWeek; i++) {
    days.push({ day: 0, disabled: true, date: new Date(year, month, -firstDayOfWeek + i + 1).getTime(), isToday: false, isSelected: false });
  }
  for (let i = 1; i <= daysInMonth; i++) {
    const currentDate = new Date(year, month, i);
    currentDate.setHours(0, 0, 0, 0);
    days.push({
      day: i,
      disabled: false,
      date: currentDate.getTime(),
      isToday: currentDate.getTime() === today.getTime(),
      isSelected: selectedDate ? currentDate.getTime() === selectedDate.getTime() : false
    });
  }
  const remainingCells = 42 - days.length;
  for (let i = 1; i <= remainingCells; i++) {
    days.push({ day: 0, disabled: true, date: new Date(year, month + 1, i).getTime(), isToday: false, isSelected: false });
  }
  return days;
}

const CustomCalendar: React.FC<CustomCalendarProps> = ({ value, onChange, minDate, initialDate, placeholder, disabled }) => {
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // Use initialDate if provided, otherwise use value or current date
  const [monthDate, setMonthDate] = useState(() => {
    if (initialDate) return new Date(initialDate);
    if (value) return new Date(value);
    return new Date();
  });
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setShow(false);
        setShowYearDropdown(false);
        setShowMonthDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const min = minDate ? new Date(minDate).setHours(0, 0, 0, 0) : undefined;

  // Generate year options (from 1950 to current year + 25 years)
  const currentYear = new Date().getFullYear();
  const startYear = 1950;
  const endYear = currentYear + 25;
  const yearOptions = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);

  // Month options
  const monthOptions = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return (
    <div className="relative" ref={ref}>
      <input
        type="text"
        value={value ? (() => {
          try {
            const date = new Date(value);
            return isNaN(date.getTime()) ? '' : date.toLocaleDateString();
          } catch {
            return '';
          }
        })() : ''}
        readOnly
        className="w-full px-5 py-4 pl-12 bg-[#242424] border-2 border-[#D4AF37] border-opacity-30 hover:border-[#D4AF37] hover:border-opacity-50 text-gray-200 font-medium rounded-xl focus:ring-2 focus:ring-[#D4AF37] focus:border-[#D4AF37] transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer"
        placeholder={placeholder || 'Select date'}
        onClick={() => !disabled && setShow(!show)}
        disabled={disabled}
      />
      <div className="absolute left-4 top-0 h-full flex items-center pointer-events-none">
        <Calendar className="h-5 w-5 text-[#D4AF37]" />
      </div>
      {show && (
        <div className="absolute z-50 bottom-full mb-1 w-full bg-[#1a1a1a] rounded-lg shadow-lg border border-[#D4AF37] border-opacity-30 p-3">
          <div className="flex justify-between items-center mb-2">
            <button type="button" className="text-gray-400 hover:text-white p-1" onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>

            <div className="flex items-center space-x-2">
              {/* Month Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  className="text-white font-medium hover:text-[#D4AF37] px-2 py-1 rounded transition-colors"
                  onClick={() => {
                    setShowMonthDropdown(!showMonthDropdown);
                    setShowYearDropdown(false);
                  }}
                >
                  {monthOptions[monthDate.getMonth()]}
                  <svg className="w-4 h-4 inline ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {showMonthDropdown && (
                  <div className="absolute top-full left-0 mt-1 bg-[#242424] border border-[#D4AF37] border-opacity-30 rounded-lg shadow-lg max-h-48 overflow-y-auto z-60 min-w-[120px] hide-scrollbar">
                    {monthOptions.map((month, index) => (
                      <button
                        key={month}
                        type="button"
                        className="block w-full text-left px-3 py-2 text-sm text-white hover:bg-[#D4AF37] hover:text-white transition-colors"
                        onClick={() => {
                          setMonthDate(new Date(monthDate.getFullYear(), index, 1));
                          setShowMonthDropdown(false);
                        }}
                      >
                        {month}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Year Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  className="text-white font-medium hover:text-[#D4AF37] px-2 py-1 rounded transition-colors"
                  onClick={() => {
                    setShowYearDropdown(!showYearDropdown);
                    setShowMonthDropdown(false);
                  }}
                >
                  {monthDate.getFullYear()}
                  <svg className="w-4 h-4 inline ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {showYearDropdown && (
                  <div className="absolute top-full right-0 mt-1 bg-[#242424] border border-[#D4AF37] border-opacity-30 rounded-lg shadow-lg max-h-48 overflow-y-auto z-60 min-w-[80px] hide-scrollbar">
                    {yearOptions.map((year) => (
                      <button
                        key={year}
                        type="button"
                        className="block w-full text-left px-3 py-2 text-sm text-white hover:bg-[#D4AF37] hover:text-white transition-colors"
                        onClick={() => {
                          setMonthDate(new Date(year, monthDate.getMonth(), 1));
                          setShowYearDropdown(false);
                        }}
                      >
                        {year}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button type="button" className="text-gray-400 hover:text-white p-1" onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 mb-1">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
              <div key={day} className="text-center text-xs text-gray-500 font-medium py-1">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {getDaysInMonth(monthDate.toISOString()).map((day, index) => {
              const isBlockedByMin = min !== undefined && day.date < min && !day.disabled;
              return (
                <button
                  key={index}
                  type="button"
                  disabled={day.disabled || (min !== undefined && day.date < min)}
                  className={`py-1 text-sm rounded-md transition-colors ${day.disabled
                      ? 'text-gray-600 cursor-not-allowed'
                      : isBlockedByMin
                        ? 'text-red-500 bg-red-500/10 cursor-not-allowed opacity-50'
                        : 'text-white cursor-pointer hover:bg-[#2a2a2a]'
                    } ${day.isToday ? 'border border-[#D4AF37] text-[#D4AF37]' : ''
                    } ${day.isSelected ? 'bg-[#D4AF37] text-white' : ''
                    }`}
                  onClick={() => {
                    if (!day.disabled && (min === undefined || day.date >= min)) {
                      const selectedDate = new Date(day.date);
                      const year = selectedDate.getFullYear();
                      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                      const dayOfMonth = String(selectedDate.getDate()).padStart(2, '0');
                      const formattedDate = `${year}-${month}-${dayOfMonth}`;
                      onChange(formattedDate);
                      setShow(false);
                    }
                  }}
                >
                  {day.day > 0 ? day.day : ''}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between">
            <button type="button" className="text-sm text-[#D4AF37] hover:text-white" onClick={() => {
              const today = new Date();
              const year = today.getFullYear();
              const month = String(today.getMonth() + 1).padStart(2, '0');
              const dayOfMonth = String(today.getDate()).padStart(2, '0');
              const formattedDate = `${year}-${month}-${dayOfMonth}`;
              onChange(formattedDate);
              setShow(false);
            }}>Today</button>
            <button type="button" className="text-sm text-gray-400 hover:text-white" onClick={() => setShow(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomCalendar;
