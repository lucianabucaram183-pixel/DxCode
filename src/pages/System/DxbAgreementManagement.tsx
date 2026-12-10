import React, { useRef } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Info,
  UploadCloud,
  X,
} from 'lucide-react';
import M3Select from '../../components/ui/M3Select';
import { usePermission } from '../../hooks/usePermission';
import { useDxbAgreementViewModel } from './viewmodels/useDxbAgreementViewModel';
import type { DxbAgreement, DxbAgreementType } from '../../types/dxbAgreement';

export default function DxbAgreementManagement() {
  const {
    agreements,
    toastMsg,
    previewAgreement,
    isUploadModalOpen,
    uploadType,
    uploadFile,
    uploadError,
    agreementTypes,
    setUploadType,
    handleFileUpload,
    openUploadModal,
    closeUploadModal,
    handleModalFileChange,
    handleConfirmModalUpload,
    openPreview,
    closePreview,
    handleDownload,
  } = useDxbAgreementViewModel();
  const { hasButton } = usePermission();
  const canDownload = hasButton('btn:system:dxb-agreement:download');
  const canUpload = hasButton('btn:system:dxb-agreement:upload');
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const modalFileInputRef = useRef<HTMLInputElement | null>(null);

  const renderToast = () =>
    toastMsg && (
      <div className="fixed top-20 right-8 z-[80] animate-in fade-in slide-in-from-top-4 duration-200">
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
            toastMsg.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
              : toastMsg.type === 'info'
              ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/80 dark:border-blue-800 dark:text-blue-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
          }`}
        >
          {toastMsg.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {toastMsg.text}
        </div>
      </div>
    );

  const renderUploadModal = () =>
    isUploadModalOpen && (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl w-full max-w-lg overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-300">
                <UploadCloud size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">上传协议</h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                  选择协议类型并上传 PDF 附件
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeUploadModal}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
              title="关闭"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-5 space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-200 mb-2">
                <span className="text-rose-500 mr-1">*</span>协议类型
              </label>
              <M3Select
                value={uploadType}
                onChange={(val) => setUploadType(val as DxbAgreementType)}
                options={agreementTypes.map((type) => ({ value: type, label: type }))}
                placeholder="请选择协议类型"
                searchable={false}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-200 mb-2">
                <span className="text-rose-500 mr-1">*</span>上传 PDF 文件
              </label>
              <input
                ref={modalFileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  handleModalFileChange(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => modalFileInputRef.current?.click()}
                className="w-full flex flex-col items-center gap-2 px-4 py-6 rounded-2xl border border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/40 text-slate-600 dark:text-zinc-300 hover:border-primary-400 hover:bg-primary-50/60 dark:hover:bg-primary-950/20 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
              >
                <UploadCloud size={22} className="text-primary-500" />
                <span className="text-xs font-bold">
                  {uploadFile ? '重新选择 PDF 文件' : '点击选择 PDF 文件'}
                </span>
                <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                  仅支持 PDF，重新上传会覆盖对应协议已上传的附件
                </span>
              </button>
              {uploadFile && (
                <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 truncate">
                  已选择：{uploadFile.name}
                </div>
              )}
              {uploadError && (
                <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  <AlertCircle size={13} />
                  {uploadError}
                </div>
              )}
            </div>
          </div>

          <div className="px-5 py-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeUploadModal}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleConfirmModalUpload}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
            >
              <UploadCloud size={14} />
              确认上传
            </button>
          </div>
        </div>
      </div>
    );

  const renderPreviewModal = () =>
    previewAgreement && (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl w-full max-w-5xl h-[86vh] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-300 shrink-0">
                <FileText size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  附件在线预览
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                  {previewAgreement.fileName || previewAgreement.agreementName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closePreview}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
              title="关闭预览"
            >
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 bg-slate-100 dark:bg-zinc-950">
            <iframe
              src={previewAgreement.fileUrl}
              title={`${previewAgreement.agreementName} PDF 预览`}
              className="w-full h-full border-0"
            />
          </div>
          <div className="px-5 py-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
              {previewAgreement.agreementType} · 最近更新：{previewAgreement.updatedAt || '—'} · 操作人：
              {previewAgreement.operator || '—'}
            </span>
            <button
              type="button"
              onClick={closePreview}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer shrink-0"
            >
              关闭预览
            </button>
          </div>
        </div>
      </div>
    );

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {renderToast()}

      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary-50 dark:bg-primary-950/40 flex items-center justify-center shrink-0">
            <FileText size={18} className="text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">dxb协议管理</h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              维护哆鑫宝（dxb）协议附件，支持 PDF 在线预览、下载与覆盖上传。
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-[11px] font-semibold shrink-0">
          <Info size={13} />
          仅支持 PDF，重新上传会覆盖原附件
        </span>
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          disabled={!canUpload}
          onClick={openUploadModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-primary-500 cursor-pointer"
        >
          <UploadCloud size={14} />
          上传协议
        </button>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3.5 whitespace-nowrap">协议类型</th>
                <th className="p-3.5 whitespace-nowrap">协议名称</th>
                <th className="p-3.5 whitespace-nowrap">操作人</th>
                <th className="p-3.5 whitespace-nowrap">更新时间</th>
                <th className="p-3.5 whitespace-nowrap">附件</th>
                <th className="p-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {agreements.map((agreement: DxbAgreement) => (
                <tr
                  key={agreement.id}
                  className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors"
                >
                  <td className="p-3.5">
                    <span className="px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-[11px] font-semibold">
                      {agreement.agreementType}
                    </span>
                  </td>
                  <td className="p-3.5 font-bold text-slate-800 dark:text-zinc-100">
                    {agreement.agreementName}
                  </td>
                  <td className="p-3.5">{agreement.operator || '—'}</td>
                  <td className="p-3.5 font-mono text-slate-400">{agreement.updatedAt || '—'}</td>
                  <td className="p-3.5">
                    {agreement.fileUrl ? (
                      <button
                        type="button"
                        onClick={() => openPreview(agreement)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/60 dark:hover:bg-primary-900/50 text-primary-600 dark:text-primary-300 text-[11px] font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer max-w-full"
                        title={agreement.fileName}
                      >
                        <Eye size={12} className="shrink-0" />
                        <span className="truncate">{agreement.fileName}</span>
                      </button>
                    ) : (
                      <span className="text-slate-400 dark:text-zinc-500">未上传</span>
                    )}
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={!canDownload}
                        onClick={() => handleDownload(agreement)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/40 text-emerald-600 dark:text-emerald-300 text-[11px] font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        title="下载协议附件"
                      >
                        <Download size={12} />
                        下载
                      </button>
                      <button
                        type="button"
                        disabled={!canUpload}
                        onClick={() => fileInputRefs.current[agreement.id]?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/60 dark:hover:bg-primary-900/50 text-primary-600 dark:text-primary-300 text-[11px] font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        title={agreement.fileName ? '覆盖上传 PDF 附件' : '上传 PDF 附件'}
                      >
                        <UploadCloud size={12} />
                        {agreement.fileName ? '重新上传' : '上传'}
                      </button>
                      <input
                        ref={(el) => {
                          fileInputRefs.current[agreement.id] = el;
                        }}
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          handleFileUpload(agreement, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {renderUploadModal()}
      {renderPreviewModal()}
    </div>
  );
}
