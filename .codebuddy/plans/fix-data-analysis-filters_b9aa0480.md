---
name: fix-data-analysis-filters
overview: 修复锁客数据表商户状态选项、入网统计表报名银行活动选项、调整导出按钮位置、将5个表所属团队改为多选下拉框
todos:
  - id: fix-locked-customer-status
    content: 修改LockedCustomerStatistics.tsx的商户状态选项为[全部/正常/已迁移]，同步mock数据
    status: completed
  - id: fix-locked-customer-export-btn
    content: 将LockedCustomerStatistics.tsx导出按钮与筛选/重置合并到同一行
    status: completed
    dependencies:
      - fix-locked-customer-status
  - id: fix-network-entry-bank-activity
    content: 修改NetworkEntryStatistics.tsx的报名银行活动选项为具体活动名称，同步mock数据
    status: completed
  - id: fix-team-multiselect-all-5
    content: 将5个表的所属团队从input改为MultiSelect多选，含筛选逻辑调整
    status: completed
  - id: build-verify
    content: TypeScript编译检查和lint验证确保无报错
    status: completed
    dependencies:
      - fix-locked-customer-status
      - fix-locked-customer-export-btn
      - fix-network-entry-bank-activity
      - fix-team-multiselect-all-5
---

修复5个数据分析页面的4项问题：

1. **锁客数据表 - 商户状态选项**：当前选项为"全部/待审核/审核中"，需要改为与其他商户状态一致的"全部/正常/已迁移"，同时模拟数据同步修改。

2. **入网统计表 - 报名银行活动选项**：当前选项为"全部/是/否"，需要改为具体的银行活动名称（参考其他页面为"全部/中原银行活动/民生南京分行活动/招商银行活动/工商银行活动"），模拟数据同步修改。

3. **锁客数据表 - 导出按钮位置**：当前导出Excel按钮在筛选/重置按钮的下一行，需要合并到同一行（左筛选重置，右导出）。

4. **5个新增表 - 所属团队改为多选**：当前5个表的所属团队均为文本输入框，需要统一改为多选下拉框（使用MultiSelect组件），支持全部选择，选项从各自模拟数据中提取唯一团队名称。

## 实现方案

### 修改内容详情

**文件1: LockedCustomerStatistics.tsx** (涉及问题1、3、4)

- 商户状态：STATUS_OPTIONS 改为 `[全部, 正常, 已迁移]`；模拟数据 merchantStatus 生成值改为 `['正常', '已迁移']`
- 导出按钮：合并筛选/重置和导出按钮为同一行，使用 `lg:col-span-4 flex items-center justify-between`，左筛选重置 + 右导出
- 所属团队：filters.teamName 从 `string` 改为 `string[]` 初始值 `['全部']`；从模拟数据提取唯一 teamName 列表；替换 input 为 MultiSelect 组件；筛选逻辑改为 MultiSelect 模式（包含"全部"时不过滤）

**文件2: NetworkEntryStatistics.tsx** (涉及问题2、4)

- 报名银行活动：新建 BANK_ACTIVITY_OPTIONS = `[全部, 中原银行活动, 民生南京分行活动, 招商银行活动, 工商银行活动]`；模拟数据 bankActivity 改为循环取活动名称；筛选逻辑同步调整
- 所属团队：同文件1的团队多选改造

**文件3-5: DeviceActivationData.tsx / DeviceAchievementData.tsx / DepositCashbackRecord.tsx** (涉及问题4)

- 所属团队：同文件1的团队多选改造，选项从各自模拟数据提取

### 团队选项提取方式

每个文件在组件内部定义 TEAM_OPTIONS 常量，从 MOCK_DATA 中通过 `Set` 提取唯一 teamName 值，格式为 `[{ value: '全部', label: '全部' }, ...uniqueTeams.map(t => ({ value: t, label: t }))]`

### 筛选逻辑修改

原 `if (filters.teamName && !item.teamName.includes(filters.teamName)) return false;`
改为：`if (!filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;`

### 组件复用

复用已有的 `src/components/ui/MultiSelect.tsx` 组件，与 channel/merchantType 的多选实现保持一致。