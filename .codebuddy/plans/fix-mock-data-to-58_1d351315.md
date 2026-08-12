---
name: fix-mock-data-to-58
overview: 将mock商户数据从36条修正为58条：8个非限制通道各7条（企业3+个体户3+个人1=7组合）=56条，兴业自收单/平安自收单各1条=2条，总计58条。
todos:
  - id: rewrite-mock-data
    content: 重写MOCK_MERCHANTS数组为58条数据并按规则分配组合，更新MOCK_DATA_VERSION为38
    status: completed
  - id: verify-build-effect
    content: 启动开发服务器验证：确认58条数据显示正常、筛选/分页/结算卡片按商户类型正确过滤
    status: completed
    dependencies:
      - rewrite-mock-data
---

将mock商户数据从36条调整为58条，确保每种商户类型与结算方式的组合都有对应的mock数据条目。8个非限制通道各7条(企业x3+个体户x3+个人x1=7)，兴业自收单/平安自收单各1条，总计58条。

## 技术方案

### 修改文件

- `src/pages/Merchant/MerchantList.tsx`

### 修改内容

1. **MOCK_MERCHANTS数组**：从36条扩展为58条
2. **MOCK_DATA_VERSION**：37 -> 38

### 数据分配方案

每个非限制通道的7条数据组合：

| 商户类型 | 结算方式 | accountType |
| --- | --- | --- |
| 企业 | 对公 | 对公 |
| 企业 | 对私法人 | 对私法人 |
| 企业 | 对私非法人 | 对私非法人 |
| 个体户 | 对公 | 对公 |
| 个体户 | 对私法人 | 对私法人 |
| 个体户 | 对私非法人 | 对私非法人 |
| 个人 | 对私法人 | 对私法人 |


8个非限制通道：易生、乐刷、富友、银盛、国通、易生特殊费率、中投、拉卡拉

2个限制通道各1条：兴业自收单(个体户+对私法人)、平安自收单(个体户+对私法人)

### merchantNature赋值规则

- 企业商户: '企业'
- 个体户商户: '个体户'
- 个人商户: '个体户'

### 其他属性模拟

- auditStatus: 循环分配（未提交/待初审/初审中/初审驳回/待签约/终审中/终审驳回/终审拒绝/审核通过等）
- merchantStatus: 默认'正常'
- transactionStatus: 默认'开启'
- 其他字段保持合理模拟值

### 无需修改的文件

- `MerchantDetailModal.tsx` — 结算卡片已按商户类型自动过滤
- 筛选器、表格列均无需改动
- colSpan={19} 保持不变

### 性能说明

- 纯数据变更，无逻辑修改
- localStorage版本号检测机制将自动加载新数据