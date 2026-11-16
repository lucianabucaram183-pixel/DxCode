import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAppDeviceStore, AppData, SalesmanReward, ActivationRecord, OrderRefundItem } from '../../store/useAppDeviceStore';
import { useRefundStore } from '../../store/useRefundStore';
import { useAuthStore } from '../../store/useAuthStore';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import {
  Search,
  RotateCcw,
  Plus,
  CheckCircle,
  XCircle,
  AlertCircle,
  Package,
  Award,
  UserCheck,
  X,
  Copy,
  Check,
  HelpCircle,
  ChevronDown,
  ShieldAlert,
  Smartphone,
  Cpu,
  Layers,
  Download,
  Info,
  DollarSign,
  FileSpreadsheet,
  Calendar,
  CreditCard,
  Building
} from 'lucide-react';

interface AppDeviceCenterProps {
  initialTab?: 'list' | 'rewards' | 'records';
}

// 硬件配置预设数据
const HARDWARE_PRESETS: Record<string, { name: string; stock: number; description: string }> = {
  smart_cashier: { name: '无线热敏云打印机', stock: 200, description: '高速热敏打印，全自动离线重打印' },
  handheld_pos: { name: 'AI 智能蓝牙枪型扫码器', stock: 500, description: '红光一维二维扫码，高精准抗摔' },
  barcode_scanner: { name: 'AI 智能云开电子钱箱', stock: 1000, description: '五钞八硬币格，微动开关智能开箱' },
  label_printer: { name: '商用双向高清客显副屏', stock: 300, description: '10.1寸高清副屏，双屏异显收银' },
  scale: { name: '全自动条码重力电子秤', stock: 150, description: '精准高敏传感器，防抖称重一体化' },
};

// 软件配置预设数据
const SERVICE_PRESETS: Record<string, { name: string; stock: number; teamProfitAmount: number; description: string; status: string }> = {
  qr_ordering: { name: '慧徕店智能餐饮SaaS系统', stock: 500, teamProfitAmount: 30, description: '扫码点餐、桌台管理与厨房KDS联动', status: 'optional' },
  member_system: { name: '多鑫创联商户智能经营ERP', stock: 300, teamProfitAmount: 60, description: '全渠道进销存、聚合支付与业财一体化', status: 'optional' },
  marketing_tools: { name: '象过河云端财税一体化系统', stock: 800, teamProfitAmount: 20, description: '智能一键报税、发票核销与凭证管理', status: 'optional' },
  data_analysis: { name: '多鑫创联CRM私域领航版', stock: 200, teamProfitAmount: 40, description: '会员储值、积分裂变与私域流量运营', status: 'optional' },
};

// 收款设备配置预设数据
const DEVICE_PRESETS: Record<string, { name: string; stock: number; description: string }> = {
  speaker_cloud: { name: '碰一下云音箱 Pro', stock: 500, description: '超大音量，独立防漏单实时播报' },
  speaker_hzr: { name: '华智融 4G 云音响', stock: 400, description: '4G 全网通速连，高清音效' },
  code_king: { name: '智能扫码王 2.0', stock: 600, description: '广角扫码窗口，支持反扫主扫' },
  pure_card: { name: '防伪纯码牌', stock: 1000, description: '亚克力高质感，防替换二维码' },
  touch_card: { name: '碰码牌', stock: 800, description: 'NFC 触碰感应 + 聚合二维码' },
  plugin: { name: '智能收银插件', stock: 300, description: '兼容 Windows/Android 现有收银软件' }
};

/** 商户联系方式脱敏：保留前 3 后 4，中间以 * 代替 */
function maskContactPhone(phone: string): string {
  const digits = (phone || '').trim();
  if (/^\d{11}$/.test(digits)) return digits.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
  if (digits.length > 4) return digits.slice(0, digits.length - 4).replace(/\d/g, '*') + digits.slice(-4);
  return digits;
}

// ──── M3 风格通用下拉选择组件 ────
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
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-zinc-800 rounded-2xl border border-slate-200 dark:border-zinc-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 py-1.5 max-h-56 overflow-y-auto custom-scrollbar">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <div
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex items-center justify-between px-4 py-2 cursor-pointer transition-colors ${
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

// ──── 通用多选团队下拉组件（带实时搜索） ────
interface MultiTeamSelectProps {
  options: string[];
  selectedValues: string[];
  onChange: (vals: string[]) => void;
  placeholder?: string;
}

const MultiTeamSelect: React.FC<MultiTeamSelectProps> = ({
  options,
  selectedValues,
  onChange,
  placeholder = '选择所属团队 (多选)'
}) => {
  const [open, setOpen] = useState(false);
  const [searchKw, setSearchKw] = useState('');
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

  const filteredOpts = useMemo(() => {
    return options.filter((o) => o.toLowerCase().includes(searchKw.toLowerCase()));
  }, [options, searchKw]);

  const toggleSelect = (val: string) => {
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter((v) => v !== val));
    } else {
      onChange([...selectedValues, val]);
    }
  };

  return (
    <div ref={ref} className="relative w-full text-xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded-xl font-semibold outline-none focus:ring-2 focus:ring-primary-500 text-left cursor-pointer shadow-2xs"
      >
        <span className={selectedValues.length > 0 ? 'font-bold text-slate-900 dark:text-white truncate' : 'text-slate-400 font-normal'}>
          {selectedValues.length === 0 ? placeholder : `已选择 (${selectedValues.length}) 项团队`}
        </span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-zinc-800 rounded-2xl border border-slate-200 dark:border-zinc-700 shadow-2xl overflow-hidden p-2 space-y-2 animate-in fade-in zoom-in-95 duration-100">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchKw}
              onChange={(e) => setSearchKw(e.target.value)}
              placeholder="搜索团队名称..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>

          <div className="max-h-44 overflow-y-auto custom-scrollbar space-y-1">
            {filteredOpts.length > 0 ? (
              filteredOpts.map((opt) => {
                const isChecked = selectedValues.includes(opt);
                return (
                  <label
                    key={opt}
                    onClick={() => toggleSelect(opt)}
                    className={`flex items-center justify-between px-3 py-1.5 rounded-lg cursor-pointer text-xs transition-colors ${
                      isChecked ? 'bg-primary-50 dark:bg-primary-950/60 font-bold text-primary-600' : 'hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    <span>{opt}</span>
                    <input type="checkbox" checked={isChecked} onChange={() => {}} className="rounded text-primary-500" />
                  </label>
                );
              })
            ) : (
              <div className="text-center py-2 text-slate-400">未查找到匹配团队</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function AppDeviceCenter({ initialTab = 'list' }: AppDeviceCenterProps) {
  const activeTab = initialTab === ('config' as any) ? 'list' : initialTab;

  const {
    apps,
    rewards,
    records,
    addApp,
    updateApp,
    deleteApp,
    toggleAppStatus,
  } = useAppDeviceStore();

  // 当前登录用户：平台身份（仅超级管理员 admin）查看商户联系方式为明文；
  // 集团 / 运营中心 / 分公司 等均为团队身份，查看时脱敏
  const currentUser = useAuthStore((s) => s.user);
  const isPlatformView = !!currentUser && !currentUser.orgLevel && currentUser.role === '超级管理员';
  const contactPhoneDisplay = (phone?: string) => {
    if (!phone) return '—';
    return isPlatformView ? phone : maskContactPhone(phone);
  };

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Copy helper
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopy = (text: string, idKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idKey);
    setTimeout(() => setCopiedId(null), 2000);
    showToast('已复制到剪贴板！', 'info');
  };

  // ──────────────────────────────────────────────────────────────────────────
  // Tab 1: 商品列表 State
  // ──────────────────────────────────────────────────────────────────────────
  const [tempSearchName, setTempSearchName] = useState('');
  const [tempSearchStatus, setTempSearchStatus] = useState('');
  const [tempDateRange, setTempDateRange] = useState({ startDate: '', endDate: '' });

  const [searchName, setSearchName] = useState('');
  const [searchStatus, setSearchStatus] = useState('');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [isReadOnlyDrawer, setIsReadOnlyDrawer] = useState(false);
  const [editingApp, setEditingApp] = useState<AppData | null>(null);
  const [previewApp, setPreviewApp] = useState<AppData | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);

  // 敏感操作短信验证码 Modal
  const [smsModalState, setSmsModalState] = useState<{
    open: boolean;
    action: 'delete' | 'online' | 'offline';
    app: AppData | null;
  }>({ open: false, action: 'delete', app: null });
  const [smsCodeInput, setSmsCodeInput] = useState('');
  const [smsCountdown, setSmsCountdown] = useState(0);
  const [smsError, setSmsError] = useState('');

  // 商品类型多选 (软件, 硬件, 收款设备)
  const [selectedProductTypes, setSelectedProductTypes] = useState<('software' | 'hardware' | 'payment_device')[]>([
    'software',
    'hardware',
  ]);

  const toggleProductType = (type: 'software' | 'hardware' | 'payment_device') => {
    if (selectedProductTypes.includes(type)) {
      if (selectedProductTypes.length === 1) {
        showToast('请至少选择一种商品类型！', 'info');
        return;
      }
      setSelectedProductTypes(selectedProductTypes.filter((t) => t !== type));
    } else {
      setSelectedProductTypes([...selectedProductTypes, type]);
    }
  };

  const [formName, setFormName] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formUserCount, setFormUserCount] = useState<number>(0);
  const [formRating, setFormRating] = useState<number>(4.5);
  const [formPublishedAt, setFormPublishedAt] = useState('');

  const [servicesList, setServicesList] = useState<{ name: string; quantity: number; description: string }[]>([
    { name: 'qr_ordering', quantity: 1, description: '慧徕店智能餐饮SaaS系统' },
  ]);
  const [hardwareList, setHardwareList] = useState<{ name: string; quantity: number; description: string }[]>([
    { name: 'smart_cashier', quantity: 1, description: '无线热敏云打印机' },
  ]);
  const [deviceConfigList, setDeviceConfigList] = useState<{ name: string; quantity: number; description: string }[]>([
    { name: 'speaker_cloud', quantity: 1, description: '碰一下云音箱 Pro' },
  ]);

  const [formTeamProfitAmount, setFormTeamProfitAmount] = useState<number>(50);
  const [formPriceNote, setFormPriceNote] = useState('');
  const [packageTotal, setPackageTotal] = useState<number>(299);
  const [formError, setFormError] = useState('');

  const handleSearchApps = () => {
    setSearchName(tempSearchName);
    setSearchStatus(tempSearchStatus);
    setDateRange(tempDateRange);
    setCurrentPage(1);
  };

  const handleResetApps = () => {
    setTempSearchName('');
    setTempSearchStatus('');
    setTempDateRange({ startDate: '', endDate: '' });
    setSearchName('');
    setSearchStatus('');
    setDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  const triggerSmsAuthModal = (app: AppData, action: 'delete' | 'online' | 'offline') => {
    setSmsModalState({ open: true, action, app });
    setSmsCodeInput('');
    setSmsError('');
    setSmsCountdown(0);
  };

  const handleSendSmsCode = () => {
    if (smsCountdown > 0) return;
    setSmsCountdown(60);
    showToast('短信验证码已成功推送发送！(模拟验证码：123456)', 'info');

    const timer = setInterval(() => {
      setSmsCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleConfirmSmsAction = () => {
    const { action, app } = smsModalState;
    if (!app) return;

    if (!smsCodeInput.trim()) {
      setSmsError('请输入短信验证码！');
      return;
    }

    if (smsCodeInput.trim() !== '123456') {
      setSmsError('验证码输入错误！请输入正确验证码：123456');
      return;
    }

    if (action === 'delete') {
      deleteApp(app.id);
      showToast(`商品“${app.name}”已成功删除！`, 'success');
    } else if (action === 'online') {
      toggleAppStatus(app.id, 'published');
      showToast(`商品“${app.name}”已成功上架！`, 'success');
    } else if (action === 'offline') {
      toggleAppStatus(app.id, 'offline');
      showToast(`商品“${app.name}”已成功下架！`, 'info');
    }

    setSmsModalState({ open: false, action: 'delete', app: null });
  };

  const handleViewDetailApp = (app: AppData) => {
    handleEditApp(app);
    setIsReadOnlyDrawer(true);
  };

  const handleCreateApp = () => {
    setIsReadOnlyDrawer(false);
    setEditingApp(null);
    setSelectedProductTypes(['software', 'hardware']);
    setFormName('');
    setFormSubtitle('');
    setFormDescription('');
    setFormUserCount(0);
    setFormRating(4.5);
    setFormPublishedAt(new Date().toISOString().slice(0, 10));

    setServicesList([{ name: 'qr_ordering', quantity: 1, description: '慧徕店智能餐饮SaaS系统' }]);
    setHardwareList([{ name: 'smart_cashier', quantity: 1, description: '无线热敏云打印机' }]);
    setDeviceConfigList([{ name: 'speaker_cloud', quantity: 1, description: '碰一下云音箱 Pro' }]);

    setFormTeamProfitAmount(50);
    setFormPriceNote('');
    setPackageTotal(299);
    setFormError('');
    setDrawerVisible(true);
  };

  const handleEditApp = (app: AppData) => {
    setIsReadOnlyDrawer(false);
    setEditingApp(app);

    const initialTypes: ('software' | 'hardware' | 'payment_device')[] = [];
    if (app.hasServices || (app.services && app.services.length > 0)) initialTypes.push('software');
    if (app.hasHardware || (app.hardware && app.hardware.length > 0)) initialTypes.push('hardware');
    if ((app as any).hasPaymentDevice || ((app as any).deviceConfigList && (app as any).deviceConfigList.length > 0)) initialTypes.push('payment_device');
    if (initialTypes.length === 0) initialTypes.push('software', 'hardware');
    setSelectedProductTypes(initialTypes);

    setFormName(app.name || '');
    setFormSubtitle(app.subtitle || '');
    setFormDescription(app.description || '');
    setFormUserCount(app.userCount || 0);
    setFormRating(app.rating || 4.5);
    setFormPublishedAt(app.publishedAt || app.createdAt || '');

    setHardwareList(
      (app.hardware && app.hardware.length > 0)
        ? app.hardware.map((h) => ({
            name: h.name,
            quantity: h.quantity || 1,
            description: h.description || '',
          }))
        : [{ name: 'smart_cashier', quantity: 1, description: '无线热敏云打印机' }]
    );

    setServicesList(
      (app.services && app.services.length > 0)
        ? app.services.map((s) => ({
            name: s.name,
            quantity: s.quantity || 1,
            description: s.description || '',
          }))
        : [{ name: 'qr_ordering', quantity: 1, description: '慧徕店智能餐饮SaaS系统' }]
    );

    setDeviceConfigList(
      ((app as any).deviceConfigList && (app as any).deviceConfigList.length > 0)
        ? (app as any).deviceConfigList
        : [{ name: 'speaker_cloud', quantity: 1, description: '碰一下云音箱 Pro' }]
    );

    setFormTeamProfitAmount(app.teamProfitAmount || 0);
    setFormPriceNote(app.priceNote || '');
    setPackageTotal(app.price || 0);
    setFormError('');
    setDrawerVisible(true);
  };

  const handleSaveApp = () => {
    if (!formName.trim()) {
      setFormError('请输入商品名称');
      return;
    }
    if (!formSubtitle.trim()) {
      setFormError('请输入副标题');
      return;
    }
    if (!formDescription.trim()) {
      setFormError('请输入商品功能介绍');
      return;
    }

    if (packageTotal <= 0) {
      showToast('商品销售价格不能为0元，请检查价格配置', 'error');
      return;
    }

    const now = new Date().toLocaleString();
    const hasSoftware = selectedProductTypes.includes('software');
    const hasHw = selectedProductTypes.includes('hardware');
    const hasDev = selectedProductTypes.includes('payment_device');

    let mappedType: 'all' | 'app' | 'device' = 'all';
    if (hasSoftware && !hasHw && !hasDev) mappedType = 'app';
    else if (!hasSoftware && (hasHw || hasDev)) mappedType = 'device';

    if (editingApp) {
      updateApp(editingApp.id, {
        ...editingApp,
        name: formName,
        subtitle: formSubtitle,
        description: formDescription,
        type: mappedType,
        userCount: formUserCount,
        rating: formRating,
        publishedAt: formPublishedAt,
        hasHardware: hasHw,
        hardware: hasHw ? hardwareList.map((h) => ({ ...h, stock: 100, status: 'optional' })) : [],
        hasServices: hasSoftware,
        services: hasSoftware ? servicesList.map((s) => ({ ...s, stock: 100, status: 'optional', priceDesc: packageTotal })) : [],
        price: packageTotal,
        originalPrice: packageTotal,
        teamProfitAmount: formTeamProfitAmount,
        priceNote: formPriceNote,
        updatedAt: now,
      });
      showToast('商品更新成功！');
    } else {
      const newId = `APP-${Date.now()}`;
      addApp({
        id: newId,
        name: formName,
        subtitle: formSubtitle,
        description: formDescription,
        type: mappedType,
        badge: '推荐',
        tags: ['多鑫创联', '经营工具'],
        rating: formRating,
        userCount: formUserCount,
        price: packageTotal,
        originalPrice: packageTotal,
        status: 'draft',
        hasServices: hasSoftware,
        services: hasSoftware ? servicesList.map((s) => ({ ...s, stock: 100, status: 'optional', priceDesc: packageTotal })) : [],
        hasHardware: hasHw,
        hardware: hasHw ? hardwareList.map((h) => ({ ...h, stock: 100, status: 'optional' })) : [],
        software: [],
        features: [],
        pricing: [],
        faq: [],
        createdAt: now,
        updatedAt: now,
        publishedAt: formPublishedAt,
        teamProfitAmount: formTeamProfitAmount,
        priceNote: formPriceNote,
      });
      showToast('商品创建成功（初始状态为草稿）！');
    }
    setDrawerVisible(false);
  };

  const filteredApps = useMemo(() => {
    return apps.filter((app) => {
      const matchName =
        !searchName || app.name.toLowerCase().includes(searchName.toLowerCase()) || app.subtitle.toLowerCase().includes(searchName.toLowerCase());
      const matchStatus = !searchStatus || app.status === searchStatus;

      let matchDate = true;
      const pubTime = app.publishedAt || app.createdAt;
      if (dateRange.startDate && pubTime < dateRange.startDate) matchDate = false;
      if (dateRange.endDate && pubTime > dateRange.endDate + ' 23:59:59') matchDate = false;

      return matchName && matchStatus && matchDate;
    });
  }, [apps, searchName, searchStatus, dateRange]);

  const paginatedApps = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredApps.slice(start, start + pageSize);
  }, [filteredApps, currentPage, pageSize]);

  // ──────────────────────────────────────────────────────────────────────────
  // Tab 2: 智慧经营团队收益表 State (需求 2.1 - 2.4)
  // ──────────────────────────────────────────────────────────────────────────
  const [rewardMerchantName, setRewardMerchantName] = useState('');
  const [rewardMerchantNo, setRewardMerchantNo] = useState('');
  const [rewardAppName, setRewardAppName] = useState('');
  const [rewardSalesmanAccount, setRewardSalesmanAccount] = useState('');
  const [rewardSelectedBranches, setRewardSelectedBranches] = useState<string[]>([]);
  const [rewardSelectedOpsCenters, setRewardSelectedOpsCenters] = useState<string[]>([]);
  const [rewardSelectedTeams, setRewardSelectedTeams] = useState<string[]>([]);
  const [rewardPurchaseDateRange, setRewardPurchaseDateRange] = useState({ startDate: '', endDate: '' });
  const [rewardChangeDateRange, setRewardChangeDateRange] = useState({ startDate: '', endDate: '' });
  const [rewardChangeType, setRewardChangeType] = useState('');

  // Temp Filter States
  const [tempRewardMerchantName, setTempRewardMerchantName] = useState('');
  const [tempRewardMerchantNo, setTempRewardMerchantNo] = useState('');
  const [tempRewardAppName, setTempRewardAppName] = useState('');
  const [tempRewardSalesmanAccount, setTempRewardSalesmanAccount] = useState('');
  const [tempRewardSelectedBranches, setTempRewardSelectedBranches] = useState<string[]>([]);
  const [tempRewardSelectedOpsCenters, setTempRewardSelectedOpsCenters] = useState<string[]>([]);
  const [tempRewardSelectedTeams, setTempRewardSelectedTeams] = useState<string[]>([]);
  const [tempRewardPurchaseDateRange, setTempRewardPurchaseDateRange] = useState({ startDate: '', endDate: '' });
  const [tempRewardChangeDateRange, setTempRewardChangeDateRange] = useState({ startDate: '', endDate: '' });
  const [tempRewardChangeType, setTempRewardChangeType] = useState('');

  const [rewardCurrentPage, setRewardCurrentPage] = useState(1);
  const [rewardPageSize, setRewardPageSize] = useState(10);
  const [rewardRuleModalOpen, setRewardRuleModalOpen] = useState(false);
  const [rewardDetailModalItem, setRewardDetailModalItem] = useState<SalesmanReward | null>(null);

  const availableTeamOptions = useMemo(() => {
    return Array.from(new Set(rewards.map((r) => r.teamName).filter(Boolean)));
  }, [rewards]);

  const handleSearchRewards = () => {
    setRewardMerchantName(tempRewardMerchantName);
    setRewardMerchantNo(tempRewardMerchantNo);
    setRewardAppName(tempRewardAppName);
    setRewardSalesmanAccount(tempRewardSalesmanAccount);
    setRewardSelectedBranches(tempRewardSelectedBranches);
    setRewardSelectedOpsCenters(tempRewardSelectedOpsCenters);
    setRewardSelectedTeams(tempRewardSelectedTeams);
    setRewardPurchaseDateRange(tempRewardPurchaseDateRange);
    setRewardChangeDateRange(tempRewardChangeDateRange);
    setRewardChangeType(tempRewardChangeType);
    setRewardCurrentPage(1);
  };

  const handleResetRewards = () => {
    setTempRewardMerchantName('');
    setTempRewardMerchantNo('');
    setTempRewardAppName('');
    setTempRewardSalesmanAccount('');
    setTempRewardSelectedBranches([]);
    setTempRewardSelectedOpsCenters([]);
    setTempRewardSelectedTeams([]);
    setTempRewardPurchaseDateRange({ startDate: '', endDate: '' });
    setTempRewardChangeDateRange({ startDate: '', endDate: '' });
    setTempRewardChangeType('');

    setRewardMerchantName('');
    setRewardMerchantNo('');
    setRewardAppName('');
    setRewardSalesmanAccount('');
    setRewardSelectedBranches([]);
    setRewardSelectedOpsCenters([]);
    setRewardSelectedTeams([]);
    setRewardPurchaseDateRange({ startDate: '', endDate: '' });
    setRewardChangeDateRange({ startDate: '', endDate: '' });
    setRewardChangeType('');
    setRewardCurrentPage(1);
  };

  const filteredRewards = useMemo(() => {
    return rewards.filter((r) => {
      if (rewardMerchantName && !r.merchantName.toLowerCase().includes(rewardMerchantName.toLowerCase())) return false;
      if (rewardMerchantNo && !r.merchantNo.toLowerCase().includes(rewardMerchantNo.toLowerCase())) return false;
      if (rewardAppName && r.appName !== rewardAppName) return false;
      if (rewardSalesmanAccount && !(r.salesmanAccount || r.salesmanPhone || '').includes(rewardSalesmanAccount)) return false;
      if (rewardSelectedBranches.length > 0 && !rewardSelectedBranches.includes(r.branchName)) return false;
      if (rewardSelectedOpsCenters.length > 0 && !rewardSelectedOpsCenters.includes(r.opsCenterName)) return false;
      if (rewardSelectedTeams.length > 0 && !rewardSelectedTeams.includes(r.teamName)) return false;

      if (rewardPurchaseDateRange.startDate && r.purchaseDate < rewardPurchaseDateRange.startDate) return false;
      if (rewardPurchaseDateRange.endDate && r.purchaseDate > rewardPurchaseDateRange.endDate) return false;

      const cTime = r.changeTime || r.activationTime || '';
      if (rewardChangeDateRange.startDate && cTime < rewardChangeDateRange.startDate) return false;
      if (rewardChangeDateRange.endDate && cTime > rewardChangeDateRange.endDate + ' 23:59:59') return false;

      if (rewardChangeType && r.changeType !== rewardChangeType) return false;

      return true;
    });
  }, [
    rewards,
    rewardMerchantName,
    rewardMerchantNo,
    rewardAppName,
    rewardSalesmanAccount,
    rewardSelectedBranches,
    rewardSelectedOpsCenters,
    rewardSelectedTeams,
    rewardPurchaseDateRange,
    rewardChangeDateRange,
    rewardChangeType,
  ]);

  const paginatedRewards = useMemo(() => {
    const start = (rewardCurrentPage - 1) * rewardPageSize;
    return filteredRewards.slice(start, start + rewardPageSize);
  }, [filteredRewards, rewardCurrentPage, rewardPageSize]);

  // 需求 2.4: 统计汇总区域
  const rewardSummary = useMemo(() => {
    let distributed = 0;
    let deducted = 0;
    filteredRewards.forEach((r) => {
      const amt = r.amount || r.rewardAmount || 0;
      if (r.changeType === '扣除' || r.settleStatus === 'deducted') {
        deducted += amt;
      } else {
        distributed += amt;
      }
    });
    return {
      distributed,
      deducted,
      actual: distributed - deducted,
    };
  }, [filteredRewards]);

  // 需求 2.1: 下载 Excel
  const handleDownloadRewards = () => {
    const headers = [
      '序号',
      '商品名称',
      '商品金额',
      '购买日期',
      '商户名称',
      '商户经营名称',
      '聚合商户号',
      '业务员姓名',
      '业务员账号',
      '所属分公司',
      '所属运营中心',
      '所属团队',
      '变更时间',
      '金额（元）',
      '变更类型'
    ];
    const rows = filteredRewards.map((r, idx) => [
      idx + 1,
      r.appName,
      (r.price || 0).toFixed(2),
      r.purchaseDate || '—',
      r.merchantName,
      r.merchantBizName || r.merchantName,
      r.merchantNo || '—',
      r.salesmanName,
      r.salesmanAccount || r.salesmanPhone || '—',
      r.branchName || '—',
      r.opsCenterName || '—',
      r.teamName || '—',
      r.changeTime || r.activationTime || '—',
      (r.amount || r.rewardAmount || 0).toFixed(2),
      r.changeType || (r.settleStatus === 'deducted' ? '扣除' : '发放')
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `智慧经营团队收益表_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    showToast('智慧经营团队收益表导出成功！', 'info');
  };

  // ──────────────────────────────────────────────────────────────────────────
  // Tab 3: 智慧经营商品订单 State (需求 3.1 - 3.5)
  // ──────────────────────────────────────────────────────────────────────────
  const [recordAppName, setRecordAppName] = useState('');
  const [recordMerchantName, setRecordMerchantName] = useState('');
  const [recordMerchantNo, setRecordMerchantNo] = useState('');
  const [recordInstMchNo, setRecordInstMchNo] = useState('');
  const [recordThirdPartyOrderNo, setRecordThirdPartyOrderNo] = useState('');
  const [recordPaymentDateRange, setRecordPaymentDateRange] = useState({ startDate: '', endDate: '' });
  /** 开通时间范围（筛选）：对应记录的开通时间 activationTime */
  const [recordActivationDateRange, setRecordActivationDateRange] = useState({ startDate: '', endDate: '' });
  const [recordSalesmanPhone, setRecordSalesmanPhone] = useState('');
  const [recordBranch, setRecordBranch] = useState('');
  const [recordOpsCenter, setRecordOpsCenter] = useState('');
  const [recordSelectedTeams, setRecordSelectedTeams] = useState<string[]>([]);
  const [recordPayOrderNo, setRecordPayOrderNo] = useState('');
  const [recordPayChannel, setRecordPayChannel] = useState('');
  const [recordPayMethod, setRecordPayMethod] = useState('');
  const [recordPayStatus, setRecordPayStatus] = useState('');
  const [recordInvoiceStatus, setRecordInvoiceStatus] = useState('');
  /** 是否已退款：''全部 | '已退款' | '未退款' */
  const [recordRefundStatus, setRecordRefundStatus] = useState('');
  /** 是否开通正式服务：''全部 | '已开通' | '未开通' */
  const [recordFormalService, setRecordFormalService] = useState('');

  // Temp Filter States
  const [tempRecordAppName, setTempRecordAppName] = useState('');
  const [tempRecordMerchantName, setTempRecordMerchantName] = useState('');
  const [tempRecordMerchantNo, setTempRecordMerchantNo] = useState('');
  const [tempRecordInstMchNo, setTempRecordInstMchNo] = useState('');
  const [tempRecordThirdPartyOrderNo, setTempRecordThirdPartyOrderNo] = useState('');
  const [tempRecordPaymentDateRange, setTempRecordPaymentDateRange] = useState({ startDate: '', endDate: '' });
  const [tempRecordActivationDateRange, setTempRecordActivationDateRange] = useState({ startDate: '', endDate: '' });
  const [tempRecordSalesmanPhone, setTempRecordSalesmanPhone] = useState('');
  const [tempRecordBranch, setTempRecordBranch] = useState('');
  const [tempRecordOpsCenter, setTempRecordOpsCenter] = useState('');
  const [tempRecordSelectedTeams, setTempRecordSelectedTeams] = useState<string[]>([]);
  const [tempRecordPayOrderNo, setTempRecordPayOrderNo] = useState('');
  const [tempRecordPayChannel, setTempRecordPayChannel] = useState('');
  const [tempRecordPayMethod, setTempRecordPayMethod] = useState('');
  const [tempRecordPayStatus, setTempRecordPayStatus] = useState('');
  const [tempRecordInvoiceStatus, setTempRecordInvoiceStatus] = useState('');
  const [tempRecordRefundStatus, setTempRecordRefundStatus] = useState('');
  const [tempRecordFormalService, setTempRecordFormalService] = useState('');

  const [recordCurrentPage, setRecordCurrentPage] = useState(1);
  const [recordPageSize, setRecordPageSize] = useState(10);
  const [recordRuleModalOpen, setRecordRuleModalOpen] = useState(false);
  const [recordDetailModalItem, setRecordDetailModalItem] = useState<ActivationRecord | null>(null);

  // 退款申请 Modal (需求 3.5 支持多次/再次退款申请)
  const [refundApplyModalOpen, setRefundApplyModalOpen] = useState(false);
  const [refundApplyRecord, setRefundApplyRecord] = useState<ActivationRecord | null>(null);
  const [refundApplyAmountInput, setRefundApplyAmountInput] = useState('');
  const [refundApplyType, setRefundApplyType] = useState<'full' | 'partial'>('full');
  const [refundApplyMethod, setRefundApplyMethod] = useState<'online' | 'offline'>('online');
  const [isOver180Days, setIsOver180Days] = useState(false);

  // 线下退款银行卡账户信息
  const [bankName, setBankName] = useState('');
  const [bankCardNo, setBankCardNo] = useState('');
  const [accountName, setAccountName] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const [refundApplyReason, setRefundApplyReason] = useState('');
  const [refundApplyError, setRefundApplyError] = useState('');

  const handleSearchRecords = () => {
    setRecordAppName(tempRecordAppName);
    setRecordMerchantName(tempRecordMerchantName);
    setRecordMerchantNo(tempRecordMerchantNo);
    setRecordInstMchNo(tempRecordInstMchNo);
    setRecordThirdPartyOrderNo(tempRecordThirdPartyOrderNo);
    setRecordPaymentDateRange(tempRecordPaymentDateRange);
    setRecordActivationDateRange(tempRecordActivationDateRange);
    setRecordSalesmanPhone(tempRecordSalesmanPhone);
    setRecordBranch(tempRecordBranch);
    setRecordOpsCenter(tempRecordOpsCenter);
    setRecordSelectedTeams(tempRecordSelectedTeams);
    setRecordPayOrderNo(tempRecordPayOrderNo);
    setRecordPayChannel(tempRecordPayChannel);
    setRecordPayMethod(tempRecordPayMethod);
    setRecordPayStatus(tempRecordPayStatus);
    setRecordInvoiceStatus(tempRecordInvoiceStatus);
    setRecordRefundStatus(tempRecordRefundStatus);
    setRecordFormalService(tempRecordFormalService);
    setRecordCurrentPage(1);
  };

  const handleResetRecords = () => {
    setTempRecordAppName('');
    setTempRecordMerchantName('');
    setTempRecordMerchantNo('');
    setTempRecordInstMchNo('');
    setTempRecordThirdPartyOrderNo('');
    setTempRecordPaymentDateRange({ startDate: '', endDate: '' });
    setTempRecordActivationDateRange({ startDate: '', endDate: '' });
    setTempRecordSalesmanPhone('');
    setTempRecordBranch('');
    setTempRecordOpsCenter('');
    setTempRecordSelectedTeams([]);
    setTempRecordPayOrderNo('');
    setTempRecordPayChannel('');
    setTempRecordPayMethod('');
    setTempRecordPayStatus('');
    setTempRecordInvoiceStatus('');
    setTempRecordRefundStatus('');
    setTempRecordFormalService('');

    setRecordAppName('');
    setRecordMerchantName('');
    setRecordMerchantNo('');
    setRecordInstMchNo('');
    setRecordThirdPartyOrderNo('');
    setRecordPaymentDateRange({ startDate: '', endDate: '' });
    setRecordActivationDateRange({ startDate: '', endDate: '' });
    setRecordSalesmanPhone('');
    setRecordBranch('');
    setRecordOpsCenter('');
    setRecordSelectedTeams([]);
    setRecordPayOrderNo('');
    setRecordPayChannel('');
    setRecordPayMethod('');
    setRecordPayStatus('');
    setRecordInvoiceStatus('');
    setRecordRefundStatus('');
    setRecordFormalService('');
    setRecordCurrentPage(1);
  };

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (recordAppName && !(r.appName || '').toLowerCase().includes(recordAppName.toLowerCase())) return false;
      if (recordMerchantName && !r.merchantName.toLowerCase().includes(recordMerchantName.toLowerCase())) return false;
      if (recordMerchantNo && !(r.merchantNo || '').toLowerCase().includes(recordMerchantNo.toLowerCase())) return false;
      if (recordInstMchNo && !(r.institutionMerchantNo || '').toLowerCase().includes(recordInstMchNo.toLowerCase())) return false;
      if (recordThirdPartyOrderNo && !(r.thirdPartyOrderNo || '').toLowerCase().includes(recordThirdPartyOrderNo.toLowerCase())) return false;
      const payTime = r.paymentTime || r.activationTime || '';
      if (recordPaymentDateRange.startDate && payTime < recordPaymentDateRange.startDate) return false;
      if (recordPaymentDateRange.endDate && payTime > recordPaymentDateRange.endDate + ' 23:59:59') return false;
      // 开通时间筛选
      const activationTime = r.activationTime || '';
      if (recordActivationDateRange.startDate && activationTime < recordActivationDateRange.startDate) return false;
      if (recordActivationDateRange.endDate && activationTime > recordActivationDateRange.endDate + ' 23:59:59') return false;
      if (recordSalesmanPhone && !r.salesmanPhone.includes(recordSalesmanPhone)) return false;
      if (recordBranch && r.branchName !== recordBranch) return false;
      if (recordOpsCenter && r.opsCenterName !== recordOpsCenter) return false;
      if (recordSelectedTeams.length > 0 && !recordSelectedTeams.includes(r.teamName)) return false;

      if (recordPayOrderNo && !(r.payOrderNo || '').toLowerCase().includes(recordPayOrderNo.toLowerCase())) return false;
      if (recordPayChannel && r.payChannel !== recordPayChannel) return false;
      if (recordPayMethod && r.payMethod !== recordPayMethod) return false;
      if (recordPayStatus && r.payStatus !== recordPayStatus) return false;
      if (recordInvoiceStatus && r.invoiceStatus !== recordInvoiceStatus) return false;
      if (recordRefundStatus === '已退款' && !(r.refundedAmount && r.refundedAmount > 0)) return false;
      if (recordRefundStatus === '未退款' && (r.refundedAmount || 0) > 0) return false;
      if (recordFormalService === '已开通' && r.formalServiceOpened !== true) return false;
      if (recordFormalService === '未开通' && r.formalServiceOpened === true) return false;

      return true;
    });
  }, [
    records,
    recordAppName,
    recordMerchantName,
    recordMerchantNo,
    recordInstMchNo,
    recordThirdPartyOrderNo,
    recordPaymentDateRange,
    recordActivationDateRange,
    recordSalesmanPhone,
    recordBranch,
    recordOpsCenter,
    recordSelectedTeams,
    recordPayOrderNo,
    recordPayChannel,
    recordPayMethod,
    recordPayStatus,
    recordInvoiceStatus,
    recordRefundStatus,
    recordFormalService,
  ]);

  const paginatedRecords = useMemo(() => {
    const start = (recordCurrentPage - 1) * recordPageSize;
    return filteredRecords.slice(start, start + recordPageSize);
  }, [filteredRecords, recordCurrentPage, recordPageSize]);

  // 需求 3.4: 订单数据汇总
  const recordSummary = useMemo(() => {
    const totalCount = filteredRecords.length;
    const totalPaid = filteredRecords.reduce((sum, r) => sum + r.paidAmount, 0);
    const totalRefunded = filteredRecords.reduce((sum, r) => sum + (r.refundedAmount || 0), 0);
    const invoicedCount = filteredRecords.filter((r) => r.invoiceStatus === '已开票').length;
    return { totalCount, totalPaid, totalRefunded, invoicedCount };
  }, [filteredRecords]);

  // 需求 3.3: 导出订单 Excel
  const handleDownloadRecords = () => {
    const headers = [
      '商品订单号',
      '商品名称',
      '商户名称',
      '聚合商户号',
      '业务员姓名',
      '业务员账号',
      '所属分公司',
      '所属运营中心',
      '所属团队',
      '支付单号',
      '三方订单号',
      '支付渠道',
      '支付方式',
      '支付状态',
      '开票状态',
      '开通时间',
      '商品售价',
      '已退款金额',
      '可退款金额',
      '服务状态'
    ];
    const rows = filteredRecords.map((r) => {
      const remaining = r.paidAmount - (r.refundedAmount || 0);
      return [
        r.id,
        r.appName || '—',
        r.merchantName,
        r.merchantNo || '—',
        r.salesmanName,
        r.salesmanPhone,
        r.branchName || '—',
        r.opsCenterName || '—',
        r.teamName || '—',
        r.payOrderNo || '—',
        r.thirdPartyOrderNo || '—',
        r.payChannel || '国通',
        r.payMethod || '微信',
        r.payStatus || '支付成功',
        r.invoiceStatus || '未开票',
        r.activationTime,
        r.paidAmount.toFixed(2),
        (r.refundedAmount || 0).toFixed(2),
        remaining.toFixed(2),
        r.status === 'normal' ? '服务中' : r.status === 'cancelled' ? '已退订' : '已到期'
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `智慧经营商品订单明细_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    showToast('智慧经营商品订单明细导出成功！', 'info');
  };

  // 需求 3.5: 打开再次退款申请 Modal (保持线上退款与线下退款功能)
  const handleOpenRefundApplyModal = (rec: ActivationRecord) => {
    const remaining = rec.paidAmount - (rec.refundedAmount || 0);
    setRefundApplyRecord(rec);
    setRefundApplyType('full');
    setRefundApplyAmountInput(remaining.toString());

    // 判断开通时间是否超过 180 天
    let isOver = false;
    if (rec.activationTime) {
      const actDate = new Date(rec.activationTime.replace(/-/g, '/')).getTime();
      if (!isNaN(actDate)) {
        const diffDays = (Date.now() - actDate) / (1000 * 60 * 60 * 24);
        if (diffDays > 180) {
          isOver = true;
        }
      }
    }
    setIsOver180Days(isOver);
    setRefundApplyMethod(isOver ? 'offline' : 'online');

    // 默认商户收款银行卡数据: 收款账户名默认读取商户的结算人名称 (或法人)
    setBankName('招商银行深圳分行光谷支行');
    setBankCardNo('6214830199882211');
    const defaultAccountName = rec.settlePerson || rec.legalPerson || rec.merchantName || '';
    setAccountName(defaultAccountName);
    setContactPhone(rec.salesmanPhone || '13800138000');

    setRefundApplyReason('');
    setRefundApplyError('');
    setRefundApplyModalOpen(true);
  };

  // 需求 3.5: 提交退款申请（校验退款金额与线下退款银行卡必填项，以及收款账户名与商户结算人/法人一致性）
  const handleConfirmRefundApply = () => {
    if (!refundApplyRecord) return;
    const remaining = refundApplyRecord.paidAmount - (refundApplyRecord.refundedAmount || 0);
    const parsedAmount = parseFloat(refundApplyAmountInput);

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setRefundApplyError('申请退款金额必须大于 0 元！');
      return;
    }

    if (parsedAmount > remaining) {
      setRefundApplyError(`申请退款金额不得高于剩余可退款金额 ¥${remaining.toFixed(2)}！`);
      return;
    }

    if (refundApplyMethod === 'offline') {
      if (!bankName.trim() || !bankCardNo.trim() || !accountName.trim() || !contactPhone.trim()) {
        setRefundApplyError('线下退款必须填写真实完整的开户银行、银行卡号、账户名与联系电话！');
        return;
      }

      // 校验读取的法人/结算人 和 填写的收款账户名 是否一致
      const trimmedAccountName = accountName.trim();
      const validNames = [
        (refundApplyRecord.settlePerson || '').trim(),
        (refundApplyRecord.legalPerson || '').trim(),
      ].filter(Boolean);

      if (validNames.length > 0 && !validNames.includes(trimmedAccountName)) {
        setRefundApplyError('收款账户名和商户结算人/法人信息不一致，请修改后重新提交');
        return;
      }
    }

    if (!refundApplyReason.trim()) {
      setRefundApplyError('请输入详细的退款申请原因！');
      return;
    }

    const operator = localStorage.getItem('user_name') || '业务员';

    // 1. 流转数据至 useRefundStore 供【财务管理 -> 智慧经营退款审核】处理
    useRefundStore.getState().addRefundRecord({
      type: 'app',
      source: 'merchant',
      deviceNo: refundApplyRecord.id,
      deviceType: refundApplyRecord.appName,
      merchantNo: refundApplyRecord.merchantNo || 'M0010001',
      merchantName: refundApplyRecord.merchantName,
      merchantPhone: refundApplyRecord.salesmanPhone || '13800000000',
      nickname: refundApplyRecord.merchantName,
      branchOffice: refundApplyRecord.branchName || '广东分公司',
      opsCenter: refundApplyRecord.opsCenterName || '深圳运营中心',
      teamName: refundApplyRecord.teamName || '华南先锋团队',
      partnerAccount: refundApplyRecord.salesmanPhone,
      partnerName: refundApplyRecord.salesmanName,
      amount: parsedAmount,
      originalAmount: refundApplyRecord.paidAmount,
      refundType: refundApplyType,
      refundMethod: refundApplyMethod,
      bankInfo:
        refundApplyMethod === 'offline'
          ? {
              bankName,
              bankCardNo,
              accountName,
              contactPhone,
            }
          : undefined,
      applicant: operator,
      remark: refundApplyReason,
      refundReason: refundApplyReason,
    });

    // 2. 更新本订单已退款金额与退款记录
    const methodLabel: '原路退款' | '线下退款' = refundApplyMethod === 'online' ? '原路退款' : '线下退款';
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newRefundTotal = (refundApplyRecord.refundedAmount || 0) + parsedAmount;
    const isFull = newRefundTotal >= refundApplyRecord.paidAmount;

    useAppDeviceStore.getState().updateOrderRefundAmount(refundApplyRecord.id, parsedAmount, {
      id: `REF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
      refundAmount: parsedAmount,
      refundTime: nowStr,
      remainingRefundable: Math.max(0, refundApplyRecord.paidAmount - newRefundTotal),
      refundType: isFull ? '全额退款' : '部分退款',
      refundMethod: methodLabel,
      remark: refundApplyReason,
    });

    showToast(`退款申请提交成功！流转至【财务管理 -> 智慧经营退款审核】处理。`, 'success');
    setRefundApplyModalOpen(false);
  };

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

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* TAB 1: 商品列表 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'list' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* 筛选与操作 Bar (恢复原始水平单行布局) */}
          <div className="bg-white dark:bg-zinc-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                {/* 搜索框 */}
                <div className="relative min-w-[200px]">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={tempSearchName}
                    onChange={(e) => setTempSearchName(e.target.value)}
                    placeholder="搜索商品名称"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>

                {/* 商品状态 M3 风格下拉框 */}
                <div className="w-[140px]">
                  <M3Select
                    value={tempSearchStatus}
                    onChange={setTempSearchStatus}
                    placeholder="商品状态"
                    options={[
                      { value: '', label: '商品状态' },
                      { value: 'published', label: '已上架' },
                      { value: 'draft', label: '草稿' },
                      { value: 'offline', label: '已下架' },
                    ]}
                  />
                </div>

                {/* 上架时间段 */}
                <div className="w-[240px]">
                  <DateRangePicker
                    startDate={tempDateRange.startDate}
                    endDate={tempDateRange.endDate}
                    onChange={(start, end) => setTempDateRange({ startDate: start, endDate: end })}
                  />
                </div>

                <button
                  onClick={handleSearchApps}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Search size={14} />
                  查询
                </button>
                <button
                  onClick={handleResetApps}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} />
                  重置
                </button>
              </div>

              <button
                onClick={handleCreateApp}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              >
                <Plus size={15} />
                新建商品
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5 whitespace-nowrap">商品名称</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">类型</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">价格</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">变更时间</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">操作人</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">评分</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">开通数</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">状态</th>
                    <th className="px-4 py-3.5 whitespace-nowrap text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                  {paginatedApps.map((app) => {
                    const typeTags: string[] = [];
                    if (app.hasServices || (app as any).services?.length) typeTags.push('软件');
                    if (app.hasHardware || (app as any).hardware?.length) typeTags.push('硬件');
                    if ((app as any).hasPaymentDevice || (app as any).deviceConfigList?.length) typeTags.push('收款设备');
                    const displayType = typeTags.length > 0 ? typeTags.join(' + ') : '软件';

                    return (
                      <tr key={app.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-white">{app.name}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-xs">{app.subtitle}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 border border-blue-500/20">
                            {displayType}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-extrabold text-rose-600 dark:text-rose-400 whitespace-nowrap">¥{app.price}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-zinc-400 font-mono whitespace-nowrap">
                          {app.updatedAt || app.publishedAt || app.createdAt || '2026-08-07 10:00:00'}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                          {app.operator || '系统管理员'}
                        </td>
                        <td className="px-4 py-3 font-bold text-amber-500 whitespace-nowrap">★ {app.rating || 4.5}</td>
                        <td className="px-4 py-3 font-semibold whitespace-nowrap">{app.userCount || 0}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              app.status === 'published'
                                ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                                : app.status === 'offline'
                                ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                                : 'bg-slate-500/10 text-slate-600 border border-slate-500/20'
                            }`}
                          >
                            {app.status === 'published' ? '已上架' : app.status === 'offline' ? '已下架' : '草稿'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleViewDetailApp(app)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              详情
                            </button>
                            <button
                              onClick={() => handleEditApp(app)}
                              className="px-2 py-1 bg-primary-500/10 hover:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              编辑
                            </button>

                            <button
                              onClick={() => triggerSmsAuthModal(app, app.status === 'published' ? 'offline' : 'online')}
                              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                                app.status === 'published'
                                  ? 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20'
                                  : 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20'
                              }`}
                            >
                              {app.status === 'published' ? '下架' : '上架'}
                            </button>

                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
              <Pagination
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={filteredApps.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* TAB 2: 智慧经营团队收益表 (需求 1 & 2) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'rewards' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* 需求 2.4: 统计汇总区域 & 规则说明 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
              <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center justify-between">
                <span>发放总金额 (元)</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                ¥{rewardSummary.distributed.toFixed(2)}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
              <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center justify-between">
                <span>扣除总金额 (元)</span>
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
              </div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
                ¥{rewardSummary.deducted.toFixed(2)}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1 flex flex-col justify-between">
              <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center justify-between">
                <span>实际总利润 (元)</span>
                <button
                  onClick={() => setRewardRuleModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary-600 hover:text-primary-700 cursor-pointer"
                >
                  <Info size={13} />
                  汇总规则说明
                </button>
              </div>
              <div className="text-2xl font-black text-primary-600 dark:text-primary-400 font-mono">
                ¥{rewardSummary.actual.toFixed(2)}
              </div>
            </div>
          </div>

          {/* 需求 2.3: 10个筛选项 + 需求 2.1 下载 Excel 按钮 */}
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
                <input
                  type="text"
                  value={tempRewardMerchantName}
                  onChange={(e) => setTempRewardMerchantName(e.target.value)}
                  placeholder="搜索商户名称"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">聚合商户号</label>
                <input
                  type="text"
                  value={tempRewardMerchantNo}
                  onChange={(e) => setTempRewardMerchantNo(e.target.value)}
                  placeholder="搜索聚合商户号"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商品 (搜索项)</label>
                <M3Select
                  value={tempRewardAppName}
                  onChange={setTempRewardAppName}
                  placeholder="全部商品"
                  options={[
                    { value: '', label: '全部商品' },
                    ...apps.map((a) => ({ value: a.name, label: a.name })),
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">业务员账号</label>
                <input
                  type="text"
                  value={tempRewardSalesmanAccount}
                  onChange={(e) => setTempRewardSalesmanAccount(e.target.value)}
                  placeholder="搜索业务员手机号"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">归属开通分公司 (多选)</label>
                <MultiTeamSelect
                  options={Array.from(new Set(rewards.map((r) => r.branchName).filter(Boolean))) as string[]}
                  selectedValues={tempRewardSelectedBranches}
                  onChange={setTempRewardSelectedBranches}
                  placeholder="选择归属开通分公司 (多选)"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">归属开通运营中心 (多选)</label>
                <MultiTeamSelect
                  options={Array.from(new Set(rewards.map((r) => r.opsCenterName).filter(Boolean))) as string[]}
                  selectedValues={tempRewardSelectedOpsCenters}
                  onChange={setTempRewardSelectedOpsCenters}
                  placeholder="选择归属开通运营中心 (多选)"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">归属开通团队 (多选)</label>
                <MultiTeamSelect
                  options={availableTeamOptions}
                  selectedValues={tempRewardSelectedTeams}
                  onChange={setTempRewardSelectedTeams}
                  placeholder="选择归属开通团队 (多选)"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">购买日期</label>
                <DateRangePicker
                  startDate={tempRewardPurchaseDateRange.startDate}
                  endDate={tempRewardPurchaseDateRange.endDate}
                  onChange={(start, end) => setTempRewardPurchaseDateRange({ startDate: start, endDate: end })}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">收益时间</label>
                <DateRangePicker
                  startDate={tempRewardChangeDateRange.startDate}
                  endDate={tempRewardChangeDateRange.endDate}
                  onChange={(start, end) => setTempRewardChangeDateRange({ startDate: start, endDate: end })}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">收益类型</label>
                <M3Select
                  value={tempRewardChangeType}
                  onChange={setTempRewardChangeType}
                  placeholder="全部变更类型"
                  options={[
                    { value: '', label: '全部收益类型' },
                    { value: '发放', label: '发放' },
                    { value: '扣除', label: '扣除' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
              <div className="text-slate-400 font-mono">共找到 {filteredRewards.length} 条团队收益记录</div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSearchRewards}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold cursor-pointer shadow-xs"
                >
                  <Search size={14} />
                  查询
                </button>
                <button
                  onClick={handleResetRewards}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} />
                  重置
                </button>
                <button
                  onClick={handleDownloadRewards}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer shadow-xs"
                >
                  <Download size={14} />
                  下载 Excel
                </button>
              </div>
            </div>
          </div>

          {/* 需求 2.2: 16列完整数据表格 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
                  <tr>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">序号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">商品名称</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">商品金额</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">购买日期</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">商户名称</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">商户经营名称</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">聚合商户号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">业务员姓名</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">业务员账号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">所属分公司</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">所属运营中心</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">所属团队</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">变更时间</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">金额（元）</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">变更类型</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                  {paginatedRewards.map((r, i) => {
                    const isDeduction = r.changeType === '扣除' || r.settleStatus === 'deducted';
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                        <td className="px-3.5 py-3 font-mono text-slate-400 whitespace-nowrap">{(rewardCurrentPage - 1) * rewardPageSize + i + 1}</td>
                        <td className="px-3.5 py-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">{r.appName}</td>
                        <td className="px-3.5 py-3 font-extrabold text-slate-800 dark:text-zinc-200 whitespace-nowrap">¥{(r.price || 0).toFixed(2)}</td>
                        <td className="px-3.5 py-3 text-slate-500 font-mono whitespace-nowrap">{r.purchaseDate || '—'}</td>
                        <td className="px-3.5 py-3 font-semibold whitespace-nowrap">{r.merchantName}</td>
                        <td className="px-3.5 py-3 text-slate-500 whitespace-nowrap">{r.merchantBizName || r.merchantName}</td>
                        <td className="px-3.5 py-3 font-mono text-slate-600 dark:text-zinc-400 whitespace-nowrap">{r.merchantNo || '—'}</td>
                        <td className="px-3.5 py-3 font-bold whitespace-nowrap">{r.salesmanName}</td>
                        <td className="px-3.5 py-3 font-mono text-slate-500 whitespace-nowrap">{r.salesmanAccount || r.salesmanPhone || '—'}</td>
                        <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">{r.branchName || '—'}</td>
                        <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">{r.opsCenterName || '—'}</td>
                        <td className="px-3.5 py-3 font-semibold text-primary-600 whitespace-nowrap">{r.teamName || '—'}</td>
                        <td className="px-3.5 py-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">{r.changeTime || r.activationTime || '—'}</td>
                        <td className={`px-3.5 py-3 font-extrabold font-mono text-sm whitespace-nowrap ${isDeduction ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {isDeduction ? '-' : '+'}¥{(r.amount || r.rewardAmount || 0).toFixed(2)}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              isDeduction
                                ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                                : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                            }`}
                          >
                            {isDeduction ? '扣除' : '发放'}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <button
                            onClick={() => setRewardDetailModalItem(r)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-md font-semibold text-[11px] transition-colors cursor-pointer"
                          >
                            详情
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
              <Pagination
                currentPage={rewardCurrentPage}
                pageSize={rewardPageSize}
                totalItems={filteredRewards.length}
                onPageChange={setRewardCurrentPage}
                onPageSizeChange={(size) => {
                  setRewardPageSize(size);
                  setRewardCurrentPage(1);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* TAB 3: 智慧经营商品订单 (需求 3.1 - 3.5) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'records' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* 需求 3.4: 数据汇总卡片 & 汇总规则说明按钮 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
              <div className="text-xs text-slate-500 dark:text-zinc-400">订单总笔数</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                {recordSummary.totalCount} <span className="text-xs font-normal text-slate-400">笔</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
              <div className="text-xs text-slate-500 dark:text-zinc-400">已付订单总额 (元)</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                ¥{recordSummary.totalPaid.toFixed(2)}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
              <div className="text-xs text-slate-500 dark:text-zinc-400">退款总金额 (元)</div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
                ¥{recordSummary.totalRefunded.toFixed(2)}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1 flex flex-col justify-between">
              <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center justify-between">
                <span>已开票订单数</span>
                <button
                  onClick={() => setRecordRuleModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary-600 hover:text-primary-700 cursor-pointer"
                >
                  <Info size={13} />
                  汇总规则说明
                </button>
              </div>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400 font-mono">
                {recordSummary.invoicedCount} <span className="text-xs font-normal text-slate-400">笔</span>
              </div>
            </div>
          </div>

          {/* 需求 3.3: 筛选项（新增「开通时间」）+ 下载 Excel 按钮 */}
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商品名称</label>
                <input
                  type="text"
                  value={tempRecordAppName}
                  onChange={(e) => setTempRecordAppName(e.target.value)}
                  placeholder="搜索商品名称"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
                <input
                  type="text"
                  value={tempRecordMerchantName}
                  onChange={(e) => setTempRecordMerchantName(e.target.value)}
                  placeholder="搜索商户名称"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">聚合商户号</label>
                <input
                  type="text"
                  value={tempRecordMerchantNo}
                  onChange={(e) => setTempRecordMerchantNo(e.target.value)}
                  placeholder="搜索聚合商户号"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">机构商户号</label>
                <input
                  type="text"
                  value={tempRecordInstMchNo}
                  onChange={(e) => setTempRecordInstMchNo(e.target.value)}
                  placeholder="搜索机构商户号"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">三方订单号</label>
                <input
                  type="text"
                  value={tempRecordThirdPartyOrderNo}
                  onChange={(e) => setTempRecordThirdPartyOrderNo(e.target.value)}
                  placeholder="搜索三方订单号"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">支付时间</label>
                <DateRangePicker
                  startDate={tempRecordPaymentDateRange.startDate}
                  endDate={tempRecordPaymentDateRange.endDate}
                  onChange={(start, end) => setTempRecordPaymentDateRange({ startDate: start, endDate: end })}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">业务员账号</label>
                <input
                  type="text"
                  value={tempRecordSalesmanPhone}
                  onChange={(e) => setTempRecordSalesmanPhone(e.target.value)}
                  placeholder="搜索业务员手机号"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">所属分公司</label>
                <M3Select
                  value={tempRecordBranch}
                  onChange={setTempRecordBranch}
                  placeholder="全部所属分公司"
                  options={[
                    { value: '', label: '全部所属分公司' },
                    ...Array.from(new Set(records.map((r) => r.branchName).filter(Boolean))).map((b) => ({ value: b!, label: b! })),
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">所属运营中心</label>
                <M3Select
                  value={tempRecordOpsCenter}
                  onChange={setTempRecordOpsCenter}
                  placeholder="全部所属运营中心"
                  options={[
                    { value: '', label: '全部所属运营中心' },
                    ...Array.from(new Set(records.map((r) => r.opsCenterName).filter(Boolean))).map((o) => ({ value: o!, label: o! })),
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">所属团队 (多选)</label>
                <MultiTeamSelect
                  options={availableTeamOptions}
                  selectedValues={tempRecordSelectedTeams}
                  onChange={setTempRecordSelectedTeams}
                  placeholder="选择所属团队 (多选)"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">支付单号</label>
                <input
                  type="text"
                  value={tempRecordPayOrderNo}
                  onChange={(e) => setTempRecordPayOrderNo(e.target.value)}
                  placeholder="搜索支付单号"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">支付渠道</label>
                <M3Select
                  value={tempRecordPayChannel}
                  onChange={setTempRecordPayChannel}
                  placeholder="全部支付渠道"
                  options={[
                    { value: '', label: '全部支付渠道' },
                    { value: '国通', label: '国通' },
                    { value: '易生', label: '易生' },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">支付方式</label>
                <M3Select
                  value={tempRecordPayMethod}
                  onChange={setTempRecordPayMethod}
                  placeholder="全部支付方式"
                  options={[
                    { value: '', label: '全部支付方式' },
                    { value: '微信', label: '微信支付' },
                    { value: '支付宝', label: '支付宝支付' },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">支付状态</label>
                <M3Select
                  value={tempRecordPayStatus}
                  onChange={setTempRecordPayStatus}
                  placeholder="全部支付状态"
                  options={[
                    { value: '', label: '全部支付状态' },
                    { value: '待支付', label: '待支付' },
                    { value: '支付中', label: '支付中' },
                    { value: '支付成功', label: '支付成功' },
                    { value: '支付失败', label: '支付失败' },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">开票状态</label>
                <M3Select
                  value={tempRecordInvoiceStatus}
                  onChange={setTempRecordInvoiceStatus}
                  placeholder="全部开票状态"
                  options={[
                    { value: '', label: '全部开票状态' },
                    { value: '已开票', label: '已开票' },
                    { value: '未开票', label: '未开票' },
                    { value: '已红冲', label: '已红冲' },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">是否已退款</label>
                <M3Select
                  value={tempRecordRefundStatus}
                  onChange={setTempRecordRefundStatus}
                  placeholder="全部"
                  options={[
                    { value: '', label: '全部' },
                    { value: '已退款', label: '已退款' },
                    { value: '未退款', label: '未退款' },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">是否开通正式服务</label>
                <M3Select
                  value={tempRecordFormalService}
                  onChange={setTempRecordFormalService}
                  placeholder="全部"
                  options={[
                    { value: '', label: '全部' },
                    { value: '已开通', label: '已开通' },
                    { value: '未开通', label: '未开通' },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">开通时间</label>
                <DateRangePicker
                  startDate={tempRecordActivationDateRange.startDate}
                  endDate={tempRecordActivationDateRange.endDate}
                  onChange={(start, end) => setTempRecordActivationDateRange({ startDate: start, endDate: end })}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
              <div className="text-slate-400 font-mono">共找到 {filteredRecords.length} 笔商品订单</div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSearchRecords}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold cursor-pointer shadow-xs"
                >
                  <Search size={14} />
                  查询
                </button>
                <button
                  onClick={handleResetRecords}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} />
                  重置
                </button>
                <button
                  onClick={handleDownloadRecords}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer shadow-xs"
                >
                  <Download size={14} />
                  下载 Excel
                </button>
              </div>
            </div>
          </div>

          {/* 需求 3.1 & 3.2: 20列扩展字段表格 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
                  <tr>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">商品订单号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">商品名称</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">商户名称</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">聚合商户号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">机构商户号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">业务员姓名</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">业务员账号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">所属分公司</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">所属运营中心</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">所属团队</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">支付单号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">三方订单号</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">支付渠道</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">支付方式</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">支付状态</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">开票状态</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">支付时间</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">开通时间</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">商品金额</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">已退款金额</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">可退款金额</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                  {paginatedRecords.map((rec) => {
                    const refunded = rec.refundedAmount || 0;
                    const remainingRefundable = rec.paidAmount - refunded;
                    const canRefund = remainingRefundable > 0;

                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                        <td className="px-3.5 py-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">{rec.id}</td>
                        <td className="px-3.5 py-3 font-bold text-slate-800 dark:text-zinc-200 whitespace-nowrap">{rec.appName || '—'}</td>
                        <td className="px-3.5 py-3 font-bold whitespace-nowrap">{rec.merchantName}</td>
                        <td className="px-3.5 py-3 font-mono text-slate-500 whitespace-nowrap">{rec.merchantNo || '—'}</td>
                        <td className="px-3.5 py-3 font-mono text-slate-500 whitespace-nowrap">{rec.institutionMerchantNo || '—'}</td>
                        <td className="px-3.5 py-3 font-bold whitespace-nowrap">{rec.salesmanName}</td>
                        <td className="px-3.5 py-3 font-mono text-slate-500 whitespace-nowrap">{rec.salesmanPhone}</td>
                        <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">{rec.branchName || '—'}</td>
                        <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">{rec.opsCenterName || '—'}</td>
                        <td className="px-3.5 py-3 font-semibold text-primary-600 whitespace-nowrap">{rec.teamName || '—'}</td>
                        <td className="px-3.5 py-3 font-mono text-slate-500 text-[11px] whitespace-nowrap">{rec.payOrderNo || '—'}</td>
                        <td className="px-3.5 py-3 font-mono text-slate-500 text-[11px] whitespace-nowrap">{rec.thirdPartyOrderNo || '—'}</td>
                        <td className="px-3.5 py-3 font-semibold whitespace-nowrap">{rec.payChannel || '国通'}</td>
                        <td className="px-3.5 py-3 font-semibold whitespace-nowrap">{rec.payMethod || '微信'}</td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            {rec.payStatus || '支付成功'}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              rec.invoiceStatus === '已开票'
                                ? 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                                : rec.invoiceStatus === '已红冲'
                                ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                                : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                            }`}
                          >
                            {rec.invoiceStatus || '未开票'}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">{rec.paymentTime || rec.activationTime}</td>
                        <td className="px-3.5 py-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">{rec.activationTime}</td>
                        <td className="px-3.5 py-3 font-extrabold text-slate-900 dark:text-white whitespace-nowrap">¥{rec.paidAmount.toFixed(2)}</td>
                        <td className="px-3.5 py-3 font-extrabold text-rose-600 whitespace-nowrap">¥{refunded.toFixed(2)}</td>
                        <td className="px-3.5 py-3 font-extrabold text-emerald-600 whitespace-nowrap">¥{remainingRefundable.toFixed(2)}</td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setRecordDetailModalItem(rec)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-md font-semibold text-[11px] transition-colors cursor-pointer"
                            >
                              详情
                            </button>

                            {/* 需求 3.5: 退款申请按钮 (支持再次退款) */}
                            <button
                              disabled={!canRefund}
                              onClick={() => handleOpenRefundApplyModal(rec)}
                              className={`px-2 py-1 rounded-md font-semibold text-[11px] transition-colors cursor-pointer ${
                                canRefund
                                  ? 'bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 shadow-2xs'
                                  : 'bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
                              }`}
                            >
                              {canRefund ? (refunded > 0 ? '再次退款' : '退款申请') : '全额退款'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
              <Pagination
                currentPage={recordCurrentPage}
                pageSize={recordPageSize}
                totalItems={filteredRecords.length}
                onPageChange={setRecordCurrentPage}
                onPageSizeChange={(size) => {
                  setRecordPageSize(size);
                  setRecordCurrentPage(1);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: 智慧经营团队收益表 规则说明 Modal (需求 2.4) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {rewardRuleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Info size={18} className="text-primary-500" />
                智慧经营团队收益汇总规则说明
              </h3>
              <button onClick={() => setRewardRuleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 leading-relaxed text-slate-600 dark:text-zinc-300">
              <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">1. 发放总金额计算说明：</div>
                <p className="text-[11px] text-slate-500">
                  商户在智慧经营模块中每成功购买并开通一项服务商品后，系统将依据商品定义中设置的【团队收益】金额，自动向对应推广业务员及所属团队计算发放利润。
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">2. 扣除总金额计算说明：</div>
                <p className="text-[11px] text-slate-500">
                  若商户发起商品退款申请且由财务管理专员【审核通过】后，系统会自动向团队收益表写入一条【变更类型: 扣除】记录，同步扣除该笔订单对应的已发放利润。
                </p>
              </div>

              <div className="p-3 bg-primary-50/50 dark:bg-primary-950/40 rounded-xl space-y-1.5 border border-primary-200 dark:border-primary-800">
                <div className="font-bold text-primary-900 dark:text-primary-300">3. 实际总利润公式：</div>
                <p className="text-xs font-mono font-bold text-primary-600 dark:text-primary-400">
                  实际总利润 = 发放总金额 - 扣除总金额
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => setRewardRuleModalOpen(false)}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 团队收益单条详情 Modal (需求 2.2) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {rewardDetailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">团队收益变更记录明细</h3>
              <button onClick={() => setRewardDetailModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-zinc-800/60 rounded-xl font-mono text-xs leading-relaxed">
              <div><span className="text-slate-500">记录编号：</span>{rewardDetailModalItem.id}</div>
              <div><span className="text-slate-500">商品名称：</span>{rewardDetailModalItem.appName}</div>
              <div><span className="text-slate-500">商品金额：</span>¥{(rewardDetailModalItem.price || 0).toFixed(2)}</div>
              <div><span className="text-slate-500">购买日期：</span>{rewardDetailModalItem.purchaseDate || '—'}</div>
              <div><span className="text-slate-500">商户名称：</span>{rewardDetailModalItem.merchantName}</div>
              <div><span className="text-slate-500">经营名称：</span>{rewardDetailModalItem.merchantBizName || '—'}</div>
              <div><span className="text-slate-500">聚合商户号：</span>{rewardDetailModalItem.merchantNo || '—'}</div>
              <div><span className="text-slate-500">商户区域：</span>{rewardDetailModalItem.merchantRegion || '—'}</div>
              <div><span className="text-slate-500">商户联系方式：</span>{contactPhoneDisplay(rewardDetailModalItem.merchantContact)}</div>
              <div><span className="text-slate-500">业务员姓名：</span>{rewardDetailModalItem.salesmanName}</div>
              <div><span className="text-slate-500">业务员账号：</span>{rewardDetailModalItem.salesmanAccount || '—'}</div>
              <div><span className="text-slate-500">所属分公司：</span>{rewardDetailModalItem.branchName || '—'}</div>
              <div><span className="text-slate-500">所属运营中心：</span>{rewardDetailModalItem.opsCenterName || '—'}</div>
              <div><span className="text-slate-500">所属团队：</span>{rewardDetailModalItem.teamName || '—'}</div>
              <div><span className="text-slate-500">变更时间：</span>{rewardDetailModalItem.changeTime || '—'}</div>
              <div><span className="text-slate-500">变更类型：</span><span className="font-bold">{rewardDetailModalItem.changeType || '发放'}</span></div>
              <div className="col-span-2"><span className="text-slate-500">金额：</span><span className="font-extrabold text-sm text-emerald-600">¥{(rewardDetailModalItem.amount || 0).toFixed(2)}</span></div>
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={() => setRewardDetailModalItem(null)} className="px-5 py-2 bg-primary-500 text-white font-semibold rounded-xl">
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: 商品订单 规则说明 Modal (需求 3.4) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {recordRuleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Info size={18} className="text-primary-500" />
                商品订单数据汇总规则说明
              </h3>
              <button onClick={() => setRecordRuleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 leading-relaxed text-slate-600 dark:text-zinc-300">
              <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">1. 已付订单金额汇总：</div>
                <p className="text-[11px] text-slate-500">
                  统计符合筛选条件的全部商品订单中，支付状态为【支付成功】的实际支付金额累计总和。
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">2. 退款总金额与多次退款规则：</div>
                <p className="text-[11px] text-slate-500">
                  当订单退款申请审核通过后，退款金额将累加至【已退款金额】。若订单未全额退款（已退款金额 &lt; 商品售价），商户可支持多次再次发起退款申请，但每次申请金额不得超过【可退款金额】。
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => setRecordRuleModalOpen(false)}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: 商品订单详情 Modal (需求 3.1) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: 商品订单详情 Modal (包含退款数据记录) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {recordDetailModalItem && (() => {
        const activeDetailRecord = records.find((r) => r.id === recordDetailModalItem.id) || recordDetailModalItem;
        const remainingRefundable = Math.max(0, activeDetailRecord.paidAmount - (activeDetailRecord.refundedAmount || 0));
        const hasRefund = (activeDetailRecord.refundedAmount || 0) > 0 || (activeDetailRecord.refundRecords && activeDetailRecord.refundRecords.length > 0);

        const refundList: OrderRefundItem[] = (activeDetailRecord.refundRecords && activeDetailRecord.refundRecords.length > 0)
          ? activeDetailRecord.refundRecords
          : (activeDetailRecord.refundedAmount > 0 ? [{
              id: 'REF-001',
              refundAmount: activeDetailRecord.refundedAmount,
              refundTime: activeDetailRecord.paymentTime || activeDetailRecord.activationTime,
              remainingRefundable: remainingRefundable,
              refundType: activeDetailRecord.refundedAmount >= activeDetailRecord.paidAmount ? '全额退款' : '部分退款',
              refundMethod: '原路退款',
              remark: activeDetailRecord.refundReason || '订单退款',
            }] : []);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col p-6 space-y-4 text-xs overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-primary-500/10 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold">
                    <Package size={16} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">商品订单完整详情</h3>
                    <p className="text-[11px] text-slate-400">订单号：{activeDetailRecord.id}</p>
                  </div>
                </div>
                <button
                  onClick={() => setRecordDetailModalItem(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                {/* 订单基础信息 */}
                <div>
                  <div className="text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2 flex items-center gap-1.5">
                    <CreditCard size={14} className="text-primary-500" />
                    订单基本信息
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl font-mono text-[11px] leading-relaxed border border-slate-200/60 dark:border-zinc-800/60">
                    <div><span className="text-slate-400 dark:text-zinc-500">商品名称：</span><span className="font-sans font-semibold text-slate-800 dark:text-zinc-200">{activeDetailRecord.appName}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">商户名称：</span><span className="font-sans font-semibold text-slate-800 dark:text-zinc-200">{activeDetailRecord.merchantName}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">聚合商户号：</span><span className="text-slate-700 dark:text-zinc-300">{activeDetailRecord.merchantNo || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">机构商户号：</span><span className="text-slate-700 dark:text-zinc-300">{activeDetailRecord.institutionMerchantNo || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">商户法人：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.legalPerson || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">商户结算人：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.settlePerson || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">业务员姓名：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.salesmanName}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">业务员账号：</span><span className="text-slate-700 dark:text-zinc-300">{activeDetailRecord.salesmanPhone}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">所属分公司：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.branchName || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">运营中心：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.opsCenterName || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">所属团队：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.teamName || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">支付单号：</span><span className="text-slate-700 dark:text-zinc-300">{activeDetailRecord.payOrderNo || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">三方订单号：</span><span className="text-slate-700 dark:text-zinc-300">{activeDetailRecord.thirdPartyOrderNo || '—'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">支付渠道：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.payChannel || '国通'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">支付方式：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.payMethod || '微信'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">支付状态：</span><span className="font-sans text-emerald-600 dark:text-emerald-400 font-semibold">{activeDetailRecord.payStatus || '支付成功'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">开票状态：</span><span className="font-sans text-slate-700 dark:text-zinc-300">{activeDetailRecord.invoiceStatus || '未开票'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">支付时间：</span><span className="text-slate-700 dark:text-zinc-300">{activeDetailRecord.paymentTime || activeDetailRecord.activationTime}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">开通时间：</span><span className="text-slate-700 dark:text-zinc-300">{activeDetailRecord.activationTime}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">是否开通正式服务：</span><span className={`font-sans font-semibold ${activeDetailRecord.formalServiceOpened === true ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'}`}>{activeDetailRecord.formalServiceOpened === true ? '已开通' : '未开通'}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">商品售价：</span><span className="font-extrabold text-slate-900 dark:text-white">¥{activeDetailRecord.paidAmount.toFixed(2)}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">累计已退款：</span><span className="text-rose-600 dark:text-rose-400 font-extrabold">¥{(activeDetailRecord.refundedAmount || 0).toFixed(2)}</span></div>
                    <div><span className="text-slate-400 dark:text-zinc-500">剩余可退款：</span><span className="text-emerald-600 dark:text-emerald-400 font-extrabold">¥{remainingRefundable.toFixed(2)}</span></div>
                  </div>
                </div>

                {/* 退款数据记录模块 (仅在有退款记录时显示；无退款则隐藏) */}
                {hasRefund && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <RotateCcw size={14} className="text-rose-500" />
                        退款数据记录
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 font-medium">
                          {refundList.length > 1 ? `多次退款 (${refundList.length}笔记录)` : '全额/单次退款 (1笔记录)'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {activeDetailRecord.refundedAmount >= activeDetailRecord.paidAmount ? (
                          <span className="text-rose-600 dark:text-rose-400 font-semibold">该订单已完成全额退款</span>
                        ) : (
                          <span>已发生多次退款，当前剩余可退金额：<strong className="text-emerald-600 dark:text-emerald-400 font-mono">¥{remainingRefundable.toFixed(2)}</strong></span>
                        )}
                      </div>
                    </div>

                    <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-2xs">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-100/75 dark:bg-zinc-800/75 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-800">
                            <th className="px-3 py-2.5 whitespace-nowrap">退款流水号</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">退款金额</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">退款时间</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">剩余可退款金额</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">退款类型</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">退的方式</th>
                            <th className="px-3 py-2.5 min-w-[160px]">退款说明/原因</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 bg-white dark:bg-zinc-900">
                          {refundList.map((rf, idx) => (
                            <tr key={rf.id || idx} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors">
                              <td className="px-3 py-2.5 font-mono text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                                {rf.id || `REF-${idx + 1}`}
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap font-mono font-extrabold text-rose-600 dark:text-rose-400 text-xs">
                                ¥{rf.refundAmount.toFixed(2)}
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-300">
                                {rf.refundTime}
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                ¥{rf.remainingRefundable.toFixed(2)}
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                    rf.refundType === '全额退款'
                                      ? 'bg-rose-500/10 text-rose-600 border-rose-500/20 dark:bg-rose-500/20 dark:text-rose-400'
                                      : 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:bg-amber-500/20 dark:text-amber-400'
                                  }`}
                                >
                                  {rf.refundType}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                    rf.refundMethod === '原路退款'
                                      ? 'bg-blue-500/10 text-blue-600 border-blue-500/20 dark:bg-blue-500/20 dark:text-blue-400'
                                      : 'bg-purple-500/10 text-purple-600 border-purple-500/20 dark:bg-purple-500/20 dark:text-purple-400'
                                  }`}
                                >
                                  {rf.refundMethod}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-slate-600 dark:text-zinc-300 min-w-[160px] max-w-[280px] whitespace-normal break-words leading-relaxed">
                                {rf.remark || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-zinc-800 shrink-0">
                <button
                  onClick={() => setRecordDetailModalItem(null)}
                  className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl cursor-pointer shadow-sm transition-colors"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 5: 再次/多次退款申请 Modal (需求 3.5) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {refundApplyModalOpen && refundApplyRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert size={18} className="text-rose-500" />
                商品订单退款申请 ({refundApplyRecord.id})
              </h3>
              <button onClick={() => setRefundApplyModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-2 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">商户名称：</span>
                <span className="font-bold text-slate-900 dark:text-white">{refundApplyRecord.merchantName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">商品售价：</span>
                <span className="font-bold">¥{refundApplyRecord.paidAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">已退款金额：</span>
                <span className="font-bold text-rose-600">¥{(refundApplyRecord.refundedAmount || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-zinc-700">
                <span className="text-slate-700 dark:text-zinc-200 font-bold">最高可退款金额：</span>
                <span className="font-extrabold text-emerald-600 text-sm">
                  ¥{(refundApplyRecord.paidAmount - (refundApplyRecord.refundedAmount || 0)).toFixed(2)}
                </span>
              </div>
            </div>

            {refundApplyError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/80 text-xs rounded-xl flex items-center gap-2 font-semibold">
                <AlertCircle size={16} />
                {refundApplyError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  <span className="text-rose-500 mr-1">*</span>本次申请退款金额 (元)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={refundApplyAmountInput}
                  onChange={(e) => {
                    setRefundApplyAmountInput(e.target.value);
                    if (refundApplyError) setRefundApplyError('');
                  }}
                  placeholder="请输入退款金额"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono font-bold text-rose-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">退款类型</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRefundApplyType('full')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      refundApplyType === 'full' ? 'border-primary-500 bg-primary-50 text-primary-600' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    全额退款
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundApplyType('partial')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      refundApplyType === 'partial' ? 'border-primary-500 bg-primary-50 text-primary-600' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    部分退款
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">退款方式</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isOver180Days}
                    onClick={() => setRefundApplyMethod('online')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      refundApplyMethod === 'online'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-400'
                    } ${isOver180Days ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    线上退款 (原路退回)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundApplyMethod('offline')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      refundApplyMethod === 'offline'
                        ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400'
                        : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-400'
                    }`}
                  >
                    线下退款 (银行卡打款)
                  </button>
                </div>
                {isOver180Days && (
                  <div className="mt-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                    <AlertCircle size={12} />
                    该订单开通时间已超过 180 天，原路线上退款通道已关闭，须采用【线下退款】方式。
                  </div>
                )}
              </div>

              {refundApplyMethod === 'offline' && (
                <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-800 space-y-3 animate-in fade-in duration-150">
                  <div className="flex flex-wrap items-center justify-between gap-1 pb-1 border-b border-blue-200/60 dark:border-blue-800/60">
                    <div className="font-bold text-blue-900 dark:text-blue-300 text-xs flex items-center gap-1">
                      <CreditCard size={14} /> 线下退款打款银行卡账户信息
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-zinc-300 font-normal">
                      商户法人/结算人: <span className="font-bold text-blue-700 dark:text-blue-300 font-mono">{refundApplyRecord.settlePerson === refundApplyRecord.legalPerson || !refundApplyRecord.legalPerson ? (refundApplyRecord.settlePerson || refundApplyRecord.legalPerson || '—') : `${refundApplyRecord.legalPerson}（法人）/ ${refundApplyRecord.settlePerson}（结算人）`}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        <span className="text-rose-500 mr-0.5">*</span>开户银行
                      </label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => {
                          setBankName(e.target.value);
                          if (refundApplyError) setRefundApplyError('');
                        }}
                        placeholder="如：招商银行深圳分行"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        <span className="text-rose-500 mr-0.5">*</span>银行卡号
                      </label>
                      <input
                        type="text"
                        value={bankCardNo}
                        onChange={(e) => {
                          setBankCardNo(e.target.value);
                          if (refundApplyError) setRefundApplyError('');
                        }}
                        placeholder="请输入银行卡号"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        <span className="text-rose-500 mr-0.5">*</span>收款账户名
                      </label>
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => {
                          setAccountName(e.target.value);
                          if (refundApplyError) setRefundApplyError('');
                        }}
                        placeholder="开户户名"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        <span className="text-rose-500 mr-0.5">*</span>联系电话
                      </label>
                      <input
                        type="text"
                        value={contactPhone}
                        onChange={(e) => {
                          setContactPhone(e.target.value);
                          if (refundApplyError) setRefundApplyError('');
                        }}
                        placeholder="手机号码"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  <span className="text-rose-500 mr-1">*</span>退款申请原因说明
                </label>
                <textarea
                  rows={3}
                  value={refundApplyReason}
                  onChange={(e) => {
                    setRefundApplyReason(e.target.value);
                    if (refundApplyError) setRefundApplyError('');
                  }}
                  placeholder="详细说明本次退款申请原因..."
                  className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setRefundApplyModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold hover:bg-slate-200"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmRefundApply}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                提交退款申请
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: 前端用户效果预览 Modal */}
      {previewVisible && previewApp && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-lg h-full shadow-2xl overflow-y-auto p-6 space-y-5 border-l border-slate-200 dark:border-zinc-800 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">前端用户效果预览</h3>
              <button onClick={() => setPreviewVisible(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200 dark:border-zinc-700 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center font-bold text-xl">
                  <Package size={24} />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">{previewApp.name}</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span className="text-amber-500 font-bold">★ {previewApp.rating}</span>
                    <span>·</span>
                    <span>{previewApp.userCount} 商户开通</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200 dark:border-zinc-700 space-y-2">
                <h5 className="text-xs font-bold text-slate-900 dark:text-white">商品功能介绍</h5>
                <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">{previewApp.description}</p>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button onClick={() => setPreviewVisible(false)} className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold">
                关闭预览
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL / DRAWER: 新建 / 编辑商品 Drawer */}
      {drawerVisible && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-2xl h-full shadow-2xl overflow-y-auto p-6 space-y-6 border-l border-slate-200 dark:border-zinc-800 animate-in slide-in-from-right duration-200 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Package size={20} className="text-primary-500" />
                {editingApp ? '编辑商品档案' : '新建商品档案'}
              </h3>
              <button onClick={() => setDrawerVisible(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold flex items-center gap-2">
                <AlertCircle size={16} />
                {formError}
              </div>
            )}

            <div className="space-y-4">
              {/* 2.1 & 2.2 Section 0: 商品类型选择区 (置于最顶层第一区) */}
              <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs border-b pb-2 border-slate-200/60 flex items-center justify-between">
                  <span>商品类型选择</span>
                  <span className="text-[11px] text-slate-400 font-normal">支持多选组合类型</span>
                </h4>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => !isReadOnlyDrawer && toggleProductType('software')}
                    className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      selectedProductTypes.includes('software')
                        ? 'border-primary-500 bg-primary-50/80 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 font-bold shadow-xs'
                        : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                          selectedProductTypes.includes('software')
                            ? 'bg-primary-500 border-primary-500 text-white'
                            : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                        }`}
                      >
                        {selectedProductTypes.includes('software') && <Check size={12} strokeWidth={3} />}
                      </div>
                      <span className="text-xs">软件</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => !isReadOnlyDrawer && toggleProductType('hardware')}
                    className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      selectedProductTypes.includes('hardware')
                        ? 'border-primary-500 bg-primary-50/80 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 font-bold shadow-xs'
                        : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                          selectedProductTypes.includes('hardware')
                            ? 'bg-primary-500 border-primary-500 text-white'
                            : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                        }`}
                      >
                        {selectedProductTypes.includes('hardware') && <Check size={12} strokeWidth={3} />}
                      </div>
                      <span className="text-xs">硬件</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => !isReadOnlyDrawer && toggleProductType('payment_device')}
                    className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      selectedProductTypes.includes('payment_device')
                        ? 'border-primary-500 bg-primary-50/80 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 font-bold shadow-xs'
                        : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                          selectedProductTypes.includes('payment_device')
                            ? 'bg-primary-500 border-primary-500 text-white'
                            : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                        }`}
                      >
                        {selectedProductTypes.includes('payment_device') && <Check size={12} strokeWidth={3} />}
                      </div>
                      <span className="text-xs">收款设备</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* 2.2 Section 1: 1 基本信息 */}
              <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs border-b pb-2 border-slate-200/60">1 基本信息</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block font-semibold mb-1">
                      <span className="text-rose-500 mr-1">*</span>商品名称
                    </label>
                    <input
                      type="text"
                      value={formName}
                      disabled={isReadOnlyDrawer}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="如：慧徕店智能餐饮SaaS"
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block font-semibold mb-1">
                      <span className="text-rose-500 mr-1">*</span>副标题说明
                    </label>
                    <input
                      type="text"
                      value={formSubtitle}
                      disabled={isReadOnlyDrawer}
                      onChange={(e) => setFormSubtitle(e.target.value)}
                      placeholder="如：桌台管理/扫码点餐/业财一体化"
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="block font-semibold mb-1">
                      <span className="text-rose-500 mr-1">*</span>商品功能介绍
                    </label>
                    <textarea
                      rows={3}
                      value={formDescription}
                      disabled={isReadOnlyDrawer}
                      onChange={(e) => setFormDescription(e.target.value)}
                      placeholder="详细介绍商品的核心应用场景与核心优势..."
                      className="w-full p-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">初始开通商户数</label>
                    <input
                      type="number"
                      value={formUserCount}
                      disabled={isReadOnlyDrawer}
                      onChange={(e) => setFormUserCount(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">初始商品评分</label>
                    <input
                      type="number"
                      step="0.1"
                      max="5"
                      min="1"
                      value={formRating}
                      disabled={isReadOnlyDrawer}
                      onChange={(e) => setFormRating(parseFloat(e.target.value) || 4.5)}
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* 2.2 Section 2: 2 软件配置 (独立卡片列表，右上角删除按钮，下方单一添加按钮) */}
              {selectedProductTypes.includes('software') && (
                <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs border-b pb-2 border-slate-200/60">2 软件配置</h4>
                  
                  {/* 独立卡片列表 */}
                  <div className="space-y-3">
                    {servicesList.map((item, idx) => (
                      <div key={idx} className="relative p-3.5 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-700/80 shadow-2xs space-y-2.5">
                        {/* 卡片头部 & 右上角删除按钮 */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                          <span className="font-bold text-slate-700 dark:text-zinc-200 text-xs">软件服务卡片 #{idx + 1}</span>
                          {!isReadOnlyDrawer && (
                          <button
                            type="button"
                            onClick={() => setServicesList(servicesList.filter((_, i) => i !== idx))}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                            title="删除当条数据"
                          >
                            <X size={16} />
                          </button>
                          )}
                        </div>

                        {/* 卡片内部表单 (M3 风格选择框) */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">选择软件服务预设</label>
                            <M3Select
                              value={item.name}
                              onChange={(val) => {
                                const updated = [...servicesList];
                                const preset = SERVICE_PRESETS[val];
                                updated[idx] = {
                                  name: val,
                                  quantity: item.quantity,
                                  description: preset ? preset.name : val,
                                };
                                setServicesList(updated);
                              }}
                              disabled={isReadOnlyDrawer}
                              placeholder="选择软件服务预设"
                              options={Object.entries(SERVICE_PRESETS).map(([k, v]) => ({
                                value: k,
                                label: v.name,
                              }))}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">开通数量</label>
                            <input
                              type="number"
                              min="1"
                              disabled={isReadOnlyDrawer}
                              value={item.quantity}
                              onChange={(e) => {
                                const updated = [...servicesList];
                                updated[idx].quantity = parseInt(e.target.value) || 1;
                                setServicesList(updated);
                              }}
                              className="w-full p-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-mono font-bold text-center"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">配置说明</label>
                          <input
                            type="text"
                            disabled={isReadOnlyDrawer}
                            value={item.description}
                            onChange={(e) => {
                              const updated = [...servicesList];
                              updated[idx].description = e.target.value;
                              setServicesList(updated);
                            }}
                            placeholder="如：慧徕店智能餐饮SaaS系统"
                            className="w-full p-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 底部单一添加按钮 (添加新数据在最下方) */}
                  <button
                    type="button"
                    onClick={() => !isReadOnlyDrawer && setServicesList([...servicesList, { name: 'member_system', quantity: 1, description: '多鑫创联商户智能经营ERP' }])}
                    style={{ display: isReadOnlyDrawer ? 'none' : 'flex' }}
                    className="w-full py-2.5 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 border border-dashed border-slate-300 dark:border-zinc-700 text-primary-600 dark:text-primary-400 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus size={15} /> 添加软件配置
                  </button>
                </div>
              )}

              {/* 2.2 Section 3: 3 硬件配置 (独立卡片列表，右上角删除按钮，下方单一添加按钮) */}
              {selectedProductTypes.includes('hardware') && (
                <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs border-b pb-2 border-slate-200/60">3 硬件配置</h4>
                  
                  {/* 独立卡片列表 */}
                  <div className="space-y-3">
                    {hardwareList.map((item, idx) => (
                      <div key={idx} className="relative p-3.5 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-700/80 shadow-2xs space-y-2.5">
                        {/* 卡片头部 & 右上角删除按钮 */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                          <span className="font-bold text-slate-700 dark:text-zinc-200 text-xs">硬件设备卡片 #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setHardwareList(hardwareList.filter((_, i) => i !== idx))}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                            title="删除当条数据"
                          >
                            <X size={16} />
                          </button>
                        </div>

                        {/* 卡片内部表单 (M3 风格选择框) */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">选择硬件设备预设</label>
                            <M3Select
                              value={item.name}
                              onChange={(val) => {
                                const updated = [...hardwareList];
                                const preset = HARDWARE_PRESETS[val];
                                updated[idx] = {
                                  name: val,
                                  quantity: item.quantity,
                                  description: preset ? preset.name : val,
                                };
                                setHardwareList(updated);
                              }}
                              disabled={isReadOnlyDrawer}
                              placeholder="选择硬件设备预设"
                              options={Object.entries(HARDWARE_PRESETS).map(([k, v]) => ({
                                value: k,
                                label: v.name,
                              }))}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">台数</label>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => {
                                const updated = [...hardwareList];
                                updated[idx].quantity = parseInt(e.target.value) || 1;
                                setHardwareList(updated);
                              }}
                              className="w-full p-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-mono font-bold text-center"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">配置说明</label>
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => {
                              const updated = [...hardwareList];
                              updated[idx].description = e.target.value;
                              setHardwareList(updated);
                            }}
                            placeholder="如：无线热敏云打印机"
                            className="w-full p-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 底部单一添加按钮 */}
                  <button
                    type="button"
                    onClick={() => !isReadOnlyDrawer && setHardwareList([...hardwareList, { name: 'handheld_pos', quantity: 1, description: 'AI 智能蓝牙枪型扫码器' }])}
                    style={{ display: isReadOnlyDrawer ? 'none' : 'flex' }}
                    className="w-full py-2.5 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 border border-dashed border-slate-300 dark:border-zinc-700 text-primary-600 dark:text-primary-400 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus size={15} /> 添加硬件配置
                  </button>
                </div>
              )}

              {/* 2.2 Section 4: 4 收款设备配置 (独立卡片列表，右上角删除按钮，下方单一添加按钮) */}
              {selectedProductTypes.includes('payment_device') && (
                <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs border-b pb-2 border-slate-200/60">4 收款设备配置</h4>
                  
                  {/* 独立卡片列表 */}
                  <div className="space-y-3">
                    {deviceConfigList.map((item, idx) => (
                      <div key={idx} className="relative p-3.5 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-700/80 shadow-2xs space-y-2.5">
                        {/* 卡片头部 & 右上角删除按钮 */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                          <span className="font-bold text-slate-700 dark:text-zinc-200 text-xs">收款设备卡片 #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setDeviceConfigList(deviceConfigList.filter((_, i) => i !== idx))}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                            title="删除当条数据"
                          >
                            <X size={16} />
                          </button>
                        </div>

                        {/* 卡片内部表单 (M3 风格选择框) */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">选择收款设备预设</label>
                            <M3Select
                              value={item.name}
                              onChange={(val) => {
                                const updated = [...deviceConfigList];
                                const preset = DEVICE_PRESETS[val];
                                updated[idx] = {
                                  name: val,
                                  quantity: item.quantity,
                                  description: preset ? preset.name : val,
                                };
                                setDeviceConfigList(updated);
                              }}
                              disabled={isReadOnlyDrawer}
                              placeholder="选择收款设备预设"
                              options={Object.entries(DEVICE_PRESETS).map(([k, v]) => ({
                                value: k,
                                label: v.name,
                              }))}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">台数</label>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => {
                                const updated = [...deviceConfigList];
                                updated[idx].quantity = parseInt(e.target.value) || 1;
                                setDeviceConfigList(updated);
                              }}
                              className="w-full p-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-mono font-bold text-center"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">配置说明</label>
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => {
                              const updated = [...deviceConfigList];
                              updated[idx].description = e.target.value;
                              setDeviceConfigList(updated);
                            }}
                            placeholder="如：碰一下云音箱 Pro"
                            className="w-full p-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 底部单一添加按钮 */}
                  <button
                    type="button"
                    onClick={() => !isReadOnlyDrawer && setDeviceConfigList([...deviceConfigList, { name: 'speaker_hzr', quantity: 1, description: '华智融 4G 云音响' }])}
                    style={{ display: isReadOnlyDrawer ? 'none' : 'flex' }}
                    className="w-full py-2.5 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 border border-dashed border-slate-300 dark:border-zinc-700 text-primary-600 dark:text-primary-400 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus size={15} /> 添加收款设备配置
                  </button>
                </div>
              )}

              {/* 2.2 Section 5: 5 价格配置 */}
              <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs border-b pb-2 border-slate-200/60">5 价格配置</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">
                      <span className="text-rose-500 mr-1">*</span>商品销售价格 (元)
                    </label>
                    <input
                      type="number"
                      value={packageTotal}
                      disabled={isReadOnlyDrawer}
                      onChange={(e) => setPackageTotal(parseFloat(e.target.value) || 0)}
                      placeholder="输入商品售价"
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono font-bold text-rose-600 outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      <span className="text-rose-500 mr-1">*</span>团队收益金额 (元)
                    </label>
                    <input
                      type="number"
                      value={formTeamProfitAmount}
                      disabled={isReadOnlyDrawer}
                      onChange={(e) => setFormTeamProfitAmount(parseFloat(e.target.value) || 0)}
                      placeholder="输入团队收益"
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono font-bold text-emerald-600 outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="block font-semibold mb-1">价格说明/优惠倾斜备注</label>
                    <input
                      type="text"
                      value={formPriceNote}
                      disabled={isReadOnlyDrawer}
                      onChange={(e) => setFormPriceNote(e.target.value)}
                      placeholder="如：首年免费送高频硬件礼包"
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setDrawerVisible(false)}
                className="px-5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold hover:bg-slate-200 cursor-pointer"
              >
                {isReadOnlyDrawer ? '关闭' : '取消'}
              </button>
              {!isReadOnlyDrawer && (
                <button
                  type="button"
                  onClick={handleSaveApp}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  保存商品档案
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL / POPUP: 短信验证码确认 Modal */}
      {smsModalState.open && smsModalState.app && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert size={18} className="text-amber-500" />
                敏感操作安全身份验证
              </h3>
              <button
                onClick={() => setSmsModalState({ open: false, action: 'delete', app: null })}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-300 leading-relaxed font-semibold">
              确认对商品【{smsModalState.app.name}】执行【
              {smsModalState.action === 'delete'
                ? '彻底删除'
                : smsModalState.action === 'online'
                ? '发布上架'
                : '下架归档'}
              】操作？敏感操作需手机短信验证码授权确认。
            </div>

            {smsError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 font-semibold rounded-xl flex items-center gap-1.5">
                <AlertCircle size={15} />
                {smsError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-zinc-300">验证手机号</label>
                <input
                  type="text"
                  readOnly
                  value="138****8000"
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 border rounded-xl font-mono text-slate-500 font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-zinc-300">
                  <span className="text-rose-500 mr-1">*</span>短信验证码 (测试代码：123456)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={smsCodeInput}
                    onChange={(e) => {
                      setSmsCodeInput(e.target.value);
                      if (smsError) setSmsError('');
                    }}
                    placeholder="请输入6位验证码"
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border rounded-xl font-mono font-bold outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    type="button"
                    onClick={handleSendSmsCode}
                    disabled={smsCountdown > 0}
                    className={`px-3 py-2 rounded-xl font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      smsCountdown > 0
                        ? 'bg-slate-100 text-slate-400 dark:bg-zinc-800'
                        : 'bg-primary-500 hover:bg-primary-600 text-white shadow-xs'
                    }`}
                  >
                    {smsCountdown > 0 ? `${smsCountdown}s 后重发` : '获取验证码'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setSmsModalState({ open: false, action: 'delete', app: null })}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmSmsAction}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold shadow-xs cursor-pointer"
              >
                验证并确认执行
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
