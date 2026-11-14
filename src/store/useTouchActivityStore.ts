import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ActivityItem, ActivityStatus, ActivityType } from '../types/touchActivity';

interface TouchActivityState {
  activities: ActivityItem[];
  addActivity: (
    data: Omit<ActivityItem, 'id' | 'activityCode' | 'createdAt' | 'updatedAt' | 'usedBudget' | 'merchantCount'>
  ) => void;
  updateActivity: (id: string, updates: Partial<ActivityItem>) => void;
  deleteActivity: (id: string) => void;
  batchDeleteActivities: (ids: string[]) => void;
  toggleActivityStatus: (id: string, nextStatus: ActivityStatus) => void;
  resetToDefault: () => void;
}

const DEFAULT_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act-001',
    activityCode: 'ACT-202611-001',
    activityName: '支付宝碰一下笔笔随机立减（最高10元）',
    activityType: '碰一下立减',
    applicableChannel: '支付宝碰一下',
    applicableScope: '全国已激活碰一下设备商户',
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    budget: 100000,
    usedBudget: 42800,
    merchantCount: 520,
    subsidyRule: '顾客使用支付宝碰一下完成实付满10元交易，单笔随机减1~10元，商户全额到账由平台全量补贴',
    status: '进行中',
    creator: '运营中心-张敏',
    createdAt: '2026-11-01 09:30:00',
    updatedAt: '2026-11-14 10:15:20',
    remark: '四季度全国重点主推碰一下触达激励活动',
  },
  {
    id: 'act-002',
    activityCode: 'ACT-202611-002',
    activityName: '新商户入网30天交易达标返现激励',
    activityType: '交易返现激励',
    applicableChannel: '全部通道',
    applicableScope: '入网未满30天的全新认证商户',
    startDate: '2026-10-15',
    endDate: '2026-12-15',
    budget: 80000,
    usedBudget: 35100,
    merchantCount: 218,
    subsidyRule: '新商户入网30天内月交易流水累计满5万元，一次性发放200元运营激励补贴',
    status: '进行中',
    creator: '市场部-刘磊',
    createdAt: '2026-10-14 14:20:00',
    updatedAt: '2026-11-12 16:45:00',
    remark: '新商户快速动销与留存提升专项',
  },
  {
    id: 'act-003',
    activityCode: 'ACT-202611-003',
    activityName: '餐饮行业碰一下专属0.23%优惠费率补贴',
    activityType: '费率补贴',
    applicableChannel: '华夏自收单',
    applicableScope: '餐饮美食MCC行业商户',
    startDate: '2026-11-10',
    endDate: '2027-02-28',
    budget: 50000,
    usedBudget: 18900,
    merchantCount: 145,
    subsidyRule: '餐饮行业商户开通碰一下收单服务，基础交易费率统一调降至0.23%，差额由平台专项补贴',
    status: '进行中',
    creator: '渠道部-王芳',
    createdAt: '2026-11-09 11:00:00',
    updatedAt: '2026-11-13 09:20:00',
    remark: '餐饮场景标杆打造计划',
  },
  {
    id: 'act-004',
    activityCode: 'ACT-202611-004',
    activityName: '新一代碰一下云音箱首绑动销奖励',
    activityType: '首刷立奖',
    applicableChannel: '支付宝碰一下',
    applicableScope: '新开通碰一下云音箱设备商户',
    startDate: '2026-11-20',
    endDate: '2026-12-31',
    budget: 60000,
    usedBudget: 0,
    merchantCount: 0,
    subsidyRule: '商户首次成功绑定碰一下4G云音箱并在3日内累计收款达3笔以上，立即奖励商户50元',
    status: '未开始',
    creator: '产品运营-李强',
    createdAt: '2026-11-12 17:30:00',
    updatedAt: '2026-11-12 17:30:00',
    remark: '配合第四代云音箱全国铺设上线',
  },
  {
    id: 'act-005',
    activityCode: 'ACT-202610-008',
    activityName: '周末狂欢扫码领碰一下红包补贴',
    activityType: '扫码领红包',
    applicableChannel: '微信支付',
    applicableScope: '华东区特约核心合作商户',
    startDate: '2026-10-01',
    endDate: '2026-11-30',
    budget: 30000,
    usedBudget: 22400,
    merchantCount: 96,
    subsidyRule: '每周五至周日，顾客进入门店扫码立领1~5元随机到店消费立减红包',
    status: '已暂停',
    creator: '运营中心-张敏',
    createdAt: '2026-09-28 10:00:00',
    updatedAt: '2026-11-05 15:10:00',
    remark: '根据预算消耗节奏临时暂停审核，待追加额度后重启',
  },
  {
    id: 'act-006',
    activityCode: 'ACT-202610-001',
    activityName: '国庆中秋双节交易冲量达标大补贴',
    activityType: '交易返现激励',
    applicableChannel: '全部通道',
    applicableScope: '全网开通收单商户',
    startDate: '2026-09-25',
    endDate: '2026-10-10',
    budget: 150000,
    usedBudget: 149600,
    merchantCount: 680,
    subsidyRule: '双节期间日均收单额达标按梯级返现，最高返还500元手续费补贴',
    status: '已结束',
    creator: '集团运营-陈浩',
    createdAt: '2026-09-20 16:00:00',
    updatedAt: '2026-10-11 18:00:00',
    remark: '双节活动圆满完成，预算达成率99.7%',
  },
];

export const useTouchActivityStore = create<TouchActivityState>()(
  persist(
    (set) => ({
      activities: DEFAULT_ACTIVITIES,

      addActivity: (data) => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const codeNum = Math.floor(100 + Math.random() * 900);
        const newCode = `ACT-${year}${month}-${codeNum}`;
        const newId = `act-${Date.now()}`;
        const timeStr = now.toISOString().slice(0, 19).replace('T', ' ');

        const newActivity: ActivityItem = {
          ...data,
          id: newId,
          activityCode: newCode,
          usedBudget: 0,
          merchantCount: 0,
          createdAt: timeStr,
          updatedAt: timeStr,
        };

        set((state) => ({
          activities: [newActivity, ...state.activities],
        }));
      },

      updateActivity: (id, updates) => {
        const timeStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
        set((state) => ({
          activities: state.activities.map((item) =>
            item.id === id ? { ...item, ...updates, updatedAt: timeStr } : item
          ),
        }));
      },

      deleteActivity: (id) => {
        set((state) => ({
          activities: state.activities.filter((item) => item.id !== id),
        }));
      },

      batchDeleteActivities: (ids) => {
        set((state) => ({
          activities: state.activities.filter((item) => !ids.includes(item.id)),
        }));
      },

      toggleActivityStatus: (id, nextStatus) => {
        const timeStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
        set((state) => ({
          activities: state.activities.map((item) =>
            item.id === id ? { ...item, status: nextStatus, updatedAt: timeStr } : item
          ),
        }));
      },

      resetToDefault: () => {
        set({ activities: DEFAULT_ACTIVITIES });
      },
    }),
    {
      name: 'touch-activity-storage',
    }
  )
);
