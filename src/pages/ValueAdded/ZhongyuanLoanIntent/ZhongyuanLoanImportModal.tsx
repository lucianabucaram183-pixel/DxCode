import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Download,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { ZhongyuanLoanIntentItem, ImportPreviewResult } from '../../../types/zhongyuanLoan';

interface ZhongyuanLoanImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownloadTemplate: () => void;
  onParseFile: (file: File) => Promise<ImportPreviewResult>;
  onConfirmImport: (validList: Partial<ZhongyuanLoanIntentItem>[]) => void;
}

export default function ZhongyuanLoanImportModal({
  isOpen,
  onClose,
  onDownloadTemplate,
  onParseFile,
  onConfirmImport,
}: ZhongyuanLoanImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseResult, setParseResult] = useState<ImportPreviewResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const processFile = async (file: File) => {
    setSelectedFile(file);
    setErrorMessage('');
    setIsParsing(true);
    try {
      const result = await onParseFile(file);
      setParseResult(result);
    } catch (err: any) {
      setErrorMessage(err?.message || '文件解析失败，请确保格式为标准的 Excel 或 CSV 文件');
      setParseResult(null);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParseResult(null);
    setErrorMessage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleConfirm = () => {
    if (parseResult && parseResult.validList.length > 0) {
      onConfirmImport(parseResult.validList);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 flex items-center justify-center text-primary-600 dark:text-primary-400">
              <Upload size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">批量导入意向客户</h3>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                支持导入 Excel (.xlsx, .xls) 或 CSV 文件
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

        {/* 主体 */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 text-xs">
          {/* 下载模板横幅 */}
          <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 rounded-2xl border border-blue-200/80 dark:border-blue-900/40 flex items-center justify-between">
            <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
              <FileSpreadsheet size={16} className="shrink-0" />
              <span>请严格按照标准导入模板规范整理数据后进行上传</span>
            </div>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="px-3 py-1.5 bg-white dark:bg-zinc-800 hover:bg-blue-100 dark:hover:bg-zinc-700 text-blue-700 dark:text-blue-300 rounded-xl border border-blue-200 dark:border-blue-800 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Download size={13} />
              下载导入模板
            </button>
          </div>

          {/* 文件上传区域 */}
          {!parseResult ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-primary-500 dark:hover:border-primary-500 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-slate-50/50 dark:bg-zinc-800/30"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-3">
                <Upload size={24} />
              </div>
              <p className="font-bold text-slate-800 dark:text-zinc-200 text-xs mb-1">
                点击选择文件，或将 Excel 文件拖拽至此处
              </p>
              <span className="text-slate-400 dark:text-zinc-500 text-[11px]">
                支持扩展名：.xlsx, .xls, .csv，单次建议不超过 500 条
              </span>
            </div>
          ) : (
            <div className="space-y-4">
              {/* 解析统计卡片 */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-2xl border border-slate-200/70 dark:border-zinc-700">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-800 dark:text-zinc-200">
                    已加载文件：{selectedFile?.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold text-[11px]">
                      校验有效：{parseResult.successCount} 条
                    </span>
                    {parseResult.failCount > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-semibold text-[11px]">
                        异常失败：{parseResult.failCount} 条
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <RotateCcw size={12} />
                  重新选择
                </button>
              </div>

              {/* 异常错误明细提示 */}
              {parseResult.failCount > 0 && (
                <div className="p-3 bg-rose-50/70 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-900/50 space-y-2">
                  <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300 font-bold">
                    <AlertTriangle size={14} />
                    <span>检测到以下数据行存在格式或必填项缺失，将自动跳过：</span>
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                    {parseResult.errorList.map((err, i) => (
                      <div
                        key={i}
                        className="text-[11px] text-rose-600 dark:text-rose-400 flex items-start gap-2"
                      >
                        <span className="font-mono font-bold">第 {err.rowNumber} 行：</span>
                        <span>{err.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 有效导入数据预览 */}
              {parseResult.validList.length > 0 && (
                <div className="space-y-2">
                  <span className="font-bold text-slate-700 dark:text-zinc-300">
                    可导入数据预览（前 5 条展示）：
                  </span>
                  <div className="rounded-xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
                    <table className="w-full text-left text-xs whitespace-nowrap">
                      <thead className="bg-slate-50 dark:bg-zinc-800/80 text-slate-500 font-semibold border-b border-slate-200 dark:border-zinc-700">
                        <tr>
                          <th className="p-2.5">商户名称</th>
                          <th className="p-2.5">聚合商户号</th>
                          <th className="p-2.5">法人姓名</th>
                          <th className="p-2.5">所属区域</th>
                          <th className="p-2.5">业务员</th>
                          <th className="p-2.5">办理状态</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {parseResult.validList.slice(0, 5).map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-2.5 font-bold text-slate-800 dark:text-zinc-200">
                              {item.merchantName}
                            </td>
                            <td className="p-2.5 font-mono text-purple-600 dark:text-purple-400">
                              {item.aggregatedMerchantId}
                            </td>
                            <td className="p-2.5 text-slate-600 dark:text-zinc-300">
                              {item.legalPersonName}
                            </td>
                            <td className="p-2.5 text-slate-500">{item.regionText}</td>
                            <td className="p-2.5 text-slate-600 dark:text-zinc-300">
                              {item.salespersonName}
                            </td>
                            <td className="p-2.5">
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                {item.status || '待初审'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-rose-50 text-rose-700 rounded-xl border border-rose-200 flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* 底部 */}
        <div className="flex justify-between items-center px-6 py-3.5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30">
          <span className="text-[11px] text-slate-400 dark:text-zinc-500">
            {parseResult
              ? `准备就绪，点击“确认导入”将写入 ${parseResult.successCount} 条数据`
              : '请先选取数据文件进行自动合法性校验'}
          </span>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              disabled={!parseResult || parseResult.successCount === 0 || isParsing}
              onClick={handleConfirm}
              className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 size={14} />
              确认导入 {parseResult ? `(${parseResult.successCount})` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
