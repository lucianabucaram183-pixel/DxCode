import React, { useState } from 'react';
import { X, ShieldAlert, AlertTriangle, Calculator } from 'lucide-react';
import M3Select from '../ui/M3Select';
import {
  AddRiskMerchantPayload,
  GuyueMerchantNature,
  GuyueRiskStatus,
} from '../../types/guyueRiskMerchant';
import {
  BRANCH_OPTIONS,
  GROUP_OPTIONS,
  OP_CENTER_OPTIONS,
} from '../../viewmodels/useGuyueRiskMerchantViewModel';

const RISK_STATUS_SELECT_OPTIONS = [
  { value: '处置中', label: '处置中 (≥60% 超限红线)' },
  { value: '受限', label: '受限 (55%~60% 处置线)' },
  { value: '待恢复', label: '待恢复 (50%~55% 预警线)' },
  { value: '已解除', label: '已解除' },
];

interface AddRiskMerchantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: AddRiskMerchantPayload) => void;
}

export default function AddRiskMerchantModal({
  isOpen,
  onClose,
  onSubmit,
}: AddRiskMerchantModalProps) {
  const [merchantName, setMerchantName] = useState('');
  const [operatingName, setOperatingName] = useState('');
  const [aggregateMerchantNo, setAggregateMerchantNo] = useState('');
  const [thirdPartyMerchantNo, setThirdPartyMerchantNo] = useState('');
  const [merchantNature, setMerchantNature] = useState<GuyueMerchantNature>('企业');
  const [salespersonName, setSalespersonName] = useState('');
  const [branchCompany, setBranchCompany] = useState('河南分公司');
  const [operationCenter, setOperationCenter] = useState('华中运营中心');
  const [groupName, setGroupName] = useState('中原商贸集团');
  const [totalAmount, setTotalAmount] = useState<string>('200000');
  const [creditAmount, setCreditAmount] = useState<string>('120000');
  const [customRatio, setCustomRatio] = useState<string>('60.0');
  const [riskStatus, setRiskStatus] = useState<GuyueRiskStatus>('处置中');
  const [actionTaken, setActionTaken] = useState('限制贷记卡收款，保留借记卡与余额');
  const [remark, setRemark] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  // 联动计算占比
  const handleAmountChange = (newTotal: string, newCredit: string) => {
    setTotalAmount(newTotal);
    setCreditAmount(newCredit);
    const tot = parseFloat(newTotal);
    const crd = parseFloat(newCredit);
    if (!isNaN(tot) && !isNaN(crd) && tot > 0) {
      const calc = Number(((crd / tot) * 100).toFixed(2));
      setCustomRatio(String(calc));
      if (calc >= 60.0) {
        setRiskStatus('处置中');
        setActionTaken('限制贷记卡收款，保留借记卡与余额');
      } else if (calc >= 55.0) {
        setRiskStatus('受限');
        setActionTaken('转人工复核');
      } else {
        setRiskStatus('待恢复');
        setActionTaken('后台与展业端提示业务员关注，防范超限');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchantName.trim()) {
      setFormError('请输入商户名称');
      return;
    }
    if (!operatingName.trim()) {
      setFormError('请输入经营名称');
      return;
    }
    if (!aggregateMerchantNo.trim()) {
      setFormError('请输入聚合商户号');
      return;
    }
    if (!salespersonName.trim()) {
      setFormError('请输入所属业务员姓名');
      return;
    }

    const tot = parseFloat(totalAmount) || 0;
    const crd = parseFloat(creditAmount) || 0;
    const ratio = parseFloat(customRatio) || 0;

    onSubmit({
      merchantName: merchantName.trim(),
      operatingName: operatingName.trim(),
      aggregateMerchantNo: aggregateMerchantNo.trim(),
      thirdPartyMerchantNo: thirdPartyMerchantNo.trim(),
      merchantNature,
      salespersonName: salespersonName.trim(),
      branchCompany,
      operationCenter,
      groupName,
      totalAmount: tot,
      creditAmount: crd,
      creditRatio: ratio,
      riskStatus,
      actionTaken,
      remark: remark.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150 text-xs select-none">
        {/* 顶部标题栏 */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <ShieldAlert size={17} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                手动添加风控商户
              </h3>
              <p className="text-[11px] text-slate-400">
                录入新纳管的风控商户，录入后系统将纳入谷雨计划风控台账持续追踪
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* 滚动表单 */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle size={14} />
              <span>{formError}</span>
            </div>
          )}

          {/* 1. 基础信息 */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs border-l-2 border-primary-500 pl-2">
              商户基础信息
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  商户名称 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="如：郑州多鑫盛宴餐饮管理有限公司"
                  value={merchantName}
                  onChange={(e) => {
                    setMerchantName(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  经营名称 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="如：多鑫海鲜融合料理-郑东新区店"
                  value={operatingName}
                  onChange={(e) => {
                    setOperatingName(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  聚合商户号 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="如：DX8820240901999"
                  value={aggregateMerchantNo}
                  onChange={(e) => {
                    setAggregateMerchantNo(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  三方商户号
                </label>
                <input
                  type="text"
                  placeholder="如：TP892348999999"
                  value={thirdPartyMerchantNo}
                  onChange={(e) => setThirdPartyMerchantNo(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  商户性质 <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-2 pt-1">
                  {(['企业', '个体户', '个人'] as GuyueMerchantNature[]).map((nat) => (
                    <button
                      key={nat}
                      type="button"
                      onClick={() => setMerchantNature(nat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        merchantNature === nat
                          ? 'bg-primary-50 border-primary-500 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300'
                          : 'border-slate-200 dark:border-zinc-700 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {nat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  所属业务员 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="如：张明远"
                  value={salespersonName}
                  onChange={(e) => {
                    setSalespersonName(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>
            </div>
          </div>

          {/* 2. 组织架构归属 */}
          <div className="space-y-3 pt-2">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs border-l-2 border-primary-500 pl-2">
              组织归属
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  所属分公司
                </label>
                <M3Select
                  options={BRANCH_OPTIONS.filter((b) => b.value !== '全部')}
                  value={branchCompany}
                  onChange={(val) => setBranchCompany(val as string)}
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  所属运营中心
                </label>
                <M3Select
                  options={OP_CENTER_OPTIONS.filter((o) => o.value !== '全部')}
                  value={operationCenter}
                  onChange={(val) => setOperationCenter(val as string)}
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  所属集团
                </label>
                <M3Select
                  options={GROUP_OPTIONS.filter((g) => g.value !== '全部')}
                  value={groupName}
                  onChange={(val) => setGroupName(val as string)}
                />
              </div>
            </div>
          </div>

          {/* 3. 交易数据与贷记卡占比 */}
          <div className="space-y-3 pt-2">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs border-l-2 border-primary-500 pl-2 flex items-center justify-between">
              <span>交易与贷记卡风控数据</span>
              <span className="text-[11px] text-slate-400 font-normal flex items-center gap-1">
                <Calculator size={12} />
                输入金额自动推算占比与分档
              </span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  累计交易总额 (元)
                </label>
                <input
                  type="number"
                  min={0}
                  value={totalAmount}
                  onChange={(e) => handleAmountChange(e.target.value, creditAmount)}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  贷记卡交易金额 (元)
                </label>
                <input
                  type="number"
                  min={0}
                  value={creditAmount}
                  onChange={(e) => handleAmountChange(totalAmount, e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  贷记卡占比 (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={customRatio}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomRatio(val);
                    const r = parseFloat(val);
                    if (!isNaN(r)) {
                      if (r >= 60.0) setRiskStatus('处置中');
                      else if (r >= 55.0) setRiskStatus('受限');
                      else setRiskStatus('待恢复');
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-mono font-bold text-rose-600 dark:text-rose-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  初始风控状态
                </label>
                <M3Select
                  options={RISK_STATUS_SELECT_OPTIONS}
                  value={riskStatus}
                  onChange={(val) => setRiskStatus(val as GuyueRiskStatus)}
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  处置执行动作
                </label>
                <input
                  type="text"
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                处置原因与备注
              </label>
              <textarea
                rows={2}
                placeholder="录入风控纳管原因或特殊处置备注..."
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold transition-colors cursor-pointer text-xs"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
            >
              确认添加
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
