import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  Globe,
  Radio,
  Tag,
  User,
  Volume2,
  X,
} from 'lucide-react';
import M3Select from '../ui/M3Select';
import ActivityTagMultiSelect from './ActivityTagMultiSelect';
import TripleLevelRegionSelect, { formatRegionSummary } from './TripleLevelRegionSelect';
import {
  DEFAULT_NATIONWIDE_REGION,
} from '../../store/useSpeakerBroadcastStore';
import {
  EffectiveRegionConfig,
  SpeakerBroadcastConfigItem,
  SpeakerBroadcastFormValues,
  SpeakerDeviceType,
} from '../../types/speakerBroadcast';

export type SpeakerModalMode = 'add' | 'edit' | 'detail';

export interface SpeakerBroadcastModalProps {
  isOpen: boolean;
  mode: SpeakerModalMode;
  initialData?: SpeakerBroadcastConfigItem | null;
  onClose: () => void;
  onSave: (values: SpeakerBroadcastFormValues) => void;
}

const DEVICE_OPTIONS = [
  { value: '华智融云音响', label: '华智融云音响' },
  { value: '碰一下云音箱', label: '碰一下云音箱' },
];

export default function SpeakerBroadcastModal({
  isOpen,
  mode,
  initialData,
  onClose,
  onSave,
}: SpeakerBroadcastModalProps) {
  // 表单状态（4.1 ~ 4.8 均默认空）
  const [templateName, setTemplateName] = useState('');
  const [deviceType, setDeviceType] = useState<SpeakerDeviceType | ''>('');
  const [activityTagNames, setActivityTagNames] = useState<string[]>([]);
  const [region, setRegion] = useState<EffectiveRegionConfig>(DEFAULT_NATIONWIDE_REGION);
  const [wechatBroadcast, setWechatBroadcast] = useState('');
  const [alipayBroadcast, setAlipayBroadcast] = useState('');
  const [unionpayBroadcast, setUnionpayBroadcast] = useState('');
  const [douyinBroadcast, setDouyinBroadcast] = useState('');

  // 校验错误状态
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (initialData && (mode === 'edit' || mode === 'detail')) {
        setTemplateName(initialData.templateName || '');
        setDeviceType(initialData.deviceType || '');
        setActivityTagNames(initialData.activityTagNames || []);
        setRegion(initialData.region || DEFAULT_NATIONWIDE_REGION);
        setWechatBroadcast(initialData.wechatBroadcast || '');
        setAlipayBroadcast(initialData.alipayBroadcast || '');
        setUnionpayBroadcast(initialData.unionpayBroadcast || '');
        setDouyinBroadcast(initialData.douyinBroadcast || '');
      } else {
        // 新增模式：4.1 ~ 4.8 均默认置空
        setTemplateName('');
        setDeviceType('');
        setActivityTagNames([]);
        setRegion(DEFAULT_NATIONWIDE_REGION);
        setWechatBroadcast('');
        setAlipayBroadcast('');
        setUnionpayBroadcast('');
        setDouyinBroadcast('');
      }
      setErrors({});
    }
  }, [isOpen, mode, initialData]);

  if (!isOpen) return null;

  const isReadOnly = mode === 'detail';
  const modalTitle =
    mode === 'add'
      ? '新增音箱播报配置'
      : mode === 'edit'
      ? '编辑音箱播报配置'
      : '音箱播报配置详情';

  // 仅支持中文输入过滤
  const handleChineseOnlyChange = (
    val: string,
    setter: (v: string) => void,
    fieldKey: string
  ) => {
    const chOnly = val.replace(/[^\u4e00-\u9fa5]/g, '');
    setter(chOnly);
    if (errors[fieldKey]) {
      setErrors((prev) => ({ ...prev, [fieldKey]: '' }));
    }
  };

  const handleValidateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;

    const newErrors: Record<string, string> = {};

    // 4.1 模板名称校验
    if (!templateName.trim()) {
      newErrors.templateName = '请输入模板名称';
    }

    // 4.2 设备类型校验
    if (!deviceType) {
      newErrors.deviceType = '请选择设备类型';
    }

    // 4.3 活动标签校验
    if (activityTagNames.length === 0) {
      newErrors.activityTagNames = '请至少选择一个关联活动标签';
    }

    // 4.4 生效区域校验
    if (
      !region.allProvinces &&
      (!region.provinces || region.provinces.length === 0)
    ) {
      newErrors.region = '请选择生效区域（支持全国全部或指定省市区）';
    }

    // 4.5 微信支付播报设置
    if (!wechatBroadcast.trim()) {
      newErrors.wechatBroadcast = '请输入微信支付播报文案（仅支持中文）';
    } else if (!/^[\u4e00-\u9fa5]+$/.test(wechatBroadcast.trim())) {
      newErrors.wechatBroadcast = '微信支付播报文案仅支持输入纯中文字符';
    }

    // 4.6 支付宝支付播报设置
    if (!alipayBroadcast.trim()) {
      newErrors.alipayBroadcast = '请输入支付宝支付播报文案（仅支持中文）';
    } else if (!/^[\u4e00-\u9fa5]+$/.test(alipayBroadcast.trim())) {
      newErrors.alipayBroadcast = '支付宝支付播报文案仅支持输入纯中文字符';
    }

    // 4.7 云闪付支付播报设置
    if (!unionpayBroadcast.trim()) {
      newErrors.unionpayBroadcast = '请输入云闪付支付播报文案（仅支持中文）';
    } else if (!/^[\u4e00-\u9fa5]+$/.test(unionpayBroadcast.trim())) {
      newErrors.unionpayBroadcast = '云闪付支付播报文案仅支持输入纯中文字符';
    }

    // 4.8 抖音支付播报设置
    if (!douyinBroadcast.trim()) {
      newErrors.douyinBroadcast = '请输入抖音支付播报文案（仅支持中文）';
    } else if (!/^[\u4e00-\u9fa5]+$/.test(douyinBroadcast.trim())) {
      newErrors.douyinBroadcast = '抖音支付播报文案仅支持输入纯中文字符';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave({
      templateName: templateName.trim(),
      deviceType: deviceType as SpeakerDeviceType,
      activityTagNames,
      region,
      wechatBroadcast: wechatBroadcast.trim(),
      alipayBroadcast: alipayBroadcast.trim(),
      unionpayBroadcast: unionpayBroadcast.trim(),
      douyinBroadcast: douyinBroadcast.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* 优化弹框尺寸：高度提升至 92vh（min 700px, max 880px），宽度扩至 max-w-4xl，容纳三级区域浮层无需任何滚动 */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl w-full max-w-4xl h-[92vh] max-h-[880px] min-h-[700px] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* 弹窗顶栏 */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center">
              <Volume2 size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {modalTitle}
                </h3>
                {initialData?.isFallback && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800">
                    系统兜底配置
                  </span>
                )}
              </div>
              {/* 3. 新增页面副标题已删除（4.1~4.8项均为必填） */}
              <p className="text-xs text-slate-400 dark:text-zinc-500">
                {isReadOnly
                  ? '查看音箱播报模板参数与四通道播报文案'
                  : '配置音箱在不同设备类型、活动标签及商户生效区域下的语音播报规则'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 弹窗主体表单 */}
        <form onSubmit={handleValidateAndSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* 基本信息组 */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              基础匹配规则配置
            </h4>

            {/* 第 1 行：4.1 模板名称 & 4.2 设备类型 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 4.1 模板名称 */}
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                  模板名称 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={templateName}
                  onChange={(e) => {
                    setTemplateName(e.target.value);
                    if (errors.templateName) setErrors((prev) => ({ ...prev, templateName: '' }));
                  }}
                  placeholder="请输入播报配置模板名称"
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white text-xs outline-none transition-all ${
                    isReadOnly
                      ? 'bg-slate-100 dark:bg-zinc-800/80 cursor-not-allowed border-slate-200 dark:border-zinc-700 font-semibold'
                      : errors.templateName
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-slate-200 dark:border-zinc-700 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
                  }`}
                />
                {errors.templateName && (
                  <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{errors.templateName}</span>
                  </p>
                )}
              </div>

              {/* 4.2 设备类型 */}
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                  设备类型 <span className="text-rose-500">*</span>
                  {initialData?.isFallback && (
                    <span className="ml-1.5 text-[10px] text-amber-600 font-normal">
                      （兜底模板设备类型锁定不可更改）
                    </span>
                  )}
                </label>
                <M3Select
                  options={DEVICE_OPTIONS}
                  value={deviceType}
                  onChange={(val) => {
                    setDeviceType(val as SpeakerDeviceType);
                    if (errors.deviceType) setErrors((prev) => ({ ...prev, deviceType: '' }));
                  }}
                  placeholder="请选择设备类型"
                  disabled={isReadOnly || Boolean(initialData?.isFallback)}
                />
                {errors.deviceType && (
                  <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{errors.deviceType}</span>
                  </p>
                )}
              </div>
            </div>

            {/* 第 2 行：4.3 活动标签 & 4.4 生效区域（并排展示极大压缩纵向高度） */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 4.3 活动标签（多选，支持搜索） */}
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                  关联活动标签 <span className="text-rose-500">*</span>
                </label>
                <ActivityTagMultiSelect
                  value={activityTagNames}
                  onChange={(tags) => {
                    setActivityTagNames(tags);
                    if (errors.activityTagNames) {
                      setErrors((prev) => ({ ...prev, activityTagNames: '' }));
                    }
                  }}
                  disabled={isReadOnly}
                />
                {errors.activityTagNames && (
                  <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{errors.activityTagNames}</span>
                  </p>
                )}
              </div>

              {/* 4.4 生效区域（省市县三级选择，每级支持多选与全部，右对齐防溢出） */}
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                  生效区域 <span className="text-rose-500">*</span>
                </label>
                <TripleLevelRegionSelect
                  value={region}
                  onChange={(r) => {
                    setRegion(r);
                    if (errors.region) setErrors((prev) => ({ ...prev, region: '' }));
                  }}
                  disabled={isReadOnly}
                  align="right"
                />
                {errors.region && (
                  <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{errors.region}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 4.5 ~ 4.8 各支付渠道播报文案组 */}
          <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                各通道播报文案设置（仅支持中文，后缀固定拼接 xx.xx元）
              </h4>
              <span className="text-[11px] text-primary-600 dark:text-primary-400 font-medium hidden sm:inline">
                输入「微信支付收款」→ 实际播报「微信支付收款 xx.xx元」
              </span>
            </div>

            {/* Row 1: 4.5 微信 & 4.6 支付宝 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 4.5 微信支付播报设置 */}
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                  微信支付播报设置 <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={wechatBroadcast}
                    onChange={(e) =>
                      handleChineseOnlyChange(e.target.value, setWechatBroadcast, 'wechatBroadcast')
                    }
                    placeholder="如：微信支付收款"
                    className={`flex-1 px-3.5 py-2.5 rounded-l-xl border border-r-0 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white text-xs outline-none transition-all ${
                      isReadOnly
                        ? 'bg-slate-100 dark:bg-zinc-800/80 cursor-not-allowed border-slate-200 dark:border-zinc-700 font-semibold'
                        : errors.wechatBroadcast
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 dark:border-zinc-700 hover:border-primary-400 focus:border-primary-500'
                    }`}
                  />
                  <div className="px-3 py-2.5 bg-slate-100 dark:bg-zinc-700/60 border border-slate-200 dark:border-zinc-700 rounded-r-xl text-slate-500 dark:text-zinc-400 font-mono text-xs select-none shrink-0 font-medium">
                    xx.xx元
                  </div>
                </div>
                {errors.wechatBroadcast && (
                  <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{errors.wechatBroadcast}</span>
                  </p>
                )}
              </div>

              {/* 4.6 支付宝支付播报设置 */}
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                  支付宝支付播报设置 <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={alipayBroadcast}
                    onChange={(e) =>
                      handleChineseOnlyChange(e.target.value, setAlipayBroadcast, 'alipayBroadcast')
                    }
                    placeholder="如：支付宝到账"
                    className={`flex-1 px-3.5 py-2.5 rounded-l-xl border border-r-0 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white text-xs outline-none transition-all ${
                      isReadOnly
                        ? 'bg-slate-100 dark:bg-zinc-800/80 cursor-not-allowed border-slate-200 dark:border-zinc-700 font-semibold'
                        : errors.alipayBroadcast
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 dark:border-zinc-700 hover:border-primary-400 focus:border-primary-500'
                    }`}
                  />
                  <div className="px-3 py-2.5 bg-slate-100 dark:bg-zinc-700/60 border border-slate-200 dark:border-zinc-700 rounded-r-xl text-slate-500 dark:text-zinc-400 font-mono text-xs select-none shrink-0 font-medium">
                    xx.xx元
                  </div>
                </div>
                {errors.alipayBroadcast && (
                  <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{errors.alipayBroadcast}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Row 2: 4.7 云闪付 & 4.8 抖音支付 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 4.7 云闪付支付播报设置 */}
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                  云闪付支付播报设置 <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={unionpayBroadcast}
                    onChange={(e) =>
                      handleChineseOnlyChange(e.target.value, setUnionpayBroadcast, 'unionpayBroadcast')
                    }
                    placeholder="如：云闪付收款"
                    className={`flex-1 px-3.5 py-2.5 rounded-l-xl border border-r-0 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white text-xs outline-none transition-all ${
                      isReadOnly
                        ? 'bg-slate-100 dark:bg-zinc-800/80 cursor-not-allowed border-slate-200 dark:border-zinc-700 font-semibold'
                        : errors.unionpayBroadcast
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 dark:border-zinc-700 hover:border-primary-400 focus:border-primary-500'
                    }`}
                  />
                  <div className="px-3 py-2.5 bg-slate-100 dark:bg-zinc-700/60 border border-slate-200 dark:border-zinc-700 rounded-r-xl text-slate-500 dark:text-zinc-400 font-mono text-xs select-none shrink-0 font-medium">
                    xx.xx元
                  </div>
                </div>
                {errors.unionpayBroadcast && (
                  <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{errors.unionpayBroadcast}</span>
                  </p>
                )}
              </div>

              {/* 4.8 抖音支付播报设置 */}
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                  抖音支付播报设置 <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={douyinBroadcast}
                    onChange={(e) =>
                      handleChineseOnlyChange(e.target.value, setDouyinBroadcast, 'douyinBroadcast')
                    }
                    placeholder="如：抖音支付到账"
                    className={`flex-1 px-3.5 py-2.5 rounded-l-xl border border-r-0 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white text-xs outline-none transition-all ${
                      isReadOnly
                        ? 'bg-slate-100 dark:bg-zinc-800/80 cursor-not-allowed border-slate-200 dark:border-zinc-700 font-semibold'
                        : errors.douyinBroadcast
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 dark:border-zinc-700 hover:border-primary-400 focus:border-primary-500'
                    }`}
                  />
                  <div className="px-3 py-2.5 bg-slate-100 dark:bg-zinc-700/60 border border-slate-200 dark:border-zinc-700 rounded-r-xl text-slate-500 dark:text-zinc-400 font-mono text-xs select-none shrink-0 font-medium">
                    xx.xx元
                  </div>
                </div>
                {errors.douyinBroadcast && (
                  <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{errors.douyinBroadcast}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 详情模式：展示审计元数据 */}
          {isReadOnly && initialData && (
            <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs bg-slate-50 dark:bg-zinc-800/40 p-4 rounded-2xl">
              <div>
                <span className="text-slate-400 block mb-0.5">创建人</span>
                <span className="font-semibold text-slate-700 dark:text-zinc-200">
                  {initialData.operator}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">创建时间</span>
                <span className="font-mono text-slate-700 dark:text-zinc-200">
                  {initialData.createdAt}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">最近更新人</span>
                <span className="font-semibold text-slate-700 dark:text-zinc-200">
                  {initialData.updater}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">更新时间</span>
                <span className="font-mono text-slate-700 dark:text-zinc-200">
                  {initialData.updatedAt}
                </span>
              </div>
            </div>
          )}

          {/* 底栏按钮 */}
          <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
            <span className="text-xs text-slate-400">
              {!isReadOnly && '注：带 * 项均为必填项，完整填写后方可保存'}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 font-semibold text-xs text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
              >
                {isReadOnly ? '关闭' : '取消'}
              </button>
              {!isReadOnly && (
                <button
                  type="submit"
                  id="speaker-modal-save-btn"
                  className="px-6 py-2.5 rounded-xl font-bold text-xs bg-primary-600 hover:bg-primary-700 text-white shadow-sm cursor-pointer transition-all"
                >
                  保存配置
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
