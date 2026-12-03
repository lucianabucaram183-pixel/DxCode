import { create } from 'zustand';
import type { DeviceCategory } from '../constants/deviceCategories';

export type ProductMode = 'service_fee' | 'sales'; // 押金模式 | 售卖模式
export type ProductType = 'software' | 'hardware' | 'payment_device'; // 软件 | 硬件 | 收款设备
export type ProductStatus = 'published' | 'offline'; // 上架 | 下架
export type AuditStatus = 'pending' | 'approved' | 'rejected'; // 待审核 | 审核通过 | 审核驳回
export type AuditOperationType = 'add' | 'edit' | 'delete' | 'online' | 'offline'; // 新增 | 编辑 | 删除 | 上架 | 下架
export type DockingPlatform = 'huilaidian' | 'duoxin' | 'xiangguohe'; // 慧徕店 | 多鑫创联 | 象过河
// 设备分类（口径与 src/constants/deviceCategories.ts 保持一致）
export type ProductCategory = DeviceCategory;

export interface ProductArchive {
  id: string;
  mode: ProductMode;
  category?: ProductCategory; // 设备分类（与 deviceCategories 字典一致）
  name: string;
  model: string;
  code: string;
  brand: string;
  manufacturer?: string; // 厂家 (非必填)
  manufacturerId?: string; // 厂家ID (非必填)
  type: ProductType;
  softwareProductId?: string; // 产品Id (选择软件时必填)
  dockingPlatform?: DockingPlatform; // 对接平台 (选择软件时必填)
  mainImage: string;
  imageList: string[];
  description: string;
  status: ProductStatus;
  auditStatus: AuditStatus;
  operator: string;
  operateTime: string;
  rejectReason?: string;
}

export interface ProductAuditRecord {
  id: string;
  productId: string;
  productName: string;
  operationType: AuditOperationType;
  applicant: string;
  applyTime: string;
  auditor?: string;
  auditTime?: string;
  auditStatus: AuditStatus;
  remark: string;
  productData: Partial<ProductArchive>;
}

// 初始 Mock 数据
const initialProducts: ProductArchive[] = [
  {
    id: 'PA-001',
    mode: 'service_fee',
    name: '多鑫智能台卡 POS',
    model: 'DX-POS-2026',
    code: 'PROD-882190',
    brand: '多鑫创联',
    type: 'payment_device',
    category: '哆鑫宝碰码牌',
    mainImage: 'https://images.unsplash.com/photo-1556742049-0a670f4a458d?w=500&auto=format&fit=crop&q=80',
    imageList: [
      'https://images.unsplash.com/photo-1556742049-0a670f4a458d?w=500&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&auto=format&fit=crop&q=80'
    ],
    description: '支持微信、支付宝聚合扫码支付，高清彩色云音响语音播报。',
    status: 'published',
    auditStatus: 'approved',
    operator: '张管理员',
    operateTime: '2026-08-01 10:30:00',
  },
  {
    id: 'PA-002',
    mode: 'sales',
    name: '无线热敏云打印机',
    model: 'XP-58II-WIFI',
    code: 'PROD-773412',
    brand: '芯烨',
    type: 'hardware',
    category: '华智融云打印机',
    mainImage: 'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=500&auto=format&fit=crop&q=80',
    imageList: [],
    description: '58mm高速热敏打印，全网通WiFi+蓝牙双模连接。',
    status: 'published',
    auditStatus: 'approved',
    operator: '李审核员',
    operateTime: '2026-08-02 14:15:00',
  },
  {
    id: 'PA-003',
    mode: 'service_fee',
    name: '慧徕店收银系统 SaaS 基础版',
    model: 'HLD-SAAS-V3',
    code: 'PROD-339011',
    brand: '慧徕店',
    type: 'software',
    category: '慧徕店收银（餐饮）',
    softwareProductId: 'SW-HLD-8801',
    dockingPlatform: 'huilaidian',
    mainImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=500&auto=format&fit=crop&q=80',
    imageList: [],
    description: '门店进销存与云端收银一体化软件。',
    status: 'offline',
    auditStatus: 'rejected',
    operator: '王操作员',
    operateTime: '2026-08-03 09:20:00',
    rejectReason: '提交的产品编号与企业内部物料库编码规则不匹配，请核对后重新提交审核。',
  },
  {
    id: 'PA-004',
    mode: 'sales',
    name: 'AI 智能多核收银一体机 Pro',
    model: 'DX-AI-TOUCH',
    code: 'PROD-990188',
    brand: '多鑫创联',
    type: 'payment_device',
    category: '待确认',
    mainImage: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=500&auto=format&fit=crop&q=80',
    imageList: [],
    description: '双屏异显收银一体机，高清客显屏支持营销广告投放。',
    status: 'published',
    auditStatus: 'pending',
    operator: '陈经理',
    operateTime: '2026-08-04 16:40:00',
  }
];

const initialAuditRecords: ProductAuditRecord[] = [
  {
    id: 'AUD-20260801-01',
    productId: 'PA-001',
    productName: '多鑫智能台卡 POS',
    operationType: 'add',
    applicant: '张管理员',
    applyTime: '2026-08-01 10:15:00',
    auditor: '刘高级审核员',
    auditTime: '2026-08-01 10:30:00',
    auditStatus: 'approved',
    remark: '符合产品上架标准，准予通过。',
    productData: initialProducts[0],
  },
  {
    id: 'AUD-20260803-02',
    productId: 'PA-003',
    productName: '慧徕店收银系统 SaaS 基础版',
    operationType: 'add',
    applicant: '王操作员',
    applyTime: '2026-08-03 09:00:00',
    auditor: '刘高级审核员',
    auditTime: '2026-08-03 09:20:00',
    auditStatus: 'rejected',
    remark: '提交的产品编号与企业内部物料库编码规则不匹配，请核对后重新提交审核。',
    productData: initialProducts[2],
  },
  {
    id: 'AUD-20260804-03',
    productId: 'PA-004',
    productName: 'AI 智能多核收银一体机 Pro',
    operationType: 'add',
    applicant: '陈经理',
    applyTime: '2026-08-04 16:40:00',
    auditStatus: 'pending',
    remark: '新产品入库申请，待审核员复核资料。',
    productData: initialProducts[3],
  }
];

interface ProductArchiveStoreState {
  products: ProductArchive[];
  auditRecords: ProductAuditRecord[];

  // Actions
  addProduct: (product: Omit<ProductArchive, 'id' | 'status' | 'auditStatus' | 'operateTime'>) => void;
  editProduct: (id: string, updatedData: Partial<ProductArchive>, operatorName: string) => void;
  requestStatusChange: (id: string, nextStatus: ProductStatus, operatorName: string) => void;
  deleteProductRequest: (id: string, operatorName: string) => void;
  processAudit: (auditId: string, isApprove: boolean, remark: string, auditorName: string) => void;
}

export const useProductArchiveStore = create<ProductArchiveStoreState>((set) => ({
  products: initialProducts,
  auditRecords: initialAuditRecords,

  // 1. 提交新增产品 -> 生成待审核记录
  addProduct: (newProd) => {
    const id = `PA-${Date.now().toString().slice(-4)}`;
    const now = new Date().toLocaleString();
    const product: ProductArchive = {
      ...newProd,
      id,
      status: 'offline',
      auditStatus: 'pending',
      operateTime: now,
    };

    const auditRecord: ProductAuditRecord = {
      id: `AUD-${Date.now().toString().slice(-6)}`,
      productId: id,
      productName: newProd.name,
      operationType: 'add',
      applicant: newProd.operator || '管理员',
      applyTime: now,
      auditStatus: 'pending',
      remark: '新增产品档案提交审核',
      productData: product,
    };

    set((state) => ({
      products: [product, ...state.products],
      auditRecords: [auditRecord, ...state.auditRecords],
    }));
  },

  // 2. 提交编辑产品 -> 生成待审核记录 (支持驳回后重新编辑提交)
  editProduct: (id, updatedData, operatorName) => {
    const now = new Date().toLocaleString();
    set((state) => {
      const target = state.products.find((p) => p.id === id);
      if (!target) return state;

      const isRejectedResubmit = target.auditStatus === 'rejected';
      const newAuditRecord: ProductAuditRecord = {
        id: `AUD-${Date.now().toString().slice(-6)}`,
        productId: id,
        productName: updatedData.name || target.name,
        operationType: 'edit',
        applicant: operatorName,
        applyTime: now,
        auditStatus: 'pending',
        remark: isRejectedResubmit ? '【驳回修改后重新提交】产品档案' : '编辑产品信息提交审核',
        productData: { ...target, ...updatedData, operator: operatorName, operateTime: now },
      };

      // 标注为待审核并更新产品数据、清空上一轮驳回原因
      const updatedProducts = state.products.map((p) =>
        p.id === id
          ? {
              ...p,
              ...updatedData,
              auditStatus: 'pending' as AuditStatus,
              rejectReason: undefined,
              operator: operatorName,
              operateTime: now,
            }
          : p
      );

      return {
        products: updatedProducts,
        auditRecords: [newAuditRecord, ...state.auditRecords],
      };
    });
  },

  // 3. 上架/下架申请
  requestStatusChange: (id, nextStatus, operatorName) => {
    const now = new Date().toLocaleString();
    set((state) => {
      const target = state.products.find((p) => p.id === id);
      if (!target) return state;

      const opType: AuditOperationType = nextStatus === 'published' ? 'online' : 'offline';
      const newAuditRecord: ProductAuditRecord = {
        id: `AUD-${Date.now().toString().slice(-6)}`,
        productId: id,
        productName: target.name,
        operationType: opType,
        applicant: operatorName,
        applyTime: now,
        auditStatus: 'pending',
        remark: `申请【${nextStatus === 'published' ? '上架' : '下架'}】产品`,
        productData: { ...target, status: nextStatus, operator: operatorName, operateTime: now },
      };

      const updatedProducts = state.products.map((p) =>
        p.id === id ? { ...p, auditStatus: 'pending' as AuditStatus, operator: operatorName, operateTime: now } : p
      );

      return {
        products: updatedProducts,
        auditRecords: [newAuditRecord, ...state.auditRecords],
      };
    });
  },

  // 4. 删除申请
  deleteProductRequest: (id, operatorName) => {
    const now = new Date().toLocaleString();
    set((state) => {
      const target = state.products.find((p) => p.id === id);
      if (!target) return state;

      const newAuditRecord: ProductAuditRecord = {
        id: `AUD-${Date.now().toString().slice(-6)}`,
        productId: id,
        productName: target.name,
        operationType: 'delete',
        applicant: operatorName,
        applyTime: now,
        auditStatus: 'pending',
        remark: '申请【删除】产品档案',
        productData: target,
      };

      const updatedProducts = state.products.map((p) =>
        p.id === id ? { ...p, auditStatus: 'pending' as AuditStatus } : p
      );

      return {
        products: updatedProducts,
        auditRecords: [newAuditRecord, ...state.auditRecords],
      };
    });
  },

  // 5. 审核操作 (通过 / 驳回)
  processAudit: (auditId, isApprove, remark, auditorName) => {
    const now = new Date().toLocaleString();
    set((state) => {
      const record = state.auditRecords.find((r) => r.id === auditId);
      if (!record) return state;

      const nextAuditStatus: AuditStatus = isApprove ? 'approved' : 'rejected';

      // 更新审核记录
      const updatedRecords = state.auditRecords.map((r) =>
        r.id === auditId
          ? {
              ...r,
              auditStatus: nextAuditStatus,
              auditor: auditorName,
              auditTime: now,
              remark: remark || (isApprove ? '审核通过' : '审核驳回'),
            }
          : r
      );

      // 更新对应的产品数据
      let updatedProducts = [...state.products];
      if (isApprove) {
        if (record.operationType === 'delete') {
          // 删除审核通过 -> 实际删除记录
          updatedProducts = updatedProducts.filter((p) => p.id !== record.productId);
        } else {
          // 新增、编辑、上架、下架审核通过 -> 运用最新产品快照数据，并设为上架/相应状态与审核通过
          updatedProducts = updatedProducts.map((p) => {
            if (p.id === record.productId) {
              const snap = record.productData;
              return {
                ...p,
                ...snap,
                status: (snap.status || 'published') as ProductStatus,
                auditStatus: 'approved' as AuditStatus,
                rejectReason: undefined,
                operateTime: now,
              };
            }
            return p;
          });
        }
      } else {
        // 审核驳回 -> 记录驳回原因，保持/重置状态
        updatedProducts = updatedProducts.map((p) => {
          if (p.id === record.productId) {
            return {
              ...p,
              auditStatus: 'rejected' as AuditStatus,
              rejectReason: remark,
              operateTime: now,
            };
          }
          return p;
        });
      }

      return {
        products: updatedProducts,
        auditRecords: updatedRecords,
      };
    });
  },
}));
