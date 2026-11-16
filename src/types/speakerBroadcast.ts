export type SpeakerDeviceType = '华智融云音响' | '碰一下云音箱';
export type SpeakerDeviceFilterType = '全部' | '华智融云音响' | '碰一下云音箱';

export interface EffectiveRegionConfig {
  allProvinces: boolean;
  provinces: string[];
  allCities: boolean;
  cities: string[];
  allDistricts: boolean;
  districts: string[];
  summary: string;
}

export interface SpeakerBroadcastConfigItem {
  id: string;
  /** 模板名称 */
  templateName: string;
  /** 设备类型 */
  deviceType: SpeakerDeviceType;
  /** 关联活动标签显示文案列表（格式：活动标签名称（所属通道）） */
  activityTagNames: string[];
  /** 生效区域结构化配置 */
  region: EffectiveRegionConfig;
  /** 微信支付播报前缀（仅中文，后固定拼接 xx.xx元） */
  wechatBroadcast: string;
  /** 支付宝支付播报前缀（仅中文，后固定拼接 xx.xx元） */
  alipayBroadcast: string;
  /** 云闪付支付播报前缀（仅中文，后固定拼接 xx.xx元） */
  unionpayBroadcast: string;
  /** 抖音支付播报前缀（仅中文，后固定拼接 xx.xx元） */
  douyinBroadcast: string;
  /** 是否为设备类型系统默认兜底配置（不可删除，无删除按钮） */
  isFallback: boolean;
  /** 操作人 / 创建人 */
  operator: string;
  /** 创建时间 */
  createdAt: string;
  /** 更新人 */
  updater: string;
  /** 更新时间 */
  updatedAt: string;
}

export interface SpeakerBroadcastFilterState {
  templateName: string;
  deviceType: SpeakerDeviceFilterType;
  activityTags: string[];
  region: EffectiveRegionConfig;
  operator: string;
  createTimeRange: [string, string];
  updater: string;
  updateTimeRange: [string, string];
}

export interface SpeakerBroadcastFormValues {
  templateName: string;
  deviceType: SpeakerDeviceType | '';
  activityTagNames: string[];
  region: EffectiveRegionConfig;
  wechatBroadcast: string;
  alipayBroadcast: string;
  unionpayBroadcast: string;
  douyinBroadcast: string;
}
