import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { BankPolicyItem, TieredAssessment } from '../../types/bankActivity';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import {
  FileSpreadsheet,
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  ChevronRight,
  Building2,
  Layers,
  Sparkles,
  TableProperties,
} from 'lucide-react';

export default function BankPolicyEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { policies, addPolicy, updatePolicy } = useBankActivityStore();

  const isNew = id === 'new';
  const existingPolicy = policies.find((p) => p.id === id);

  const [form, setForm] = useState<Partial<BankPolicyItem>>({
    activityName: '',
    bankActivityTag: '',
    institution: '中原银行股份有限公司',
    targetAudience: '具备合法经营资质的小微商户',
    subsidyMode: '立减',
    scope: '全省已入网商户',
    validityPeriod: '2026-01-01 至 2026-12-31',
    type: '常规商户政策',
    status: 'registering',
    region: '河南省',
    city: '郑州市',
    channel: '国通',
    bank: '中原银行',
    subsidyCycle: '按月结算',
    subsidyRateMethod: '借记卡 0.2% 减免',
    subsidyType: '手续费阶梯返还',
    newCustomerPolicy: '首月享0费率封顶补贴',
    tieredAssessments: [
      { assessment: '月日均交易 1万-5万', limit: '上限 300 元/月' },
      { assessment: '月日均交易 5万-20万', limit: '上限 800 元/月' },
    ],
    effectiveTime: '2026-01-01 00:00:00',
    policyNotes: '',
    registrationNotes: '',
    configProcess: '',
    dateRange: ['2026-01-01', '2026-12-31'],
    remarks: '',
    introduction: '',
  });

  useEffect(() => {
    if (!isNew && existingPolicy) {
      setForm({ ...existingPolicy });
    }
  }, [id, isNew, existingPolicy]);

  const handleAddTier = () => {
    setForm({
      ...form,
      tieredAssessments: [
        ...(form.tieredAssessments || []),
        { assessment: '', limit: '' },
      ],
    });
  };

  const handleRemoveTier = (idx: number) => {
    const updated = [...(form.tieredAssessments || [])];
    updated.splice(idx, 1);
    setForm({ ...form, tieredAssessments: updated });
  };

  const handleTierChange = (idx: number, field: keyof TieredAssessment, value: string) => {
    const updated = [...(form.tieredAssessments || [])];
    updated[idx] = { ...updated[idx], [field]: value };
    setForm({ ...form, tieredAssessments: updated });
  };

  const handleSave = () => {
    if (!form.activityName?.trim()) {
      alert('政策/活动名称为必填项！');
      return;
    }

    if (isNew) {
      addPolicy(form);
    } else if (id) {
      updatePolicy(id, form);
    }

    navigate('/bank-activity/policies');
  };

  return (
    <div className="p-6 space-y-5 max-w-4xl text-xs">
      {/* 顶部操作区 */}
      <div className="flex items-center justify-end">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/bank-activity/policies')}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
          >
            <ArrowLeft size={13} />
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold cursor-pointer transition-colors shadow-xs"
          >
            <Save size={13} />
            保存政策配置
          </button>
        </div>
      </div>

      {/* 表单卡片 1: 基础属性 */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm flex items-center gap-2">
          <Layers size={16} className="text-primary-500" />
          政策基础信息
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              <span className="text-rose-500 mr-0.5">*</span>政策 / 活动名称
            </label>
            <input
              type="text"
              value={form.activityName || ''}
              onChange={(e) => setForm({ ...form, activityName: e.target.value })}
              placeholder="请输入银行政策全称..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              合作银行机构
            </label>
            <input
              type="text"
              value={form.institution || ''}
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
              placeholder="如：中原银行股份有限公司..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              活动标签
            </label>
            <input
              type="text"
              value={form.bankActivityTag || ''}
              onChange={(e) => setForm({ ...form, bankActivityTag: e.target.value })}
              placeholder="如：中原银行2026餐饮惠民补息..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属通道
            </label>
            <M3Select
              value={form.channel || '国通'}
              onChange={(val) => setForm({ ...form, channel: val as string })}
              searchable={false}
              options={[
                { value: '国通', label: '国通' },
                { value: '国通-GY', label: '国通-GY' },
                { value: '易生', label: '易生' },
                { value: '银盛', label: '银盛' },
                { value: '乐刷', label: '乐刷' },
                { value: '富友', label: '富友' },
                { value: '拉卡拉', label: '拉卡拉' },
                { value: '中投', label: '中投' },
                { value: '兴业自收单', label: '兴业自收单' },
                { value: '华夏自收单-GT', label: '华夏自收单-GT' },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              适用区域
            </label>
            <select
              value={form.region || '全国'}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="全国">全国</option>
              <option value="河南省">河南省</option>
              <option value="湖北省">湖北省</option>
              <option value="陕西省">陕西省</option>
              <option value="四川省">四川省</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              活动起止日期
            </label>
            <DateRangePicker
              startDate={form.dateRange?.[0] || (form.validityPeriod ? form.validityPeriod.match(/\d{4}-\d{2}-\d{2}/g)?.[0] || '' : '')}
              endDate={form.dateRange?.[1] || (form.validityPeriod ? form.validityPeriod.match(/\d{4}-\d{2}-\d{2}/g)?.[1] || '' : '')}
              onChange={(start, end) => {
                setForm({
                  ...form,
                  dateRange: [start, end],
                  validityPeriod: start && end ? `${start} 至 ${end}` : start ? `${start} 起` : '',
                });
              }}
              placeholder="请选择活动起止日期范围"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              政策简介说明
            </label>
            <textarea
              rows={2}
              value={form.introduction || ''}
              onChange={(e) => setForm({ ...form, introduction: e.target.value })}
              placeholder="请输入针对该银行政策的整体背景与补贴摘要..."
              className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>
        </div>
      </div>

      {/* 表单卡片 2: 补贴方式与阶梯考核 */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm flex items-center gap-2">
          <Sparkles size={16} className="text-primary-500" />
          补贴与考核规则配置
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              补贴模式
            </label>
            <select
              value={form.subsidyMode || '立减'}
              onChange={(e) => setForm({ ...form, subsidyMode: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="立减">立减</option>
              <option value="先收后返">先收后返</option>
              <option value="立减&先收后返">立减&先收后返</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              补贴周期
            </label>
            <input
              type="text"
              value={form.subsidyCycle || ''}
              onChange={(e) => setForm({ ...form, subsidyCycle: e.target.value })}
              placeholder="如：按月结算、按周立减..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              补贴费率及方式
            </label>
            <input
              type="text"
              value={form.subsidyRateMethod || ''}
              onChange={(e) => setForm({ ...form, subsidyRateMethod: e.target.value })}
              placeholder="如：0.2% 减免补贴..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        {/* 阶梯考核动态列表 */}
        <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <label className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
              <TableProperties size={14} className="text-primary-500" />
              月日均交易考核阶梯与额度上限配置
            </label>
            <button
              type="button"
              onClick={handleAddTier}
              className="inline-flex items-center gap-1 px-3 py-1 bg-primary-50 text-primary-600 dark:bg-primary-950 dark:text-primary-300 rounded-lg font-semibold cursor-pointer text-xs"
            >
              <Plus size={12} />
              添加阶梯档位
            </button>
          </div>

          <div className="space-y-2.5">
            {form.tieredAssessments?.map((tier, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-700/60"
              >
                <span className="font-mono font-bold text-primary-500 w-12 text-center shrink-0">
                  档位 {idx + 1}
                </span>
                <input
                  type="text"
                  value={tier.assessment}
                  onChange={(e) => handleTierChange(idx, 'assessment', e.target.value)}
                  placeholder="考核区间（如：月日均 5万-10万元）..."
                  className="flex-1 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
                <input
                  type="text"
                  value={tier.limit}
                  onChange={(e) => handleTierChange(idx, 'limit', e.target.value)}
                  placeholder="补贴额度上限（如：500元/月）..."
                  className="flex-1 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveTier(idx)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors shrink-0"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 底部保存条 */}
      <div className="flex justify-end gap-3 pt-3">
        <button
          type="button"
          onClick={() => navigate('/bank-activity/policies')}
          className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
        >
          取消
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
        >
          保存政策配置
        </button>
      </div>
    </div>
  );
}
