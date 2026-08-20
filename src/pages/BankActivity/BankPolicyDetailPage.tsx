import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import {
  FileSpreadsheet,
  ArrowLeft,
  Edit,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  TableProperties,
  Info,
  CheckCircle,
} from 'lucide-react';

export default function BankPolicyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { policies } = useBankActivityStore();

  const policy = policies.find((p) => p.id === id);

  if (!policy) {
    return (
      <div className="p-12 text-center space-y-4">
        <div className="text-slate-400 text-sm">未找到相关政策数据</div>
        <button
          type="button"
          onClick={() => navigate('/bank-activity/policies')}
          className="inline-flex items-center gap-1 px-4 py-2 bg-primary-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft size={14} />
          返回政策列表
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-5xl">
      {/* 顶部操作区 */}
      <div className="flex items-center justify-end">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/bank-activity/policies')}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            <ArrowLeft size={13} />
            返回列表
          </button>
          <button
            type="button"
            onClick={() => navigate(`/bank-activity/policies/edit/${policy.id}`)}
            className="inline-flex items-center gap-1 px-4 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-xs"
          >
            <Edit size={13} />
            编辑政策
          </button>
        </div>
      </div>

      {/* 头部卡片 */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary-500/10 text-primary-500 rounded-2xl">
              <FileSpreadsheet size={26} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                {policy.activityName}
              </h1>
              <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                <span className="font-semibold text-slate-600 dark:text-zinc-300">
                  {policy.institution}
                </span>
                <span>·</span>
                <span>{policy.region}</span>
                <span>·</span>
                <span className="font-mono">{policy.validityPeriod}</span>
              </div>
            </div>
          </div>

          <span className="px-3 py-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold rounded-xl text-xs">
            {policy.status === 'success' ? '已生效运行' : policy.status === 'registering' ? '火热报名中' : '政策准备中'}
          </span>
        </div>

        <p className="text-xs text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-2xl border border-slate-100 dark:border-zinc-700/60 leading-relaxed">
          {policy.introduction || '暂无政策简介说明。'}
        </p>
      </div>

      {/* 政策核心参数网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 基本属性 */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm flex items-center gap-2">
            <Layers size={16} className="text-primary-500" />
            基本政策规格
          </h3>

          <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">活动标签</span>
              <span className="font-semibold text-purple-600 dark:text-purple-400">{policy.bankActivityTag || '—'}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">所属通道</span>
              <span className="font-semibold">{policy.channel || '全部'}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">适用范围</span>
              <span>{policy.scope}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">适用客群对象</span>
              <span>{policy.targetAudience}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">政策生效时间</span>
              <span className="font-mono">{policy.effectiveTime || '—'}</span>
            </div>
          </div>
        </div>

        {/* 补贴方式与机制 */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm flex items-center gap-2">
            <Sparkles size={16} className="text-primary-500" />
            补贴方式与结算机制
          </h3>

          <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">补贴模式</span>
              <span className="font-bold text-primary-600 dark:text-primary-400">{policy.subsidyMode}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">补贴周期</span>
              <span>{policy.subsidyCycle || '按月结算'}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">补贴费率及方式</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{policy.subsidyRateMethod || '—'}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">补贴类型</span>
              <span>{policy.subsidyType || '手续费阶梯减免'}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">新客活动政策</span>
              <span>{policy.newCustomerPolicy || '—'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 阶梯考核明细表 */}
      {policy.tieredAssessments && policy.tieredAssessments.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm flex items-center gap-2">
            <TableProperties size={16} className="text-primary-500" />
            商户月日均阶梯考核与补贴上限明细
          </h3>

          <div className="border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-zinc-700">
                <tr>
                  <th className="p-3.5 text-center w-16">阶梯序号</th>
                  <th className="p-3.5">月日均流水考核区间</th>
                  <th className="p-3.5">单户月度补贴额度上限</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {policy.tieredAssessments.map((t, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                    <td className="p-3.5 text-center font-mono font-bold text-primary-500">
                      第 {idx + 1} 档
                    </td>
                    <td className="p-3.5 font-medium">{t.assessment}</td>
                    <td className="p-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                      {t.limit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 须知与说明 */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-3 text-xs">
        <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm flex items-center gap-2">
          <Info size={16} className="text-primary-500" />
          政策须知与报名流程
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-100 dark:border-zinc-700/50 space-y-1">
            <span className="font-bold text-slate-800 dark:text-zinc-200 block">政策须知</span>
            <p className="text-slate-500 dark:text-zinc-400 leading-relaxed">
              {policy.policyNotes || '请确保交易流水真实合规，严禁套现。'}
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-100 dark:border-zinc-700/50 space-y-1">
            <span className="font-bold text-slate-800 dark:text-zinc-200 block">报名材料与流程</span>
            <p className="text-slate-500 dark:text-zinc-400 leading-relaxed">
              {policy.registrationNotes || '业务员提报 -> 支行审核 -> 系统激活额度'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
