---
name: fix-taobao-flowcoin-blank-page
overview: 修复淘宝闪购流量币报名页面空白问题：localStorage 旧数据缺少 storeId 字段导致运行时崩溃
todos:
  - id: fix-storeid-crash
    content: 在 useTaobaoFlowCoinViewModel.ts 中修复两处：filteredData 使用 (item.storeId || '') 防御性编程 + localStorage 初始化兼容旧数据补充默认 storeId
    status: completed
  - id: verify-fix
    content: 使用 [skill:webapp-testing] 验证页面正常加载，数据表格可以渲染
    status: completed
    dependencies:
      - fix-storeid-crash
---

## 问题描述

淘宝闪购流量币报名管理页面打开后显示空白，原因是之前重构时新增了 `storeId` 字段，但 `localStorage` 中仍缓存着旧版本数据（无 `storeId` 字段）。`filteredData` 计算中 `item.storeId.toLowerCase()` 访问 `undefined` 导致 `TypeError`，React 组件树崩溃。

## 修复目标

1. 在 `filteredData` 过滤逻辑中使用防御性编程，避免 `undefined.toLowerCase()` 崩溃
2. 在 `localStorage` 初始化时兼容旧数据，自动为缺失 `storeId` 的数据补充默认值

## 修改文件

`src/pages/Application/TaobaoFlowCoin/useTaobaoFlowCoinViewModel.ts`

## 修改点

### 1. 防御性编程（第707行）

```ts
// 修改前
if (appliedFilters.storeId && !item.storeId.toLowerCase().includes(appliedFilters.storeId.toLowerCase())) return false;

// 修改后
if (appliedFilters.storeId && !(item.storeId || '').toLowerCase().includes(appliedFilters.storeId.toLowerCase())) return false;
```

### 2. localStorage 兼容旧数据（第627-633行）

```ts
// 修改前
const [stores, setStores] = useState<TaobaoFlowCoinItem[]>(() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : INITIAL_DATA;
  } catch {
    return INITIAL_DATA;
  }
});

// 修改后
const [stores, setStores] = useState<TaobaoFlowCoinItem[]>(() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((item: any) => ({
        ...item,
        storeId: item.storeId || 'STORE_UNKNOWN',
      }));
    }
    return INITIAL_DATA;
  } catch {
    return INITIAL_DATA;
  }
});
```