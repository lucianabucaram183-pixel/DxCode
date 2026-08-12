import { create } from 'zustand';

export type InvoiceStatus = 'pending' | 'completed' | 'rejected'; // 待开票 | 已开票 | 申请驳回
export type InvoiceType = 'general' | 'special'; // 电子普通发票 | 增值税专用发票

export interface ProductInvoiceRecord {
  id: string; // 发票申请编号 (如 INV-20260805-001)
  productName: string; // 商品名称
  productModel: string; // 商品型号
  productAmount: number; // 商品金额

  merchantNo: string; // 商户号
  merchantName: string; // 商户名称
  merchantPhone: string; // 商户联系电话

  salesmanName: string; // 业务员姓名
  salesmanPhone: string; // 业务员账号/手机

  teamName: string; // 团队/机构名称
  applicant: string; // 申请人
  applyTime: string; // 申请时间

  // 开票信息
  invoiceTitle: string; // 发票抬头
  taxId: string; // 纳税人识别号
  invoiceType: InvoiceType; // 发票类型
  invoiceAmount: number; // 开票金额
  receiverEmail: string; // 接收邮箱
  receiverPhone: string; // 接收手机

  // 开票结果与操作信息
  status: InvoiceStatus;
  invoiceNo?: string; // 电子发票号码
  invoiceFileUrl?: string; // 电子发票文件/预览URL
  invoicedTime?: string; // 开票时间
  operator?: string; // 操作人
  rejectReason?: string; // 驳回原因
  remark?: string; // 申请备注
}

const initialRecords: ProductInvoiceRecord[] = [
  {
    id: 'INV-20260805-001',
    productName: '多鑫智能台卡 POS',
    productModel: 'DX-POS-2026',
    productAmount: 299.00,
    merchantNo: 'M0018762',
    merchantName: '广州市粤食悦味餐饮有限公司',
    merchantPhone: '13800138000',
    salesmanName: '张明峰',
    salesmanPhone: '13988880001',
    teamName: '深圳鑫战友科技团队',
    applicant: '张明峰（商户代办）',
    applyTime: '2026-08-05 10:15:00',
    invoiceTitle: '广州市粤食悦味餐饮有限公司',
    taxId: '91440101MA59XXXXX8',
    invoiceType: 'general',
    invoiceAmount: 299.00,
    receiverEmail: 'yueshiyiewei@163.com',
    receiverPhone: '13800138000',
    status: 'pending',
    remark: '通过哆鑫宝APP申请开具智能POS开卡机具服务费增值税电子发票',
  },
  {
    id: 'INV-20260804-002',
    productName: '无线热敏云打印机',
    productModel: 'XP-58II-WIFI',
    productAmount: 399.00,
    merchantNo: 'M0029871',
    merchantName: '深圳市快易达百货零售店',
    merchantPhone: '13911223344',
    salesmanName: '李晓红',
    salesmanPhone: '13766660002',
    teamName: '广东华南分销运营中心',
    applicant: '李店长',
    applyTime: '2026-08-04 14:30:00',
    invoiceTitle: '深圳市快易达百货零售店',
    taxId: '91440300MA58YYYYY9',
    invoiceType: 'special',
    invoiceAmount: 399.00,
    receiverEmail: 'kuaiyida@qq.com',
    receiverPhone: '13911223344',
    status: 'completed',
    invoiceNo: 'FP202608049901',
    invoiceFileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80',
    invoicedTime: '2026-08-04 16:20:00',
    operator: '赵财务',
  },
  {
    id: 'INV-20260803-003',
    productName: '慧徕店收银系统 SaaS 基础版',
    productModel: 'HLD-SAAS-V3',
    productAmount: 599.00,
    merchantNo: 'M0031122',
    merchantName: '上海云顶餐饮管理有限公司',
    merchantPhone: '13788889999',
    salesmanName: '陈经理',
    salesmanPhone: '13555550003',
    teamName: '上海战友联合事业部',
    applicant: '王会计',
    applyTime: '2026-08-03 09:00:00',
    invoiceTitle: '上海云顶餐饮管理有限公司',
    taxId: '91310115MA17ZZZZZ0',
    invoiceType: 'special',
    invoiceAmount: 599.00,
    receiverEmail: 'yunding_finance@126.com',
    receiverPhone: '13788889999',
    status: 'rejected',
    invoicedTime: '2026-08-03 11:20:00',
    operator: '赵财务',
    rejectReason: '商户提交的纳税人识别号在国家税务系统校验不匹配，请核对开票抬头与税号后重新申请。',
  },
  {
    id: 'INV-20260805-004',
    productName: 'AI 智能多核收银一体机 Pro',
    productModel: 'DX-AI-TOUCH',
    productAmount: 2999.00,
    merchantNo: 'M0045566',
    merchantName: '杭州品茗茶叶专卖店',
    merchantPhone: '13566778899',
    salesmanName: '苏晓东',
    salesmanPhone: '1763931429',
    teamName: '浙江省运营总中心',
    applicant: '苏老板',
    applyTime: '2026-08-05 11:40:00',
    invoiceTitle: '杭州品茗茶叶专卖店',
    taxId: '91330106MA28XXXXX1',
    invoiceType: 'general',
    invoiceAmount: 2999.00,
    receiverEmail: 'pinming_tea@aliyun.com',
    receiverPhone: '13566778899',
    status: 'pending',
    remark: '购买高级收银机设备，开具电子发票用于公司入账报销',
  }
];

interface ProductInvoiceStoreState {
  records: ProductInvoiceRecord[];
  completeInvoice: (id: string, invoiceNo: string, invoiceFileUrl: string, operator: string) => void;
  rejectInvoice: (id: string, reason: string, operator: string) => void;
}

export const useProductInvoiceStore = create<ProductInvoiceStoreState>((set) => ({
  records: initialRecords,

  completeInvoice: (id, invoiceNo, invoiceFileUrl, operator) => {
    const now = new Date().toLocaleString();
    set((state) => ({
      records: state.records.map((r) =>
        r.id === id
          ? {
              ...r,
              status: 'completed',
              invoiceNo,
              invoiceFileUrl,
              invoicedTime: now,
              operator,
              rejectReason: undefined,
            }
          : r
      ),
    }));
  },

  rejectInvoice: (id, reason, operator) => {
    const now = new Date().toLocaleString();
    set((state) => ({
      records: state.records.map((r) =>
        r.id === id
          ? {
              ...r,
              status: 'rejected',
              rejectReason: reason,
              invoicedTime: now,
              operator,
            }
          : r
      ),
    }));
  },
}));
