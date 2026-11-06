import { create } from 'zustand';

/**
 * 商户预检记录：商户端确认完成后生成（演示环境为发起通道切换即视为商户端确认完成）。
 * 与 batchAudit 一致：进程内共享、不持久化，刷新回归初始状态。
 */
export interface MerchantPreCheckRecord {
  /** 商户ID */
  id: string;
  /** 商户名称 */
  merchantName: string;
  /** 联系人 */
  contactPerson: string;
  /** 联系电话 */
  contactPhone: string;
  /** 提交时间（商户端确认完成时间） */
  submitTime: string;
  /** 设备类型（多台以「、」连接） */
  deviceType: string;
  /** 商编ID（三方商户号） */
  thirdPartyMerchantId: string;
  /** 报名银行活动 */
  signupActivity: string;
  /** 商户状态 */
  merchantStatus: string;
  /** 预检状态：待预检 / 预检中 / 预检通过 / 预检驳回 */
  preCheckStatus: string;
  /** 所属通道 */
  channel: string;
  /** 预检类型：申请入网 / 通道变更 */
  preCheckType: string;
  /** 驳回原因（预检驳回时填写） */
  rejectReason?: string;
}

interface MerchantPreCheckState {
  records: MerchantPreCheckRecord[];
  /** 批量追加预检记录（新记录排在最前） */
  appendRecords: (records: MerchantPreCheckRecord[]) => void;
  /** 更新单条预检记录（如审核通过/驳回） */
  updateRecord: (id: string, patch: Partial<MerchantPreCheckRecord>) => void;
  reset: () => void;
}

const SEED_RECORDS: MerchantPreCheckRecord[] = [
  {
    id: '88810001',
    merchantName: '杭州西湖区优选便利',
    contactPerson: '王芳',
    contactPhone: '13857100001',
    submitTime: '2026-11-05 09:24:12',
    deviceType: '扫码盒子',
    thirdPartyMerchantId: 'TP00010001',
    signupActivity: '新客立减',
    merchantStatus: '正常',
    preCheckStatus: '预检通过',
    channel: '易生',
    preCheckType: '申请入网',
  },
  {
    id: '88810002',
    merchantName: '宁波江北星河餐饮',
    contactPerson: '李强',
    contactPhone: '13957400002',
    submitTime: '2026-11-05 10:05:47',
    deviceType: '智能POS',
    thirdPartyMerchantId: 'TP00010002',
    signupActivity: '无',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '拉卡拉',
    preCheckType: '通道变更',
  },
  {
    id: '88810003',
    merchantName: '温州瓯海便民超市',
    contactPerson: '陈敏',
    contactPhone: '13757700003',
    submitTime: '2026-11-05 11:12:30',
    deviceType: '扫码王',
    thirdPartyMerchantId: 'TP00010003',
    signupActivity: '新用户活动',
    merchantStatus: '正常',
    preCheckStatus: '预检驳回',
    channel: '乐刷',
    preCheckType: '申请入网',
    rejectReason: '入网资料提交失败：注册地址与经营地址后8位字符不相等时，租赁合同影像不能为空',
  },
];

export const useMerchantPreCheckStore = create<MerchantPreCheckState>((set) => ({
  records: SEED_RECORDS,
  appendRecords: (records) => set((s) => ({ records: [...records, ...s.records] })),
  updateRecord: (id, patch) => set((s) => ({ records: s.records.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
  reset: () => set({ records: [] }),
}));

/** 当前时间（YYYY-MM-DD HH:mm:ss），用作预检提交时间 */
export const nowPreCheckTime = (): string => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
