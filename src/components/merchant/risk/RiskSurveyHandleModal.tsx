import React, { useEffect, useState } from 'react';
import { CloudUpload, FileText, Paperclip, Trash2, X } from 'lucide-react';
import {
  RISK_MATERIAL_FIELDS,
  type RiskMerchantRow,
  type RiskRectifySubmitter,
} from '../../../types/riskMerchant';
import {
  resolveAuditStatusText,
  resolveMeasuresText,
  resolveDisposalText,
} from '../../../utils/riskMerchantStorage';

const SUBMITTER_OPTIONS: { value: RiskRectifySubmitter; label: string; desc: string }[] = [
  { value: '展业端（多鑫创联）', label: '展业端（多鑫创联）', desc: '展业人员代商户提交整改材料' },
  { value: '商户端（哆鑫宝）', label: '商户端（哆鑫宝）', desc: '商户在哆鑫宝端提交整改材料' },
  { value: '管理后台', label: '管理后台', desc: '管理后台提交，无需平台客服审核' },
];

export interface RiskSurveyHandleModalProps {
  row: RiskMerchantRow;
  /** 是否具备处理权限（未开放代提交时仅查看权限的角色按只读展示） */
  canHandle: boolean;
  /** 提交整改：返回 true 表示提交成功（由父级关闭弹窗） */
  onSubmit: (remark: string, materials: Record<string, string[]>, source: RiskRectifySubmitter) => boolean;
  onClose: () => void;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1 text-xs">
      <span className="w-28 shrink-0 text-slate-400 dark:text-zinc-500">{label}</span>
      <span className="min-w-0 flex-1 break-all text-slate-800 dark:text-zinc-100">{value || '—'}</span>
    </div>
  );
}

/**
 * 风控整改处理
 * - 可编辑：审核状态为 1 未整改 / 4 审核驳回，且具备处理权限；调查类型为通知不可修改
 * - 只读：待平台审核 / 待三方审核 / 三方审核通过 / 调查删除
 * - 提交整改后按提交方/通道流转审核状态
 */
export default function RiskSurveyHandleModal({ row, canHandle, onSubmit, onClose }: RiskSurveyHandleModalProps) {
  const editable =
    row.surveyType !== '2' &&
    (row.auditStatus === '1' || row.auditStatus === '4') &&
    canHandle;

  const [remark, setRemark] = useState(row.handleRemark || '');
  const [materials, setMaterials] = useState<Record<string, string[]>>(row.handleMaterials || {});
  const [source, setSource] = useState<RiskRectifySubmitter>(
    row.rectifySubmitter || '展业端（多鑫创联）',
  );
  const [error, setError] = useState('');

  // 切换目标记录时按该记录回显
  useEffect(() => {
    setRemark(row.handleRemark || '');
    setMaterials(row.handleMaterials || {});
    setSource(row.rectifySubmitter || '展业端（多鑫创联）');
    setError('');
  }, [row.id, row.handleRemark, row.handleMaterials, row.rectifySubmitter]);

  /** 模拟上传：按材料项追加一个演示文件名 */
  const handleUpload = (uploadKey: string, label: string) => {
    setError('');
    setMaterials((prev) => {
      const list = prev[uploadKey] || [];
      const nextName = `${label}_${list.length + 1}.jpg`;
      return { ...prev, [uploadKey]: [...list, nextName] };
    });
  };

  const handleRemove = (uploadKey: string, name: string) => {
    setMaterials((prev) => ({
      ...prev,
      [uploadKey]: (prev[uploadKey] || []).filter((item) => item !== name),
    }));
  };

  const handleSubmit = () => {
    const ok = onSubmit(remark, materials, source);
    if (ok) return;
    setError(remark.trim() ? '请上传所有需提交的材料' : '请填写整改说明');
  };

  const rejectReason = row.rejectReasons && row.rejectReasons.length > 0 ? row.rejectReasons[row.rejectReasons.length - 1] : '';
  const showNotify = row.surveyType === '2' || row.auditStatus === '5';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">风控整改处理</h3>
            <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-zinc-400">
              {row.merchantName} · 调查编号 {row.surveyId || '—'} · {editable ? '可编辑' : '只读'}
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
          {row.surveyType === '2' && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300">
              调查类型为「通知」，该记录不可修改。
            </div>
          )}
          {/* 基本资料 */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
            <div className="mb-2 text-xs font-bold text-slate-700 dark:text-zinc-200">调查信息</div>
            <Field label="商户号" value={row.custId} />
            <Field label="商户名称" value={row.merchantName} />
            <Field label="调查编号" value={row.surveyId} />
            <Field label="调查原因" value={row.surveyReason} />
            <Field label="原因具体说明" value={row.reasonDetail} />
            <Field label="到期时间" value={row.expireTime} />
            <Field label="当前限制措施" value={resolveMeasuresText(row)} />
            <Field label="审核状态" value={resolveAuditStatusText(row)} />
            <Field label="审核通过时间" value={row.approveTime} />
            <Field label="处置措施" value={resolveDisposalText(row)} />
            {row.auditStatus === '4' && (
              <Field label="驳回原因" value={<span className="text-rose-600 dark:text-rose-400">{rejectReason || '—'}</span>} />
            )}
          </div>

          {/* 所需材料 */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
            <div className="mb-2.5 text-xs font-bold text-slate-700 dark:text-zinc-200">所需材料</div>
            <div className="space-y-2.5">
              {RISK_MATERIAL_FIELDS.map((item) => {
                const required = row[item.key] === '1';
                const files = materials[item.uploadKey] || [];
                return (
                  <div key={item.key} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-zinc-100">
                        {item.label}
                        <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${required ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400' : 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                          {required ? '需提交' : '无需提交'}
                        </span>
                      </span>
                      {required && editable && (
                        <button
                          type="button"
                          onClick={() => handleUpload(item.uploadKey, item.label)}
                          className="inline-flex h-7 items-center gap-1 rounded-xl bg-primary-600 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer"
                        >
                          <CloudUpload size={12} />
                          上传
                        </button>
                      )}
                    </div>
                    {required && (
                      <div className="mt-2 space-y-1">
                        {files.length === 0 ? (
                          <div className="text-[11px] text-slate-400 dark:text-zinc-500">
                            {editable ? '暂未上传，请上传材料' : '未上传'}
                          </div>
                        ) : (
                          files.map((name) => (
                            <div
                              key={name}
                              className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                            >
                              <span className="inline-flex min-w-0 items-center gap-1">
                                <Paperclip size={11} />
                                <span className="truncate">{name}</span>
                              </span>
                              {editable && (
                                <button
                                  type="button"
                                  aria-label={`删除 ${name}`}
                                  onClick={() => handleRemove(item.uploadKey, name)}
                                  className="text-slate-400 transition-colors hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 整改提交方 */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
            <div className="mb-2.5 text-xs font-bold text-slate-700 dark:text-zinc-200">整改提交方</div>
            {editable ? (
              <>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {SUBMITTER_OPTIONS.map((option) => {
                    const active = source === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setSource(option.value)}
                        className={`rounded-xl border p-2.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer ${
                          active
                            ? 'border-primary-500 bg-primary-50/80 text-primary-700 dark:border-primary-500/60 dark:bg-primary-950/30 dark:text-primary-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <span className="block text-xs font-semibold">{option.label}</span>
                        <span className="mt-0.5 block text-[10px] leading-relaxed opacity-75">{option.desc}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
                  {source === '管理后台'
                    ? '管理后台提交的整改无需平台客服审核，提交后直接进入三方审核环节。'
                    : row.channel === '国通'
                      ? '展业端/商户端提交整改后，由平台客服审核通过再提交至国通侧审核。'
                      : '非国通通道由客户经理导出整改内容线下提交三方，审核通过后标记审核通过时间。'}
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-700 dark:text-zinc-200">
                {row.rectifySubmitter || row.handleRemark ? (
                  <div className="space-y-1">
                    <div>提交方：{row.rectifySubmitter || '—'}</div>
                    <div>提交时间：{row.rectifyTime || '—'}</div>
                    <div className="whitespace-pre-wrap">{row.rectifyContent || row.handleRemark || '—'}</div>
                  </div>
                ) : (
                  '—'
                )}
              </div>
            )}
          </div>

          {/* 处理说明 */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
            <div className="mb-2 text-xs font-bold text-slate-700 dark:text-zinc-200">整改说明</div>
            {editable ? (
              <>
                <textarea
                  value={remark}
                  onChange={(e) => { setRemark(e.target.value); setError(''); }}
                  rows={4}
                  placeholder="请填写整改说明（随整改材料提交审核）"
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                {error && <div className="mt-1.5 text-[11px] text-rose-500">{error}</div>}
              </>
            ) : (
              <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-zinc-200">
                {row.rectifyContent || row.handleRemark || '—'}
              </div>
            )}
          </div>

          {/* 处理历史 */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
            <div className="mb-2 text-xs font-bold text-slate-700 dark:text-zinc-200">处理历史</div>
            {(row.history || []).length === 0 ? (
              <div className="text-xs text-slate-400 dark:text-zinc-500">暂无处理记录</div>
            ) : (
              <div className="space-y-2">
                {(row.history || []).map((item, index) => (
                  <div key={`${item.time}-${index}`} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] dark:border-zinc-700 dark:bg-zinc-900">
                    <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-zinc-400">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-zinc-200">
                        <FileText size={11} />
                        {item.action}
                      </span>
                      <span>{item.operator}</span>
                      <span className="tabular-nums">{item.time}</span>
                    </div>
                    <div className="mt-1 text-slate-600 dark:text-zinc-300">{item.content}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {showNotify && (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
              <div className="mb-2 text-xs font-bold text-slate-700 dark:text-zinc-200">通知内容</div>
              <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-zinc-200">
                {row.notifyContent || '—'}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-slate-300 px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {editable ? '取消' : '关闭'}
          </button>
          {editable && (
            <button
              type="button"
              onClick={handleSubmit}
              className="h-9 rounded-xl bg-primary-600 px-5 text-xs font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer"
            >
              提交整改
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
