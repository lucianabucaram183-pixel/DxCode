import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search, X } from 'lucide-react';

export interface M3SelectOption {
  value: string;
  label: string;
  /** 选项级禁用：置灰且不可选中 */
  disabled?: boolean;
  /** 禁用原因（鼠标悬浮提示） */
  disabledTip?: string;
}

export interface M3SelectProps {
  value: string | string[];
  onChange: (val: string | string[]) => void;
  options: M3SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  multiple?: boolean;
  className?: string;
  /** 下拉菜单位置：自动 / 上方 / 下方（默认下方） */
  dropdownPlacement?: 'auto' | 'top' | 'bottom';
}

export default function M3Select({
  value,
  onChange,
  options,
  placeholder = '请选择',
  disabled = false,
  searchable = true,
  multiple = false,
  className = '',
  dropdownPlacement = 'bottom'
}: M3SelectProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number; width: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // 多选模式下的已选集合
  const selectedValues = multiple ? (Array.isArray(value) ? value : []) : [];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      // 下拉菜单通过 portal 渲染在 body 下，需同时判断菜单容器
      if (
        ref.current &&
        !ref.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (open && searchable && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [open, searchable]);

  // 下拉菜单通过 portal 渲染到 body，按触发框位置计算 fixed 定位，避免被弹窗/滚动容器裁剪或遮挡
  const computePosition = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuHeight = menuRef.current?.offsetHeight ?? 240;
    let top = rect.bottom + 6;
    const useTop =
      dropdownPlacement === 'top' ||
      (dropdownPlacement === 'auto' && window.innerHeight - rect.bottom < menuHeight + 12);
    if (useTop) top = rect.top - menuHeight - 6;
    setCoords({ top, left: rect.left, width: rect.width });
  }, [dropdownPlacement]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    computePosition();
  }, [open, computePosition, options.length]);

  useEffect(() => {
    if (!open) return;
    const handler = () => computePosition();
    window.addEventListener('scroll', handler, true);
    window.addEventListener('resize', handler);
    return () => {
      window.removeEventListener('scroll', handler, true);
      window.removeEventListener('resize', handler);
    };
  }, [open, computePosition]);

  const safeOptions = Array.isArray(options) ? options : [];
  const selectedOpt = !multiple ? safeOptions.find((o) => o && o.value === value) : undefined;

  const filteredOptions = safeOptions.filter(
    (opt) =>
      opt &&
      (!searchTerm ||
        String(opt.label || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(opt.value || '').toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const showSearch = searchable && safeOptions.length >= 3;

  return (
    <div ref={ref} className={`relative w-full text-xs ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setOpen(!open);
            if (open && !multiple) setSearchTerm('');
          }
        }}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 bg-white dark:bg-zinc-800 border rounded-xl font-semibold transition-all outline-none text-left cursor-pointer shadow-2xs ${
          disabled
            ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-zinc-800/40 border-slate-200 dark:border-zinc-700/60 text-slate-500'
            : open
            ? 'border-primary-500 ring-2 ring-primary-500/20 text-slate-900 dark:text-white'
            : 'border-slate-300 dark:border-zinc-700 hover:border-primary-400 text-slate-800 dark:text-zinc-200'
        }`}
      >
        <div className="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
          {multiple && selectedValues.length > 0
            ? selectedValues.map((v) => {
                const opt = safeOptions.find((o) => o && o.value === v);
                return (
                  <span
                    key={v}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(selectedValues.filter((sv) => sv !== v));
                    }}
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-primary-50 text-primary-700 text-xs font-medium border border-primary-200 cursor-pointer hover:bg-primary-100 transition-colors"
                  >
                    {opt?.label || v}
                    <X size={11} className="shrink-0" />
                  </span>
                );
              })
            : !multiple && selectedOpt
            ? <span className="font-bold text-slate-900 dark:text-white truncate">{selectedOpt.label}</span>
            : <span className="text-slate-400 font-normal truncate">{placeholder}</span>}
        </div>
        <ChevronDown
          size={16}
          className={`text-slate-400 transition-transform duration-200 shrink-0 ml-1 ${open ? 'rotate-180 text-primary-500' : ''}`}
        />
      </button>

      {open && !disabled && coords && createPortal(
        <div
          ref={menuRef}
          style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width }}
          className="z-[1000] bg-white dark:bg-zinc-800 rounded-2xl border border-slate-200/80 dark:border-zinc-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 max-h-64 flex flex-col text-xs p-1.5"
        >
          {showSearch && (
            <div className="px-0.5 pb-1.5 mb-1 border-b border-slate-100 dark:border-zinc-700/80 sticky top-0 z-10 bg-white dark:bg-zinc-800">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="输入关键字搜索..."
                  className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 font-medium"
                />
              </div>
            </div>
          )}

          <div className="overflow-y-auto custom-scrollbar flex-1 max-h-52 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-center text-slate-400 text-xs font-medium">未找到匹配的选项</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = multiple ? selectedValues.includes(opt.value) : opt.value === value;
                const isDisabled = !!opt.disabled;
                return (
                  <div
                    key={opt.value}
                    title={isDisabled ? opt.disabledTip : undefined}
                    onClick={() => {
                      if (isDisabled) return;
                      if (multiple) {
                        const next = isSelected
                          ? selectedValues.filter((v) => v !== opt.value)
                          : [...selectedValues, opt.value];
                        onChange(next);
                      } else {
                        onChange(opt.value);
                        setOpen(false);
                        setSearchTerm('');
                      }
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg transition-colors ${
                      isDisabled
                        ? 'cursor-not-allowed opacity-40 text-slate-400 dark:text-zinc-500'
                        : isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/60 font-semibold text-primary-600 dark:text-primary-400 cursor-pointer'
                        : 'hover:bg-slate-100 dark:hover:bg-zinc-700/80 text-slate-700 dark:text-zinc-300 cursor-pointer'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && !isDisabled && <Check size={15} className="text-primary-600 dark:text-primary-400 shrink-0" />}
                  </div>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
