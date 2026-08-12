import { create } from 'zustand';

export type SoftwareSource = '慧徕店' | '多鑫创联' | '象过河';
export type StatusType = '启用' | '禁用';

export interface ValueAddedServiceItem {
  serviceNo: string; // 增值服务编号
  serviceName: string; // 增值服务名称
  serviceDesc: string; // 增值服务描述
  serviceStatus: StatusType; // 增值服务状态
  firstActivatedTime: string; // 首次激活时间
}

export interface SoftwareMarketItem {
  id: string; // 内部唯一键
  softwareSource: SoftwareSource; // 软件来源 (慧徕店、多鑫创联、象过河)
  softwareId: string; // 软件Id (必填)
  softwareName: string; // 软件名称
  softwareStatus: StatusType; // 软件状态 (启用、禁用)
  services: ValueAddedServiceItem[]; // 增值服务多条数据
}

interface SoftwareMarketState {
  softwareList: SoftwareMarketItem[];
  toggleSoftwareStatus: (id: string) => void;
  toggleServiceStatus: (softwareId: string, serviceNo: string) => void;
  addSoftware: (item: Omit<SoftwareMarketItem, 'id' | 'services'>) => void;
}

const initialSoftwareList: SoftwareMarketItem[] = [
  {
    id: '1',
    softwareSource: '慧徕店',
    softwareId: 'HLD-POS-202601',
    softwareName: '慧徕店智能餐饮SaaS系统',
    softwareStatus: '启用',
    services: [
      {
        serviceNo: 'VAS-HLD-001',
        serviceName: '桌码扫码点餐插件',
        serviceDesc: '支持商户桌台二维码扫码即点即付，自动小票打印。',
        serviceStatus: '启用',
        firstActivatedTime: '2026-04-12 10:30:00',
      },
      {
        serviceNo: 'VAS-HLD-002',
        serviceName: '会员储值营销扩展包',
        serviceDesc: '商户自定义充多送少、裂变储值卡与充值扣减账单。',
        serviceStatus: '启用',
        firstActivatedTime: '2026-05-01 14:20:00',
      },
      {
        serviceNo: 'VAS-HLD-003',
        serviceName: '外卖平台双向接单自动对账',
        serviceDesc: '聚合美团/饿了么订单自动打单与自动财务日结。',
        serviceStatus: '禁用',
        firstActivatedTime: '未激活',
      },
    ],
  },
  {
    id: '2',
    softwareSource: '多鑫创联',
    softwareId: 'DXCL-ERP-8802',
    softwareName: '多鑫创联商户智能经营ERP',
    softwareStatus: '启用',
    services: [
      {
        serviceNo: 'VAS-DX-101',
        serviceName: '多店全盘进销存与分库调拨',
        serviceDesc: '支持连锁加盟店总部集中采购、仓库调拨与安全库存预警。',
        serviceStatus: '启用',
        firstActivatedTime: '2026-03-15 09:00:00',
      },
      {
        serviceNo: 'VAS-DX-102',
        serviceName: 'AI客流与聚合支付风控引擎',
        serviceDesc: '监控异常大额交易、重复刷卡拦截与智能分流结算。',
        serviceStatus: '禁用',
        firstActivatedTime: '未激活',
      },
    ],
  },
  {
    id: '3',
    softwareSource: '象过河',
    softwareId: 'XGH-CW-6603',
    softwareName: '象过河云端财税一体化系统',
    softwareStatus: '禁用',
    services: [
      {
        serviceNo: 'VAS-XGH-201',
        serviceName: '一键一键报税与发票验真',
        serviceDesc: '直接对接国税接口生成凭证并自动开具电子发票。',
        serviceStatus: '禁用',
        firstActivatedTime: '未激活',
      },
    ],
  },
  {
    id: '4',
    softwareSource: '慧徕店',
    softwareId: 'HLD-RETAIL-004',
    softwareName: '慧徕店新零售百货管理软件',
    softwareStatus: '启用',
    services: [
      {
        serviceNo: 'VAS-HLD-004',
        serviceName: '条码枪扫码秒结与多级折扣',
        serviceDesc: '支持百货超市多阶梯促销与会员生日自动打折。',
        serviceStatus: '启用',
        firstActivatedTime: '2026-06-01 11:10:00',
      },
    ],
  },
  {
    id: '5',
    softwareSource: '多鑫创联',
    softwareId: 'DXCL-CRM-9005',
    softwareName: '多鑫创联CRM私域领航版',
    softwareStatus: '启用',
    services: [
      {
        serviceNo: 'VAS-DX-103',
        serviceName: '企业微信活码引流与社群发券',
        serviceDesc: '商户自动拉群发券、自动化打标签与沉淀私域客群。',
        serviceStatus: '启用',
        firstActivatedTime: '2026-06-15 16:45:00',
      },
    ],
  },
  {
    id: '6',
    softwareSource: '象过河',
    softwareId: 'XGH-KC-7706',
    softwareName: '象过河仓储物流扫码系统',
    softwareStatus: '启用',
    services: [
      {
        serviceNo: 'VAS-XGH-202',
        serviceName: 'PDA手持终端扫码出入库',
        serviceDesc: '与硬件手持枪无缝配合，货品精准盘点防串货。',
        serviceStatus: '启用',
        firstActivatedTime: '2026-07-02 08:30:00',
      },
    ],
  },
];

// Dynamically generate to reach 25 items for thorough testing
for (let i = 7; i <= 25; i++) {
  const sources: SoftwareSource[] = ['慧徕店', '多鑫创联', '象过河'];
  const src = sources[i % 3];
  const isEnabled = i % 4 !== 0;

  initialSoftwareList.push({
    id: String(i),
    softwareSource: src,
    softwareId: `${src === '慧徕店' ? 'HLD' : src === '多鑫创联' ? 'DXCL' : 'XGH'}-SOFT-${1000 + i}`,
    softwareName: `${src}旗舰管理软件 V${i}.0`,
    softwareStatus: isEnabled ? '启用' : '禁用',
    services: [
      {
        serviceNo: `VAS-${1000 + i}-1`,
        serviceName: `${src}基础增值扩展工具 #${i}`,
        serviceDesc: `提供针对${src}系统的基础数据分析与日报推送到微信。`,
        serviceStatus: isEnabled ? '启用' : '禁用',
        firstActivatedTime: isEnabled ? `2026-07-${((i % 28) + 1).toString().padStart(2, '0')} 12:00:00` : '未激活',
      },
      {
        serviceNo: `VAS-${1000 + i}-2`,
        serviceName: `${src}高级自动化营运插件 #${i}`,
        serviceDesc: `智能预警低库存、异常单退款自动提醒管理者。`,
        serviceStatus: '禁用',
        firstActivatedTime: '未激活',
      },
    ],
  });
}

export const useSoftwareMarketStore = create<SoftwareMarketState>((set) => ({
  softwareList: initialSoftwareList,

  toggleSoftwareStatus: (id) => {
    set((state) => ({
      softwareList: state.softwareList.map((item) =>
        item.id === id
          ? { ...item, softwareStatus: item.softwareStatus === '启用' ? '禁用' : '启用' }
          : item
      ),
    }));
  },

  toggleServiceStatus: (softwareId, serviceNo) => {
    set((state) => ({
      softwareList: state.softwareList.map((item) => {
        if (item.id !== softwareId) return item;
        return {
          ...item,
          services: item.services.map((svc) => {
            if (svc.serviceNo !== serviceNo) return svc;
            const newStatus = svc.serviceStatus === '启用' ? '禁用' : '启用';
            const nowTime = new Date().toLocaleString();
            return {
              ...svc,
              serviceStatus: newStatus,
              firstActivatedTime:
                newStatus === '启用' && (svc.firstActivatedTime === '未激活' || !svc.firstActivatedTime)
                  ? nowTime
                  : svc.firstActivatedTime,
            };
          }),
        };
      }),
    }));
  },

  addSoftware: (newItem) => {
    const id = Date.now().toString();
    const item: SoftwareMarketItem = {
      ...newItem,
      id,
      softwareStatus: newItem.softwareStatus || '启用',
      services: [
        {
          serviceNo: `VAS-${Date.now().toString().slice(-4)}-1`,
          serviceName: `${newItem.softwareName || '新建软件'}默认标准接入服务`,
          serviceDesc: '基础对接服务组件，提供软件启动认证与鉴权',
          serviceStatus: '启用',
          firstActivatedTime: new Date().toLocaleString(),
        },
      ],
    };
    set((state) => ({
      softwareList: [item, ...state.softwareList],
    }));
  },
}));
