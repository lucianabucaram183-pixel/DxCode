---
name: merchant-list-data-freshness-fix
overview: 修复 MerchantList 组件因 localStorage 缓存导致新增 mock 数据（通道）不显示的问题：增加数据版本/条数比对，自动识别并刷新陈旧缓存。
todos:
  - id: fix-mock-data-version
    content: 在 MerchantList.tsx 中添加 MOCK_DATA_VERSION 常量并改造 useState 初始化与 useEffect 持久化逻辑，实现 MOCK_MERCHANTS 缓存自动失效机制
    status: completed
  - id: verify-build
    content: 本地构建验证无 lint 错误，并通过浏览器确认 36 条多通道数据全部显示
    status: completed
    dependencies:
      - fix-mock-data-version
---

## 问题描述

商户列表只显示 9 条数据（全是"平安自收单"），分页栏显示"1-9 共 9条"。期望显示完整的 36 条数据（覆盖 9 个通道：平安自收单、易生、乐刷、富友、银盛、国通、易生特殊费率、中投、兴业自收单、拉卡拉）。

## 根因

`src/pages/Merchant/MerchantList.tsx:188-191` 的 useState 初始化函数优先读取 `localStorage.getItem('MOCK_MERCHANTS')`，当缓存存在时直接使用缓存数据，忽略了代码中已经更新的 MOCK_MERCHANTS 数组。

## 问题链路

1. 用户首次打开页面时 localStorage 为空，加载了最初的 9 条 MOCK_MERCHANTS
2. useEffect 立即将这 9 条数据写入 localStorage
3. 后续在 MOCK_MERCHANTS 数组中追加了 27 条新数据（覆盖 8 个新通道）
4. 用户再次访问页面时，useState 读取 localStorage 的 9 条旧数据
5. 代码中的 36 条新数据完全没被加载

## 核心修复要求

- 用户无需手动清缓存即可看到完整的 36 条多通道数据
- 保持页面"修改交易状态"等操作的本地持久化能力
- 后续在 MOCK_MERCHANTS 中继续添加新数据后，刷新页面能自动生效

## 技术方案

### 修复策略

引入**数据版本号（Data Version）**机制，自动检测 MOCK_MERCHANTS 是否有更新。当代码中的版本与 localStorage 中保存的版本不一致时，用最新的 MOCK_MERCHANTS 覆盖本地缓存。

### 实现细节

**文件**：`src/pages/Merchant/MerchantList.tsx`

1. **新增版本常量**（在 MOCK_MERCHANTS 数组声明后）：

```ts
const MOCK_DATA_VERSION = 36; // 与 MOCK_MERCHANTS.length 保持一致
```

2. **改造 useState 初始化**（第 188-191 行）：

```ts
const [merchants, setMerchants] = useState<Merchant[]>(() => {
const saved = localStorage.getItem('MOCK_MERCHANTS');
const savedVersion = localStorage.getItem('MOCK_DATA_VERSION');
if (saved && savedVersion && Number(savedVersion) === MOCK_DATA_VERSION) {
return JSON.parse(saved);
}
return MOCK_MERCHANTS;
});
```

3. **改造 useEffect 持久化**（第 224-226 行）：

```ts
useEffect(() => {
localStorage.setItem('MOCK_MERCHANTS', JSON.stringify(merchants));
localStorage.setItem('MOCK_DATA_VERSION', String(MOCK_DATA_VERSION));
}, [merchants]);
```

### 关键设计点

- **数据迁移友好**：用户已有的"修改交易状态"操作在版本号匹配时仍能持久化加载
- **未来扩展方便**：今后若需追加新数据，只需更新 MOCK_MERCHANTS 数组并将 `MOCK_DATA_VERSION` 同步调整
- **无破坏性变更**：不影响 STATUS_UPDATE_RECORDS 等其他 localStorage 键

### 性能与可靠性

- 复杂度 O(1)，版本号比较为常量时间
- 不引入额外的网络请求或异步操作
- 用户操作（状态修改）依然实时同步到 localStorage