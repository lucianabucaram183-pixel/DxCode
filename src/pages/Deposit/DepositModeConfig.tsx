import React, { useState, useEffect } from 'react';

const MODES = [
  { id: '1', name: '方式一：多通道间连轮询', desc: '通道A, 通道B... 轮询配置' },
  { id: '3', name: '方式二：直连商户', desc: '' },
];

export default function DepositModeConfig() {
  const [selectedMode, setSelectedMode] = useState('1');
  const [activeMode, setActiveMode] = useState('1');
  const [showModal, setShowModal] = useState(false);
  const [showPollingModal, setShowPollingModal] = useState(false);
  const [pollingType, setPollingType] = useState('time');
  const [timeVal, setTimeVal] = useState('1');
  const [countVal, setCountVal] = useState('1');
  const [verificationCode, setVerificationCode] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [randomDeductionEnabled, setRandomDeductionEnabled] = useState(false);
  const [minDiscount, setMinDiscount] = useState('0');
  const [maxDiscount, setMaxDiscount] = useState('0');

  useEffect(() => {
    const saved = localStorage.getItem('saved_deposit_mode') || '1';
    setSelectedMode(saved);
    setActiveMode(saved);
  }, []);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleSaveClick = () => {
    if (selectedMode === activeMode) {
      alert("您未变更，无需变更");
      return;
    }
    setShowModal(true);
    setCooldown(60);
  };

  const handleVerify = () => {
    if (verificationCode === '1234') {
      localStorage.setItem('saved_deposit_mode', selectedMode);
      setActiveMode(selectedMode);
      setStatusMessage('修改已生效');
      setShowModal(false);
      setVerificationCode('');
      setTimeout(() => setStatusMessage(''), 3000);
    } else {
      alert('验证码错误 (请填写 1234)');
    }
  };

  return (
    <div className="p-6 space-y-6 bg-white min-h-screen">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">全局模式设置</h1>
        {statusMessage && <div className="mb-4 p-4 bg-green-50 text-green-700 rounded-2xl text-sm border border-green-200">{statusMessage}</div>}
        
        <div className="space-y-4">
          {MODES.map((mode) => (
            <div 
              key={mode.id} 
              className={`cursor-pointer rounded-3xl p-6 border-2 transition-all ${selectedMode === mode.id ? 'border-primary-600 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}
              onClick={() => setSelectedMode(mode.id)}
            >
              <h3 className="text-lg font-bold text-gray-900 mb-2">{mode.name}</h3>
              <p className="text-gray-600 text-sm mb-4">{mode.desc}</p>
              {mode.id === '1' && (
                <button
                  onClick={(e) => { e.stopPropagation(); setShowPollingModal(true); }}
                  className="px-4 py-2 bg-white text-primary-600 rounded-full text-xs font-bold border border-primary-600 hover:bg-primary-50"
                >
                  配置轮询规则
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="pt-4">
          <button 
            disabled={selectedMode === activeMode}
            onClick={handleSaveClick}
            className={`px-8 py-3 bg-primary-600 text-white rounded-full font-bold transition-colors shadow-sm ${selectedMode === activeMode ? 'opacity-50 cursor-not-allowed bg-gray-400' : 'hover:bg-primary-700'}`}
          >
            保存生效
          </button>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-6 mt-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6">随机立减设置</h2>
        <div className="bg-gray-50 p-6 rounded-3xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-gray-700 font-bold">是否开启随机立减</span>
            <button 
              onClick={() => setRandomDeductionEnabled(!randomDeductionEnabled)}
              className={`w-12 h-6 rounded-full transition-colors flex items-center px-1 ${randomDeductionEnabled ? 'bg-primary-600 justify-end' : 'bg-gray-300 justify-start'}`}
            >
              <div className="w-4 h-4 bg-white rounded-full"></div>
            </button>
          </div>
          {randomDeductionEnabled && (
             <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-700 mb-1">最小优惠金额</label>
                  <input 
                    type="number" 
                    step="0.01"
                    placeholder="最小优惠金额" 
                    value={minDiscount} 
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val || /^\d*\.?\d{0,2}$/.test(val)) {
                        setMinDiscount(val);
                      }
                    }} 
                    className="border border-gray-300 rounded-lg px-4 py-3 w-full outline-none" 
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-700 mb-1">最大优惠金额</label>
                  <input 
                    type="number" 
                    step="0.01"
                    placeholder="最大优惠金额" 
                    value={maxDiscount} 
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val || /^\d*\.?\d{0,2}$/.test(val)) {
                        setMaxDiscount(val);
                      }
                    }} 
                    className="border border-gray-300 rounded-lg px-4 py-3 w-full outline-none" 
                  />
                </div>
             </div>
          )}
        </div>
      </div>

      {showPollingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[32px] p-8 w-full max-w-sm shadow-2xl">
            <h3 className="text-xl font-bold text-gray-900 mb-6">配置轮询规则</h3>
            <div className="space-y-4 mb-8">
              <label className={`flex flex-col gap-2 p-4 border rounded-2xl cursor-pointer ${pollingType === 'time' ? 'border-primary-600 bg-primary-50' : 'border-gray-200'}`}>
                <div className="flex items-center gap-3">
                  <input type="radio" name="pollingType" value="time" checked={pollingType === 'time'} onChange={() => setPollingType('time')} />
                  <span className="text-gray-900 font-bold">按时间轮询</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>连续</span>
                  <input type="number" value={timeVal} onChange={(e) => setTimeVal(e.target.value.replace(/[^0-9]/g, ''))} className="w-16 border border-gray-300 rounded px-2 py-1 text-center" min="1" />
                  <span>天后更换下一个商户</span>
                </div>
              </label>
              <label className={`flex flex-col gap-2 p-4 border rounded-2xl cursor-pointer ${pollingType === 'count' ? 'border-primary-600 bg-primary-50' : 'border-gray-200'}`}>
                <div className="flex items-center gap-3">
                  <input type="radio" name="pollingType" value="count" checked={pollingType === 'count'} onChange={() => setPollingType('count')} />
                  <span className="text-gray-900 font-bold">按笔数轮询</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>连续</span>
                  <input type="number" value={countVal} onChange={(e) => setCountVal(e.target.value.replace(/[^0-9]/g, ''))} className="w-16 border border-gray-300 rounded px-2 py-1 text-center" min="1" />
                  <span>笔后更换下一个商户</span>
                </div>
              </label>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowPollingModal(false)} className="px-6 py-3 rounded-full text-sm font-bold text-gray-700 hover:bg-gray-100">取消</button>
              <button onClick={() => setShowPollingModal(false)} className="px-6 py-3 rounded-full text-sm font-bold bg-primary-600 text-white hover:bg-primary-700">保存</button>
            </div>
          </div>
        </div>
      )}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-gray-900 mb-6">短信验证</h3>
            <p className="text-sm text-gray-600 mb-6">已发送验证码至 13300000000</p>
            
            <div className="flex gap-2 mb-6">
              <input 
                type="text" 
                placeholder="验证码" 
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="flex-1 border border-gray-300 rounded-full px-4 py-3 text-sm outline-none focus:border-primary-600"
              />
              <button 
                disabled={cooldown > 0}
                onClick={() => setCooldown(60)}
                className="px-6 py-3 rounded-full text-sm font-bold bg-gray-100 disabled:opacity-50"
              >
                {cooldown > 0 ? `${cooldown}秒后重试` : '发送验证码'}
              </button>
            </div>
            
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="px-6 py-3 rounded-full text-sm font-bold text-gray-700 hover:bg-gray-100">取消</button>
              <button onClick={handleVerify} className="px-6 py-3 rounded-full text-sm font-bold bg-primary-600 text-white hover:bg-primary-700">确定生效</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
