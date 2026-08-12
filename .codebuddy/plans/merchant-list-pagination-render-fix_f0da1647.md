---
name: merchant-list-pagination-render-fix
overview: 修复 MerchantList 表格渲染绕过分页的 bug：tbody 中错误使用 filteredData.map（全部数据）而非 paginatedData.map（当前页数据），导致每页10条时仍展示全部36条。
todos:
  - id: fix-tbody-data-source
    content: 将 MerchantList.tsx tbody 中的 filteredData 改为 paginatedData
    status: completed
  - id: verify-pagination
    content: 本地构建并浏览器验证分页生效：第1页1-10条，第2页11-20条，第3页21-30条，第4页31-36条
    status: completed
    dependencies:
      - fix-tbody-data-source
---

## 问题描述

商户列表设置了"每页10条"，分页器正确显示"1-10 共 36条"以及页码 1/2/3/4，但表格区域无视分页，把全部 36 条商户（从商户 18 到商户 36）一次性全部展示。

## 根因

`src/pages/Merchant/MerchantList.tsx` 的 `<tbody>` 渲染时使用了 `filteredData.map(...)`（已过滤的全部数据），而不是分页后的 `paginatedData.map(...)`，导致表格绕过了分页逻辑。

## 修复内容

将第 599-600 行的 `filteredData` 引用改为 `paginatedData`，让表格严格只渲染当前页的数据。

## 修改策略

最小化单点替换：将 `<tbody>` 中两处 `filteredData` 替换为 `paginatedData`。

## 技术决策

- 不引入新状态/新依赖
- 保留 `filteredData` 作为过滤源（供分页器显示总条数 `1-10 共 36条`）
- 仅替换渲染层的数据源引用

## 涉及代码

**文件**：`src/pages/Merchant/MerchantList.tsx` 第 599-600 行

修改前：

```
{filteredData.length > 0 ? (
  filteredData.map((item) => (
```

修改后：

```
{paginatedData.length > 0 ? (
  paginatedData.map((item) => (
```