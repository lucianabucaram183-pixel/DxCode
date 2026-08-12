import { useState, useMemo, useEffect } from 'react';

export interface ScoreData {
  shopScore: number;
  commentCount: number;
  badCommentDayCount: number;
  topListTitle?: string;
  topListRank?: number;
  lastSyncTime: string;
}

export interface AmapStoreItem {
  id: string; // 申请Id
  applyDate: string; // 申请时间
  merchantName: string; // 商户名称 (主体名称)
  operatingName: string; // 经营名称 (门店名称)
  merchantNo: string; // 聚合商户号 / 哆鑫商户号
  amapStoreId?: string; // 高德门店Id
  
  // Enterprise/Personal registration certificates (As seen in APP form)
  certType: '企业' | '个人';
  legalPerson: string;
  legalPhone: string;
  idCardNo?: string;
  unifiedSocialCode?: string;
  contactName: string;
  contactPhone: string;
  
  // 1.3 增加门店类型显示，内容为：普通实体店、国际店、虚拟店
  storeFrontType: '普通实体店' | '国际店' | '虚拟店';
  
  // 1.4 商户入驻状态
  // 商户入驻结果，包含：商户入驻成功、商户入驻失败（显示入驻失败原因）、商户入驻审核中、商户入驻审核超时（增加文字提示：请联系服务商平台提交人工反馈）、门店审核中、失败
  merchantSettleStatus: '商户入驻成功' | '商户入驻失败' | '商户入驻审核中' | '商户入驻审核超时' | '门店审核中' | '失败';
  merchantSettleFailReason?: string;

  // 1.5 门店报名状态
  // 包含：已创建过、创建失败（需显示失败原因）、审核中、审核超时（增加文字提示：请联系服务商平台提交人工反馈）、审核通过、报名成功、报名失败（需显示失败原因）。
  storeApplyStatus: '已创建过' | '创建失败' | '审核中' | '审核超时' | '审核通过' | '报名成功' | '报名失败';
  storeApplyFailReason?: string;
  
  // Location
  province: string;
  city: string;
  district: string;
  address: string;
  geoposition?: string; // e.g. "113.94318, 22.54139"
  alipayCategory?: string; // "餐饮服务 > 咖啡馆"
  
  // 1.9 所属业务员与所属团队
  branchCompany: string; // 归属分公司
  salesperson: string; // 业务员姓名
  salespersonAccount: string; // 业务员账号
  salesTeam: string; // 所属团队
  
  notes?: string;
  scoreData?: ScoreData;
}

const INITIAL_DATA: AmapStoreItem[] = [
  {
    id: 'GD20260616001',
    applyDate: '2026-06-16 10:01:00',
    merchantName: '淘宝餐饮管理有限公司1',
    operatingName: '淘宝1店',
    merchantNo: '881001001',
    certType: '个人' as any,
    legalPerson: '张三1',
    legalPhone: '13800000001',
    contactName: '李四1',
    contactPhone: '13800000001',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '报名成功' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路11号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员1',
    salespersonAccount: 'sales01'
  },
  {
    id: 'GD20260616002',
    applyDate: '2026-06-16 10:02:00',
    merchantName: '星巴克餐饮管理有限公司2',
    operatingName: '星巴克2店',
    merchantNo: '881001002',
    certType: '个人' as any,
    legalPerson: '张三2',
    legalPhone: '13800000002',
    contactName: '李四2',
    contactPhone: '13800000002',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻审核中' as any,
    storeApplyStatus: '审核中' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路12号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员2',
    salespersonAccount: 'sales02'
  },
  {
    id: 'GD20260616003',
    applyDate: '2026-06-16 10:03:00',
    merchantName: '肯德基餐饮管理有限公司3',
    operatingName: '肯德基3店',
    merchantNo: '881001003',
    certType: '企业' as any,
    legalPerson: '张三3',
    legalPhone: '13800000003',
    contactName: '李四3',
    contactPhone: '13800000003',
    storeFrontType: '国际店' as any,
    merchantSettleStatus: '商户入驻审核超时' as any,
    storeApplyStatus: '审核超时' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路13号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员3',
    salespersonAccount: 'sales03'
  },
  {
    id: 'GD20260616004',
    applyDate: '2026-06-16 10:04:00',
    merchantName: '麦当劳餐饮管理有限公司4',
    operatingName: '麦当劳4店',
    merchantNo: '881001004',
    certType: '个人' as any,
    legalPerson: '张三4',
    legalPhone: '13800000004',
    contactName: '李四4',
    contactPhone: '13800000004',
    storeFrontType: '虚拟店' as any,
    merchantSettleStatus: '门店审核中' as any,
    storeApplyStatus: '审核中' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路14号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员4',
    salespersonAccount: 'sales04'
  },
  {
    id: 'GD20260616005',
    applyDate: '2026-06-16 10:05:00',
    merchantName: '海底捞餐饮管理有限公司5',
    operatingName: '海底捞5店',
    merchantNo: '881001005',
    certType: '企业' as any,
    legalPerson: '张三5',
    legalPhone: '13800000005',
    contactName: '李四5',
    contactPhone: '13800000005',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '审核通过' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路15号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员5',
    salespersonAccount: 'sales05'
  },
  {
    id: 'GD20260616006',
    applyDate: '2026-06-16 10:06:00',
    merchantName: '瑞幸咖啡餐饮管理有限公司6',
    operatingName: '瑞幸咖啡6店',
    merchantNo: '881001006',
    certType: '企业' as any,
    legalPerson: '张三6',
    legalPhone: '13800000006',
    contactName: '李四6',
    contactPhone: '13800000006',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '失败' as any,
    storeApplyStatus: '创建失败' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路16号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员6',
    salespersonAccount: 'sales06'
  },
  {
    id: 'GD20260616007',
    applyDate: '2026-06-16 10:07:00',
    merchantName: '喜茶餐饮管理有限公司7',
    operatingName: '喜茶7店',
    merchantNo: '881001007',
    certType: '个人' as any,
    legalPerson: '张三7',
    legalPhone: '13800000007',
    contactName: '李四7',
    contactPhone: '13800000007',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '审核通过' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路17号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员7',
    salespersonAccount: 'sales07'
  },
  {
    id: 'GD20260616008',
    applyDate: '2026-06-16 10:08:00',
    merchantName: '奈雪的茶餐饮管理有限公司8',
    operatingName: '奈雪的茶8店',
    merchantNo: '881001008',
    certType: '个人' as any,
    legalPerson: '张三8',
    legalPhone: '13800000008',
    contactName: '李四8',
    contactPhone: '13800000008',
    storeFrontType: '国际店' as any,
    merchantSettleStatus: '商户入驻失败' as any,
    storeApplyStatus: '创建失败' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路18号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员8',
    salespersonAccount: 'sales08'
  },
  {
    id: 'GD20260616009',
    applyDate: '2026-06-16 10:09:00',
    merchantName: '蜜雪冰城餐饮管理有限公司9',
    operatingName: '蜜雪冰城9店',
    merchantNo: '881001009',
    certType: '企业' as any,
    legalPerson: '张三9',
    legalPhone: '13800000009',
    contactName: '李四9',
    contactPhone: '13800000009',
    storeFrontType: '虚拟店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '审核通过' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路19号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员9',
    salespersonAccount: 'sales09'
  },
  {
    id: 'GD20260616010',
    applyDate: '2026-06-16 10:10:00',
    merchantName: '京东餐饮管理有限公司10',
    operatingName: '京东10店',
    merchantNo: '881001010',
    certType: '个人' as any,
    legalPerson: '张三10',
    legalPhone: '13800000010',
    contactName: '李四10',
    contactPhone: '13800000010',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '报名成功' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路110号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员10',
    salespersonAccount: 'sales010'
  },
  {
    id: 'GD20260616011',
    applyDate: '2026-06-16 10:11:00',
    merchantName: '淘宝餐饮管理有限公司11',
    operatingName: '淘宝11店',
    merchantNo: '881001011',
    certType: '企业' as any,
    legalPerson: '张三11',
    legalPhone: '13800000011',
    contactName: '李四11',
    contactPhone: '13800000011',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻审核中' as any,
    storeApplyStatus: '审核中' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路111号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员11',
    salespersonAccount: 'sales011'
  },
  {
    id: 'GD20260616012',
    applyDate: '2026-06-16 10:12:00',
    merchantName: '星巴克餐饮管理有限公司12',
    operatingName: '星巴克12店',
    merchantNo: '881001012',
    certType: '企业' as any,
    legalPerson: '张三12',
    legalPhone: '13800000012',
    contactName: '李四12',
    contactPhone: '13800000012',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻审核超时' as any,
    storeApplyStatus: '审核超时' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路112号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员12',
    salespersonAccount: 'sales012'
  },
  {
    id: 'GD20260616013',
    applyDate: '2026-06-16 10:13:00',
    merchantName: '肯德基餐饮管理有限公司13',
    operatingName: '肯德基13店',
    merchantNo: '881001013',
    certType: '个人' as any,
    legalPerson: '张三13',
    legalPhone: '13800000013',
    contactName: '李四13',
    contactPhone: '13800000013',
    storeFrontType: '国际店' as any,
    merchantSettleStatus: '门店审核中' as any,
    storeApplyStatus: '审核中' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路113号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员13',
    salespersonAccount: 'sales013'
  },
  {
    id: 'GD20260616014',
    applyDate: '2026-06-16 10:14:00',
    merchantName: '麦当劳餐饮管理有限公司14',
    operatingName: '麦当劳14店',
    merchantNo: '881001014',
    certType: '个人' as any,
    legalPerson: '张三14',
    legalPhone: '13800000014',
    contactName: '李四14',
    contactPhone: '13800000014',
    storeFrontType: '虚拟店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '审核通过' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路114号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员14',
    salespersonAccount: 'sales014'
  },
  {
    id: 'GD20260616015',
    applyDate: '2026-06-16 10:15:00',
    merchantName: '海底捞餐饮管理有限公司15',
    operatingName: '海底捞15店',
    merchantNo: '881001015',
    certType: '企业' as any,
    legalPerson: '张三15',
    legalPhone: '13800000015',
    contactName: '李四15',
    contactPhone: '13800000015',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '失败' as any,
    storeApplyStatus: '创建失败' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路115号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员15',
    salespersonAccount: 'sales015'
  },
  {
    id: 'GD20260616016',
    applyDate: '2026-06-16 10:16:00',
    merchantName: '瑞幸咖啡餐饮管理有限公司16',
    operatingName: '瑞幸咖啡16店',
    merchantNo: '881001016',
    certType: '个人' as any,
    legalPerson: '张三16',
    legalPhone: '13800000016',
    contactName: '李四16',
    contactPhone: '13800000016',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '审核通过' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路116号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员16',
    salespersonAccount: 'sales016'
  },
  {
    id: 'GD20260616017',
    applyDate: '2026-06-16 10:17:00',
    merchantName: '喜茶餐饮管理有限公司17',
    operatingName: '喜茶17店',
    merchantNo: '881001017',
    certType: '企业' as any,
    legalPerson: '张三17',
    legalPhone: '13800000017',
    contactName: '李四17',
    contactPhone: '13800000017',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻失败' as any,
    storeApplyStatus: '创建失败' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路117号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员17',
    salespersonAccount: 'sales017'
  },
  {
    id: 'GD20260616018',
    applyDate: '2026-06-16 10:18:00',
    merchantName: '奈雪的茶餐饮管理有限公司18',
    operatingName: '奈雪的茶18店',
    merchantNo: '881001018',
    certType: '企业' as any,
    legalPerson: '张三18',
    legalPhone: '13800000018',
    contactName: '李四18',
    contactPhone: '13800000018',
    storeFrontType: '国际店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '审核通过' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路118号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员18',
    salespersonAccount: 'sales018'
  },
  {
    id: 'GD20260616019',
    applyDate: '2026-06-16 10:19:00',
    merchantName: '蜜雪冰城餐饮管理有限公司19',
    operatingName: '蜜雪冰城19店',
    merchantNo: '881001019',
    certType: '个人' as any,
    legalPerson: '张三19',
    legalPhone: '13800000019',
    contactName: '李四19',
    contactPhone: '13800000019',
    storeFrontType: '虚拟店' as any,
    merchantSettleStatus: '商户入驻成功' as any,
    storeApplyStatus: '报名成功' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路119号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员19',
    salespersonAccount: 'sales019'
  },
  {
    id: 'GD20260616020',
    applyDate: '2026-06-16 10:20:00',
    merchantName: '京东餐饮管理有限公司20',
    operatingName: '京东20店',
    merchantNo: '881001020',
    certType: '个人' as any,
    legalPerson: '张三20',
    legalPhone: '13800000020',
    contactName: '李四20',
    contactPhone: '13800000020',
    storeFrontType: '普通实体店' as any,
    merchantSettleStatus: '商户入驻审核中' as any,
    storeApplyStatus: '审核中' as any,
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路120号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员20',
    salespersonAccount: 'sales020'
  }
];

export function useAmapStoreViewModel() {
  const [stores, setStores] = useState<AmapStoreItem[]>(() => {
    const saved = localStorage.getItem('AMAP_STORE_ACTIVATIONS_V3');
    return saved ? JSON.parse(saved) : INITIAL_DATA;
  });

  const [filters, setFilters] = useState({
    merchantName: '',
    operatingName: '',
    merchantNo: '',
    storeApplyStatus: '全部',
    startDate: '',
    endDate: '',
    salesperson: '',
    salesTeams: [] as string[],
  });

  const [appliedFilters, setAppliedFilters] = useState({ ...filters });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals state
  const [selectedItem, setSelectedItem] = useState<AmapStoreItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  
  // Interactive Score and API query models
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [isQuerying, setIsQuerying] = useState<string | null>(null); // Id being queried

  // 1.6 "查询结果" popup modal response states
  const [isQueryResultOpen, setIsQueryResultOpen] = useState(false);
  const [queryResultItem, setQueryResultItem] = useState<AmapStoreItem | null>(null);

  // Add new store state (for manual admin override on PC)
  const [newItem, setNewItem] = useState<Partial<AmapStoreItem>>({
    merchantName: '',
    operatingName: '',
    merchantNo: '',
    certType: '企业',
    legalPerson: '',
    legalPhone: '',
    storeFrontType: '普通实体店',
    province: '广东省',
    city: '深圳市',
    district: '福田区',
    address: '',
    contactName: '',
    contactPhone: '',
    branchCompany: '华南分公司',
    salesTeam: '深圳突击团',
    salesperson: '管理员',
    salespersonAccount: 'admin',
    notes: ''
  });

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('AMAP_STORE_ACTIVATIONS_V3', JSON.stringify(stores));
  }, [stores]);

  const handleResetFilters = () => {
    const def = {
      merchantName: '',
      operatingName: '',
      merchantNo: '',
      storeApplyStatus: '全部',
      startDate: '',
      endDate: '',
      salesperson: '',
      salesTeams: [] as string[],
    };
    setFilters(def);
    setAppliedFilters(def);
    setCurrentPage(1);
  };

  const handleSearch = () => {
    setAppliedFilters({ ...filters });
    setCurrentPage(1);
  };

  const handleFilterChange = (key: keyof typeof filters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleDateRangeChange = (start: string, end: string) => {
    setFilters(prev => ({ ...prev, startDate: start, endDate: end }));
  };

  // Filter logic
  const filteredData = useMemo(() => {
    return stores.filter(item => {
      if (appliedFilters.merchantName && !item.merchantName.toLowerCase().includes(appliedFilters.merchantName.toLowerCase())) {
        return false;
      }
      if (appliedFilters.operatingName && !item.operatingName.toLowerCase().includes(appliedFilters.operatingName.toLowerCase())) {
        return false;
      }
      if (appliedFilters.merchantNo && !item.merchantNo.includes(appliedFilters.merchantNo)) {
        return false;
      }
      if (appliedFilters.storeApplyStatus !== '全部' && item.storeApplyStatus !== appliedFilters.storeApplyStatus) {
        return false;
      }
      if (appliedFilters.startDate && item.applyDate < `${appliedFilters.startDate} 00:00:00`) {
        return false;
      }
      if (appliedFilters.endDate && item.applyDate > `${appliedFilters.endDate} 23:59:59`) {
        return false;
      }
      if (appliedFilters.salesperson) {
        const query = appliedFilters.salesperson.toLowerCase();
        const hasSalesperson = item.salesperson && item.salesperson.toLowerCase().includes(query);
        const hasAccount = item.salespersonAccount && item.salespersonAccount.toLowerCase().includes(query);
        if (!hasSalesperson && !hasAccount) {
          return false;
        }
      }
      if (appliedFilters.salesTeams && appliedFilters.salesTeams.length > 0) {
        if (!appliedFilters.salesTeams.includes(item.salesTeam)) {
          return false;
        }
      }
      return true;
    });
  }, [stores, appliedFilters]);

  // Paginated data
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredData.length / pageSize) || 1;

  // Open triggers
  const openDetail = (item: AmapStoreItem) => {
    setSelectedItem(item);
    setIsDetailOpen(true);
  };

  const openRating = (item: AmapStoreItem) => {
    setSelectedItem(item);
    setIsRatingOpen(true);
  };

  const openAdd = () => {
    setNewItem({
      merchantName: '',
      operatingName: '',
      merchantNo: '',
      certType: '企业',
      legalPerson: '',
      legalPhone: '',
      storeFrontType: '普通实体店',
      province: '广东省',
      city: '深圳市',
      district: '福田区',
      address: '',
      contactName: '',
      contactPhone: '',
      branchCompany: '华南分公司',
      salesTeam: '深圳突击团',
      salesperson: '管理员',
      salespersonAccount: 'admin',
      notes: ''
    });
    setIsAddOpen(true);
  };

  // Action 1: Simulate querying signup status via Alipay Commerce Service API
  const handleQueryStatus = (id: string) => {
    setIsQuerying(id);
    const target = stores.find(x => x.id === id);
    if (!target) return;

    setTimeout(() => {
      const currentTarget = stores.find(x => x.id === id);
      if (currentTarget) {
        setQueryResultItem(currentTarget);
        setIsQueryResultOpen(true);
      }
      setIsQuerying(null);
    }, 1000);
  };

  // Action 2: Sync ranking/rating score data via alipay.commerce.operation.service.shop.batchquery
  const handleSyncScoreData = (id: string) => {
    const target = stores.find(x => x.id === id);
    if (!target) return;

    setIsQuerying(id);

    setTimeout(() => {
      setStores(prev => prev.map(item => {
        if (item.id === id) {
          const freshScore = parseFloat((4.2 + Math.random() * 0.8).toFixed(1));
          const extraReviews = Math.floor(5 + Math.random() * 40);
          
          const currentScoreObj = item.scoreData || {
            shopScore: 4.3,
            commentCount: 98,
            badCommentDayCount: 0,
            lastSyncTime: ''
          };

          const newScoreData: ScoreData = {
            shopScore: freshScore,
            commentCount: currentScoreObj.commentCount + extraReviews,
            badCommentDayCount: Math.floor(Math.random() * 2),
            topListTitle: currentScoreObj.topListTitle || '高德地图最热门店榜',
            topListRank: Math.floor(1 + Math.random() * 8),
            lastSyncTime: new Date().toISOString().replace('T', ' ').substring(0, 16)
          };

          const updated = {
            ...item,
            scoreData: newScoreData
          };
          if (selectedItem?.id === id) {
            setSelectedItem(updated);
          }
          return updated;
        }
        return item;
      }));
      setIsQuerying(null);
    }, 1000);
  };

  const handleCreateSubmit = () => {
    const id = `GD202606${String(stores.length + 11).padStart(3, '0')}`;
    const now = new Date();
    const applyDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newStore: AmapStoreItem = {
      id,
      applyDate,
      merchantName: newItem.merchantName || '未命名主体',
      operatingName: newItem.operatingName || '未命名经营店',
      merchantNo: newItem.merchantNo || '881000' + Math.floor(1000 + Math.random() * 9000),
      certType: newItem.certType as any,
      legalPerson: newItem.legalPerson || '未知',
      legalPhone: newItem.legalPhone || '',
      unifiedSocialCode: newItem.certType === '企业' ? '91440300' + Math.floor(100000000 + Math.random() * 900000000) + 'X' : undefined,
      idCardNo: newItem.certType === '个人' ? '4403011990' + Math.floor(10000000 + Math.random() * 90000000) + 'X' : undefined,
      contactName: newItem.contactName || newItem.legalPerson || '未知',
      contactPhone: newItem.contactPhone || newItem.legalPhone || '',
      storeFrontType: newItem.storeFrontType as any,
      merchantSettleStatus: '商户入驻审核中',
      storeApplyStatus: '审核中',
      province: newItem.province || '广东省',
      city: newItem.city || '深圳市',
      district: newItem.district || '福田区',
      address: newItem.address || '福田商业步行街101号',
      branchCompany: newItem.branchCompany || '华南分公司',
      salesTeam: newItem.salesTeam || '深圳突击团',
      salesperson: newItem.salesperson || '业务员',
      salespersonAccount: newItem.salespersonAccount || 'sales01',
      notes: newItem.notes
    };

    setStores(prev => [newStore, ...prev]);
    setIsAddOpen(false);
  };

  return {
    stores, // Complete raw list
    filteredData, // Filtered list
    paginatedData,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    filters,
    handleFilterChange,
    handleDateRangeChange,
    handleResetFilters,
    handleSearch,

    // Modals & UI States
    selectedItem,
    isDetailOpen,
    setIsDetailOpen,
    isAddOpen,
    setIsAddOpen,
    isRatingOpen,
    setIsRatingOpen,
    isQuerying,
    
    // Query Result popup (1.6)
    isQueryResultOpen,
    setIsQueryResultOpen,
    queryResultItem,

    // Add form state
    newItem,
    setNewItem,

    // Modal triggers
    openDetail,
    openRating,
    openAdd,

    // Form and Interactive API Actions
    handleQueryStatus,
    handleSyncScoreData,
    handleCreateSubmit,
  };
}
