import { create } from 'zustand';

export interface AgentApplication {
  id: string;
  applyDate: string;
  merchantName: string;
  merchantNo: string;
  legalPerson: string;
  legalPhone: string;
  region: string;
  address: string;
  deliveryPlatforms: string[]; // 美团, 抖音, 淘宝闪购, 京东, 否
  businessType: string[]; // 代运营, 代办证
  salesman: string;
  salesmanAccount: string;
  group: string;
  operationCenter: string;
  branchCompany: string;
  onlineDemand?: string;
  notes?: string;
}

interface AgentApplicationState {
  applications: AgentApplication[];
  addApplication: (app: AgentApplication) => void;
  updateApplication: (id: string, app: Partial<AgentApplication>) => void;
  deleteApplication: (id: string) => void;
}

export const useAgentApplicationStore = create<AgentApplicationState>((set) => ({
  applications: [
    {
      id: 'AA202404010001',
      applyDate: '2024-04-01 10:30:00',
      merchantName: '味香园家常菜',
      merchantNo: '8810000001',
      legalPerson: '张三',
      legalPhone: '13800138000',
      region: '广东省深圳市宝安区',
      address: '西乡街道前进二路123号',
      deliveryPlatforms: ['美团', '抖音'],
      businessType: ['代运营'],
      salesman: '王小二',
      salesmanAccount: 'wangxe001',
      group: '深广集团',
      operationCenter: '深圳南山运营中心',
      branchCompany: '宝安分公司',
      onlineDemand: '希望能增加午餐高峰期的曝光量，优化菜单结构。',
      notes: '商家配合度高，老客户推荐。'
    },
    {
      id: 'AA202404010002',
      applyDate: '2024-04-01 11:15:00',
      merchantName: '好再来快餐店',
      merchantNo: '8810000002',
      legalPerson: '李四',
      legalPhone: '13900139000',
      region: '江苏省南京市江宁区',
      address: '东山街道双龙大道456号',
      deliveryPlatforms: ['否'],
      businessType: ['代办证', '代运营'],
      salesman: '陈大文',
      salesmanAccount: 'chendw002',
      group: '华东大区',
      operationCenter: '江苏运营中心',
      branchCompany: '南京分公司',
      onlineDemand: '需要全套代运营，包括证件办理。',
      notes: '新店开业，急于上线。'
    },
    {
      id: 'AA202404020001',
      applyDate: '2024-04-02 09:00:00',
      merchantName: '苏格里拉大酒店',
      merchantNo: '8810000003',
      legalPerson: '王五',
      legalPhone: '13700137000',
      region: '浙江省杭州市西湖区',
      address: '古荡街道文三路789号',
      deliveryPlatforms: ['美团', '淘宝闪购', '京东'],
      businessType: ['代运营'],
      salesman: '赵敏',
      salesmanAccount: 'zhaomin003',
      group: '江浙沪集团',
      operationCenter: '浙江省运营中心',
      branchCompany: '杭州分公司',
      onlineDemand: '优化库存管理，提供专业的菜品摄影。',
      notes: '大型餐饮，需求复杂。'
    }
  ],
  addApplication: (app) => set((state) => ({ applications: [...state.applications, app] })),
  updateApplication: (id, app) => set((state) => ({
    applications: state.applications.map((a) => a.id === id ? { ...a, ...app } : a)
  })),
  deleteApplication: (id) => set((state) => ({
    applications: state.applications.filter((a) => a.id !== id)
  })),
}));
