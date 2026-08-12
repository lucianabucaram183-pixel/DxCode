---
name: taobao-flowcoin-list-refactor
overview: 重构淘宝闪购流量币报名管理列表页：去除备用手动建档、调整表格字段（去认证类型/门店类型/服务状态/数字化门店状态，加门店ID）、操作列去档案查看、筛选项同步调整、审核失败行增加查看原因按钮
design:
  architecture:
    framework: react
    component: shadcn
  styleKeywords:
    - MD3
    - 简洁
  fontSystem:
    fontFamily: PingFang SC
    heading:
      size: 18px
      weight: 700
    subheading:
      size: 14px
      weight: 600
    body:
      size: 13px
      weight: 400
  colorSystem:
    primary:
      - "#1977F0"
    background:
      - "#F8FAFC"
      - "#FFFFFF"
    text:
      - "#1E293B"
    functional:
      - "#F43F5E"
      - "#10B981"
todos:
  - id: update-viewmodel-interface
    content: 在 TaobaoFlowCoinItem 接口新增 storeId 字段，为 INITIAL_DATA 20条数据补充 storeId
    status: completed
  - id: update-viewmodel-filters
    content: 调整 ViewModel 的 filters 状态（去4增1），同步调整过滤逻辑和重置方法
    status: completed
    dependencies:
      - update-viewmodel-interface
  - id: update-viewmodel-remove-add
    content: 移除 ViewModel 中手动建档相关状态和方法（isAddOpen/handleCreateSubmit/openAdd/newItem），调整 return 导出
    status: completed
    dependencies:
      - update-viewmodel-filters
  - id: update-list-filters
    content: 调整 TaobaoFlowCoinList 筛选区：去4个筛选项，新增门店Id输入框，删除备用手动建档按钮
    status: completed
    dependencies:
      - update-viewmodel-filters
  - id: update-list-table-columns
    content: 调整数据表格列：去4列加1列（门店Id），调整colSpan，更新操作列去除档案按钮
    status: completed
    dependencies:
      - update-list-filters
  - id: add-fail-reason-modal
    content: 新增"查看原因"弹框，在操作列为审核失败数据增加查看原因按钮，移除列表中原因文本显示
    status: completed
    dependencies:
      - update-list-table-columns
  - id: remove-modals
    content: 移除手动建档弹窗(Modal 4)和档案详情弹窗(Modal 2)，清理未使用的import，检查lint
    status: completed
    dependencies:
      - add-fail-reason-modal
---

## 需求概述

对淘宝闪购流量币报名管理页面（TaobaoFlowCoinList.tsx）进行以下5项调整：

### 核心功能调整

| 序号 | 功能 | 说明 |
| --- | --- | --- |
| 1 | 去除备用手动建档功能 | 移除"备用手动建档"按钮及对应的手动建档弹窗（Modal 4），同时移除ViewModel中的相关状态和方法 |
| 2 | 字段调整 | 数据表格去除"认证类型"、"门店类型"、"服务状态"、"数字化门店状态"4个字段列，新增"门店Id"字段列 |
| 3 | 操作列去除档案查看 | 移除操作列中的"档案"按钮（查看完整档案详情功能） |
| 4 | 筛选项调整 | 筛选区去除"认证类型"、"门店类型"、"数字化门店状态"、"服务状态"4个筛选项，新增"门店Id"输入框筛选项（支持模糊搜索） |
| 5 | 审核失败查看原因 | 报名状态为"审核拒绝"或"报名失败"的数据，在操作列增加"查看原因"按钮，点击后弹框显示驳回原因，需手动关闭弹框；列表中不再直接显示原因内容 |


### 涉及文件

- `src/pages/Application/TaobaoFlowCoin/useTaobaoFlowCoinViewModel.ts`
- `src/pages/Application/TaobaoFlowCoin/TaobaoFlowCoinList.tsx`

## 技术方案

### 1. 数据模型调整（useTaobaoFlowCoinViewModel.ts）

**TaobaoFlowCoinItem 接口新增 `storeId` 字段：**

```ts
export interface TaobaoFlowCoinItem {
  // ...existing fields
  storeId: string;  // 新增：门店Id
}
```

**INITIAL_DATA 为每条数据补充 `storeId` 字段**，格式如 `STORE001`、`STORE002`...

**filters 状态调整：**

- 移除：`certType`、`storeFrontType`、`digitalPoiStatus`、`serviceStatus`
- 新增：`storeId`（字符串，默认空）

**过滤逻辑调整（filteredData）：**

- 移除对 `certType`、`storeFrontType`、`digitalPoiStatus`、`serviceStatus` 的过滤
- 新增对 `storeId` 的模糊搜索：`item.storeId.toLowerCase().includes(appliedFilters.storeId.toLowerCase())`

**移除手动建档相关：**

- 移除 `isAddOpen` 状态
- 移除 `openAdd` 方法
- 移除 `handleCreateSubmit` 方法
- 移除 `newItem` / `setNewItem` 状态

### 2. 页面组件调整（TaobaoFlowCoinList.tsx）

**筛选区调整（第158-294行）：**

- 删除"认证类型"筛选项（第185-193行）
- 删除"门店类型"筛选项（第194-203行）
- 删除"数字化门店状态"筛选项（第204-214行）
- 删除"服务状态"筛选项（第215-223行）
- 在"聚合商户号"筛选项后新增"门店Id"筛选项（输入框，支持模糊搜索）
- 删除筛选区底部的"备用手动建档"按钮（第288-293行）

**表格列调整（第302-317行表头，第320-378行数据行）：**

- 删除："认证类型"列、"门店类型"列、"服务状态"列、"数字化门店状态"列
- 新增："门店Id"列（在"聚合商户号"列后）
- 调整 `colSpan` 从15改为12（去掉4列加1列，净减3列）

**操作列调整（第363-378行）：**

- 删除"档案"按钮（第365-367行）
- 对"审核拒绝"或"报名失败"状态的数据，在操作列增加"查看原因"按钮

**新增"查看原因"弹框：**

- 新增状态：`isFailReasonOpen`、`failReasonItem`
- 弹框内容：显示驳回原因（digitalPoiFailReason 或 signupFailReason）
- 弹框有"关闭"按钮，需手动关闭
- 列表中不再显示原因文本（移除第90-97行和第136-143行的原因显示）

**移除手动建档弹窗（Modal 4，第667-755行）：**

- 删除整个 Modal 4 的代码块
- 移除 `isAddOpen`、`setIsAddOpen`、`openAdd`、`handleCreateSubmit`、`newItem`、`setNewItem` 的引用

**移除"档案详情"弹窗（Modal 2，第506-594行）：**

- 删除整个 Modal 2 的代码块
- 移除 `isDetailOpen`、`setIsDetailOpen`、`openDetail`、`selectedItem` 的引用

### 3. 文件修改范围

```
src/pages/Application/TaobaoFlowCoin/useTaobaoFlowCoinViewModel.ts  [MODIFY]
  - 接口新增 storeId 字段
  - INITIAL_DATA 20条数据补充 storeId
  - filters 状态增删字段
  - 过滤逻辑调整
  - 移除手动建档相关状态和方法
  - handleResetFilters 调整
  - return 语句移除相关导出

src/pages/Application/TaobaoFlowCoin/TaobaoFlowCoinList.tsx  [MODIFY]
  - 移除手动建档弹窗(Modal 4)
  - 移除档案详情弹窗(Modal 2)
  - 筛选区调整（去4增1）
  - 表格列调整（去4增1）
  - 操作列去除"档案"按钮
  - 新增"查看原因"弹框和按钮
  - 列表中不再显示原因文本
  - import 语句清理（移除未使用的 Layers/FileText/User/Phone 图标）
```

## 实施细节

### 查看原因弹框设计

弹框触发条件：`item.digitalPoiStatus === '审核拒绝'` 或 `item.signupStatus === '报名失败'`

弹框内容：

- 标题："驳回原因详情"
- 显示：申请单号、经营名称、驳回环节（门店数字化/流量币报名）、驳回原因
- 底部："关闭"按钮

### 门店Id mock数据规则

`storeId` 格式：`STORE` + 3位数字，如 `STORE001`、`STORE002`...`STORE020`

### 操作列按钮最终状态

| 状态 | 显示按钮 |
| --- | --- |
| 正常数据 | 查询结果 |
| 报名成功 | 查询结果、查看效果 |
| 审核拒绝/报名失败 | 查询结果、查看原因 |


## 设计说明

本次调整为功能性重构，不涉及视觉风格变更。所有新增的"查看原因"弹框沿用现有弹框设计风格（圆角28px、backdrop模糊遮罩、primary-500主题色按钮）。

**"查看原因"弹框布局：**

- 弹框标题区：左侧图标+文字"驳回原因详情"，右侧关闭X按钮
- 内容区：申请单号、经营名称、驳回环节标签、驳回原因（rose-50背景高亮）
- 底部：右对齐"关闭"按钮（primary-500样式）

## Agent Extensions

### SubAgent

- **code-explorer**
- Purpose: 在实施前再次确认需要修改的具体代码行号和上下文，确保替换精准
- Expected outcome: 获取精确的代码位置信息，指导后续 replace_in_file 操作