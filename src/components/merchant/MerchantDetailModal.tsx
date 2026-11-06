import React, { useState } from 'react';
import { X, Smartphone, CreditCard, Percent, FileText, Info, ZoomIn } from 'lucide-react';
import { getMerchantSignupActivity } from '../../utils/merchantActivity';

export interface Merchant {
  id: string;
  createTime: string;
  merchantName: string;
  merchantAbbr?: string;
  merchantType?: string;
  aggregatedMerchantId: string;
  thirdPartyMerchantId?: string;
  channel?: string;
  operatingName: string;
  contactPerson: string;
  contactPhone: string;
  merchantNature: string;
  accountType: string;
  qrCodeId: string;
  deviceTypes?: string[]; // 设备类型列表（支持多设备）
  deviceInfo?: string;
  duoxinbaoAccount: string;
  auditStatus: string;
  merchantStatus: string;
  onboardingTime: string;
  wechatPush: string;
  legalPerson?: string;
  businessLicense?: string; // 统一社会信用代码
  wechatMerchantId?: string; // 微信子商户号
  alipayMerchantId?: string; // 支付宝子商户号
  unionpayMerchantId?: string; // 银联商户号
  salesPersonPhone?: string;
  licenseExpiry?: string;
  idCardExpiry?: string;
  registeredName?: string;
  category1?: string;
  category2?: string;
  merchantRegion?: string;
  registeredAddress?: string;
  actualAddress?: string;
  branchName?: string;
  bankManagerName?: string;
  bankManagerPhone?: string;
  accountNumber?: string;
  companyScale?: string;
  idNumber?: string; // 法人身份证号码
  operatingType?: string; // 经营类型（门店场所、流动经营/便民服务、线上商品/服务交易）
  /** 审核/覆盖操作审计记录（只写不展示，为将来审计留底） */
  auditRecords?: { time: string; content: string; operator: string }[];
}

const maskName = (text: string) => {
  if (!text) return '-';
  if (text.length <= 1) return text;
  return text.substring(0, 1) + '*'.repeat(text.length - 1);
};

const maskSensitive = (text: string) => {
  if (!text) return '-';
  if (text.length <= 4) return text.substring(0, 1) + '*'.repeat(Math.max(0, text.length - 1));
  return text.substring(0, 2) + '*'.repeat(text.length - 4) + text.substring(text.length - 2);
};

interface WatermarkedImageProps {
  src: string;
  name: string;
  onPreview: (src: string) => void;
}

const WatermarkedImage: React.FC<WatermarkedImageProps> = ({ src, name, onPreview }) => (
    <div className="flex flex-col gap-1 w-[130px] group">
        <div className="text-xs text-gray-500 truncate">{name}</div>
        <div className="relative border rounded-lg overflow-hidden cursor-pointer w-[130px] h-[100px]" onClick={() => onPreview(src)}>
            <img src={src} alt={name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 pointer-events-none opacity-30 select-none overflow-hidden flex flex-wrap gap-2 p-2" style={{ fontSize: '8px', transform: 'rotate(-45deg)' }}>
                {Array.from({length: 10}).map((_,i) => <span key={i} className="text-gray-500 font-mono whitespace-nowrap">管理员@多鑫创联</span>)}
            </div>
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                <ZoomIn className="text-white w-6 h-6" />
            </div>
        </div>
    </div>
);

export default function MerchantDetailModal({ merchant, onClose }: { merchant: Merchant, onClose: () => void }) {
  const [activeTab, setActiveTab] = useState('subject');
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  // 「18费率通道」详情页展示与国通保持一致
  const isGuotong = merchant.channel === '国通' || merchant.channel === '18费率通道';
  const isYisheng = merchant.channel === '易生' || merchant.channel === '易生特殊费率';
  const isHuaxiaGT = merchant.channel === '华夏自收单-GT';
  const isPingAn = merchant.channel === '平安自收单';
  const nature = merchant.merchantNature || merchant.merchantType || (isHuaxiaGT ? '个人' : '个体户');
  const isPersonal = nature === '个人';

  const tabs = [
    { id: 'subject', label: '主体信息', icon: Info },
    { id: 'settlement', label: '结算信息', icon: CreditCard },
    { id: 'rate', label: '费率信息', icon: Percent },
    { id: 'attachment', label: '附件信息', icon: FileText },
    { id: 'device', label: '设备信息', icon: Smartphone },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h2 className="text-xl font-semibold text-gray-900">商户详情</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-200 rounded-full"><X size={24} /></button>
        </div>
        
        <div className="px-8 py-6 grid grid-cols-5 gap-6">
             {[
               { label: '商户名称', value: merchant.merchantName },
               { label: '经营名称', value: merchant.operatingName || '-' },
               { label: '商户性质', value: nature },
               { label: '聚合商户号', value: merchant.aggregatedMerchantId },
               { label: '三方商户号', value: merchant.thirdPartyMerchantId || '-' },
               { label: isHuaxiaGT ? '业务员手机号' : '业务员账号', value: merchant.duoxinbaoAccount || '-' },
               { label: '审核状态', value: merchant.auditStatus, highlight: true },
               { label: '入网时间', value: merchant.onboardingTime || '-' },
               { label: '所属通道', value: merchant.channel || '-' },
               { label: '报名银行活动', value: getMerchantSignupActivity(merchant) },
                             // 平安自收单无「附加信息」模块，银行合作分行上移至顶部信息区展示
                             ...(isPingAn ? [{ label: '银行合作分行', value: merchant.branchName || '-' }] : []),
                           ].map((item, idx) => (
                <div key={idx}>
                    <div className="text-xs text-gray-500 mb-1">{item.label}</div>
                    <div className={`text-sm font-medium ${item.highlight ? 'text-blue-600' : 'text-gray-900'}`}>{item.value}</div>
                </div>
             ))}
        </div>

        <div className="h-4 bg-gray-50/50"></div>

        <div className="flex border-b border-gray-100 px-8">
           {tabs.map(tab => (
             <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-all duration-200 ${activeTab === tab.id ? 'border-b-2 border-primary-600 text-primary-600' : 'text-gray-500 hover:text-gray-800'}`}>
                <tab.icon size={18} />
                {tab.label}
             </button>
           ))}
        </div>

        <div className="flex-1 overflow-y-auto p-8 bg-gray-50/30">
           {activeTab === 'subject' && (
             <div className="space-y-6">
                {isHuaxiaGT ? (
                  <>
                    {/* 模块一：经营信息（个人性质商户无经营信息） */}
                    {!isPersonal && (
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                         <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><span className="w-1 h-5 bg-primary-600 rounded-full"></span>经营信息</h3>
                         <div className="grid grid-cols-3 gap-6 text-sm">
                           <div><span className="text-gray-500">营业执照法人姓名: </span><span className="text-gray-900">{maskName(merchant.legalPerson || merchant.contactPerson || '')}</span></div>
                           <div><span className="text-gray-500">统一社会信用代码: </span><span className="text-gray-900">{merchant.businessLicense || maskSensitive('92410300MA45HX0101')}</span></div>
                           <div><span className="text-gray-500">营业执照有效期: </span><span className="text-gray-900">{(merchant.licenseExpiry || '2023-01-01 ~ 长期').replace(/\s*[-至~—]+\s*/g, ' ~ ')}</span></div>
                           <div><span className="text-gray-500">注册名称: </span><span className="text-gray-900">{merchant.registeredName || merchant.operatingName || merchant.merchantName}</span></div>
                           <div><span className="text-gray-500">主营业务: </span><span className="text-gray-900">{merchant.category2 || '综合零售'}</span></div>
                           <div><span className="text-gray-500">注册资本(万元): </span><span className="text-gray-900">100万元</span></div>
                           <div className="col-span-3"><span className="text-gray-500">注册地址: </span><span className="text-gray-900">{merchant.registeredAddress || merchant.actualAddress || '河南省洛阳市洛龙区开元大道101号'}</span></div>
                           <div className="col-span-3">
                              <span className="text-gray-500 mb-2 block">营业执照:</span>
                              <div className="flex gap-4">
                                  <WatermarkedImage name="营业执照" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                              </div>
                           </div>
                         </div>
                      </div>
                    )}

                    {/* 模块二：商户基础信息 */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                       <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><span className="w-1 h-5 bg-primary-600 rounded-full"></span>商户基础信息</h3>
                       <div className="grid grid-cols-3 gap-6 text-sm">
                         <div><span className="text-gray-500">商户名称: </span><span className="text-gray-900">{merchant.merchantName}</span></div>
                         <div><span className="text-gray-500">经营名称: </span><span className="text-gray-900">{merchant.operatingName || merchant.merchantName}</span></div>
                         <div><span className="text-gray-500">经营类型: </span><span className="text-gray-900">{merchant.operatingType || '门店场所'}</span></div>
                         <div><span className="text-gray-500">所属行业: </span><span className="text-gray-900">{merchant.category1 || '餐饮'}</span></div>
                         <div><span className="text-gray-500">所属区域: </span><span className="text-gray-900">{merchant.merchantRegion || '河南省-洛阳市-洛龙区'}</span></div>
                         <div><span className="text-gray-500">实际经营地址: </span><span className="text-gray-900">{merchant.actualAddress || '河南省洛阳市洛龙区龙门大道88号'}</span></div>
                         <div><span className="text-gray-500">公司规模: </span><span className="text-gray-900">{merchant.companyScale || '0-50人'}</span></div>
                         <div><span className="text-gray-500">联系邮箱: </span><span className="text-gray-900">merchant@dxcl.com</span></div>
                       </div>
                    </div>

                    {/* 模块三：法人信息 */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                       <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><span className="w-1 h-5 bg-primary-600 rounded-full"></span>法人信息</h3>
                       <div className="grid grid-cols-3 gap-6 text-sm">
                         <div><span className="text-gray-500">法人姓名: </span><span className="text-gray-900">{maskName(merchant.legalPerson || merchant.contactPerson || '')}</span></div>
                         <div><span className="text-gray-500">法人身份证号: </span><span className="text-gray-900">{maskSensitive('410101199001011234')}</span></div>
                         <div><span className="text-gray-500">证件有效期: </span><span className="text-gray-900">{(merchant.idCardExpiry || '2023-01-01 ~ 长期').replace(/\s*[-至~—]+\s*/g, ' ~ ')}</span></div>
                         <div><span className="text-gray-500">法人手机号: </span><span className="text-gray-900">{merchant.contactPhone ? merchant.contactPhone.substring(0, 3) + '****' + merchant.contactPhone.substring(7) : '136****0301'}</span></div>
                         <div className="col-span-3">
                            <span className="text-gray-500 mb-2 block">法人身份证:</span>
                            <div className="flex gap-4">
                                <WatermarkedImage name="法人身份证人像面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                                <WatermarkedImage name="法人身份证国徽面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                            </div>
                         </div>
                       </div>
                    </div>

                    {/* 模块七：附加信息 */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                       <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><span className="w-1 h-5 bg-primary-600 rounded-full"></span>附加信息</h3>
                       <div className="grid grid-cols-3 gap-6 text-sm">
                         <div className="col-span-3"><span className="text-gray-500">银行备注: </span><span className="text-gray-900">华夏自收单-GT商户进件专审备注信息</span></div>
                       </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* 经营信息（个人性质商户无经营信息） */}
                    {!isPersonal && (
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                         <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><span className="w-1 h-5 bg-primary-600 rounded-full"></span>经营信息</h3>
                         <div className="grid grid-cols-3 gap-6 text-sm">
                           <div><span className="text-gray-500">注册名称: </span><span className="text-gray-900">{merchant.operatingName}</span></div>
                           <div><span className="text-gray-500">统一社会信用代码: </span><span className="text-gray-900">{maskSensitive('123456789012345678')}</span></div>
                           <div><span className="text-gray-500">营业执照法人: </span><span className="text-gray-900">{maskName(merchant.legalPerson || '')}</span></div>
                           <div><span className="text-gray-500">有效期: </span><span className="text-gray-900">{(merchant.licenseExpiry || '2023-01-01 ~ 长期').replace(/\s*[-至~—]+\s*/g, ' ~ ')}</span></div>
                           <div><span className="text-gray-500">注册资本: </span><span className="text-gray-900">100万</span></div>
                           <div><span className="text-gray-500">注册地址: </span><span className="text-gray-900">测试地址测试地址测试地址</span></div>
                          <div className="col-span-3">
                              <span className="text-gray-500 mb-2 block">营业执照照片:</span>
                               <div className="flex gap-4">
                                  <WatermarkedImage name="营业执照" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                               </div>
                           </div>
                         </div>
                      </div>
                    )}
                    {/* 基础信息 */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                       <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><span className="w-1 h-5 bg-primary-600 rounded-full"></span>基础信息</h3>
                       {isGuotong ? (
                         <div className="grid grid-cols-3 gap-6 text-sm">
                           <div><span className="text-gray-500">所属行业: </span><span className="text-gray-900">餐饮</span></div>
                           <div><span className="text-gray-500">主营业务: </span><span className="text-gray-900">小吃</span></div>
                           <div><span className="text-gray-500">联系邮箱: </span><span className="text-gray-900">test@test.com</span></div>
                           <div><span className="text-gray-500">所属区域: </span><span className="text-gray-900">北京市-朝阳区-望京街道</span></div>
                           <div><span className="text-gray-500">实际经营地址: </span><span className="text-gray-900">望京街道某大厦101室</span></div>
                           <div><span className="text-gray-500">公司规模: </span><span className="text-gray-900">50-100人</span></div>
                           <div><span className="text-gray-500">经度: </span><span className="text-gray-900">116.4806</span></div>
                           <div><span className="text-gray-500">纬度: </span><span className="text-gray-900">39.9965</span></div>
                           <div><span className="text-gray-500">经纬度地址: </span><span className="text-gray-900">北京市朝阳区望京街道某大厦101室</span></div>
                         </div>
                       ) : isYisheng ? (
                         <div className="grid grid-cols-3 gap-6 text-sm">
                           <div><span className="text-gray-500">所属行业: </span><span className="text-gray-900">餐饮</span></div>
                           <div><span className="text-gray-500">主营业务: </span><span className="text-gray-900">小吃</span></div>
                           <div><span className="text-gray-500">联系邮箱: </span><span className="text-gray-900">test@test.com</span></div>
                           <div><span className="text-gray-500">所属区域: </span><span className="text-gray-900">北京市-朝阳区-望京街道</span></div>
                           <div><span className="text-gray-500">实际经营地址: </span><span className="text-gray-900">望京街道某大厦101室</span></div>
                           <div><span className="text-gray-500">公司规模: </span><span className="text-gray-900">50-100人</span></div>
                           <div><span className="text-gray-500">经度: </span><span className="text-gray-900">116.4806</span></div>
                           <div><span className="text-gray-500">纬度: </span><span className="text-gray-900">39.9965</span></div>
                           <div><span className="text-gray-500">经纬度地址: </span><span className="text-gray-900">北京市朝阳区望京街道某大厦101室</span></div>
                         </div>
                       ) : (
                         <div className="grid grid-cols-3 gap-6 text-sm">
                           <div><span className="text-gray-500">所属行业: </span><span className="text-gray-900">餐饮</span></div>
                           <div><span className="text-gray-500">主营业务: </span><span className="text-gray-900">小吃</span></div>
                           <div><span className="text-gray-500">商户资质: </span><span className="text-gray-900">优秀</span></div>
                           <div><span className="text-gray-500">门店位置: </span><span className="text-gray-900">商圈</span></div>
                           <div><span className="text-gray-500">营业用地: </span><span className="text-gray-900">租赁</span></div>
                           <div><span className="text-gray-500">联系邮箱: </span><span className="text-gray-900">test@test.com</span></div>
                           <div><span className="text-gray-500">所属区域: </span><span className="text-gray-900">北京市-朝阳区-望京街道</span></div>
                           <div><span className="text-gray-500">实际经营地址: </span><span className="text-gray-900">望京街道某大厦101室</span></div>
                           <div><span className="text-gray-500">公司规模: </span><span className="text-gray-900">50-100人</span></div>
                         </div>
                       )}
                    </div>
                    {/* 法人信息 */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                       <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><span className="w-1 h-5 bg-primary-600 rounded-full"></span>法人信息</h3>
                       <div className="grid grid-cols-3 gap-6 text-sm">
                         <div><span className="text-gray-500">法人姓名: </span><span className="text-gray-900">{maskName(merchant.legalPerson || '')}</span></div>
                         <div><span className="text-gray-500">证件号码: </span><span className="text-gray-900">{maskSensitive('110101199001011234')}</span></div>
                         <div><span className="text-gray-500">手机号: </span><span className="text-gray-900">{merchant.contactPhone.substring(0, 3) + '****' + merchant.contactPhone.substring(7)}</span></div>
                         <div><span className="text-gray-500">证件有效期: </span><span className="text-gray-900">2023-01-01 - 长期</span></div>
                         <div className="col-span-3">
                            <span className="text-gray-500 mb-2 block">法人身份证:</span>
                            <div className="flex gap-4">
                                <WatermarkedImage name="人像面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                                <WatermarkedImage name="国徽面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                            </div>
                         </div>
                       </div>
                    </div>
                    {/* 附加信息（平安自收单无此模块，银行合作分行已上移至顶部信息区） */}
                    {!isPingAn && (
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                         <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><span className="w-1 h-5 bg-primary-600 rounded-full"></span>附加信息（非必填）</h3>
                         {isGuotong || isYisheng ? (
                           <div className="grid grid-cols-3 gap-6 text-sm">
                             <div><span className="text-gray-500">合作银行支行: </span><span className="text-gray-900">工商银行某支行</span></div>
                             <div><span className="text-gray-500">银行客户经理姓名: </span><span className="text-gray-900">张三</span></div>
                             <div><span className="text-gray-500">银行客户经理工号: </span><span className="text-gray-900">GH20260001</span></div>
                           </div>
                         ) : (
                           <div className="text-sm text-gray-500">银行合作分行: -</div>
                         )}
                      </div>
                    )}
                  </>
                )}
             </div>
           )}
           {activeTab === 'settlement' && (
             isHuaxiaGT ? (
               <div className="space-y-4">
                 <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                   <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                     <span className="w-1 h-5 bg-primary-600 rounded-full"></span>
                     对私法人结算
                   </h4>
                   <div className="grid grid-cols-3 gap-6 text-sm">
                     <div><span className="text-gray-500">账户类型: </span><span className="text-gray-900">对私法人</span></div>
                     <div><span className="text-gray-500">开户支行名称: </span><span className="text-gray-900">{merchant.branchName || '华夏银行洛阳分行营业部'}</span></div>
                     <div><span className="text-gray-500">账户名称: </span><span className="text-gray-900">{maskName(merchant.legalPerson || merchant.contactPerson || '')}</span></div>
                     <div><span className="text-gray-500">帐号: </span><span className="text-gray-900">{maskSensitive(merchant.accountNumber || '6217003800001234567')}</span></div>
                     <div><span className="text-gray-500">银行预留手机号: </span><span className="text-gray-900">{merchant.contactPhone ? merchant.contactPhone.substring(0, 3) + '****' + merchant.contactPhone.substring(7) : '136****0301'}</span></div>
                     <div className="col-span-3">
                       <span className="text-gray-500 block mb-2">银行卡照片:</span>
                       <div className="flex gap-4">
                         <WatermarkedImage name="银行卡卡号面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                       </div>
                     </div>
                   </div>
                 </div>
               </div>
             ) : (
               (() => {
                 const isRestricted = merchant.channel === '兴业自收单' || merchant.channel === '平安自收单';
                 
                 const types: { type: string; title: string; fields: React.ReactNode }[] = [];

                 // 对公：仅企业/个体户，非限制通道（个人商户无对公结算）
                 if (!isPersonal && (nature === '企业' || nature === '个体户') && !isRestricted) {
                   types.push({
                     type: '对公', title: '对公结算',
                     fields: <>
                       <div><span className="text-gray-500">结算周期: </span><span className="text-gray-900">T1</span></div>
                       <div><span className="text-gray-500">账户类型: </span><span className="text-gray-900">对公</span></div>
                       <div><span className="text-gray-500">账户名称: </span><span className="text-gray-900">{maskName('某企业')}</span></div>
                       <div><span className="text-gray-500">账号: </span><span className="text-gray-900">{maskSensitive('6222021001001234567')}</span></div>
                       <div><span className="text-gray-500">开户行省市: </span><span className="text-gray-900">北京/北京市</span></div>
                       <div><span className="text-gray-500">开户支行: </span><span className="text-gray-900">中国银行某支行</span></div>
                       <div><span className="text-gray-500">开户许可证: </span><span className="text-gray-900">JY20260001</span></div>
                     </>
                   });
                 }

                 // 对私法人：企业/个体户/个人均可（个人商户结算方式只有对私法人一种）
                 if (nature === '企业' || nature === '个体户' || isPersonal) {
                   types.push({
                     type: '对私法人', title: '对私法人结算',
                     fields: <>
                       <div><span className="text-gray-500">结算周期: </span><span className="text-gray-900">T1</span></div>
                       <div><span className="text-gray-500">账户类型: </span><span className="text-gray-900">对私法人</span></div>
                       <div><span className="text-gray-500">账户名称: </span><span className="text-gray-900">{maskName(merchant.legalPerson || merchant.contactPerson || '张三')}</span></div>
                       <div><span className="text-gray-500">账号: </span><span className="text-gray-900">{maskSensitive('6222021001001234567')}</span></div>
                       <div><span className="text-gray-500">开户行省市: </span><span className="text-gray-900">北京/北京市</span></div>
                       <div><span className="text-gray-500">开户支行: </span><span className="text-gray-900">中国银行某支行</span></div>
                       <div><span className="text-gray-500">证件号: </span><span className="text-gray-900">{maskSensitive('110101199001011234')}</span></div>
                     </>
                   });
                 }

                 // 对私非法人：仅企业/个体户，非限制通道
                 if (!isPersonal && (nature === '企业' || nature === '个体户') && !isRestricted) {
                   types.push({
                     type: '对私非法人', title: '对私非法人结算',
                     fields: <>
                       <div><span className="text-gray-500">结算周期: </span><span className="text-gray-900">T1</span></div>
                       <div><span className="text-gray-500">账户类型: </span><span className="text-gray-900">对私非法人</span></div>
                       <div><span className="text-gray-500">账户名称: </span><span className="text-gray-900">{maskName('李四')}</span></div>
                       <div><span className="text-gray-500">账号: </span><span className="text-gray-900">{maskSensitive('6222021001007654321')}</span></div>
                       <div><span className="text-gray-500">开户行省市: </span><span className="text-gray-900">上海/上海市</span></div>
                       <div><span className="text-gray-500">开户支行: </span><span className="text-gray-900">工商银行某支行</span></div>
                       <div><span className="text-gray-500">结算人姓名: </span><span className="text-gray-900">{maskName('结算人')}</span></div>
                       <div><span className="text-gray-500">结算人证件号: </span><span className="text-gray-900">{maskSensitive('110101199001011234')}</span></div>
                       <div><span className="text-gray-500">结算人证件有效期: </span><span className="text-gray-900">2023-01-01 - 长期</span></div>
                       <div><span className="text-gray-500">银行预留手机号: </span><span className="text-gray-900">{merchant.contactPhone.substring(0, 3) + '****' + merchant.contactPhone.substring(7)}</span></div>
                       <div className="col-span-3">
                         <span className="text-gray-500 block mb-2">银行卡照片:</span>
                         <div className="flex gap-4">
                           <WatermarkedImage name="银行卡卡号面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                           <WatermarkedImage name="银行卡反面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                         </div>
                       </div>
                       <div className="col-span-3">
                         <span className="text-gray-500 block mb-2">清算授权书及身份证:</span>
                         <div className="flex gap-4">
                           <WatermarkedImage name="清算授权书" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                           <WatermarkedImage name="结算人身份证人像面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                           <WatermarkedImage name="结算人身份证国徽面" src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400" onPreview={setPreviewSrc}/>
                         </div>
                       </div>
                     </>
                   });
                 }

                 return (
                   <div className="space-y-4">
                     {types.map((s, i) => (
                       <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                         <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                           <span className="w-1 h-5 bg-primary-600 rounded-full"></span>
                           {s.title}
                         </h4>
                         <div className="grid grid-cols-3 gap-6 text-sm">
                           {s.fields}
                         </div>
                       </div>
                     ))}
                     {types.length === 0 && (
                       <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm text-sm text-gray-500 text-center py-10">暂无结算信息</div>
                     )}
                   </div>
                 );
               })()
             )
           )}
           {activeTab === 'rate' && (
             isHuaxiaGT ? (
               <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm grid grid-cols-2 gap-4 text-sm">
                   <div><span className="text-gray-500">结算周期: </span><span className="text-gray-900">T1</span></div>
                   <div><span className="text-gray-500">微信费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">支付宝费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付1000以下借记卡费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付1000以下贷记卡费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付1000以上借记卡费率: </span><span className="text-gray-900">0.46%</span></div>
                   <div><span className="text-gray-500">云闪付1000以上贷记卡费率: </span><span className="text-gray-900">0.60%</span></div>
               </div>
             ) : isGuotong || isYisheng ? (
               <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm grid grid-cols-2 gap-4 text-sm">
                   <div><span className="text-gray-500">微信费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">支付宝费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付借记卡1000以下费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付贷记卡1000以下费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付借记卡1000以上费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付贷记卡1000以上费率: </span><span className="text-gray-900">0.38%</span></div>
               </div>
             ) : (
               <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm grid grid-cols-2 gap-4 text-sm">
                   <div><span className="text-gray-500">微信费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">支付宝费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付借记卡1000以下费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">云闪付贷记卡1000以下费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">平安借记卡二维码费率: </span><span className="text-gray-900">0.38%</span></div>
                   <div><span className="text-gray-500">平安贷记卡二维码费率: </span><span className="text-gray-900">0.38%</span></div>
               </div>
             )
           )}
           {activeTab === 'device' && (() => {
             const devices = (merchant.deviceTypes && merchant.deviceTypes.length > 0)
               ? merchant.deviceTypes.map((type, idx) => ({
                   type,
                   sn: merchant.qrCodeId || `SN1000000${idx + 1}`,
                   hasFee: '是',
                   feeTime: merchant.onboardingTime || '2026-05-01',
                 }))
               : (isGuotong || isYisheng
                   ? [
                       { type: '扫码王', sn: 'SN10000001', hasFee: '是', feeTime: '2026-05-01' },
                       { type: '碰一下', sn: 'SN10000002', hasFee: '是', feeTime: '2026-05-02' },
                       { type: '云音箱', sn: 'SN10000003', hasFee: '否', feeTime: '-' },
                     ]
                   : [{ type: merchant.deviceInfo || '-', sn: merchant.qrCodeId || '1234567890', hasFee: '是', feeTime: '2026-05-01' }]);
             return (
               <div className="space-y-3">
                 {devices.map((device, idx) => (
                   <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm text-sm text-gray-600">
                     <div className="grid grid-cols-4 gap-4">
                       <div><span className="text-gray-500">设备类型: </span><span className="text-gray-900 font-medium">{device.type}</span></div>
                       <div><span className="text-gray-500">设备SN: </span><span className="text-gray-900">{device.sn}</span></div>
                       <div><span className="text-gray-500">是否缴纳服务费: </span><span className="text-gray-900">{device.hasFee}</span></div>
                       <div><span className="text-gray-500">设备开通时间: </span><span className="text-gray-900">{device.feeTime}</span></div>
                     </div>
                   </div>
                 ))}
               </div>
             );
           })()}
           {activeTab === 'attachment' && (
             isHuaxiaGT ? (
               <div className="grid grid-cols-4 gap-4">
                  {[
                    { name: '收银台', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '内部环境照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '门头照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '尽调材料一（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '尽调材料二（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '尽调材料三（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '手持告知书', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '特殊行业许可证（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                  ].map((item, i) => (
                    <WatermarkedImage key={i} name={item.name} src={item.src} onPreview={setPreviewSrc}/>
                  ))}
               </div>
             ) : isGuotong ? (
               <div className="grid grid-cols-4 gap-4">
                  {[
                    { name: '门头照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '收银台', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '内部环境照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '结算人站收银台照（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '结算人站门头照（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '尽调材料一（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '尽调材料二（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '尽调材料三（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '业务确认书', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '门牌号（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '法人手持告知书', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '特殊行业许可证（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                  ].map((item, i) => (
                    <WatermarkedImage key={i} name={item.name} src={item.src} onPreview={setPreviewSrc}/>
                  ))}
               </div>
             ) : isYisheng ? (
               <div className="grid grid-cols-4 gap-4">
                  {[
                    { name: '门头照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '收银台', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '内部环境照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '门牌号（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '尽调材料一（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '尽调材料二（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                    { name: '业务确认书', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '法人手持告知书', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
                    { name: '特殊行业许可证（选填）', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
                  ].map((item, i) => (
                    <WatermarkedImage key={i} name={item.name} src={item.src} onPreview={setPreviewSrc}/>
                  ))}
               </div>
             ) : (
               <div className="grid grid-cols-4 gap-4">
                  {[
                    { name: '门头照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '收银台', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '内部环境照一', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '内部环境照二', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '内部环境照三', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '手持告知书(上送三方)', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '手持告知书(多鑫自留)', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '租赁合同一', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                    { name: '租赁合同二', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' },
                  ].map((item, i) => <WatermarkedImage key={i} name={item.name} src={item.src} onPreview={setPreviewSrc}/>)}
               </div>
             )
           )}
        </div>
      </div>
      
      {previewSrc && (
          <div className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4" onClick={() => setPreviewSrc(null)}>
              <img src={previewSrc} alt="preview" className="max-w-full max-h-full" />
              <div className="absolute inset-0 pointer-events-none opacity-20 select-none overflow-hidden flex flex-wrap gap-4 p-10 rotate-[-45deg]">
                 {Array.from({length: 50}).map((_,i) => <span key={i} className="text-xl text-gray-200 font-mono">管理员@多鑫创联</span>)}
              </div>
          </div>
      )}
    </div>
  );
}
