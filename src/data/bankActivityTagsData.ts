/**
 * 官方标准银行活动名称与通道级当前状态基础模拟数据集
 * 共 226 条记录，支持按通道、状态、编码快速索引
 */
import { ActivityTagItem } from '../types/bankActivity';

export const BANK_ACTIVITY_TAGS_DATA: ActivityTagItem[] = [
  {
    "id": "TAG_213_平安自收单",
    "key": "TAG_213_平安自收单",
    "tagName": "平安银行湖南分行活动",
    "tagCode": "213",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2026-11-16 09:33:55",
    "updateTime": "2026-11-16 09:33:55",
    "updatedAt": "2026-11-16 09:33:55",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_212_银盛",
    "key": "TAG_212_银盛",
    "tagName": "浦发银行安徽分行活动",
    "tagCode": "212",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李总",
    "createdAt": "2026-11-07 08:41:36",
    "updateTime": "2026-11-07 08:41:36",
    "updatedAt": "2026-11-07 08:41:36",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_211_平安自收单",
    "key": "TAG_211_平安自收单",
    "tagName": "平安银行安徽分行活动",
    "tagCode": "211",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-11-05 21:09:10",
    "updateTime": "2026-11-05 21:09:10",
    "updatedAt": "2026-11-05 21:09:10",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_210_拉卡拉",
    "key": "TAG_210_拉卡拉",
    "tagName": "民生银行昆明分行活动",
    "tagCode": "210",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "张经理",
    "createdAt": "2026-11-05 11:20:55",
    "updateTime": "2026-11-05 11:20:55",
    "updatedAt": "2026-11-05 11:20:55",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_209_华夏自收单-GT",
    "key": "TAG_209_华夏自收单-GT",
    "tagName": "华夏银行自收单河南分行活动",
    "tagCode": "209",
    "supportedChannel": "华夏自收单-GT",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-10-23 18:49:47",
    "updateTime": "2026-10-23 18:49:47",
    "updatedAt": "2026-10-23 18:49:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_华夏自收单-GT",
    "key": "TAG_0_华夏自收单-GT",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "华夏自收单-GT",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2026-10-21 22:00:00",
    "updateTime": "2026-10-24 09:28:47",
    "updatedAt": "2026-10-24 09:28:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_208_国通",
    "key": "TAG_208_国通",
    "tagName": "中信银行哈尔滨分行活动",
    "tagCode": "208",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "谢主管",
    "createdAt": "2026-10-19 09:25:12",
    "updateTime": "2026-11-07 16:23:51",
    "updatedAt": "2026-11-07 16:23:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_207_兴业自收单",
    "key": "TAG_207_兴业自收单",
    "tagName": "兴业银行大连分行活动",
    "tagCode": "207",
    "supportedChannel": "兴业自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "谢主管",
    "createdAt": "2026-10-13 15:44:42",
    "updateTime": "2026-10-13 15:44:42",
    "updatedAt": "2026-10-13 15:44:42",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_206_银盛",
    "key": "TAG_206_银盛",
    "tagName": "浦发银行江西分行活动",
    "tagCode": "206",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-09-29 18:53:38",
    "updateTime": "2026-10-15 11:55:25",
    "updatedAt": "2026-10-15 11:55:25",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_205_平安自收单",
    "key": "TAG_205_平安自收单",
    "tagName": "平安银行云南分行活动",
    "tagCode": "205",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-09-28 11:06:32",
    "updateTime": "2026-10-10 14:17:29",
    "updatedAt": "2026-10-10 14:17:29",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_204_平安自收单",
    "key": "TAG_204_平安自收单",
    "tagName": "平安银行广西分行活动",
    "tagCode": "204",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-09-28 10:57:42",
    "updateTime": "2026-09-28 10:57:42",
    "updatedAt": "2026-09-28 10:57:42",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_203_平安自收单",
    "key": "TAG_203_平安自收单",
    "tagName": "平安银行广东分行活动",
    "tagCode": "203",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-09-28 10:56:26",
    "updateTime": "2026-09-28 11:13:57",
    "updatedAt": "2026-09-28 11:13:57",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_202_平安自收单",
    "key": "TAG_202_平安自收单",
    "tagName": "平安银行江西分行活动",
    "tagCode": "202",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-09-28 10:51:26",
    "updateTime": "2026-09-28 10:51:26",
    "updatedAt": "2026-09-28 10:51:26",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_201_平安自收单",
    "key": "TAG_201_平安自收单",
    "tagName": "平安银行四川分行活动",
    "tagCode": "201",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "王主管",
    "createdAt": "2026-09-21 19:59:43",
    "updateTime": "2026-09-21 19:59:43",
    "updatedAt": "2026-09-21 19:59:43",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_200_拉卡拉",
    "key": "TAG_200_拉卡拉",
    "tagName": "兴业银行济南分行活动",
    "tagCode": "200",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-09-19 14:12:04",
    "updateTime": "2026-10-08 09:32:09",
    "updatedAt": "2026-10-08 09:32:09",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_199_拉卡拉",
    "key": "TAG_199_拉卡拉",
    "tagName": "中信银行昆明分行活动",
    "tagCode": "199",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "张经理",
    "createdAt": "2026-09-14 19:14:59",
    "updateTime": "2026-11-10 14:25:42",
    "updatedAt": "2026-11-10 14:25:42",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_198_平安自收单",
    "key": "TAG_198_平安自收单",
    "tagName": "平安银行黑龙江分行活动",
    "tagCode": "198",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "谢主管",
    "createdAt": "2026-09-09 09:34:45",
    "updateTime": "2026-09-09 09:34:45",
    "updatedAt": "2026-09-09 09:34:45",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_197_平安自收单",
    "key": "TAG_197_平安自收单",
    "tagName": "平安银行陕西分行活动",
    "tagCode": "197",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "谢主管",
    "createdAt": "2026-09-02 15:07:04",
    "updateTime": "2026-09-03 08:31:19",
    "updatedAt": "2026-09-03 08:31:19",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_196_平安自收单",
    "key": "TAG_196_平安自收单",
    "tagName": "平安银行河北分行活动",
    "tagCode": "196",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "王主管",
    "createdAt": "2026-09-01 18:28:02",
    "updateTime": "2026-09-02 21:03:51",
    "updatedAt": "2026-09-02 21:03:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_195_平安自收单",
    "key": "TAG_195_平安自收单",
    "tagName": "平安银行河南分行活动",
    "tagCode": "195",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-31 09:31:56",
    "updateTime": "2026-09-02 21:03:38",
    "updatedAt": "2026-09-02 21:03:38",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_194_拉卡拉",
    "key": "TAG_194_拉卡拉",
    "tagName": "浦发银行广西分行活动",
    "tagCode": "194",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "张经理",
    "createdAt": "2026-08-28 14:20:01",
    "updateTime": "2026-08-28 14:20:01",
    "updatedAt": "2026-08-28 14:20:01",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_193_银盛",
    "key": "TAG_193_银盛",
    "tagName": "浦发银行青岛分行活动",
    "tagCode": "193",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "张经理",
    "createdAt": "2026-08-26 14:28:36",
    "updateTime": "2026-08-26 14:28:36",
    "updatedAt": "2026-08-26 14:28:36",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_192_平安自收单",
    "key": "TAG_192_平安自收单",
    "tagName": "平安银行甘肃分行活动",
    "tagCode": "192",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-25 16:41:39",
    "updateTime": "2026-09-02 21:03:25",
    "updatedAt": "2026-09-02 21:03:25",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_191_国通",
    "key": "TAG_191_国通",
    "tagName": "浦发银行浙江分行活动",
    "tagCode": "191",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-24 16:45:17",
    "updateTime": "2026-09-04 15:42:12",
    "updatedAt": "2026-09-04 15:42:12",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_190_银盛",
    "key": "TAG_190_银盛",
    "tagName": "民生银行苏州分行活动",
    "tagCode": "190",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-20 10:24:11",
    "updateTime": "2026-09-16 16:12:25",
    "updatedAt": "2026-09-16 16:12:25",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_189_银盛",
    "key": "TAG_189_银盛",
    "tagName": "浦发银行南京分行活动",
    "tagCode": "189",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-20 10:22:50",
    "updateTime": "2026-08-20 10:22:50",
    "updatedAt": "2026-08-20 10:22:50",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_188_银盛",
    "key": "TAG_188_银盛",
    "tagName": "兴业银行湖南分行活动",
    "tagCode": "188",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-20 10:18:30",
    "updateTime": "2026-08-20 10:18:30",
    "updatedAt": "2026-08-20 10:18:30",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_187_银盛",
    "key": "TAG_187_银盛",
    "tagName": "民生银行湖南分行活动",
    "tagCode": "187",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-20 10:17:35",
    "updateTime": "2026-08-20 10:17:35",
    "updatedAt": "2026-08-20 10:17:35",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_186_银盛",
    "key": "TAG_186_银盛",
    "tagName": "兴业银行甘肃分行活动",
    "tagCode": "186",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-15 09:01:55",
    "updateTime": "2026-09-11 16:03:26",
    "updatedAt": "2026-09-11 16:03:26",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_185_兴业自收单",
    "key": "TAG_185_兴业自收单",
    "tagName": "兴业银行郑州分行活动",
    "tagCode": "185",
    "supportedChannel": "兴业自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-06 11:08:09",
    "updateTime": "2026-08-06 11:08:09",
    "updatedAt": "2026-08-06 11:08:09",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_184_兴业自收单",
    "key": "TAG_184_兴业自收单",
    "tagName": "兴业银行西安分行活动",
    "tagCode": "184",
    "supportedChannel": "兴业自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-08-05 12:10:30",
    "updateTime": "2026-08-05 12:10:30",
    "updatedAt": "2026-08-05 12:10:30",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_183_国通",
    "key": "TAG_183_国通",
    "tagName": "兴业银行湖南分行活动",
    "tagCode": "183",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-07-28 09:52:02",
    "updateTime": "2026-11-07 10:29:51",
    "updatedAt": "2026-11-07 10:29:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_182_国通",
    "key": "TAG_182_国通",
    "tagName": "浦发银行甘肃分行活动",
    "tagCode": "182",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-07-22 13:43:49",
    "updateTime": "2026-09-04 17:54:02",
    "updatedAt": "2026-09-04 17:54:02",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_181_平安自收单",
    "key": "TAG_181_平安自收单",
    "tagName": "平安银行江苏分行活动",
    "tagCode": "181",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2026-07-17 18:27:27",
    "updateTime": "2026-09-02 21:03:08",
    "updatedAt": "2026-09-02 21:03:08",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_平安自收单",
    "key": "TAG_0_平安自收单",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "平安自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2026-07-09 21:01:41",
    "updateTime": "2026-09-09 21:37:44",
    "updatedAt": "2026-09-09 21:37:44",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_180_拉卡拉",
    "key": "TAG_180_拉卡拉",
    "tagName": "民生银行河北分行活动",
    "tagCode": "180",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-07-02 18:12:27",
    "updateTime": "2026-07-02 18:12:27",
    "updatedAt": "2026-07-02 18:12:27",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_179_国通",
    "key": "TAG_179_国通",
    "tagName": "浦发银行昆明分行活动",
    "tagCode": "179",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "张经理",
    "createdAt": "2026-06-12 19:54:49",
    "updateTime": "2026-09-12 09:28:00",
    "updatedAt": "2026-09-12 09:28:00",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_178_拉卡拉",
    "key": "TAG_178_拉卡拉",
    "tagName": "柳州银行广西分行活动",
    "tagCode": "178",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "张经理",
    "createdAt": "2026-05-29 17:41:56",
    "updateTime": "2026-10-18 11:39:34",
    "updatedAt": "2026-10-18 11:39:34",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_177_国通",
    "key": "TAG_177_国通",
    "tagName": "兴业银行呼和浩特分行活动",
    "tagCode": "177",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "张经理",
    "createdAt": "2026-05-28 11:26:09",
    "updateTime": "2026-09-12 09:29:08",
    "updatedAt": "2026-09-12 09:29:08",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_176_银盛",
    "key": "TAG_176_银盛",
    "tagName": "兴业银行贵州分行活动",
    "tagCode": "176",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-05-28 09:51:45",
    "updateTime": "2026-05-28 09:51:45",
    "updatedAt": "2026-05-28 09:51:45",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_175_国通",
    "key": "TAG_175_国通",
    "tagName": "兴业银行贵州分行活动",
    "tagCode": "175",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-05-27 12:03:45",
    "updateTime": "2026-05-28 09:51:29",
    "updatedAt": "2026-05-28 09:51:29",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_174_拉卡拉",
    "key": "TAG_174_拉卡拉",
    "tagName": "浦发银行河南分行活动",
    "tagCode": "174",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-05-15 15:06:50",
    "updateTime": "2026-10-30 19:43:41",
    "updatedAt": "2026-10-30 19:43:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_173_拉卡拉",
    "key": "TAG_173_拉卡拉",
    "tagName": "中原银行活动",
    "tagCode": "173",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-05-15 14:59:49",
    "updateTime": "2026-09-10 08:34:48",
    "updatedAt": "2026-09-10 08:34:48",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_拉卡拉",
    "key": "TAG_0_拉卡拉",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "拉卡拉",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2026-05-14 10:01:41",
    "updateTime": "2026-05-14 10:01:41",
    "updatedAt": "2026-05-14 10:01:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_172_国通",
    "key": "TAG_172_国通",
    "tagName": "浦发银行长春分行活动",
    "tagCode": "172",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "张经理",
    "createdAt": "2026-05-09 14:35:21",
    "updateTime": "2026-09-11 09:46:21",
    "updatedAt": "2026-09-11 09:46:21",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_171_中投",
    "key": "TAG_171_中投",
    "tagName": "民生银行测试",
    "tagCode": "171",
    "supportedChannel": "中投",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2026-05-07 01:04:11",
    "updateTime": "2026-05-07 01:04:11",
    "updatedAt": "2026-05-07 01:04:11",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_170_国通",
    "key": "TAG_170_国通",
    "tagName": "浦发银行陕西分行活动",
    "tagCode": "170",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-04-30 17:50:30",
    "updateTime": "2026-04-30 17:50:30",
    "updatedAt": "2026-04-30 17:50:30",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_169_银盛",
    "key": "TAG_169_银盛",
    "tagName": "浙商银行江西分行活动",
    "tagCode": "169",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-04-30 17:18:03",
    "updateTime": "2026-09-29 18:54:12",
    "updatedAt": "2026-09-29 18:54:12",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_168_银盛",
    "key": "TAG_168_银盛",
    "tagName": "兴业银行山西长治活动",
    "tagCode": "168",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-04-30 17:17:33",
    "updateTime": "2026-04-30 17:17:33",
    "updatedAt": "2026-04-30 17:17:33",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_兴业自收单",
    "key": "TAG_0_兴业自收单",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "兴业自收单",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2026-04-30 03:01:41",
    "updateTime": "2026-08-06 11:07:30",
    "updatedAt": "2026-08-06 11:07:30",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_167_国通",
    "key": "TAG_167_国通",
    "tagName": "测试多个总行联号",
    "tagCode": "167",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2026-04-28 22:16:01",
    "updateTime": "2026-04-28 22:24:10",
    "updatedAt": "2026-04-28 22:24:10",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_166_国通",
    "key": "TAG_166_国通",
    "tagName": "厦门银行重庆分行活动",
    "tagCode": "166",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-04-28 10:00:55",
    "updateTime": "2026-09-12 09:27:34",
    "updatedAt": "2026-09-12 09:27:34",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_165_银盛",
    "key": "TAG_165_银盛",
    "tagName": "浦发银行陕西分行活动",
    "tagCode": "165",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-04-22 14:39:16",
    "updateTime": "2026-10-15 14:29:23",
    "updatedAt": "2026-10-15 14:29:23",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_164_国通",
    "key": "TAG_164_国通",
    "tagName": "兴业银行青岛分行活动",
    "tagCode": "164",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-04-16 16:00:04",
    "updateTime": "2026-07-29 08:56:07",
    "updatedAt": "2026-07-29 08:56:07",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_163_银盛",
    "key": "TAG_163_银盛",
    "tagName": "浦发银行哈尔滨分行活动",
    "tagCode": "163",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "张经理",
    "createdAt": "2026-04-14 12:08:50",
    "updateTime": "2026-04-14 12:08:50",
    "updatedAt": "2026-04-14 12:08:50",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_162_国通",
    "key": "TAG_162_国通",
    "tagName": "四川银行四川分行活动",
    "tagCode": "162",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-04-11 17:17:27",
    "updateTime": "2026-09-12 09:37:38",
    "updatedAt": "2026-09-12 09:37:38",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_161_国通",
    "key": "TAG_161_国通",
    "tagName": "兴业银行江西分行活动",
    "tagCode": "161",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-04-07 09:08:52",
    "updateTime": "2026-09-08 09:56:31",
    "updatedAt": "2026-09-08 09:56:31",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_160_国通",
    "key": "TAG_160_国通",
    "tagName": "浦发银行哈尔滨分行活动",
    "tagCode": "160",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-04-01 14:45:26",
    "updateTime": "2026-09-11 09:40:47",
    "updatedAt": "2026-09-11 09:40:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_159_国通",
    "key": "TAG_159_国通",
    "tagName": "18专项费率测试活动",
    "tagCode": "159",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2026-03-31 22:30:14",
    "updateTime": "2026-04-09 14:39:52",
    "updatedAt": "2026-04-09 14:39:52",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_158_银盛",
    "key": "TAG_158_银盛",
    "tagName": "恒丰银行青岛分行活动",
    "tagCode": "158",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-03-25 16:52:00",
    "updateTime": "2026-03-25 16:52:00",
    "updatedAt": "2026-03-25 16:52:00",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_中投",
    "key": "TAG_0_中投",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "中投",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2026-03-25 10:01:41",
    "updateTime": "2026-03-25 10:01:41",
    "updatedAt": "2026-03-25 10:01:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_157_银盛",
    "key": "TAG_157_银盛",
    "tagName": "兴业银行山西分行活动",
    "tagCode": "157",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-03-23 14:55:37",
    "updateTime": "2026-03-23 14:55:37",
    "updatedAt": "2026-03-23 14:55:37",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_156_国通",
    "key": "TAG_156_国通",
    "tagName": "浦发银行贵州分行活动",
    "tagCode": "156",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-03-21 10:15:43",
    "updateTime": "2026-03-21 10:15:43",
    "updatedAt": "2026-03-21 10:15:43",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_155_国通",
    "key": "TAG_155_国通",
    "tagName": "浦发银行广西分行活动",
    "tagCode": "155",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-03-12 10:50:17",
    "updateTime": "2026-09-04 10:17:22",
    "updatedAt": "2026-09-04 10:17:22",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_154_国通",
    "key": "TAG_154_国通",
    "tagName": "长沙银行湖南分行活动",
    "tagCode": "154",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-03-06 13:57:30",
    "updateTime": "2026-11-07 10:29:45",
    "updatedAt": "2026-11-07 10:29:45",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_153_银盛",
    "key": "TAG_153_银盛",
    "tagName": "浙商银行福州分行活动",
    "tagCode": "153",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-03-06 08:51:04",
    "updateTime": "2026-03-06 08:51:04",
    "updatedAt": "2026-03-06 08:51:04",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_152_乐刷",
    "key": "TAG_152_乐刷",
    "tagName": "恒丰银行南京分行活动",
    "tagCode": "152",
    "supportedChannel": "乐刷",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-03-02 11:39:53",
    "updateTime": "2026-03-23 10:14:33",
    "updatedAt": "2026-03-23 10:14:33",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_151_银盛",
    "key": "TAG_151_银盛",
    "tagName": "兴业银行青岛分行活动",
    "tagCode": "151",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-02-27 09:34:57",
    "updateTime": "2026-02-27 09:34:57",
    "updatedAt": "2026-02-27 09:34:57",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_150_银盛",
    "key": "TAG_150_银盛",
    "tagName": "浦发银行银川分行活动",
    "tagCode": "150",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-02-26 15:41:01",
    "updateTime": "2026-02-26 15:41:01",
    "updatedAt": "2026-02-26 15:41:01",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_149_国通",
    "key": "TAG_149_国通",
    "tagName": "平安银行广西分行活动",
    "tagCode": "149",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-30 11:14:37",
    "updateTime": "2026-04-25 09:16:35",
    "updatedAt": "2026-04-25 09:16:35",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_148_国通",
    "key": "TAG_148_国通",
    "tagName": "恒丰银行济南分行活动",
    "tagCode": "148",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-01-27 16:29:11",
    "updateTime": "2026-01-27 16:29:11",
    "updatedAt": "2026-01-27 16:29:11",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_147_易生",
    "key": "TAG_147_易生",
    "tagName": "中原银行100活动",
    "tagCode": "147",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-26 17:05:58",
    "updateTime": "2026-07-02 08:21:48",
    "updatedAt": "2026-07-02 08:21:48",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_146_国通",
    "key": "TAG_146_国通",
    "tagName": "中原银行100活动",
    "tagCode": "146",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-24 16:37:50",
    "updateTime": "2026-07-02 08:21:47",
    "updatedAt": "2026-07-02 08:21:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_145_银盛",
    "key": "TAG_145_银盛",
    "tagName": "兴业银行哈尔滨分行活动",
    "tagCode": "145",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-01-24 16:30:45",
    "updateTime": "2026-01-24 16:30:45",
    "updatedAt": "2026-01-24 16:30:45",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_144_银盛",
    "key": "TAG_144_银盛",
    "tagName": "平安银行哈尔滨分行活动",
    "tagCode": "144",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-24 16:28:51",
    "updateTime": "2026-04-25 09:16:38",
    "updatedAt": "2026-04-25 09:16:38",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_143_银盛",
    "key": "TAG_143_银盛",
    "tagName": "平安银行重庆分行活动",
    "tagCode": "143",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-23 14:52:02",
    "updateTime": "2026-03-05 18:07:49",
    "updatedAt": "2026-03-05 18:07:49",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_142_国通",
    "key": "TAG_142_国通",
    "tagName": "兴业银行四川分行活动",
    "tagCode": "142",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-01-20 17:01:50",
    "updateTime": "2026-09-12 09:37:48",
    "updatedAt": "2026-09-12 09:37:48",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_141_国通",
    "key": "TAG_141_国通",
    "tagName": "平安银行重庆分行活动",
    "tagCode": "141",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-17 09:14:47",
    "updateTime": "2026-04-25 09:16:40",
    "updatedAt": "2026-04-25 09:16:40",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_140_易生",
    "key": "TAG_140_易生",
    "tagName": "中原银行150活动",
    "tagCode": "140",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-14 16:13:20",
    "updateTime": "2026-07-02 08:22:19",
    "updatedAt": "2026-07-02 08:22:19",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_139_国通",
    "key": "TAG_139_国通",
    "tagName": "中原银行150活动",
    "tagCode": "139",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-14 16:09:20",
    "updateTime": "2026-07-02 08:22:10",
    "updatedAt": "2026-07-02 08:22:10",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_138_国通",
    "key": "TAG_138_国通",
    "tagName": "民生银行河北分行活动",
    "tagCode": "138",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2026-01-10 09:24:03",
    "updateTime": "2026-09-04 10:02:25",
    "updatedAt": "2026-09-04 10:02:25",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_137_国通",
    "key": "TAG_137_国通",
    "tagName": "浦发银行河北分行活动",
    "tagCode": "137",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-01-10 09:23:08",
    "updateTime": "2026-09-04 10:04:20",
    "updatedAt": "2026-09-04 10:04:20",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_136_国通",
    "key": "TAG_136_国通",
    "tagName": "兴业银行广州分行活动",
    "tagCode": "136",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2026-01-07 15:43:49",
    "updateTime": "2026-10-12 09:41:05",
    "updatedAt": "2026-10-12 09:41:05",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_135_国通",
    "key": "TAG_135_国通",
    "tagName": "平安银行西安分行活动",
    "tagCode": "135",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-12-31 10:39:50",
    "updateTime": "2026-04-25 09:16:41",
    "updatedAt": "2026-04-25 09:16:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_134_国通",
    "key": "TAG_134_国通",
    "tagName": "兴业银行河北分行活动",
    "tagCode": "134",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-12-29 08:19:41",
    "updateTime": "2026-07-03 15:04:37",
    "updatedAt": "2026-07-03 15:04:37",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_133_银盛",
    "key": "TAG_133_银盛",
    "tagName": "浙商银行贵阳分行活动",
    "tagCode": "133",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-12-27 11:05:29",
    "updateTime": "2026-09-23 15:30:36",
    "updatedAt": "2026-09-23 15:30:36",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_132_国通",
    "key": "TAG_132_国通",
    "tagName": "兴业银行河南分行活动",
    "tagCode": "132",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-12-23 17:13:36",
    "updateTime": "2026-07-07 19:20:04",
    "updatedAt": "2026-07-07 19:20:04",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_131_国通",
    "key": "TAG_131_国通",
    "tagName": "浙商银行苏州分行活动",
    "tagCode": "131",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-12-20 17:58:30",
    "updateTime": "2026-09-04 10:05:55",
    "updatedAt": "2026-09-04 10:05:55",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_130_银盛",
    "key": "TAG_130_银盛",
    "tagName": "浦发银行兰州分行活动",
    "tagCode": "130",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-12-15 12:04:04",
    "updateTime": "2026-09-04 17:53:04",
    "updatedAt": "2026-09-04 17:53:04",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_129_国通",
    "key": "TAG_129_国通",
    "tagName": "兴业银行杭州分行活动",
    "tagCode": "129",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-11-25 15:58:22",
    "updateTime": "2025-11-25 15:58:22",
    "updatedAt": "2025-11-25 15:58:22",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_128_国通",
    "key": "TAG_128_国通",
    "tagName": "兴业银行大连分行200活动",
    "tagCode": "128",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-11-21 16:57:57",
    "updateTime": "2025-11-21 16:57:57",
    "updatedAt": "2025-11-21 16:57:57",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_127_国通",
    "key": "TAG_127_国通",
    "tagName": "兴业银行大连分行100活动",
    "tagCode": "127",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-11-21 16:57:25",
    "updateTime": "2025-11-21 16:57:25",
    "updatedAt": "2025-11-21 16:57:25",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_126_国通",
    "key": "TAG_126_国通",
    "tagName": "浦发银行南京分行活动",
    "tagCode": "126",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-11-15 09:59:48",
    "updateTime": "2026-09-12 09:35:20",
    "updatedAt": "2026-09-12 09:35:20",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_125_国通",
    "key": "TAG_125_国通",
    "tagName": "兴业银行苏州分行活动",
    "tagCode": "125",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-11-12 10:03:33",
    "updateTime": "2026-09-04 10:07:16",
    "updatedAt": "2026-09-04 10:07:16",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_124_国通",
    "key": "TAG_124_国通",
    "tagName": "浦发银行成都分行活动",
    "tagCode": "124",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-10-30 21:25:52",
    "updateTime": "2026-09-12 09:37:58",
    "updatedAt": "2026-09-12 09:37:58",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_123_银盛",
    "key": "TAG_123_银盛",
    "tagName": "浦发银行太原分行活动",
    "tagCode": "123",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-10-30 09:10:47",
    "updateTime": "2025-10-30 09:10:47",
    "updatedAt": "2025-10-30 09:10:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_122_国通",
    "key": "TAG_122_国通",
    "tagName": "平安银行南京分行活动",
    "tagCode": "122",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-10-17 15:23:10",
    "updateTime": "2026-04-25 09:16:43",
    "updatedAt": "2026-04-25 09:16:43",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_121_国通",
    "key": "TAG_121_国通",
    "tagName": "兴业银行兰州分行活动",
    "tagCode": "121",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-10-17 15:22:11",
    "updateTime": "2026-09-04 17:47:56",
    "updatedAt": "2026-09-04 17:47:56",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_120_国通",
    "key": "TAG_120_国通",
    "tagName": "平安银行昆明分行活动",
    "tagCode": "120",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-10-17 15:14:16",
    "updateTime": "2026-04-25 09:16:45",
    "updatedAt": "2026-04-25 09:16:45",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_119_国通",
    "key": "TAG_119_国通",
    "tagName": "兴业银行哈尔滨分行活动",
    "tagCode": "119",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-10-13 21:52:34",
    "updateTime": "2026-09-04 15:30:50",
    "updatedAt": "2026-09-04 15:30:50",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_118_国通",
    "key": "TAG_118_国通",
    "tagName": "浦发银行太原分行活动",
    "tagCode": "118",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-10-12 12:14:57",
    "updateTime": "2026-09-04 15:20:29",
    "updatedAt": "2026-09-04 15:20:29",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_117_国通",
    "key": "TAG_117_国通",
    "tagName": "民生银行哈尔滨分行活动",
    "tagCode": "117",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-09-29 17:53:39",
    "updateTime": "2025-09-29 17:53:39",
    "updatedAt": "2025-09-29 17:53:39",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_116_国通",
    "key": "TAG_116_国通",
    "tagName": "民生银行银川分行活动",
    "tagCode": "116",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-09-29 17:33:58",
    "updateTime": "2026-09-04 17:57:26",
    "updatedAt": "2026-09-04 17:57:26",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_115_国通",
    "key": "TAG_115_国通",
    "tagName": "民生银行昆明分行活动",
    "tagCode": "115",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-09-26 18:05:41",
    "updateTime": "2026-09-04 10:13:50",
    "updatedAt": "2026-09-04 10:13:50",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_114_国通",
    "key": "TAG_114_国通",
    "tagName": "民生银行重庆分行活动",
    "tagCode": "114",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-09-12 17:24:41",
    "updateTime": "2026-09-12 09:28:18",
    "updatedAt": "2026-09-12 09:28:18",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_113_国通",
    "key": "TAG_113_国通",
    "tagName": "民生银行呼和浩特分行活动",
    "tagCode": "113",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-08-29 09:08:16",
    "updateTime": "2026-07-04 11:36:16",
    "updatedAt": "2026-07-04 11:36:16",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_112_国通",
    "key": "TAG_112_国通",
    "tagName": "兴业银行南宁分行活动",
    "tagCode": "112",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-08-21 09:43:34",
    "updateTime": "2026-09-04 10:17:59",
    "updatedAt": "2026-09-04 10:17:59",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_111_国通",
    "key": "TAG_111_国通",
    "tagName": "兴业银行福州分行活动",
    "tagCode": "111",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-08-21 09:42:22",
    "updateTime": "2026-09-12 09:37:08",
    "updatedAt": "2026-09-12 09:37:08",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_110_易生",
    "key": "TAG_110_易生",
    "tagName": "兴业银行哈尔滨分行活动",
    "tagCode": "110",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-08-15 10:59:59",
    "updateTime": "2025-10-14 14:33:54",
    "updatedAt": "2025-10-14 14:33:54",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_109_易生",
    "key": "TAG_109_易生",
    "tagName": "吉林银行吉林分行活动",
    "tagCode": "109",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-08-15 10:59:26",
    "updateTime": "2026-08-29 14:41:58",
    "updatedAt": "2026-08-29 14:41:58",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_108_易生",
    "key": "TAG_108_易生",
    "tagName": "兴业银行吉林分行活动",
    "tagCode": "108",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-08-15 10:14:37",
    "updateTime": "2025-08-15 10:58:23",
    "updatedAt": "2025-08-15 10:58:23",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_107_易生",
    "key": "TAG_107_易生",
    "tagName": "吉林银行吉林分行活动（废弃）",
    "tagCode": "107",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-08-09 16:51:51",
    "updateTime": "2025-08-15 10:25:52",
    "updatedAt": "2025-08-15 10:25:52",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_106_国通",
    "key": "TAG_106_国通",
    "tagName": "民生银行吉林分行活动",
    "tagCode": "106",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-08-09 16:51:16",
    "updateTime": "2025-08-09 16:51:16",
    "updatedAt": "2025-08-09 16:51:16",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_105_国通",
    "key": "TAG_105_国通",
    "tagName": "民生银行乌鲁木齐分行活动",
    "tagCode": "105",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-08-03 14:01:41",
    "updateTime": "2025-08-03 14:01:41",
    "updatedAt": "2025-08-03 14:01:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_104_国通",
    "key": "TAG_104_国通",
    "tagName": "平安银行兰州分行活动",
    "tagCode": "104",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-08-03 10:59:25",
    "updateTime": "2026-04-25 09:16:47",
    "updatedAt": "2026-04-25 09:16:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_103_国通",
    "key": "TAG_103_国通",
    "tagName": "兴业银行南京分行活动",
    "tagCode": "103",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-07-25 18:46:21",
    "updateTime": "2025-07-25 18:50:36",
    "updatedAt": "2025-07-25 18:50:36",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_易生-YCB",
    "key": "TAG_0_易生-YCB",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "易生-YCB",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2025-07-25 05:37:29",
    "updateTime": "2026-03-03 11:17:40",
    "updatedAt": "2026-03-03 11:17:40",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_102_国通",
    "key": "TAG_102_国通",
    "tagName": "兴业银行青岛分行",
    "tagCode": "102",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-07-12 18:52:30",
    "updateTime": "2026-03-10 16:36:59",
    "updatedAt": "2026-03-10 16:36:59",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_101_国通",
    "key": "TAG_101_国通",
    "tagName": "民生银行郑州分行活动",
    "tagCode": "101",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-06-14 15:52:10",
    "updateTime": "2025-06-14 15:52:10",
    "updatedAt": "2025-06-14 15:52:10",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_100_国通",
    "key": "TAG_100_国通",
    "tagName": "中原银行活动",
    "tagCode": "100",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-06-06 15:26:21",
    "updateTime": "2026-11-14 10:27:10",
    "updatedAt": "2026-11-14 10:27:10",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_98_国通",
    "key": "TAG_98_国通",
    "tagName": "浦发银行福州分行活动",
    "tagCode": "98",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-05-30 19:08:21",
    "updateTime": "2026-09-04 10:14:20",
    "updatedAt": "2026-09-04 10:14:20",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_97_国通",
    "key": "TAG_97_国通",
    "tagName": "兴业银行沈阳分行活动",
    "tagCode": "97",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-05-30 19:04:43",
    "updateTime": "2025-05-30 19:04:43",
    "updatedAt": "2025-05-30 19:04:43",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_96_国通",
    "key": "TAG_96_国通",
    "tagName": "兴业银行济南分行活动",
    "tagCode": "96",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-05-28 15:36:25",
    "updateTime": "2025-05-28 15:36:25",
    "updatedAt": "2025-05-28 15:36:25",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_95_国通",
    "key": "TAG_95_国通",
    "tagName": "民生银行南阳分行活动",
    "tagCode": "95",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-05-17 17:21:21",
    "updateTime": "2025-08-04 11:26:58",
    "updatedAt": "2025-08-04 11:26:58",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_94_国通",
    "key": "TAG_94_国通",
    "tagName": "平安银行南阳分行活动",
    "tagCode": "94",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-05-17 17:20:41",
    "updateTime": "2026-01-04 18:07:11",
    "updatedAt": "2026-01-04 18:07:11",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_93_银盛",
    "key": "TAG_93_银盛",
    "tagName": "民生银行西宁分行活动",
    "tagCode": "93",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "地推人管理员",
    "createdAt": "2025-05-10 11:40:45",
    "updateTime": "2025-05-10 11:40:45",
    "updatedAt": "2025-05-10 11:40:45",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_92_乐刷",
    "key": "TAG_92_乐刷",
    "tagName": "民生银行哈尔滨分行活动",
    "tagCode": "92",
    "supportedChannel": "乐刷",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-05-05 21:35:26",
    "updateTime": "2025-05-05 21:35:26",
    "updatedAt": "2025-05-05 21:35:26",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_91_国通",
    "key": "TAG_91_国通",
    "tagName": "平安银行哈尔滨分行活动",
    "tagCode": "91",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-05-05 21:28:36",
    "updateTime": "2026-04-25 09:16:50",
    "updatedAt": "2026-04-25 09:16:50",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_90_国通",
    "key": "TAG_90_国通",
    "tagName": "民生银行长沙分行活动",
    "tagCode": "90",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-04-22 11:50:00",
    "updateTime": "2026-09-04 15:35:06",
    "updatedAt": "2026-09-04 15:35:06",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_89_富友",
    "key": "TAG_89_富友",
    "tagName": "测试专用 - 其他人勿选1",
    "tagCode": "89",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "于贵迁",
    "createdAt": "2025-04-16 09:12:15",
    "updateTime": "2025-04-16 09:32:51",
    "updatedAt": "2025-04-16 09:32:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_88_国通",
    "key": "TAG_88_国通",
    "tagName": "测试专用 - 其他人勿选",
    "tagCode": "88",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "于贵迁",
    "createdAt": "2025-04-16 08:58:37",
    "updateTime": "2025-04-16 14:44:37",
    "updatedAt": "2025-04-16 14:44:37",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_87_国通",
    "key": "TAG_87_国通",
    "tagName": "0414邮政银行报名测试",
    "tagCode": "87",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2025-04-14 21:35:54",
    "updateTime": "2025-04-14 23:04:06",
    "updatedAt": "2025-04-14 23:04:06",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_86_国通",
    "key": "TAG_86_国通",
    "tagName": "平安银行沈阳分行活动",
    "tagCode": "86",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-04-10 11:54:28",
    "updateTime": "2026-04-25 09:16:54",
    "updatedAt": "2026-04-25 09:16:54",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_85_国通",
    "key": "TAG_85_国通",
    "tagName": "民生银行河南分行活动",
    "tagCode": "85",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "陈经理",
    "createdAt": "2025-04-01 09:01:15",
    "updateTime": "2025-06-16 20:08:11",
    "updatedAt": "2025-06-16 20:08:11",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_84_国通",
    "key": "TAG_84_国通",
    "tagName": "平安银行河南分行活动",
    "tagCode": "84",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "陈经理",
    "createdAt": "2025-04-01 09:00:58",
    "updateTime": "2026-04-25 09:17:03",
    "updatedAt": "2026-04-25 09:17:03",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_83_国通",
    "key": "TAG_83_国通",
    "tagName": "邮政银行郴州分行活动",
    "tagCode": "83",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-03-26 18:24:57",
    "updateTime": "2025-03-26 18:24:57",
    "updatedAt": "2025-03-26 18:24:57",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_82_银盛",
    "key": "TAG_82_银盛",
    "tagName": "兴业银行西宁分行活动",
    "tagCode": "82",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-03-22 09:07:20",
    "updateTime": "2025-03-22 09:07:20",
    "updatedAt": "2025-03-22 09:07:20",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_81_国通",
    "key": "TAG_81_国通",
    "tagName": "民生银行武汉分行活动",
    "tagCode": "81",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-02-22 11:56:06",
    "updateTime": "2025-02-22 11:56:06",
    "updatedAt": "2025-02-22 11:56:06",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_80_国通",
    "key": "TAG_80_国通",
    "tagName": "平安银行青岛分行活动",
    "tagCode": "80",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-02-20 16:27:47",
    "updateTime": "2026-04-25 09:17:07",
    "updatedAt": "2026-04-25 09:17:07",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_79_易生",
    "key": "TAG_79_易生",
    "tagName": "25年开封中原1000活动",
    "tagCode": "79",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-02-17 19:07:56",
    "updateTime": "2025-04-19 09:33:51",
    "updatedAt": "2025-04-19 09:33:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_78_易生",
    "key": "TAG_78_易生",
    "tagName": "25年周口中原1000活动",
    "tagCode": "78",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-02-17 19:07:40",
    "updateTime": "2026-03-23 19:18:57",
    "updatedAt": "2026-03-23 19:18:57",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_77_国通",
    "key": "TAG_77_国通",
    "tagName": "平安银行淄博分行活动",
    "tagCode": "77",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-02-17 19:07:00",
    "updateTime": "2026-04-25 09:17:10",
    "updatedAt": "2026-04-25 09:17:10",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_76_国通",
    "key": "TAG_76_国通",
    "tagName": "平安银行潍坊分行活动",
    "tagCode": "76",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-02-04 16:41:03",
    "updateTime": "2026-04-25 09:17:14",
    "updatedAt": "2026-04-25 09:17:14",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_75_国通",
    "key": "TAG_75_国通",
    "tagName": "平安银行济南分行活动",
    "tagCode": "75",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-02-04 15:26:32",
    "updateTime": "2026-04-25 09:17:17",
    "updatedAt": "2026-04-25 09:17:17",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_74_国通",
    "key": "TAG_74_国通",
    "tagName": "恒丰银行南京分行活动",
    "tagCode": "74",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "李经理",
    "createdAt": "2025-01-16 14:13:24",
    "updateTime": "2026-10-16 08:33:24",
    "updatedAt": "2026-10-16 08:33:24",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_73_银盛",
    "key": "TAG_73_银盛",
    "tagName": "平安银行西安分行活动",
    "tagCode": "73",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "陈经理",
    "createdAt": "2025-01-16 10:02:56",
    "updateTime": "2026-04-25 09:17:21",
    "updatedAt": "2026-04-25 09:17:21",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_72_国通",
    "key": "TAG_72_国通",
    "tagName": "兴业银行陕西分行活动",
    "tagCode": "72",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-01-09 18:31:12",
    "updateTime": "2025-01-09 18:31:12",
    "updatedAt": "2025-01-09 18:31:12",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_71_富友",
    "key": "TAG_71_富友",
    "tagName": "平安银行济南活动",
    "tagCode": "71",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "陈经理",
    "createdAt": "2025-01-08 14:44:49",
    "updateTime": "2026-04-25 09:17:25",
    "updatedAt": "2026-04-25 09:17:25",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_70_国通",
    "key": "TAG_70_国通",
    "tagName": "平安银行济南活动",
    "tagCode": "70",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "陈经理",
    "createdAt": "2025-01-08 14:44:40",
    "updateTime": "2025-02-04 15:26:45",
    "updatedAt": "2025-02-04 15:26:45",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_69_国通",
    "key": "TAG_69_国通",
    "tagName": "浦发银行日照分行活动",
    "tagCode": "69",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:58:52",
    "updateTime": "2025-01-04 23:58:52",
    "updatedAt": "2025-01-04 23:58:52",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_68_国通",
    "key": "TAG_68_国通",
    "tagName": "浦发银行潍坊分行活动",
    "tagCode": "68",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:58:35",
    "updateTime": "2025-01-04 23:58:35",
    "updatedAt": "2025-01-04 23:58:35",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_67_国通",
    "key": "TAG_67_国通",
    "tagName": "浦发银行淄博分行活动",
    "tagCode": "67",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:58:16",
    "updateTime": "2025-01-04 23:58:16",
    "updatedAt": "2025-01-04 23:58:16",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_66_国通",
    "key": "TAG_66_国通",
    "tagName": "浦发银行泰安分行活动",
    "tagCode": "66",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:57:51",
    "updateTime": "2025-01-04 23:57:51",
    "updatedAt": "2025-01-04 23:57:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_65_国通",
    "key": "TAG_65_国通",
    "tagName": "齐鲁银行青岛分行活动",
    "tagCode": "65",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:50:19",
    "updateTime": "2025-01-04 23:50:19",
    "updatedAt": "2025-01-04 23:50:19",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_64_国通",
    "key": "TAG_64_国通",
    "tagName": "齐鲁银行济南分行活动",
    "tagCode": "64",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:49:47",
    "updateTime": "2025-01-04 23:49:47",
    "updatedAt": "2025-01-04 23:49:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_63_国通",
    "key": "TAG_63_国通",
    "tagName": "浦发银行青岛分行活动",
    "tagCode": "63",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:49:17",
    "updateTime": "2025-01-04 23:49:17",
    "updatedAt": "2025-01-04 23:49:17",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_62_国通",
    "key": "TAG_62_国通",
    "tagName": "浦发银行济南分行活动",
    "tagCode": "62",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:49:06",
    "updateTime": "2025-01-04 23:49:06",
    "updatedAt": "2025-01-04 23:49:06",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_61_国通",
    "key": "TAG_61_国通",
    "tagName": "齐鲁银行潍坊分行活动",
    "tagCode": "61",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:48:31",
    "updateTime": "2025-01-04 23:48:31",
    "updatedAt": "2025-01-04 23:48:31",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_60_国通",
    "key": "TAG_60_国通",
    "tagName": "华夏银行青岛分行活动",
    "tagCode": "60",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:48:12",
    "updateTime": "2025-01-04 23:48:12",
    "updatedAt": "2025-01-04 23:48:12",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_59_国通",
    "key": "TAG_59_国通",
    "tagName": "民生银行济南分行活动",
    "tagCode": "59",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:47:51",
    "updateTime": "2025-01-04 23:47:51",
    "updatedAt": "2025-01-04 23:47:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_58_国通",
    "key": "TAG_58_国通",
    "tagName": "齐鲁银行烟台分行活动",
    "tagCode": "58",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2025-01-04 23:47:28",
    "updateTime": "2025-01-04 23:47:28",
    "updatedAt": "2025-01-04 23:47:28",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_57_国通",
    "key": "TAG_57_国通",
    "tagName": "恒丰银行重庆分行活动",
    "tagCode": "57",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "李经理",
    "createdAt": "2025-01-01 12:38:17",
    "updateTime": "2026-09-12 09:29:06",
    "updatedAt": "2026-09-12 09:29:06",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_56_银盛",
    "key": "TAG_56_银盛",
    "tagName": "兴业银行西安分行",
    "tagCode": "56",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "陈经理",
    "createdAt": "2024-12-31 12:00:29",
    "updateTime": "2024-12-31 18:32:50",
    "updatedAt": "2024-12-31 18:32:50",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_55_易生",
    "key": "TAG_55_易生",
    "tagName": "中原银行郑州分行活动测试",
    "tagCode": "55",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-12-30 22:18:05",
    "updateTime": "2025-01-14 10:41:34",
    "updatedAt": "2025-01-14 10:41:34",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_54_国通",
    "key": "TAG_54_国通",
    "tagName": "民生银行长春分行活动",
    "tagCode": "54",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-12 14:41:53",
    "updateTime": "2024-12-31 00:35:00",
    "updatedAt": "2024-12-31 00:35:00",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_52_国通",
    "key": "TAG_52_国通",
    "tagName": "兴业银行大连分行活动",
    "tagCode": "52",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-09 10:41:53",
    "updateTime": "2024-12-09 10:41:53",
    "updatedAt": "2024-12-09 10:41:53",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_53_国通",
    "key": "TAG_53_国通",
    "tagName": "兴业银行长春分行活动",
    "tagCode": "53",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-09 10:41:53",
    "updateTime": "2026-09-11 09:46:29",
    "updatedAt": "2026-09-11 09:46:29",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_51_国通",
    "key": "TAG_51_国通",
    "tagName": "兴业银行昆明分行活动",
    "tagCode": "51",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-09 10:41:45",
    "updateTime": "2026-09-04 10:01:21",
    "updatedAt": "2026-09-04 10:01:21",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_50_国通",
    "key": "TAG_50_国通",
    "tagName": "民生银行南京分行活动",
    "tagCode": "50",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-09 10:41:36",
    "updateTime": "2026-09-12 09:31:12",
    "updatedAt": "2026-09-12 09:31:12",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_49_国通",
    "key": "TAG_49_国通",
    "tagName": "民生银行苏州分行活动",
    "tagCode": "49",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-09 10:41:01",
    "updateTime": "2026-09-12 09:31:30",
    "updatedAt": "2026-09-12 09:31:30",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_45_国通",
    "key": "TAG_45_国通",
    "tagName": "浦发银行呼和浩特分行活动",
    "tagCode": "45",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-04 15:11:41",
    "updateTime": "2026-09-04 10:26:20",
    "updatedAt": "2026-09-04 10:26:20",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_46_国通",
    "key": "TAG_46_国通",
    "tagName": "民生银行杭州分行活动",
    "tagCode": "46",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-04 15:11:41",
    "updateTime": "2024-12-04 15:11:41",
    "updatedAt": "2024-12-04 15:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_47_国通",
    "key": "TAG_47_国通",
    "tagName": "民生银行宁波分行活动",
    "tagCode": "47",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-04 15:11:41",
    "updateTime": "2024-12-04 15:11:41",
    "updatedAt": "2024-12-04 15:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_48_国通",
    "key": "TAG_48_国通",
    "tagName": "杭州银行活动",
    "tagCode": "48",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-12-04 15:11:41",
    "updateTime": "2024-12-04 15:11:41",
    "updatedAt": "2024-12-04 15:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_41_国通",
    "key": "TAG_41_国通",
    "tagName": "浦发银行长沙分行政策",
    "tagCode": "41",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-11-21 10:11:41",
    "updateTime": "2024-11-21 10:11:41",
    "updatedAt": "2024-11-21 10:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_42_国通",
    "key": "TAG_42_国通",
    "tagName": "邮政银行长沙分行活动",
    "tagCode": "42",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-11-21 10:11:41",
    "updateTime": "2024-11-21 10:11:41",
    "updatedAt": "2024-11-21 10:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_43_国通",
    "key": "TAG_43_国通",
    "tagName": "兴业银行重庆分行政策",
    "tagCode": "43",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-21 10:11:41",
    "updateTime": "2026-09-04 10:27:19",
    "updatedAt": "2026-09-04 10:27:19",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_44_国通",
    "key": "TAG_44_国通",
    "tagName": "浦发银行重庆分行政策",
    "tagCode": "44",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-21 10:11:41",
    "updateTime": "2026-01-28 16:07:31",
    "updatedAt": "2026-01-28 16:07:31",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_39_富友",
    "key": "TAG_39_富友",
    "tagName": "齐鲁银行烟台分行活动",
    "tagCode": "39",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-19 16:11:41",
    "updateTime": "2025-03-13 11:29:03",
    "updatedAt": "2025-03-13 11:29:03",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_40_易生",
    "key": "TAG_40_易生",
    "tagName": "中原银行许昌200专属活动",
    "tagCode": "40",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-19 16:11:41",
    "updateTime": "2026-04-13 17:07:34",
    "updatedAt": "2026-04-13 17:07:34",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_29_国通",
    "key": "TAG_29_国通",
    "tagName": "民生银行西安分行活动",
    "tagCode": "29",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2024-11-04 16:11:41",
    "updatedAt": "2024-11-04 16:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_30_国通",
    "key": "TAG_30_国通",
    "tagName": "浦发银行河南分行活动",
    "tagCode": "30",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2026-10-30 19:43:51",
    "updatedAt": "2026-10-30 19:43:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_31_国通",
    "key": "TAG_31_国通",
    "tagName": "浙商银行郑州分行活动",
    "tagCode": "31",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2025-12-27 11:04:29",
    "updatedAt": "2025-12-27 11:04:29",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_32_国通",
    "key": "TAG_32_国通",
    "tagName": "兴业银行郑州分行活动",
    "tagCode": "32",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2026-01-05 09:51:49",
    "updatedAt": "2026-01-05 09:51:49",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_33_国通",
    "key": "TAG_33_国通",
    "tagName": "民生银行沈阳分行活动",
    "tagCode": "33",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2024-11-04 16:11:41",
    "updatedAt": "2024-11-04 16:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_34_国通",
    "key": "TAG_34_国通",
    "tagName": "浦发银行沈阳分行活动",
    "tagCode": "34",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2024-11-04 16:11:41",
    "updatedAt": "2024-11-04 16:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_35_国通",
    "key": "TAG_35_国通",
    "tagName": "民生银行咸阳分行活动",
    "tagCode": "35",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2024-11-04 16:11:41",
    "updatedAt": "2024-11-04 16:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_36_国通",
    "key": "TAG_36_国通",
    "tagName": "浦发银行洛阳分行活动",
    "tagCode": "36",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2026-01-28 16:06:55",
    "updatedAt": "2026-01-28 16:06:55",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_37_国通",
    "key": "TAG_37_国通",
    "tagName": "浦发银行开封分行活动",
    "tagCode": "37",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2026-01-28 16:07:06",
    "updatedAt": "2026-01-28 16:07:06",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_38_国通",
    "key": "TAG_38_国通",
    "tagName": "民生银行南昌分行活动",
    "tagCode": "38",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-11-04 16:11:41",
    "updateTime": "2024-11-04 16:11:41",
    "updatedAt": "2024-11-04 16:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_27_易生",
    "key": "TAG_27_易生",
    "tagName": "中原银行周口200专属活动",
    "tagCode": "27",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-10-29 15:15:34",
    "updateTime": "2024-12-31 23:51:39",
    "updatedAt": "2024-12-31 23:51:39",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_28_富友",
    "key": "TAG_28_富友",
    "tagName": "民生银行济南分行活动",
    "tagCode": "28",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-10-29 10:15:34",
    "updateTime": "2025-03-13 11:29:47",
    "updatedAt": "2025-03-13 11:29:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_26_国通",
    "key": "TAG_26_国通",
    "tagName": "华夏银行福州分行活动",
    "tagCode": "26",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-10-28 16:11:41",
    "updateTime": "2026-09-04 10:28:04",
    "updatedAt": "2026-09-04 10:28:04",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_25_国通",
    "key": "TAG_25_国通",
    "tagName": "民生银行福州分行活动",
    "tagCode": "25",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-10-28 16:11:41",
    "updateTime": "2026-09-04 10:28:39",
    "updatedAt": "2026-09-04 10:28:39",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_国通",
    "key": "TAG_0_国通",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "国通",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-10-24 16:11:41",
    "updateTime": "2024-10-24 16:11:41",
    "updatedAt": "2024-10-24 16:11:41",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_24_富友",
    "key": "TAG_24_富友",
    "tagName": "报名华夏银行青岛分行活动",
    "tagCode": "24",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-10-10 15:15:34",
    "updateTime": "2025-03-13 11:30:00",
    "updatedAt": "2025-03-13 11:30:00",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_23_易生",
    "key": "TAG_23_易生",
    "tagName": "中原银行平顶山200专属活动",
    "tagCode": "23",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-09-29 15:15:34",
    "updateTime": "2024-12-31 23:51:42",
    "updatedAt": "2024-12-31 23:51:42",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_22_富友",
    "key": "TAG_22_富友",
    "tagName": "齐鲁银行潍坊分行活动",
    "tagCode": "22",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-09-26 15:15:34",
    "updateTime": "2025-03-13 11:29:01",
    "updatedAt": "2025-03-13 11:29:01",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_21_富友",
    "key": "TAG_21_富友",
    "tagName": "浦发银行内蒙分行活动",
    "tagCode": "21",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-09-09 15:15:34",
    "updateTime": "2024-09-09 15:15:34",
    "updatedAt": "2024-09-09 15:15:34",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_21_乐刷",
    "key": "TAG_21_乐刷",
    "tagName": "浦发银行内蒙分行活动",
    "tagCode": "21",
    "supportedChannel": "乐刷",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-09-09 15:15:34",
    "updateTime": "2024-12-31 00:51:48",
    "updatedAt": "2024-12-31 00:51:48",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_20_富友",
    "key": "TAG_20_富友",
    "tagName": "恒丰银行重庆分行活动",
    "tagCode": "20",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-09-03 15:15:34",
    "updateTime": "2026-09-12 09:20:50",
    "updatedAt": "2026-09-12 09:20:50",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_19_富友",
    "key": "TAG_19_富友",
    "tagName": "恒丰银行扬州分行活动",
    "tagCode": "19",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-08-30 15:15:34",
    "updateTime": "2025-01-16 14:11:52",
    "updatedAt": "2025-01-16 14:11:52",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_18_富友",
    "key": "TAG_18_富友",
    "tagName": "山东浦发银行活动",
    "tagCode": "18",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-08-29 15:15:34",
    "updateTime": "2025-03-13 11:29:29",
    "updatedAt": "2025-03-13 11:29:29",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_17_银盛",
    "key": "TAG_17_银盛",
    "tagName": "恒丰银行西安分行活动",
    "tagCode": "17",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": false,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-08-05 14:17:32",
    "updateTime": "2024-12-31 00:51:46",
    "updatedAt": "2024-12-31 00:51:46",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_14_富友",
    "key": "TAG_14_富友",
    "tagName": "兴业银行徐州分行活动",
    "tagCode": "14",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-08-03 15:15:34",
    "updateTime": "2026-09-12 09:21:00",
    "updatedAt": "2026-09-12 09:21:00",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_15_富友",
    "key": "TAG_15_富友",
    "tagName": "恒丰银行无锡分行活动",
    "tagCode": "15",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-08-03 15:15:34",
    "updateTime": "2025-01-16 14:12:05",
    "updatedAt": "2025-01-16 14:12:05",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_16_富友",
    "key": "TAG_16_富友",
    "tagName": "恒丰银行南通分行活动",
    "tagCode": "16",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-08-03 15:15:34",
    "updateTime": "2025-01-16 14:12:13",
    "updatedAt": "2025-01-16 14:12:13",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_银盛",
    "key": "TAG_0_银盛",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "银盛",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-08-01 16:11:41",
    "updateTime": "2026-04-13 19:38:42",
    "updatedAt": "2026-04-13 19:38:42",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_12_富友",
    "key": "TAG_12_富友",
    "tagName": "民生银行无锡分行活动",
    "tagCode": "12",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-06-24 17:03:34",
    "updateTime": "2026-09-12 09:21:14",
    "updatedAt": "2026-09-12 09:21:14",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_13_富友",
    "key": "TAG_13_富友",
    "tagName": "民生银行泰州分行活动",
    "tagCode": "13",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-06-24 17:03:34",
    "updateTime": "2026-09-12 09:21:20",
    "updatedAt": "2026-09-12 09:21:20",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_11_富友",
    "key": "TAG_11_富友",
    "tagName": "齐鲁银行济南分行活动",
    "tagCode": "11",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-06-21 10:54:34",
    "updateTime": "2025-03-13 11:28:58",
    "updatedAt": "2025-03-13 11:28:58",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_10_富友",
    "key": "TAG_10_富友",
    "tagName": "恒丰银行南京分行活动",
    "tagCode": "10",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-06-13 10:54:34",
    "updateTime": "2025-01-16 14:12:29",
    "updatedAt": "2025-01-16 14:12:29",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_6_富友",
    "key": "TAG_6_富友",
    "tagName": "浦发银行太原分行活动",
    "tagCode": "6",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-06-05 10:15:34",
    "updateTime": "2024-06-05 10:15:34",
    "updatedAt": "2024-06-05 10:15:34",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_7_富友",
    "key": "TAG_7_富友",
    "tagName": "民生银行苏州分行活动",
    "tagCode": "7",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-05-30 10:15:34",
    "updateTime": "2025-02-17 08:59:15",
    "updatedAt": "2025-02-17 08:59:15",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_8_富友",
    "key": "TAG_8_富友",
    "tagName": "民生银行南京分行活动",
    "tagCode": "8",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-05-30 10:15:34",
    "updateTime": "2025-01-20 15:24:16",
    "updatedAt": "2025-01-20 15:24:16",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_2_富友",
    "key": "TAG_2_富友",
    "tagName": "齐鲁银行青岛分行活动",
    "tagCode": "2",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-05-30 10:15:34",
    "updateTime": "2025-03-13 11:28:55",
    "updatedAt": "2025-03-13 11:28:55",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_9_富友",
    "key": "TAG_9_富友",
    "tagName": "招商银行重庆分行活动",
    "tagCode": "9",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-05-30 10:15:34",
    "updateTime": "2025-01-23 18:05:51",
    "updatedAt": "2025-01-23 18:05:51",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_6_易生",
    "key": "TAG_6_易生",
    "tagName": "浦发银行太原分行活动",
    "tagCode": "6",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-05-24 15:15:34",
    "updateTime": "2024-05-24 15:15:34",
    "updatedAt": "2024-05-24 15:15:34",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_富友",
    "key": "TAG_0_富友",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "富友",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-05-07 10:15:34",
    "updateTime": "2026-10-09 15:49:49",
    "updatedAt": "2026-10-09 15:49:49",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_1_易生",
    "key": "TAG_1_易生",
    "tagName": "中原银行活动",
    "tagCode": "1",
    "supportedChannel": "易生",
    "isZhongyuanBank": true,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-04-08 10:15:34",
    "updateTime": "2025-02-26 10:48:46",
    "updatedAt": "2025-02-26 10:48:46",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_2_易生",
    "key": "TAG_2_易生",
    "tagName": "齐鲁银行青岛活动",
    "tagCode": "2",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-04-08 10:15:34",
    "updateTime": "2024-04-08 10:15:34",
    "updatedAt": "2024-04-08 10:15:34",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_3_易生",
    "key": "TAG_3_易生",
    "tagName": "平安银行济南活动",
    "tagCode": "3",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-04-08 10:15:34",
    "updateTime": "2026-04-25 09:17:29",
    "updatedAt": "2026-04-25 09:17:29",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_4_乐刷",
    "key": "TAG_4_乐刷",
    "tagName": "杭州银行南京分行活动",
    "tagCode": "4",
    "supportedChannel": "乐刷",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-04-08 10:15:34",
    "updateTime": "2026-09-12 09:21:47",
    "updatedAt": "2026-09-12 09:21:47",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_5_易生",
    "key": "TAG_5_易生",
    "tagName": "重庆恒丰银行活动",
    "tagCode": "5",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-04-08 10:15:34",
    "updateTime": "2025-07-05 14:40:49",
    "updatedAt": "2025-07-05 14:40:49",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_易生",
    "key": "TAG_0_易生",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "易生",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "active",
    "creator": "系统管理员",
    "createdAt": "2024-04-07 10:15:34",
    "updateTime": "2026-10-30 15:43:03",
    "updatedAt": "2026-10-30 15:43:03",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  },
  {
    "id": "TAG_0_乐刷",
    "key": "TAG_0_乐刷",
    "tagName": "不报名",
    "tagCode": "0",
    "supportedChannel": "乐刷",
    "isZhongyuanBank": false,
    "isPushNotification": true,
    "status": "inactive",
    "creator": "系统管理员",
    "createdAt": "2024-04-07 10:15:34",
    "updateTime": "2026-04-10 11:58:01",
    "updatedAt": "2026-04-10 11:58:01",
    "merchantTypes": [
      "个体户",
      "企业",
      "小微"
    ],
    "accountTypes": [
      "对公",
      "对私法人"
    ],
    "settlementCycles": [
      "T1",
      "D1"
    ]
  }
];

/**
 * 获取所有启用的银行活动标签
 */
export function getActiveBankActivityTags(): ActivityTagItem[] {
  return BANK_ACTIVITY_TAGS_DATA.filter((tag) => tag.status === 'active');
}

/**
 * 根据支持通道筛选银行活动标签
 */
export function getBankActivityTagsByChannel(channel: string): ActivityTagItem[] {
  if (!channel || channel === '全部') return BANK_ACTIVITY_TAGS_DATA;
  return BANK_ACTIVITY_TAGS_DATA.filter((tag) => tag.supportedChannel === channel);
}

/**
 * 根据标签名称（或加通道）查找活动标签
 */
export function findBankActivityTag(
  name: string,
  channel?: string
): ActivityTagItem | undefined {
  return BANK_ACTIVITY_TAGS_DATA.find((tag) => {
    const nameMatch = tag.tagName === name;
    if (!nameMatch) return false;
    if (channel) return tag.supportedChannel === channel;
    return true;
  });
}
