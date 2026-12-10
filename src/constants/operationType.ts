/**
 * 商户资料变更记录 —— 操作类型统一标签
 * 商户详情「商户资料变更记录」与「商户资料变更记录」菜单共用同一份映射，保证标签取值一致；
 * 兼容旧数据（业务员分配 / 变更基础信息 / 更新商户号等）统一归一到新标签。
 */
export const OPERATION_TYPE_MAP: Record<string, { label: string; color: string }> = {
  基础信息变更: { label: '基础信息变更', color: 'blue' },
  结算周期变更: { label: '结算周期变更', color: 'orange' },
  三方商户信息覆盖: { label: '三方商户信息覆盖', color: 'purple' },
  商户号变更: { label: '商户号变更', color: 'cyan' },
  审核状态变更: { label: '终止入网', color: 'green' },
  终止入网: { label: '终止入网', color: 'green' },
  哆鑫宝账号变更: { label: '哆鑫宝账号变更', color: 'magenta' },
  三方商户资料更新: { label: '三方商户资料更新', color: 'volcano' },
  登录密码重置: { label: '登录密码重置', color: 'gold' },
  退款密码重置: { label: '退款密码重置', color: 'lime' },
  交易状态变更: { label: '交易状态变更', color: 'cyan' },
  刷新经纬度: { label: '刷新经纬度', color: 'geekblue' },
  修改签约手机号: { label: '修改签约手机号', color: 'purple' },
  刷新签约链接: { label: '刷新签约链接', color: 'volcano' },
  商户转移: { label: '商户转移', color: 'blue' },
  // —— 兼容旧数据（展示时统一归一到上面的新标签）——
  业务员分配: { label: '商户转移', color: 'blue' },
  变更基础信息: { label: '基础信息变更', color: 'blue' },
  变更结算周期: { label: '结算周期变更', color: 'orange' },
  审核状态变更记录: { label: '终止入网', color: 'green' },
  更新商户号: { label: '商户号变更', color: 'cyan' },
  更新三方商户号: { label: '商户号变更', color: 'cyan' },
  华夏GT三方信息覆盖与国通报备: { label: '三方商户信息覆盖', color: 'purple' },
};

/** 操作类型标签配色（Tailwind，语义对齐 antd Tag color，支持深色模式） */
export const OPERATION_TYPE_TAG_CLS: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900',
  orange: 'bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900',
  purple: 'bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-900',
  cyan: 'bg-cyan-50 text-cyan-600 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-900',
  green: 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  magenta: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-200 dark:bg-fuchsia-950/40 dark:text-fuchsia-300 dark:border-fuchsia-900',
  volcano: 'bg-red-50 text-red-600 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900',
  gold: 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  lime: 'bg-lime-50 text-lime-600 border-lime-200 dark:bg-lime-950/40 dark:text-lime-300 dark:border-lime-900',
  geekblue: 'bg-indigo-50 text-indigo-600 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900',
  default: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

/** 取操作类型展示标签（未收录的类型原样展示） */
export const operationTypeLabel = (type?: string): string => {
  const raw = (type || '').trim();
  if (!raw) return '—';
  return OPERATION_TYPE_MAP[raw]?.label || raw;
};

/** 取操作类型标签样式（未收录的类型走默认灰） */
export const operationTypeTagCls = (type?: string): string => {
  const raw = (type || '').trim();
  const color = OPERATION_TYPE_MAP[raw]?.color;
  return (color && OPERATION_TYPE_TAG_CLS[color]) || OPERATION_TYPE_TAG_CLS.default;
};
