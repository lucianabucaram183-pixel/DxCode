import React from 'react';
import {
  X,
  Building2,
  UserCheck,
  CreditCard,
  Network,
  Clock,
  MapPin,
  Phone,
  FileText,
  Copy,
  Check,
} from 'lucide-react';
import { ZhongyuanLoanIntentItem } from '../../../types/zhongyuanLoan';

interface ZhongyuanLoanDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: ZhongyuanLoanIntentItem | null;
}

export default function ZhongyuanLoanDetailModal({
  isOpen,
  onClose,
  item,
}: ZhongyuanLoanDetailModalProps) {
  const [copiedField, setCopiedField] = React.useState<string | null>(null);

  if (!isOpen || !item) return null;

  const handleCopy = (text: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case '已申请':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case '对接中':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case '已提交':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case '已终止':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      default:
        return 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border-slate-200 dark:border-zinc-700';
    }
  };

  const DetailItem = ({
    label,
    value,
    copyable = false,
    fieldKey = '',
    mono = false,
  }: {
    label: string;
    value?: React.ReactNode;
    copyable?: boolean;
    fieldKey?: string;
    mono?: boolean;
  }) => (
    <div className="flex flex-col gap-1">
      <span className="text-slate-400 dark:text-zinc-500 text-xs">{label}</span>
      <div className="flex items-center gap-1.5 min-h-[22px]">
        <span
          className={`text-slate-800 dark:text-zinc-100 font-semibold text-xs break-all ${
            mono ? 'font-mono' : ''
          }`}
        >
          {value || '—'}
        </span>
        {copyable && value && (
          <button
            type="button"
            onClick={() => handleCopy(String(value), fieldKey)}
            className="text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 cursor-pointer p-0.5 rounded transition-colors"
            title="复制"
          >
            {copiedField === fieldKey ? (
              <Check size={12} className="text-emerald-500" />
            ) : (
              <Copy size={12} />
            )}
          </button>
        )}
      </div>
    </div>
  );

  const SectionCard = ({
    icon,
    title,
    children,
  }: {
    icon: React.ReactNode;
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-800 p-4 space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-200/60 dark:border-zinc-800">
        <span className="text-primary-600 dark:text-primary-400">{icon}</span>
        <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs">{title}</h4>
      </div>
      {children}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 flex items-center justify-center text-primary-600 dark:text-primary-400">
              <Building2 size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {item.merchantName}
                </h3>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadge(
                    item.status
                  )}`}
                >
                  {item.status}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                聚合商户号：{item.aggregatedMerchantId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* 主体滚动区 */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 text-xs">
          {/* 1. 基础商户信息 */}
          <SectionCard icon={<Building2 size={14} />} title="商户经营与申请信息">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <DetailItem
                label="商户名称"
                value={item.merchantName}
                copyable
                fieldKey="merchantName"
              />
              <DetailItem
                label="聚合商户号"
                value={item.aggregatedMerchantId}
                mono
                copyable
                fieldKey="aggId"
              />
              <DetailItem label="申请日期" value={item.applyDate} mono />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <DetailItem label="所属区域" value={item.regionText} />
              <div className="sm:col-span-2">
                <DetailItem label="经营地址" value={item.businessAddress} />
              </div>
            </div>
          </SectionCard>

          {/* 2. 法人与结算人信息 */}
          <SectionCard icon={<UserCheck size={14} />} title="法人与结算人信息">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-white dark:bg-zinc-800 rounded-xl border border-slate-100 dark:border-zinc-700/60 space-y-2">
                <span className="font-bold text-slate-600 dark:text-zinc-300 text-[11px] block">
                  法定代表人
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <DetailItem label="法人姓名" value={item.legalPersonName} />
                  <DetailItem
                    label="联系方式"
                    value={item.legalPersonPhone}
                    mono
                    copyable
                    fieldKey="lpPhone"
                  />
                </div>
              </div>

              <div className="p-3 bg-white dark:bg-zinc-800 rounded-xl border border-slate-100 dark:border-zinc-700/60 space-y-2">
                <span className="font-bold text-slate-600 dark:text-zinc-300 text-[11px] block">
                  结算人信息
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <DetailItem label="结算人姓名" value={item.settlementPersonName} />
                  <DetailItem
                    label="联系方式"
                    value={item.settlementPersonPhone}
                    mono
                    copyable
                    fieldKey="spPhone"
                  />
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 3. 组织归属 */}
          <SectionCard icon={<Network size={14} />} title="组织架构与拓展人员">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <DetailItem label="所属集团" value={item.groupName} />
              <DetailItem label="所属运营中心" value={item.operationCenter} />
              <DetailItem label="所属分公司" value={item.branchCompany} />
              <DetailItem
                label="所属业务员"
                value={
                  item.salespersonPhone
                    ? `${item.salespersonName} (${item.salespersonPhone})`
                    : item.salespersonName
                }
              />
            </div>
          </SectionCard>

          {/* 4. 办理状态与备注 */}
          <SectionCard icon={<Clock size={14} />} title="办理进展与流转备注">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <DetailItem label="当前办理状态" value={item.status} />
              <DetailItem label="最近更新时间" value={item.updateTime} mono />
              <DetailItem label="最近操作人" value={item.operator || '系统'} />
            </div>
            <div className="pt-1">
              <DetailItem label="业务备注" value={item.remark || '无备注信息'} />
            </div>

            {/* 状态流转历史 */}
            {item.statusHistory && item.statusHistory.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-zinc-700/60">
                <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mb-2 block">
                  流转历史记录
                </span>
                <div className="space-y-2">
                  {item.statusHistory.map((h) => (
                    <div
                      key={h.id}
                      className="p-2.5 bg-white dark:bg-zinc-800 rounded-xl border border-slate-100 dark:border-zinc-700/60 flex items-start justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400 font-medium">状态由</span>
                          <span className="font-semibold text-slate-600 dark:text-zinc-300">
                            {h.fromStatus}
                          </span>
                          <span className="text-slate-400 font-medium">变更至</span>
                          <span className="font-bold text-primary-600 dark:text-primary-400">
                            {h.toStatus}
                          </span>
                        </div>
                        {h.remark && (
                          <p className="text-slate-500 dark:text-zinc-400 text-[11px]">
                            {h.remark}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 block">
                          {h.operateTime}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                          {h.operator}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>
        </div>

        {/* 底部 */}
        <div className="flex justify-end px-6 py-3.5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 dark:bg-zinc-700 hover:bg-slate-300 dark:hover:bg-zinc-600 font-bold text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
