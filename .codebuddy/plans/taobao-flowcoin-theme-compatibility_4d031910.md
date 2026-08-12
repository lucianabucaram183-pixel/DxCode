---
name: taobao-flowcoin-theme-compatibility
overview: 将淘宝闪购流量币报名管理页面中的硬编码琥珀色（amber-*）操作按钮和交互控件颜色替换为系统动态主题色（primary-*），实现与系统5种主题色（蓝/翡翠/紫/琥珀/玫瑰）的完整兼容。
todos:
  - id: replace-operational-colors
    content: 将 TaobaoFlowCoinList.tsx 中所有操作类 amber-* 颜色替换为 primary-*，保留数据语义色（余额区分、门店类型徽章、服务状态徽章）
    status: completed
  - id: verify-theme-switch
    content: 在浏览器中切换 5 种主题色和暗色模式，验证页面所有按钮和交互元素颜色正确响应
    status: completed
    dependencies:
      - replace-operational-colors
---

## 需求概述

将淘宝闪购流量币报名管理页面（TaobaoFlowCoinList.tsx）中所有硬编码的 `amber-*` 操作颜色替换为 `primary-*` 系统主题色变量，使页面能随用户选择的主题色（蓝色/翡翠绿/紫色/琥珀色/玫瑰色）自动适配。

## 核心要求

- 所有操作类 UI 元素（按钮、输入框焦点环、分页控件、弹窗按钮、图标等）的颜色从 `amber-*` 替换为 `primary-*`
- 数据驱动的语义色保持不变（如流量币余额高/低区分的 emerald-600 / amber-600）
- 需同时保留 dark 模式下的 dark: 变体颜色
- 替换后页面在 5 种主题色下均能正常显示

## 技术方案

### 替换策略

基于项目已有的 `--primary-50` 到 `--primary-950` CSS 变量体系（由 `MainLayout.tsx` 动态注入），将 TaobaoFlowCoinList.tsx 中所有操作色阶从 `amber-*` 一对一映射为 `primary-*`：

| 原值 | 替换为 |
| --- | --- |
| `amber-50` | `primary-50` |
| `amber-100` | `primary-100` |
| `amber-200` | `primary-200` |
| `amber-400` | `primary-400` |
| `amber-500` | `primary-500` |
| `amber-600` | `primary-600` |
| `amber-700` | `primary-700` |
| `amber-900` | `primary-900` |
| `amber-950` | `primary-950` |


### 保留不动的 amber 颜色

- **第359行** 流量币余量徽章中的 `amber-600` / `emerald-600`：属于数据状态语义色（高余额 vs 低余额），非操作色
- **第58-68行** `getStoreFrontTypeBadge` 中的 `amber-*`（国际店徽章）：属于数据分类语义色
- **第110-122行** `getServiceStatusBadge` 中的 `emerald-*`（已生效徽章）：属于数据状态语义色

### 需替换的位置（共约30处）

**页面外层（3处）**

1. 头部图标 `bg-amber-500` → `bg-primary-500`
2. 备用手动建档按钮 `bg-amber-500 hover:bg-amber-600 focus:ring-amber-500`
3. 子标题文字 `text-amber-600 dark:text-amber-400`（经营名称列头 + 数据行）

**筛选区域（11处）**

4. 10个输入框/select的 `focus:ring-amber-500`
5. 团队下拉按钮 `focus:ring-amber-500`
6. 查询按钮 `bg-amber-500 hover:bg-amber-600`

**操作列（3处）**

7. 档案按钮 `hover:text-amber-700 dark:hover:text-amber-400` + `hover:bg-amber-50 dark:hover:bg-amber-950/30`
8. 查询结果按钮 `bg-amber-500 hover:bg-amber-600`
9. 查看效果按钮 `text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/30`

**分页控件（2处）**

10. 当前页按钮 `bg-amber-500`
11. 下拉框 `focus:ring-amber-500`

**弹窗1：查询结果（3处）**

12. 弹窗标题图标 `text-amber-500`
13. "我知道了"按钮 `bg-amber-500 hover:bg-amber-600`

**弹窗2：档案详情（6处）**

14. 弹窗标题图标 `text-amber-500`
15. 聚合商户号显示 `text-amber-600 dark:text-amber-400`
16. 经营名称显示 `text-amber-600 dark:text-amber-400`
17. section 图标 `text-amber-500`（3处：User/MapPin/Phone）

**弹窗3：效果数据（2处）**

18. 弹窗标题图标 `text-amber-500`
19. 流量币余额区域及相关颜色
20. "确定"按钮 `bg-amber-500 hover:bg-amber-600`

**弹窗4：手动建档（10+处）**

21. 弹窗标题图标 `text-amber-500`
22. 提示框 `bg-amber-50/50 dark:bg-amber-950/20 border-amber-100/50 dark:border-amber-900/40 text-amber-700 dark:text-amber-400`
23. 7个输入框 `focus:ring-amber-500`
24. 2个select `focus:ring-amber-500`
25. 保存按钮 `bg-amber-500 hover:bg-amber-600`

### 实现方式

纯文本替换，不涉及逻辑变更。只需将 `TaobaoFlowCoinList.tsx` 中上述位置的 `amber` 替换为 `primary`，保留 `dark:` 前缀和色阶数字不变。