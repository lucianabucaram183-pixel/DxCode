import React, { useRef } from 'react';
import { FileSpreadsheet, Upload, Download, FileCheck2, Sparkles } from 'lucide-react';

interface BatchTransferUploadStepProps {
  fileName: string;
  onFile: (file: File) => void;
  onDownloadTemplate: () => void;
  /** 载入演示数据（仅供原型演示） */
  onLoadDemo: () => void;
  /** 是否显示演示按钮（仅演示账号可见） */
  showDemo?: boolean;
}

/** 步骤 1：下载模板 + 上传 Excel（MD3 风格） */
const BatchTransferUploadStep: React.FC<BatchTransferUploadStepProps> = ({ fileName, onFile, onDownloadTemplate, onLoadDemo, showDemo }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700">
        <span className="text-[11px] text-slate-500 dark:text-zinc-400">还没有模板？下载后按格式填写可减少校验失败</span>
        <button
          type="button"
          onClick={onDownloadTemplate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary-500 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-xs font-bold ring-2 ring-primary-500/20 hover:bg-primary-100 dark:hover:bg-primary-950/60 transition-colors cursor-pointer"
        >
          <Download size={13} />
          下载模板
        </button>
      </div>

      <div className="p-4 bg-primary-50/60 dark:bg-primary-950/30 rounded-2xl border border-primary-200 dark:border-primary-900/60">
        <div className="flex items-start gap-2.5">
          <FileSpreadsheet size={16} className="text-primary-600 dark:text-primary-400 mt-0.5 shrink-0" />
          <div className="space-y-1 text-[11px] leading-relaxed text-primary-900/80 dark:text-primary-200/80">
            <p className="font-bold text-[12px] text-primary-800 dark:text-primary-200">导入前请务必阅读</p>
            <p>1. 表格需填写「姓名昵称」「账号」「现直属上级」三列，姓名与账号缺失任意一列该行将无法匹配成员。</p>
            <p>2. 仅业务员的直属上级（当前操作人）可转移其业务员，且只能转移给同一集团下的机构。</p>
            <p>3. 转移生效后名下全部资源（商户、库存、业绩等）同步转移；无需填写转移原因。</p>
          </div>
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 ${
          dragging
            ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-950/40'
            : 'border-slate-300 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/30 hover:border-primary-400 hover:bg-primary-50/40'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = '';
          }}
        />
        <div className="w-12 h-12 mx-auto rounded-2xl bg-primary-50 dark:bg-primary-950/60 flex items-center justify-center text-primary-600 dark:text-primary-400 shadow-xs">
          <Upload size={22} />
        </div>
        <p className="mt-3 text-sm font-bold text-slate-800 dark:text-zinc-100">点击上传 Excel，或将文件拖拽到此处</p>
        <p className="mt-1 text-[11px] text-slate-400 dark:text-zinc-500">支持 .xlsx / .xls 格式，单次不超过 200 行</p>
        {showDemo && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLoadDemo();
            }}
            title="仅供演示：无需准备文件，直接载入一批示例数据体验校验与转移流程"
            className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-xs font-bold shadow-xs hover:bg-amber-100 dark:hover:bg-amber-950/50 transition-colors cursor-pointer"
          >
            <Sparkles size={13} />
            载入演示数据
          </button>
        )}
      </div>

      {fileName && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 animate-in fade-in duration-150">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileCheck2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-200 truncate">{fileName}</p>
              <p className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80">已读取文件，正在校验数据…</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchTransferUploadStep;