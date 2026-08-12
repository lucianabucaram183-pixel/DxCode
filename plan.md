## 统一修复5个数据分析页面

### 问题清单
1. **页签显示"未知页面"** — TagsView.tsx 缺少5个新路由的映射
2. **筛选项未展开** — 每个字段需要独立展示（input/select/MultiSelect/DateRangePicker）
3. **分页控件需抽取为公共组件** — 从 MerchantList 中抽离 Pagination 组件，5个新页面复用
4. **底部留白不足** — 外层容器加 `bg-gray-50 min-h-screen`

### 改动清单

#### 新建：`src/components/ui/Pagination.tsx`

从 MerchantList 抽取完整的分页逻辑（含页码导航、条数选择、跳页功能）：

```
Props:
- currentPage, totalPages, pageSize
- onPageChange, onPageSizeChange
- total: number (总记录数)
```

#### 修改：`src/components/layout/TagsView.tsx`

routeNames 对象追加5条：
```
/data-analysis/network-entry → 入网统计表
/data-analysis/locked-customer → 锁客数据统计表
/data-analysis/device-activation → 设备激活数据表
/data-analysis/device-achievement → 设备达标数据表
/data-analysis/deposit-cashback → 押金返现记录表
```

#### 修改：5个 DataAnalysis 页面

统一做三处变更：
1. 筛选区改为 grid 4列布局（label + input/select/MultiSelect/DateRangePicker）
2. 底部分页改用 `Pagination` 组件
3. 外层容器改为 `... bg-gray-50 min-h-screen` 加底部留白
