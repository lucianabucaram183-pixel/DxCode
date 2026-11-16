import React, { useRef } from 'react';
import { QRCode } from 'antd';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileImage,
  ImageIcon,
  Info,
  Layers,
} from 'lucide-react';
import dxbBgThumbnail from '../../assets/images/dxb-qr-bg.png';
import ErrorBoundary from '../../components/common/ErrorBoundary';
import { usePermission } from '../../hooks/usePermission';
import { useMerchantQrViewModel } from '../../viewmodels/useMerchantQrViewModel';
import {
  EmptyCodeTypeSelector,
  getEmptyCodeTypeBadgeClass,
} from './EmptyCodeTypeSelector';

const PAGE_PATH = '/qr-code/merchant-qr';

function MerchantQrPageContent() {
  const {
    backgroundOptions,
    codeTypeOptions,

    background,
    plateNo,
    codeType,
    isFormComplete,
    qrTargetUrl,

    isGenerating,
    generatedQr,
    toastMsg,

    handleBackgroundChange,
    handlePlateNoChange,
    handleCodeTypeChange,
    handleGenerate,
    handleDownload,
  } = useMerchantQrViewModel();

  const { hasButton, hasField } = usePermission();
  const canGenerate = hasButton('btn:qr:merchant:generate');
  const canDownload = hasButton('btn:qr:merchant:download');

  const showBackgroundField = hasField(PAGE_PATH, 'background');
  const showPlateNoField = hasField(PAGE_PATH, 'plateNo');
  const showCodeTypeField = hasField(PAGE_PATH, 'codeType');
  const showPreviewField = hasField(PAGE_PATH, 'qrPreview');

  // 隐藏用于动态绘制合成的 QR Canvas 引用容器
  const hiddenQrRef = useRef<HTMLDivElement>(null);

  const onConfirmClick = () => {
    const canvas = hiddenQrRef.current?.querySelector('canvas') as HTMLCanvasElement | null;
    handleGenerate(canvas);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ─── 隐藏渲染的 QR Code（用于在 Canvas 中采样并高保真合成背景与编号） ─── */}
      <div
        ref={hiddenQrRef}
        aria-hidden="true"
        className="fixed -left-[9999px] -top-[9999px] pointer-events-none opacity-0"
      >
        {qrTargetUrl && (
          <QRCode
            value={qrTargetUrl}
            size={580}
            bordered={false}
            errorLevel="M"
            type="canvas"
          />
        )}
      </div>

      {/* ─── 顶部 Toast 消息反馈 ─── */}
      {toastMsg && (
        <div
          className={`fixed top-16 right-8 z-[70] max-w-lg px-4 py-2.5 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top-3 ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-200'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-200'
              : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-200'
          }`}
        >
          {toastMsg.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
          ) : toastMsg.type === 'error' ? (
            <AlertCircle size={16} className="text-rose-500 shrink-0" />
          ) : (
            <Info size={16} className="text-blue-500 shrink-0" />
          )}
          <span>{toastMsg.message}</span>
        </div>
      )}

      {/* ─── 主体内容区：左侧表单配置 + 右侧生成预览与下载 ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 左侧配置面板 (MD3 风格卡片) */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-6 space-y-6">
          {/* 1. 二维码背景（单选：无、哆鑫宝背景） */}
          {showBackgroundField && (
            <div className="space-y-3 text-xs">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                二维码背景 <span className="text-rose-500">*</span>
              </label>
              <div
                role="radiogroup"
                aria-label="二维码背景选择"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {backgroundOptions.map((opt) => {
                  const isChecked = background === opt.value;
                  return (
                    <div
                      key={opt.value}
                      role="radio"
                      aria-checked={isChecked}
                      tabIndex={0}
                      onClick={() => handleBackgroundChange(opt.value)}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          handleBackgroundChange(opt.value);
                        }
                      }}
                      className={`relative cursor-pointer rounded-2xl border p-4 transition-all outline-none select-none ${
                        isChecked
                          ? 'border-primary-500 bg-primary-50/40 dark:bg-primary-950/20 shadow-xs ring-2 ring-primary-500/20'
                          : 'border-slate-200/90 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center transition-colors shrink-0 ${
                            isChecked
                              ? 'border-primary-600 bg-primary-600'
                              : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                          }`}
                        >
                          {isChecked && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>

                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 dark:text-zinc-100 text-sm">
                              {opt.label}
                            </span>
                            {opt.value === 'dxb' && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                官方模板
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                            {opt.description}
                          </p>
                        </div>

                        {opt.value === 'dxb' ? (
                          <div className="w-10 h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-zinc-700 shrink-0 shadow-xs">
                            <img
                              src={dxbBgThumbnail}
                              alt="哆鑫宝背景缩略图"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-14 rounded-lg border-2 border-dashed border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0 text-slate-400 dark:text-zinc-500">
                            <Layers size={18} />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. 码牌编号（输入框，默认空） */}
          {showPlateNoField && (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="merchant-qr-plate-no"
                  className="font-semibold text-slate-700 dark:text-zinc-300"
                >
                  码牌编号 <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                  用于生成唯一商户扫码链接与立牌展示编号（NO.xx）
                </span>
              </div>
              <input
                id="merchant-qr-plate-no"
                type="text"
                value={plateNo}
                onChange={(e) => handlePlateNoChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canGenerate && isFormComplete && !isGenerating) {
                    onConfirmClick();
                  }
                }}
                placeholder="请输入码牌编号（例如：10000001）"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white font-mono font-bold text-sm placeholder:font-sans placeholder:font-normal placeholder:text-xs placeholder:text-slate-400 outline-none hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
              />
            </div>
          )}

          {/* 3. 码牌类型（普通收款码、18费率收款码、谷雨计划收款码） */}
          {showCodeTypeField && (
            <div className="space-y-2.5 text-xs">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                码牌类型 <span className="text-rose-500">*</span>
              </label>
              <EmptyCodeTypeSelector
                options={codeTypeOptions}
                value={codeType}
                onChange={handleCodeTypeChange}
              />
            </div>
          )}

          {/* 4. 确认按钮：上边三个未选择时不可点击，选择完之后点击生成图片 */}
          <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-400 dark:text-zinc-500">
              {!isFormComplete ? '请完整选择二维码背景、输入码牌编号并选择码牌类型' : '所有选项已就绪，可点击确认生成'}
            </span>

            {canGenerate && (
              <button
                type="button"
                id="merchant-qr-submit-btn"
                disabled={!isFormComplete || isGenerating}
                onClick={onConfirmClick}
                className={`px-6 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center ${
                  !isFormComplete || isGenerating
                    ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed shadow-none'
                    : 'bg-primary-600 hover:bg-primary-700 text-white shadow-sm cursor-pointer'
                }`}
              >
                <span>{isGenerating ? '正在生成图片...' : '确认生成图片'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 右侧：生成的图片展示与下载区域 */}
        {showPreviewField && (
          <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <FileImage size={16} className="text-primary-600 dark:text-primary-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  商户二维码预览与交付
                </h3>
              </div>
              {generatedQr && (
                <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                  {generatedQr.createdAt}
                </span>
              )}
            </div>

            {generatedQr ? (
              <div className="space-y-5 animate-in zoom-in-95 duration-200">
                {/* 图片展示容器 */}
                <div className="flex items-center justify-center p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800">
                  <div className="max-w-[280px] sm:max-w-[320px] rounded-2xl overflow-hidden shadow-lg border border-slate-200/80 dark:border-zinc-700 bg-white">
                    <img
                      src={generatedQr.imageUrl}
                      alt={`商户二维码 NO.${generatedQr.plateNo}`}
                      className="w-full h-auto object-contain block select-none"
                    />
                  </div>
                </div>

                {/* 生成明细元数据卡片 */}
                <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl p-4 border border-slate-100 dark:border-zinc-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">码牌编号</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-white">
                      NO.{generatedQr.plateNo}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">码牌类型</span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${getEmptyCodeTypeBadgeClass(
                        generatedQr.codeType
                      )}`}
                    >
                      {generatedQr.codeType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">立牌背景</span>
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">
                      {generatedQr.background === 'dxb' ? '哆鑫宝官方背景' : '无背景'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3 pt-1 border-t border-slate-200/60 dark:border-zinc-700/60">
                    <span className="text-slate-500 dark:text-zinc-400 shrink-0">扫码链接</span>
                    <span
                      className="font-mono text-[11px] text-slate-600 dark:text-zinc-300 break-all text-right"
                      title={generatedQr.qrUrl}
                    >
                      {generatedQr.qrUrl}
                    </span>
                  </div>
                </div>

                {/* 下载按钮（生成图片后点击支持下载到本地） */}
                {canDownload && (
                  <button
                    type="button"
                    id="merchant-qr-download-btn"
                    onClick={handleDownload}
                    className="w-full py-3 rounded-xl font-bold text-xs bg-primary-600 hover:bg-primary-700 text-white shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Download size={15} />
                    <span>下载图片到本地</span>
                  </button>
                )}
              </div>
            ) : (
              /* 空白未生成占位态 */
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400 dark:text-zinc-500">
                  <ImageIcon size={26} />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    暂未生成商户二维码图片
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-zinc-500 max-w-xs leading-relaxed">
                    在左侧完成「二维码背景」、「码牌编号」和「码牌类型」的配置后，点击「确认生成图片」即可在此处预览并下载图片
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MerchantQrPage() {
  return (
    <ErrorBoundary>
      <MerchantQrPageContent />
    </ErrorBoundary>
  );
}
