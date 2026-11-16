import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { TouchActivityMerchantItem, RegistrationStatus } from '../types/touchMerchant';
import { useInventoryStore } from './useInventoryStore';

interface CheckDeviceSnResult {
  isValid: boolean;
  deviceType?: string;
  error?: string;
  merchantInfo?: Partial<TouchActivityMerchantItem>;
}

interface TouchMerchantState {
  merchants: TouchActivityMerchantItem[];
  addMerchant: (merchant: Omit<TouchActivityMerchantItem, 'id' | 'dataUpdateTime'>) => void;
  batchAddMerchants: (merchants: Array<Omit<TouchActivityMerchantItem, 'id' | 'dataUpdateTime'>>) => void;
  registerMerchant: (id: string, source?: 'APP' | '服务号') => void;
  removeMerchant: (id: string) => void;
  batchRemoveMerchants: (ids: string[]) => void;
  checkDeviceSn: (deviceSn: string) => CheckDeviceSnResult;
  resetToDefault: () => void;
}

const DEFAULT_TOUCH_MERCHANTS: TouchActivityMerchantItem[] = [
  {
    id: 'tm-001',
    deviceSn: 'SN-POS-880001',
    merchantName: '广州市悦食餐饮第一分店',
    aggregatedMerchantId: '9182736450918001',
    alipaySubMerchantId: '20888800000001',
    salesmanName: '张明峰',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
    registrationStatus: '已报名',
    registrationSource: 'APP',
    registrationTime: '2026-11-01 10:15:20',
    taskCompletionCurrent: 5,
    taskCompletionTarget: 5,
    taskCompletionText: '5/5',
    taskCompletedTime: '2026-11-10 16:40:12',
    dataUpdateTime: '2026-11-14 11:20:00',
    deviceType: '碰一下云音箱',
    remark: '已全额达标，首期碰一下动销补贴已发放',
  },
  {
    id: 'tm-002',
    deviceSn: 'SN-POS-880009',
    merchantName: '深圳市福田区星聚鲜潮汕牛肉火锅',
    aggregatedMerchantId: '9182736450918009',
    alipaySubMerchantId: '20888800000009',
    salesmanName: '苏晓东',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
    registrationStatus: '已报名',
    registrationSource: '服务号',
    registrationTime: '2026-11-03 14:22:00',
    taskCompletionCurrent: 4,
    taskCompletionTarget: 5,
    taskCompletionText: '4/5',
    taskCompletedTime: '—',
    dataUpdateTime: '2026-11-14 15:30:18',
    deviceType: '碰一下云音箱',
    remark: '差1笔碰一下交易即可达标',
  },
  {
    id: 'tm-003',
    deviceSn: 'SN-POS-880017',
    merchantName: '武汉市江汉路老汉口热干面馆',
    aggregatedMerchantId: '9182736450918017',
    alipaySubMerchantId: '20888800000017',
    salesmanName: '周美玲',
    branchCompany: '湖北分公司',
    operationCenter: '武汉运营中心',
    groupName: '多鑫创联华中集团',
    registrationStatus: '已报名',
    registrationSource: 'APP',
    registrationTime: '2026-11-05 09:10:45',
    taskCompletionCurrent: 3,
    taskCompletionTarget: 5,
    taskCompletionText: '3/5',
    taskCompletedTime: '—',
    dataUpdateTime: '2026-11-14 16:00:22',
    deviceType: '碰一下云音箱',
    remark: '正常动销推进中',
  },
  {
    id: 'tm-004',
    deviceSn: 'SN-POS-880025',
    merchantName: '杭州市西湖区绿茶村私房菜',
    aggregatedMerchantId: '9182736450918025',
    alipaySubMerchantId: '20888800000025',
    salesmanName: '王大壮',
    branchCompany: '浙江分公司',
    operationCenter: '杭州运营中心',
    groupName: '多鑫创联华东集团',
    registrationStatus: '未报名',
    registrationSource: '—',
    registrationTime: '—',
    taskCompletionCurrent: 0,
    taskCompletionTarget: 5,
    taskCompletionText: '0/5',
    taskCompletedTime: '—',
    dataUpdateTime: '2026-11-15 09:30:00',
    deviceType: '碰一下云音箱',
    remark: '新录入商户，等待商户在APP或服务号完成活动报名',
  },
  {
    id: 'tm-005',
    deviceSn: 'SN-POS-880033',
    merchantName: '北京市朝阳区大悦城漫咖啡厅',
    aggregatedMerchantId: '9182736450918033',
    alipaySubMerchantId: '20888800000033',
    salesmanName: '陈志远',
    branchCompany: '北京分公司',
    operationCenter: '北京运营中心',
    groupName: '多鑫创联北方集团',
    registrationStatus: '未报名',
    registrationSource: '—',
    registrationTime: '—',
    taskCompletionCurrent: 0,
    taskCompletionTarget: 5,
    taskCompletionText: '0/5',
    taskCompletedTime: '—',
    dataUpdateTime: '2026-11-15 14:10:05',
    deviceType: '碰一下云音箱',
    remark: '新安装设备，业务员需辅导商户通过APP或服务号完成报名',
  },
  {
    id: 'tm-006',
    deviceSn: 'SN-TOUCH-668801',
    merchantName: '成都市锦江区蓉城蜀大侠火锅',
    aggregatedMerchantId: '9182736450918088',
    alipaySubMerchantId: '20888800000088',
    salesmanName: '李思进',
    branchCompany: '四川分公司',
    operationCenter: '成都运营中心',
    groupName: '多鑫创联西南集团',
    registrationStatus: '已报名',
    registrationSource: 'APP',
    registrationTime: '2026-11-09 13:20:00',
    taskCompletionCurrent: 5,
    taskCompletionTarget: 5,
    taskCompletionText: '5/5',
    taskCompletedTime: '2026-11-13 20:10:00',
    dataUpdateTime: '2026-11-14 10:00:00',
    deviceType: '碰一下云音箱',
    remark: '旗舰商户，每日笔数超百笔',
  },
];

// 已知测试设备库（用于精确判断设备SN类型及测试）
export const KNOWN_DEVICE_DATABASE: Record<
  string,
  {
    deviceType: string;
    merchantName: string;
    aggregatedMerchantId: string;
    alipaySubMerchantId: string;
    salesmanName: string;
    branchCompany: string;
    operationCenter: string;
    groupName: string;
  }
> = {
  // 碰一下云音箱 (有效设备)
  'SN-POS-880001': {
    deviceType: '碰一下云音箱',
    merchantName: '广州市悦食餐饮第一分店',
    aggregatedMerchantId: '9182736450918001',
    alipaySubMerchantId: '20888800000001',
    salesmanName: '张明峰',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
  },
  'SN-POS-880009': {
    deviceType: '碰一下云音箱',
    merchantName: '深圳市福田区星聚鲜潮汕牛肉火锅',
    aggregatedMerchantId: '9182736450918009',
    alipaySubMerchantId: '20888800000009',
    salesmanName: '苏晓东',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
  },
  'SN-TOUCH-668802': {
    deviceType: '碰一下云音箱',
    merchantName: '广州市天河区喜茶城际特约店',
    aggregatedMerchantId: '9182736450918090',
    alipaySubMerchantId: '20888800000090',
    salesmanName: '张明峰',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
  },
  'SN-TOUCH-668803': {
    deviceType: '碰一下云音箱',
    merchantName: '上海市徐汇区静安面包房',
    aggregatedMerchantId: '9182736450918091',
    alipaySubMerchantId: '20888800000091',
    salesmanName: '王大壮',
    branchCompany: '浙江分公司',
    operationCenter: '杭州运营中心',
    groupName: '多鑫创联华东集团',
  },
  'SN-TOUCH-668805': {
    deviceType: '碰一下云音箱',
    merchantName: '南京市玄武区江南小笼包',
    aggregatedMerchantId: '9182736450918095',
    alipaySubMerchantId: '20888800000095',
    salesmanName: '王大壮',
    branchCompany: '浙江分公司',
    operationCenter: '杭州运营中心',
    groupName: '多鑫创联华东集团',
  },

  // 非碰一下云音箱 (无效设备，系统需拦截并提示错误)
  'SN-POS-880002': {
    deviceType: '华智融云音响',
    merchantName: '广州市越秀区陶陶居',
    aggregatedMerchantId: '9182736450918002',
    alipaySubMerchantId: '20888800000002',
    salesmanName: '周美玲',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
  },
  'SN-POS-880003': {
    deviceType: '纯码牌',
    merchantName: '广州市天河区沙县小吃',
    aggregatedMerchantId: '9182736450918003',
    alipaySubMerchantId: '20888800000003',
    salesmanName: '张明峰',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
  },
  'SN-POS-880004': {
    deviceType: '扫码王',
    merchantName: '广州市海珠区好又多百货',
    aggregatedMerchantId: '9182736450918004',
    alipaySubMerchantId: '20888800000004',
    salesmanName: '苏晓东',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
  },
  'SN-HW-770001': {
    deviceType: '无线扫码枪',
    merchantName: '测试商户A',
    aggregatedMerchantId: '9182736450918077',
    alipaySubMerchantId: '20888800000077',
    salesmanName: '李强',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
  },
  'SN-BOX-990001': {
    deviceType: '台式智能POS机',
    merchantName: '测试商户B',
    aggregatedMerchantId: '9182736450918099',
    alipaySubMerchantId: '20888800000099',
    salesmanName: '李强',
    branchCompany: '广东分公司',
    operationCenter: '深圳运营中心',
    groupName: '多鑫创联华南集团',
  },
};

export const useTouchMerchantStore = create<TouchMerchantState>()(
  persist(
    (set, get) => ({
      merchants: DEFAULT_TOUCH_MERCHANTS,

      checkDeviceSn: (inputSn: string): CheckDeviceSnResult => {
        const sn = inputSn.trim();
        if (!sn) {
          return { isValid: false, error: '请输入设备SN' };
        }

        // 1. 检查是否已经在活动商户列表中
        const exists = get().merchants.some(
          (m) => m.deviceSn.toLowerCase() === sn.toLowerCase()
        );
        if (exists) {
          return {
            isValid: false,
            error: `设备SN「${sn}」已在活动商户列表中，请勿重复添加！`,
          };
        }

        // 2. 优先检查库存中心 useInventoryStore
        const inventoryDevices = useInventoryStore.getState().devices || [];
        const invDevice = inventoryDevices.find(
          (d) => d.deviceSn.toLowerCase() === sn.toLowerCase()
        );

        if (invDevice) {
          if (invDevice.deviceType !== '碰一下云音箱') {
            return {
              isValid: false,
              deviceType: invDevice.deviceType,
              error: `设备SN「${sn}」的类型为【${invDevice.deviceType}】，不是碰一下云音箱类型，系统不允许添加！`,
            };
          }

          // 是碰一下云音箱
          return {
            isValid: true,
            deviceType: '碰一下云音箱',
            merchantInfo: {
              deviceSn: invDevice.deviceSn,
              merchantName:
                invDevice.merchantName && invDevice.merchantName !== '—'
                  ? invDevice.merchantName
                  : `碰一下精选商户(${sn.slice(-4)})`,
              aggregatedMerchantId:
                invDevice.merchantNo && invDevice.merchantNo !== '—'
                  ? invDevice.merchantNo
                  : `918273645091${sn.slice(-4)}`,
              alipaySubMerchantId: `2088880000${sn.slice(-4)}`,
              salesmanName: invDevice.salesmanName || '张明峰',
              branchCompany: invDevice.branchName || '广东分公司',
              operationCenter: invDevice.opsCenterName || '深圳运营中心',
              groupName: '多鑫创联华南集团',
            },
          };
        }

        // 3. 检查已知设备测试库
        const matched = KNOWN_DEVICE_DATABASE[sn];
        if (matched) {
          if (matched.deviceType !== '碰一下云音箱') {
            return {
              isValid: false,
              deviceType: matched.deviceType,
              error: `设备SN「${sn}」的类型为【${matched.deviceType}】，不是碰一下云音箱类型，系统不允许添加！`,
            };
          }

          return {
            isValid: true,
            deviceType: '碰一下云音箱',
            merchantInfo: {
              deviceSn: sn,
              ...matched,
            },
          };
        }

        // 4. 通用规则研判（非已知库设备）：
        // 若包含明确非碰一下特征词（HW/BOX/CARD/POS-880002等）则拦截
        const lowerSn = sn.toLowerCase();
        if (
          lowerSn.includes('hw') ||
          lowerSn.includes('box') ||
          lowerSn.includes('card') ||
          lowerSn.includes('scan') ||
          lowerSn.includes('pos-880002') ||
          lowerSn.includes('pos-880003') ||
          lowerSn.includes('pos-880004')
        ) {
          return {
            isValid: false,
            deviceType: '非碰一下设备',
            error: `设备SN「${sn}」不是碰一下云音箱类型（检测为扫码或码牌设备），系统不允许添加！`,
          };
        }

        // 若前缀符合碰一下云音箱（如 SN-TOUCH 或 SN-POS-88 开头且未被识别为其他设备）
        if (lowerSn.startsWith('sn-touch') || lowerSn.startsWith('sn-pos-88')) {
          const suffix = sn.slice(-4);
          return {
            isValid: true,
            deviceType: '碰一下云音箱',
            merchantInfo: {
              deviceSn: sn,
              merchantName: `广州市潮品汇餐饮分店(${suffix})`,
              aggregatedMerchantId: `918273645091${suffix}`,
              alipaySubMerchantId: `2088880000${suffix}`,
              salesmanName: '苏晓东',
              branchCompany: '广东分公司',
              operationCenter: '深圳运营中心',
              groupName: '多鑫创联华南集团',
            },
          };
        }

        // 未知设备且非碰一下命名规则
        return {
          isValid: false,
          deviceType: '未知设备类型',
          error: `设备SN「${sn}」在系统中未能识别为碰一下云音箱设备，不允许添加！`,
        };
      },

      addMerchant: (data) => {
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const newItem: TouchActivityMerchantItem = {
          ...data,
          id: `tm-${Date.now()}`,
          registrationStatus: '未报名', // 新增加的信息默认未报名
          registrationSource: '—',
          registrationTime: '—',        // 默认未报名时报名时间为 —
          dataUpdateTime: now,
        };
        set((state) => ({
          merchants: [newItem, ...state.merchants],
        }));
      },

      batchAddMerchants: (newItems) => {
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const formatted = newItems.map((item, idx) => ({
          ...item,
          id: `tm-${Date.now()}-${idx}`,
          registrationStatus: '未报名' as RegistrationStatus, // 新增加的信息默认未报名
          registrationSource: '—' as const,
          registrationTime: '—',                            // 默认未报名时报名时间为 —
          dataUpdateTime: now,
        }));
        set((state) => ({
          merchants: [...formatted, ...state.merchants],
        }));
      },

      registerMerchant: (id, source = 'APP') => {
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        set((state) => ({
          merchants: state.merchants.map((m) =>
            m.id === id
              ? {
                  ...m,
                  registrationStatus: '已报名',
                  registrationSource: source,
                  registrationTime: now,
                  dataUpdateTime: now,
                }
              : m
          ),
        }));
      },

      removeMerchant: (id) => {
        set((state) => ({
          merchants: state.merchants.filter((m) => m.id !== id),
        }));
      },

      batchRemoveMerchants: (ids) => {
        set((state) => ({
          merchants: state.merchants.filter((m) => !ids.includes(m.id)),
        }));
      },

      resetToDefault: () => {
        set({ merchants: DEFAULT_TOUCH_MERCHANTS });
      },
    }),
    {
      name: 'touch-activity-merchants-storage',
    }
  )
);
