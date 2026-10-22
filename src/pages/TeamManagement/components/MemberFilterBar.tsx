import React from 'react';
import { Search, RotateCcw, Plus, ArrowLeftRight, Download, UserPlus } from 'lucide-react';
import M3Select from '../../../components/ui/M3Select';
import DateRangePicker from '../../../components/ui/DateRangePicker';
import { Organization } from '../../../store/useOrgStore';

export interface MemberFilters {
  account: string;
  orgName: string;
  contact: string;
  /** 所属机构（精确匹配组织名称） */
  org: string;
  status: string;
  accountStatus: string;
  /** 注册时间范围 [开始, 结束]，格式 YYYY-MM-DD */
  registerRange: [string, string] | null;
}

export const EMPTY_MEMBER_FILTERS: MemberFilters = {
  account: '',
  orgName: '',
  contact: '',
  org: '',
  status: '',
  accountStatus: '',
  registerRange: null,
};

interface MemberFilterBarProps {
  filters: MemberFilters;
  onChange: (patch: Partial<MemberFilters>) => void;
  onReset: () => void;
  onSearch: () => void;
  /** 全部组织（用于「所属机构」下拉选项） */
  organizations: Organization[];
  /** 批量转移：打开弹窗 */
  onBatchTransfer: () => void;
}

/** 统一输入框样式（MD3） */
const inputCls =
  'w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium text-slate-700 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500';

/** 统一字段标签样式 */
const labelCls = 'block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1.5';

/** 成员筛选栏：MD3 风格（统一 M3Select / DateRangePicker 组件） */
const MemberFilterBar: React.FC<MemberFilterBarProps> = ({
  filters,
  onChange,
  onReset,
  onSearch,
  organizations,
  onBatchTransfer,
}) => {
  const statusOptions = [
    { value: '在职', label: '在职' },
    { value: '离职', label: '离职' },
  ];
  const accountStatusOptions = [
    { value: '正常', label: '正常' },
    { value: '冻结', label: '关停' },
  ];
  const orgOptions = organizations.map((o) => ({ value: o.orgName, label: o.orgName }));

  return (
    <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
      {/* 第一行：账号 / 机构名称 / 联系人 / 所属机构 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className={labelCls}>账号</label>
          <input
            type="text"
            placeholder="请输入"
            className={inputCls}
            value={filters.account}
            onChange={(e) => onChange({ account: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>机构名称</label>
          <input
            type="text"
            placeholder="请输入"
            className={inputCls}
            value={filters.orgName}
            onChange={(e) => onChange({ orgName: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>联系人</label>
          <input
            type="text"
            placeholder="请输入"
            className={inputCls}
            value={filters.contact}
            onChange={(e) => onChange({ contact: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>所属机构</label>
          <M3Select
            value={filters.org}
            placeholder="请选择"
            searchable
            options={orgOptions}
            onChange={(val) => onChange({ org: (val as string) || '' })}
          />
        </div>
      </div>

      {/* 第二行：在职状态 / 账户状态 / 注册时间 + 查询/重置 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
        <div>
          <label className={labelCls}>在职状态</label>
          <M3Select
            value={filters.status}
            placeholder="全部"
            options={statusOptions}
            onChange={(val) => onChange({ status: (val as string) || '' })}
          />
        </div>
        <div>
          <label className={labelCls}>账户状态</label>
          <M3Select
            value={filters.accountStatus}
            placeholder="全部"
            options={accountStatusOptions}
            onChange={(val) => onChange({ accountStatus: (val as string) || '' })}
          />
        </div>
        <div>
          <label className={labelCls}>注册时间</label>
          <DateRangePicker
            startDate={filters.registerRange?.[0] || ''}
            endDate={filters.registerRange?.[1] || ''}
            placeholder="开始日期 → 结束日期"
            onChange={(start, end) =>
              onChange({ registerRange: start && end ? [start, end] : null })
            }
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSearch}
            className="inline-flex items-center gap-1.5 px-6 py-2 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-6 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 active:scale-[0.98] text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-semibold transition-all cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
        </div>
      </div>

      {/* 操作按钮行 */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
        >
          <Plus size={14} />
          新增机构
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-50 dark:bg-primary-950/40 hover:bg-primary-100 dark:hover:bg-primary-900/50 active:scale-[0.98] text-primary-600 dark:text-primary-400 rounded-xl text-xs font-semibold transition-all cursor-pointer"
        >
          <UserPlus size={14} />
          新增业务员
        </button>
        <button
          type="button"
          onClick={onBatchTransfer}
          className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-50 dark:bg-primary-950/40 hover:bg-primary-100 dark:hover:bg-primary-900/50 active:scale-[0.98] text-primary-600 dark:text-primary-400 rounded-xl text-xs font-semibold transition-all cursor-pointer"
        >
          <ArrowLeftRight size={14} />
          批量转移
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-50 dark:bg-primary-950/40 hover:bg-primary-100 dark:hover:bg-primary-900/50 active:scale-[0.98] text-primary-600 dark:text-primary-400 rounded-xl text-xs font-semibold transition-all cursor-pointer"
        >
          <Download size={14} />
          导出
        </button>
      </div>
    </div>
  );
};

export default MemberFilterBar;
