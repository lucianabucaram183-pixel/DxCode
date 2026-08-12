---
name: amap-store-list-simplify
overview: 精简高德门店开通信息页面：移除操作列的"档案"按钮，移除表格4个字段列（认证类型、门店类型、地区及详细地址、商户入驻状态），移除3个筛选项（认证类型、门店类型、商户入驻状态），修改查询结果弹框（去除主体类型、门店类型、商户入驻结果，增加门店ID字段）。
todos:
  - id: remove-filters-ui
    content: 移除 AmapStoreList.tsx 筛选区域中认证类型、门店类型、商户入驻状态三个 select 下拉
    status: completed
  - id: remove-table-columns
    content: 移除 AmapStoreList.tsx 表格中认证类型、门店类型、地区及详细地址、商户入驻状态四列（表头+数据行），调整 colSpan 和操作列宽度
    status: completed
  - id: remove-archive-button
    content: 移除 AmapStoreList.tsx 操作列中的"档案"按钮，调整操作列宽度
    status: completed
  - id: update-query-result-modal
    content: 修改 AmapStoreList.tsx 查询结果弹框：移除主体类型、门店类型、商户入驻结果区块，新增门店ID字段展示
    status: completed
  - id: cleanup-viewmodel-filters
    content: 清理 useAmapStoreViewModel.ts 中 filters 状态和过滤逻辑，移除 certType、storeFrontType、merchantSettleStatus 的过滤判断
    status: completed
  - id: verify-build
    content: 检查项目编译运行是否有报错
    status: completed
    dependencies:
      - remove-filters-ui
      - remove-table-columns
      - remove-archive-button
      - update-query-result-modal
      - cleanup-viewmodel-filters
---

## 用户需求

精简高德门店开通信息页面（AmapStoreList.tsx），具体变更：

### 1. 操作列去除"档案"按钮

移除每行操作列中的"档案"按钮（`<Eye>`图标 + "档案"文字），保留"查询结果"和"查看评分"两个按钮。操作列宽度从 `w-72 min-w-[280px]` 缩小为 `w-52 min-w-[220px]`。

### 2. 表格移除4列

从表格列头和每行数据中移除以下4列：

- 认证类型（企业法人/个人商户badge）
- 门店类型（普通实体店/国际店/虚拟店badge）
- 地区及详细地址（省市区 + 详细地址）
- 商户入驻状态（状态badge + 失败原因）

表格空数据提示行的 `colSpan` 从 `14` 调整为 `10`。

### 3. 筛选项移除3个

移除筛选区域中的3个下拉选择器：

- 认证类型（企业法人认证/个人商户认证）
- 门店类型（普通实体店/国际店/虚拟店）
- 商户入驻状态（6种状态选项）

同时清理 ViewModel 中 `filters` 状态、`handleResetFilters`、`filteredData` 里的对应过滤逻辑。

### 4. 查询结果弹框修改

- 移除顶部信息区的"主体类型"badge 和"门店类型"文字
- 移除"商户入驻结果"整个区块（包括状态badge、超时提示、失败原因）
- 在顶部信息区新增"高德门店ID"字段显示

## 技术方案

### 修改范围

仅修改两个文件，不新增任何文件，保留数据模型和存档详情弹窗不变。

| 文件 | 修改类型 | 说明 |
| --- | --- | --- |
| `src/pages/Application/AmapStore/AmapStoreList.tsx` | MODIFY | UI层：移除表格列、筛选项、操作按钮、修改弹框 |
| `src/pages/Application/AmapStore/useAmapStoreViewModel.ts` | MODIFY | 逻辑层：清理filters状态和过滤判断 |


### 实施策略

**分批修改 AmapStoreList.tsx（约10处修改点）**：

1. 移除3个筛选器select（第326-374行）
2. 移除4个表格列头th（第509-512行）
3. 移除4个表格数据td（第569-587行）
4. 移除操作列"档案"按钮（第620-627行），调整操作列宽度
5. 修改空状态colSpan（第660行）
6. 修改查询结果弹框（第762-801行）：移除主体类型/门店类型/入驻结果区块，新增门店ID

**清理 useAmapStoreViewModel.ts（约4处修改点）**：

1. filters初始值移除 `certType`、`storeFrontType`、`merchantSettleStatus`（第533-535行）
2. `handleResetFilters` 默认值同步移除（第592-594行）
3. `filteredData` 过滤逻辑移除3个if块（第631-639行）

### 保持不变的部分

- `AmapStoreItem` 数据接口：certType、storeFrontType、merchantSettleStatus 字段保留，因档案详情弹窗（isDetailOpen）仍需展示这些数据
- `getCertTypeBadge`、`getStoreFrontTypeBadge`、`getMerchantSettleStatusBadge` 辅助函数：保留，仍被档案详情弹窗和评分弹窗引用
- `openDetail`、`openAdd` 函数：保留，档案详情弹窗和手动建档弹窗代码不动
- Mock初始数据：certType、storeFrontType、merchantSettleStatus 字段保留，数据完整