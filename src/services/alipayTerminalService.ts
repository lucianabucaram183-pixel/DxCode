/**
 * 支付宝开放平台 - 碰一下云音箱终端绑定/解绑/状态查询接口服务
 * 业务场景：商户三方商户号或支付宝子商户号变更时，联动音箱终端状态
 */

export interface AlipayTerminalQueryResult {
  success: boolean;
  isBound: boolean;
  code: string;
  msg: string;
  sub_code?: string;
  sub_msg?: string;
}

export interface AlipayTerminalOpResult {
  success: boolean;
  code: string;
  msg: string;
  sub_code?: string;
  sub_msg?: string;
}

/**
 * 模拟延迟
 */
const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 步骤 3 & 7：查询支付宝子商户号是否绑定有指定终端 (SN)
 * @param alipaySubMerchantId 支付宝子商户号 (例如 2088...)
 * @param deviceSn 碰一下云音箱设备SN
 */
export async function queryAlipayTerminalBound(
  alipaySubMerchantId: string,
  deviceSn: string
): Promise<AlipayTerminalQueryResult> {
  await delay(300);

  // 特殊测试桩：商户号包含 UNBOUND 或以 000 结尾模拟当前未绑定终端场景
  if (alipaySubMerchantId.includes('UNBOUND') || alipaySubMerchantId.endsWith('000')) {
    return {
      success: true,
      isBound: false,
      code: '10000',
      msg: 'Success',
    };
  }

  // 默认正常情况：原号已绑定终端
  return {
    success: true,
    isBound: true,
    code: '10000',
    msg: 'Success',
  };
}

/**
 * 步骤 4：解绑原支付宝子商户号与终端
 * @param alipaySubMerchantId 原支付宝子商户号
 * @param deviceSn 碰一下云音箱设备SN
 */
export async function unbindAlipayTerminal(
  alipaySubMerchantId: string,
  deviceSn: string
): Promise<AlipayTerminalOpResult> {
  await delay(350);

  // 模拟解绑成功
  return {
    success: true,
    code: '10000',
    msg: 'Success',
  };
}

/**
 * 步骤 5 & 7：调用支付宝接口将设备SN绑定到指定支付宝子商户号
 * @param alipaySubMerchantId 待绑定的支付宝子商户号
 * @param deviceSn 碰一下云音箱设备SN
 */
export async function bindAlipayTerminal(
  alipaySubMerchantId: string,
  deviceSn: string
): Promise<AlipayTerminalOpResult> {
  await delay(450);

  const subId = alipaySubMerchantId.trim();

  // 特殊模拟报错测试桩：如果商户号以 888 结尾或包含 ERR/FAIL，模拟支付宝返回具体错误
  if (subId.endsWith('888') || subId.toUpperCase().includes('FAIL') || subId.toUpperCase().includes('ERR')) {
    return {
      success: false,
      code: '40004',
      msg: 'Business Failed',
      sub_code: 'DEVICE_ALREADY_BOUND_TO_OTHER_MERCHANT',
      sub_msg: `设备[${deviceSn}]已被其他商户(208888049911)绑定，需原商户先解绑后重试`,
    };
  }

  // 特殊模拟报错：如果商户号以 999 结尾，模拟商户状态受限
  if (subId.endsWith('999')) {
    return {
      success: false,
      code: '40004',
      msg: 'Business Failed',
      sub_code: 'SUB_MERCHANT_STATUS_ABNORMAL',
      sub_msg: '当前支付宝子商户状态异常或未开通碰一下收单权限，禁止绑定终端',
    };
  }

  // 默认正常绑定成功
  return {
    success: true,
    code: '10000',
    msg: 'Success',
  };
}
