import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ZhongyuanLoanIntentItem, LoanStatus, StatusHistoryItem } from '../types/zhongyuanLoan';

interface ZhongyuanLoanState {
  items: ZhongyuanLoanIntentItem[];
  updateItemStatus: (id: string, newStatus: LoanStatus, remark?: string, operator?: string) => void;
  batchUpdateItemStatus: (ids: string[], newStatus: LoanStatus, remark?: string, operator?: string) => void;
  batchImportItems: (newItems: Partial<ZhongyuanLoanIntentItem>[], operator?: string) => number;
  updateItem: (id: string, data: Partial<ZhongyuanLoanIntentItem>) => void;
  deleteItem: (id: string) => void;
  resetToInitial: () => void;
}

const formatNow = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
const formatDate = () => new Date().toISOString().slice(0, 10);

export const INITIAL_ZHONGYUAN_LOAN_ITEMS: ZhongyuanLoanIntentItem[] = [
  {
    id: 'ZY_LOAN_001',
    key: 'ZY_LOAN_001',
    merchantName: '郑州市金水区豫香苑餐饮有限公司',
    aggregatedMerchantId: '982001928371001',
    region: ['河南省', '郑州市', '金水区'],
    regionText: '河南省/郑州市/金水区',
    businessAddress: '金水区文化路86号瀚海北金商务中心A座102室',
    legalPersonName: '张建国',
    legalPersonPhone: '13838112233',
    settlementPersonName: '张建国',
    settlementPersonPhone: '13838112233',
    applyDate: '2026-08-20',
    salespersonName: '陈志远',
    salespersonPhone: '13938221101',
    branchCompany: '郑州分公司',
    operationCenter: '华中运营中心',
    groupName: '汇通集团',
    status: '已申请',
    remark: '商户流水稳定，已提交中原银行申请审批',
    updateTime: '2026-08-22 14:30:00',
    updateDate: '2026-08-22',
    operator: '王审核',
    statusHistory: [
      {
        id: 'SH_001',
        fromStatus: '未申请',
        toStatus: '已申请',
        operator: '王审核',
        operateTime: '2026-08-22 14:30:00',
        remark: '资料齐全，已正式提交贷款申请',
      },
    ],
  },
  {
    id: 'ZY_LOAN_002',
    key: 'ZY_LOAN_002',
    merchantName: '洛阳市西工区盛达数码电子经营部',
    aggregatedMerchantId: '982001928371002',
    region: ['河南省', '洛阳市', '西工区'],
    regionText: '河南省/洛阳市/西工区',
    businessAddress: '西工区中州中路数码大厦一楼108铺',
    legalPersonName: '李金铭',
    legalPersonPhone: '13603798811',
    settlementPersonName: '王晓芳',
    settlementPersonPhone: '13703796622',
    applyDate: '2026-08-21',
    salespersonName: '赵利民',
    salespersonPhone: '13503791122',
    branchCompany: '郑州分公司',
    operationCenter: '华中运营中心',
    groupName: '汇通集团',
    status: '已提款',
    remark: '中原银行授信50万元已完成审批与放款，商户已全额提款',
    updateTime: '2026-08-26 11:15:20',
    updateDate: '2026-08-26',
    operator: '刘放款',
    statusHistory: [
      {
        id: 'SH_002_1',
        fromStatus: '已申请',
        toStatus: '已通过',
        operator: '中原银行审批部',
        operateTime: '2026-08-24 16:20:00',
        remark: '银行准入与授信审批通过',
      },
      {
        id: 'SH_002_2',
        fromStatus: '已通过',
        toStatus: '已提款',
        operator: '刘放款',
        operateTime: '2026-08-26 11:15:20',
        remark: '商户线上签约完成提款',
      },
    ],
  },
  {
    id: 'ZY_LOAN_003',
    key: 'ZY_LOAN_003',
    merchantName: '开封市龙亭区东京宋韵御膳坊',
    aggregatedMerchantId: '982001928371003',
    region: ['河南省', '开封市', '龙亭区'],
    regionText: '河南省/开封市/龙亭区',
    businessAddress: '龙亭区宋都御街北段12号',
    legalPersonName: '孙保华',
    legalPersonPhone: '13903781234',
    settlementPersonName: '孙保华',
    settlementPersonPhone: '13903781234',
    applyDate: '2026-08-22',
    salespersonName: '杨振华',
    salespersonPhone: '13803785678',
    branchCompany: '武汉分公司',
    operationCenter: '华中运营中心',
    groupName: '汇通集团',
    status: '未申请',
    remark: '意向已录入，商户正在准备营业执照与经营流水材料',
    updateTime: '2026-08-22 17:00:00',
    updateDate: '2026-08-22',
    operator: '杨振华',
    statusHistory: [],
  },
  {
    id: 'ZY_LOAN_004',
    key: 'ZY_LOAN_004',
    merchantName: '武汉市江汉区楚风源超市',
    aggregatedMerchantId: '982001928371004',
    region: ['湖北省', '武汉市', '江汉区'],
    regionText: '湖北省/武汉市/江汉区',
    businessAddress: '江汉区解放大道688号武商广场负一层',
    legalPersonName: '刘汉生',
    legalPersonPhone: '13871122345',
    settlementPersonName: '周小燕',
    settlementPersonPhone: '13971234567',
    applyDate: '2026-08-18',
    salespersonName: '陈伟',
    salespersonPhone: '13720198899',
    branchCompany: '武汉分公司',
    operationCenter: '华中运营中心',
    groupName: '汇通集团',
    status: '拒绝',
    remark: '商户近期存在多起逾期征信记录，不符合中原收单贷准入条件',
    updateTime: '2026-08-21 10:20:00',
    updateDate: '2026-08-21',
    operator: '风控合规部',
    statusHistory: [
      {
        id: 'SH_004',
        fromStatus: '已申请',
        toStatus: '拒绝',
        operator: '风控合规部',
        operateTime: '2026-08-21 10:20:00',
        remark: '征信大数据比对不达标，银行审批拒绝',
      },
    ],
  },
  {
    id: 'ZY_LOAN_005',
    key: 'ZY_LOAN_005',
    merchantName: '广州市天河区悦客时尚服饰店',
    aggregatedMerchantId: '982001928371005',
    region: ['广东省', '广州市', '天河区'],
    regionText: '广东省/广州市/天河区',
    businessAddress: '天河区天河路208号天河城4楼北区',
    legalPersonName: '黄晓明',
    legalPersonPhone: '13500011223',
    settlementPersonName: '林丽芳',
    settlementPersonPhone: '13600022334',
    applyDate: '2026-08-25',
    salespersonName: '郭建新',
    salespersonPhone: '13400033445',
    branchCompany: '深圳分公司',
    operationCenter: '华南运营中心',
    groupName: '多鑫集团',
    status: '已通过',
    remark: '中原银行授信30万元审批通过，待商户提款',
    updateTime: '2026-08-28 15:40:00',
    updateDate: '2026-08-28',
    operator: '李总监',
    statusHistory: [
      {
        id: 'SH_005',
        fromStatus: '已申请',
        toStatus: '已通过',
        operator: '李总监',
        operateTime: '2026-08-28 15:40:00',
        remark: '核实门店真实营业，授信30万元审批通过',
      },
    ],
  },
  {
    id: 'ZY_LOAN_006',
    key: 'ZY_LOAN_006',
    merchantName: '深圳市南山区智联云端网络科技中心',
    aggregatedMerchantId: '982001928371006',
    region: ['广东省', '深圳市', '南山区'],
    regionText: '广东省/深圳市/南山区',
    businessAddress: '南山区高新南七道国家工程实验室大楼B座602',
    legalPersonName: '郑海涛',
    legalPersonPhone: '13923456789',
    settlementPersonName: '郑海涛',
    settlementPersonPhone: '13923456789',
    applyDate: '2026-08-26',
    salespersonName: '王强',
    salespersonPhone: '13823456780',
    branchCompany: '深圳分公司',
    operationCenter: '华南运营中心',
    groupName: '多鑫集团',
    status: '拒绝',
    remark: '商户成立不满一年且注册资本未实缴，准入审核拒绝',
    updateTime: '2026-08-27 18:20:00',
    updateDate: '2026-08-27',
    operator: '王强',
    statusHistory: [
      {
        id: 'SH_006',
        fromStatus: '已申请',
        toStatus: '拒绝',
        operator: '王强',
        operateTime: '2026-08-27 18:20:00',
        remark: '经营年限不满足准入条件',
      },
    ],
  },
  {
    id: 'ZY_LOAN_007',
    key: 'ZY_LOAN_007',
    merchantName: '北京市朝阳区日坛商务会馆茶坊',
    aggregatedMerchantId: '982001928371007',
    region: ['北京市', '北京市', '朝阳区'],
    regionText: '北京市/北京市/朝阳区',
    businessAddress: '朝阳区日坛北路17号日坛国际贸易中心1层',
    legalPersonName: '马建春',
    legalPersonPhone: '13811223344',
    settlementPersonName: '马建春',
    settlementPersonPhone: '13811223344',
    applyDate: '2026-08-27',
    salespersonName: '刘经理',
    salespersonPhone: '13911223355',
    branchCompany: '北京分公司',
    operationCenter: '华东运营中心',
    groupName: '多鑫集团',
    status: '已申请',
    remark: '意向借款80万元，已正式提交进件',
    updateTime: '2026-08-27 10:00:00',
    updateDate: '2026-08-27',
    operator: '刘经理',
    statusHistory: [],
  },
  {
    id: 'ZY_LOAN_008',
    key: 'ZY_LOAN_008',
    merchantName: '上海市徐汇区静安小馆餐饮中心',
    aggregatedMerchantId: '982001928371008',
    region: ['上海市', '上海市', '徐汇区'],
    regionText: '上海市/上海市/徐汇区',
    businessAddress: '徐汇区衡山路8号创意园区2号楼101',
    legalPersonName: '朱明哲',
    legalPersonPhone: '13818889900',
    settlementPersonName: '朱明哲',
    settlementPersonPhone: '13818889900',
    applyDate: '2026-08-15',
    salespersonName: '赵经理',
    salespersonPhone: '13918887766',
    branchCompany: '上海分公司',
    operationCenter: '华东运营中心',
    groupName: '多鑫集团',
    status: '已提款',
    remark: '授信45万元，随借随还，已提款25万元',
    updateTime: '2026-08-24 10:30:00',
    updateDate: '2026-08-24',
    operator: '系统自动入账',
    statusHistory: [],
  },
  {
    id: 'ZY_LOAN_009',
    key: 'ZY_LOAN_009',
    merchantName: '成都市锦江区蜀风雅韵老火锅',
    aggregatedMerchantId: '982001928371009',
    region: ['四川省', '成都市', '锦江区'],
    regionText: '四川省/成都市/锦江区',
    businessAddress: '锦江区春熙路南段38号群光广场8楼',
    legalPersonName: '唐世杰',
    legalPersonPhone: '13880011223',
    settlementPersonName: '唐世杰',
    settlementPersonPhone: '13880011223',
    applyDate: '2026-08-28',
    salespersonName: '何总监',
    salespersonPhone: '13980022334',
    branchCompany: '成都分公司',
    operationCenter: '西南运营中心',
    groupName: '鼎盛集团',
    status: '已通过',
    remark: '中原银行授信批复40万元，商户预计下周前提款',
    updateTime: '2026-08-29 11:20:00',
    updateDate: '2026-08-29',
    operator: '何总监',
    statusHistory: [],
  },
  {
    id: 'ZY_LOAN_010',
    key: 'ZY_LOAN_010',
    merchantName: '天津市和平区滨江道精益钟表行',
    aggregatedMerchantId: '982001928371010',
    region: ['天津市', '天津市', '和平区'],
    regionText: '天津市/天津市/和平区',
    businessAddress: '和平区滨江道198号友谊新天地广场首层',
    legalPersonName: '崔秀琴',
    legalPersonPhone: '13820033445',
    settlementPersonName: '崔秀琴',
    settlementPersonPhone: '13820033445',
    applyDate: '2026-08-29',
    salespersonName: '马经理',
    salespersonPhone: '13920044556',
    branchCompany: '天津分公司',
    operationCenter: '华北运营中心',
    groupName: '鼎盛集团',
    status: '未申请',
    remark: '新增登记商户，待业务员协助完成在线实名认证',
    updateTime: '2026-08-29 16:50:00',
    updateDate: '2026-08-29',
    operator: '马经理',
    statusHistory: [],
  },
  {
    id: 'ZY_LOAN_011',
    key: 'ZY_LOAN_011',
    merchantName: '石家庄市长安区正定聚香阁大酒店',
    aggregatedMerchantId: '982001928371011',
    region: ['河北省', '石家庄市', '长安区'],
    regionText: '河北省/石家庄市/长安区',
    businessAddress: '长安区中山东路39号先天下购物广场B座4层',
    legalPersonName: '范德彪',
    legalPersonPhone: '13831155667',
    settlementPersonName: '范德彪',
    settlementPersonPhone: '13831155667',
    applyDate: '2026-08-16',
    salespersonName: '黄经理',
    salespersonPhone: '13931166778',
    branchCompany: '石家庄分公司',
    operationCenter: '华北运营中心',
    groupName: '鼎盛集团',
    status: '已提款',
    remark: '授信60万元审批通过，首笔提款20万用于升级厨房设备',
    updateTime: '2026-08-23 09:40:00',
    updateDate: '2026-08-23',
    operator: '系统自动入账',
    statusHistory: [],
  },
  {
    id: 'ZY_LOAN_012',
    key: 'ZY_LOAN_012',
    merchantName: '长沙市芙蓉区湘江风情特色土菜馆',
    aggregatedMerchantId: '982001928371012',
    region: ['湖南省', '长沙市', '芙蓉区'],
    regionText: '湖南省/长沙市/芙蓉区',
    businessAddress: '芙蓉区五一大道389号华美欧大厦裙楼2层',
    legalPersonName: '彭德荣',
    legalPersonPhone: '13873177889',
    settlementPersonName: '彭德荣',
    settlementPersonPhone: '13873177889',
    applyDate: '2026-08-23',
    salespersonName: '邓经理',
    salespersonPhone: '13973188990',
    branchCompany: '长沙分公司',
    operationCenter: '华中运营中心',
    groupName: '汇通集团',
    status: '已申请',
    remark: '商户已补充最近三个月税控盘开票汇总表，等待银行审核结果',
    updateTime: '2026-08-25 14:15:00',
    updateDate: '2026-08-25',
    operator: '刘总监',
    statusHistory: [],
  },
];

export const useZhongyuanLoanStore = create<ZhongyuanLoanState>()(
  persist(
    (set, get) => ({
      items: INITIAL_ZHONGYUAN_LOAN_ITEMS,

      updateItemStatus: (id, newStatus, remark = '', operator = 'admin') => {
        const now = formatNow();
        const date = formatDate();
        set((state) => ({
          items: state.items.map((item) => {
            if (item.id === id) {
              const historyItem: StatusHistoryItem = {
                id: `SH_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                fromStatus: item.status,
                toStatus: newStatus,
                operator,
                operateTime: now,
                remark: remark || `状态变更为【${newStatus}】`,
              };
              return {
                ...item,
                status: newStatus,
                remark: remark ? remark : item.remark,
                updateTime: now,
                updateDate: date,
                operator,
                statusHistory: [historyItem, ...(item.statusHistory || [])],
              };
            }
            return item;
          }),
        }));
      },

      batchUpdateItemStatus: (ids, newStatus, remark, operator = '当前操作人') => {
        const now = formatNow();
        const date = formatDate();
        set((state) => ({
          items: state.items.map((item) => {
            if (!ids.includes(item.id)) return item;
            const historyItem: StatusHistoryItem = {
              id: `SH_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              fromStatus: item.status,
              toStatus: newStatus,
              operator,
              operateTime: now,
              remark: remark || `批量更新状态为【${newStatus}】`,
            };
            return {
              ...item,
              status: newStatus,
              remark: remark !== undefined && remark.trim() !== '' ? remark : item.remark,
              updateTime: now,
              updateDate: date,
              operator,
              statusHistory: [historyItem, ...(item.statusHistory || [])],
            };
          }),
        }));
      },

      batchImportItems: (newItems, operator = 'admin') => {
        const now = formatNow();
        const date = formatDate();
        const createdItems: ZhongyuanLoanIntentItem[] = newItems.map((n, index) => {
          const regionArr = Array.isArray(n.region) ? n.region : ['河南省', '郑州市', '金水区'];
          const regionText = n.regionText || regionArr.join('/');
          const id = `ZY_LOAN_IMP_${Date.now()}_${index}`;
          return {
            id,
            key: id,
            merchantName: n.merchantName || `导入商户${index + 1}`,
            aggregatedMerchantId: n.aggregatedMerchantId || `9820019${String(Date.now()).slice(-8)}${index}`,
            region: regionArr,
            regionText,
            businessAddress: n.businessAddress || '—',
            legalPersonName: n.legalPersonName || '—',
            legalPersonPhone: n.legalPersonPhone || '—',
            settlementPersonName: n.settlementPersonName || n.legalPersonName || '—',
            settlementPersonPhone: n.settlementPersonPhone || n.legalPersonPhone || '—',
            applyDate: n.applyDate || date,
            salespersonName: n.salespersonName || '导入专员',
            salespersonPhone: n.salespersonPhone || '',
            branchCompany: n.branchCompany || '郑州分公司',
            operationCenter: n.operationCenter || '华中运营中心',
            groupName: n.groupName || '汇通集团',
            status: (n.status as LoanStatus) || '已申请',
            remark: n.remark || '批量文件导入',
            updateTime: now,
            updateDate: date,
            operator,
            statusHistory: [],
          };
        });

        set((state) => ({
          items: [...createdItems, ...state.items],
        }));

        return createdItems.length;
      },

      updateItem: (id, data) => {
        const now = formatNow();
        const date = formatDate();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, ...data, updateTime: now, updateDate: date } : item
          ),
        }));
      },

      deleteItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        }));
      },

      resetToInitial: () => {
        set({ items: INITIAL_ZHONGYUAN_LOAN_ITEMS });
      },
    }),
    {
      name: 'dxcl_zhongyuan_loan_intent_store_v2',
    }
  )
);
