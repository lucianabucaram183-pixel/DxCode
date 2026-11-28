import React, { useState } from 'react';
import { X, Hash, AlertCircle, ShieldAlert } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { getMerchantDevices, type MerchantDevice } from '../../utils/merchantDevices';
import {
  queryAlipayTerminalBound,
  unbindAlipayTerminal,
  bindAlipayTerminal,
} from '../../services/alipayTerminalService';

interface Props {
  merchant: Merchant;
  onClose: () => void;
  onSave: (
    thirdPartyId: string,
    wechatId: string,
    alipayId: string,
    unionpayId: string,
    douyinId: string,
    terminalNotice?: string
  ) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

/** 识别商户绑定的碰一下云音箱设备 */
function findTouchSpeaker(merchant: Merchant): MerchantDevice | undefined {
  const devices = getMerchantDevices(merchant);
  const found = devices.find(
    (d) => d.type?.includes('碰一下云音箱') || d.type === '碰一下云音箱'
  );
  if (found) return found;

  // 兜底：兼容历史字段
  const hasSpeaker =
    merchant.deviceTypes?.some((t) => t.includes('碰一下云音箱')) ||
    merchant.deviceInfo?.includes('碰一下云音箱');
  if (hasSpeaker) {
    return {
      qrCodeId: merchant.qrCodeId || '—',
      sn: merchant.deviceInfo?.startsWith('SN')
        ? merchant.deviceInfo
        : `SN-SPK-${merchant.id.padStart(6, '0')}`,
      type: '碰一下云音箱',
    };
  }
  return undefined;
}

export default function UpdateThirdPartyMerchantModal({
  merchant,
  onClose,
  onSave,
  showToast,
}: Props) {
  const isGuotong = merchant.channel === '国通';
  // 需求 1：自动将列表中已有的商户号完整回显带入弹框中
  const [thirdPartyId, setThirdPartyId] = useState(merchant.thirdPartyMerchantId || '');
  const [wechatId, setWechatId] = useState(merchant.wechatMerchantId || '');
  const [alipayId, setAlipayId] = useState(merchant.alipayMerchantId || '');
  const [unionpayId, setUnionpayId] = useState(merchant.unionpayMerchantId || '');
  const [douyinId, setDouyinId] = useState(isGuotong ? merchant.douyinMerchantId || '' : '');

  // 表单校验与加载态
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 终端绑定失败报警弹框状态
  const [bindErrorModal, setBindErrorModal] = useState<{
    deviceSn: string;
    subMerchantId: string;
    subCode: string;
    subMsg: string;
  } | null>(null);

  // 检测是否绑定碰一下云音箱
  const touchSpeaker = findTouchSpeaker(merchant);

  /** 核心保存处理逻辑 (严格对应业务需求第 1 ~ 7 点) */
  const handleConfirmSave = async () => {
    const tpId = thirdPartyId.trim();
    const wxId = wechatId.trim();
    const aliId = alipayId.trim();
    const upId = unionpayId.trim();
    const dyId = douyinId.trim();

    // 1. 三方商户号为必填项校验
    if (!tpId) {
      setErrorMsg('三方商户号为必填项，请输入三方商户号');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);

    try {
      // 2. 判断商户如绑定设备为碰一下云音箱，则进行第 3 点和第 7 点，否则直接保存，流程结束。
      if (!touchSpeaker) {
        onSave(tpId, wxId, aliId, upId, dyId);
        showToast(`商户「${merchant.merchantName}」三方商户号更新成功`, 'success');
        onClose();
        return;
      }

      const speakerSn = touchSpeaker.sn || `SN-${merchant.id}`;
      const oldAlipayId = (merchant.alipayMerchantId || '').trim();
      const hasAlipayChanged = aliId !== oldAlipayId;

      // ================= 分支 1：支付宝子商户号发生了变化 (新号 ≠ 原号) =================
      if (hasAlipayChanged) {
        // 3. 根据原支付宝子商户号查询支付宝接口，是否绑定有终端；如有绑定进入第 4 点，否则进入第 5 点
        if (oldAlipayId) {
          const queryRes = await queryAlipayTerminalBound(oldAlipayId, speakerSn);
          if (queryRes.isBound) {
            // 4. 使用原支付宝子商户号和 SN 调用支付宝解绑接口，然后进入第 5 点
            await unbindAlipayTerminal(oldAlipayId, speakerSn);
          }
        }

        // 5. 判断此次是否有变更支付宝子商户号；如更新了有效的支付宝子商户号则调用支付宝终端绑定接口进行绑定，并进入第 6 点，否则直接保存
        if (aliId) {
          const bindRes = await bindAlipayTerminal(aliId, speakerSn);

          // 6. 根据支付宝绑定接口进行返回绑定结果
          if (bindRes.success) {
            // 绑定成功则返回终端绑定成功
            onSave(
              tpId,
              wxId,
              aliId,
              upId,
              dyId,
              `碰一下云音箱(SN:${speakerSn})已同步成功绑定至支付宝子商户号「${aliId}」`
            );
            showToast(
              `商户「${merchant.merchantName}」三方商户号更新成功，碰一下云音箱终端绑定成功！`,
              'success'
            );
            onClose();
            return;
          } else {
            // 否则弹框显示终端绑定失败，并根据支付宝报错信息返回具体错误原因
            setBindErrorModal({
              deviceSn: speakerSn,
              subMerchantId: aliId,
              subCode: bindRes.sub_code || 'BIND_TERMINAL_FAILED',
              subMsg: bindRes.sub_msg || bindRes.msg || '支付宝终端绑定接口调用失败',
            });
            return;
          }
        } else {
          // 此次清空了支付宝子商户号，原终端已完成解绑，直接保存
          onSave(
            tpId,
            wxId,
            aliId,
            upId,
            dyId,
            oldAlipayId
              ? `原支付宝子商户号已清空，碰一下云音箱(SN:${speakerSn})已在支付宝端解除绑定`
              : undefined
          );
          showToast(
            `商户「${merchant.merchantName}」三方商户号更新成功，原支付宝终端已完成解绑。`,
            'success'
          );
          onClose();
          return;
        }
      }

      // ================= 分支 2：与第 3 点并行 (第 7 点) =================
      // 如果支付宝子商户号没有发生变化：
      if (!aliId) {
        // 两者皆为空，直接保存
        onSave(tpId, wxId, aliId, upId, dyId);
        showToast(`商户「${merchant.merchantName}」三方商户号更新成功`, 'success');
        onClose();
        return;
      }

      // 7. 也需要做一次查询动作，如已经绑定终端，则不返回任何信息；如果没有绑定则使用当前支付宝子商户号和设备SN调用支付宝绑定接口，继续第6点流程
      const currentQueryRes = await queryAlipayTerminalBound(aliId, speakerSn);
      if (currentQueryRes.isBound) {
        // 如已经绑定终端，则不返回任何信息，直接保存
        onSave(tpId, wxId, aliId, upId, dyId);
        showToast(`商户「${merchant.merchantName}」三方商户号更新成功`, 'success');
        onClose();
        return;
      } else {
        // 如果没有绑定，则使用当前支付宝子商户号和设备SN调用支付宝绑定接口，继续第 6 点流程
        const bindRes = await bindAlipayTerminal(aliId, speakerSn);
        if (bindRes.success) {
          onSave(
            tpId,
            wxId,
            aliId,
            upId,
            dyId,
            `碰一下云音箱(SN:${speakerSn})检测到未绑定，已自动补绑至当前支付宝子商户号「${aliId}」`
          );
          showToast(
            `商户「${merchant.merchantName}」三方商户号更新成功，碰一下云音箱终端绑定成功！`,
            'success'
          );
          onClose();
          return;
        } else {
          // 弹框显示终端绑定失败，并根据支付宝报错信息返回具体错误原因
          setBindErrorModal({
            deviceSn: speakerSn,
            subMerchantId: aliId,
            subCode: bindRes.sub_code || 'BIND_TERMINAL_FAILED',
            subMsg: bindRes.sub_msg || bindRes.msg || '支付宝终端绑定接口调用失败',
          });
          return;
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '网络或服务异常，请重试';
      setErrorMsg(`处理失败：${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[110] p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 rounded-[28px] shadow-2xl w-full max-w-xl overflow-hidden border border-gray-100 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
        
        {/* 顶部标题栏 */}
        <div className="px-7 py-5 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between bg-gray-50/50 dark:bg-zinc-800/40">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-sm">
              <Hash size={20} />
            </span>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">更新三方商户号</h3>
              <p className="text-xs text-gray-400 dark:text-zinc-400 mt-0.5">
                商户聚合号：{merchant.aggregatedMerchantId || '—'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800 hover:text-gray-600 dark:hover:text-zinc-300 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* 表单内容区 */}
        <div className="px-7 py-5 space-y-4 max-h-[75vh] overflow-y-auto">
          
          {/* 商户基本信息卡片 */}
          <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-2xl p-4 border border-slate-100 dark:border-zinc-700/60 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 dark:text-zinc-400 font-medium">商户名称：</span>
              <span className="text-gray-900 dark:text-white font-semibold max-w-[320px] truncate text-right">
                {merchant.merchantName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500 dark:text-zinc-400 font-medium">所属通道：</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                {merchant.channel || '华夏自收单-GT'}
              </span>
            </div>
          </div>

          {/* 1. 三方商户号 (必填) */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span>三方商户号</span>
              <span className="text-rose-600 font-bold">*必填</span>
            </label>
            <input
              type="text"
              value={thirdPartyId}
              onChange={(e) => {
                setThirdPartyId(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="请输入三方商户号"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition font-mono"
            />
          </div>

          {/* 2. 微信子商户号 (非必填) */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>微信子商户号</span>
              <span className="text-gray-400 dark:text-zinc-500 text-[11px] font-normal">(非必填)</span>
            </label>
            <input
              type="text"
              value={wechatId}
              onChange={(e) => setWechatId(e.target.value)}
              placeholder="请输入微信子商户号（选填）"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 text-sm text-gray-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition font-mono"
            />
          </div>

          {/* 3. 支付宝子商户号 (非必填) */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
              <span>支付宝子商户号</span>
              <span className="text-gray-400 dark:text-zinc-500 text-[11px] font-normal">(非必填)</span>
            </label>
            <input
              type="text"
              value={alipayId}
              onChange={(e) => setAlipayId(e.target.value)}
              placeholder="请输入支付宝子商户号（如 2088...，选填）"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition font-mono"
            />
            {touchSpeaker && (
              <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-1">
                提示：若修改此项，系统将自动核验并更新碰一下云音箱与支付宝的终端绑定关系。
              </p>
            )}
          </div>

          {/* 4. 银联子商户号 (非必填) */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              <span>银联子商户号</span>
              <span className="text-gray-400 dark:text-zinc-500 text-[11px] font-normal">(非必填)</span>
            </label>
            <input
              type="text"
              value={unionpayId}
              onChange={(e) => setUnionpayId(e.target.value)}
              placeholder="请输入银联子商户号（选填）"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 text-sm text-gray-900 dark:text-white outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition font-mono"
            />
          </div>

          {/* 5. 抖音子商户号 (非必填，仅国通通道展示) */}
          {isGuotong && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-700 dark:bg-zinc-400"></span>
                <span>抖音子商户号</span>
                <span className="text-gray-400 dark:text-zinc-500 text-[11px] font-normal">(非必填)</span>
              </label>
              <input
                type="text"
                value={douyinId}
                onChange={(e) => setDouyinId(e.target.value)}
                placeholder="请输入抖音子商户号（选填）"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 text-sm text-gray-900 dark:text-white outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-500/20 transition font-mono"
              />
            </div>
          )}

          {/* 错误提示条 */}
          {errorMsg && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium animate-in fade-in">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

        </div>

        {/* 底部按钮栏 */}
        <div className="px-7 py-4 border-t border-gray-100 dark:border-zinc-800 flex justify-end gap-3 bg-gray-50/50 dark:bg-zinc-800/40">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-5 py-2 rounded-full border border-gray-300 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-300 text-sm font-semibold transition disabled:opacity-50"
          >
            取消
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirmSave}
            className="px-6 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? '正在核验保存…' : '保存'}
          </button>
        </div>

      </div>

      {/* ================= 步骤 6 终端绑定失败报警弹框 ================= */}
      {bindErrorModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[120] p-4 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-[28px] shadow-2xl w-full max-w-md overflow-hidden border border-rose-200 dark:border-rose-900/60 p-6 animate-in zoom-in-95 duration-150 space-y-4">
            
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <ShieldAlert size={24} />
              </span>
              <div>
                <h4 className="text-base font-bold text-gray-900 dark:text-white">
                  碰一下云音箱终端绑定失败
                </h4>
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-0.5">
                  支付宝开放平台返回错误，无法完成终端绑定
                </p>
              </div>
            </div>

            <div className="bg-rose-50/70 dark:bg-rose-950/30 p-4 rounded-2xl border border-rose-100 dark:border-rose-900/40 text-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-zinc-400 font-medium">涉及设备 SN：</span>
                <span className="font-mono font-bold text-gray-800 dark:text-zinc-200">
                  {bindErrorModal.deviceSn}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-zinc-400 font-medium">目标支付宝号：</span>
                <span className="font-mono font-bold text-gray-800 dark:text-zinc-200">
                  {bindErrorModal.subMerchantId}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-zinc-400 font-medium">错误代码：</span>
                <span className="font-mono font-bold text-rose-700 dark:text-rose-400">
                  {bindErrorModal.subCode}
                </span>
              </div>
              <div className="border-t border-rose-200/60 dark:border-rose-800/40 pt-2">
                <span className="text-gray-500 dark:text-zinc-400 block mb-1 font-medium">具体错误原因：</span>
                <p className="text-rose-800 dark:text-rose-300 font-semibold leading-relaxed">
                  {bindErrorModal.subMsg}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setBindErrorModal(null)}
                className="w-full py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/25 transition active:scale-[0.98]"
              >
                我知道了，返回修改
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
