import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  useProductArchiveStore,
  ProductArchive as ProductArchiveType,
  ProductCategory,
  ProductMode,
  ProductType
} from '../../store/useProductArchiveStore';
import { useSoftwareMarketStore } from '../../store/useSoftwareMarketStore';
import { useMenuStore } from '../../store/useMenuStore';
import {
  DEVICE_CATEGORIES,
  DEVICE_CATEGORY_GROUPS,
  DeviceCategory,
  getDeviceCategory,
} from '../../constants/deviceCategories';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import {
  Search,
  RotateCcw,
  Plus,
  Download,
  Eye,
  Trash2,
  AlertCircle,
  CheckCircle,
  XCircle,
  X,
  Boxes,
  HelpCircle,
  ZoomIn,
  Image as ImageIcon,
  Edit3,
  Building2,
  ChevronDown,
  Check
} from 'lucide-react';

const MODE_LABELS: Record<ProductMode, string> = {
  service_fee: '押金模式',
  sales: '售卖模式',
};

const TYPE_LABELS: Record<ProductType, string> = {
  software: '软件',
  hardware: '硬件',
  payment_device: '收款设备',
};

// 产品子类选项：按产品类型联动（口径统一走 deviceCategories 字典）
const TYPE_TO_DEVICE_GROUP: Record<ProductType, '支付设备' | '硬件' | '软件'> = {
  payment_device: '支付设备',
  hardware: '硬件',
  software: '软件',
};

function deviceCategoriesByType(type: ProductType): DeviceCategory[] {
  return DEVICE_CATEGORY_GROUPS.find((g) => g.productType === TYPE_TO_DEVICE_GROUP[type])?.categories ?? [];
}

/** 产品子类展示值：优先取档案字段，缺失时按产品名称推导 */
function deviceCategoryOf(product: { category?: ProductCategory; name: string }): string {
  return product.category || getDeviceCategory(product.name) || '—';
}

const PRESET_1TO1_IMAGES = [
  'https://images.unsplash.com/photo-1556742049-0a670f4a458d?w=500&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=500&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=500&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=500&auto=format&fit=crop&q=80',
];

// ──── Material Design 3 (M3) 风格通用下拉选择组件 ────
interface M3SelectOption {
  value: string;
  label: string;
}

interface M3SelectProps {
  value: string;
  onChange: (val: string) => void;
  options: M3SelectOption[];
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

const M3Select: React.FC<M3SelectProps> = ({
  value,
  onChange,
  options,
  disabled = false,
  placeholder = '请选择',
  className = ''
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOpt = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={`relative w-full text-xs ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(!open)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 bg-white dark:bg-zinc-800 border rounded-xl font-semibold transition-all outline-none text-left cursor-pointer shadow-2xs ${
          disabled
            ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-zinc-800/40 border-slate-200 dark:border-zinc-700/60 text-slate-500'
            : open
            ? 'border-primary-500 ring-2 ring-primary-500/20 text-slate-900 dark:text-white'
            : 'border-slate-300 dark:border-zinc-700 hover:border-primary-400 text-slate-800 dark:text-zinc-200'
        }`}
      >
        <span className={selectedOpt && selectedOpt.value !== '' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-400 font-normal'}>
          {selectedOpt ? selectedOpt.label : placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180 text-primary-500' : ''}`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-zinc-800 rounded-2xl border border-slate-200 dark:border-zinc-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 py-1.5">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <div
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex items-center justify-between px-4 py-2.5 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-primary-50 dark:bg-primary-950/60 font-bold text-primary-600 dark:text-primary-400'
                    : 'hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={15} className="text-primary-500 shrink-0" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ──── M3 风格可搜索查询的软件名称选择组件 ────
interface SearchableSoftwareSelectProps {
  value: string;
  onChange: (val: string) => void;
  softwareList: { id: string; softwareName: string; softwareSource: string; softwareId: string }[];
}

const SearchableSoftwareSelect: React.FC<SearchableSoftwareSelectProps> = ({ value, onChange, softwareList }) => {
  const [open, setOpen] = useState(false);
  const [searchKey, setSearchKey] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredList = useMemo(() => {
    if (!searchKey.trim()) return softwareList;
    return softwareList.filter(
      (s) =>
        s.softwareName.toLowerCase().includes(searchKey.toLowerCase()) ||
        s.softwareSource.toLowerCase().includes(searchKey.toLowerCase()) ||
        s.softwareId.toLowerCase().includes(searchKey.toLowerCase())
    );
  }, [softwareList, searchKey]);

  return (
    <div ref={ref} className="relative w-full text-xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 bg-white dark:bg-zinc-800 border rounded-xl outline-none font-semibold text-slate-900 dark:text-white cursor-pointer shadow-2xs transition-all ${
          open
            ? 'border-primary-500 ring-2 ring-primary-500/20'
            : 'border-slate-300 dark:border-zinc-700 hover:border-primary-400'
        }`}
      >
        <span className={value ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-400 font-normal'}>
          {value || '-- 点击搜索并选择软件名称 --'}
        </span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180 text-primary-500' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-zinc-800 rounded-2xl border border-slate-200 dark:border-zinc-700 shadow-2xl overflow-hidden animate-in fade-in duration-150 p-2 space-y-2">
          {/* M3 搜索框 */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchKey}
              onChange={(e) => setSearchKey(e.target.value)}
              placeholder="输入关键字搜索软件名称、来源..."
              className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-medium"
            />
          </div>

          {/* 选项列表 */}
          <div className="max-h-48 overflow-y-auto space-y-1 custom-scrollbar">
            {filteredList.length > 0 ? (
              filteredList.map((s) => {
                const isSelected = s.softwareName === value;
                return (
                  <div
                    key={s.id}
                    onClick={() => {
                      onChange(s.softwareName);
                      setOpen(false);
                    }}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary-500 text-white font-bold'
                        : 'hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{s.softwareName}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-200 dark:bg-zinc-600 text-slate-600 dark:text-zinc-300'
                        }`}
                      >
                        {s.softwareSource}
                      </span>
                    </div>
                    {isSelected && <Check size={14} />}
                  </div>
                );
              })
            ) : (
              <div className="p-3 text-center text-slate-400 italic">未搜索到匹配的软件名称</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProductArchive() {
  const { products, addProduct, editProduct, requestStatusChange, deleteProductRequest } = useProductArchiveStore();
  const { softwareList } = useSoftwareMarketStore();
  const { isVisible } = useMenuStore();

  const canAdd = isVisible('btn:product-archive:add');
  const canDownload = isVisible('btn:product-archive:download');

  // Filter States
  const [filterName, setFilterName] = useState('');
  const [filterMode, setFilterMode] = useState<string>('');
  const [filterModel, setFilterModel] = useState('');
  const [filterCode, setFilterCode] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterOperator, setFilterOperator] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [dateRange, setDateRange] = useState<{ startDate: string; endDate: string }>({ startDate: '', endDate: '' });

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Toast / Feedback message
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Modals & Lightbox
  const [formDrawerVisible, setFormDrawerVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<ProductArchiveType | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<ProductArchiveType | null>(null);
  const [rejectModalItem, setRejectModalItem] = useState<ProductArchiveType | null>(null);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // Form Fields
  const [formType, setFormType] = useState<ProductType>('payment_device'); // 1. 先选择产品类型
  const [formMode, setFormMode] = useState<ProductMode>('service_fee');
  const [formCategory, setFormCategory] = useState<ProductCategory | ''>(''); // 产品子类
  const [formName, setFormName] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formBrand, setFormBrand] = useState('');
  const [formManufacturer, setFormManufacturer] = useState(''); // 厂家 (非必填)
  const [formManufacturerId, setFormManufacturerId] = useState(''); // 厂家ID (非必填)
  const [formMainImage, setFormMainImage] = useState<string>('');
  const [formImageList, setFormImageList] = useState<string[]>([]);
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState('');

  const handleReset = () => {
    setFilterName('');
    setFilterMode('');
    setFilterModel('');
    setFilterCode('');
    setFilterType('');
    setFilterCategory('');
    setFilterOperator('');
    setFilterStatus('');
    setDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  // Open Create Form Drawer
  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormType('payment_device');
    setFormMode('service_fee');
    setFormCategory('');
    setFormName('');
    setFormModel('');
    setFormCode(`PROD-${Math.floor(100000 + Math.random() * 900000)}`);
    setFormBrand('多鑫创联');
    setFormManufacturer('');
    setFormManufacturerId('');
    setFormMainImage('');
    setFormImageList([]);
    setFormDescription('');
    setFormError('');
    setFormDrawerVisible(true);
  };

  // Open Edit Form Drawer
  const handleOpenEdit = (item: ProductArchiveType) => {
    setEditingItem(item);
    setFormType(item.type);
    setFormMode(item.mode);
    setFormCategory(item.category || '');
    setFormName(item.name);
    setFormModel(item.model);
    setFormCode(item.code);
    setFormBrand(item.brand);
    setFormManufacturer(item.manufacturer || '');
    setFormManufacturerId(item.manufacturerId || '');
    setFormMainImage(item.mainImage || '');
    setFormImageList(item.imageList || []);
    setFormDescription(item.description || '');
    setFormError('');
    setFormDrawerVisible(true);
  };

  // 模拟添加主图 (1:1)
  const handleAddMainImage = () => {
    const inputUrl = prompt('请输入 1:1 产品主图 URL，或留空使用系统模拟生成的 1:1 测试图:');
    if (inputUrl === null) return;
    const finalUrl = inputUrl.trim() || PRESET_1TO1_IMAGES[Math.floor(Math.random() * PRESET_1TO1_IMAGES.length)];
    setFormMainImage(finalUrl);
  };

  // 模拟添加副图 (1:1)
  const handleAddSubImage = () => {
    if (formImageList.length >= 6) {
      showToast('图片列表最多支持 6 张图！', 'error');
      return;
    }
    const inputUrl = prompt(`请输入第 ${formImageList.length + 1} 张 1:1 图片 URL，或留空使用系统模拟生成的测试图:`);
    if (inputUrl === null) return;
    const finalUrl = inputUrl.trim() || PRESET_1TO1_IMAGES[Math.floor(Math.random() * PRESET_1TO1_IMAGES.length)];
    setFormImageList([...formImageList, finalUrl]);
  };

  // Save / Submit Form
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCategory) {
      setFormError('请选择产品子类！');
      return;
    }
    if (!formName.trim()) {
      setFormError('请选择或输入产品名称！');
      return;
    }
    if (!formModel.trim()) {
      setFormError('请输入产品型号！');
      return;
    }
    if (!formCode.trim()) {
      setFormError('请输入产品编号！');
      return;
    }
    if (!formBrand.trim()) {
      setFormError('请输入产品品牌！');
      return;
    }

    if (!formMainImage.trim()) {
      setFormError('请添加产品主图！');
      return;
    }

    if (formImageList.length > 6) {
      setFormError('图片列表最多支持 6 张图！');
      return;
    }

    const currentOperator = localStorage.getItem('user_name') || '系统操作员';

    if (editingItem) {
      editProduct(
        editingItem.id,
        {
          name: formName,
          category: formCategory,
          model: formModel,
          code: formCode,
          brand: formBrand,
          manufacturer: formManufacturer.trim() || undefined,
          manufacturerId: formManufacturerId.trim() || undefined,
          mainImage: formMainImage,
          imageList: formImageList,
          description: formDescription,
        },
        currentOperator
      );
      showToast('编辑申请已提交，等待管理员在【产品档案审核】中通过！', 'info');
    } else {
      addProduct({
        mode: formMode,
        name: formName,
        category: formCategory,
        model: formModel,
        code: formCode,
        brand: formBrand,
        manufacturer: formManufacturer.trim() || undefined,
        manufacturerId: formManufacturerId.trim() || undefined,
        type: formType,
        mainImage: formMainImage,
        imageList: formImageList,
        description: formDescription,
        operator: currentOperator,
      });
      showToast('新增产品申请已提交，需在【产品档案审核】通过后完成上架！', 'success');
    }

    setFormDrawerVisible(false);
  };

  const handleDownload = () => {
    showToast('产品档案列表导出成功！', 'info');
  };

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (filterName && !p.name.toLowerCase().includes(filterName.toLowerCase())) return false;
      if (filterMode && p.mode !== filterMode) return false;
      if (filterModel && !p.model.toLowerCase().includes(filterModel.toLowerCase())) return false;
      if (filterCode && !p.code.toLowerCase().includes(filterCode.toLowerCase())) return false;
      if (filterType && p.type !== filterType) return false;
      if (filterCategory && deviceCategoryOf(p) !== filterCategory) return false;
      if (filterOperator && !p.operator.toLowerCase().includes(filterOperator.toLowerCase())) return false;
      if (filterStatus && p.status !== filterStatus) return false;

      if (dateRange.startDate && p.operateTime < dateRange.startDate) return false;
      if (dateRange.endDate && p.operateTime > dateRange.endDate + ' 23:59:59') return false;

      return true;
    });
  }, [products, filterName, filterMode, filterModel, filterCode, filterType, filterCategory, filterOperator, filterStatus, dateRange]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
                : toastMsg.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/80 dark:border-blue-800 dark:text-blue-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'error' ? <XCircle size={16} /> : toastMsg.type === 'info' ? <HelpCircle size={16} /> : <CheckCircle size={16} />}
            {toastMsg.text}
          </div>
        </div>
      )}

      {/* ──── 筛选区域的选择框 (M3 风格) ──── */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品名称</label>
            <input
              type="text"
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
              placeholder="搜索产品名称"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/30 font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品模式</label>
            <M3Select
              value={filterMode}
              onChange={setFilterMode}
              placeholder="全部模式"
              options={[
                { value: '', label: '全部模式' },
                { value: 'service_fee', label: '押金模式' },
                { value: 'sales', label: '售卖模式' },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品型号</label>
            <input
              type="text"
              value={filterModel}
              onChange={(e) => setFilterModel(e.target.value)}
              placeholder="搜索产品型号"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品编号</label>
            <input
              type="text"
              value={filterCode}
              onChange={(e) => setFilterCode(e.target.value)}
              placeholder="搜索产品编号"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/30 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品类型</label>
            <M3Select
              value={filterType}
              onChange={setFilterType}
              placeholder="全部类型"
              options={[
                { value: '', label: '全部类型' },
                { value: 'software', label: '软件' },
                { value: 'hardware', label: '硬件' },
                { value: 'payment_device', label: '收款设备' },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品子类</label>
            <M3Select
              value={filterCategory}
              onChange={setFilterCategory}
              placeholder="全部产品子类"
              options={[
                { value: '', label: '全部产品子类' },
                ...DEVICE_CATEGORIES.map((c) => ({ value: c, label: c })),
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">操作人</label>
            <input
              type="text"
              value={filterOperator}
              onChange={(e) => setFilterOperator(e.target.value)}
              placeholder="搜索操作人姓名"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品状态</label>
            <M3Select
              value={filterStatus}
              onChange={setFilterStatus}
              placeholder="全部状态"
              options={[
                { value: '', label: '全部状态' },
                { value: 'published', label: '上架' },
                { value: 'offline', label: '下架' },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">操作时间范围</label>
            <DateRangePicker
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              onChange={(start, end) => setDateRange({ startDate: start, endDate: end })}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <Search size={14} />
            筛选
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
        </div>
      </div>

      {/* Table Container & Action Bar */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <Boxes size={18} className="text-primary-500" />
            产品档案全量列表
          </div>

          <div className="flex items-center gap-3">
            {canDownload && (
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                <Download size={14} />
                导出列表
              </button>
            )}

            {canAdd && (
              <button
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs cursor-pointer"
              >
                <Plus size={14} />
                新增产品档案
              </button>
            )}
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap text-center">序号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品主图</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品名称</th>
                <th className="px-4 py-3.5 font-mono whitespace-nowrap">产品编号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品型号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品品牌</th>
                <th className="px-4 py-3.5 whitespace-nowrap">厂家</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品模式</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品类型</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品子类</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">审核状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">操作人</th>
                <th className="px-4 py-3.5 whitespace-nowrap">操作时间</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedProducts.length > 0 ? (
                paginatedProducts.map((p, index) => {
                  const seq = (currentPage - 1) * pageSize + index + 1;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="px-4 py-3 text-center text-slate-400 font-mono whitespace-nowrap">{seq}</td>
                      <td className="px-4 py-3">
                        {p.mainImage ? (
                          <div
                            onClick={() => setZoomImage(p.mainImage)}
                            className="relative group cursor-pointer w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-zinc-700 shrink-0"
                          >
                            <img src={p.mainImage} alt={p.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                              <ZoomIn size={14} />
                            </div>
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400 text-[10px]">
                            无图
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{p.name}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-600 dark:text-zinc-400">{p.code}</td>
                      <td className="px-4 py-3 font-medium">{p.model}</td>
                      <td className="px-4 py-3 font-medium">{p.brand}</td>
                      <td className="px-4 py-3 font-medium text-slate-600 dark:text-zinc-300">{p.manufacturer || '—'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            p.mode === 'service_fee'
                              ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                              : 'bg-purple-500/10 text-purple-600 border border-purple-500/20'
                          }`}
                        >
                          {MODE_LABELS[p.mode]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            p.type === 'software'
                              ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                              : p.type === 'hardware'
                              ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                              : 'bg-indigo-500/10 text-indigo-600 border border-indigo-500/20'
                          }`}
                        >
                          {TYPE_LABELS[p.type]}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-500/10 text-slate-600 border border-slate-500/20">
                          {deviceCategoryOf(p)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            p.status === 'published'
                              ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                              : 'bg-slate-500/10 text-slate-600 border border-slate-500/20'
                          }`}
                        >
                          {p.status === 'published' ? '上架' : '下架'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            p.auditStatus === 'approved'
                              ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                              : p.auditStatus === 'rejected'
                              ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                              : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                          }`}
                        >
                          {p.auditStatus === 'approved' ? '审核通过' : p.auditStatus === 'rejected' ? '审核驳回' : '待审核'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 font-medium">{p.operator}</td>
                      <td className="px-4 py-3 text-slate-400 font-mono">{p.operateTime}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setDetailModalItem(p)}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-md text-[11px] font-semibold cursor-pointer"
                          >
                            <Eye size={12} className="inline mr-1" />
                            详情
                          </button>

                          {p.auditStatus === 'approved' && (
                            <>
                              <button
                                onClick={() => handleOpenEdit(p)}
                                className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 rounded-md text-[11px] font-semibold cursor-pointer"
                              >
                                <Edit3 size={12} className="inline mr-1" />
                                编辑
                              </button>

                              <button
                                onClick={() => {
                                  const currentOp = localStorage.getItem('user_name') || '系统操作员';
                                  const next = p.status === 'published' ? 'offline' : 'published';
                                  requestStatusChange(p.id, next, currentOp);
                                  showToast(`已提交 [${p.status === 'published' ? '下架' : '上架'}] 申请，等待审核通过！`, 'info');
                                }}
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                  p.status === 'published'
                                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                }`}
                              >
                                {p.status === 'published' ? '申请下架' : '申请上架'}
                              </button>
                            </>
                          )}

                          {p.auditStatus === 'rejected' && (
                            <>
                              <button
                                onClick={() => handleOpenEdit(p)}
                                className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 rounded-md text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                              >
                                <Edit3 size={12} />
                                编辑
                              </button>
                              <button
                                onClick={() => {
                                  const currentOp = localStorage.getItem('user_name') || '系统操作员';
                                  const next = p.status === 'published' ? 'offline' : 'published';
                                  requestStatusChange(p.id, next, currentOp);
                                  showToast(`已提交 [${p.status === 'published' ? '下架' : '上架'}] 申请，等待审核通过！`, 'info');
                                }}
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                  p.status === 'published'
                                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                }`}
                              >
                                {p.status === 'published' ? '申请下架' : '申请上架'}
                              </button>
                              <button
                                onClick={() => setRejectModalItem(p)}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 rounded-md text-[11px] font-semibold cursor-pointer"
                              >
                                驳回原因
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={14} className="p-8 text-center text-slate-400 italic">
                    暂无符合条件的产品档案数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredProducts.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: 新增/编辑产品档案 Drawer (需求1: 所有选择框全面升级为 M3 风格) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {formDrawerVisible && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-lg h-full shadow-2xl p-6 overflow-y-auto space-y-5 text-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Boxes size={18} className="text-primary-500" />
                  {editingItem ? '编辑产品档案' : '新增产品档案'}
                </h3>
                <button onClick={() => setFormDrawerVisible(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>

              {formError && (
                <div className="mt-3 p-3 bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200 rounded-xl flex items-center gap-2 font-semibold">
                  <AlertCircle size={16} />
                  {formError}
                </div>
              )}

              {editingItem?.auditStatus === 'rejected' && editingItem.rejectReason && (
                <div className="mt-3 p-3.5 bg-rose-50/90 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 rounded-2xl space-y-1.5 text-xs text-rose-900 dark:text-rose-200">
                  <div className="flex items-center gap-1.5 font-bold text-rose-600 dark:text-rose-400">
                    <AlertCircle size={15} />
                    <span>前次审核驳回原因说明：</span>
                  </div>
                  <p className="pl-5 text-slate-700 dark:text-zinc-200 leading-relaxed font-medium">
                    {editingItem.rejectReason}
                  </p>
                  <div className="pl-5 text-[11px] text-slate-400 dark:text-zinc-400">
                    请根据以上驳回意见修改产品档案信息，保存提交后将再次进入审核流程。
                  </div>
                </div>
              )}

              <form id="productForm" onSubmit={handleSaveForm} className="space-y-4 text-xs mt-4">
                {/* 需求1: 新增产品档案先选择产品类型，全面改用 M3 风格选择框 */}
                <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-2xl border border-slate-200/80 dark:border-zinc-700 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-1">
                        <span className="text-rose-500 mr-1">*</span>1. 选择产品类型
                        {editingItem && <span className="text-amber-500 font-normal ml-1">(不可修改)</span>}
                      </label>
                      <M3Select
                        disabled={!!editingItem}
                        value={formType}
                        onChange={(val) => {
                          const newT = val as ProductType;
                          setFormType(newT);
                          setFormName('');
                          setFormCategory(''); // 产品子类随产品类型联动，切换类型后需重新选择
                          if (formError) setFormError('');
                        }}
                        options={[
                          { value: 'payment_device', label: '收款设备' },
                          { value: 'software', label: '软件' },
                          { value: 'hardware', label: '硬件' },
                        ]}
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-1">
                        <span className="text-rose-500 mr-1">*</span>2. 产品模式
                        {editingItem && <span className="text-amber-500 font-normal ml-1">(不可修改)</span>}
                      </label>
                      <M3Select
                        disabled={!!editingItem}
                        value={formMode}
                        onChange={(val) => setFormMode(val as ProductMode)}
                        options={[
                          { value: 'service_fee', label: '押金模式' },
                          { value: 'sales', label: '售卖模式' },
                        ]}
                      />
                    </div>
                  </div>

                  {/* 产品子类（位于产品名称上方） */}
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-1">*</span>产品子类
                    </label>
                    <M3Select
                      value={formCategory}
                      onChange={(val) => {
                        setFormCategory(val as ProductCategory | '');
                        if (formError) setFormError('');
                      }}
                      options={deviceCategoriesByType(formType).map((c) => ({ value: c, label: c }))}
                      placeholder="请选择产品子类"
                    />
                  </div>

                  {/* 需求1.2: 选择产品类型为软件后，产品名称选择项支持搜索查询 (M3 风格) */}
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-1 flex items-center justify-between">
                      <span>
                        <span className="text-rose-500 mr-1">*</span>产品名称
                      </span>
                      {formType === 'software' && (
                        <span className="text-[11px] text-emerald-600 font-semibold">
                          (支持关键字搜索软件)
                        </span>
                      )}
                    </label>

                    {formType === 'software' ? (
                      <SearchableSoftwareSelect
                        value={formName}
                        onChange={setFormName}
                        softwareList={softwareList}
                      />
                    ) : (
                      <input
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="如：智能多核收银机 Pro"
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
                      />
                    )}
                  </div>
                </div>

                {/* 需求2: 产品品牌 与 厂家 (非必填) */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-1">*</span>产品品牌
                    </label>
                    <input
                      type="text"
                      required
                      value={formBrand}
                      onChange={(e) => setFormBrand(e.target.value)}
                      placeholder="如：多鑫创联"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1 flex items-center gap-1">
                      <Building2 size={13} className="text-slate-400" />
                      厂家 (非必填)
                    </label>
                    <input
                      type="text"
                      value={formManufacturer}
                      onChange={(e) => setFormManufacturer(e.target.value)}
                      placeholder="如：智汇网络科技 / 富士康"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>

                {/* 产品型号与编号 */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-1">*</span>产品型号
                    </label>
                    <input
                      type="text"
                      required
                      value={formModel}
                      onChange={(e) => setFormModel(e.target.value)}
                      placeholder="如：DX-POS-2026"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-1">*</span>产品编号
                    </label>
                    <input
                      type="text"
                      required
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      placeholder="如：PROD-1001"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>
                </div>

                {/* 厂家ID (非必填)，位于产品主图上方 */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    厂家ID (非必填)
                  </label>
                  <input
                    type="text"
                    value={formManufacturerId}
                    onChange={(e) => setFormManufacturerId(e.target.value)}
                    placeholder="请输入厂家ID，如：FAC-10086"
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                  />
                </div>

                {/* 必填项: 产品主图 */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                    <span className="text-rose-500 mr-1">*</span>产品主图（1:1 比例，仅支持 1 张图）
                  </label>

                  {formMainImage ? (
                    <div className="relative w-28 h-28 rounded-xl border border-slate-200 dark:border-zinc-700 overflow-hidden group">
                      <img src={formMainImage} alt="主图" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                        <button
                          type="button"
                          onClick={() => setZoomImage(formMainImage)}
                          className="p-1.5 bg-white/20 hover:bg-white/40 text-white rounded-lg"
                          title="放大查看"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormMainImage('')}
                          className="p-1.5 bg-rose-600/80 hover:bg-rose-600 text-white rounded-lg"
                          title="删除主图"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAddMainImage}
                      className="w-28 h-28 rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-primary-500 flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-primary-500 bg-slate-50 dark:bg-zinc-800/50 transition-all cursor-pointer"
                    >
                      <ImageIcon size={22} />
                      <span className="text-[11px] font-semibold">+ 添加主图</span>
                    </button>
                  )}
                </div>

                {/* 非必填项: 图片列表 */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                      图片列表（1:1 比例，最多支持 6 张图）
                    </label>
                    <span className="text-slate-400 font-mono">{formImageList.length}/6</span>
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    {formImageList.map((img, idx) => (
                      <div key={idx} className="relative w-full aspect-square rounded-xl border border-slate-200 dark:border-zinc-700 overflow-hidden group">
                        <img src={img} alt={`副图 #${idx + 1}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                          <button
                            type="button"
                            onClick={() => setZoomImage(img)}
                            className="p-1.5 bg-white/20 hover:bg-white/40 text-white rounded-lg"
                            title="放大查看"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormImageList(formImageList.filter((_, i) => i !== idx))}
                            className="p-1.5 bg-rose-600/80 hover:bg-rose-600 text-white rounded-lg"
                            title="删除图片"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}

                    {formImageList.length < 6 && (
                      <button
                        type="button"
                        onClick={handleAddSubImage}
                        className="w-full aspect-square rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-primary-500 flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-primary-500 bg-slate-50 dark:bg-zinc-800/50 transition-all cursor-pointer"
                      >
                        <Plus size={20} />
                        <span className="text-[11px] font-semibold">添加图片</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 产品简介 */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品简介</label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="详细介绍产品的规格、特性与适用场景..."
                    className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </form>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setFormDrawerVisible(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold hover:bg-slate-200 transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                form="productForm"
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold hover:bg-primary-600 transition-colors cursor-pointer"
              >
                提交审核
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 全量产品档案详情 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">全量产品档案详情</h3>
              <button onClick={() => setDetailModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-1 custom-scrollbar">
              <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200 dark:border-zinc-700 flex items-start gap-4">
                {detailModalItem.mainImage ? (
                  <div
                    onClick={() => setZoomImage(detailModalItem.mainImage)}
                    className="relative group cursor-pointer w-24 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-700 shrink-0"
                  >
                    <img src={detailModalItem.mainImage} alt={detailModalItem.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white">
                      <ZoomIn size={18} />
                    </div>
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-xl bg-slate-200 dark:bg-zinc-700 flex items-center justify-center text-slate-400">
                    无主图
                  </div>
                )}

                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-base text-slate-900 dark:text-white">{detailModalItem.name}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                        detailModalItem.status === 'published'
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                      }`}
                    >
                      {detailModalItem.status === 'published' ? '上架中' : '已下架'}
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-zinc-400 font-mono">系统内码: {detailModalItem.id}</p>
                  <div className="flex gap-2">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded font-semibold">
                      {MODE_LABELS[detailModalItem.mode]}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 rounded font-semibold">
                      {TYPE_LABELS[detailModalItem.type]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50/50 dark:bg-zinc-800/30 rounded-2xl border border-slate-200/80 dark:border-zinc-700/80">
                <div>产品型号: <span className="font-semibold font-mono text-slate-900 dark:text-white">{detailModalItem.model}</span></div>
                <div>产品编号: <span className="font-semibold font-mono text-slate-900 dark:text-white">{detailModalItem.code}</span></div>
                <div>产品品牌: <span className="font-semibold text-slate-900 dark:text-white">{detailModalItem.brand}</span></div>
                <div>厂家: <span className="font-semibold text-slate-900 dark:text-white">{detailModalItem.manufacturer || '—'}</span></div>
                <div>审核状态: <span className={`font-semibold ${detailModalItem.auditStatus === 'approved' ? 'text-emerald-600' : detailModalItem.auditStatus === 'rejected' ? 'text-rose-600' : 'text-amber-600'}`}>{detailModalItem.auditStatus === 'approved' ? '审核通过' : detailModalItem.auditStatus === 'rejected' ? '审核驳回' : '待审核'}</span></div>
                <div>操作人: <span className="font-semibold">{detailModalItem.operator}</span></div>
                <div className="col-span-2">最后操作时间: <span className="font-mono">{detailModalItem.operateTime}</span></div>
              </div>

              {detailModalItem.auditStatus === 'rejected' && (
                <div className="p-3.5 bg-rose-50/90 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-2xl space-y-1">
                  <span className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertCircle size={14} />
                    审核驳回原因：
                  </span>
                  <p className="text-rose-900 dark:text-rose-200 pl-4 font-medium">{detailModalItem.rejectReason || '未填写具体原因'}</p>
                </div>
              )}

              {detailModalItem.imageList && detailModalItem.imageList.length > 0 && (
                <div>
                  <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-2">副图明细 ({detailModalItem.imageList.length} 张):</label>
                  <div className="grid grid-cols-5 gap-2">
                    {detailModalItem.imageList.map((img, i) => (
                      <div
                        key={i}
                        onClick={() => setZoomImage(img)}
                        className="relative group cursor-pointer aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-700"
                      >
                        <img src={img} alt={`副图 #${i + 1}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white">
                          <ZoomIn size={16} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-1">产品描述说明:</label>
                <div className="p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300">
                  {detailModalItem.description || '暂无详细描述'}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => setDetailModalItem(null)}
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold hover:bg-primary-600 transition-colors"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: 审核驳回原因 Modal */}
      {rejectModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-rose-600 flex items-center gap-1.5">
                <XCircle size={18} />
                审核驳回原因说明
              </h3>
              <button onClick={() => setRejectModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-200 rounded-xl space-y-1">
              <span className="font-bold">驳回详情：</span>
              <p>{rejectModalItem.rejectReason || '未填写具体原因。'}</p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => setRejectModalItem(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold hover:bg-slate-200 transition-colors cursor-pointer"
              >
                关闭
              </button>
              <button
                onClick={() => {
                  const target = rejectModalItem;
                  setRejectModalItem(null);
                  handleOpenEdit(target);
                }}
                className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold cursor-pointer flex items-center gap-1 transition-colors"
              >
                <Edit3 size={13} />
                去编辑修改
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: 1:1 图片放大 Lightbox Modal */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 cursor-zoom-out animate-in fade-in duration-150"
        >
          <div className="relative max-w-lg w-full aspect-square bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-white/20">
            <img src={zoomImage} alt="1:1 预览" className="w-full h-full object-contain" />
            <button
              onClick={() => setZoomImage(null)}
              className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black text-white rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
