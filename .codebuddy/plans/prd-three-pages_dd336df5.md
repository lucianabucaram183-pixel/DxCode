---
name: prd-three-pages
overview: 根据项目现有代码实现和规格文档，为"Banner管理"、"高德门店开通信息"、"淘宝闪购流量币报名管理"三个页面分别编写完整的产品需求文档（PRD），以 .md 文件格式存放在项目根目录。
todos:
  - id: create-banner-prd
    content: 生成 PRD_BANNER_MANAGEMENT.md：Banner管理的完整需求文档
    status: completed
  - id: create-amap-prd
    content: 生成 PRD_AMAP_STORE.md：高德门店开通信息的完整需求文档
    status: completed
  - id: create-taobao-prd
    content: 生成 PRD_TAOBAO_FLOWCOIN.md：淘宝闪购流量币报名管理的完整需求文档
    status: completed
---

## 用户需求

根据当前多鑫创联管理系统项目代码实现，整理三个页面的完整产品需求文档（PRD），每个页面输出一个独立的 .md 文件存放于项目根目录。

### 三个页面

1. **内容投放管理 - Banner管理**
2. **高德门店开通信息**  
3. **淘宝闪购流量币报名管理**

### 文档要求

每个 PRD 文档应包含以下完整内容：产品概述、功能架构、页面路由、数据模型（接口/类型定义）、筛选功能说明、表格列定义、弹窗与交互说明、状态流转图、API接口规范、操作流程。文档需反映当前代码的实际实现状态（前端 mock 阶段，localStorage 持久化）。

## 技术方案

### 实现方式

基于已完成的代码探索结果，直接生成三个结构规范、内容完整的 PRD Markdown 文件。文档生成采用纯文件写入方式，无需额外依赖。

### 信息源

| 页面 | 主要源文件 | 辅助源文件 |
| --- | --- | --- |
| Banner管理 | `BannerManagement.tsx` (925行) | `App.tsx`、`menu.ts` |
| 高德门店开通信息 | `AmapStoreList.tsx` (1376行) + `useAmapStoreViewModel.ts` (849行) | `AMAP_INTEGRATION_SPEC.md` |
| 淘宝闪购流量币 | `TaobaoFlowCoinList.tsx` + `useTaobaoFlowCoinViewModel.ts` (825行) | `TAOBAO_FLOWCOIN_API_SPEC.md` |


### 文档模板结构

每个 PRD 统一采用以下章节结构：

1. 产品概述（业务背景、页面定位）
2. 功能架构（功能树/模块图）
3. 页面路由与菜单（路由配置、菜单层级）
4. 数据模型（TypeScript 接口定义完整说明）
5. 筛选功能（所有筛选项、交互方式）
6. 数据表格列定义（表头、渲染方式、Badge样式）
7. 弹窗与交互（每个弹窗的触发条件、表单字段、操作按钮）
8. 状态流转（枚举值、状态机、转换规则）
9. API 接口（Mock 实现说明 + 未来真实接口规格）
10. 操作流程（主要用户操作路径）