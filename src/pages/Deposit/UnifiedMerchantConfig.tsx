import React, { useState } from 'react';

type ConfigData = {
  merchantName: string;
  wechatMerchantId: string;
  apiCertSerial: string;
  wxPayPublicKeyId: string;
  apiv3Key: string;
  apiCertFile: File | null;
  wxPayPublicKeyFile: File | null;
};

const initialData: ConfigData = {
  merchantName: '',
  wechatMerchantId: '',
  apiCertSerial: '',
  wxPayPublicKeyId: '',
  apiv3Key: '',
  apiCertFile: null,
  wxPayPublicKeyFile: null,
};

export default function UnifiedMerchantConfig() {
  const [activeTab, setActiveTab] = useState<'duoxin' | 'wechat'>('duoxin');
  
  const [duoxinData, setDuoxinData] = useState<ConfigData>(initialData);
  const [wechatData, setWechatData] = useState<ConfigData>(initialData);
  const [originalData, setOriginalData] = useState<{duoxin: ConfigData, wechat: ConfigData}>({duoxin: initialData, wechat: initialData});
  
  const [isEditing, setIsEditing] = useState({duoxin: false, wechat: false});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const getMaskedValue = (value: string, key: string) => {
    if (['merchantName', 'wechatMerchantId'].includes(key)) return value;
    if (value.length <= 6) return '******';
    return value.substring(0, 2) + '*'.repeat(value.length - 6) + value.substring(value.length - 4);
  };

  const isFormValid = (data: ConfigData) => {
    const baseValid =
        data.wechatMerchantId !== '' &&
        data.apiCertSerial !== '' &&
        data.wxPayPublicKeyId !== '' &&
        data.apiCertFile !== null &&
        data.wxPayPublicKeyFile !== null;
        
    return activeTab === 'wechat' ? (baseValid && data.apiv3Key !== '') : baseValid;
  };

  const handleEdit = () => {
    if (activeTab === 'duoxin') {
      setOriginalData(prev => ({...prev, duoxin: duoxinData}));
      setDuoxinData(initialData);
      setIsEditing(prev => ({...prev, duoxin: true}));
    } else {
      setOriginalData(prev => ({...prev, wechat: wechatData}));
      setWechatData(initialData);
      setIsEditing(prev => ({...prev, wechat: true}));
    }
  };

  const handleCancel = () => {
    if (activeTab === 'duoxin') {
      setDuoxinData(originalData.duoxin);
      setIsEditing(prev => ({...prev, duoxin: false}));
    } else {
      setWechatData(originalData.wechat);
      setIsEditing(prev => ({...prev, wechat: false}));
    }
  };

  const handleSave = () => {
    const data = activeTab === 'duoxin' ? duoxinData : wechatData;
    const requiredFields = [
        {label: activeTab === 'duoxin' ? '支付宝商户号' : '微信商户号', key: 'wechatMerchantId'},
        {label: activeTab === 'duoxin' ? '应用私钥' : 'API证书序列号', key: 'apiCertSerial'},
        {label: activeTab === 'duoxin' ? '支付宝公钥' : '微信支付公钥ID（V3）', key: 'wxPayPublicKeyId'},
        ...(activeTab === 'wechat' ? [{label: 'APIv3密钥', key: 'apiv3Key'}] : []),
    ];
    const missing = requiredFields.filter(f => !data[f.key as keyof ConfigData]);
    if (missing.length > 0) {
        alert('请填写必填项: ' + missing.map(f => f.label).join(', '));
        return;
    }
    setShowConfirmModal(true);
  };

  const startCountdown = () => {
    setCountdown(60);
    const timer = setInterval(() => {
        setCountdown(prev => {
            if (prev <= 1) {
                clearInterval(timer);
                return 0;
            }
            return prev - 1;
        });
    }, 1000);
  };

  const finishSave = () => {
    if (verificationCode !== '1234') { 
        setErrorMessage('验证码错误'); 
        return; 
    }
    setErrorMessage(null);
    alert('保存成功');
    setIsEditing(prev => ({...prev, [activeTab]: false}));
    setShowConfirmModal(false);
  };

  const renderFields = (data: ConfigData, setData: React.Dispatch<React.SetStateAction<ConfigData>>, editing: boolean) => (
    <div className="space-y-4">
      {([
        {label: '商户名称', key: 'merchantName', required: false},
        {label: activeTab === 'duoxin' ? '支付宝商户号' : '微信商户号', key: 'wechatMerchantId', required: true},
        {label: activeTab === 'duoxin' ? '应用私钥' : 'API证书序列号', key: 'apiCertSerial', required: true},
        {label: activeTab === 'duoxin' ? '支付宝公钥' : '微信支付公钥ID（V3）', key: 'wxPayPublicKeyId', required: true},
        ...(activeTab === 'wechat' ? [{label: 'APIv3密钥', key: 'apiv3Key', required: true}] : []),
      ] as const).map(field => (
        <div key={field.key}>
          <label className="text-sm text-gray-600 block mb-1">
            {field.required && <span className="text-red-500 mr-1">*</span>}
            {field.label}
          </label>
          <input 
            type="text" 
            placeholder={`请输入${field.label}`} 
            value={editing ? data[field.key] : (data[field.key] ? getMaskedValue(data[field.key], field.key) : '')}
            readOnly={!editing}
            onChange={e => setData(prev => ({...prev, [field.key]: e.target.value}))}
            className={`w-full border rounded px-3 py-2 ${!editing ? 'bg-gray-100' : ''}`}
          />
        </div>
      ))}
      <div>
        <label className="text-sm text-gray-600 block mb-1">
            <span className="text-red-500 mr-1">*</span>
            {activeTab === 'duoxin' ? '应用公钥证书' : 'API证书'}
        </label>
        <input type="file" key={`${activeTab}-apiCert`} disabled={!editing} onChange={e => setData(prev => ({...prev, apiCertFile: e.target.files?.[0] || null}))} className="w-full border rounded px-3 py-2" />
      </div>
      <div>
        <label className="text-sm text-gray-600 block mb-1">
            <span className="text-red-500 mr-1">*</span>
            {activeTab === 'duoxin' ? '支付宝公钥证书' : '微信支付公钥（V3）'}
        </label>
        <input type="file" key={`${activeTab}-wxPayPublic`} disabled={!editing} onChange={e => setData(prev => ({...prev, wxPayPublicKeyFile: e.target.files?.[0] || null}))} className="w-full border rounded px-3 py-2" />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">统一商户配置</h1>
      <div className="flex gap-4 border-b">
        {(['duoxin', 'wechat'] as const).map(tab => (
            <button 
                key={tab}
                className={`pb-2 ${activeTab === tab ? 'border-b-2 border-primary-600 font-bold' : ''}`}
                onClick={() => setActiveTab(tab)}
            >{tab === 'duoxin' ? '支付宝直连商户' : '微信直连商户'}</button>
        ))}
      </div>

      <div className="mt-6 max-w-lg">
        {activeTab === 'duoxin' ? renderFields(duoxinData, setDuoxinData, isEditing.duoxin) : renderFields(wechatData, setWechatData, isEditing.wechat)}
        
        <div className="mt-6 flex gap-4 items-center">
            {!isEditing[activeTab] ? (
                <button onClick={handleEdit} className="bg-primary-600 text-white px-4 py-2 rounded">编辑</button>
            ) : (
                <>
                    <button 
                        onClick={handleSave} 
                        disabled={!isFormValid(activeTab === 'duoxin' ? duoxinData : wechatData)}
                        className={`px-4 py-2 rounded text-white ${isFormValid(activeTab === 'duoxin' ? duoxinData : wechatData) ? 'bg-primary-600' : 'bg-gray-400 cursor-not-allowed'}`}
                    >保存</button>
                    <button onClick={handleCancel} className="bg-gray-200 text-gray-700 px-4 py-2 rounded">取消</button>
                </>
            )}
            {errorMessage && <span className="text-red-500 text-sm">{errorMessage}</span>}
        </div>
      </div>

      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
            <div className="bg-white p-8 rounded-lg shadow-xl w-96 space-y-4">
                <h3 className="font-bold text-lg">确认保存</h3>
                <div className="bg-gray-50 p-3 rounded flex justify-between">
                    <span>手机号</span>
                    <span className="font-mono font-bold">138****8888</span>
                </div>
                <div className="flex gap-2">
                    <input type="text" placeholder="输入验证码" value={verificationCode} onChange={e => setVerificationCode(e.target.value)} className="flex-1 border rounded px-3 py-2" />
                    <button onClick={startCountdown} disabled={countdown > 0} className="bg-gray-100 px-4 py-2 rounded">{countdown > 0 ? `${countdown}s` : '获取验证码'}</button>
                </div>
                <div className="flex justify-end gap-2">
                    <button onClick={() => setShowConfirmModal(false)} className="px-4 py-2">取消</button>
                    <button onClick={finishSave} className="bg-primary-600 text-white px-4 py-2 rounded">确认</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
