import React, { useState } from 'react';
import { X, Hash, AlertCircle, Save } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';

interface Props {
  merchant: Merchant;
  onClose: () => void;
  onSave: (wechatId: string, alipayId: string, unionpayId: string, douyinId: string) => void;
}

export default function UpdateHuaxiaSubMerchantModal({ merchant, onClose, onSave }: Props) {
  const [wechatId, setWechatId] = useState(merchant.wechatMerchantId || '');
  const [alipayId, setAlipayId] = useState(merchant.alipayMerchantId || '');
  const [unionpayId, setUnionpayId] = useState(merchant.unionpayMerchantId || merchant.thirdPartyMerchantId || '');
  const [douyinId, setDouyinId] = useState(merchant.douyinMerchantId || '');
  const [error, setError] = useState('');

  const handleConfirm = () => {
    const w = wechatId.trim();
    const a = alipayId.trim();
    const u = unionpayId.trim();
    const d = douyinId.trim();

    if (!w && !a && !u && !d) {
      setError('请至少填写一个子商户号');
      return;
    }

    const oldW = (merchant.wechatMerchantId || '').trim();
    const oldA = (merchant.alipayMerchantId || '').trim();
    const oldU = (merchant.unionpayMerchantId || merchant.thirdPartyMerchantId || '').trim();
    const oldD = (merchant.douyinMerchantId || '').trim();

    if (w === oldW && a === oldA && u === oldU && d === oldD) {
      setError('未检测到任何变更，请修改后再保存');
      return;
    }

    onSave(w, a, u, d);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[105] p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100 animate-in zoom-in-95 duration-200">
        {/* 标题栏 */}
        <div className="px-7 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-sm">
              <Hash size={20} />
            </span>
            <div>
              <h3 className="text-lg font-bold text-gray-900">更新商户号</h3>
              <p className="text-xs text-gray-400 mt-0.5">华夏自收单-GT 子商户号资料维护</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* 内容区 */}
        <div className="px-7 py-5 space-y-4">
          {/* 商户身份概要卡片 */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-medium">商户名称：</span>
              <span className="text-gray-900 font-semibold max-w-[280px] truncate text-right">
                {merchant.merchantName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-medium">聚合商户号：</span>
              <span className="font-mono text-gray-700">{merchant.aggregatedMerchantId || '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-medium">所属通道：</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {merchant.channel || '华夏自收单-GT'}
              </span>
            </div>
          </div>

          {/* 微信子商户号 */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              微信子商户号
            </label>
            <input
              type="text"
              value={wechatId}
              onChange={(e) => {
                setWechatId(e.target.value);
                if (error) setError('');
              }}
              placeholder="请输入微信子商户号（如 wx_gt_...）"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition font-mono"
            />
          </div>

          {/* 支付宝子商户号 */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
              支付宝子商户号
            </label>
            <input
              type="text"
              value={alipayId}
              onChange={(e) => {
                setAlipayId(e.target.value);
                if (error) setError('');
              }}
              placeholder="请输入支付宝子商户号（如 2088...）"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition font-mono"
            />
          </div>

          {/* 云闪付子商户号 */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              云闪付子商户号（银联商户号）
            </label>
            <input
              type="text"
              value={unionpayId}
              onChange={(e) => {
                setUnionpayId(e.target.value);
                if (error) setError('');
              }}
              placeholder="请输入云闪付子商户号 / 银联商户号"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition font-mono"
            />
          </div>

          {/* 抖音子商户号 */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
              抖音子商户号
            </label>
            <input
              type="text"
              value={douyinId}
              onChange={(e) => {
                setDouyinId(e.target.value);
                if (error) setError('');
              }}
              placeholder="请输入抖音子商户号"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-500/20 transition font-mono"
            />
          </div>

          {/* 说明提示 */}
          <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50/80 p-3 rounded-xl border border-amber-200/60 leading-relaxed">
            <AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-600" />
            <span>子商户号变更后将同步更新系统商户资料，并在「商户资料变更记录」中自动留存变更明细。</span>
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium">
              <AlertCircle size={14} />
              {error}
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="px-7 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full border border-gray-300 hover:bg-gray-100 text-gray-700 text-sm font-semibold transition"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            className="px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-600/25 flex items-center gap-2 transition active:scale-[0.97]"
          >
            <Save size={15} />
            确认更新
          </button>
        </div>
      </div>
    </div>
  );
}
