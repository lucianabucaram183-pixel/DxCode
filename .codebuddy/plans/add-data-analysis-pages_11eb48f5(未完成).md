---
name: add-data-analysis-pages
overview: 在"数据分析"菜单下新增5个报表页面（入网统计表、锁客数据统计表、设备激活数据表、设备达标数据表、押金返现记录表），包含mock数据表格、筛选器和分页。
todos:
  - id: create-data-analysis-pages
    content: 创建src/pages/DataAnalysis/目录及5个页面组件(入网统计/锁客统计/设备激活/设备达标/押金返现)
    status: pending
  - id: register-routes-menu
    content: 在App.tsx注册5个路由，在menu.ts添加数据分析顶级菜单及5个子菜单
    status: pending
    dependencies:
      - create-data-analysis-pages
  - id: verify-build
    content: 构建验证：lint检查 + 浏览器确认菜单显示和页面路由正常
    status: pending
    dependencies:
      - register-routes-menu
---

## 数据分析菜单下新增5个报表页面

在"数据分析"顶级菜单下创建5个页面，对应PRD文档5.1（商户数据域报表）和5.2（奖励数据域报表）的内容：

### 页面1：入网统计表

- 商户维度，每行一个商户
- 字段（24项）：序号、所属通道、入网时间、商户名称、三方商户号、微信子商户号、支付宝子商户号、银联商户号、聚合商户号、MCC、商户类型、商户区域、报名银行活动、开户支行名称、商户状态、商户经营地址、结算人姓名、结算人手机号、所属团队、所属业务员姓名、所属业务员账号、所属连长姓名、所属营长姓名、所属团长姓名
- 筛选项（12项）：商户名称、聚合商户号、三方商户号、所属通道(多选)、商户类型(多选)、商户状态、商户区域、报名银行活动、所属团队、所属业务员账号、所属连长姓名、入网时间(范围)
- 统计指标（8项）：总商户数、正常商户数、已清除商户数、企业类商户数、个体类商户数、个人类商户数、已绑定设备商户数、未绑定设备商户数

### 页面2：锁客数据统计表

- 商户维度，锁客（入网未成功）商户
- 字段（16项）：序号、商户名称、聚合商户号、创建时间、商户状态、商户审核状态、商户所属区域、所属通道、报名银行活动名称、法人姓名、法人手机号、所属团队名称、所属业务员姓名、所属业务员账号、所属连长姓名、所属营长姓名
- 筛选项（10项）：商户名称、聚合商户号、所属通道(多选)、商户状态、所属区域、所属团队、所属业务员账号、所属连长姓名、所属营长姓名、创建时间(范围)

### 页面3：设备激活数据表

- 设备维度，每行一条设备记录
- 字段（22项）：序号、开通时间、设备类型、码牌ID、设备SN、所属通道、聚合商户号、三方商户号、商户名称、经营名称、商户状态、所属业务员账号、所属业务员姓名、所属连长姓名、所属营长姓名、所属团长姓名、所属团队名称、是否缴纳服务费、是否扫激活、扫激活时间、是否碰激活、碰激活时间
- 筛选项（12项）：所属通道(多选)、商户状态、设备类型(多选)、码牌ID、设备SN、所属团队、开通时间(范围)、是否扫激活、是否碰激活、扫激活时间(范围)、碰激活时间(范围)、所属业务员账号

### 页面4：设备达标数据表

- 设备维度，三阶段达标进度
- 字段（24项）：序号、开通时间、设备类型、码牌ID、设备SN、所属通道、聚合商户号、商户名称、经营名称、商户状态、所属业务员账号、所属业务员姓名、所属连长姓名、所属营长姓名、所属团长姓名、所属团队名称、第一阶段(有效笔数/交易量/是否达标/达标时间)、第二阶段(有效性/交易量/是否达标/达标时间)、第三阶段(...)、任务状态
- 筛选项：所属通道(多选)、商户状态、设备类型(多选)、码牌ID、设备SN、所属团队、开通时间(范围)、任务状态(多选)、一/二/三阶段是否达标、所属业务员账号

### 页面5：押金返现记录表

- 设备维度，8个月押金返现
- 字段（20+项）：序号、开通时间、设备类型、码牌ID、设备SN、所属通道、聚合商户号、三方商户号、商户名称、经营名称、商户简称、法人手机号、押金金额、所属业务员账号/姓名、连长/营长/团长姓名、所属团队名称、每月交易金额(8月逗号分隔)、每月是否达标(8月逗号分隔)、是否达到返现标准、是否申请提现、任务状态
- 筛选项：所属通道(多选)、设备类型(多选)、码牌ID、设备SN、所属团队、商户名称、开通时间(范围)、是否达到返现标准、是否申请提现、任务状态(多选)、所属业务员账号

### 视觉风格

- 遵循项目现有的Tailwind CSS风格：白色卡片容器、圆角、阴影边框
- 筛选器区域使用Card网格布局，表格带固定表头和斑马纹
- 使用lucide-react图标（Table2、UserX、Smartphone、Trophy、CircleDollarSign）
- 分页器与MerchantList一致

## 技术方案

### 技术栈

- **框架**: React 18 + TypeScript
- **路由**: React Router v6（嵌套路由模式）
- **样式**: Tailwind CSS
- **图标**: lucide-react
- **组件**: 复用现有MultiSelect/DateRangePicker筛选组件

### 实现方案

#### 架构设计

采用与现有MerchantList.tsx一致的页面架构——"筛选器Card + 数据表格 + 分页器"三段式布局。每个页面组件独立，数据通过内部mock数组模拟。

#### 目录结构

```
src/pages/DataAnalysis/
├── EntryNetworkStats.tsx       # 入网统计表（5.1）
├── LockedCustomerStats.tsx     # 锁客数据统计表（5.1）
├── DeviceActivationTable.tsx   # 设备激活数据表（5.2）
├── DeviceComplianceTable.tsx   # 设备达标数据表（5.2）
└── DepositCashbackRecord.tsx   # 押金返现记录表（5.2）
```

#### 路由设计

在App.tsx的受保护路由中新增：

```
/data-analysis -> 重定向到 /data-analysis/entry-network
/data-analysis/entry-network -> EntryNetworkStats
/data-analysis/locked-customer -> LockedCustomerStats
/data-analysis/device-activation -> DeviceActivationTable
/data-analysis/device-compliance -> DeviceComplianceTable
/data-analysis/deposit-cashback -> DepositCashbackRecord
```

#### 菜单设计

在menu.ts的menuItems数组中新增顶级菜单项：

```
数据分析 (icon: LineChart)
  入网统计表 (icon: Table2)
  锁客数据统计表 (icon: UserX)
  设备激活数据表 (icon: Smartphone)
  设备达标数据表 (icon: Trophy)
  押金返现记录表 (icon: CircleDollarSign)
```

#### 实施步骤

1. 创建`src/pages/DataAnalysis/`目录及5个页面组件（每个含mock数据、筛选逻辑、表格渲染、分页）
2. 在`App.tsx`导入并注册路由
3. 在`menu.ts`添加菜单条目