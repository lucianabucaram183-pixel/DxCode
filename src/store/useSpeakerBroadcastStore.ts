import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  EffectiveRegionConfig,
  SpeakerBroadcastConfigItem,
  SpeakerBroadcastFormValues,
} from '../types/speakerBroadcast';
import { formatDateTime } from './useProviderAuthQrStore';

export const DEFAULT_NATIONWIDE_REGION: EffectiveRegionConfig = {
  allProvinces: true,
  provinces: [],
  allCities: true,
  cities: [],
  allDistricts: true,
  districts: [],
  summary: '全国通用（默认兜底）',
};

const INITIAL_SPEAKER_CONFIGS: SpeakerBroadcastConfigItem[] = [
  {
    id: 'sbc-seed-fallback-hzr',
    templateName: '华智融云音响默认播报兜底模板',
    deviceType: '华智融云音响',
    activityTagNames: ['通用活动（全通道）'],
    region: DEFAULT_NATIONWIDE_REGION,
    wechatBroadcast: '微信支付收款',
    alipayBroadcast: '支付宝到账',
    unionpayBroadcast: '云闪付收款',
    douyinBroadcast: '抖音支付到账',
    isFallback: true,
    operator: '系统管理员',
    createdAt: '2026-11-01 09:00:00',
    updater: '系统管理员',
    updatedAt: '2026-11-01 09:00:00',
  },
  {
    id: 'sbc-seed-fallback-pyx',
    templateName: '碰一下云音箱默认播报兜底模板',
    deviceType: '碰一下云音箱',
    activityTagNames: ['通用活动（全通道）'],
    region: DEFAULT_NATIONWIDE_REGION,
    wechatBroadcast: '微信支付收款',
    alipayBroadcast: '支付宝碰一下到账',
    unionpayBroadcast: '云闪付收款',
    douyinBroadcast: '抖音支付到账',
    isFallback: true,
    operator: '系统管理员',
    createdAt: '2026-11-01 09:00:00',
    updater: '系统管理员',
    updatedAt: '2026-11-01 09:00:00',
  },
  {
    id: 'sbc-seed-custom-01',
    templateName: '广东省广佛华智融新客立减定制播报',
    deviceType: '华智融云音响',
    activityTagNames: ['新客立减（易生）'],
    region: {
      allProvinces: false,
      provinces: ['广东省'],
      allCities: false,
      cities: ['广州市', '佛山市'],
      allDistricts: true,
      districts: [],
      summary: '广东省-广州市、佛山市(全部区县)',
    },
    wechatBroadcast: '微信支付立减优惠收款',
    alipayBroadcast: '支付宝立减到账',
    unionpayBroadcast: '云闪付立减收款',
    douyinBroadcast: '抖音支付到账',
    isFallback: false,
    operator: '张伟',
    createdAt: '2026-11-10 11:30:00',
    updater: '李敏',
    updatedAt: '2026-11-12 16:45:00',
  },
  {
    id: 'sbc-seed-custom-02',
    templateName: '中信绿色家电碰一下专享补贴播报',
    deviceType: '碰一下云音箱',
    activityTagNames: ['中信银行绿色家电惠民补贴（中信）'],
    region: {
      allProvinces: false,
      provinces: ['河南省'],
      allCities: false,
      cities: ['郑州市'],
      allDistricts: false,
      districts: ['金水区', '郑东新区'],
      summary: '河南省-郑州市(金水区、郑东新区)',
    },
    wechatBroadcast: '中信绿色补贴收款',
    alipayBroadcast: '绿色家电补贴到账',
    unionpayBroadcast: '绿色家电云闪付收款',
    douyinBroadcast: '抖音支付补贴到账',
    isFallback: false,
    operator: '李敏',
    createdAt: '2026-11-11 14:15:00',
    updater: '李敏',
    updatedAt: '2026-11-11 14:15:00',
  },
];

interface SpeakerBroadcastState {
  configs: SpeakerBroadcastConfigItem[];
  addConfig: (
    formValues: SpeakerBroadcastFormValues,
    operator: string
  ) => SpeakerBroadcastConfigItem;
  updateConfig: (
    id: string,
    formValues: SpeakerBroadcastFormValues,
    updater: string
  ) => boolean;
  deleteConfig: (id: string) => { success: boolean; message?: string };
}

export const useSpeakerBroadcastStore = create<SpeakerBroadcastState>()(
  persist(
    (set, get) => ({
      configs: INITIAL_SPEAKER_CONFIGS,

      addConfig: (formValues, operator) => {
        const now = formatDateTime(new Date());
        const newConfig: SpeakerBroadcastConfigItem = {
          id: `sbc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          templateName: formValues.templateName.trim(),
          deviceType: formValues.deviceType as any,
          activityTagNames: formValues.activityTagNames,
          region: formValues.region,
          wechatBroadcast: formValues.wechatBroadcast.trim(),
          alipayBroadcast: formValues.alipayBroadcast.trim(),
          unionpayBroadcast: formValues.unionpayBroadcast.trim(),
          douyinBroadcast: formValues.douyinBroadcast.trim(),
          isFallback: false,
          operator,
          createdAt: now,
          updater: operator,
          updatedAt: now,
        };

        set((state) => ({
          configs: [newConfig, ...state.configs],
        }));

        return newConfig;
      },

      updateConfig: (id, formValues, updater) => {
        const now = formatDateTime(new Date());
        let updated = false;

        set((state) => ({
          configs: state.configs.map((item) => {
            if (item.id === id) {
              updated = true;
              return {
                ...item,
                templateName: formValues.templateName.trim(),
                deviceType: formValues.deviceType as any,
                activityTagNames: formValues.activityTagNames,
                region: formValues.region,
                wechatBroadcast: formValues.wechatBroadcast.trim(),
                alipayBroadcast: formValues.alipayBroadcast.trim(),
                unionpayBroadcast: formValues.unionpayBroadcast.trim(),
                douyinBroadcast: formValues.douyinBroadcast.trim(),
                updater,
                updatedAt: now,
              };
            }
            return item;
          }),
        }));

        return updated;
      },

      deleteConfig: (id) => {
        const target = get().configs.find((c) => c.id === id);
        if (!target) {
          return { success: false, message: '配置项不存在或已被删除' };
        }
        if (target.isFallback) {
          return {
            success: false,
            message: '该配置为设备类型的系统默认兜底数据，禁止删除',
          };
        }

        set((state) => ({
          configs: state.configs.filter((c) => c.id !== id),
        }));

        return { success: true };
      },
    }),
    {
      name: 'dxcl_speaker_broadcast_storage_v1',
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // 保证两种设备类型的默认兜底配置始终常驻存在
        const existingIds = new Set((state.configs || []).map((c) => c.id));
        const fallbacks = INITIAL_SPEAKER_CONFIGS.filter((c) => c.isFallback);
        const missingFallbacks = fallbacks.filter((f) => !existingIds.has(f.id));
        if (missingFallbacks.length > 0) {
          state.configs = [...(state.configs || []), ...missingFallbacks];
        }
      },
    }
  )
);
