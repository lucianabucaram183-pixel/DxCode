# 淘宝闪购流量币 — 后端 API 规格文档

> 本文档为前端原型配套的后端接口规格，供后端开发人员参考实现。  
> 所有接口基于 RESTful 风格，数据格式为 JSON。

---

## 1. 状态枚举

### 数字化门店状态 (digitalPoiStatus)

| 值 | 含义 |
|----|------|
| `not_created` | 未创建 |
| `creating` | 创建中 |
| `pass` | 审核通过 |
| `reject` | 审核拒绝 |

### 服务状态 (serviceStatus)

| 值 | 含义 |
|----|------|
| `inactive` | 未生效 |
| `active` | 已生效 |

### 流量币报名状态 (signupStatus)

| 值 | 含义 |
|----|------|
| `not_applied` | 未报名 |
| `success` | 报名成功 |
| `fail` | 报名失败 |

### 错误码

| Code | 含义 |
|------|------|
| 0 | 成功 |
| 1001 | 参数校验失败 |
| 1002 | 商户不存在 |
| 1003 | 门店数字化未通过 |
| 1004 | 服务未开通 |
| 1005 | 已报名，不可重复提交 |
| 1006 | Token 无效或已过期 |
| 2001 | 支付宝网关超时 |
| 2002 | 支付宝返回业务异常 |
| 9999 | 系统内部错误 |

---

## 2. 接口清单

| 序号 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 1 | POST | `/api/taobao/poi/create` | 创建数字化门店 |
| 2 | POST | `/api/taobao/poi/notify` | 接收支付宝异步审核回调 |
| 3 | GET | `/api/taobao/poi/status/{smid}` | 查询门店数字化状态 |
| 4 | GET | `/api/taobao/service-status/{smid}` | 查询服务开通状态 |
| 5 | POST | `/api/taobao/flowcoin/apply` | 流量币报名 |
| 6 | POST | `/api/taobao/flowcoin/token` | ISV生成效果页访问Token |
| 7 | GET | `/api/taobao/flowcoin/effect-data` | 获取效果数据 |
| 8 | GET | `/api/taobao/merchant/activity-status/{smid}` | 商户端活动状态查询 |

---

## 3. 接口详细规格

### 3.1 创建数字化门店 — digitalpoi.create

```
POST /api/taobao/poi/create
```

**请求体**
```json
{
  "smid": "881001001",
  "storeName": "淘宝1店",
  "storeAddress": "广东省深圳市南山区科苑路11号",
  "storeType": "普通实体店",
  "certType": "企业",
  "contactName": "李四",
  "contactPhone": "13800000001",
  "doorheadPhotos": [
    "https://cdn.example.com/photo1.jpg",
    "https://cdn.example.com/photo2.jpg"
  ],
  "bizLicensePhoto": "https://cdn.example.com/license.jpg",
  "longitude": 113.94318,
  "latitude": 22.54139
}
```

**响应 (200)**
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "poiOrderId": "DP20260619001",
    "status": "creating"
  }
}
```

**响应 (400 - 参数错误)**
```json
{
  "code": 1001,
  "message": "storeName 不能为空"
}
```

---

### 3.2 接收支付宝异步审核回调 — digitalpoi.notify

> 由支付宝开放平台主动回调，后端接收后更新本地状态并通知 ISV 端。

```
POST /api/taobao/poi/notify
```

**请求体 (支付宝回调格式)**
```json
{
  "notifyType": "digitalpoi.status",
  "poiOrderId": "DP20260619001",
  "smid": "881001001",
  "status": "pass",
  "failReason": null,
  "notifyTime": "2026-06-19 10:30:00",
  "sign": "base64_signature_string"
}
```

**响应 (200)**
```json
{
  "code": 0,
  "message": "success"
}
```

---

### 3.3 查询门店数字化状态 — poi.status

```
GET /api/taobao/poi/status/{smid}
```

**响应 (200)**
```json
{
  "code": 0,
  "data": {
    "smid": "881001001",
    "poiOrderId": "DP20260619001",
    "digitalPoiStatus": "pass",
    "failReason": null,
    "createTime": "2026-06-19 10:00:00",
    "auditTime": "2026-06-19 10:30:00"
  }
}
```

---

### 3.4 查询服务开通状态 — service-status

```
GET /api/taobao/service-status/{smid}
```

**响应 (200)**
```json
{
  "code": 0,
  "data": {
    "smid": "881001001",
    "serviceStatus": "active",
    "effectiveDate": "2026-06-19"
  }
}
```

---

### 3.5 流量币报名 — flowcoin.apply

```
POST /api/taobao/flowcoin/apply
```

**请求体**
```json
{
  "smid": "881001001",
  "poiOrderId": "DP20260619001",
  "storeName": "淘宝1店"
}
```

**响应 (200)**
```json
{
  "code": 0,
  "data": {
    "signupRecordId": "SR20260619001",
    "status": "success",
    "flowCoinAmount": 250
  }
}
```

**业务校验失败示例**
```json
{
  "code": 1005,
  "message": "该商户已报名，不可重复提交"
}
```

---

### 3.6 生成效果页访问Token — flowcoin.token

```
POST /api/taobao/flowcoin/token
```

**请求体**
```json
{
  "smid": "881001001",
  "signupRecordId": "SR20260619001",
  "issuerId": "ISV001"
}
```

**响应 (200)**
```json
{
  "code": 0,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "expireTime": 3600
  }
}
```

> Token 有效期 3600 秒（1小时）。前端在 Token 有效期内携带 Token 访问效果数据接口。

---

### 3.7 获取效果数据 — flowcoin.effect-data

```
GET /api/taobao/flowcoin/effect-data?smid=881001001&token=xxx
```

**响应 (200)**
```json
{
  "code": 0,
  "data": {
    "smid": "881001001",
    "signupRecordId": "SR20260619001",
    "signupStatus": "success",
    "flowCoinBalance": 230,
    "effectData": {
      "impressions": 12800,
      "clicks": 3500,
      "conversions": 285,
      "cost": 88,
      "lastSyncTime": "2026-06-19 12:00:00"
    }
  }
}
```

**Token 无效**
```json
{
  "code": 1006,
  "message": "Token 无效或已过期"
}
```

---

### 3.8 商户端活动状态查询 — merchant.activity-status

```
GET /api/taobao/merchant/activity-status/{smid}
```

> 供商户 App 查询当前活动进度，无需 Token。

**响应 (200)**
```json
{
  "code": 0,
  "data": {
    "smid": "881001001",
    "activityId": "taobao_flowcoin_2026",
    "digitalPoiStatus": "pass",
    "poiOrderId": "DP20260619001",
    "signupStatus": "success",
    "signupRecordId": "SR20260619001",
    "flowCoinBalance": 230,
    "effectData": {
      "impressions": 12800,
      "clicks": 3500,
      "conversions": 285,
      "cost": 88
    }
  }
}
```

---

## 4. 数据模型总览

### TaobaoFlowCoinRecord (完整记录)

```typescript
interface TaobaoFlowCoinRecord {
  id: string;                     // 申请流水号 TB20260619001
  applyDate: string;              // 申请时间 ISO8601
  merchantName: string;           // 商户主体名称
  operatingName: string;          // 经营名称
  merchantNo: string;             // 聚合商户号 smid
  certType: '企业' | '个人';
  storeFrontType: '普通实体店' | '国际店' | '虚拟店';
  
  // 阶段1
  digitalPoiOrderId?: string;
  digitalPoiStatus: 'not_created' | 'creating' | 'pass' | 'reject';
  digitalPoiFailReason?: string;
  
  // 阶段2
  serviceStatus: 'inactive' | 'active';
  serviceEffectiveDate?: string;
  
  // 阶段3
  signupStatus: 'not_applied' | 'success' | 'fail';
  signupRecordId?: string;
  signupFailReason?: string;
  
  // 效果数据
  flowCoinBalance?: number;
  effectData?: {
    impressions: number;
    clicks: number;
    conversions: number;
    cost: number;
    lastSyncTime: string;
  };
  
  // 位置
  province: string;
  city: string;
  district: string;
  address: string;
  
  // 归属
  branchCompany: string;
  salesperson: string;
  salespersonAccount: string;
  salesTeam: string;
}
```

---

## 5. 签名与安全建议

1. **支付宝回调验签**：使用支付宝开放平台提供的公钥验证 `sign` 字段
2. **Token 机制**：使用 JWT，Payload 包含 `smid`、`signupRecordId`、`exp`，使用 HMAC-SHA256 签名
3. **ISV 身份验证**：所有 ISV 端请求需在 Header 携带 `X-ISV-Id` 和 `X-ISV-Sign`
4. **HTTPS**：生产环境强制 HTTPS
