import React, { useState } from 'react';
import {
  ZoomIn,
  X,
  AlertCircle,
  Clock,
  User,
  CheckCircle2,
  Calendar,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { usePreCheckReviewViewModel } from '../../viewmodels/usePreCheckReviewViewModel';

import { ImageLightboxModal, LightboxImageItem } from '../../components/common/ImageLightboxModal';

// 单张证照缩略图组件（带中心放大与右上角关闭叉号，1:1对齐用户截图）
interface PhotoThumbProps {
  label: string;
  src?: string;
  required?: boolean;
  onPreview: () => void;
}

const PhotoThumb: React.FC<PhotoThumbProps> = ({ label, src, required = false, onPreview }) => {
  const [imgError, setImgError] = useState(false);

  if (!src) {
    return (
      <div className="flex flex-col items-center w-36 shrink-0">
        <div className="w-36 h-26 rounded-lg border-2 border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/40 flex flex-col items-center justify-center p-2 text-slate-400 dark:text-zinc-500">
          <span className="text-xl font-light leading-none mb-1">+</span>
          <span className="text-[10px] text-center leading-tight whitespace-pre-line px-1">
            {label.includes('(非必填)') ? label.replace('(非必填)', '\n(非必填)') : label}
          </span>
        </div>
        <span className="text-xs text-slate-700 dark:text-zinc-300 text-center mt-1.5 leading-snug">
          {label}
        </span>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center w-36 shrink-0 group cursor-pointer"
      onClick={onPreview}
    >
      <div
        className="w-36 h-26 rounded-lg overflow-hidden relative border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 shadow-2xs group-hover:shadow-md transition-all"
      >
        {!imgError ? (
          <img
            src={src}
            alt={label}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full bg-slate-200 dark:bg-zinc-700 flex flex-col items-center justify-center text-slate-500">
            <span className="text-[11px] font-medium">{label}</span>
          </div>
        )}

        {/* 截图中照片正中间的圆形放大预览图标 */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-7 h-7 rounded-full bg-black/40 backdrop-blur-2xs flex items-center justify-center text-white/90">
            <ZoomIn className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* 截图中照片右上角的圆形小叉 */}
        <div className="absolute top-1.5 right-1.5 pointer-events-none">
          <div className="w-4 h-4 rounded-full bg-black/60 flex items-center justify-center text-white/90">
            <X className="w-2.5 h-2.5" />
          </div>
        </div>
      </div>
      <span className="text-xs text-slate-700 dark:text-zinc-300 text-center mt-1.5 leading-snug">
        {label}
      </span>
    </div>
  );
};

export const PreCheckReviewPage: React.FC = () => {
  const {
    record,
    loading,
    rejectReason,
    setRejectReason,
    selectedTags,
    toggleRejectTag,
    submitting,
    previewImage,
    setPreviewImage,
    toastMsg,
    handleApprove,
    handleReject,
    quickTags,
  } = usePreCheckReviewViewModel();

  // 区域图片放大预览灯箱状态（置于组件顶层，避免条件 Hook 渲染异常）
  const [lightboxState, setLightboxState] = useState<{
    isOpen: boolean;
    groupName: string;
    images: LightboxImageItem[];
    currentIndex: number;
  }>({
    isOpen: false,
    groupName: '',
    images: [],
    currentIndex: 0,
  });

  // 费率明细默认收起，仅保留「费率」标题与展开/收起操作
  const [rateExpanded, setRateExpanded] = useState(false);

  const openLightbox = (groupName: string, images: LightboxImageItem[], initialIndex = 0) => {
    if (!images || images.length === 0) return;
    setLightboxState({
      isOpen: true,
      groupName,
      images,
      currentIndex: Math.max(0, Math.min(initialIndex, images.length - 1)),
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs">加载商户预检资料中...</span>
        </div>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-12 text-center text-slate-400">
        <AlertCircle className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-zinc-600" />
        <p className="text-sm">未找到该商户的预检信息，或已被处理。</p>
      </div>
    );
  }

  // 最新一条上次驳回记录（优先取最近一条）
  const lastRejectRecord =
    record.rejectHistory && record.rejectHistory.length > 0
      ? record.rejectHistory[0]
      : record.rejectReason
      ? {
          time: record.auditTime || record.submitTime,
          auditor: record.auditor || '审核员',
          reason: record.rejectReason,
        }
      : null;

  // 按照各区域归集可用图片（支持在本区域内轮播切换上一张/下一张）
  const businessImages: LightboxImageItem[] = record.licenseImage
    ? [{ label: '营业执照', src: record.licenseImage }]
    : [];

  const legalPersonImages: LightboxImageItem[] = [
    record.idCardFrontImage ? { label: '法人身份证人像面', src: record.idCardFrontImage } : null,
    record.idCardBackImage ? { label: '法人身份证国徽面', src: record.idCardBackImage } : null,
  ].filter(Boolean) as LightboxImageItem[];

  const settlementImages: LightboxImageItem[] = record.bankCardImage
    ? [{ label: '银行卡卡号面', src: record.bankCardImage }]
    : [];

  const attachmentImages: LightboxImageItem[] = [
    record.doorImage ? { label: '门头照', src: record.doorImage } : null,
    record.cashierImage ? { label: '收银台照', src: record.cashierImage } : null,
    record.indoorImage1 ? { label: '内部环境照一', src: record.indoorImage1 } : null,
    record.indoorImage2 ? { label: '内部环境照二(非必填)', src: record.indoorImage2 } : null,
    record.indoorImage3 ? { label: '内部环境照三(非必填)', src: record.indoorImage3 } : null,
    (record.noticeLetterUploadedImage || record.holdIdCardImage)
      ? { label: '手持告知书（上送三方）', src: record.noticeLetterUploadedImage || record.holdIdCardImage! }
      : null,
    (record.noticeLetterKeepImage || record.holdLicenseImage)
      ? { label: '手持告知书（多鑫自留）', src: record.noticeLetterKeepImage || record.holdLicenseImage! }
      : null,
    record.leaseImage1 ? { label: '租赁合同一(非必填)', src: record.leaseImage1 } : null,
    record.leaseImage2 ? { label: '租赁合同二(非必填)', src: record.leaseImage2 } : null,
  ].filter(Boolean) as LightboxImageItem[];

  const openAttachmentLightbox = (label: string) => {
    const idx = attachmentImages.findIndex(img => img.label.includes(label) || label.includes(img.label));
    openLightbox('附件信息', attachmentImages, idx >= 0 ? idx : 0);
  };

  return (
    <div className="space-y-4">
      {/* 全局 Toast 提示 */}
      {toastMsg && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] pointer-events-none animate-in fade-in zoom-in duration-200">
          <div
            className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl shadow-xl border text-xs font-semibold ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950 dark:border-rose-900 dark:text-rose-200'
                : toastMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-900 dark:text-emerald-200'
                : 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950 dark:border-blue-900 dark:text-blue-200'
            }`}
          >
            {toastMsg.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
            {toastMsg.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{toastMsg.text}</span>
          </div>
        </div>
      )}

      {/* 主体两栏布局：左侧全量申报表单资料 + 右侧吸顶审核控制台 */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* 左侧：严格按照截图 1:1 还原的全量表单卡片 */}
        <div className="flex-1 min-w-0 w-full bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-2xs space-y-5 text-xs">
          {/* 1. 业务员手机号 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              业务员手机号：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.salesmanPhone || '18252224444'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 focus:outline-none"
              />
            </div>
          </div>

          {/* 2. 商户性质 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              商户性质：
            </label>
            <div className="flex-1 max-w-2xl relative">
              <div className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 flex items-center justify-between">
                <span>{record.merchantNature || '个体户'}</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* 经营信息 分组标题 */}
          <div className="pt-3 pb-1 border-t border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
              经营信息：
            </span>
          </div>

          {/* 营业执照照片 */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-start">
            <div className="w-full sm:w-44 shrink-0" />
            <PhotoThumb
              label="营业执照"
              src={record.licenseImage}
              required
              onPreview={() => openLightbox('经营信息', businessImages, 0)}
            />
          </div>

          {/* 营业执照法人姓名 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              营业执照法人姓名：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.legalPersonName || '李连珠'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 统一社会信用代码 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              统一社会信用代码：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.creditCode || '92410100MA46EUHB6X'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 营业执照有效期 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              营业执照有效期：
            </label>
            <div className="flex-1 max-w-2xl flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  readOnly
                  value={record.licenseStartDate || '2019-03-19'}
                  className="w-full h-9 pl-3 pr-8 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
                />
                <Calendar className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
              </div>
              <span className="text-slate-400">~</span>
              <div className="flex-1">
                <input
                  type="text"
                  readOnly
                  value={record.licenseIsLongTerm ? '长期' : record.licenseEndDate || '长期'}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 select-none cursor-pointer pl-1 shrink-0">
                <input
                  type="checkbox"
                  checked={record.licenseIsLongTerm !== false}
                  readOnly
                  className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-0 cursor-pointer"
                />
                <span>长期</span>
              </label>
            </div>
          </div>

          {/* 注册名称 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              注册名称：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.registeredName || record.merchantName || '郑州市郑东新区鑫尔达电子商行'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 注册资本(万元) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              注册资本(万元)：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.registeredCapital || '0'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 注册地址 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              注册地址：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.registeredAddress || '郑州市郑东新区金水东路49号绿地原盛国际3号楼C座17层355B'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 商户基本信息 分组标题 */}
          <div className="pt-3 pb-1 border-t border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
              商户基本信息：
            </span>
          </div>

          {/* 商户名称 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              商户名称：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.merchantName}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 经营名称 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              经营名称：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.operatingName || record.merchantName}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 所属行业 + 搜索按钮 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              所属行业：
            </label>
            <div className="flex-1 max-w-2xl flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={record.industryCategory || '快餐店 (5814)'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
              <button
                type="button"
                className="h-9 px-5 rounded-lg bg-[#1890ff] hover:bg-[#096dd9] text-white font-medium text-xs shrink-0 transition-colors shadow-2xs"
              >
                搜索
              </button>
            </div>
          </div>

          {/* 主营业务 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              主营业务：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.mainBusiness || '餐饮'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 商户资质 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              商户资质：
            </label>
            <div className="flex-1 max-w-2xl">
              <div className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 flex items-center justify-between">
                <span>{record.merchantQualification || '一般商户'}</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* 门店所在位置 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              门店所在位置：
            </label>
            <div className="flex-1 max-w-2xl">
              <div className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 flex items-center justify-between">
                <span>{record.storeLocation || '商业区'}</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* 营业用地 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              营业用地：
            </label>
            <div className="flex-1 max-w-2xl">
              <div className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 flex items-center justify-between">
                <span>{record.businessLandType || '租用'}</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* 所属区域 + 搜索按钮 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              所属区域：
            </label>
            <div className="flex-1 max-w-2xl flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={record.region || '河南省郑州市金水区'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
              <button
                type="button"
                className="h-9 px-5 rounded-lg bg-[#1890ff] hover:bg-[#096dd9] text-white font-medium text-xs shrink-0 transition-colors shadow-2xs"
              >
                搜索
              </button>
            </div>
          </div>

          {/* 实际经营地址 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              实际经营地址：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.actualAddress || '郑州市金水区花园路国基路'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 联系邮箱 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              联系邮箱：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.contactEmail || 'cs@163.com'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 法人信息 分组标题 */}
          <div className="pt-3 pb-1 border-t border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
              法人信息：
            </span>
          </div>

          {/* 法人身份证 人像面 & 国徽面 双图 */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-start">
            <div className="w-full sm:w-44 shrink-0" />
            <div className="flex flex-wrap gap-4">
              <PhotoThumb
                label="法人身份证人像面"
                src={record.idCardFrontImage}
                required
                onPreview={() => openLightbox('法人信息', legalPersonImages, 0)}
              />
              <PhotoThumb
                label="法人身份证国徽面"
                src={record.idCardBackImage}
                required
                onPreview={() => {
                  const idx = legalPersonImages.findIndex(i => i.label.includes('国徽'));
                  openLightbox('法人信息', legalPersonImages, idx >= 0 ? idx : 0);
                }}
              />
            </div>
          </div>

          {/* 法人姓名 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              法人姓名：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.legalPerson || '李连珠'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 法人身份证号 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              法人身份证号：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.idCardNumber || '410221199609198820'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 法人手机号 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              法人手机号：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.legalPersonPhone || '18267778888'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 证件有效期 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              证件有效期：
            </label>
            <div className="flex-1 max-w-2xl flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  readOnly
                  value={record.idCardStartDate || '2023-08-29'}
                  className="w-full h-9 pl-3 pr-8 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
                />
                <Calendar className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
              </div>
              <span className="text-slate-400">~</span>
              <div className="flex-1">
                <input
                  type="text"
                  readOnly
                  value={record.idCardIsLongTerm ? '长期' : record.idCardEndDate || '2043-08-29'}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 select-none cursor-pointer pl-1 shrink-0">
                <input
                  type="checkbox"
                  checked={record.idCardIsLongTerm || false}
                  readOnly
                  className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-0 cursor-pointer"
                />
                <span>长期</span>
              </label>
            </div>
          </div>

          {/* 结算信息 分组标题 */}
          <div className="pt-3 pb-1 border-t border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
              结算信息：
            </span>
          </div>

          {/* 账户类型 (黄色高亮下拉框) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              账户类型：
            </label>
            <div className="flex-1 max-w-2xl">
              <div className="w-full h-9 px-3 rounded-lg bg-[#faebd7] dark:bg-amber-950/40 border border-[#f5d59f] dark:border-amber-800 text-[#7a420b] dark:text-amber-200 text-xs font-medium flex items-center justify-between shadow-2xs">
                <span>{record.accountType || '对私法人'}</span>
                <ChevronDown className="w-4 h-4 text-[#7a420b] dark:text-amber-300 opacity-70" />
              </div>
            </div>
          </div>

          {/* 报名银行活动 (黄色高亮下拉框) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              报名银行活动：
            </label>
            <div className="flex-1 max-w-2xl">
              <div className="w-full h-9 px-3 rounded-lg bg-[#faebd7] dark:bg-amber-950/40 border border-[#f5d59f] dark:border-amber-800 text-[#7a420b] dark:text-amber-200 text-xs font-medium flex items-center justify-between shadow-2xs">
                <span>{record.bankActivity || '测试平安合作分行'}</span>
                <ChevronDown className="w-4 h-4 text-[#7a420b] dark:text-amber-300 opacity-70" />
              </div>
            </div>
          </div>

          {/* 银行合作分行 + 选择按钮 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              银行合作分行：
            </label>
            <div className="flex-1 max-w-2xl flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={record.bankPartnerBranch || '平安银行红河分行'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
              <button
                type="button"
                className="h-9 px-5 rounded-lg bg-[#1890ff] hover:bg-[#096dd9] text-white font-medium text-xs shrink-0 transition-colors shadow-2xs"
              >
                选择
              </button>
            </div>
          </div>

          {/* 银行卡卡号面照片 */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-start">
            <div className="w-full sm:w-44 shrink-0" />
            <PhotoThumb
              label="银行卡卡号面"
              src={record.bankCardImage}
              required
              onPreview={() => openLightbox('结算信息', settlementImages, 0)}
            />
          </div>

          {/* 账户名称 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              账户名称：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.accountName || '李连珠'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
            </div>
          </div>

          {/* 账号 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              账号：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.accountNumber || '6236600055308621'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 开户银行省市 + 搜索按钮 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              开户银行省市：
            </label>
            <div className="flex-1 max-w-2xl flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={record.bankCity || '河南省郑州市'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
              <button
                type="button"
                className="h-9 px-5 rounded-lg bg-[#1890ff] hover:bg-[#096dd9] text-white font-medium text-xs shrink-0 transition-colors shadow-2xs"
              >
                搜索
              </button>
            </div>
          </div>

          {/* 开户支行名称 + 搜索按钮 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              开户支行名称：
            </label>
            <div className="flex-1 max-w-2xl flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={record.openBranchName || '平安银行股份有限公司郑州花园路支行'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 focus:outline-none"
              />
              <button
                type="button"
                className="h-9 px-5 rounded-lg bg-[#1890ff] hover:bg-[#096dd9] text-white font-medium text-xs shrink-0 transition-colors shadow-2xs"
              >
                搜索
              </button>
            </div>
          </div>

          {/* 费率 分组标题 + 展开/收起 */}
          <div className="pt-3 pb-1 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
              费率：
            </span>
            <button
              type="button"
              onClick={() => setRateExpanded((v) => !v)}
              title={rateExpanded ? '收起费率明细' : '展开费率明细'}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#1890ff] hover:text-[#096dd9] hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
            >
              {rateExpanded ? '收起' : '展开'}
              {rateExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>

          {rateExpanded && (
            <div className="space-y-3">
          {/* 结算周期 */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              结算周期：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.settlementPeriod || 'D1'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 微信费率(%) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              微信费率(%)：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.wechatRate || '0.38'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 支付宝费率(%) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              支付宝费率(%)：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.alipayRate || '0.38'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 抖音费率(%)：仅国通通道展示，其他通道不展示 */}
          {record.channel === '国通' && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
                抖音费率(%)：
              </label>
              <div className="flex-1 max-w-2xl">
                <input
                  type="text"
                  readOnly
                  value={record.douyinRate || '0.38'}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 font-mono focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* 云闪付借记卡费率(%) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              云闪付借记卡费率(%)：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.unionpayDebitRate || '0.38'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 云闪付贷记卡费率(%) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              云闪付贷记卡费率(%)：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.unionpayCreditRate || '0.6'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 平安借记卡二维码费率(%) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              平安借记卡二维码费率(%)：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.pinganDebitQrRate || '0.38'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* 平安贷记卡二维码费率(%) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="w-full sm:w-44 text-left sm:text-right text-xs text-slate-700 dark:text-zinc-300 font-medium shrink-0">
              平安贷记卡二维码费率(%)：
            </label>
            <div className="flex-1 max-w-2xl">
              <input
                type="text"
                readOnly
                value={record.pinganCreditQrRate || '0.6'}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 font-mono focus:outline-none"
              />
            </div>
          </div>
            </div>
          )}

          {/* 附件信息 分组标题 */}
          <div className="pt-3 pb-1 border-t border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
              附件信息：
            </span>
          </div>

          {/* 9 张附件信息 (严格按4列排列对齐截图，点击在本区域内切换) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-y-5 gap-x-3 pt-1">
            <PhotoThumb
              label="门头照"
              src={record.doorImage}
              required
              onPreview={() => openAttachmentLightbox('门头照')}
            />
            <PhotoThumb
              label="收银台照"
              src={record.cashierImage}
              required
              onPreview={() => openAttachmentLightbox('收银台照')}
            />
            <PhotoThumb
              label="内部环境照一"
              src={record.indoorImage1}
              required
              onPreview={() => openAttachmentLightbox('内部环境照一')}
            />
            <PhotoThumb
              label="内部环境照二(非必填)"
              src={record.indoorImage2}
              onPreview={() => openAttachmentLightbox('内部环境照二')}
            />
            <PhotoThumb
              label="内部环境照三(非必填)"
              src={record.indoorImage3}
              onPreview={() => openAttachmentLightbox('内部环境照三')}
            />
            <PhotoThumb
              label="手持告知书（上送三方）"
              src={record.noticeLetterUploadedImage || record.holdIdCardImage}
              required
              onPreview={() => openAttachmentLightbox('手持告知书（上送三方）')}
            />
            <PhotoThumb
              label="手持告知书（多鑫自留）"
              src={record.noticeLetterKeepImage || record.holdLicenseImage}
              required
              onPreview={() => openAttachmentLightbox('手持告知书（多鑫自留）')}
            />
            <PhotoThumb
              label="租赁合同一(非必填)"
              src={record.leaseImage1}
              onPreview={() => openAttachmentLightbox('租赁合同一')}
            />
            <PhotoThumb
              label="租赁合同二(非必填)"
              src={record.leaseImage2}
              onPreview={() => openAttachmentLightbox('租赁合同二')}
            />
          </div>
        </div>

        {/* 右侧：吸顶审核控制台 (1:1对齐截图 media_1793114883779_fa88834d.png) */}
        <div className="w-full lg:w-[380px] shrink-0 sticky top-6 space-y-4">
          {/* 上次驳回记录卡片 (如果存在历史驳回) */}
          {lastRejectRecord && (
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-rose-200 dark:border-rose-900/50 shadow-2xs overflow-hidden">
              <div className="bg-rose-50/90 dark:bg-rose-950/40 px-4 py-2.5 border-b border-rose-100 dark:border-rose-900/50 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-rose-800 dark:text-rose-300 font-bold text-xs">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>上次驳回记录</span>
                </div>
                <span className="text-[10px] text-rose-600 dark:text-rose-400 bg-rose-100/80 dark:bg-rose-900/40 px-1.5 py-0.5 rounded">
                  历史
                </span>
              </div>

              <div className="p-4 text-xs space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {lastRejectRecord.time}
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    {lastRejectRecord.auditor}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50/50 dark:bg-zinc-800/50 border border-rose-100 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 leading-relaxed text-[11px]">
                  {lastRejectRecord.reason}
                </div>
              </div>
            </div>
          )}

          {/* 审核卡片 (截图 1:1) */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm overflow-hidden">
            {/* 橙色顶栏：左侧通道名称，右侧报名活动名称 */}
            <div className="bg-[#f95700] px-4 py-2.5 text-white flex items-center justify-between shadow-2xs">
              <span className="font-bold text-xs tracking-wide">
                {record.channel}通道
              </span>
              <span className="text-xs text-white/95 font-medium shrink-0">
                {record.bankActivity || '测试平安合作分行'}
              </span>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              {/* 快捷驳回原因标签组 (两行流式对齐截图：第1行4个，第2行4个) */}
              <div className="flex flex-wrap gap-1.5">
                {quickTags.map(tag => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleRejectTag(tag)}
                      className={`px-2 py-1 rounded-md text-[11px] transition-all cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#f95700] text-white border border-[#f95700] font-medium shadow-2xs'
                          : 'bg-white dark:bg-zinc-800 text-[#f95700] dark:text-orange-400 border border-[#f95700] hover:bg-orange-50 dark:hover:bg-orange-950/30'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              {/* 驳回原因输入框 */}
              <div>
                <textarea
                  rows={4}
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="请输入驳回原因"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f95700]/20 focus:border-[#f95700] transition-all resize-none"
                />
              </div>

              {/* 决策操作按钮 (对齐截图：左绿色审核通过，右橙色审核驳回) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleApprove}
                  className="w-full py-2.5 px-3 rounded-lg bg-[#38ba53] hover:bg-[#31a64a] active:bg-[#2a8f3f] text-white font-medium text-xs shadow-2xs transition-all disabled:opacity-50 text-center cursor-pointer"
                >
                  审核通过
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleReject}
                  className="w-full py-2.5 px-3 rounded-lg bg-[#f95700] hover:bg-[#e04e00] active:bg-[#c94500] text-white font-medium text-xs shadow-2xs transition-all disabled:opacity-50 text-center cursor-pointer"
                >
                  审核驳回
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 增强型区域图片灯箱预览模态框（旋转、翻转、缩放、本区域内切换、高透背景、不阻挡主容器滚动） */}
      <ImageLightboxModal
        isOpen={lightboxState.isOpen}
        groupName={lightboxState.groupName}
        images={lightboxState.images}
        currentIndex={lightboxState.currentIndex}
        onClose={() => setLightboxState(prev => ({ ...prev, isOpen: false }))}
        onIndexChange={newIdx => setLightboxState(prev => ({ ...prev, currentIndex: newIdx }))}
      />
    </div>
  );
};

export default PreCheckReviewPage;
