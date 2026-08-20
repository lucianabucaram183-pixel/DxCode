import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { usePermission } from '../../hooks/usePermission';
import { BankPolicyItem } from '../../types/bankActivity';
import Pagination from '../../components/ui/Pagination';
import DateRangePicker from '../../components/ui/DateRangePicker';
import MultiSelect from '../../components/ui/MultiSelect';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Search,
  RotateCcw,
  Download,
  Upload,
  Plus,
  Trash2,
  Building2,
  Sparkles,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  MapPin,
  Calendar,
  FileText,
  X,
  Maximize2,
  ListFilter,
} from 'lucide-react';

// 中国主要地级市选项列表 (支持多选与搜索，默认全部)
const CITY_OPTIONS = [
  { value: '北京', label: '北京市' },
  { value: '上海', label: '上海市' },
  { value: '广州', label: '广州市' },
  { value: '深圳', label: '深圳市' },
  { value: '成都', label: '成都市' },
  { value: '杭州', label: '杭州市' },
  { value: '武汉', label: '武汉市' },
  { value: '西安', label: '西安市' },
  { value: '郑州', label: '郑州市' },
  { value: '南京', label: '南京市' },
  { value: '重庆', label: '重庆市' },
  { value: '长沙', label: '长沙市' },
  { value: '天津', label: '天津市' },
  { value: '青岛', label: '青岛市' },
  { value: '苏州', label: '苏州市' },
  { value: '合肥', label: '合肥市' },
  { value: '沈阳', label: '沈阳市' },
  { value: '济南', label: '济南市' },
  { value: '福州', label: '福州市' },
  { value: '厦门', label: '厦门市' },
  { value: '昆明', label: '昆明市' },
  { value: '大连', label: '大连市' },
  { value: '宁波', label: '宁波市' },
  { value: '无锡', label: '无锡市' },
  { value: '佛山', label: '佛山市' },
  { value: '东莞', label: '东莞市' },
  { value: '洛阳', label: '洛阳市' },
  { value: '开封', label: '开封市' },
  { value: '新乡', label: '新乡市' },
  { value: '焦作', label: '焦作市' },
  { value: '许昌', label: '许昌市' },
  { value: '安阳', label: '安阳市' },
  { value: '石家庄', label: '石家庄市' },
  { value: '哈尔滨', label: '哈尔滨市' },
  { value: '长春', label: '长春市' },
  { value: '南昌', label: '南昌市' },
  { value: '贵阳', label: '贵阳市' },
  { value: '南宁', label: '南宁市' },
  { value: '海口', label: '海口市' },
  { value: '乌鲁木齐', label: '乌鲁木齐市' },
  { value: '兰州', label: '兰州市' },
  { value: '银川', label: '银川市' },
  { value: '西宁', label: '西宁市' },
  { value: '呼和浩特', label: '呼和浩特市' },
];

export default function BankPoliciesPage() {
  const PAGE_PATH = '/bank-activity/policies';
  const navigate = useNavigate();
  const { policies, deletePolicy, addPolicy } = useBankActivityStore();
  const { hasButton, formatFieldValue, currentUser } = usePermission();

  // ─── 6. 筛选区域状态（活动名称、活动地区、更新时间） ───
  const [activityNameFilter, setActivityNameFilter] = useState('');
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [updateTimeRange, setUpdateTimeRange] = useState<[string, string]>(['', '']);

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ─── 文件上传引用 ───
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ─── 删除确认弹窗 ───
  const [deleteTarget, setDeleteTarget] = useState<BankPolicyItem | null>(null);

  // ─── 8. 鼠标悬浮 Popover 状态 (补贴类型、补贴模式、城市) ───
  const [hoveredCell, setHoveredCell] = useState<{
    type: 'subsidyType' | 'subsidyMode' | 'cities';
    policyId: string;
  } | null>(null);

  // ─── 筛选数据 ───
  const filteredPolicies = useMemo(() => {
    return policies.filter((p) => {
      // 1. 活动名称
      if (
        activityNameFilter &&
        !p.activityName.toLowerCase().includes(activityNameFilter.toLowerCase().trim()) &&
        !p.institution.toLowerCase().includes(activityNameFilter.toLowerCase().trim()) &&
        !(p.bank && p.bank.toLowerCase().includes(activityNameFilter.toLowerCase().trim()))
      ) {
        return false;
      }

      // 2. 活动地区（多选中国的地级市，默认全部）
      if (selectedCities.length > 0) {
        const policyCities = p.cities || (p.city ? [p.city] : []);
        const regionStr = `${p.region || ''} ${p.city || ''} ${(p.cities || []).join(' ')}`;
        const matchesCity = selectedCities.some((c) =>
          regionStr.includes(c) || policyCities.some((pc) => pc.includes(c) || c.includes(pc))
        );
        if (!matchesCity) {
          return false;
        }
      }

      // 3. 更新时间
      if (updateTimeRange[0] && p.updateTime < updateTimeRange[0]) {
        return false;
      }
      if (updateTimeRange[1] && p.updateTime > `${updateTimeRange[1]} 23:59:59`) {
        return false;
      }

      return true;
    });
  }, [policies, activityNameFilter, selectedCities, updateTimeRange]);

  const paginatedPolicies = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPolicies.slice(start, start + pageSize);
  }, [filteredPolicies, currentPage, pageSize]);

  // 重置筛选
  const handleResetFilters = () => {
    setActivityNameFilter('');
    setSelectedCities([]);
    setUpdateTimeRange(['', '']);
    setCurrentPage(1);
  };

  // 确认删除政策
  const confirmDelete = () => {
    if (!deleteTarget) return;
    deletePolicy(deleteTarget.id);
    showToast(`政策【${deleteTarget.activityName}】已成功删除！`, 'success');
    setDeleteTarget(null);
  };

  // ─── 4. 下载导入模板 ───
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        '活动名称': '2026招商银行信用卡线下扫码满减狂欢立减季',
        '合作银行': '招商银行',
        '补贴类型': '单笔消费满100元随机立减20-50元叠加信用卡刷卡返现',
        '补贴模式': '银行出资承担60%，运营平台承担30%，剩余10%由参与商户自行折叠',
        '有效期': '2026-06-01 至 2026-08-31',
        '覆盖城市': '北京, 上海, 广州, 深圳, 杭州, 成都, 重庆, 武汉',
      },
      {
        '活动名称': '中国工商银行借记卡聚合支付随机立减营销活动',
        '合作银行': '中国工商银行',
        '补贴类型': '用户使用工行借记卡扫码支付单笔订单满10元即随机立减，最高立减99元',
        '补贴模式': '由中国工商银行信用卡中心营销资金全额拨付，无需商户承担任何费用',
        '有效期': '2026-05-01 至 2026-10-31',
        '覆盖城市': '北京, 上海, 广州, 深圳, 武汉, 成都, 杭州, 西安',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '银行政策导入模板');
    XLSX.writeFile(wb, '银行政策导入模板.xlsx');
    showToast('已成功下载「银行政策导入模板.xlsx」！', 'success');
  };

  // ─── 4. 导入 Excel 政策 ───
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet);

        if (rows.length === 0) {
          showToast('Excel 文件中未读取到数据！', 'error');
          return;
        }

        let addedCount = 0;
        rows.forEach((r, idx) => {
          const actName = String(r['活动名称'] || r['政策名称'] || '').trim();
          if (!actName) return;

          const citiesStr = String(r['覆盖城市'] || r['城市'] || '全国').trim();
          const citiesArr = citiesStr
            .split(/[,，、 ]+/)
            .map((s) => s.trim())
            .filter(Boolean);

          const newPolicy: Partial<BankPolicyItem> = {
            activityName: actName,
            bank: String(r['合作银行'] || r['银行'] || '招商银行').trim(),
            institution: String(r['合作银行'] || r['银行'] || '招商银行股份有限公司').trim(),
            subsidyType: String(r['补贴类型'] || '消费满减').trim(),
            subsidyMode: String(r['补贴模式'] || '立减').trim(),
            validityPeriod: String(r['有效期'] || '2026-06-01 至 2026-12-31').trim(),
            cities: citiesArr.length > 0 ? citiesArr : ['北京', '上海'],
            city: citiesArr.slice(0, 2).join('、') || '北京、上海',
            region: '全国',
            status: 'success',
            type: '专项立减',
            operator: currentUser?.name || 'admin',
          };
          addPolicy(newPolicy);
          addedCount++;
        });

        showToast(`成功导入 ${addedCount} 条银行政策数据！`, 'success');
      } catch (err) {
        showToast('解析 Excel 失败，请检查文件格式！', 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  // ─── 4. 导出 Excel 政策列表 ───
  const handleExportExcel = () => {
    if (filteredPolicies.length === 0) {
      showToast('暂无政策数据可导出！', 'info');
      return;
    }

    const data = filteredPolicies.map((p, idx) => ({
      '序号': idx + 1,
      '活动名称': formatFieldValue(PAGE_PATH, 'activityName', p.activityName),
      '银行': p.bank || p.institution,
      '补贴类型': p.subsidyType || '—',
      '补贴模式': p.subsidyMode || '—',
      '有效期': p.validityPeriod || '—',
      '城市': (p.cities && p.cities.length > 0 ? p.cities.join('、') : p.city) || '全国',
      '操作人': p.operator || 'admin',
      '更新时间': p.updateTime,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '银行政策列表');
    XLSX.writeFile(wb, `银行政策列表_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条银行政策数据！`, 'success');
  };

  // 状态徽标 (支持 进行中 / 已生效 / 报名中 / 已终止)
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle size={11} />
            进行中
          </span>
        );
      case 'registering':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <Clock size={11} />
            报名中
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <XCircle size={11} />
            已终止
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
            未报名
          </span>
        );
    }
  };

  return (
    <div className="p-6 space-y-5">
      {/* Toast */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 text-xs font-semibold ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800'
          }`}
        >
          {toastMsg.type === 'success' && <CheckCircle size={16} className="text-emerald-500" />}
          {toastMsg.type === 'error' && <AlertCircle size={16} className="text-rose-500" />}
          {toastMsg.type === 'info' && <Sparkles size={16} className="text-blue-500" />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 5 & 6. 筛选区域（活动名称、活动地区、更新时间） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
          {/* 1. 活动名称 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              活动名称
            </label>
            <div className="relative">
              <input
                type="text"
                value={activityNameFilter}
                onChange={(e) => setActivityNameFilter(e.target.value)}
                placeholder="搜索活动名称 / 银行 / 内容..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
              />
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 2. 活动地区 (支持多选，默认全部) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              活动地区 (多选)
            </label>
            <MultiSelect
              options={CITY_OPTIONS}
              value={selectedCities}
              onChange={setSelectedCities}
              placeholder="全部城市 (默认查询所有)"
              searchable={true}
            />
          </div>

          {/* 3. 更新时间 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              更新时间
            </label>
            <DateRangePicker
              startDate={updateTimeRange[0]}
              endDate={updateTimeRange[1]}
              onChange={(s, e) => setUpdateTimeRange([s, e])}
            />
          </div>
        </div>

        {/* 筛选按钮操作栏 */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800 text-xs">
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 3 & 4. 列表上方操作栏（添加银行政策、导入、导出、下载导入模板） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-zinc-300">
          <ListFilter size={16} className="text-primary-500" />
          <span className="font-bold text-sm text-slate-900 dark:text-white">银行政策列表</span>
          <span className="text-slate-400 dark:text-zinc-500 font-normal">
            (共 <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">{filteredPolicies.length}</strong> 条记录)
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* 隐藏的 Excel 文件选择器 */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".xlsx,.xls,.csv"
            className="hidden"
          />

          {/* 3. 添加银行政策入口 */}
          {hasButton('btn:bank-act:policy:edit') && (
            <button
              type="button"
              onClick={() => navigate('/bank-activity/policies/edit/new')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={14} />
              添加银行政策
            </button>
          )}

          {/* 4. 导入按钮 */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Upload size={14} />
            导入
          </button>

          {/* 4. 导出按钮 */}
          {hasButton('btn:bank-act:policy:export') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出
            </button>
          )}

          {/* 4. 下载导入模板 */}
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-emerald-600" />
            下载导入模板
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1 & 2. 纯表格视图（严格按截图与要求列展示，不包含活动范围） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-visible text-xs">
        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3 w-64">活动名称</th>
                <th className="p-3 w-36">银行</th>
                <th className="p-3 w-60">补贴类型</th>
                <th className="p-3 w-72">补贴模式</th>
                <th className="p-3 w-44">有效期</th>
                <th className="p-3 w-40">城市</th>
                <th className="p-3 w-28">操作人</th>
                <th className="p-3 w-36 font-mono">更新时间</th>
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l w-32">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedPolicies.length > 0 ? (
                paginatedPolicies.map((p) => {
                  const cityList = p.cities || (p.city ? p.city.split(/[,，、 ]+/).filter(Boolean) : ['北京', '上海']);
                  const isSubsidyTypeHovered =
                    hoveredCell?.type === 'subsidyType' && hoveredCell?.policyId === p.id;
                  const isSubsidyModeHovered =
                    hoveredCell?.type === 'subsidyMode' && hoveredCell?.policyId === p.id;
                  const isCitiesHovered =
                    hoveredCell?.type === 'cities' && hoveredCell?.policyId === p.id;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30">
                      {/* 1. 活动名称 (带 ID 及状态药丸标签) */}
                      <td className="p-3 align-top">
                        <div className="space-y-1.5 max-w-xs whitespace-normal">
                          <button
                            type="button"
                            onClick={() => navigate(`/bank-activity/policies/detail/${p.id}`)}
                            className="font-bold text-blue-600 dark:text-blue-400 hover:underline text-left leading-snug cursor-pointer block"
                          >
                            {formatFieldValue(PAGE_PATH, 'activityName', p.activityName)}
                          </button>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                              ID: {p.id}
                            </span>
                            {renderStatusBadge(p.status)}
                          </div>
                        </div>
                      </td>

                      {/* 2. 银行 (图标 + 银行名称) */}
                      <td className="p-3 align-top">
                        <div className="flex items-center gap-1.5 text-slate-800 dark:text-zinc-200 font-semibold pt-0.5">
                          <Building2 size={15} className="text-primary-500 shrink-0" />
                          <span>{p.bank || p.institution}</span>
                        </div>
                      </td>

                      {/* 3. 补贴类型 (8. 鼠标悬浮查看完整内容，见截图 2) */}
                      <td className="p-3 align-top relative">
                        <div
                          className="space-y-1 max-w-xs whitespace-normal"
                          onMouseEnter={() => setHoveredCell({ type: 'subsidyType', policyId: p.id })}
                          onMouseLeave={() => setHoveredCell(null)}
                        >
                          <p className="text-slate-600 dark:text-zinc-300 line-clamp-2 text-[11px] leading-relaxed">
                            {p.subsidyType || '单笔消费立减补贴'}
                          </p>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium cursor-pointer"
                          >
                            <Maximize2 size={10} />
                            悬浮查看全文
                          </button>
                        </div>

                        {/* 截图 2: 补贴类型悬浮 Popover */}
                        {isSubsidyTypeHovered && (
                          <div className="absolute left-0 bottom-full mb-2 z-50 w-96 p-4 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-700 animate-in fade-in zoom-in-95 pointer-events-none">
                            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs pb-2.5 border-b border-slate-100 dark:border-zinc-800">
                              <FileText size={15} />
                              <span>补贴类型完整说明</span>
                            </div>
                            <div className="mt-3 p-3 bg-slate-50 dark:bg-zinc-800/80 rounded-xl border border-slate-100 dark:border-zinc-700/60 text-slate-700 dark:text-zinc-200 text-xs leading-relaxed whitespace-normal">
                              {p.subsidyType || '单笔消费满100元随机立减20-50元叠加信用卡刷卡返现，并赠送分期双倍积分优惠券'}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* 4. 补贴模式 (8. 鼠标悬浮查看完整内容，见截图 3) */}
                      <td className="p-3 align-top relative">
                        <div
                          className="space-y-1 max-w-sm whitespace-normal"
                          onMouseEnter={() => setHoveredCell({ type: 'subsidyMode', policyId: p.id })}
                          onMouseLeave={() => setHoveredCell(null)}
                        >
                          <p className="text-slate-600 dark:text-zinc-300 line-clamp-2 text-[11px] leading-relaxed">
                            {p.subsidyMode || '银行出资承担60%，运营平台承担30%'}
                          </p>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium cursor-pointer"
                          >
                            <Maximize2 size={10} />
                            悬浮查看全文
                          </button>
                        </div>

                        {/* 截图 3: 补贴模式悬浮 Popover */}
                        {isSubsidyModeHovered && (
                          <div className="absolute left-0 bottom-full mb-2 z-50 w-96 p-4 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-700 animate-in fade-in zoom-in-95 pointer-events-none">
                            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs pb-2.5 border-b border-slate-100 dark:border-zinc-800">
                              <FileText size={15} />
                              <span>补贴模式完整说明</span>
                            </div>
                            <div className="mt-3 p-3 bg-slate-50 dark:bg-zinc-800/80 rounded-xl border border-slate-100 dark:border-zinc-700/60 text-slate-700 dark:text-zinc-200 text-xs leading-relaxed whitespace-normal">
                              {p.subsidyMode ||
                                '银行出资承担60%，运营平台承担30%，剩余10%由参与商户自行折叠；T+1日由招商银行营销专项账户直接划扣拨付至商户对公结算账户'}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* 5. 有效期 */}
                      <td className="p-3 align-top">
                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300 text-[11px] pt-0.5 font-mono">
                          <Calendar size={13} className="text-slate-400 shrink-0" />
                          <span>{p.validityPeriod || '2026-06-01 至 2026-08-31'}</span>
                        </div>
                      </td>

                      {/* 6. 城市 (8. 鼠标悬浮查看完整内容，见截图 4) */}
                      <td className="p-3 align-top relative">
                        <div
                          className="flex items-center gap-1.5 flex-wrap pt-0.5 cursor-pointer"
                          onMouseEnter={() => setHoveredCell({ type: 'cities', policyId: p.id })}
                          onMouseLeave={() => setHoveredCell(null)}
                        >
                          <MapPin size={13} className="text-amber-500 shrink-0" />
                          <span className="text-slate-700 dark:text-zinc-200 font-medium">
                            {cityList.slice(0, 2).join('、')}
                          </span>
                          {cityList.length > 2 && (
                            <span className="px-1.5 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold rounded-md">
                              +{cityList.length - 2}城
                            </span>
                          )}
                        </div>

                        {/* 截图 4: 城市覆盖悬浮 Popover */}
                        {isCitiesHovered && (
                          <div className="absolute right-0 bottom-full mb-2 z-50 w-80 p-4 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-700 animate-in fade-in zoom-in-95 pointer-events-none">
                            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs pb-3 border-b border-slate-100 dark:border-zinc-800">
                              <MapPin size={15} />
                              <span>合作活动覆盖城市明细 (共 {cityList.length} 个城市/区域)</span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {cityList.map((c, i) => (
                                <span
                                  key={i}
                                  className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-semibold rounded-lg text-xs border border-amber-200/60 dark:border-amber-800/60"
                                >
                                  {c}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* 7. 操作人 */}
                      <td className="p-3 align-top text-slate-600 dark:text-zinc-300 pt-1">
                        {p.operator || 'admin'}
                      </td>

                      {/* 8. 更新时间 */}
                      <td className="p-3 align-top font-mono text-slate-500 text-[11px] pt-1">
                        {p.updateTime}
                      </td>

                      {/* 9. 操作列 (详情、编辑、删除) */}
                      <td className="p-3 align-top text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-l">
                        <div className="flex items-center justify-center gap-2 pt-0.5">
                          {/* 详情 */}
                          <button
                            type="button"
                            onClick={() => navigate(`/bank-activity/policies/detail/${p.id}`)}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold text-[11px] hover:underline cursor-pointer"
                          >
                            详情
                          </button>

                          {/* 编辑 */}
                          {hasButton('btn:bank-act:policy:edit') && (
                            <button
                              type="button"
                              onClick={() => navigate(`/bank-activity/policies/edit/${p.id}`)}
                              className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold text-[11px] hover:underline cursor-pointer"
                            >
                              编辑
                            </button>
                          )}

                          {/* 删除 */}
                          {hasButton('btn:bank-act:policy:delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              className="text-rose-500 hover:text-rose-600 font-semibold text-[11px] hover:underline cursor-pointer"
                            >
                              删除
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-slate-400 italic">
                    暂无匹配的银行政策数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页器 */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredPolicies.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 删除政策二次确认弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-white font-bold text-sm">
              <div className="w-6 h-6 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center text-xs font-black">
                !
              </div>
              <span>确认删除银行政策</span>
            </div>

            <p className="text-slate-600 dark:text-zinc-300 pl-8 leading-relaxed">
              确定要删除政策【<strong className="text-slate-900 dark:text-white font-semibold">{deleteTarget.activityName}</strong>】吗？此操作无法撤销。
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-1.5 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                确定删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
