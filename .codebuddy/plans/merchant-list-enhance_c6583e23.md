---
name: merchant-list-enhance
overview: 商户列表：1. 补充易生、乐刷、富友等9个通道的模拟数据（每通道3条）；2. 删除码牌ID和设备类型字段及筛选项。
todos:
  - id: add-mock-data
    content: 补充9个通道各3条模拟数据（共27条），更新 TOTAL_ITEMS_COUNT 为36
    status: completed
  - id: remove-qrcode-devicetype
    content: 删除码牌ID和设备类型：Merchant接口字段、filter state、筛选区JSX、过滤逻辑、表头、表格行、handleStatusChange写入逻辑，修正colSpan
    status: completed
---

## 用户需求

### 1. 补充通道模拟数据

在商户列表中为以下9个通道各补充3条模拟数据（共27条），详情页结构与现有平安自收单保持一致，具体字段用户后续单独调整：

- 易生、乐刷、富友、银盛、国通、易生特殊费率、中投、兴业自收单、拉卡拉

### 2. 删除码牌ID和设备类型

从商户列表中移除以下内容：

- 表格列"码牌ID"和"设备类型"
- 筛选区的码牌ID输入框和设备类型下拉框
- filter state中的 qrCodeId 和 deviceType 字段
- 过滤逻辑中对应的判断条件
- STATUS_UPDATE_RECORDS写入时不再保存 deviceType 和 qrCodeId

## 技术方案

### 修改范围

仅修改 `src/pages/Merchant/MerchantList.tsx` 一个文件，涉及以下改动点：

### 1. 模拟数据补充

在 MOCK_MERCHANTS 数组末尾追加27条新数据，每条数据生成规则：

- id 从 10 开始递增至 36
- channel 按通道顺序循环分配（易生、乐刷、富友、银盛、国通、易生特殊费率、中投、兴业自收单、拉卡拉各3条）
- auditStatus 按不同状态循环（未提交、待初审、初审中、初审驳回、待签约、终审中、终审驳回、终审拒绝、审核通过各3条）
- 其他字段参照现有平安自收单数据模板生成（merchantName、operatingName 等递增命名）

TOTAL_ITEMS_COUNT 从 9 更新为 36。

### 2. 删除码牌ID和设备类型

逐项移除：

| 位置 | 改动 |
| --- | --- |
| Merchant 接口 (18-19行) | 移除 qrCodeId 和 deviceType 字段 |
| MOCK_MERCHANTS 每条数据 | 移除 qrCodeId 和 deviceType 属性 |
| filter state (174/176行) | 移除 qrCodeId 和 deviceType |
| handleReset (273/275行) | 移除对应重置逻辑 |
| 筛选区 JSX (444-475行) | 删除码牌ID输入框和设备类型下拉框两个筛选行 |
| 过滤逻辑 (297/299行) | 移除两条 if 判断 |
| handleStatusChange (213-214行) | 移除写入 deviceType 和 qrCodeId |
| 表头 (527-528行) | 删除码牌ID和设备类型两个 th |
| 表格行 (553-554行) | 删除码牌ID和设备类型两个 td |
| 空状态 colSpan (737行) | 20 → 18 |


### 3. 注意事项

- MerchantList.tsx 中的 Merchant 接口与 MerchantDetailModal.tsx 中的接口相互独立，修改不影响详情弹窗
- 表格列数从20减至18，colSpan 同步调整
- localStorage 中已缓存的旧数据可能含 qrCodeId/deviceType，新数据生成后不会包含这些字段