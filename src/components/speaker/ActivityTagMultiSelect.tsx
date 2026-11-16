import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Check,
  ChevronDown,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { useBankActivityStore } from '../../store/useBankActivityStore';

export interface ActivityTagOption {
  id: string;
  tagName: string;
  supportedChannel: string;
  status: 'active' | 'inactive';
  label: string; // 格式化展示：活动标签名称（所属通道）
}

export interface ActivityTagMultiSelectProps {
  value: string[]; // 选中的 label 列表，如 ['新客立减（易生）', '中信银行绿色家电惠民补贴（中信）']
  onChange: (val: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

// 系统兜底内置活动标签数据源，确保即便 tags 库未初始化也能完整展示各通道活动标签
const FALLBACK_ACTIVITY_TAGS: ActivityTagOption[] = [
  {
    id: 'tag-seed-01',
    tagName: '新客立减',
    supportedChannel: '易生',
    status: 'active',
    label: '新客立减（易生）',
  },
  {
    id: 'tag-seed-02',
    tagName: '中信银行绿色家电惠民补贴',
    supportedChannel: '中信',
    status: 'active',
    label: '中信银行绿色家电惠民补贴（中信）',
  },
  {
    id: 'tag-seed-03',
    tagName: '国通-GY消费立减专项',
    supportedChannel: '国通-GY',
    status: 'active',
    label: '国通-GY消费立减专项（国通-GY）',
  },
  {
    id: 'tag-seed-04',
    tagName: '银盛微信立减金惠享活动',
    supportedChannel: '银盛',
    status: 'active',
    label: '银盛微信立减金惠享活动（银盛）',
  },
  {
    id: 'tag-seed-05',
    tagName: '富友商户专享立减金',
    supportedChannel: '富友',
    status: 'inactive',
    label: '富友商户专享立减金（富友）',
  },
  {
    id: 'tag-seed-06',
    tagName: '拉卡拉暖心惠民补贴',
    supportedChannel: '拉卡拉',
    status: 'active',
    label: '拉卡拉暖心惠民补贴（拉卡拉）',
  },
  {
    id: 'tag-seed-07',
    tagName: '中投云闪付随机立减',
    supportedChannel: '中投',
    status: 'active',
    label: '中投云闪付随机立减（中投）',
  },
  {
    id: 'tag-seed-08',
    tagName: '通用活动（全通道）',
    supportedChannel: '全通道',
    status: 'active',
    label: '通用活动（全通道）',
  },
];

export default function ActivityTagMultiSelect({
  value = [],
  onChange,
  placeholder = '请选择关联活动标签（支持搜索活动名称）',
  disabled = false,
  className = '',
}: ActivityTagMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // 从银行活动系统 Store 订阅实时标签列表
  const systemTags = useBankActivityStore((state) => state.tags || []);

  // 融合系统实时标签与内置标签（已停用/已删除历史标签也可支持选择）
  const allTagOptions = useMemo<ActivityTagOption[]>(() => {
    const map = new Map<string, ActivityTagOption>();

    FALLBACK_ACTIVITY_TAGS.forEach((tag) => {
      map.set(tag.label, tag);
    });

    systemTags.forEach((tag) => {
      const label = `${tag.tagName}（${tag.supportedChannel || '通用通道'}）`;
      map.set(label, {
        id: tag.id,
        tagName: tag.tagName,
        supportedChannel: tag.supportedChannel || '通用通道',
        status: tag.status || 'active',
        label,
      });
    });

    // 若当前 value 中存在历史老标签，确保也作为可选项回显
    value.forEach((valStr) => {
      if (!map.has(valStr)) {
        map.set(valStr, {
          id: `custom-${valStr}`,
          tagName: valStr.replace(/（.*）$/, ''),
          supportedChannel: '历史通道',
          status: 'inactive',
          label: valStr,
        });
      }
    });

    return Array.from(map.values());
  }, [systemTags, value]);

  // 根据关键字过滤活动名称或所属通道
  const filteredTags = useMemo(() => {
    if (!keyword.trim()) return allTagOptions;
    const kw = keyword.trim().toLowerCase();
    return allTagOptions.filter(
      (t) =>
        t.tagName.toLowerCase().includes(kw) ||
        t.supportedChannel.toLowerCase().includes(kw) ||
        t.label.toLowerCase().includes(kw)
    );
  }, [allTagOptions, keyword]);

  // 点击外部关闭
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = (label: string) => {
    const exists = value.includes(label);
    const next = exists ? value.filter((v) => v !== label) : [...value, label];
    onChange(next);
  };

  const handleSelectAll = () => {
    onChange(filteredTags.map((t) => t.label));
  };

  const handleClear = () => {
    onChange([]);
  };

  const handleRemoveChip = (e: React.MouseEvent, label: string) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== label));
  };

  return (
    <div ref={containerRef} className={`relative text-xs ${className}`}>
      {/* 触发器按键 */}
      <div
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 transition-all outline-none ${
          disabled
            ? 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed border-slate-200 dark:border-zinc-700'
            : isOpen
            ? 'border-primary-500 ring-2 ring-primary-500/20 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-100 cursor-pointer'
            : 'border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 hover:border-primary-400 text-slate-800 dark:text-zinc-100 cursor-pointer'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          {value.length === 0 ? (
            <div className="flex items-center gap-2 text-slate-400 dark:text-zinc-500">
              <Tag size={13} className="shrink-0" />
              <span>{placeholder}</span>
            </div>
          ) : (
            value.map((tagLabel) => (
              <span
                key={tagLabel}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-medium bg-primary-50 text-primary-700 border border-primary-200 dark:bg-primary-950/60 dark:text-primary-300 dark:border-primary-800"
              >
                <span>{tagLabel}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={(e) => handleRemoveChip(e, tagLabel)}
                    className="hover:text-primary-900 dark:hover:text-white"
                  >
                    <X size={11} />
                  </button>
                )}
              </span>
            ))
          )}
        </div>

        <ChevronDown
          size={14}
          className={`text-slate-400 shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </div>

      {/* 下拉面板 */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-2 w-full min-w-[340px] max-w-lg bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-700 shadow-2xl z-50 p-3 space-y-3 animate-in fade-in zoom-in-95 duration-150">
          {/* 搜索框 */}
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索活动名称或所属通道..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs text-slate-900 dark:text-white outline-none focus:border-primary-500"
            />
          </div>

          {/* 快捷操作栏 */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 border-b border-slate-100 dark:border-zinc-800 pb-2">
            <span>找到 {filteredTags.length} 个活动标签</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
              >
                全选当前
              </button>
              <span>|</span>
              <button
                type="button"
                onClick={handleClear}
                className="text-slate-500 hover:text-slate-700 dark:hover:text-zinc-300 hover:underline cursor-pointer"
              >
                清空
              </button>
            </div>
          </div>

          {/* 标签列表 */}
          <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
            {filteredTags.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                未搜索到匹配的活动标签
              </div>
            ) : (
              filteredTags.map((tag) => {
                const isSelected = value.includes(tag.label);
                return (
                  <div
                    key={tag.id}
                    onClick={() => handleToggle(tag.label)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-primary-50/70 text-primary-900 dark:bg-primary-950/40 dark:text-primary-200'
                        : 'hover:bg-slate-50 dark:hover:bg-zinc-800/60 text-slate-700 dark:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-primary-600 border-primary-600 text-white'
                            : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                        }`}
                      >
                        {isSelected && <Check size={11} strokeWidth={3} />}
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-xs truncate">{tag.tagName}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300 border border-slate-200/60 dark:border-zinc-700 shrink-0">
                          {tag.supportedChannel}
                        </span>
                      </div>
                    </div>

                    {tag.status === 'inactive' && (
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium shrink-0 ml-2">
                        已停用
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* 确认按钮 */}
          <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex justify-end">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-4 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold cursor-pointer shadow-xs"
            >
              完成选择 ({value.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
