import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { usePermission } from '../../hooks/usePermission';
import { BankPolicyItem, TieredAssessment } from '../../types/bankActivity';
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
  CreditCard,
  Edit3,
  Send,
  Zap,
  ShieldCheck,
  Info,
  Check,
  ChevronDown,
} from 'lucide-react';

// 1. 系统统一支持的支付通道（已去除微信、支付宝、云闪付）
const CHANNEL_OPTIONS = [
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
];

// 6. 活动状态/标签可选项
const STATUS_OPTIONS = [
  { value: '进行中', label: '进行中' },
  { value: '未开始', label: '未开始' },
  { value: '已暂停', label: '已暂停' },
  { value: '已结束', label: '已结束' },
];

// 3. 中国省份-地级市二级结构数据源 (支持选择省份时选择全部城市)
const PROVINCE_CITY_DATA = [
  {
    province: '河南省',
    cities: ['郑州市', '洛阳市', '开封市', '新乡市', '焦作市', '许昌市', '安阳市', '平顶山市', '南阳市', '商丘市', '信阳市', '周口市', '驻马店市', '鹤壁市', '濮阳市', '三门峡市', '漯河市', '济源市'],
  },
  {
    province: '湖北省',
    cities: ['武汉市', '黄石市', '十堰市', '宜昌市', '襄阳市', '鄂州市', '荆门市', '孝感市', '荆州市', '黄冈市', '咸宁市', '随州市', '恩施土家族苗族自治州'],
  },
  {
    province: '广东省',
    cities: ['广州市', '深圳市', '珠海市', '汕头市', '佛山市', '韶关市', '湛江市', '肇庆市', '江门市', '茂名市', '惠州市', '梅州市', '汕尾市', '河源市', '阳江市', '清远市', '东莞市', '中山市', '潮州市', '揭阳市', '云浮市'],
  },
  {
    province: '北京市',
    cities: ['北京市'],
  },
  {
    province: '上海市',
    cities: ['上海市'],
  },
  {
    province: '天津市',
    cities: ['天津市'],
  },
  {
    province: '重庆市',
    cities: ['重庆市'],
  },
  {
    province: '四川省',
    cities: ['成都市', '绵阳市', '自贡市', '攀枝花市', '泸州市', '德阳市', '广元市', '遂宁市', '内江市', '乐山市', '南充市', '眉山市', '宜宾市', '广安市', '达州市', '雅安市', '巴中市', '资阳市'],
  },
  {
    province: '浙江省',
    cities: ['杭州市', '宁波市', '温州市', '嘉兴市', '湖州市', '绍兴市', '金华市', '衢州市', '舟山市', '台州市', '丽水市'],
  },
  {
    province: '江苏省',
    cities: ['南京市', '无锡市', '徐州市', '常州市', '苏州市', '南通市', '连云港市', '淮安市', '盐城市', '扬州市', '镇江市', '泰州市', '宿迁市'],
  },
  {
    province: '陕西省',
    cities: ['西安市', '铜川市', '宝鸡市', '咸阳市', '渭南市', '延安市', '汉中市', '榆林市', '安康市', '商洛市'],
  },
  {
    province: '山东省',
    cities: ['济南市', '青岛市', '淄博市', '枣庄市', '东营市', '烟台市', '潍坊市', '济宁市', '泰安市', '威海市', '日照市', '临沂市', '德州市', '聊城市', '滨州市', '菏泽市'],
  },
  {
    province: '湖南省',
    cities: ['长沙市', '株洲市', '湘潭市', '衡阳市', '邵阳市', '岳阳市', '常德市', '张家界市', '益阳市', '郴州市', '永州市', '怀化市', '娄底市', '湘西土家族苗族自治州'],
  },
  {
    province: '福建省',
    cities: ['福州市', '厦门市', '莆田市', '三明市', '泉州市', '漳州市', '南平市', '龙岩市', '宁德市'],
  },
  {
    province: '安徽省',
    cities: ['合肥市', '芜湖市', '蚌埠市', '淮南市', '马鞍山市', '淮北市', '铜陵市', '安庆市', '黄山市', '滁州市', '阜阳市', '宿州市', '六安市', '亳州市', '池州市', '宣城市'],
  },
  {
    province: '河北省',
    cities: ['石家庄市', '唐山市', '秦皇岛市', '邯郸市', '邢台市', '保定市', '张家口市', '承德市', '沧州市', '廊坊市', '衡水市'],
  },
  {
    province: '辽宁省',
    cities: ['沈阳市', '大连市', '鞍山市', '抚顺市', '本溪市', '丹东市', '锦州市', '营口市', '阜新市', '辽阳市', '盘锦市', '铁岭市', '朝阳市', '葫芦岛市'],
  },
  {
    province: '江西省',
    cities: ['南昌市', '景德镇市', '萍乡市', '九江市', '新余市', '鹰潭市', '赣州市', '吉安市', '宜春市', '抚州市', '上饶市'],
  },
  {
    province: '广西壮族自治区',
    cities: ['南宁市', '柳州市', '桂林市', '梧州市', '北海市', '防城港市', '钦州市', '贵港市', '玉林市', '百色市', '贺州市', '河池市', '来宾市', '崇左市'],
  },
  {
    province: '云南省',
    cities: ['昆明市', '曲靖市', '玉溪市', '保山市', '昭通市', '丽江市', '普洱市', '临沧市', '大理白族自治州'],
  },
  {
    province: '贵州省',
    cities: ['贵阳市', '六盘水市', '遵义市', '安顺市', '毕节市', '铜仁市', '黔西南布依族苗族自治州', '黔东南苗族侗族自治州', '黔南布依族苗族自治州'],
  },
  {
    province: '黑龙江省',
    cities: ['哈尔滨市', '齐齐哈尔市', '鸡西市', '鹤岗市', '双鸭山市', '大庆市', '伊春市', '佳木斯市', '七台河市', '牡丹江市', '黑河市', '绥化市', '大兴安岭地区'],
  },
  {
    province: '吉林省',
    cities: ['长春市', '吉林市', '四平市', '辽源市', '通化市', '白山市', '松原市', '白城市', '延边朝鲜族自治州'],
  },
  {
    province: '山西省',
    cities: ['太原市', '大同市', '阳泉市', '长治市', '晋城市', '朔州市', '晋中市', '运城市', '忻州市', '临汾市', '吕梁市'],
  },
  {
    province: '内蒙古自治区',
    cities: ['呼和浩特市', '包头市', '乌海市', '赤峰市', '通辽市', '鄂尔多斯市', '呼伦贝尔市', '巴彦淖尔市', '乌兰察布市'],
  },
  {
    province: '新疆维吾尔自治区',
    cities: ['乌鲁木齐市', '克拉玛依市', '吐鲁番市', '哈密市', '昌吉回族自治州', '博尔塔拉蒙古自治州', '巴音郭楞蒙古自治州', '阿克苏地区', '喀什地区', '和田地区', '伊犁哈萨克自治州'],
  },
  {
    province: '甘肃省',
    cities: ['兰州市', '嘉峪关市', '金昌市', '白银市', '天水市', '武威市', '张掖市', '平凉市', '酒泉市', '庆阳市', '定西市', '陇南市', '临夏回族自治州', '甘南藏族自治州'],
  },
  {
    province: '海南省',
    cities: ['海口市', '三亚市', '三沙市', '儋州市'],
  },
  {
    province: '宁夏回族自治区',
    cities: ['银川市', '石嘴山市', '吴忠市', '固原市', '中卫市'],
  },
  {
    province: '青海省',
    cities: ['西宁市', '海东市', '海北藏族自治州', '黄南藏族自治州', '海南藏族自治州', '果洛藏族自治州', '玉树藏族自治州', '海西蒙古族藏族自治州'],
  },
  {
    province: '西藏自治区',
    cities: ['拉萨市', '日喀则市', '昌都市', '林芝市', '山南市', '那曲市', '阿里地区'],
  },
];

// 合作银行选项
const BANK_OPTIONS = [
  '招商银行',
  '中国工商银行',
  '中原银行',
  '中信银行',
  '中国建设银行',
  '中国农业银行',
  '交通银行',
  '中国银行',
  '兴业银行',
  '浦发银行',
  '民生银行',
  '光大银行',
  '平安银行',
  '广发银行',
  '华夏银行',
  '北京银行',
  '上海银行',
  '浙商银行',
  '江苏银行',
  '成都农商行',
];

// ─── MD3 单选下拉组件 ───
interface SingleSelectOption {
  value: string;
  label: string;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
}

interface MD3SingleSelectProps {
  options: SingleSelectOption[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  searchable?: boolean;
  prefixIcon?: React.ReactNode;
}

function MD3SingleSelect({
  options,
  value,
  onChange,
  placeholder = '请选择',
  searchable = false,
  prefixIcon,
}: MD3SingleSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen, searchable]);

  const filteredOptions = useMemo(() => {
    if (!searchQuery) return options;
    const q = searchQuery.toLowerCase();
    return options.filter(
      (o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)
    );
  }, [options, searchQuery]);

  const selectedOpt = options.find((o) => o.value === value);

  return (
    <div className="relative text-xs" ref={containerRef}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between w-full border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-zinc-800 cursor-pointer transition-all hover:border-primary-400 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 ${
          isOpen ? 'ring-2 ring-primary-500/20 border-primary-500' : ''
        }`}
      >
        <div className="flex items-center gap-2 flex-1 overflow-hidden pr-2">
          {prefixIcon && <span className="text-slate-400 shrink-0">{prefixIcon}</span>}
          {selectedOpt ? (
            <div className="flex items-center gap-2 truncate">
              {selectedOpt.badge || selectedOpt.icon}
              <span className="font-semibold text-slate-800 dark:text-zinc-200">
                {selectedOpt.label}
              </span>
            </div>
          ) : (
            <span className="text-slate-400 dark:text-zinc-500">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 text-slate-400 dark:text-zinc-500 shrink-0">
          {value && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-0.5 hover:text-slate-600 dark:hover:text-zinc-300 cursor-pointer rounded"
              title="清空"
            >
              <X size={13} />
            </button>
          )}
          <ChevronDown
            size={14}
            className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-primary-500' : ''}`}
          />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-[80] w-full mt-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {searchable && (
            <div className="p-2 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/40">
              <div className="flex items-center bg-white dark:bg-zinc-800 rounded-xl px-2.5 py-1 border border-slate-200/80 dark:border-zinc-700">
                <Search size={13} className="text-slate-400 mr-1.5 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="输入关键字搜索..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent text-xs outline-none text-slate-700 dark:text-zinc-200 placeholder-slate-400"
                  onClick={(e) => e.stopPropagation()}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchQuery('');
                    }}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <div
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-colors text-xs ${
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-bold'
                        : 'hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {opt.badge || opt.icon}
                      <span>{opt.label}</span>
                    </div>
                    {isSelected && <Check size={14} className="text-primary-600 shrink-0" />}
                  </div>
                );
              })
            ) : (
              <div className="px-3 py-4 text-center text-slate-400 dark:text-zinc-500 text-xs italic">
                未找到匹配项
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── 浮动悬浮卡片数据接口 ───
interface FloatingPopoverData {
  type: 'subsidyType' | 'subsidyMode' | 'cities';
  title: string;
  icon: React.ReactNode;
  content: React.ReactNode;
  rect: DOMRect;
}

export default function BankPoliciesPage() {
  const PAGE_PATH = '/bank-activity/policies';
  const { policies, tags, deletePolicy, addPolicy, updatePolicy } = useBankActivityStore();
  const { hasButton, formatFieldValue, currentUser, currentUserAccount } = usePermission();

  // ─── 4. 从活动标签菜单的数据中提取可选活动标签（不可自行添加） ───
  const availableActivityTags = useMemo(() => {
    return tags.map((t) => t.tagName);
  }, [tags]);

  // ─── 筛选区域状态 ───
  const [activityNameFilter, setActivityNameFilter] = useState('');
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [updateTimeRange, setUpdateTimeRange] = useState<[string, string]>(['', '']);

  // ─── 3. 两级城市选择弹窗控制 ───
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);
  const [cityPickerTarget, setCityPickerTarget] = useState<'filter' | 'form'>('filter');
  const [activeProvinceTab, setActiveProvinceTab] = useState<string>(PROVINCE_CITY_DATA[0].province);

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

  // ─── 浮动悬浮卡片管理（Fixed 定位，彻底避免触发滚动条，且移入卡片不消失） ───
  const [floatingPopover, setFloatingPopover] = useState<FloatingPopoverData | null>(null);
  const popoverTimerRef = useRef<any>(null);

  const handleOpenPopover = (
    e: React.MouseEvent<HTMLElement>,
    type: 'subsidyType' | 'subsidyMode' | 'cities',
    title: string,
    icon: React.ReactNode,
    content: React.ReactNode
  ) => {
    if (popoverTimerRef.current) {
      clearTimeout(popoverTimerRef.current);
      popoverTimerRef.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setFloatingPopover({ type, title, icon, content, rect });
  };

  const handleClosePopover = () => {
    if (popoverTimerRef.current) clearTimeout(popoverTimerRef.current);
    popoverTimerRef.current = setTimeout(() => {
      setFloatingPopover(null);
    }, 200);
  };

  const handlePopoverMouseEnter = () => {
    if (popoverTimerRef.current) {
      clearTimeout(popoverTimerRef.current);
      popoverTimerRef.current = null;
    }
  };

  const handlePopoverMouseLeave = () => {
    handleClosePopover();
  };

  // ─── 2. 右侧推详情抽屉状态 (截图 1) ───
  const [previewDrawerPolicy, setPreviewDrawerPolicy] = useState<BankPolicyItem | null>(null);

  // ─── 2 & 3. 右侧推新增/编辑抽屉状态 ───
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [editTargetId, setEditTargetId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<BankPolicyItem>>({
    activityName: '',
    bank: '',
    institution: '',
    city: '',
    cities: [],
    channel: '',
    channels: [],
    status: '未开始' as any,
    tags: [],
    introduction: '',
    validityPeriod: '',
    effectiveTimeDesc: '',
    subsidyType: '',
    subsidyRateMethod: '',
    subsidyCycle: '',
    newCustomerPolicy: '',
    tieredAssessments: [],
    policyNotes: '',
    registrationNotes: '',
    configProcess: '',
    remarks: '',
  });

  // 解析表单当前起止日期
  const [formStartDate, formEndDate] = useMemo(() => {
    if (editForm.dateRange && editForm.dateRange.length === 2 && (editForm.dateRange[0] || editForm.dateRange[1])) {
      return [editForm.dateRange[0] || '', editForm.dateRange[1] || ''];
    }
    if (editForm.validityPeriod) {
      const matches = editForm.validityPeriod.match(/\d{4}-\d{2}-\d{2}/g);
      if (matches && matches.length >= 2) {
        return [matches[0], matches[1]];
      } else if (matches && matches.length === 1) {
        return [matches[0], ''];
      }
    }
    return ['', ''];
  }, [editForm.validityPeriod, editForm.dateRange]);

  // 2. 打开新增抽屉（默认内容全为空，每个字段自己填写）
  const handleOpenCreateDrawer = () => {
    setEditTargetId(null);
    setEditForm({
      activityName: '',
      bank: '',
      institution: '',
      city: '',
      cities: [],
      channel: '',
      channels: [],
      status: '未开始' as any,
      tags: [],
      introduction: '',
      validityPeriod: '',
      dateRange: ['', ''],
      effectiveTimeDesc: '',
      subsidyType: '',
      subsidyRateMethod: '',
      subsidyCycle: '',
      newCustomerPolicy: '',
      tieredAssessments: [],
      policyNotes: '',
      registrationNotes: '',
      configProcess: '',
      remarks: '',
    });
    setEditDrawerOpen(true);
  };

  // 打开编辑抽屉
  const handleOpenEditDrawer = (policy: BankPolicyItem) => {
    setEditTargetId(policy.id);
    const parsedCities = policy.cities || (policy.city ? policy.city.split(/[,，、 ]+/).filter(Boolean) : []);
    const parsedChannels = policy.channels || (policy.channel ? policy.channel.split(/[,，、 ]+/).filter(Boolean) : []);
    const dateMatches = (policy.validityPeriod || '').match(/\d{4}-\d{2}-\d{2}/g);
    const parsedStartDate = policy.dateRange?.[0] || (dateMatches && dateMatches[0]) || '';
    const parsedEndDate = policy.dateRange?.[1] || (dateMatches && dateMatches[1]) || '';

    setEditForm({
      activityName: policy.activityName || '',
      bank: policy.bank || policy.institution || '',
      institution: policy.institution || policy.bank || '',
      city: parsedCities.join('、'),
      cities: parsedCities,
      channel: parsedChannels.join('、'),
      channels: parsedChannels,
      status: (policy.status || '未开始') as any,
      tags: policy.tags || (policy.bankActivityTag ? [policy.bankActivityTag] : []),
      introduction: policy.introduction || '',
      dateRange: [parsedStartDate, parsedEndDate],
      validityPeriod: policy.validityPeriod || (parsedStartDate && parsedEndDate ? `${parsedStartDate} 至 ${parsedEndDate}` : ''),
      effectiveTimeDesc: policy.effectiveTimeDesc || '',
      subsidyType: policy.subsidyType || '',
      subsidyRateMethod: policy.subsidyRateMethod || '',
      subsidyCycle: policy.subsidyCycle || '',
      newCustomerPolicy: policy.newCustomerPolicy || '',
      tieredAssessments: policy.tieredAssessments || [],
      policyNotes: policy.policyNotes || '',
      registrationNotes: policy.registrationNotes || '',
      configProcess: policy.configProcess || '',
      remarks: policy.remarks || '',
    });
    setEditDrawerOpen(true);
  };

  // 2. 提交抽屉表单（保存改为提交）
  const handleSubmitDrawerForm = () => {
    if (!editForm.activityName?.trim()) {
      showToast('活动名称为必填项！', 'error');
      return;
    }
    if (!editForm.bank?.trim()) {
      showToast('合作银行为必填项！', 'error');
      return;
    }

    const payload: Partial<BankPolicyItem> = {
      ...editForm,
      bank: editForm.bank.trim(),
      institution: editForm.bank.trim(),
      city: (editForm.cities || []).join('、'),
      channel: (editForm.channels || []).join('、'),
      operator: currentUserAccount || 'admin',
    };

    if (editTargetId) {
      updatePolicy(editTargetId, payload);
      showToast(`已成功提交修改【${editForm.activityName}】！`, 'success');
      if (previewDrawerPolicy && previewDrawerPolicy.id === editTargetId) {
        setPreviewDrawerPolicy({
          ...previewDrawerPolicy,
          ...payload,
        } as BankPolicyItem);
      }
    } else {
      addPolicy(payload);
      showToast(`已成功提交新增银行政策【${editForm.activityName}】！`, 'success');
    }

    setEditDrawerOpen(false);
  };

  // 阶梯考核增删
  const handleAddTierRow = () => {
    const nextList = [...(editForm.tieredAssessments || [])];
    nextList.push({
      assessment: '',
      limit: '',
    });
    setEditForm({ ...editForm, tieredAssessments: nextList });
  };

  const handleRemoveTierRow = (idx: number) => {
    const nextList = [...(editForm.tieredAssessments || [])];
    nextList.splice(idx, 1);
    setEditForm({ ...editForm, tieredAssessments: nextList });
  };

  const handleTierFieldChange = (idx: number, field: keyof TieredAssessment, val: string) => {
    const nextList = [...(editForm.tieredAssessments || [])];
    nextList[idx] = { ...nextList[idx], [field]: val };
    setEditForm({ ...editForm, tieredAssessments: nextList });
  };

  // 3. 城市选择器逻辑（两级筛选，支持全选该省全部城市）
  const handleToggleCitySelection = (cityName: string, target: 'filter' | 'form') => {
    if (target === 'filter') {
      setSelectedCities((prev) =>
        prev.includes(cityName) ? prev.filter((c) => c !== cityName) : [...prev, cityName]
      );
    } else {
      const prev = editForm.cities || [];
      const updated = prev.includes(cityName) ? prev.filter((c) => c !== cityName) : [...prev, cityName];
      setEditForm({ ...editForm, cities: updated, city: updated.join('、') });
    }
  };

  const handleToggleAllProvinceCities = (provinceName: string, target: 'filter' | 'form') => {
    const provData = PROVINCE_CITY_DATA.find((p) => p.province === provinceName);
    if (!provData) return;

    const allProvCities = provData.cities;
    if (target === 'filter') {
      const hasAll = allProvCities.every((c) => selectedCities.includes(c));
      if (hasAll) {
        setSelectedCities((prev) => prev.filter((c) => !allProvCities.includes(c)));
      } else {
        setSelectedCities((prev) => Array.from(new Set([...prev, ...allProvCities])));
      }
    } else {
      const current = editForm.cities || [];
      const hasAll = allProvCities.every((c) => current.includes(c));
      const updated = hasAll
        ? current.filter((c) => !allProvCities.includes(c))
        : Array.from(new Set([...current, ...allProvCities]));
      setEditForm({ ...editForm, cities: updated, city: updated.join('、') });
    }
  };

  // ─── 多维筛选数据 ───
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

      // 2. 支付通道 (多选)
      if (selectedChannels.length > 0) {
        const policyChannels = p.channels || (p.channel ? p.channel.split(/[,，、 ]+/).filter(Boolean) : []);
        const channelStr = `${p.channel || ''} ${(p.channels || []).join(' ')}`;
        const matchesChannel = selectedChannels.some(
          (c) => channelStr.includes(c) || policyChannels.some((pc) => pc.includes(c) || c.includes(pc))
        );
        if (!matchesChannel) {
          return false;
        }
      }

      // 3. 城市 (两级筛选，多选)
      if (selectedCities.length > 0) {
        const policyCities = p.cities || (p.city ? p.city.split(/[,，、 ]+/).filter(Boolean) : []);
        const cityStr = `${p.city || ''} ${(p.cities || []).join(' ')}`;
        const matchesCity = selectedCities.some(
          (c) => cityStr.includes(c) || policyCities.some((pc) => pc.includes(c) || c.includes(pc))
        );
        if (!matchesCity) {
          return false;
        }
      }

      // 4. 更新时间
      if (updateTimeRange[0] && p.updateTime < updateTimeRange[0]) {
        return false;
      }
      if (updateTimeRange[1] && p.updateTime > `${updateTimeRange[1]} 23:59:59`) {
        return false;
      }

      return true;
    });
  }, [policies, activityNameFilter, selectedChannels, selectedCities, updateTimeRange]);

  const paginatedPolicies = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPolicies.slice(start, start + pageSize);
  }, [filteredPolicies, currentPage, pageSize]);

  // 重置筛选
  const handleResetFilters = () => {
    setActivityNameFilter('');
    setSelectedChannels([]);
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

  // 下载导入模板（严格按照指定 18 个表头字段生成模板）
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        '省份': '河南省',
        '城市': '郑州市，洛阳市，开封市',
        '通道': '国通，易生',
        '银行': '招商银行',
        '银行活动标签': '新客立减',
        '手续费补贴周期': '日结T+1自动划扣打款',
        '补贴费率及方式': '单笔交易全额补贴0.38%手续费，平台与银行按6:4自动划转至商户结算卡',
        '补贴类型': '单笔消费满100元随机立减20-50元叠加信用卡刷卡返现',
        '新客活动政策': '首次绑定招行信用卡并完成首单消费的商户，享新客户开户额外补贴 200 元现金券',
        '商户月日均阶梯考核(多个使用‘，’拼接)': '商户月日均交易额 ≥ 1 万元，商户月日均交易额 ≥ 5 万元，商户月日均交易额 ≥ 20 万元',
        '补贴额度上限(多个使用‘，’拼接)': '1,500 元 / 月，6,000 元 / 月，30,000 元 / 月',
        '活动生效参考时间（以运维通知时间为准）': '审核通过后 24 小时内实时生效',
        '政策注意事项': '1. 仅限真实实体经营商户申请；2. 同一商户号不可与工行立减活动同时享受；3. 严禁虚假刷单行为。',
        '报活动注意事项': '提交申请前请确认商户营业执照在有效期内，并提供门头照与前台聚合码照。',
        '活动配置流程及注意事项': '商户进件成功 -> 渠道侧开启招商优惠通道 -> 后台校验商户日均交易量 -> 每日凌晨自动核销补贴',
        '活动开始时间(yyyy-MM-dd)': '2026-06-01',
        '活动结束时间(yyyy-MM-dd)': '2026-08-31',
        '备注': '重点大客户专属政策，由招商银行信用卡中心联合营销资金池支持。',
      },
      {
        '省份': '湖北省',
        '城市': '武汉市，黄石市，襄阳市',
        '通道': '银盛，乐刷',
        '银行': '中国工商银行',
        '银行活动标签': '新客立减',
        '手续费补贴周期': '实时立减结算',
        '补贴费率及方式': '全额补贴手续费，交易发生后实时扣减',
        '补贴类型': '用户使用工行借记卡扫码支付单笔订单满10元即随机立减，最高立减99元',
        '新客活动政策': '新入网商户享首月0费率优惠，单月最高补贴1000元',
        '商户月日均阶梯考核(多个使用‘，’拼接)': '商户月日均交易额 ≥ 1 万元，商户月日均交易额 ≥ 5 万元',
        '补贴额度上限(多个使用‘，’拼接)': '1,000 元 / 月，5,000 元 / 月',
        '活动生效参考时间（以运维通知时间为准）': '实时生效',
        '政策注意事项': '仅支持工行借记卡支付交易。',
        '报活动注意事项': '需上传门头照和营业执照。',
        '活动配置流程及注意事项': '自动核销清算',
        '活动开始时间(yyyy-MM-dd)': '2026-05-01',
        '活动结束时间(yyyy-MM-dd)': '2026-10-31',
        '备注': '工行总行信用卡中心联合开展。',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '银行政策导入模板');
    XLSX.writeFile(wb, '银行政策导入模板.xlsx');
    showToast('已成功下载「银行政策导入模板.xlsx」！', 'success');
  };

  // 导入 Excel 政策（全面兼容指定表头并对齐现有页面新增政策全量参数）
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
        rows.forEach((r) => {
          const bank = String(r['银行'] || r['合作银行'] || '').trim();
          const bankTag = String(r['银行活动标签'] || r['活动标签'] || '').trim();
          const actName = String(
            r['活动名称'] ||
            r['政策名称'] ||
            (bank && bankTag ? `${bank}${bankTag}营销政策` : bank ? `${bank}收单优惠政策` : '')
          ).trim();

          if (!actName && !bank) return;

          const province = String(r['省份'] || '').trim();
          const citiesStr = String(r['城市'] || r['覆盖城市'] || '').trim();
          const citiesArr = citiesStr
            .split(/[,，、 ]+/)
            .map((s) => s.trim())
            .filter(Boolean);

          const channelStr = String(r['通道'] || r['支付通道'] || '国通').trim();
          const channelsArr = channelStr
            .split(/[,，、 ]+/)
            .map((s) => s.trim())
            .filter(Boolean);

          const tagsArr = bankTag
            ? bankTag.split(/[,，、 ]+/).map((s) => s.trim()).filter(Boolean)
            : ['新客立减'];

          const startDate = String(r['活动开始时间(yyyy-MM-dd)'] || r['开始时间'] || '').trim();
          const endDate = String(r['活动结束时间(yyyy-MM-dd)'] || r['结束时间'] || '').trim();
          let validityPeriod = String(r['有效期'] || '').trim();
          if (!validityPeriod && (startDate || endDate)) {
            validityPeriod = `${startDate || '2026-01-01'} 至 ${endDate || '2026-12-31'}`;
          }

          // 解析阶梯考核与补贴额度上限组
          const rawAssessments = String(
            r['商户月日均阶梯考核(多个使用‘，’拼接)'] || r['商户月日均阶梯考核'] || ''
          ).trim();
          const rawLimits = String(
            r['补贴额度上限(多个使用‘，’拼接)'] || r['补贴额度上限'] || ''
          ).trim();
          const assessmentList = rawAssessments
            ? rawAssessments.split(/[,，]+/).map((s) => s.trim()).filter(Boolean)
            : [];
          const limitList = rawLimits
            ? rawLimits.split(/[,，]+/).map((s) => s.trim()).filter(Boolean)
            : [];

          const tieredAssessments: TieredAssessment[] = [];
          const maxTierCount = Math.max(assessmentList.length, limitList.length);
          for (let i = 0; i < maxTierCount; i++) {
            tieredAssessments.push({
              assessment: assessmentList[i] || `商户月日均交易额 ≥ ${i + 1} 万元`,
              limit: limitList[i] || '1,000 元 / 月',
            });
          }

          const newPolicy: Partial<BankPolicyItem> = {
            activityName: actName || `${bank || '合作银行'}专属补贴政策`,
            bank: bank || '招商银行',
            institution: bank || '招商银行',
            bankActivityTag: bankTag || tagsArr[0] || '新客立减',
            tags: tagsArr,
            channel: channelStr,
            channels: channelsArr.length > 0 ? channelsArr : ['国通'],
            provinces: province,
            cities: citiesArr.length > 0 ? citiesArr : ['郑州市', '洛阳市'],
            city: citiesArr.length > 0 ? citiesArr.join('、') : citiesStr,
            subsidyCycle: String(r['手续费补贴周期'] || '日结T+1自动划扣打款').trim(),
            subsidyRateMethod: String(r['补贴费率及方式'] || '').trim(),
            subsidyType: String(r['补贴类型'] || '').trim(),
            subsidyMode: String(r['补贴模式'] || r['补贴类型'] || '').trim(),
            newCustomerPolicy: String(r['新客活动政策'] || '').trim(),
            effectiveTimeDesc: String(
              r['活动生效参考时间（以运维通知时间为准）'] || r['活动生效参考时间'] || '审核通过后 24 小时内实时生效'
            ).trim(),
            policyNotes: String(r['政策注意事项'] || '').trim(),
            registrationNotes: String(r['报活动注意事项'] || '').trim(),
            configProcess: String(r['活动配置流程及注意事项'] || '').trim(),
            validityPeriod: validityPeriod || '2026-06-01 至 2026-12-31',
            remarks: String(r['备注'] || '').trim(),
            tieredAssessments: tieredAssessments.length > 0 ? tieredAssessments : undefined,
            status: '进行中',
            operator: currentUserAccount || 'admin',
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

  // 导出 Excel 政策列表
  const handleExportExcel = () => {
    if (filteredPolicies.length === 0) {
      showToast('暂无政策数据可导出！', 'info');
      return;
    }

    const data = filteredPolicies.map((p, idx) => ({
      '序号': idx + 1,
      '活动名称': formatFieldValue(PAGE_PATH, 'activityName', p.activityName),
      '银行': p.bank || p.institution,
      '支付通道': (p.channels && p.channels.length > 0 ? p.channels.join('、') : p.channel) || '—',
      '活动状态': p.status || '未开始',
      '补贴类型': p.subsidyType || '—',
      '补贴模式': p.subsidyMode || '—',
      '有效期': p.validityPeriod || '—',
      '城市': (p.cities && p.cities.length > 0 ? p.cities.join('、') : p.city) || '—',
      '操作人': p.operator || 'admin',
      '更新时间': p.updateTime,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '银行政策列表');
    XLSX.writeFile(wb, `银行政策列表_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条银行政策数据！`, 'success');
  };

  // 6. 活动状态徽标（进行中、未开始、已暂停、已结束）
  const renderStatusBadge = (status?: string) => {
    switch (status) {
      case '进行中':
      case 'success':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle size={11} />
            进行中
          </span>
        );
      case '未开始':
      case 'registering':
      case 'not_registered':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
            <Clock size={11} />
            未开始
          </span>
        );
      case '已暂停':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <AlertCircle size={11} />
            已暂停
          </span>
        );
      case '已结束':
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <XCircle size={11} />
            已结束
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
            {status || '未开始'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-5 relative">
      {/* Toast */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 text-xs font-semibold ${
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
      {/* 筛选区域（活动名称、支付通道多选、城市两级筛选、更新时间） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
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

          {/* 2. 支付通道 (1. 取值当前系统支付通道，多选) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              支付通道 (多选)
            </label>
            <MultiSelect
              options={CHANNEL_OPTIONS}
              value={selectedChannels}
              onChange={setSelectedChannels}
              placeholder="全部支付通道"
              searchable={true}
            />
          </div>

          {/* 3. 城市 (3. 两级筛选，选择省份时支持选择全部城市) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              城市 (两级筛选)
            </label>
            <button
              type="button"
              onClick={() => {
                setCityPickerTarget('filter');
                setIsCityPickerOpen(true);
              }}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-left flex items-center justify-between hover:border-primary-500 transition-colors cursor-pointer"
            >
              <span className="truncate text-slate-700 dark:text-zinc-300">
                {selectedCities.length === 0
                  ? '全部城市 (默认查询所有)'
                  : `已选择 ${selectedCities.length} 个城市 (${selectedCities.slice(0, 2).join('、')}${
                      selectedCities.length > 2 ? '等' : ''
                    })`}
              </span>
              <MapPin size={14} className="text-primary-500 shrink-0 ml-1" />
            </button>
          </div>

          {/* 4. 更新时间 */}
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
      {/* 列表上方操作栏（添加银行政策、导入、导出、下载导入模板） */}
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

          {/* 2. 添加银行政策入口 (默认全空，右侧推出) */}
          {hasButton('btn:bank-act:policy:edit') && (
            <button
              type="button"
              onClick={handleOpenCreateDrawer}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={14} />
              添加银行政策
            </button>
          )}

          {/* 导入按钮 */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Upload size={14} />
            导入
          </button>

          {/* 导出按钮 */}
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

          {/* 下载导入模板 */}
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
      {/* 纯表格视图（使用 Fixed 浮动卡片，彻底避免滚动条与遮挡，且移入卡片不隐藏） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs text-xs relative">
        <div className="overflow-x-auto pb-4">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3 w-56">活动名称</th>
                <th className="p-3 w-32">银行</th>
                <th className="p-3 w-40">支付通道</th>
                <th className="p-3 w-60">补贴类型</th>
                <th className="p-3 w-64">补贴模式</th>
                <th className="p-3 w-44">有效期</th>
                {/* 3. 最后页面只显示城市 */}
                <th className="p-3 w-40">城市</th>
                <th className="p-3 w-24">操作人</th>
                <th className="p-3 w-36 font-mono">更新时间</th>
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l w-28">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedPolicies.length > 0 ? (
                paginatedPolicies.map((p) => {
                  const cityList = p.cities || (p.city ? p.city.split(/[,，、 ]+/).filter(Boolean) : []);
                  const channelList = p.channels || (p.channel ? p.channel.split(/[,，、 ]+/).filter(Boolean) : []);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30">
                      {/* 1. 活动名称 (点击进入右侧详情抽屉) */}
                      <td className="p-3 align-top">
                        <div className="space-y-1.5 max-w-xs whitespace-normal">
                          <button
                            type="button"
                            onClick={() => setPreviewDrawerPolicy(p)}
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

                      {/* 3. 支付通道 (1. 取值当前系统通道) */}
                      <td className="p-3 align-top">
                        <div className="flex items-center gap-1 flex-wrap max-w-xs pt-0.5">
                          {channelList.map((ch, ci) => (
                            <span
                              key={ci}
                              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-medium text-[11px] border border-slate-200 dark:border-zinc-700"
                            >
                              {ch}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* 4. 补贴类型 (鼠标悬浮查看完整内容，Fixed 定位防遮挡无滚动条，移入卡片保持显示) */}
                      <td className="p-3 align-top">
                        <div
                          className="space-y-1 max-w-xs whitespace-normal cursor-pointer"
                          onMouseEnter={(e) =>
                            p.subsidyType &&
                            handleOpenPopover(
                              e,
                              'subsidyType',
                              '补贴类型完整说明',
                              <FileText size={15} className="text-blue-600 dark:text-blue-400" />,
                              <div className="p-3 bg-slate-50 dark:bg-zinc-800/80 rounded-xl border border-slate-100 dark:border-zinc-700/60 text-slate-700 dark:text-zinc-200 text-xs leading-relaxed max-h-60 overflow-y-auto select-text">
                                {p.subsidyType}
                              </div>
                            )
                          }
                          onMouseLeave={handleClosePopover}
                        >
                          <p className="text-slate-600 dark:text-zinc-300 line-clamp-2 text-[11px] leading-relaxed">
                            {p.subsidyType || '—'}
                          </p>
                          {p.subsidyType && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium">
                              <Maximize2 size={10} />
                              悬浮查看全文
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 5. 补贴模式 (鼠标悬浮查看完整内容，Fixed 定位防遮挡无滚动条，移入卡片保持显示) */}
                      <td className="p-3 align-top">
                        <div
                          className="space-y-1 max-w-xs whitespace-normal cursor-pointer"
                          onMouseEnter={(e) =>
                            p.subsidyMode &&
                            handleOpenPopover(
                              e,
                              'subsidyMode',
                              '补贴模式完整说明',
                              <FileText size={15} className="text-blue-600 dark:text-blue-400" />,
                              <div className="p-3 bg-slate-50 dark:bg-zinc-800/80 rounded-xl border border-slate-100 dark:border-zinc-700/60 text-slate-700 dark:text-zinc-200 text-xs leading-relaxed max-h-60 overflow-y-auto select-text">
                                {p.subsidyMode}
                              </div>
                            )
                          }
                          onMouseLeave={handleClosePopover}
                        >
                          <p className="text-slate-600 dark:text-zinc-300 line-clamp-2 text-[11px] leading-relaxed">
                            {p.subsidyMode || '—'}
                          </p>
                          {p.subsidyMode && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium">
                              <Maximize2 size={10} />
                              悬浮查看全文
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 6. 有效期 */}
                      <td className="p-3 align-top">
                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300 text-[11px] pt-0.5 font-mono">
                          <Calendar size={13} className="text-slate-400 shrink-0" />
                          <span>{p.validityPeriod || '—'}</span>
                        </div>
                      </td>

                      {/* 7. 城市 (鼠标悬浮查看完整覆盖城市，Fixed 定位防遮挡无滚动条，移入卡片保持显示) */}
                      <td className="p-3 align-top">
                        <div
                          className="flex items-center gap-1.5 flex-wrap pt-0.5 cursor-pointer"
                          onMouseEnter={(e) =>
                            cityList.length > 0 &&
                            handleOpenPopover(
                              e,
                              'cities',
                              `合作活动覆盖城市明细 (共 ${cityList.length} 个城市)`,
                              <MapPin size={15} className="text-amber-600 dark:text-amber-400" />,
                              <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto p-0.5 select-text">
                                {cityList.map((c, i) => (
                                  <span
                                    key={i}
                                    className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-semibold rounded-lg text-xs border border-amber-200/60 dark:border-amber-800/60"
                                  >
                                    {c}
                                  </span>
                                ))}
                              </div>
                            )
                          }
                          onMouseLeave={handleClosePopover}
                        >
                          <MapPin size={13} className="text-amber-500 shrink-0" />
                          <span className="text-slate-700 dark:text-zinc-200 font-medium">
                            {cityList.length > 0 ? cityList.slice(0, 2).join('、') : '—'}
                          </span>
                          {cityList.length > 2 && (
                            <span className="px-1.5 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold rounded-md">
                              +{cityList.length - 2}城
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 8. 操作人 */}
                      <td className="p-3 align-top text-slate-600 dark:text-zinc-300 pt-1">
                        {p.operator || 'admin'}
                      </td>

                      {/* 9. 更新时间 */}
                      <td className="p-3 align-top font-mono text-slate-500 text-[11px] pt-1">
                        {p.updateTime}
                      </td>

                      {/* 10. 操作列 (详情、编辑、删除) */}
                      <td className="p-3 align-top text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-l">
                        <div className="flex items-center justify-center gap-2 pt-0.5">
                          {/* 详情 */}
                          <button
                            type="button"
                            onClick={() => setPreviewDrawerPolicy(p)}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold text-[11px] hover:underline cursor-pointer"
                          >
                            详情
                          </button>

                          {/* 编辑 */}
                          {hasButton('btn:bank-act:policy:edit') && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditDrawer(p)}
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
                  <td colSpan={10} className="p-12 text-center text-slate-400 italic">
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
      {/* 全局 Fixed 浮动悬浮卡片 (独立视口层级，彻底消除父级滚动条，鼠标移入不消失) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {floatingPopover &&
        (() => {
          const popoverWidth = floatingPopover.type === 'cities' ? 340 : 400;
          const isNearBottom = floatingPopover.rect.bottom + 240 > window.innerHeight;
          const top = isNearBottom
            ? Math.max(12, floatingPopover.rect.top - 230)
            : floatingPopover.rect.bottom + 8;
          const left = Math.max(
            16,
            Math.min(floatingPopover.rect.left, window.innerWidth - popoverWidth - 16)
          );

          return (
            <div
              style={{
                position: 'fixed',
                top: `${top}px`,
                left: `${left}px`,
                width: `${popoverWidth}px`,
                zIndex: 90,
              }}
              onMouseEnter={handlePopoverMouseEnter}
              onMouseLeave={handlePopoverMouseLeave}
              className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-700 p-4 animate-in fade-in zoom-in-95 duration-150 pointer-events-auto text-xs"
            >
              <div className="flex items-center gap-2 font-bold text-xs pb-2.5 border-b border-slate-100 dark:border-zinc-800">
                {floatingPopover.icon}
                <span className="text-slate-900 dark:text-white">{floatingPopover.title}</span>
              </div>
              <div className="mt-3">{floatingPopover.content}</div>
            </div>
          );
        })()}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 2. 右侧推出详情抽屉（1:1 还原截图 1：media_1787276690991.png） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {previewDrawerPolicy && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-3xl h-full shadow-2xl border-l border-slate-200 dark:border-zinc-800 flex flex-col animate-in slide-in-from-right duration-250 text-xs">
            {/* 抽屉头部 */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800 shrink-0">
              <div className="flex items-center gap-2 text-slate-800 dark:text-zinc-200 font-bold text-sm">
                <button
                  type="button"
                  onClick={() => setPreviewDrawerPolicy(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <X size={18} />
                </button>
                <span>银行政策完整档案预览</span>
              </div>

              {hasButton('btn:bank-act:policy:edit') && (
                <button
                  type="button"
                  onClick={() => {
                    const current = previewDrawerPolicy;
                    setPreviewDrawerPolicy(null);
                    handleOpenEditDrawer(current);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer text-xs"
                >
                  <Edit3 size={13} />
                  转至编辑
                </button>
              )}
            </div>

            {/* 抽屉内容区 */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* 顶部银行与政策标题区 */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-sm">
                    <Building2 size={16} className="text-primary-500" />
                    <span>{previewDrawerPolicy.bank || previewDrawerPolicy.institution}</span>
                  </div>
                  {renderStatusBadge(previewDrawerPolicy.status)}
                </div>
                <h2 className="text-lg font-extrabold text-blue-600 dark:text-blue-400 leading-snug">
                  {previewDrawerPolicy.activityName}
                </h2>
                <div className="text-[11px] text-slate-400 dark:text-zinc-500 font-mono">
                  政策编号: {previewDrawerPolicy.id} | 最后更新: {previewDrawerPolicy.updateTime}
                </div>
              </div>

              {/* 模块 1: 基础配置参数 (3. 去除省份，仅显示城市) */}
              <div className="border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-4 bg-white dark:bg-zinc-900/60 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-zinc-200 text-xs">
                  <Info size={15} className="text-primary-500" />
                  <span>1. 基础配置参数</span>
                </div>

                <div className="border border-slate-200/80 dark:border-zinc-800 rounded-xl overflow-hidden divide-y divide-slate-200/80 dark:divide-zinc-800">
                  <div className="grid grid-cols-2 divide-x divide-slate-200/80 dark:divide-zinc-800">
                    <div className="p-3 bg-slate-50/50 dark:bg-zinc-800/40">
                      <span className="text-slate-400 dark:text-zinc-500 inline-block w-24 font-medium">合作银行</span>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">
                        {previewDrawerPolicy.bank || previewDrawerPolicy.institution}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50/50 dark:bg-zinc-800/40">
                      <span className="text-slate-400 dark:text-zinc-500 inline-block w-24 font-medium">支付通道</span>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">
                        {previewDrawerPolicy.channels?.join('、') || previewDrawerPolicy.channel || '—'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-24 shrink-0 font-medium">覆盖城市</span>
                    <span className="text-slate-700 dark:text-zinc-300 flex-1 leading-relaxed">
                      {previewDrawerPolicy.cities?.join('、') || previewDrawerPolicy.city || '—'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-slate-200/80 dark:divide-zinc-800">
                    <div className="p-3">
                      <span className="text-slate-400 dark:text-zinc-500 inline-block w-24 font-medium">活动起止日期</span>
                      <span className="font-mono text-slate-700 dark:text-zinc-300">
                        {previewDrawerPolicy.validityPeriod || '—'}
                      </span>
                    </div>
                    <div className="p-3">
                      <span className="text-slate-400 dark:text-zinc-500 inline-block w-24 font-medium">生效参考时间</span>
                      <span className="text-slate-700 dark:text-zinc-300">
                        {previewDrawerPolicy.effectiveTimeDesc || '—'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-24 shrink-0 font-medium pt-0.5">活动标签</span>
                    <div className="flex flex-wrap gap-1.5 flex-1">
                      {(previewDrawerPolicy.tags && previewDrawerPolicy.tags.length > 0
                        ? previewDrawerPolicy.tags
                        : ['新客立减']
                      ).map((t, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold rounded-md border border-blue-200 dark:border-blue-800 text-[11px]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-24 shrink-0 font-medium">政策简介</span>
                    <span className="text-slate-700 dark:text-zinc-300 leading-relaxed flex-1">
                      {previewDrawerPolicy.introduction || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 模块 2: 补贴费率与模式 */}
              <div className="border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-4 bg-white dark:bg-zinc-900/60 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-zinc-200 text-xs">
                  <Zap size={15} className="text-amber-500" />
                  <span>2. 补贴费率与模式</span>
                </div>

                <div className="border border-slate-200/80 dark:border-zinc-800 rounded-xl overflow-hidden divide-y divide-slate-200/80 dark:divide-zinc-800">
                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-28 shrink-0 font-medium">补贴类型</span>
                    <span className="text-slate-800 dark:text-zinc-200 leading-relaxed flex-1 font-medium">
                      {previewDrawerPolicy.subsidyType || '—'}
                    </span>
                  </div>
                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-28 shrink-0 font-medium">补贴费率及方式</span>
                    <span className="text-slate-700 dark:text-zinc-300 leading-relaxed flex-1">
                      {previewDrawerPolicy.subsidyRateMethod || '—'}
                    </span>
                  </div>
                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-28 shrink-0 font-medium">手续费补贴周期</span>
                    <span className="text-slate-700 dark:text-zinc-300 flex-1">
                      {previewDrawerPolicy.subsidyCycle || '—'}
                    </span>
                  </div>
                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-28 shrink-0 font-medium">新客活动政策</span>
                    <span className="text-slate-700 dark:text-zinc-300 leading-relaxed flex-1">
                      {previewDrawerPolicy.newCustomerPolicy || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 模块 3: 商户月日均阶梯考核与补贴额度上限 */}
              <div className="border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-4 bg-white dark:bg-zinc-900/60 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-zinc-200 text-xs">
                  <ShieldCheck size={15} className="text-emerald-500" />
                  <span>3. 商户月日均阶梯考核与补贴额度上限 (一一对应)</span>
                </div>

                <div className="border border-slate-200/80 dark:border-zinc-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
                      <tr>
                        <th className="p-2.5 w-24">阶梯序号</th>
                        <th className="p-2.5">商户月日均阶梯考核门槛</th>
                        <th className="p-2.5 w-40">补贴额度上限</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {(previewDrawerPolicy.tieredAssessments || []).length > 0 ? (
                        previewDrawerPolicy.tieredAssessments!.map((tier, tidx) => (
                          <tr key={tidx}>
                            <td className="p-2.5">
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold text-[11px]">
                                阶梯 {tidx + 1}
                              </span>
                            </td>
                            <td className="p-2.5 font-medium text-slate-800 dark:text-zinc-200">
                              {tier.assessment}
                            </td>
                            <td className="p-2.5 font-bold text-blue-600 dark:text-blue-400 font-mono">
                              {tier.limit}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="p-4 text-center text-slate-400 italic">
                            暂无阶梯考核配置
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 模块 4: 注意事项与配置流程 */}
              <div className="border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-4 bg-white dark:bg-zinc-900/60 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-zinc-200 text-xs">
                  <FileText size={15} className="text-purple-500" />
                  <span>4. 注意事项与配置流程</span>
                </div>

                <div className="border border-slate-200/80 dark:border-zinc-800 rounded-xl overflow-hidden divide-y divide-slate-200/80 dark:divide-zinc-800">
                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-36 shrink-0 font-medium">政策注意事项</span>
                    <span className="text-slate-700 dark:text-zinc-300 leading-relaxed flex-1">
                      {previewDrawerPolicy.policyNotes || '—'}
                    </span>
                  </div>
                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-36 shrink-0 font-medium">报活动注意事项</span>
                    <span className="text-slate-700 dark:text-zinc-300 leading-relaxed flex-1">
                      {previewDrawerPolicy.registrationNotes || '—'}
                    </span>
                  </div>
                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-36 shrink-0 font-medium">活动配置流程及注意事项</span>
                    <span className="text-slate-700 dark:text-zinc-300 leading-relaxed flex-1">
                      {previewDrawerPolicy.configProcess || '—'}
                    </span>
                  </div>
                  <div className="p-3 flex items-start gap-4">
                    <span className="text-slate-400 dark:text-zinc-500 w-36 shrink-0 font-medium">备注说明</span>
                    <span className="text-slate-700 dark:text-zinc-300 leading-relaxed flex-1">
                      {previewDrawerPolicy.remarks || '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 2 & 3. 右侧推出新增 / 编辑抽屉（全量选择框 MD3 风格化，标签改为可搜索多选下拉） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {editDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-3xl h-full shadow-2xl border-l border-slate-200 dark:border-zinc-800 flex flex-col animate-in slide-in-from-right duration-250 text-xs">
            {/* 抽屉头部 */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800 shrink-0">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
                <button
                  type="button"
                  onClick={() => setEditDrawerOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <X size={18} />
                </button>
                <span>{editTargetId ? '编辑银行政策全量参数' : '新增银行政策全量参数'}</span>
              </div>
            </div>

            {/* 抽屉表单主体 */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* 1. 基础属性配置 */}
              <div className="space-y-3">
                <h3 className="font-bold text-blue-600 dark:text-blue-400 text-xs flex items-center gap-1.5">
                  <span>1. 基础属性配置</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* 活动名称 */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                      <span className="text-rose-500 mr-0.5">*</span>活动名称
                    </label>
                    <input
                      type="text"
                      value={editForm.activityName || ''}
                      onChange={(e) => setEditForm({ ...editForm, activityName: e.target.value })}
                      placeholder="请输入活动名称..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                    />
                  </div>

                  {/* 1. 合作银行 (MD3 风格单选选择框，支持搜索) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                      <span className="text-rose-500 mr-0.5">*</span>合作银行
                    </label>
                    <MD3SingleSelect
                      options={BANK_OPTIONS.map((b) => ({
                        value: b,
                        label: b,
                        icon: <Building2 size={13} className="text-primary-500 shrink-0" />,
                      }))}
                      value={editForm.bank || ''}
                      onChange={(b) => setEditForm({ ...editForm, bank: b, institution: b })}
                      placeholder="请选择合作银行"
                      searchable={true}
                      prefixIcon={<Building2 size={14} />}
                    />
                  </div>

                  {/* 3. 城市选择 (去除省份，两级弹窗选择，支持选择省份全部城市) */}
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                      城市 (支持选择省份全部城市)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCityPickerTarget('form');
                          setIsCityPickerOpen(true);
                        }}
                        className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-xl border border-blue-200 dark:border-blue-800 font-semibold text-xs hover:bg-blue-100 transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                      >
                        <MapPin size={13} />
                        选择城市 ({editForm.cities?.length || 0} 个)
                      </button>
                      <input
                        type="text"
                        readOnly
                        value={(editForm.cities || []).join('、')}
                        placeholder="点击左侧按钮按省市结构快速选择城市..."
                        className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs text-slate-600 dark:text-zinc-300"
                      />
                    </div>
                  </div>

                  {/* 1. 支付通道 (MD3 风格多选选择框，支持搜索) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                      支付通道 (多选)
                    </label>
                    <MultiSelect
                      options={CHANNEL_OPTIONS}
                      value={editForm.channels || []}
                      onChange={(channels) =>
                        setEditForm({ ...editForm, channels, channel: channels.join('、') })
                      }
                      placeholder="请选择支付通道 (支持多选及搜索)"
                      searchable={true}
                    />
                  </div>

                  {/* 1 & 6. 活动状态 (MD3 风格单选选择框，状态徽标展示) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                      <span className="text-rose-500 mr-0.5">*</span>活动状态
                    </label>
                    <MD3SingleSelect
                      options={STATUS_OPTIONS.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                        badge: renderStatusBadge(opt.value),
                      }))}
                      value={editForm.status || '未开始'}
                      onChange={(status) => setEditForm({ ...editForm, status: status as any })}
                      placeholder="请选择活动状态"
                      searchable={false}
                    />
                  </div>
                </div>

                {/* 2. 银行活动标签 (改为常规 MD3 下拉选择框，支持多选及搜索查询) */}
                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                    银行活动标签 <span className="text-slate-400 font-normal">(从活动标签管理提取，支持多选及搜索)</span>
                  </label>
                  <MultiSelect
                    options={availableActivityTags.map((tagName) => ({
                      value: tagName,
                      label: tagName,
                    }))}
                    value={editForm.tags || []}
                    onChange={(tags) => setEditForm({ ...editForm, tags })}
                    placeholder="请选择银行活动标签 (可输入关键字搜索)"
                    searchable={true}
                  />
                </div>

                {/* 政策简介 */}
                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">政策简介</label>
                  <textarea
                    rows={2}
                    value={editForm.introduction || ''}
                    onChange={(e) => setEditForm({ ...editForm, introduction: e.target.value })}
                    placeholder="请输入政策简介..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">活动起止日期</label>
                    <DateRangePicker
                      startDate={formStartDate}
                      endDate={formEndDate}
                      onChange={(start, end) => {
                        const period = start && end ? `${start} 至 ${end}` : start ? `${start} 起` : '';
                        setEditForm({
                          ...editForm,
                          validityPeriod: period,
                          dateRange: [start, end],
                        });
                      }}
                      placeholder="请选择活动起止日期范围"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">活动生效参考时间</label>
                    <input
                      type="text"
                      value={editForm.effectiveTimeDesc || ''}
                      onChange={(e) => setEditForm({ ...editForm, effectiveTimeDesc: e.target.value })}
                      placeholder="如：审核通过后 24 小时内实时生效"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 2. 补贴费率与规律明细 */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <h3 className="font-bold text-blue-600 dark:text-blue-400 text-xs flex items-center gap-1.5">
                  <span>2. 补贴费率与规律明细</span>
                </h3>

                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">补贴类型</label>
                  <textarea
                    rows={2}
                    value={editForm.subsidyType || ''}
                    onChange={(e) => setEditForm({ ...editForm, subsidyType: e.target.value })}
                    placeholder="请输入补贴类型说明..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">补贴费率及方式</label>
                  <textarea
                    rows={2}
                    value={editForm.subsidyRateMethod || ''}
                    onChange={(e) => setEditForm({ ...editForm, subsidyRateMethod: e.target.value })}
                    placeholder="请输入补贴费率及方式..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">手续费补贴周期</label>
                  <input
                    type="text"
                    value={editForm.subsidyCycle || ''}
                    onChange={(e) => setEditForm({ ...editForm, subsidyCycle: e.target.value })}
                    placeholder="如：日结T+1自动划扣打款 / 按月结算"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                  />
                </div>

                {/* 5. 新客活动政策字段使用多行输入框 */}
                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                    新客活动政策 (多行输入)
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.newCustomerPolicy || ''}
                    onChange={(e) => setEditForm({ ...editForm, newCustomerPolicy: e.target.value })}
                    placeholder="请输入新客活动政策详情（支持多行描述）..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs leading-relaxed"
                  />
                </div>
              </div>

              {/* 3. 商户月日均阶梯考核与补贴额度上限 (一一对应配置) */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <h3 className="font-bold text-blue-600 dark:text-blue-400 text-xs flex items-center gap-1.5">
                  <span>3. 商户月日均阶梯考核与补贴额度上限 (一一对应配置)</span>
                </h3>

                <div className="space-y-3">
                  {(editForm.tieredAssessments || []).map((t, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-200 dark:border-zinc-700 space-y-2"
                    >
                      <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold">
                        <span>阶梯限制 #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTierRow(idx)}
                          className="text-rose-500 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 size={12} />
                          删除此阶梯
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-600 dark:text-zinc-400 mb-1">
                            <span className="text-rose-500 mr-0.5">*</span>商户月日均阶梯考核门槛
                          </label>
                          <input
                            type="text"
                            value={t.assessment}
                            onChange={(e) => handleTierFieldChange(idx, 'assessment', e.target.value)}
                            placeholder="如：商户月日均交易额 ≥ 1 万元"
                            className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 dark:text-zinc-400 mb-1">
                            <span className="text-rose-500 mr-0.5">*</span>考核额度上限 (对应值)
                          </label>
                          <input
                            type="text"
                            value={t.limit}
                            onChange={(e) => handleTierFieldChange(idx, 'limit', e.target.value)}
                            placeholder="如：1,500 元 / 月"
                            className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddTierRow}
                    className="w-full py-2.5 border border-dashed border-primary-400 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 rounded-xl font-semibold transition-colors cursor-pointer text-xs flex items-center justify-center gap-1.5"
                  >
                    <Plus size={14} />
                    新增阶梯考核与补贴上限组
                  </button>
                </div>
              </div>

              {/* 4. 注意事项与配置流程 */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <h3 className="font-bold text-blue-600 dark:text-blue-400 text-xs flex items-center gap-1.5">
                  <span>4. 注意事项与配置流程</span>
                </h3>

                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">政策注意事项</label>
                  <textarea
                    rows={2}
                    value={editForm.policyNotes || ''}
                    onChange={(e) => setEditForm({ ...editForm, policyNotes: e.target.value })}
                    placeholder="请输入政策注意事项..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">报活动注意事项</label>
                  <textarea
                    rows={2}
                    value={editForm.registrationNotes || ''}
                    onChange={(e) => setEditForm({ ...editForm, registrationNotes: e.target.value })}
                    placeholder="请输入报活动注意事项..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">活动配置流程及注意事项</label>
                  <textarea
                    rows={2}
                    value={editForm.configProcess || ''}
                    onChange={(e) => setEditForm({ ...editForm, configProcess: e.target.value })}
                    placeholder="请输入活动配置流程..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">备注</label>
                  <textarea
                    rows={2}
                    value={editForm.remarks || ''}
                    onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
                    placeholder="请输入备注说明..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 2. 抽屉底部按钮（保存改为提交） */}
            <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 dark:border-zinc-800 shrink-0 bg-slate-50/50 dark:bg-zinc-800/40">
              <button
                type="button"
                onClick={() => setEditDrawerOpen(false)}
                className="px-4 py-2 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmitDrawerForm}
                className="inline-flex items-center gap-1.5 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Send size={13} />
                提交
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 3. 两级城市选择器弹窗 (提升 z-index 为 z-[70] 且置于所有抽屉之后，避免被遮挡) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isCityPickerOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-5 space-y-4 text-xs max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <MapPin size={17} className="text-primary-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  选择城市 (两级省市结构)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCityPickerOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* 两级选择主体：左侧省份列表，右侧城市多选区 */}
            <div className="flex-1 flex border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden min-h-[360px]">
              {/* 左侧省份列表 */}
              <div className="w-1/3 border-r border-slate-200 dark:border-zinc-800 overflow-y-auto bg-slate-50 dark:bg-zinc-800/40 divide-y divide-slate-100 dark:divide-zinc-800">
                {PROVINCE_CITY_DATA.map((prov) => {
                  const isActive = activeProvinceTab === prov.province;
                  const currentSelected =
                    cityPickerTarget === 'filter' ? selectedCities : editForm.cities || [];
                  const selectedInProvCount = prov.cities.filter((c) => currentSelected.includes(c)).length;

                  return (
                    <button
                      key={prov.province}
                      type="button"
                      onClick={() => setActiveProvinceTab(prov.province)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-zinc-900 text-primary-600 dark:text-primary-400 font-bold shadow-2xs'
                          : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span>{prov.province}</span>
                      {selectedInProvCount > 0 && (
                        <span className="px-1.5 py-0.2 bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 rounded-full text-[10px] font-bold">
                          {selectedInProvCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 右侧城市多选区 */}
              <div className="w-2/3 p-4 overflow-y-auto flex flex-col space-y-3 bg-white dark:bg-zinc-900">
                {(() => {
                  const currentProvData =
                    PROVINCE_CITY_DATA.find((p) => p.province === activeProvinceTab) || PROVINCE_CITY_DATA[0];
                  const currentSelected =
                    cityPickerTarget === 'filter' ? selectedCities : editForm.cities || [];
                  const isAllSelected = currentProvData.cities.every((c) => currentSelected.includes(c));

                  return (
                    <>
                      {/* 省份快捷工具栏：选择全部城市 */}
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                        <span className="font-bold text-slate-800 dark:text-zinc-200">
                          {currentProvData.province} (共 {currentProvData.cities.length} 个地级市)
                        </span>

                        <button
                          type="button"
                          onClick={() => handleToggleAllProvinceCities(currentProvData.province, cityPickerTarget)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            isAllSelected
                              ? 'bg-primary-50 text-primary-700 border-primary-300 dark:bg-primary-950 dark:text-primary-300 dark:border-primary-800'
                              : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 hover:bg-slate-200'
                          }`}
                        >
                          {isAllSelected ? '✓ 已全选该省全部城市' : '+ 选择该省全部城市'}
                        </button>
                      </div>

                      {/* 城市多选列表 */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                        {currentProvData.cities.map((city) => {
                          const checked = currentSelected.includes(city);
                          return (
                            <label
                              key={city}
                              onClick={() => handleToggleCitySelection(city, cityPickerTarget)}
                              className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer select-none transition-all ${
                                checked
                                  ? 'bg-primary-50/80 dark:bg-primary-950/40 border-primary-500 text-primary-700 dark:text-primary-300 font-bold shadow-2xs'
                                  : 'bg-slate-50 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100'
                              }`}
                            >
                              <div
                                className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                                  checked
                                    ? 'bg-primary-500 border-primary-500 text-white'
                                    : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                                }`}
                              >
                                {checked && <Check size={12} strokeWidth={3} />}
                              </div>
                              <span className="truncate">{city}</span>
                            </label>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* 弹窗底部操作 */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
              <div className="text-slate-500 text-xs">
                已累计选择{' '}
                <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">
                  {cityPickerTarget === 'filter' ? selectedCities.length : (editForm.cities || []).length}
                </strong>{' '}
                个城市
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (cityPickerTarget === 'filter') {
                      setSelectedCities([]);
                    } else {
                      setEditForm({ ...editForm, cities: [], city: '' });
                    }
                  }}
                  className="px-3.5 py-1.5 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 text-slate-600 dark:text-zinc-300 rounded-xl cursor-pointer"
                >
                  清空已选
                </button>
                <button
                  type="button"
                  onClick={() => setIsCityPickerOpen(false)}
                  className="px-5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
                >
                  确定
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 删除政策二次确认弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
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
