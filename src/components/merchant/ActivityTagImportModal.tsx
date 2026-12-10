import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { AlertCircle, CheckCircle, CloudUpload, Download, FileSpreadsheet, Info } from 'lucide-react';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { useBatchAuditStore, nextBatchAuditId, type BatchAuditApplication, type BatchActivityChangeDetail } from '../../utils/batchAudit';
import { formatNow } from '../../utils/merchantStorage';
import type { ActivityTagChangePreviewItem } from '../../types/bankActivity';

/** 弹窗步骤条 */
const TAG_MODAL_STEPS = ['上传与解析', '匹配校验', '确认与覆盖', '完成'];
/** 匹配成功 / 匹配失败列表每页条数（超过则分页） */
const TAG_PAGE_SIZE = 5;

type ToastType = 'success' | 'error' | 'info';

export interface ActivityTagImportModalProps {
  open: boolean;
  onClose: () => void;
  /** 操作人账号（写入批量审核申请） */
  operator?: string;
  onToast?: (text: string, type?: ToastType) => void;
}

/**
 * 导入变更活动标签（商户列表入口）
 * - 下载报名模板 → 上传/模拟导入 → 按「三方商户号 + 所属通道」匹配预检 → 确认后生成批量审核表（批量变更活动）
 * - 活动商户库来自 useBankActivityStore，因此可在商户列表页直接使用
 */
export default function ActivityTagImportModal({ open, onClose, operator = 'admin', onToast }: ActivityTagImportModalProps) {
  const activityMerchants = useBankActivityStore((s) => s.merchants);
  const importActivityTags = useBankActivityStore((s) => s.importActivityTags);

  const [previewList, setPreviewList] = useState<ActivityTagChangePreviewItem[]>([]);
  const [stats, setStats] = useState<{ updated: number; mismatched: number } | null>(null);
  const [successPage, setSuccessPage] = useState(1);
  const [failPage, setFailPage] = useState(1);

  const toast = (text: string, type: ToastType = 'success') => onToast?.(text, type);

  /** 重置预检结果（关闭 / 返回重新上传时调用） */
  const resetPreview = () => {
    setPreviewList([]);
    setStats(null);
    setSuccessPage(1);
    setFailPage(1);
  };

  const handleClose = () => {
    resetPreview();
    onClose();
  };

  /** 下载报名模板 */
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        '三方商户号': '848100294819001',
        '所属通道': '国通',
        '商户名称': '郑州市金水区优鲜生活超市',
        '新活动标签': '新客立减',
        '活动编号': 'TAG2026-001',
      },
      {
        '三方商户号': '822300192847102',
        '所属通道': '易生',
        '商户名称': '洛阳老城区味美餐饮店',
        '新活动标签': '刷卡返现',
        '活动编号': 'TAG2026-002',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '批量报名模板');
    XLSX.writeFile(wb, '批量变更活动标签-报名模板.xlsx');
    toast('已成功下载「批量变更活动标签-报名模板.xlsx」！', 'success');
  };

  /** 点击上传：自动模拟演示数据并预检（与活动商户页原交互一致） */
  const handleSimulateImport = () => {
    const demo = activityMerchants.slice(0, 6).map((m, i) => ({
      activityName: m.activityName || '新客立减活动',
      activityNo: `TAG2026-00${i + 1}`,
      merchantName: m.merchantName,
      thirdPartyMerchantNo: m.thirdPartyMerchantNo,
      channel: m.channel,
      activityTag: i % 2 === 0 ? '新客立减' : '刷卡返现',
    }));
    // 追加 6 条匹配失败演示行，覆盖三类失败场景：
    // 1) 通道不符（商户号存在但所属通道对不上）×2  2) 未查找到商户号 ×3  3) 商户号缺失 ×1
    if (demo.length >= 2) {
      const wrongChannel = (base: typeof demo[0]) => (base.channel === '拉卡拉' ? '易生' : '拉卡拉');
      demo.push(
        {
          activityName: '周末满减活动',
          activityNo: 'TAG2026-101',
          merchantName: demo[0].merchantName,
          thirdPartyMerchantNo: demo[0].thirdPartyMerchantNo,
          channel: wrongChannel(demo[0]),
          activityTag: '周末满减',
        },
        {
          activityName: '积分加倍活动',
          activityNo: 'TAG2026-102',
          merchantName: demo[1].merchantName,
          thirdPartyMerchantNo: demo[1].thirdPartyMerchantNo,
          channel: wrongChannel(demo[1]),
          activityTag: '积分加倍',
        },
      );
    }
    demo.push(
      {
        activityName: '文旅餐饮商圈消费满减活动',
        activityNo: 'TAG2026-103',
        merchantName: '南阳市卧龙区兴盛五金商行',
        thirdPartyMerchantNo: '899900000000001',
        channel: '易生',
        activityTag: '商圈满减',
      },
      {
        activityName: '新客立减活动',
        activityNo: 'TAG2026-104',
        merchantName: '洛阳市西工区百味鲜餐饮店',
        thirdPartyMerchantNo: '899900000000002',
        channel: '拉卡拉',
        activityTag: '新客立减',
      },
      {
        activityName: '刷卡返现活动',
        activityNo: 'TAG2026-105',
        merchantName: '开封市鼓楼区汴梁特产商行',
        thirdPartyMerchantNo: '899900000000003',
        channel: '银盛',
        activityTag: '刷卡返现',
      },
      {
        activityName: '刷卡返现活动',
        activityNo: 'TAG2026-106',
        merchantName: '武汉市江汉区楚天日用百货商行',
        thirdPartyMerchantNo: '',
        channel: '银盛',
        activityTag: '刷卡返现',
      },
    );
    const result = importActivityTags(demo, operator);
    setPreviewList(result.previewList);
    setStats({ updated: result.updatedCount, mismatched: result.mismatchedCount });
    setSuccessPage(1);
    setFailPage(1);
    toast(`模拟导入完成：成功匹配并提交审核 ${result.updatedCount} 条，未匹配 ${result.mismatchedCount} 条`, 'info');
  };

  /** 导出预检明细（更新明细 + 校验结果） */
  const handleExportPreview = () => {
    if (previewList.length === 0) {
      toast('暂无可导出的明细，请先上传 Excel！', 'info');
      return;
    }
    const exportRows = previewList.map((row) => ({
      '三方商户号': row.thirdPartyMerchantNo,
      '所属通道': row.channel,
      '商户名称': row.merchantName,
      '原活动标签': row.oldTag,
      '新活动标签': row.newTag,
      '活动标签编码': row.activityNo,
      '校验结果': row.isMismatch ? '未匹配' : '已成功匹配并提交审核',
      '失败原因': row.mismatchReason || '',
    }));
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '批量变更活动标签明细');
    XLSX.writeFile(wb, '批量变更活动标签-明细导出.xlsx');
    toast(`已成功导出 ${exportRows.length} 条更新明细！`, 'success');
  };

  /** 确认完成：按匹配成功行生成批量审核表（批量变更活动），审核通过后落地 */
  const handleConfirm = () => {
    const updatedRows = previewList.filter((r) => !r.isMismatch);
    if (updatedRows.length > 0) {
      const activityDetails: BatchActivityChangeDetail[] = updatedRows.map((r) => {
        const matched = activityMerchants.find((m) => m.thirdPartyMerchantNo === r.thirdPartyMerchantNo);
        return {
          merchantName: r.merchantName,
          thirdPartyMerchantNo: r.thirdPartyMerchantNo,
          region: (matched?.merchantRegion || []).join(' / ') || '—',
          oldActivity: r.oldTag,
          newActivity: r.newTag,
        };
      });
      const app: BatchAuditApplication = {
        id: nextBatchAuditId(),
        type: '批量变更活动',
        count: updatedRows.length,
        channel: updatedRows[0]?.channel || '—',
        applicant: operator,
        applyTime: formatNow(),
        auditStatus: '待审核',
        auditor: '—',
        auditTime: '—',
        details: [],
        activityDetails,
      };
      useBatchAuditStore.getState().appendApplication(app);
      toast(`已自动生成批量审核表（批量变更活动 ${updatedRows.length} 户，待审核）`, 'success');
    }
    resetPreview();
    onClose();
  };

  /** 预检结果单列表渲染（成功 / 失败各一个列表，超 5 条分页） */
  const renderPreviewSection = (
    title: string,
    tone: 'success' | 'fail',
    rows: ActivityTagChangePreviewItem[],
    page: number,
    setPage: React.Dispatch<React.SetStateAction<number>>,
  ) => {
    const isFail = tone === 'fail';
    const totalPages = Math.max(1, Math.ceil(rows.length / TAG_PAGE_SIZE));
    const cur = Math.min(page, totalPages);
    const pageRows = rows.slice((cur - 1) * TAG_PAGE_SIZE, cur * TAG_PAGE_SIZE);
    return (
      <div className="flex flex-col">
        <div className={`flex items-center gap-1.5 px-1 pb-2 text-xs font-bold ${isFail ? 'text-rose-600' : 'text-emerald-600'}`}>
          {isFail ? <AlertCircle size={14} /> : <CheckCircle size={14} />}
          {title}
        </div>
        <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-700">
              <tr>
                <th className="p-3">三方商户号</th>
                <th className="p-3">所属通道</th>
                <th className="p-3">商户名称</th>
                {isFail ? (
                  <th className="p-3 text-center">新活动标签</th>
                ) : (
                  <th className="p-3 text-center">原活动标签 → 新活动标签</th>
                )}
                <th className="p-3">活动标签编码</th>
                <th className="p-3">{isFail ? '失败原因' : '校验结果'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
              {pageRows.map((row) => (
                <tr key={row.key} className={row.isMismatch ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''}>
                  <td className="p-3 font-mono">{row.thirdPartyMerchantNo}</td>
                  <td className="p-3">{row.channel}</td>
                  <td className="p-3 font-semibold">{row.merchantName}</td>
                  {isFail ? (
                    <td className="p-3 text-center">
                      <span className="text-violet-600 dark:text-violet-400 font-semibold">{row.newTag}</span>
                    </td>
                  ) : (
                    <td className="p-3 text-center">
                      <span className="text-slate-400 line-through">{row.oldTag}</span>
                      <span className="text-slate-400 mx-1">→</span>
                      <span className="text-violet-600 dark:text-violet-400 font-semibold">{row.newTag}</span>
                    </td>
                  )}
                  <td className="p-3 font-mono text-slate-500">{row.activityNo}</td>
                  <td className="p-3">
                    {isFail ? (
                      <span className="text-rose-500 font-bold flex items-center gap-1">
                        <AlertCircle size={12} />
                        {row.mismatchReason}
                      </span>
                    ) : (
                      <span className="text-emerald-600 font-bold flex items-center gap-1">
                        <CheckCircle size={12} />
                        已成功匹配并提交审核
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > TAG_PAGE_SIZE && (
            <div className="flex items-center justify-end gap-3 px-3 py-2 border-t border-slate-100 dark:border-zinc-800 text-[11px] text-slate-500">
              <button
                type="button"
                disabled={cur <= 1}
                onClick={() => setPage(cur - 1)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
              >
                上一页
              </button>
              <span className="font-mono">{cur} / {totalPages}</span>
              <button
                type="button"
                disabled={cur >= totalPages}
                onClick={() => setPage(cur + 1)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
              >
                下一页
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const step = previewList.length > 0 ? 3 : 1;
  const successRows = useMemo(() => previewList.filter((r) => !r.isMismatch), [previewList]);
  const failRows = useMemo(() => previewList.filter((r) => r.isMismatch), [previewList]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-auto text-xs">
        {/* 头部 */}
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">批量变更活动标签</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-600 text-xs font-medium border border-primary-100">活动标签</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="px-6 pb-2">
          {/* 使用范围（置顶） */}
          <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
              <Info size={15} /> 使用范围
            </div>
            <p className="mt-1.5 text-slate-600 dark:text-zinc-400 leading-relaxed">
              1）先下载「批量报名模板」，按列填写 <strong className="text-slate-700 dark:text-zinc-200">三方商户号 / 所属通道 / 商户名称 / 新活动标签 / 活动编号</strong>；
              2）上传填写好的 Excel，系统将按「三方商户号 + 所属通道」匹配并更新活动标签。
            </p>
          </div>

          {/* 下载模板 */}
          <div className="mt-4">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-sm text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 active:bg-slate-100 transition-colors cursor-pointer"
            >
              <FileSpreadsheet size={16} className="text-primary-600" />
              下载报名模板
            </button>
          </div>

          {/* 步骤条 */}
          <div className="mt-5 mb-1 flex items-center">
            {TAG_MODAL_STEPS.map((label, i) => {
              const n = i + 1;
              const active = n === step;
              const done = n < step;
              return (
                <React.Fragment key={label}>
                  {i > 0 && <div className={`flex-1 h-0.5 mx-2 ${done || active ? 'bg-primary-500' : 'bg-slate-200 dark:bg-zinc-700'}`} />}
                  <div className="flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${active || done ? 'bg-primary-600 text-white' : 'bg-slate-200 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400'}`}>{n}</span>
                    <span className={`text-sm whitespace-nowrap ${active ? 'text-primary-600 font-semibold' : done ? 'text-slate-700 dark:text-zinc-300' : 'text-slate-400 dark:text-zinc-500'}`}>{label}</span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* 步骤内容 */}
        <div className="px-6 py-6 min-h-[280px] flex flex-col">
          {previewList.length === 0 ? (
            <div className="m-auto flex flex-col items-center justify-center py-6">
              <div className="w-20 h-20 rounded-full bg-primary-50 dark:bg-primary-950/40 flex items-center justify-center mb-5">
                <CloudUpload size={36} className="text-primary-500" />
              </div>
              <button
                type="button"
                onClick={handleSimulateImport}
                className="px-8 py-2.5 bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white rounded-full text-sm font-semibold shadow-md shadow-primary-600/20 transition-all cursor-pointer"
              >
                点击上传
              </button>
              <p className="mt-3 text-slate-400">点击后自动模拟演示数据进行导入预检（支持 .xlsx、.xls、.csv 格式表格文件）</p>
            </div>
          ) : (
            <>
              {stats && (
                <div className="flex items-center gap-4 bg-slate-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-slate-100 dark:border-zinc-700/50">
                  <div className="text-emerald-600 font-bold">
                    ✓ 成功匹配并提交审核: {stats.updated} 条
                  </div>
                  <div className="text-rose-600 font-bold">
                    ✕ 未查找到匹配商户: {stats.mismatched} 条
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto flex flex-col gap-4 pr-1">
                {renderPreviewSection('匹配成功', 'success', successRows, successPage, setSuccessPage)}
                {renderPreviewSection('匹配失败', 'fail', failRows, failPage, setFailPage)}
              </div>
            </>
          )}
        </div>

        {/* 返回重新上传 */}
        {previewList.length > 0 && (
          <div className="px-6 pb-3 flex justify-center">
            <button
              type="button"
              onClick={resetPreview}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 transition-colors cursor-pointer"
            >
              ← 返回重新上传
            </button>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 px-6 pb-5">
          {previewList.length > 0 && (
            <button
              type="button"
              onClick={handleExportPreview}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download size={14} className="text-emerald-600" />
              导出明细
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
          >
            确认完成
          </button>
        </div>
      </div>
    </div>
  );
}
