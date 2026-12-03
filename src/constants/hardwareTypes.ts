/**
 * 硬件类型清单（唯一口径）
 * 说明：取商户表设备产品目录中「硬件」的产品名称，编号由技术部门制定；
 *      本清单供模板说明、编号解析、库存筛选共用。
 */
export const HARDWARE_TYPE_CATALOG = [
  '华智融云打印机NOP701',
  'D2单屏收银机SM-D2',
  '前厅打印机XY-QT',
  '后厨打印机XY-HC',
  '抖音买单立牌DYMD-LP',
  '双屏收银机HLD-SYJ-SP',
  '前厅打印机JB-QT',
  '后厨打印机JB-HC',
  '抖音点餐桌码DY-DC',
  '支付宝点餐码ZFB-DC',
] as const;

/** 需要生成绑定码的硬件类型（云打印机具备蓝牙/WiFi 绑定能力） */
export const BIND_CODE_HARDWARE_TYPES = ['华智融云打印机NOP701'];
