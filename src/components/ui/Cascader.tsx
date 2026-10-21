import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { ChevronRight, ChevronDown, X, Check } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface CascaderOption {
  value: string;
  label: string;
  children?: CascaderOption[];
}

interface CascaderProps {
  options: CascaderOption[];
  value: string | string[];
  onChange: (value: any) => void;
  placeholder?: string;
  multiple?: boolean;
  /** 每一级面板顶部显示关键字联想输入框 */
  searchable?: boolean;
}

export default function Cascader({ options, value, onChange, placeholder = '请选择', multiple = false, searchable = false }: CascaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activePath, setActivePath] = useState<CascaderOption[]>([]);
  /** 每一级的联想关键字 */
  const [filters, setFilters] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [popupPos, setPopupPos] = useState<{ top?: number; bottom?: number; left?: number }>({});

  const updatePosition = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const isUp = spaceBelow < 280 && rect.top > 280;
    const estimatedWidth = 576;
    let left = rect.left;
    if (left + estimatedWidth > window.innerWidth - 16) {
      left = Math.max(16, window.innerWidth - estimatedWidth - 16);
    }
    setPopupPos({
      ...(isUp ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
      left,
    });
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleScrollOrResize = () => {
      updatePosition();
    };
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen]);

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

  const handleOptionClick = (option: CascaderOption, level: number, e: React.MouseEvent) => {
    e.stopPropagation();
    
    const newPath = activePath.slice(0, level);
    newPath.push(option);
    setActivePath(newPath);
    // 切换上级后清空下级的联想关键字
    setFilters((prev) => prev.slice(0, level + 1));

    const selectedValue = newPath.map(p => p.label).join('-');
    
    if (multiple) {
      const currentValues = Array.isArray(value) ? value : [];
      if (currentValues.includes(selectedValue)) {
        onChange(currentValues.filter(v => v !== selectedValue));
      } else {
        onChange([...currentValues, selectedValue]);
      }
    } else {
      onChange(selectedValue);
      if (!option.children) {
        setIsOpen(false);
      }
    }
  };

  const renderMenu = (menuOptions: CascaderOption[], level: number) => {
    if (!menuOptions || menuOptions.length === 0) return null;
    
    const activeOption = activePath[level];
    const keyword = (filters[level] || '').trim().toLowerCase();
    const visibleOptions = keyword
      ? menuOptions.filter((o) => o.label.toLowerCase().includes(keyword))
      : menuOptions;

    return (
      <div className="w-48 border-r border-gray-100 py-1 overflow-y-auto max-h-60 custom-scrollbar">
        {searchable && (
          <div className="px-2 pb-1.5 mb-1 border-b border-gray-100">
            <input
              value={filters[level] || ''}
              onChange={(e) => {
                const next = [...filters];
                next[level] = e.target.value;
                setFilters(next);
              }}
              onClick={(e) => e.stopPropagation()}
              placeholder={['输入省/直辖市联想', '输入城市联想', '输入区/县联想'][level] || '输入关键字联想'}
              className="w-full text-xs border border-gray-200 rounded-md px-2 py-1 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20"
            />
          </div>
        )}
        {visibleOptions.length === 0 && (
          <div className="px-4 py-3 text-xs text-gray-400 text-center">无匹配项</div>
        )}
        {visibleOptions.map(option => {
          const isActive = activeOption?.value === option.value;
          const hasChildren = option.children && option.children.length > 0;
          
          // Determine if this option's full path is selected
          const currentPath = [...activePath.slice(0, level), option];
          const optionFullPath = currentPath.map(p => p.label).join('-');
          const isSelected = multiple 
            ? (Array.isArray(value) && value.includes(optionFullPath))
            : value === optionFullPath;
          
          return (
            <div
              key={option.value}
              className={cn(
                "px-4 py-2 text-sm cursor-pointer flex justify-between items-center transition-colors",
                isActive ? "bg-gray-100 font-medium" : "text-gray-700 hover:bg-gray-50"
              )}
              onClick={(e) => {
                handleOptionClick(option, level, e);
              }}
            >
              <div className="flex items-center flex-1 min-w-0">
                {multiple && (
                  <div 
                    className={cn(
                      "w-4 h-4 border rounded mr-2 flex items-center justify-center flex-shrink-0",
                      isSelected ? "bg-primary-500 border-primary-500 text-white" : "border-gray-300 bg-white"
                    )}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOptionClick(option, level, e);
                    }}
                  >
                    {isSelected && <Check size={12} />}
                  </div>
                )}
                <span className={cn("truncate", isSelected && !multiple && "text-primary-600 font-medium")}>
                  {option.label}
                </span>
              </div>
              {hasChildren && <ChevronRight size={14} className={isActive ? "text-gray-600" : "text-gray-400"} />}
            </div>
          );
        })}
      </div>
    );
  };

  const displayValue = () => {
    if (multiple && Array.isArray(value)) {
      return value.length > 0 ? value.join(', ') : '';
    }
    return value as string;
  };

  const hasValue = multiple ? (Array.isArray(value) && value.length > 0) : !!value;

  return (
    <div className="relative" ref={containerRef}>
      <div 
        className="flex items-center justify-between border border-gray-300 rounded-md px-3 py-2 cursor-pointer hover:border-primary-500 bg-white min-h-[38px]"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) setFilters([]);
        }}
      >
        <div className="flex-1 truncate pr-2">
          {hasValue ? (
            <span className="text-sm text-gray-900">{displayValue()}</span>
          ) : (
            <span className="text-sm text-gray-400">{placeholder}</span>
          )}
        </div>
        <div className="flex items-center text-gray-400 flex-shrink-0">
          {hasValue && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onChange(multiple ? [] : '');
                setActivePath([]);
              }}
              className="hover:text-gray-600 p-0.5 rounded-full hover:bg-gray-100 mr-1"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown size={16} className={cn("transition-transform", isOpen && "transform rotate-180")} />
        </div>
      </div>

      {isOpen && (
        <div
          ref={popupRef}
          style={{ top: popupPos.top, bottom: popupPos.bottom, left: popupPos.left }}
          className="fixed z-[9999] bg-white border border-gray-200 shadow-2xl rounded-xl flex animate-in fade-in-50 zoom-in-95 duration-100 overflow-hidden"
        >
          {renderMenu(options, 0)}
          {activePath[0]?.children && renderMenu(activePath[0].children, 1)}
          {activePath[1]?.children && renderMenu(activePath[1].children, 2)}
        </div>
      )}
    </div>
  );
}
