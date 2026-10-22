import React, { useState, useMemo } from 'react';
import { Users, Check } from 'lucide-react';
import { TeamMember, Organization } from '../../../store/useOrgStore';
import MemberOperationButtons from './MemberOperationButtons';
import MemberFilterBar, { MemberFilters, EMPTY_MEMBER_FILTERS } from './MemberFilterBar';
import Pagination from '../../../components/ui/Pagination';

/** 每页条数可选项 */
const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

interface MemberListTabProps {
  members: TeamMember[];
  /** 全部组织（用于「机构等级」关联查询） */
  organizations: Organization[];
  selectedOrgName: string | null;
  selectedOrgLevel: string | null;
  selectedOrgId: string | null;
  /** 选中「业务员」虚拟分支时为 true：仅展示直属该组织的业务员 */
  salesOnly?: boolean;
  /** 成员筛选条件（由外部筛选栏维护，位于卡片之外） */
  filters?: MemberFilters;
  userRole: string;
  onDetail: (member: TeamMember) => void;
  onToggleBusiness: (member: TeamMember) => void;
  onToggleFreeze: (member: TeamMember) => void;
  onTransfer: (member: TeamMember) => void;
  onResign: (member: TeamMember) => void;
  onResetPassword: (member: TeamMember) => void;
}

/** MD3 状态标签（药丸样式） */
const StatusPill: React.FC<{ text: string; tone: 'success' | 'danger' | 'neutral' }> = ({
  text,
  tone,
}) => {
  const toneCls =
    tone === 'success'
      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
      : tone === 'danger'
        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
        : 'bg-slate-500/10 text-slate-500 dark:text-zinc-400 border-slate-500/20';
  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-full font-semibold text-[11px] border ${toneCls}`}
    >
      {text}
    </span>
  );
};

const thCls =
  'px-3 py-3 text-left text-xs font-semibold text-slate-500 dark:text-zinc-400 whitespace-nowrap';
const tdCls = 'px-3 py-3 text-xs text-slate-600 dark:text-zinc-300 align-middle whitespace-nowrap';

const MemberListTab: React.FC<MemberListTabProps> = ({
  members,
  organizations,
  selectedOrgName,
  selectedOrgLevel,
  selectedOrgId,
  salesOnly = false,
  filters = EMPTY_MEMBER_FILTERS,
  userRole,
  onDetail,
  onToggleBusiness,
  onToggleFreeze,
  onTransfer,
  onResign,
  onResetPassword,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  /** orgId → orgLevel 映射（机构等级关联查询） */
  const orgLevelMap = useMemo(() => {
    const map = new Map<string, string>();
    organizations.forEach((o) => map.set(o.id, o.orgLevel));
    return map;
  }, [organizations]);

  const scopedMembers = useMemo(() => {
    if (!selectedOrgName || !selectedOrgLevel) return [];

    // 业务员虚拟分支：仅直属该组织（orgId 精确匹配）的业务员，不含下级组织成员
    if (salesOnly && selectedOrgId) {
      return members.filter((m) => m.orgId === selectedOrgId && m.role === '业务员');
    }

    if (selectedOrgLevel === '集团') {
      return members.filter((m) => m.parentGroup === selectedOrgName);
    }
    if (selectedOrgLevel === '运营中心') {
      return members.filter((m) => m.parentCenter === selectedOrgName);
    }
    if (selectedOrgLevel === '分公司') {
      return members.filter((m) => m.parentCompany === selectedOrgName);
    }
    if (selectedOrgId) {
      return members.filter((m) => m.orgId === selectedOrgId);
    }
    return [];
  }, [members, selectedOrgName, selectedOrgLevel, selectedOrgId, salesOnly]);

  const filteredMembers = useMemo(() => {
    return scopedMembers.filter((m) => {
      if (filters.account && !m.account.includes(filters.account)) return false;
      if (filters.orgName && !m.orgName.includes(filters.orgName)) return false;
      if (filters.contact && !m.name.includes(filters.contact)) return false;
      if (filters.org && m.orgName !== filters.org) return false;
      if (filters.status && m.status !== filters.status) return false;
      if (filters.accountStatus && m.accountStatus !== filters.accountStatus) return false;
      if (filters.registerRange) {
        const [start, end] = filters.registerRange;
        const join = m.joinTime; // YYYY-MM-DD
        if (start && join < start) return false;
        if (end && join > end) return false;
      }
      return true;
    });
  }, [scopedMembers, filters]);

  /** 勾选的成员（跨页保留） */
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  const allChecked = filteredMembers.length > 0 && filteredMembers.every((m) => checkedIds.has(m.id));
  const someChecked = filteredMembers.some((m) => checkedIds.has(m.id)) && !allChecked;

  const toggleRow = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (allChecked) filteredMembers.forEach((m) => next.delete(m.id));
      else filteredMembers.forEach((m) => next.add(m.id));
      return next;
    });
  };

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const pagedMembers = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredMembers.slice(start, start + pageSize);
  }, [filteredMembers, safePage, pageSize]);

  if (!selectedOrgName || !selectedOrgLevel) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-zinc-500">
        <Users size={36} strokeWidth={1.5} />
        <div className="mt-3 text-xs">请选择组织节点</div>
      </div>
    );
  }

  return (
    <div className="pb-3">
      <div className="overflow-x-auto">
        <table className="min-w-[1520px] w-full text-xs">
          <thead className="bg-[#f8faff] dark:bg-zinc-800/50">
            <tr>
              <th className={`${thCls} w-[40px]`}>
                <button
                  type="button"
                  onClick={toggleAll}
                  aria-label="全选"
                  className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                    allChecked
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : someChecked
                      ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-500'
                      : 'bg-white dark:bg-zinc-800 border-slate-300 dark:border-zinc-600 hover:border-primary-400'
                  }`}
                >
                  {allChecked && <Check size={11} strokeWidth={3} />}
                  {someChecked && <span className="w-2 h-0.5 bg-primary-600 dark:bg-primary-400 rounded-full" />}
                </button>
              </th>
              <th className={`${thCls} w-[48px]`}>序号</th>
              <th className={`${thCls} w-[120px]`}>账号</th>
              <th className={`${thCls} w-[130px]`}>机构名称</th>
              <th className={`${thCls} w-[80px]`}>联系人</th>
              <th className={`${thCls} w-[90px]`}>机构等级</th>
              <th className={`${thCls} w-[120px]`}>推荐方名称</th>
              <th className={`${thCls} w-[110px]`}>所属分公司</th>
              <th className={`${thCls} w-[120px]`}>所属运营中心</th>
              <th className={`${thCls} w-[110px]`}>所属集团</th>
              <th className={`${thCls} w-[100px]`}>注册时间</th>
              <th className={`${thCls} w-[80px]`}>总入网数</th>
              <th className={`${thCls} w-[80px]`}>总锁客数</th>
              <th className={`${thCls} w-[84px]`}>在职状态</th>
              <th className={`${thCls} w-[84px]`}>账户状态</th>
              <th
                className={`${thCls} w-[110px] text-right sticky right-0 bg-[#f8faff] dark:bg-[#27272a]`}
                style={{ boxShadow: '-1px 0 0 rgba(148,163,184,0.2)' }}
              >
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
            {pagedMembers.length === 0 ? (
              <tr>
                <td colSpan={16}>
                  <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-zinc-500">
                    <Users size={32} strokeWidth={1.5} />
                    <div className="mt-2 text-xs">暂无团队成员数据</div>
                  </div>
                </td>
              </tr>
            ) : (
              pagedMembers.map((m, idx) => (
                <tr
                  key={m.id}
                  className="group hover:bg-slate-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                >
                  <td className={tdCls}>
                    <button
                      type="button"
                      aria-label={`选择 ${m.name}`}
                      onClick={() => toggleRow(m.id)}
                      className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                        checkedIds.has(m.id)
                          ? 'bg-primary-600 border-primary-600 text-white'
                          : 'bg-white dark:bg-zinc-800 border-slate-300 dark:border-zinc-600 hover:border-primary-400'
                      }`}
                    >
                      {checkedIds.has(m.id) && <Check size={11} strokeWidth={3} />}
                    </button>
                  </td>
                  <td className={tdCls}>{(safePage - 1) * pageSize + idx + 1}</td>
                  <td className={`${tdCls} font-mono`}>{m.account}</td>
                  <td className={tdCls}>{m.orgName}</td>
                  <td className={tdCls}>
                    <button
                      type="button"
                      onClick={() => onDetail(m)}
                      className="font-semibold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
                    >
                      {m.name}
                    </button>
                  </td>
                  <td className={tdCls}>{orgLevelMap.get(m.orgId) || '—'}</td>
                  <td className={tdCls}>{m.referrerName || '—'}</td>
                  <td className={tdCls}>{m.parentCompany}</td>
                  <td className={tdCls}>{m.parentCenter}</td>
                  <td className={tdCls}>{m.parentGroup}</td>
                  <td className={tdCls}>{m.joinTime}</td>
                  <td className={tdCls}>{m.networkCount ?? '—'}</td>
                  <td className={tdCls}>{m.lockCount ?? '—'}</td>
                  <td className={tdCls}>
                    <StatusPill text={m.status} tone={m.status === '在职' ? 'success' : 'neutral'} />
                  </td>
                  <td className={tdCls}>
                    <StatusPill
                      text={m.accountStatus === '冻结' ? '关停' : m.accountStatus}
                      tone={m.accountStatus === '正常' ? 'success' : 'danger'}
                    />
                  </td>
                  <td
                    className={`${tdCls} text-right sticky right-0 bg-white dark:bg-zinc-900 group-hover:bg-slate-50/70 dark:group-hover:bg-zinc-800/30`}
                    style={{ boxShadow: '-1px 0 0 rgba(148,163,184,0.2)' }}
                  >
                    <MemberOperationButtons
                      member={m}
                      userRole={userRole}
                      onDetail={onDetail}
                      onToggleBusiness={onToggleBusiness}
                      onToggleFreeze={onToggleFreeze}
                      onTransfer={onTransfer}
                      onResign={onResign}
                      onResetPassword={onResetPassword}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30 shadow-2xs overflow-hidden">
        <Pagination
          totalItems={filteredMembers.length}
          pageSize={pageSize}
          currentPage={safePage}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
        />
      </div>
    </div>
  );
};

export default MemberListTab;
