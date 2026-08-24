import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Check, ChevronDown, X, Search } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
}

export default function MultiSelect({ options, value, onChange, placeholder = '请选择', searchable = false, disabled = false }: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen, searchable]);

  const filteredOptions = useMemo(() => {
    if (!searchQuery) return options;
    const q = searchQuery.toLowerCase();
    return options.filter(o => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
  }, [options, searchQuery]);

  const toggleOption = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter(v => v !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  const removeOption = (e: React.MouseEvent, optionValue: string) => {
    e.stopPropagation();
    onChange(value.filter(v => v !== optionValue));
  };

  const selectedOptions = value
    .map(v => options.find(o => o.value === v))
    .filter((o): o is Option => !!o);

  return (
    <div className="relative text-xs" ref={containerRef}>
      <div
        className={`flex items-center justify-between w-full border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 min-h-[34px] bg-slate-50 dark:bg-zinc-800 transition-all ${
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'cursor-pointer hover:border-primary-400 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20'
        } ${isOpen ? 'ring-2 ring-primary-500/20 border-primary-500' : ''}`}
        onClick={() => { if (!disabled) setIsOpen(!isOpen); }}
      >
        <div className="flex flex-wrap gap-1.5 items-center flex-1 pr-2 overflow-hidden">
          {selectedOptions.length > 0 ? (
            selectedOptions.map(option => (
              <span 
                key={option.value}
                className="inline-flex items-center gap-1 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 border border-primary-200/60 dark:border-primary-800/60 px-2 py-0.5 rounded-lg text-[11px] font-semibold group"
              >
                {option.label}
                <button
                  type="button"
                  onClick={(e) => removeOption(e, option.value)}
                  className="text-primary-400 hover:text-rose-500 cursor-pointer ml-0.5"
                >
                  <X size={11} />
                </button>
              </span>
            ))
          ) : (
            <span className="text-slate-400 dark:text-zinc-500">{placeholder}</span>
          )}
        </div>
        <div className="flex items-center gap-1 text-slate-400 dark:text-zinc-500 shrink-0">
          {selectedOptions.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="p-0.5 hover:text-slate-600 dark:hover:text-zinc-300 cursor-pointer rounded"
              title="清空已选"
            >
              <X size={13} />
            </button>
          )}
          <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-primary-500' : ''}`} />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-[80] w-full mt-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {searchable && (
            <div className="p-2 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/40">
              <div className="flex items-center bg-white dark:bg-zinc-800 rounded-xl px-2.5 py-1 border border-slate-200/80 dark:border-zinc-700">
                <Search size={13} className="text-slate-400 mr-1.5 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="输入关键字搜索..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent text-xs outline-none text-slate-700 dark:text-zinc-200 placeholder-slate-400"
                  onClick={(e) => e.stopPropagation()}
                />
                {searchQuery && (
                  <button onClick={(e) => { e.stopPropagation(); setSearchQuery(''); }} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected = value.includes(option.value);
                return (
                  <div
                    key={option.value}
                    className={`flex items-center px-2.5 py-1.5 rounded-xl cursor-pointer transition-colors text-xs ${
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                    }`}
                    onClick={() => toggleOption(option.value)}
                  >
                    <div className={`w-4 h-4 rounded-md mr-2 flex items-center justify-center border transition-all ${
                      isSelected
                        ? 'bg-primary-500 border-primary-500 text-white'
                        : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                    }`}>
                      {isSelected && <Check size={11} strokeWidth={3} />}
                    </div>
                    <span className="truncate flex-1">
                      {option.label}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="px-3 py-4 text-center text-slate-400 dark:text-zinc-500 text-xs italic">
                未找到匹配项
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
