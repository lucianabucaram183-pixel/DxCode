import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { usePermission } from '../../hooks/usePermission';
import {
  ActivityTagItem,
  CustomFieldConfig,
  NoticeModalConfig,
  BankNoticeItemConfig,
} from '../../types/bankActivity';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import * as XLSX from 'xlsx';
import {
  Tag,
  Search,
  RotateCcw,
  Download,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  X,
  AlertCircle,
  Sparkles,
  Building2,
  MapPin,
  ListFilter,
  Check,
  ChevronDown,
  Upload,
  MinusCircle,
} from 'lucide-react';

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
  disabled?: boolean;
  emptyText?: string;
  prefixIcon?: React.ReactNode;
}

function MD3SingleSelect({
  options,
  value,
  onChange,
  placeholder = '请选择',
  searchable = false,
  disabled = false,
  emptyText = '暂无数据',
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
    <div className="relative text-xs w-full" ref={containerRef}>
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`flex items-center justify-between w-full border rounded-xl px-3 py-2 transition-all ${
          disabled
            ? 'bg-slate-100 dark:bg-zinc-800/40 border-slate-200 dark:border-zinc-800 opacity-60 cursor-not-allowed'
            : 'bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 cursor-pointer hover:border-primary-400 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20'
        } ${isOpen ? 'ring-2 ring-primary-500/20 border-primary-500' : ''}`}
      >
        <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-1 overflow-hidden">
          {prefixIcon && <span className="text-slate-400 shrink-0">{prefixIcon}</span>}
          {selectedOpt ? (
            <span
              className="font-semibold text-slate-800 dark:text-zinc-200 truncate block"
              title={selectedOpt.label}
            >
              {selectedOpt.label}
            </span>
          ) : (
            <span className="text-slate-400 dark:text-zinc-500 truncate block">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 text-slate-400 dark:text-zinc-500 shrink-0">
          {!disabled && value && (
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

      {isOpen && !disabled && (
        <div className="absolute z-[80] w-full mt-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {searchable && options.length > 0 && (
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
                {emptyText}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MD3 单选按钮组件 ───
interface MD3RadioProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}

function MD3Radio({ checked, onChange, label, disabled = false }: MD3RadioProps) {
  return (
    <label
      onClick={() => !disabled && onChange()}
      className={`inline-flex items-center gap-2 select-none group transition-opacity ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
      }`}
    >
      <div
        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
          checked
            ? 'border-primary-500 bg-primary-500 shadow-xs'
            : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 group-hover:border-primary-400'
        }`}
      >
        {checked && <div className="w-1.5 h-1.5 rounded-full bg-white animate-in zoom-in-75 duration-100" />}
      </div>
      <span
        className={`text-xs font-medium transition-colors ${
          checked
            ? 'text-slate-900 dark:text-white font-semibold'
            : 'text-slate-600 dark:text-zinc-400 group-hover:text-slate-800 dark:group-hover:text-zinc-200'
        }`}
      >
        {label}
      </span>
    </label>
  );
}

// ─── 1. 系统统一支付通道 ───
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
  { value: '平安自收单', label: '平安自收单' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
];

// 银行合作分行数据源（来自「商户进件码表说明」分行编码表）
const BANK_PARTNER_BRANCH_OPTIONS = [
  { value: '平安银行青岛分行', label: '平安银行青岛分行' },
  { value: '平安银行海口分行', label: '平安银行海口分行' },
  { value: '平安银行杭州分行', label: '平安银行杭州分行' },
  { value: '平安银行广州分行', label: '平安银行广州分行' },
  { value: '平安银行福州分行', label: '平安银行福州分行' },
  { value: '平安银行大连分行', label: '平安银行大连分行' },
  { value: '平安银行南昌分行', label: '平安银行南昌分行' },
  { value: '平安银行惠州分行', label: '平安银行惠州分行' },
  { value: '平安银行合肥分行', label: '平安银行合肥分行' },
  { value: '平安银行佛山分行', label: '平安银行佛山分行' },
  { value: '平安银行北京分行', label: '平安银行北京分行' },
  { value: '平安银行石家庄分行', label: '平安银行石家庄分行' },
  { value: '平安银行泉州分行', label: '平安银行泉州分行' },
  { value: '平安银行南宁分行', label: '平安银行南宁分行' },
  { value: '平安银行厦门分行', label: '平安银行厦门分行' },
  { value: '平安银行宁波分行', label: '平安银行宁波分行' },
  { value: '平安银行深圳分行', label: '平安银行深圳分行' },
  { value: '平安银行温州分行', label: '平安银行温州分行' },
  { value: '平安银行西安分行', label: '平安银行西安分行' },
  { value: '平安银行上海分行', label: '平安银行上海分行' },
  { value: '平安银行珠海分行', label: '平安银行珠海分行' },
  { value: '平安银行东莞分行', label: '平安银行东莞分行' },
  { value: '平安银行长沙分行', label: '平安银行长沙分行' },
  { value: '平安银行重庆分行', label: '平安银行重庆分行' },
  { value: '平安银行太原分行', label: '平安银行太原分行' },
  { value: '平安银行武汉分行', label: '平安银行武汉分行' },
  { value: '平安银行呼和浩特分行', label: '平安银行呼和浩特分行' },
  { value: '平安银行天津分行', label: '平安银行天津分行' },
  { value: '平安银行南京分行', label: '平安银行南京分行' },
  { value: '平安银行贵阳分行', label: '平安银行贵阳分行' },
  { value: '平安银行济南分行', label: '平安银行济南分行' },
  { value: '平安银行郑州分行', label: '平安银行郑州分行' },
  { value: '平安银行中山分行', label: '平安银行中山分行' },
  { value: '平安银行昆明分行', label: '平安银行昆明分行' },
  { value: '平安银行沈阳分行', label: '平安银行沈阳分行' },
  { value: '平安银行成都分行', label: '平安银行成都分行' },
  { value: '乌鲁木齐分行', label: '乌鲁木齐分行' },
  { value: '平安银行兰州分行', label: '平安银行兰州分行' },
  { value: '哈尔滨分行', label: '哈尔滨分行' },
  { value: '平安银行长春分行', label: '平安银行长春分行' },
  { value: '平安银行银川分行', label: '平安银行银川分行' },
  { value: '平安银行红河分行', label: '平安银行红河分行' },
  { value: '平安银行苏州分行', label: '平安银行苏州分行' },
];

// 筛选状态可选项
const STATUS_FILTER_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '已停用' },
];

// 2.6 导出字段可选项
const EXPORT_FIELD_OPTIONS = [
  { value: '商户性质', label: '商户性质' },
  { value: '经营名称', label: '经营名称' },
  { value: 'mcc名称', label: 'mcc名称' },
  { value: 'MCC编码', label: 'MCC编码' },
  { value: '社会信用统一代码', label: '社会信用统一代码' },
  { value: '是否开通D0结算', label: '是否开通D0结算' },
  { value: '账户类型', label: '账户类型' },
  { value: '法人姓名', label: '法人姓名' },
  { value: '法人身份证号', label: '法人身份证号' },
  { value: '法人证件开始时间', label: '法人证件开始时间' },
  { value: '法人证件结束时间', label: '法人证件结束时间' },
  { value: '结算人手机号', label: '结算人手机号' },
  { value: '结算人身份证号码', label: '结算人身份证号码' },
  { value: '结算人证件开始时间', label: '结算人证件开始时间' },
  { value: '结算人证件结束时间', label: '结算人证件结束时间' },
  { value: '经营地址', label: '经营地址' },
  { value: '开户支行联行号', label: '开户支行联行号' },
  { value: '银行客户经理姓名', label: '银行客户经理姓名' },
  { value: '银行客户经理工号', label: '银行客户经理工号' },
  { value: '合作银行支行', label: '合作银行支行' },
  { value: '业务确认书', label: '业务确认书' },
  { value: '门头照', label: '门头照' },
  { value: '场景照', label: '场景照' },
];

// 2.7 关联字段可选项
const LINK_FIELD_OPTIONS = [
  '商户名称',
  '入网日期',
  '商户性质',
  '账户类型',
  '银行客户经理姓名',
  '银行客户经理工号',
  '合作银行支行',
  '法人姓名',
  '法人身份证号码',
  '法人证件开始时间',
  '法人证件结束时间',
  '结算人姓名',
  '结算账号',
  '结算人身份证号码',
  '结算人证件开始时间',
  '结算人证件结束时间',
  '商户经营地址',
  '营业执照编号',
];

// 国通返回字段动态可选项列表（从接口动态获取）
const GUOTONG_RETURN_OPTIONS = [
  { value: 'mch_id', label: '商户号 (mch_id)' },
  { value: 'term_id', label: '终端号 (term_id)' },
  { value: 'subsidy_status', label: '补贴状态 (subsidy_status)' },
  { value: 'trade_no', label: '交易流水号 (trade_no)' },
  { value: 'acc_no', label: '结算卡号 (acc_no)' },
  { value: 'act_apply_no', label: '活动报名流水号 (act_apply_no)' },
  { value: 'resp_code', label: '通道响应码 (resp_code)' },
  { value: 'resp_msg', label: '通道响应信息 (resp_msg)' },
  { value: 'subsidy_rate', label: '银行费率补贴比例 (subsidy_rate)' },
  { value: 'rem_quota', label: '商户补贴剩余额度 (rem_quota)' },
  { value: 'cust_mgr_name', label: '银行客户经理 (cust_mgr_name)' },
  { value: 'cust_mgr_id', label: '客户经理工号 (cust_mgr_id)' },
  { value: 'branch_code', label: '合作支行联行号 (branch_code)' },
];

// 字段类型可选项
const FIELD_TYPE_OPTIONS = [
  { value: '文本', label: '文本' },
  { value: '数字', label: '数字' },
  { value: '日期', label: '日期' },
  { value: '图片', label: '图片' },
  { value: '下拉多选', label: '下拉多选' },
];

// 2.8 适用范围选项
const MERCHANT_TYPE_OPTIONS = [
  { value: '个体户', label: '个体户' },
  { value: '企业', label: '企业' },
  { value: '小微', label: '小微' },
];

const ACCOUNT_TYPE_OPTIONS = [
  { value: '对公', label: '对公' },
  { value: '对私法人', label: '对私法人' },
  { value: '对私非法人', label: '对私非法人' },
];

const SETTLEMENT_CYCLE_OPTIONS = [
  { value: 'T1', label: 'T1' },
  { value: 'D1', label: 'D1' },
  { value: 'D0', label: 'D0' },
];

// 所属银行选项
const BANK_NAME_OPTIONS = [
  '中原银行股份有限公司',
  '招商银行股份有限公司',
  '中国工商银行股份有限公司',
  '中国建设银行股份有限公司',
  '中国农业银行股份有限公司',
  '交通银行股份有限公司',
  '中国银行股份有限公司',
  '中信银行股份有限公司',
  '上海浦东发展银行股份有限公司',
  '兴业银行股份有限公司',
  '中国民生银行股份有限公司',
  '中国光大银行股份有限公司',
  '平安银行股份有限公司',
  '广发银行股份有限公司',
  '华夏银行股份有限公司',
  '北京银行股份有限公司',
  '上海银行股份有限公司',
  '浙商银行股份有限公司',
  '江苏银行股份有限公司',
  '成都农村商业银行股份有限公司',
];

// 银行与分行对应映射字典
const BANK_BRANCH_MAP: Record<string, string[]> = {
  中原银行股份有限公司: [
    '中原银行股份有限公司南阳分行',
    '中原银行股份有限公司商丘分行',
    '中原银行股份有限公司郑州分行',
    '中原银行股份有限公司洛阳分行',
    '中原银行股份有限公司开封分行',
    '中原银行股份有限公司新乡分行',
    '中原银行股份有限公司焦作分行',
    '中原银行股份有限公司平顶山分行',
    '中原银行股份有限公司安阳分行',
    '中原银行股份有限公司许昌分行',
    '中原银行股份有限公司信阳分行',
    '中原银行股份有限公司周口分行',
    '中原银行股份有限公司驻马店分行',
  ],
  招商银行股份有限公司: [
    '招商银行股份有限公司郑州分行',
    '招商银行股份有限公司北京分行',
    '招商银行股份有限公司上海分行',
    '招商银行股份有限公司深圳分行',
    '招商银行股份有限公司广州分行',
    '招商银行股份有限公司武汉分行',
    '招商银行股份有限公司成都分行',
  ],
  中国工商银行股份有限公司: [
    '中国工商银行股份有限公司河南省分行',
    '中国工商银行股份有限公司湖北省分行',
    '中国工商银行股份有限公司广东省分行',
    '中国工商银行股份有限公司北京市分行',
    '中国工商银行股份有限公司上海市分行',
    '中国工商银行股份有限公司四川省分行',
  ],
  中信银行股份有限公司: [
    '中信银行股份有限公司郑州分行',
    '中信银行股份有限公司洛阳分行',
    '中信银行股份有限公司北京分行',
    '中信银行股份有限公司上海分行',
    '中信银行股份有限公司广州分行',
  ],
};

// 中国省市两级结构数据源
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

export default function ActivityTagsPage() {
  const { tags, addTag, updateTag, toggleTagStatus, deleteTag } = useBankActivityStore();
  const { hasButton, currentUser, currentUserAccount } = usePermission();

  // ─── 1.2 筛选区域状态 ───
  const [nameFilter, setNameFilter] = useState('');
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [timeRange, setTimeRange] = useState<[string, string]>(['', '']);
  const [updateTimeRange, setUpdateTimeRange] = useState<[string, string]>(['', '']);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);

  // ─── 两级城市选择器弹窗状态 ───
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);
  const [cityPickerTarget, setCityPickerTarget] = useState<'filter' | 'form'>('filter');
  const [activeProvinceTab, setActiveProvinceTab] = useState<string>(PROVINCE_CITY_DATA[0].province);

  // ─── 全局悬浮 Popover 状态（区域鼠标悬浮弹框） ───
  const [floatingPopover, setFloatingPopover] = useState<{
    title: string;
    icon: React.ReactNode;
    content: React.ReactNode;
    rect: DOMRect;
  } | null>(null);
  const popoverTimerRef = useRef<any>(null);

  const handleOpenPopover = (
    title: string,
    icon: React.ReactNode,
    content: React.ReactNode,
    rect: DOMRect
  ) => {
    if (popoverTimerRef.current) {
      clearTimeout(popoverTimerRef.current);
      popoverTimerRef.current = null;
    }
    setFloatingPopover({ title, icon, content, rect });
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

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ─── 删除确认弹窗 ───
  const [deleteTarget, setDeleteTarget] = useState<ActivityTagItem | null>(null);

  // ─── 2. 新增 / 3. 编辑活动标签弹窗状态 (截图 2) ───
  const [isTagModalOpen, setIsTagModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<ActivityTagItem | null>(null);
  const [tagFormData, setTagFormData] = useState<Partial<ActivityTagItem>>({
    tagName: '',
    tagCode: '',
    supportedChannel: '国通',
    channelActivityCode: '',
    headOfficeBankCode: '',
    bankBranches: [],
    isZhongyuanBank: false,
    isNeedAdditionalInfo: true,
    isPushNotification: false,
    isExportConfig: false,
    exportFields: [],
    merchantTypes: ['个体户', '企业'],
    accountTypes: ['对公', '对私法人'],
    settlementCycles: ['T1', 'D1'],
    region: [],
    customFields: [],
    status: 'active',
  });

  // ─── 1.5 配置告知书弹框状态 (截图 1) ───
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [noticeTargetTag, setNoticeTargetTag] = useState<ActivityTagItem | null>(null);
  const [noticeForm, setNoticeForm] = useState<{
    bankName: string;
    branches: string[];
    headNotice: BankNoticeItemConfig;
    branchNotices: BankNoticeItemConfig[];
  }>({
    bankName: '中原银行股份有限公司',
    branches: ['中原银行股份有限公司南阳分行', '中原银行股份有限公司商丘分行'],
    headNotice: {
      id: 'hn_1',
      name: '中原银行股份有限公司',
      isHeadBank: true,
      isPushNotice: false,
      noticeImageUrl: '',
    },
    branchNotices: [],
  });

  // 隐藏的图片上传文件选择器
  const imageUploadRef = useRef<HTMLInputElement | null>(null);
  const [uploadTargetNode, setUploadTargetNode] = useState<{ type: 'head' | 'branch'; branchId?: string } | null>(null);

  // ─── 多维筛选数据 ───
  const filteredTags = useMemo(() => {
    return tags.filter((t) => {
      // 1. 标签名称
      if (nameFilter && !t.tagName.toLowerCase().includes(nameFilter.toLowerCase().trim())) {
        return false;
      }
      // 2. 所属通道 (多选)
      if (selectedChannels.length > 0) {
        if (!selectedChannels.includes(t.supportedChannel)) {
          return false;
        }
      }
      // 3. 状态
      if (statusFilter && t.status !== statusFilter) {
        return false;
      }
      // 4. 创建时间
      if (timeRange[0] && t.createdAt < timeRange[0]) {
        return false;
      }
      if (timeRange[1] && t.createdAt > `${timeRange[1]} 23:59:59`) {
        return false;
      }
      // 5. 更新时间
      const tagUpdateTime = t.updateTime || t.updatedAt || t.createdAt;
      if (updateTimeRange[0] && tagUpdateTime < updateTimeRange[0]) {
        return false;
      }
      if (updateTimeRange[1] && tagUpdateTime > `${updateTimeRange[1]} 23:59:59`) {
        return false;
      }
      // 6. 区域 (两级筛选，多选)
      if (selectedCities.length > 0) {
        const tagCities = t.region || [];
        const matchesCity = selectedCities.some((sc) => tagCities.includes(sc) || tagCities.includes('全国'));
        if (!matchesCity) {
          return false;
        }
      }
      return true;
    });
  }, [tags, nameFilter, selectedChannels, statusFilter, timeRange, updateTimeRange, selectedCities]);

  const paginatedTags = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTags.slice(start, start + pageSize);
  }, [filteredTags, currentPage, pageSize]);

  // 重置筛选
  const handleResetFilters = () => {
    setNameFilter('');
    setSelectedChannels([]);
    setStatusFilter('');
    setTimeRange(['', '']);
    setUpdateTimeRange(['', '']);
    setSelectedCities([]);
    setCurrentPage(1);
  };

  // ─── 打开新建标签弹窗 (2. 新增活动标签) ───
  const handleOpenCreateModal = () => {
    setEditingTag(null);
    setTagFormData({
      tagName: '',
      tagCode: `TAG_${Date.now().toString(36).toUpperCase()}`,
      supportedChannel: '国通',
      channelActivityCode: '',
      headOfficeBankCode: '',
      bankBranches: [],
      isZhongyuanBank: false,
      isNeedAdditionalInfo: true,
      isExportConfig: false,
      exportFields: [],
      merchantTypes: ['个体户', '企业', '小微'],
      accountTypes: ['对公', '对私法人'],
      settlementCycles: ['T1', 'D1'],
      region: ['郑州市', '洛阳市'],
      customFields: [
        {
          id: `cf_${Date.now()}_1`,
          fieldName: '银行客户经理姓名',
          fieldType: '文本',
          isRequired: true,
          isLinkSystemField: true,
          linkSystemFieldName: '银行客户经理姓名',
          guotongReturn: 'cust_mgr_name',
        },
      ],
      isPushNotification: false,
      status: 'active',
    });
    setIsTagModalOpen(true);
  };

  // ─── 打开详情弹窗 ───
  const [detailTarget, setDetailTarget] = useState<ActivityTagItem | null>(null);
  const handleOpenDetailModal = (tag: ActivityTagItem) => {
    setDetailTarget(tag);
  };

  // 详情弹窗字段行（label + value）
  const DetailItem = ({
    label,
    value,
    mono,
    sm,
    chips,
    yesNo,
  }: {
    label: string;
    value?: React.ReactNode;
    mono?: boolean;
    sm?: boolean;
    chips?: string[];
    yesNo?: boolean;
    key?: React.Key;
  }) => (
    <div className="flex items-start gap-3">
      <span className="text-slate-500 dark:text-zinc-400 shrink-0 w-24 leading-6">{label}</span>
      <span
        className={`text-slate-700 dark:text-zinc-200 font-medium break-all ${
          mono ? 'font-mono text-[11px]' : sm ? 'text-[12px]' : ''
        }`}
      >
        {yesNo ? (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              value ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-500'
            }`}
          >
            {value ? '是' : '否'}
          </span>
        ) : chips && chips.length > 0 ? (
          <span className="flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <span
                key={c}
                className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-700/80 border border-slate-200 dark:border-zinc-600 text-slate-600 dark:text-zinc-300"
              >
                {c}
              </span>
            ))}
          </span>
        ) : (
          value
        )}
      </span>
    </div>
  );

  // 详情弹窗分区标题（左侧主色竖条）
  const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <div className="flex items-center gap-2 mb-3">
      <span className="w-1 h-4 rounded-full bg-primary-500" />
      <h4 className="text-[13px] font-bold text-slate-700 dark:text-zinc-200">{children}</h4>
    </div>
  );

  // ─── 打开编辑标签弹窗 (3. 编辑活动标签) ───
  const handleOpenEditModal = (tag: ActivityTagItem) => {
    setEditingTag(tag);
    setTagFormData({
      ...tag,
      exportFields: tag.exportFields ? [...tag.exportFields] : [],
      merchantTypes: tag.merchantTypes ? [...tag.merchantTypes] : ['个体户', '企业'],
      accountTypes: tag.accountTypes ? [...tag.accountTypes] : ['对公', '对私法人'],
      settlementCycles: tag.settlementCycles ? [...tag.settlementCycles] : ['T1', 'D1'],
      region: tag.region ? [...tag.region] : [],
      bankBranches: tag.bankBranches ? [...tag.bankBranches] : [],
      isPushNotification: tag.isPushNotification ?? false,
      customFields: tag.customFields ? tag.customFields.map((f) => ({ ...f })) : [],
    });
    setIsTagModalOpen(true);
  };

  // ─── 提交标签保存 ───
  const handleSaveTagForm = () => {
    if (!tagFormData.tagName?.trim()) {
      showToast('标签名称为必填项！', 'error');
      return;
    }
    if (!tagFormData.supportedChannel?.trim()) {
      showToast('适配通道为必填项！', 'error');
      return;
    }
    if (tagFormData.supportedChannel === '平安自收单' && (!tagFormData.bankBranches || tagFormData.bankBranches.length === 0)) {
      showToast('适配通道为平安自收单时，银行合作分行为必选项！', 'error');
      return;
    }
    if (tagFormData.isExportConfig && (!tagFormData.exportFields || tagFormData.exportFields.length === 0)) {
      showToast('开启活动导出字段配置时，导出字段为必选！', 'error');
      return;
    }

    if (editingTag) {
      updateTag(
        editingTag.id,
        {
          ...tagFormData,
          supportedChannel: editingTag.supportedChannel,
        },
        currentUserAccount || 'admin'
      );
      showToast(`活动标签【${tagFormData.tagName}】已成功更新！`, 'success');
    } else {
      addTag(tagFormData, currentUserAccount || 'admin');
      showToast(`已成功创建活动标签【${tagFormData.tagName}】！`, 'success');
    }

    setIsTagModalOpen(false);
  };

  // ─── 自定义字段增删改 ───
  const handleAddCustomField = () => {
    const newField: CustomFieldConfig = {
      id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fieldName: '',
      fieldType: '文本',
      isRequired: false,
      isLinkSystemField: false,
      linkSystemFieldName: '',
      guotongReturn: '',
    };
    setTagFormData({
      ...tagFormData,
      customFields: [...(tagFormData.customFields || []), newField],
    });
  };

  const handleRemoveCustomField = (id: string) => {
    setTagFormData({
      ...tagFormData,
      customFields: (tagFormData.customFields || []).filter((f) => f.id !== id),
    });
  };

  const handleCustomFieldChange = (id: string, key: keyof CustomFieldConfig, val: any) => {
    setTagFormData({
      ...tagFormData,
      customFields: (tagFormData.customFields || []).map((f) => (f.id === id ? { ...f, [key]: val } : f)),
    });
  };

  // ─── 1.5 配置告知书弹框 ───
  const handleOpenNoticeModal = (tag: ActivityTagItem) => {
    setNoticeTargetTag(tag);
    const existing = tag.noticeConfig;
    const initialBank = existing?.bankName || '中原银行股份有限公司';
    const initialBranches =
      existing?.branches || BANK_BRANCH_MAP[initialBank]?.slice(0, 2) || ['中原银行股份有限公司南阳分行', '中原银行股份有限公司商丘分行'];

    const initialHead = existing?.headNotice || {
      id: 'hn_head',
      name: initialBank,
      isHeadBank: true,
      isPushNotice: tag.isPushNotification || false,
      noticeImageUrl: '',
    };

    const initialBranchList =
      existing?.branchNotices && existing.branchNotices.length > 0
        ? existing.branchNotices
        : initialBranches.map((brName, idx) => ({
            id: `bn_${idx}_${Date.now()}`,
            name: brName,
            isHeadBank: false,
            isPushNotice: false,
            noticeImageUrl: '',
          }));

    setNoticeForm({
      bankName: initialBank,
      branches: initialBranches,
      headNotice: initialHead,
      branchNotices: initialBranchList,
    });

    setIsNoticeModalOpen(true);
  };

  // 切换所属银行时联动分行列表
  const handleNoticeBankChange = (newBank: string) => {
    const availableBranches = BANK_BRANCH_MAP[newBank] || [`${newBank}一级分行`, `${newBank}二级分行`];
    const defaultSelected = availableBranches.slice(0, 2);
    setNoticeForm({
      bankName: newBank,
      branches: defaultSelected,
      headNotice: {
        ...noticeForm.headNotice,
        name: newBank,
      },
      branchNotices: defaultSelected.map((bName, idx) => ({
        id: `bn_${idx}_${Date.now()}`,
        name: bName,
        isHeadBank: false,
        isPushNotice: false,
        noticeImageUrl: '',
      })),
    });
  };

  // 改变选中的分行时更新分行卡片列表
  const handleNoticeBranchesChange = (newBranches: string[]) => {
    const updatedBranchNotices: BankNoticeItemConfig[] = newBranches.map((bName) => {
      const exist = noticeForm.branchNotices.find((b) => b.name === bName);
      if (exist) return exist;
      return {
        id: `bn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: bName,
        isHeadBank: false,
        isPushNotice: false,
        noticeImageUrl: '',
      };
    });

    setNoticeForm({
      ...noticeForm,
      branches: newBranches,
      branchNotices: updatedBranchNotices,
    });
  };

  // 图片上传触发与处理
  const triggerImageUpload = (type: 'head' | 'branch', branchId?: string) => {
    setUploadTargetNode({ type, branchId });
    imageUploadRef.current?.click();
  };

  const handleImageFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTargetNode) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const url = evt.target?.result as string;
      if (uploadTargetNode.type === 'head') {
        setNoticeForm((prev) => ({
          ...prev,
          headNotice: {
            ...prev.headNotice,
            noticeImageUrl: url,
          },
        }));
      } else if (uploadTargetNode.type === 'branch' && uploadTargetNode.branchId) {
        setNoticeForm((prev) => ({
          ...prev,
          branchNotices: prev.branchNotices.map((b) =>
            b.id === uploadTargetNode.branchId ? { ...b, noticeImageUrl: url } : b
          ),
        }));
      }
      showToast('告知书图片已成功上传！', 'success');
      if (imageUploadRef.current) imageUploadRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  // 1.5 提交告知书配置
  const handleSaveNoticeConfig = () => {
    if (!noticeTargetTag) return;

    if (!noticeForm.bankName) {
      showToast('所属银行为必填项！', 'error');
      return;
    }

    // 校验：如果选择推送政策告知书，则告知书图片必传
    if (noticeForm.headNotice.isPushNotice && !noticeForm.headNotice.noticeImageUrl) {
      showToast(`请为【${noticeForm.headNotice.name}】上传政策告知书图片！`, 'error');
      return;
    }

    for (const br of noticeForm.branchNotices) {
      if (br.isPushNotice && !br.noticeImageUrl) {
        showToast(`请为【${br.name}】上传政策告知书图片！`, 'error');
        return;
      }
    }

    const hasAnyPush =
      noticeForm.headNotice.isPushNotice || noticeForm.branchNotices.some((b) => b.isPushNotice);

    const updatedPayload: Partial<ActivityTagItem> = {
      isPushNotification: hasAnyPush,
      noticeConfig: {
        bankName: noticeForm.bankName,
        branches: noticeForm.branches,
        headNotice: noticeForm.headNotice,
        branchNotices: noticeForm.branchNotices,
      },
    };

    updateTag(noticeTargetTag.id, updatedPayload, currentUserAccount || 'admin');
    showToast(`活动标签【${noticeTargetTag.tagName}】政策告知书配置已保存！`, 'success');
    setIsNoticeModalOpen(false);
  };

  // ─── 城市两级选择器逻辑 ───
  const handleToggleCitySelection = (cityName: string, target: 'filter' | 'form') => {
    if (target === 'filter') {
      setSelectedCities((prev) =>
        prev.includes(cityName) ? prev.filter((c) => c !== cityName) : [...prev, cityName]
      );
    } else {
      const prev = tagFormData.region || [];
      const updated = prev.includes(cityName) ? prev.filter((c) => c !== cityName) : [...prev, cityName];
      setTagFormData({ ...tagFormData, region: updated });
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
      const current = tagFormData.region || [];
      const hasAll = allProvCities.every((c) => current.includes(c));
      const updated = hasAll
        ? current.filter((c) => !allProvCities.includes(c))
        : Array.from(new Set([...current, ...allProvCities]));
      setTagFormData({ ...tagFormData, region: updated });
    }
  };

  // ─── 导出 Excel 标签列表 ───
  const handleExportExcel = () => {
    if (filteredTags.length === 0) {
      showToast('暂无标签数据可导出！', 'info');
      return;
    }

    const data = filteredTags.map((t, idx) => ({
      '序号': idx + 1,
      '标签名称': t.tagName,
      '标签编码': t.tagCode,
      '支持通道': t.supportedChannel,
      '是否中原银行活动': t.isZhongyuanBank ? '是' : '否',
      '是否推送告知书': t.isPushNotification ? '是' : '否',
      '状态': t.status === 'active' ? '启用' : '已停用',
      '创建人': t.creator || 'admin',
      '创建时间': t.createdAt,
      '更新时间': t.updateTime || t.updatedAt || t.createdAt,
      '区域': (t.region || []).join('、') || '全国',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '活动标签列表');
    XLSX.writeFile(wb, `活动标签列表_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条活动标签数据！`, 'success');
  };

  return (
    <div className="space-y-5 relative text-xs">
      {/* 隐藏的图片上传 input */}
      <input
        type="file"
        ref={imageUploadRef}
        onChange={handleImageFileSelected}
        accept="image/png,image/jpeg,image/jpg"
        className="hidden"
      />

      {/* Toast 提示 */}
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
      {/* 1.2 筛选区域（标签名称、所属通道多选、状态MD3单选、创建时间、更新时间、区域两级多选） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* 标签名称 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              标签名称
            </label>
            <div className="relative">
              <input
                type="text"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder="请输入标签名称..."
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs transition-all placeholder:text-slate-400"
              />
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 所属通道 (多选) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属通道 (多选)
            </label>
            <MultiSelect
              options={CHANNEL_OPTIONS}
              value={selectedChannels}
              onChange={setSelectedChannels}
              placeholder="全部通道"
              searchable={true}
            />
          </div>

          {/* 状态 (MD3 风格单选下拉框) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              状态
            </label>
            <MD3SingleSelect
              options={STATUS_FILTER_OPTIONS}
              value={statusFilter}
              onChange={setStatusFilter}
              placeholder="全部状态"
            />
          </div>

          {/* 创建时间 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              创建时间
            </label>
            <DateRangePicker
              startDate={timeRange[0]}
              endDate={timeRange[1]}
              onChange={(s, e) => setTimeRange([s, e])}
            />
          </div>

          {/* 更新时间 */}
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

          {/* 区域 (省市两级且支持多选) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              区域 (两级多选)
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
                  ? '全部区域 (默认全国)'
                  : `已选择 ${selectedCities.length} 个区域 (${selectedCities.slice(0, 2).join('、')}${
                      selectedCities.length > 2 ? '等' : ''
                    })`}
              </span>
              <MapPin size={14} className="text-primary-500 shrink-0 ml-1" />
            </button>
          </div>
        </div>

        {/* 筛选按钮操作栏 */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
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
      {/* 1.1 列表上方操作栏（删除页面标题，把导出和创建标签放到列表上方） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300">
          <ListFilter size={16} className="text-primary-500" />
          <span className="font-bold text-sm text-slate-900 dark:text-white">活动标签列表</span>
          <span className="text-slate-400 dark:text-zinc-500 font-normal">
            (共 <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">{filteredTags.length}</strong> 条记录)
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* 创建活动标签 */}
          {hasButton('btn:bank-act:tag:add') && (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={14} />
              创建活动标签
            </button>
          )}

          {/* 导出标签列表 */}
          {hasButton('btn:bank-act:tag:export') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出
            </button>
          )}
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1.3 列表内容与字段顺序严格对齐 */}
      {/* 标签名称 | 标签编码 | 支持通道 | 是否中原银行活动 | 是否推送告知书 | 状态 | 创建人 | 创建时间 | 更新时间 | 区域 | 操作 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3 w-48">标签名称</th>
                <th className="p-3 w-40 font-mono">标签编码</th>
                <th className="p-3 w-28">支持通道</th>
                <th className="p-3 text-center w-32">是否中原银行活动</th>
                <th className="p-3 text-center w-28">是否推送告知书</th>
                <th className="p-3 text-center w-24">状态</th>
                <th className="p-3 w-24">创建人</th>
                <th className="p-3 w-36 font-mono">创建时间</th>
                <th className="p-3 w-36 font-mono">更新时间</th>
                <th className="p-3 w-44">区域</th>
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l w-48">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedTags.length > 0 ? (
                paginatedTags.map((tag) => {
                  const tagRegions = tag.region || [];
                  return (
                    <tr key={tag.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30">
                      {/* 1. 标签名称 */}
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-1.5">
                          <Tag size={13} className="text-primary-500 shrink-0" />
                          <span>{tag.tagName}</span>
                        </div>
                      </td>

                      {/* 2. 标签编码 */}
                      <td className="p-3 font-mono text-purple-600 dark:text-purple-400 font-semibold">
                        {tag.tagCode}
                      </td>

                      {/* 3. 支持通道 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold text-[11px] border border-blue-200/60 dark:border-blue-800/60">
                          {tag.supportedChannel}
                        </span>
                      </td>

                      {/* 4. 是否中原银行活动 */}
                      <td className="p-3 text-center">
                        {tag.isZhongyuanBank ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <CheckCircle size={11} />
                            是
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
                            否
                          </span>
                        )}
                      </td>

                      {/* 5. 是否推送告知书 */}
                      <td className="p-3 text-center">
                        {tag.isPushNotification ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            <CheckCircle size={11} />
                            是
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
                            否
                          </span>
                        )}
                      </td>

                      {/* 6. 状态 */}
                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            tag.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${tag.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          {tag.status === 'active' ? '启用' : '已停用'}
                        </span>
                      </td>

                      {/* 7. 创建人 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {tag.creator || 'admin'}
                      </td>

                      {/* 8. 创建时间 */}
                      <td className="p-3 font-mono text-slate-500 text-[11px]">
                        {tag.createdAt}
                      </td>

                      {/* 更新时间 */}
                      <td className="p-3 font-mono text-slate-500 text-[11px]">
                        {tag.updateTime || tag.updatedAt || tag.createdAt}
                      </td>

                      {/* 9. 区域 (鼠标悬浮支持弹框显示所有内容) */}
                      <td className="p-3">
                        <div
                          className="inline-flex items-center gap-1.5 cursor-pointer group"
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            handleOpenPopover(
                              '适用区域详情',
                              <MapPin size={15} className="text-amber-500 shrink-0" />,
                              <div className="space-y-2">
                                <div className="text-slate-600 dark:text-zinc-300 text-xs font-semibold">
                                  活动标签【<span className="text-slate-900 dark:text-white font-bold">{tag.tagName}</span>】覆盖区域：
                                </div>
                                <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                                  {tagRegions.length > 0 ? (
                                    tagRegions.map((city) => (
                                      <span
                                        key={city}
                                        className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 rounded-lg text-xs font-medium"
                                      >
                                        {city}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium">
                                      全国通用
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 dark:text-zinc-500 text-right pt-1.5 border-t border-slate-100 dark:border-zinc-800">
                                  共覆盖 <strong className="text-amber-600 dark:text-amber-400 font-bold font-mono">{tagRegions.length > 0 ? tagRegions.length : '全'}</strong> 个区域
                                </div>
                              </div>,
                              rect
                            );
                          }}
                          onMouseLeave={handleClosePopover}
                        >
                          <MapPin size={13} className="text-amber-500 shrink-0 group-hover:scale-110 transition-transform" />
                          <span className="text-slate-700 dark:text-zinc-200 font-medium group-hover:text-primary-600 dark:group-hover:text-primary-400 group-hover:underline">
                            {tagRegions.length > 0 ? tagRegions.slice(0, 2).join('、') : '全国'}
                          </span>
                          {tagRegions.length > 2 && (
                            <span className="px-1.5 py-0.2 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold rounded-md group-hover:bg-amber-100 dark:group-hover:bg-amber-900/80 transition-colors">
                              +{tagRegions.length - 2}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 10. 操作 (1.4 编辑、停用/启用、删除、配置告知书) */}
                      <td className="p-3 text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-l">
                        <div className="flex items-center justify-center gap-2">
                          {/* 详情 */}
                          <button
                            type="button"
                            onClick={() => handleOpenDetailModal(tag)}
                            className="text-slate-600 hover:text-slate-700 dark:text-zinc-300 dark:hover:text-white font-semibold text-[11px] hover:underline cursor-pointer"
                          >
                            详情
                          </button>

                          {/* 编辑 */}
                          {hasButton('btn:bank-act:tag:edit') && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(tag)}
                              className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold text-[11px] hover:underline cursor-pointer"
                            >
                              编辑
                            </button>
                          )}

                          {/* 停用 / 启用 */}
                          {hasButton('btn:bank-act:tag:toggle-status') && (
                            <button
                              type="button"
                              onClick={() => {
                                toggleTagStatus(tag.id);
                                showToast(
                                  `标签【${tag.tagName}】状态已切换为「${tag.status === 'active' ? '已停用' : '启用'}」！`,
                                  'info'
                                );
                              }}
                              className={`font-semibold text-[11px] hover:underline cursor-pointer ${
                                tag.status === 'active'
                                  ? 'text-amber-600 hover:text-amber-700 dark:text-amber-400'
                                  : 'text-emerald-600 hover:text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {tag.status === 'active' ? '停用' : '启用'}
                            </button>
                          )}

                          {/* 删除 */}
                          {hasButton('btn:bank-act:tag:delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(tag)}
                              className="text-rose-500 hover:text-rose-600 font-semibold text-[11px] hover:underline cursor-pointer"
                            >
                              删除
                            </button>
                          )}

                          {/* 1.5 配置告知书 */}
                          <button
                            type="button"
                            onClick={() => handleOpenNoticeModal(tag)}
                            className="text-purple-600 hover:text-purple-700 dark:text-purple-400 font-semibold text-[11px] hover:underline cursor-pointer"
                          >
                            配置告知书
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-400 italic">
                    暂无匹配的活动标签数据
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
            totalItems={filteredTags.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1.5 配置告知书弹框（全量 MD3 风格化实现） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isNoticeModalOpen && noticeTargetTag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-xl w-full p-6 space-y-4 text-xs max-h-[90vh] flex flex-col">
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                配置告知书
              </h3>
              <button
                type="button"
                onClick={() => setIsNoticeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* 弹窗内容区 */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {/* 银行活动名称 (不可修改) */}
              <div>
                <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                  银行活动名称
                </label>
                <input
                  type="text"
                  readOnly
                  value={noticeTargetTag.tagName}
                  className="w-full px-3.5 py-2 bg-slate-100 dark:bg-zinc-800/80 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-medium cursor-not-allowed text-xs"
                />
              </div>

              {/* 所属通道 (不可修改) */}
              <div>
                <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                  所属通道
                </label>
                <input
                  type="text"
                  readOnly
                  value={noticeTargetTag.supportedChannel}
                  className="w-full px-3.5 py-2 bg-slate-100 dark:bg-zinc-800/80 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-medium cursor-not-allowed text-xs"
                />
              </div>

              {/* * 所属银行 (MD3 单选下拉) */}
              <div>
                <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                  <span className="text-rose-500 mr-0.5">*</span>所属银行
                </label>
                <MD3SingleSelect
                  options={BANK_NAME_OPTIONS.map((b) => ({
                    value: b,
                    label: b,
                    icon: <Building2 size={13} className="text-primary-500 shrink-0" />,
                  }))}
                  value={noticeForm.bankName}
                  onChange={handleNoticeBankChange}
                  placeholder="请选择所属银行"
                  searchable={true}
                  prefixIcon={<Building2 size={14} />}
                />
              </div>

              {/* * 总行对应分行名称 (MD3 多选下拉) */}
              <div>
                <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                  <span className="text-rose-500 mr-0.5">*</span>总行对应分行名称
                </label>
                <MultiSelect
                  options={(BANK_BRANCH_MAP[noticeForm.bankName] || ['总行一级分行', '总行二级分行']).map((br) => ({
                    value: br,
                    label: br,
                  }))}
                  value={noticeForm.branches}
                  onChange={handleNoticeBranchesChange}
                  placeholder="请选择总行对应分行名称..."
                  searchable={true}
                />
              </div>

              {/* 各机构告知书配置 分隔线 */}
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-zinc-800"></div>
                <span className="flex-shrink mx-3 text-slate-400 dark:text-zinc-500 text-[11px] font-semibold">
                  各机构告知书配置
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-zinc-800"></div>
              </div>

              {/* 各机构卡片列表 (一级银行级别 + 二级分行级别) */}
              <div className="space-y-3">
                {/* 1. 一级：总行级别卡片 */}
                <div className="border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 bg-white dark:bg-zinc-900 shadow-2xs space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                    {noticeForm.headNotice.name}
                  </h4>
                  <div className="grid grid-cols-2 gap-4 items-start">
                    {/* 是否推送政策告知书 (MD3 Radio) */}
                    <div>
                      <label className="block text-slate-600 dark:text-zinc-400 mb-2 font-medium">
                        是否推送政策告知书
                      </label>
                      <div className="flex items-center gap-4 pt-0.5">
                        <MD3Radio
                          checked={noticeForm.headNotice.isPushNotice === true}
                          onChange={() =>
                            setNoticeForm({
                              ...noticeForm,
                              headNotice: { ...noticeForm.headNotice, isPushNotice: true },
                            })
                          }
                          label="是"
                        />
                        <MD3Radio
                          checked={noticeForm.headNotice.isPushNotice === false}
                          onChange={() =>
                            setNoticeForm({
                              ...noticeForm,
                              headNotice: { ...noticeForm.headNotice, isPushNotice: false },
                            })
                          }
                          label="否"
                        />
                      </div>
                    </div>

                    {/* 政策告知书上传框 */}
                    <div>
                      <label className="block text-slate-600 dark:text-zinc-400 mb-2 font-medium">
                        政策告知书 {noticeForm.headNotice.isPushNotice && <span className="text-rose-500">*</span>}
                      </label>
                      {noticeForm.headNotice.noticeImageUrl ? (
                        <div className="relative group w-24 h-24 rounded-2xl border border-slate-200 dark:border-zinc-700 overflow-hidden bg-slate-50 dark:bg-zinc-800 shadow-2xs">
                          <img
                            src={noticeForm.headNotice.noticeImageUrl}
                            alt="政策告知书"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                            <button
                              type="button"
                              onClick={() => triggerImageUpload('head')}
                              className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-white cursor-pointer"
                              title="重新上传"
                            >
                              <Upload size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setNoticeForm({
                                  ...noticeForm,
                                  headNotice: { ...noticeForm.headNotice, noticeImageUrl: '' },
                                })
                              }
                              className="p-1.5 bg-rose-600/80 hover:bg-rose-600 rounded-lg text-white cursor-pointer"
                              title="删除"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => triggerImageUpload('head')}
                          className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-primary-500 bg-slate-50/50 dark:bg-zinc-800/40 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-slate-400 hover:text-primary-600"
                        >
                          <Plus size={18} />
                          <span className="text-[11px] font-medium">上传</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. 二级：各分行级别卡片 */}
                {noticeForm.branchNotices.map((br) => (
                  <div
                    key={br.id}
                    className="border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 bg-white dark:bg-zinc-900 shadow-2xs space-y-3"
                  >
                    <h4 className="font-bold text-slate-900 dark:text-white text-xs">{br.name}</h4>
                    <div className="grid grid-cols-2 gap-4 items-start">
                      {/* 是否推送政策告知书 (MD3 Radio) */}
                      <div>
                        <label className="block text-slate-600 dark:text-zinc-400 mb-2 font-medium">
                          是否推送政策告知书
                        </label>
                        <div className="flex items-center gap-4 pt-0.5">
                          <MD3Radio
                            checked={br.isPushNotice === true}
                            onChange={() =>
                              setNoticeForm({
                                ...noticeForm,
                                branchNotices: noticeForm.branchNotices.map((b) =>
                                  b.id === br.id ? { ...b, isPushNotice: true } : b
                                ),
                              })
                            }
                            label="是"
                          />
                          <MD3Radio
                            checked={br.isPushNotice === false}
                            onChange={() =>
                              setNoticeForm({
                                ...noticeForm,
                                branchNotices: noticeForm.branchNotices.map((b) =>
                                  b.id === br.id ? { ...b, isPushNotice: false } : b
                                ),
                              })
                            }
                            label="否"
                          />
                        </div>
                      </div>

                      {/* 政策告知书上传框 */}
                      <div>
                        <label className="block text-slate-600 dark:text-zinc-400 mb-2 font-medium">
                          政策告知书 {br.isPushNotice && <span className="text-rose-500">*</span>}
                        </label>
                        {br.noticeImageUrl ? (
                          <div className="relative group w-24 h-24 rounded-2xl border border-slate-200 dark:border-zinc-700 overflow-hidden bg-slate-50 dark:bg-zinc-800 shadow-2xs">
                            <img src={br.noticeImageUrl} alt="政策告知书" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                              <button
                                type="button"
                                onClick={() => triggerImageUpload('branch', br.id)}
                                className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-white cursor-pointer"
                                title="重新上传"
                              >
                                <Upload size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setNoticeForm({
                                    ...noticeForm,
                                    branchNotices: noticeForm.branchNotices.map((b) =>
                                      b.id === br.id ? { ...b, noticeImageUrl: '' } : b
                                    ),
                                  })
                                }
                                className="p-1.5 bg-rose-600/80 hover:bg-rose-600 rounded-lg text-white cursor-pointer"
                                title="删除"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onClick={() => triggerImageUpload('branch', br.id)}
                            className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-primary-500 bg-slate-50/50 dark:bg-zinc-800/40 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-slate-400 hover:text-primary-600"
                          >
                            <Plus size={18} />
                            <span className="text-[11px] font-medium">上传</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 弹窗底部 */}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsNoticeModalOpen(false)}
                className="px-4 py-2 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveNoticeConfig}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs cursor-pointer transition-colors"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 2 & 3. 创建 / 编辑活动标签模态框（全量组件采用 MD3 规范实现） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isTagModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-5xl w-full p-6 space-y-5 text-xs max-h-[90vh] flex flex-col">
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingTag ? '编辑活动标签' : '创建活动标签'}
              </h3>
              <button
                type="button"
                onClick={() => setIsTagModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* 弹窗主体内容（可垂直滚动，严禁横向滚动） */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-6 pr-2">
              {/* ─── 模块 1: 基础信息 ─── */}
              <div className="space-y-4">
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-200 dark:border-zinc-800"></div>
                  <span className="flex-shrink mx-3 text-slate-700 dark:text-zinc-300 font-bold text-xs">
                    基础信息
                  </span>
                  <div className="flex-grow border-t border-slate-200 dark:border-zinc-800"></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* * 标签名称 */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                      <span className="text-rose-500 mr-0.5">*</span>标签名称
                    </label>
                    <input
                      type="text"
                      value={tagFormData.tagName || ''}
                      onChange={(e) => setTagFormData({ ...tagFormData, tagName: e.target.value })}
                      placeholder="请输入标签名称"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs transition-all placeholder:text-slate-400"
                    />
                  </div>

                  {/* * 所属通道 (MD3 风格单选，编辑状态下禁止编辑) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                      <span className="text-rose-500 mr-0.5">*</span>所属通道
                      {editingTag && (
                        <span className="text-[11px] text-slate-400 font-normal ml-1">
                          (禁止编辑)
                        </span>
                      )}
                    </label>
                    <MD3SingleSelect
                      options={CHANNEL_OPTIONS}
                      value={tagFormData.supportedChannel || '国通'}
                      disabled={!!editingTag}
                      onChange={(ch) =>
                        setTagFormData((prev) => ({
                          ...prev,
                          supportedChannel: ch,
                          // 切换为非平安自收单通道时清空已选分行
                          bankBranches: ch === '平安自收单' ? prev.bankBranches : [],
                        }))
                      }
                      placeholder="请选择所属通道"
                    />
                  </div>

                  {/* 通道活动编号 */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                      通道活动编号
                    </label>
                    <input
                      type="text"
                      value={tagFormData.channelActivityCode || ''}
                      onChange={(e) => setTagFormData({ ...tagFormData, channelActivityCode: e.target.value })}
                      placeholder="请输入通道活动编号，多个以 | 分隔"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs font-mono transition-all placeholder:text-slate-400"
                    />
                    <span className="text-[11px] text-slate-400 mt-1 block">支持输入多个，以 | 分隔</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                  {/* 总行联行号 */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                      总行联行号
                    </label>
                    <input
                      type="text"
                      value={tagFormData.headOfficeBankCode || ''}
                      onChange={(e) => setTagFormData({ ...tagFormData, headOfficeBankCode: e.target.value })}
                      placeholder="请输入总行联行号，多个以 | 分隔"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs font-mono transition-all placeholder:text-slate-400"
                    />
                    <span className="text-[11px] text-slate-400 mt-1 block">支持输入多个，以 | 分隔</span>
                  </div>

                  {/* 银行合作分行 (多选，仅适配通道 = 平安自收单 时显示) */}
                  {tagFormData.supportedChannel === '平安自收单' && (
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                      <span className="text-rose-500 mr-0.5">*</span>
                      银行合作分行
                    </label>
                    <MultiSelect
                      options={BANK_PARTNER_BRANCH_OPTIONS}
                      value={tagFormData.bankBranches || []}
                      onChange={(vals) => setTagFormData({ ...tagFormData, bankBranches: vals })}
                      placeholder="请选择银行合作分行（必选，可多选）"
                    />
                  </div>
                  )}

                  {/* 是否中原银行活动 (MD3 Radio) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-2.5 font-medium">
                      是否中原银行活动
                    </label>
                    <div className="flex items-center gap-4 pt-0.5">
                      <MD3Radio
                        checked={tagFormData.isZhongyuanBank === true}
                        onChange={() => setTagFormData({ ...tagFormData, isZhongyuanBank: true })}
                        label="是"
                      />
                      <MD3Radio
                        checked={tagFormData.isZhongyuanBank === false}
                        onChange={() => setTagFormData({ ...tagFormData, isZhongyuanBank: false })}
                        label="否"
                      />
                    </div>
                  </div>

                  {/* 2.3 是否需要附加信息 (MD3 Radio) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-2.5 font-medium">
                      是否需要附加信息
                    </label>
                    <div className="flex items-center gap-4 pt-0.5">
                      <MD3Radio
                        checked={tagFormData.isNeedAdditionalInfo === true}
                        onChange={() => setTagFormData({ ...tagFormData, isNeedAdditionalInfo: true })}
                        label="是"
                      />
                      <MD3Radio
                        checked={tagFormData.isNeedAdditionalInfo === false}
                        onChange={() => setTagFormData({ ...tagFormData, isNeedAdditionalInfo: false })}
                        label="否"
                      />
                    </div>
                  </div>

                  {/* 是否推送告知书 (MD3 Radio) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-2.5 font-medium">
                      是否推送告知书
                    </label>
                    <div className="flex items-center gap-4 pt-0.5">
                      <MD3Radio
                        checked={tagFormData.isPushNotification === true}
                        onChange={() => setTagFormData({ ...tagFormData, isPushNotification: true })}
                        label="是"
                      />
                      <MD3Radio
                        checked={tagFormData.isPushNotification === false || tagFormData.isPushNotification === undefined}
                        onChange={() => setTagFormData({ ...tagFormData, isPushNotification: false })}
                        label="否"
                      />
                    </div>
                  </div>
                </div>

                {/* 2.5 活动导出字段配置 (MD3 Radio) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-2.5 font-medium">
                      活动导出字段配置
                    </label>
                    <div className="flex items-center gap-4 pt-0.5">
                      <MD3Radio
                        checked={tagFormData.isExportConfig === true}
                        onChange={() => setTagFormData({ ...tagFormData, isExportConfig: true })}
                        label="是"
                      />
                      <MD3Radio
                        checked={tagFormData.isExportConfig === false}
                        onChange={() => setTagFormData({ ...tagFormData, isExportConfig: false, exportFields: [] })}
                        label="否"
                      />
                    </div>
                  </div>

                  {/* 2.5 & 2.6 导出字段 (多选) */}
                  {tagFormData.isExportConfig && (
                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                        <span className="text-rose-500 mr-0.5">*</span>导出字段 (多选)
                      </label>
                      <MultiSelect
                        options={EXPORT_FIELD_OPTIONS}
                        value={tagFormData.exportFields || []}
                        onChange={(fields) => setTagFormData({ ...tagFormData, exportFields: fields })}
                        placeholder="请选择导出字段"
                        searchable={true}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* ─── 模块 2: 适用范围 (商户性质、账户类型、结算周期、区域) ─── */}
              <div className="space-y-4 pt-2">
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-200 dark:border-zinc-800"></div>
                  <span className="flex-shrink mx-3 text-slate-700 dark:text-zinc-300 font-bold text-xs">
                    适用范围
                  </span>
                  <div className="flex-grow border-t border-slate-200 dark:border-zinc-800"></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* 商户性质 (个体户、企业、小微) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                      商户性质
                    </label>
                    <MultiSelect
                      options={MERCHANT_TYPE_OPTIONS}
                      value={tagFormData.merchantTypes || []}
                      onChange={(types) => setTagFormData({ ...tagFormData, merchantTypes: types })}
                      placeholder="请选择商户性质"
                    />
                  </div>

                  {/* 账户类型 (对公、对私法人、对私非法人) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                      账户类型
                    </label>
                    <MultiSelect
                      options={ACCOUNT_TYPE_OPTIONS}
                      value={tagFormData.accountTypes || []}
                      onChange={(types) => setTagFormData({ ...tagFormData, accountTypes: types })}
                      placeholder="请选择账户类型"
                    />
                  </div>

                  {/* 结算周期 (T1、D1、D0) */}
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                      结算周期
                    </label>
                    <MultiSelect
                      options={SETTLEMENT_CYCLE_OPTIONS}
                      value={tagFormData.settlementCycles || []}
                      onChange={(cycles) => setTagFormData({ ...tagFormData, settlementCycles: cycles })}
                      placeholder="请选择结算周期"
                    />
                  </div>
                </div>

                {/* 区域 (两级省市多选) */}
                <div>
                  <label className="block text-slate-700 dark:text-zinc-300 mb-1.5 font-medium">
                    区域 (支持省市两级多选)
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
                      选择区域 ({tagFormData.region?.length || 0} 个)
                    </button>
                    <input
                      type="text"
                      readOnly
                      value={(tagFormData.region || []).join('、')}
                      placeholder="点击左侧按钮快速选择省份与地级市..."
                      className="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs text-slate-600 dark:text-zinc-300"
                    />
                  </div>
                </div>
              </div>

              {/* ─── 模块 3: 附加信息 (2.4 当是否需要附加信息为「是」时展示) ─── */}
              {tagFormData.isNeedAdditionalInfo && (
                <div className="space-y-4 pt-2">
                  <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-slate-200 dark:border-zinc-800"></div>
                    <span className="flex-shrink mx-3 text-slate-700 dark:text-zinc-300 font-bold text-xs">
                      附加信息
                    </span>
                    <div className="flex-grow border-t border-slate-200 dark:border-zinc-800"></div>
                  </div>

                  {/* + 添加自定义字段 按钮 */}
                  <div>
                    <button
                      type="button"
                      onClick={handleAddCustomField}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-zinc-700 rounded-xl font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <Plus size={14} />
                      添加自定义字段
                    </button>
                  </div>

                  {/* 附加信息字段列表（12 列响应式栅格，无横向溢出） */}
                  <div className="space-y-3">
                    {(tagFormData.customFields || []).map((f) => (
                      <div
                        key={f.id}
                        className="p-4 bg-slate-50/80 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/90 dark:border-zinc-700/80 shadow-2xs"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                          {/* 1. 字段名称 (2列) */}
                          <div className="sm:col-span-2 min-w-0">
                            <label className="block text-slate-600 dark:text-zinc-400 mb-1 font-medium truncate">
                              字段名称
                            </label>
                            <input
                              type="text"
                              value={f.fieldName}
                              onChange={(e) => handleCustomFieldChange(f.id, 'fieldName', e.target.value)}
                              placeholder="字段名称"
                              className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs transition-all placeholder:text-slate-400"
                            />
                          </div>

                          {/* 2. 字段类型 (2列) */}
                          <div className="sm:col-span-2 min-w-0">
                            <label className="block text-slate-600 dark:text-zinc-400 mb-1 font-medium truncate">
                              字段类型
                            </label>
                            <MD3SingleSelect
                              options={FIELD_TYPE_OPTIONS}
                              value={f.fieldType}
                              onChange={(val) => handleCustomFieldChange(f.id, 'fieldType', val)}
                              placeholder="字段类型"
                            />
                          </div>

                          {/* 3. 是否必填 (1列) */}
                          <div className="sm:col-span-1 min-w-0 flex flex-col items-center">
                            <label className="block text-slate-600 dark:text-zinc-400 mb-2 font-medium text-center truncate">
                              是否必填
                            </label>
                            <div className="flex justify-center h-[34px] items-center">
                              <button
                                type="button"
                                onClick={() => handleCustomFieldChange(f.id, 'isRequired', !f.isRequired)}
                                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                                  f.isRequired ? 'bg-primary-500' : 'bg-slate-300 dark:bg-zinc-700'
                                }`}
                              >
                                <div
                                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                                    f.isRequired ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* 4. 关联系统字段 (1列) */}
                          <div className="sm:col-span-1 min-w-0 flex flex-col items-center">
                            <label className="block text-slate-600 dark:text-zinc-400 mb-2 font-medium text-center truncate">
                              关联系统字段
                            </label>
                            <div className="flex justify-center h-[34px] items-center">
                              <button
                                type="button"
                                onClick={() =>
                                  handleCustomFieldChange(f.id, 'isLinkSystemField', !f.isLinkSystemField)
                                }
                                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                                  f.isLinkSystemField ? 'bg-primary-500' : 'bg-slate-300 dark:bg-zinc-700'
                                }`}
                              >
                                <div
                                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                                    f.isLinkSystemField ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* 5. 关联字段名 (2列) */}
                          <div className="sm:col-span-2 min-w-0">
                            <label className="block text-slate-600 dark:text-zinc-400 mb-1 font-medium truncate">
                              关联字段名
                            </label>
                            <MD3SingleSelect
                              disabled={!f.isLinkSystemField}
                              options={LINK_FIELD_OPTIONS.map((lfo) => ({ value: lfo, label: lfo }))}
                              value={f.linkSystemFieldName || ''}
                              onChange={(val) => handleCustomFieldChange(f.id, 'linkSystemFieldName', val)}
                              placeholder="选择关联字段"
                              searchable={true}
                            />
                          </div>

                          {/* 6. 国通返回 (3列，给足宽度展示全称) */}
                          <div className="sm:col-span-3 min-w-0">
                            <label className="block text-slate-600 dark:text-zinc-400 mb-1 font-medium truncate">
                              国通返回
                            </label>
                            <MD3SingleSelect
                              options={GUOTONG_RETURN_OPTIONS}
                              value={f.guotongReturn || ''}
                              onChange={(val) => handleCustomFieldChange(f.id, 'guotongReturn', val)}
                              placeholder="请选择返回字段"
                              emptyText="暂无数据"
                              searchable={true}
                            />
                          </div>

                          {/* 7. 操作 (1列) */}
                          <div className="sm:col-span-1 min-w-0 flex items-center justify-center h-[34px]">
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomField(f.id)}
                              className="text-rose-500 hover:text-rose-600 flex items-center gap-1 text-xs font-semibold cursor-pointer px-2 py-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title="删除此字段"
                            >
                              <MinusCircle size={15} />
                              <span>删除</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 弹窗底部操作 */}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsTagModalOpen(false)}
                className="px-4 py-2 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveTagForm}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs cursor-pointer transition-colors"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 区域两级选择器弹窗（支持全选该省全部城市） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isCityPickerOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-5 space-y-4 text-xs max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <MapPin size={17} className="text-primary-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  选择区域 (两级省市结构)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCityPickerOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* 两级选择主体 */}
            <div className="flex-1 flex border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden min-h-[360px]">
              {/* 左侧省份列表 */}
              <div className="w-1/3 border-r border-slate-200 dark:border-zinc-800 overflow-y-auto bg-slate-50 dark:bg-zinc-800/40 divide-y divide-slate-100 dark:divide-zinc-800">
                {PROVINCE_CITY_DATA.map((prov) => {
                  const isActive = activeProvinceTab === prov.province;
                  const currentSelected =
                    cityPickerTarget === 'filter' ? selectedCities : tagFormData.region || [];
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
                    cityPickerTarget === 'filter' ? selectedCities : tagFormData.region || [];
                  const isAllSelected = currentProvData.cities.every((c) => currentSelected.includes(c));

                  return (
                    <>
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
                  {cityPickerTarget === 'filter' ? selectedCities.length : (tagFormData.region || []).length}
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
                      setTagFormData({ ...tagFormData, region: [] });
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
      {/* 活动标签详情弹窗（只读） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">活动标签详情</h3>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer transition-colors"
                title="关闭"
              >
                <X size={18} />
              </button>
            </div>

            {/* 详情内容 */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs">
              {/* 基础信息 */}
              <section className="rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-4">
                <SectionTitle>基础信息</SectionTitle>
                <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                  <DetailItem label="标签名称" value={detailTarget.tagName} />
                  <DetailItem label="标签编码" value={detailTarget.tagCode} mono />
                  <DetailItem label="支持通道" value={detailTarget.supportedChannel} />
                  <DetailItem label="通道活动编号" value={detailTarget.channelActivityCode || '-'} />
                  <DetailItem label="总行联行号" value={detailTarget.headOfficeBankCode || '-'} />
                  <DetailItem
                    label="状态"
                    yesNo={false}
                    value={
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        detailTarget.status === 'active'
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-500'
                      }`}>
                        {detailTarget.status === 'active' ? '启用' : '停用'}
                      </span>
                    }
                  />
                </div>
              </section>

              {/* 银行合作与导出 */}
              <section className="rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-4">
                <SectionTitle>银行合作与导出</SectionTitle>
                <div className="grid grid-cols-1 gap-y-3">
                  <DetailItem
                    label="银行合作分行"
                    chips={detailTarget.bankBranches && detailTarget.bankBranches.length > 0 ? detailTarget.bankBranches : undefined}
                  />
                  <DetailItem label="是否中原银行活动" yesNo value={detailTarget.isZhongyuanBank} />
                  <DetailItem label="是否需附加信息" yesNo value={detailTarget.isNeedAdditionalInfo} />
                  <DetailItem label="是否推送告知书" yesNo value={detailTarget.isPushNotification} />
                  <DetailItem label="是否导出字段配置" yesNo value={detailTarget.isExportConfig} />
                  <DetailItem
                    label="导出字段"
                    chips={detailTarget.exportFields && detailTarget.exportFields.length > 0 ? detailTarget.exportFields : undefined}
                  />
                </div>
              </section>

              {/* 适用范围 */}
              <section className="rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-4">
                <SectionTitle>适用范围</SectionTitle>
                <div className="grid grid-cols-1 gap-y-3">
                  <DetailItem
                    label="商户性质"
                    chips={detailTarget.merchantTypes && detailTarget.merchantTypes.length > 0 ? detailTarget.merchantTypes : undefined}
                  />
                  <DetailItem
                    label="账户类型"
                    chips={detailTarget.accountTypes && detailTarget.accountTypes.length > 0 ? detailTarget.accountTypes : undefined}
                  />
                  <DetailItem
                    label="结算周期"
                    chips={detailTarget.settlementCycles && detailTarget.settlementCycles.length > 0 ? detailTarget.settlementCycles : undefined}
                  />
                  <DetailItem
                    label="适用地区"
                    chips={detailTarget.region && detailTarget.region.length > 0 ? detailTarget.region : undefined}
                  />
                </div>
              </section>

              {/* 附加信息自定义字段 */}
              {detailTarget.customFields && detailTarget.customFields.length > 0 && (
                <section className="rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-4">
                  <SectionTitle>附加信息自定义字段</SectionTitle>
                  <div className="space-y-2.5">
                    {detailTarget.customFields.map((f) => {
                      const gtLabel = f.guotongReturn
                        ? GUOTONG_RETURN_OPTIONS.find((o) => o.value === f.guotongReturn)?.label || f.guotongReturn
                        : null;
                      return (
                        <div key={f.id} className="rounded-xl border border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/50 p-3.5">
                          {/* 字段名 + 类型行 */}
                          <div className="flex items-center justify-between gap-3 mb-2.5 pb-2.5 border-b border-slate-200/70 dark:border-zinc-700/60">
                            <span className="text-[13px] font-semibold text-slate-800 dark:text-zinc-100">{f.fieldName}</span>
                            <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 font-medium">
                              {f.fieldType}
                              {f.isRequired && <span className="ml-1 text-rose-500">*</span>}
                            </span>
                          </div>

                          {/* 属性网格 */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                            {f.isLinkSystemField && (
                              <DetailItem label="关联字段" value={f.linkSystemFieldName || '-'} />
                            )}
                            {gtLabel && (
                              <DetailItem label="国通返回字段" value={gtLabel} />
                            )}
                            {f.options && f.options.length > 0 && (
                              <DetailItem
                                label="选项"
                                chips={f.options}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 告知书 */}
              <section className="rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-4">
                <SectionTitle>告知书</SectionTitle>
                <div className="grid grid-cols-1 gap-y-3">
                  <DetailItem label="是否推送告知书" yesNo value={detailTarget.isPushNotification} />
                  <DetailItem
                    label="告知书配置"
                    value={
                      detailTarget.noticeConfig
                        ? `${detailTarget.noticeConfig.bankName}（${detailTarget.noticeConfig.branches.length} 个分行）`
                        : '-'
                    }
                  />
                </div>
              </section>

              {/* 操作记录 */}
              <section className="rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-4">
                <SectionTitle>操作记录</SectionTitle>
                <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                  <DetailItem label="创建人" value={detailTarget.creator} />
                  <DetailItem label="创建时间" value={detailTarget.createdAt} mono />
                  <DetailItem label="更新时间" value={detailTarget.updateTime || detailTarget.updatedAt || '-'} mono />
                </div>
              </section>
            </div>

            {/* 弹窗底部 */}
            <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="px-5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 删除标签二次确认弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-6 space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-50 dark:bg-rose-950/60 text-rose-600 rounded-2xl shrink-0">
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">确认删除活动标签？</h3>
                <p className="text-slate-500 dark:text-zinc-400 mt-0.5">
                  您确定要删除活动标签【<strong>{deleteTarget.tagName}</strong>】吗？此操作无法撤销。
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteTag(deleteTarget.id);
                  showToast(`标签【${deleteTarget.tagName}】已成功删除！`, 'success');
                  setDeleteTarget(null);
                }}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 鼠标悬浮 Fixed 定位详情弹框（区域悬浮常驻与平滑过渡） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {floatingPopover &&
        (() => {
          const popoverWidth = 320;
          const isNearBottom = floatingPopover.rect.bottom + 220 > window.innerHeight;
          const topPos = isNearBottom
            ? Math.max(12, floatingPopover.rect.top - 210)
            : floatingPopover.rect.bottom + 8;
          const leftPos = Math.max(
            12,
            Math.min(floatingPopover.rect.left, window.innerWidth - popoverWidth - 16)
          );

          return (
            <div
              className="fixed z-[999] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-2xl p-4 animate-in fade-in zoom-in-95 duration-150 text-xs"
              style={{
                top: `${topPos}px`,
                left: `${leftPos}px`,
                width: `${popoverWidth}px`,
              }}
              onMouseEnter={handlePopoverMouseEnter}
              onMouseLeave={handlePopoverMouseLeave}
            >
              <div className="flex items-center gap-2 font-bold text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 text-slate-900 dark:text-white">
                {floatingPopover.icon}
                <span>{floatingPopover.title}</span>
              </div>
              <div className="mt-3">{floatingPopover.content}</div>
            </div>
          );
        })()}
    </div>
  );
}
