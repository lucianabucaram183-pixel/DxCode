---
name: fix-theme-picker-zindex-and-title-layout
overview: 修复 Header 主题色选择弹框被遮挡的问题（提升 z-index），并调整淘宝闪购流量币页面标题布局（去掉标题文字、移动备用手动建档按钮到查询按钮右侧）。
todos:
  - id: fix-header-zindex
    content: 修复 Header.tsx 中主题色弹框被遮挡问题，提升 Header z-index
    status: pending
  - id: remove-page-title
    content: 移除 TaobaoFlowCoinList.tsx 页面标题文字（h1 + p）
    status: pending
  - id: move-add-button
    content: 将备用手动建档按钮迁移到筛选区查询按钮后方
    status: pending
    dependencies:
      - remove-page-title
  - id: verify-changes
    content: 在浏览器中验证弹框层级和页面布局调整效果
    status: pending
    dependencies:
      - fix-header-zindex
      - move-add-button
---

## 需求概述

基于用户反馈，需要完成以下两项调整：

### 1. 修复主题色选择弹框被遮挡问题

Header 右上角的主题色切换弹框（Palette 按钮触发的颜色选择面板）被下方内容区遮挡，需要调整 z-index 层级关系。

### 2. 优化淘宝闪购流量币页面标题布局

- 移除页面头部的标题文字（"淘宝闪购流量币报名管理" h1 及下方 p 描述）
- 将"备用手动建档"按钮从页面头部右侧移动到筛选区域（Filter 区底部），放置在"查询"按钮右侧

## 核心功能

| 改动项 | 说明 |
| --- | --- |
| Header z-index | 提升 Header 整体或弹框的 z-index，确保颜色选择面板不被下方内容遮挡 |
| 页面标题移除 | 删除 TaobaoFlowCoinList.tsx 中的 h1 标题和 p 描述文字，保留图标 |
| 按钮位置迁移 | 将"备用手动建档"按钮从页面头部迁移到筛选区底部，放置在"查询"按钮之后 |


## 技术方案

### Header 弹框层级修复

**问题分析**：Header 当前使用 `z-10`，弹框使用 `z-50` 且为 `absolute` 定位。但由于弹框的父容器（relative 定位）创建了新的层叠上下文，弹框的 `z-50` 只在父容器内部生效。

**解决方案**：提升 Header 整体 z-index 到 `z-50`，确保其内部的所有绝对定位元素都在最高层级。或将弹框改为 fixed 定位 / 使用 Portal 挂载到 body。

**采用方案**：将 Header 的 `z-10` 改为 `z-50`，这是最简洁的方案。

### 页面布局调整

**标题移除**：删除页面头部区域的：

- h1 "淘宝闪购流量币报名管理"
- p "商户通过ISV端提报门店数字化..."

保留左侧的图标（Coins）作为装饰。

**按钮迁移**：

- 原位置：页面头部右侧（第169-176行）
- 新位置：筛选区底部操作按钮区域（第302-309行），位于"查询"按钮之后

需要调整按钮样式以适应新位置（筛选区底部通常使用次级按钮样式）。