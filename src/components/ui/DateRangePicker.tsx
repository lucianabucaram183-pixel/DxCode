import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onChange: (start: string, end: string) => void;
  placeholder?: string;
  alignRight?: boolean;
  align?: 'left' | 'right';
}

export default function DateRangePicker({ startDate, endDate, onChange, placeholder = '请选择日期范围', alignRight, align }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  /** 弹窗展开方向：默认向下，下方空间不足时自动向上 */
  const [popupDir, setPopupDir] = useState<'down' | 'up'>('down');
  /** fixed 定位坐标，避免 absolute 撑开祖先容器 */
  const [popupPos, setPopupPos] = useState<{ top?: number; bottom?: number; left?: number; right?: number }>({});

  // 打开时根据触发框视口位置计算 fixed 坐标，同步执行避免闪烁
  useLayoutEffect(() => {
    if (!isOpen) return;
    const containerRect = containerRef.current?.getBoundingClientRect();
    if (!containerRect) return;
    const isUp = containerRect.bottom + 420 > window.innerHeight - 8;
    setPopupDir(isUp ? 'up' : 'down');
    setPopupPos({
      ...(isUp
        ? { bottom: window.innerHeight - containerRect.top + 4 }
        : { top: containerRect.bottom + 4 }),
      ...(alignRight || align === 'right'
        ? { right: window.innerWidth - containerRect.right }
        : { left: containerRect.left }),
    });
  }, [isOpen, align, alignRight]);

  // Use current date or start date for initial calendar view
  const initialDate = startDate ? new Date(startDate) : new Date();
  const [leftMonth, setLeftMonth] = useState(new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
  
  // Local state for selection before confirming
  const [tempStart, setTempStart] = useState<string>(startDate);
  const [tempEnd, setTempEnd] = useState<string>(endDate);

  useEffect(() => {
    if (isOpen) {
      setTempStart(startDate);
      setTempEnd(endDate);
      const initDate = startDate ? new Date(startDate) : new Date();
      setLeftMonth(new Date(initDate.getFullYear(), initDate.getMonth(), 1));
    }
  }, [isOpen, startDate, endDate]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        popupRef.current &&
        !popupRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDate = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleQuickSelect = (type: string) => {
    const today = new Date();
    let start = new Date();
    let end = new Date();

    switch (type) {
      case 'today':
        break;
      case 'yesterday':
        start.setDate(today.getDate() - 1);
        end.setDate(today.getDate() - 1);
        break;
      case 'thisWeek':
        const day = today.getDay() || 7; 
        start.setDate(today.getDate() - day + 1);
        break;
      case 'lastWeek':
        const lastWeekDay = today.getDay() || 7;
        start.setDate(today.getDate() - lastWeekDay - 6);
        end.setDate(today.getDate() - lastWeekDay);
        break;
      case 'thisMonth':
        start.setDate(1);
        break;
      case 'lastMonth':
        start.setMonth(today.getMonth() - 1, 1);
        end.setMonth(today.getMonth(), 0);
        break;
      case 'last3Months':
        start.setMonth(today.getMonth() - 3);
        break;
      case 'lastHalfYear':
        start.setMonth(today.getMonth() - 6);
        break;
      case 'thisYear':
        start.setMonth(0, 1);
        break;
    }

    const s = formatDate(start);
    const e = formatDate(end);
    setTempStart(s);
    setTempEnd(e);
    onChange(s, e);
    setIsOpen(false);
  };

  const handleDayClick = (dateStr: string) => {
    if (!tempStart || (tempStart && tempEnd)) {
      setTempStart(dateStr);
      setTempEnd('');
    } else {
      if (dateStr < tempStart) {
        setTempEnd(tempStart);
        setTempStart(dateStr);
      } else {
        setTempEnd(dateStr);
      }
    }
  };

  const handleConfirm = () => {
    onChange(tempStart, tempEnd);
    setIsOpen(false);
  };

  const changeMonth = (offset: number) => {
    setLeftMonth(new Date(leftMonth.getFullYear(), leftMonth.getMonth() + offset, 1));
  };

  const changeYear = (offset: number) => {
    setLeftMonth(new Date(leftMonth.getFullYear() + offset, leftMonth.getMonth(), 1));
  };

  const renderCalendar = (baseDate: Date, isRight: boolean = false) => {
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth() + (isRight ? 1 : 0);
    const displayDate = new Date(year, month, 1);
    
    const displayYear = displayDate.getFullYear();
    const displayMonth = displayDate.getMonth();

    const firstDay = new Date(displayYear, displayMonth, 1).getDay();
    const daysInMonth = new Date(displayYear, displayMonth + 1, 0).getDate();
    
    // Adjust first day to make Monday = 0
    const startOffset = firstDay === 0 ? 6 : firstDay - 1;
    
    const days = [];
    for (let i = 0; i < startOffset; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(displayYear, displayMonth, i));
    }

    return (
      <div className="flex-1">
        <div className="flex justify-between items-center mb-2">
          <div className="flex space-x-1">
            {!isRight && (
              <>
                <button type="button" onClick={() => changeYear(-1)} className="p-1 hover:bg-gray-100 rounded"><ChevronsLeft size={14} className="text-gray-400"/></button>
                <button type="button" onClick={() => changeMonth(-1)} className="p-1 hover:bg-gray-100 rounded"><ChevronLeft size={14} className="text-gray-400"/></button>
              </>
            )}
          </div>
          <span className="text-sm font-medium">{displayYear}年 {displayMonth + 1}月</span>
          <div className="flex space-x-1">
            {isRight && (
              <>
                <button type="button" onClick={() => changeMonth(1)} className="p-1 hover:bg-gray-100 rounded"><ChevronRight size={14} className="text-gray-400"/></button>
                <button type="button" onClick={() => changeYear(1)} className="p-1 hover:bg-gray-100 rounded"><ChevronsRight size={14} className="text-gray-400"/></button>
              </>
            )}
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs mb-1">
          {['一', '二', '三', '四', '五', '六', '日'].map(d => <div key={d} className="text-gray-500 py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {days.map((d, i) => {
            if (!d) return <div key={`empty-${i}`} className="py-1" />;
            const dateStr = formatDate(d);
            const isSelected = dateStr === tempStart || dateStr === tempEnd;
            const isInRange = tempStart && tempEnd && dateStr > tempStart && dateStr < tempEnd;
            
            return (
              <div 
                key={dateStr} 
                onClick={() => handleDayClick(dateStr)}
                className={cn(
                  "py-1 rounded cursor-pointer transition-colors",
                  isSelected ? "bg-primary-500 text-white hover:bg-primary-600" : 
                  isInRange ? "bg-primary-50 text-primary-700" : "text-gray-700 hover:bg-gray-100"
                )}
              >
                {d.getDate()}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="relative" ref={containerRef}>
      <div 
        className="flex items-center border border-gray-300 rounded-md px-3 py-2 cursor-pointer hover:border-primary-500 bg-white min-h-[38px]"
        onClick={() => setIsOpen(!isOpen)}
      >
        <CalendarIcon size={16} className="text-gray-400 mr-2" />
        <span className={cn("text-sm flex-1", !startDate && !endDate && "text-gray-400")}>
          {startDate && endDate ? `${startDate} ~ ${endDate}` : placeholder}
        </span>
        {startDate && endDate && (
          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('', '');
            }}
            className="text-gray-400 hover:text-gray-600 ml-2"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          ref={popupRef}
          style={{ position: 'fixed', zIndex: 9999, ...popupPos }}
          className="bg-white border border-gray-200 shadow-lg rounded-md flex w-[600px]"
        >
          {/* Quick Select Sidebar */}
          <div className="w-24 border-r border-gray-100 py-2 flex flex-col">
            {[
              { label: '当天', value: 'today' },
              { label: '昨天', value: 'yesterday' },
              { label: '本周', value: 'thisWeek' },
              { label: '上周', value: 'lastWeek' },
              { label: '本月', value: 'thisMonth' },
              { label: '上月', value: 'lastMonth' },
              { label: '近三个月', value: 'last3Months' },
              { label: '近半年', value: 'lastHalfYear' },
              { label: '今年', value: 'thisYear' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                className="text-left px-4 py-2 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                onClick={() => handleQuickSelect(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Calendar Area */}
          <div className="flex-1 p-4">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <div className="text-sm font-medium text-gray-700">
                {tempStart || '开始日期'} ~ {tempEnd || '结束日期'}
              </div>
            </div>
            
            <div className="flex space-x-4">
              {renderCalendar(leftMonth, false)}
              {renderCalendar(leftMonth, true)}
            </div>

            <div className="mt-4 flex justify-end space-x-2">
              <button 
                type="button"
                className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50"
                onClick={() => setIsOpen(false)}
              >
                取消
              </button>
              <button 
                type="button"
                className="px-3 py-1 text-sm bg-primary-500 text-white rounded hover:bg-primary-600"
                onClick={handleConfirm}
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
