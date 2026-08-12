import { create } from 'zustand';

export interface Application {
  id: string;
  customerName: string;
  customerPhone: string;
  address: string;
  productType: 'loan' | 'credit_card';
  productName: string;
  status: 'pending' | 'approved' | 'withdrawn' | 'due' | 'failed' | 'early_repayment';
  applyDate: string;
  updateDate: string;
  salespersonName: string;
  salespersonAccount: string;
  team: string; // e.g., "集团1-华北运营中心-北京分公司"
}

interface ApplicationState {
  applications: Application[];
  deleteApplication: (id: string) => void;
  importApplications: (apps: Application[]) => void;
}

export const useApplicationStore = create<ApplicationState>((set) => ({
  applications: [
    {
      id: '1',
      customerName: '张三',
      customerPhone: '13800138000',
      address: '北京市朝阳区建国路88号',
      productType: 'loan',
      productName: '中原收单贷',
      status: 'pending',
      applyDate: '2026-03-30',
      updateDate: '2026-03-30',
      salespersonName: '李四',
      salespersonAccount: 'lisi001',
      team: '集团1-华北运营中心-北京分公司',
    },
    {
      id: '2',
      customerName: '王五',
      customerPhone: '13900139000',
      address: '上海市浦东新区世纪大道1号',
      productType: 'credit_card',
      productName: '白金信用卡',
      status: 'approved',
      applyDate: '2026-03-28',
      updateDate: '2026-03-31',
      salespersonName: '赵六',
      salespersonAccount: 'zhaoliu002',
      team: '集团1-华东运营中心-上海分公司',
    },
    // Add more mock data to test pagination
    ...Array.from({ length: 25 }).map((_, i) => ({
      id: `mock-${i + 3}`,
      customerName: `测试客户${i + 3}`,
      customerPhone: `13${Math.floor(Math.random() * 1000000000).toString().padStart(9, '0')}`,
      address: `测试地址${i + 3}`,
      productType: i % 2 === 0 ? 'loan' : 'credit_card' as 'loan' | 'credit_card',
      productName: i % 2 === 0 ? '消费贷' : '金卡',
      status: ['pending', 'approved', 'withdrawn', 'due', 'failed', 'early_repayment'][Math.floor(Math.random() * 6)] as any,
      applyDate: `2026-03-${(Math.floor(Math.random() * 28) + 1).toString().padStart(2, '0')}`,
      updateDate: `2026-03-${(Math.floor(Math.random() * 28) + 1).toString().padStart(2, '0')}`,
      salespersonName: `业务员${i % 5}`,
      salespersonAccount: `sales${i % 5}`,
      team: '集团2-华南运营中心-广州分公司',
    }))
  ],
  deleteApplication: (id) => set((state) => ({
    applications: state.applications.filter(app => app.id !== id)
  })),
  importApplications: (apps) => set((state) => ({
    applications: [...apps, ...state.applications]
  }))
}));
