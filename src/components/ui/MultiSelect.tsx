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
}

export default function MultiSelect({ options, value, onChange, placeholder = '请选择', searchable = false }: MultiSelectProps) {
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
    <div className="relative" ref={containerRef}>
      <div
        className="flex items-center justify-between w-full border border-gray-300 rounded px-2 py-1 text-sm bg-white cursor-pointer min-h-[32px] hover:border-primary-500 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex flex-wrap gap-1 items-center flex-1 pr-2 overflow-hidden">
          {selectedOptions.length > 0 ? (
            selectedOptions.map(option => (
              <span 
                key={option.value}
                className="inline-flex items-center bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded text-xs group"
              >
                {option.label}
                <button
                  onClick={(e) => removeOption(e, option.value)}
                  className="ml-1 text-gray-400 hover:text-gray-600"
                >
                  <X size={12} />
                </button>
              </span>
            ))
          ) : (
            <span className="text-gray-400">{placeholder}</span>
          )}
        </div>
        <div className="flex items-center text-gray-400 shrink-0">
          <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
          {searchable && (
            <div className="p-2 border-b border-gray-100">
              <div className="flex items-center bg-gray-50 rounded px-2 py-1">
                <Search size={14} className="text-gray-400 mr-1" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="输入搜索..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent text-sm outline-none text-gray-700 placeholder-gray-400"
                  onClick={(e) => e.stopPropagation()}
                />
                {searchQuery && (
                  <button onClick={(e) => { e.stopPropagation(); setSearchQuery(''); }} className="text-gray-400 hover:text-gray-600">
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="max-h-48 overflow-auto">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected = value.includes(option.value);
                return (
                  <div
                    key={option.value}
                    className="flex items-center px-3 py-2 cursor-pointer hover:bg-gray-50 text-sm"
                    onClick={() => toggleOption(option.value)}
                  >
                    <div className={`w-4 h-4 border rounded mr-2 flex items-center justify-center ${isSelected ? 'bg-primary-500 border-primary-500 text-white' : 'border-gray-300'}`}>
                      {isSelected && <Check size={12} />}
                    </div>
                    <span className={isSelected ? 'text-primary-600 font-medium' : 'text-gray-700'}>
                      {option.label}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="px-3 py-4 text-center text-gray-400 text-sm">未找到匹配项</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
