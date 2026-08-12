import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { CHANNELS } from '../../data/channels';
import { DEPOSIT_CHANNELS } from '../../data/depositChannels';

// Mock status data
const INITIAL_STATUS = CHANNELS.map(ch => ({
  ...ch,
  enabled: Math.random() > 0.5,
  merchantCount: Math.floor(Math.random() * 10),
  lastModified: new Date().toLocaleString(),
  depositChannelName: '未配置', // Initial value
}));

export default function ChannelAccess() {
  const [channels, setChannels] = useState(INITIAL_STATUS);
  const [searchTerm, setSearchTerm] = useState('');
  const [operator] = useState('管理员'); // Mock operator
  const [selectedChannel, setSelectedChannel] = useState<any>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configChannel, setConfigChannel] = useState<any>(null); // Channel being configured
  const [selectedDepositChannel, setSelectedDepositChannel] = useState<any>(null); // Deposit channel selected in modal
  
  // Verification state
  const [verificationCode, setVerificationCode] = useState('');
  const [cooldown, setCooldown] = useState(0);

  // Setup cooldown timer
  React.useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const openDetails = (channel: any) => {
    setSelectedChannel(channel);
    setShowDetailsModal(true);
  };

  const openConfig = (channel: any) => {
    setConfigChannel(channel);
    setSelectedDepositChannel(DEPOSIT_CHANNELS.find(dc => dc.name === channel.depositChannelName) || null);
    setVerificationCode('');
    setShowConfigModal(true);
  };

  const saveConfig = () => {
    if (verificationCode !== '1234') {
      alert('验证码错误 (请输入 1234)');
      return;
    }
    if (configChannel && selectedDepositChannel) {
      setChannels(prev => prev.map(ch =>
        ch.id === configChannel.id ? { ...ch, depositChannelName: selectedDepositChannel.name, lastModified: new Date().toLocaleString() } : ch
      ));
      setShowConfigModal(false);
    }
  };

  const toggleEnabled = (id: string) => {
    setChannels(prev => prev.map(channel => 
      channel.id === id ? { ...channel, enabled: !channel.enabled, lastModified: new Date().toLocaleString() } : channel
    ));
  };

  const filteredChannels = channels.filter(c => c.name.includes(searchTerm));

  return (
    <div className="p-4 space-y-4 bg-gray-50 min-h-screen">
      <h1 className="text-lg font-bold text-gray-800">押金通道配置</h1>
      <div className="bg-blue-50 text-blue-700 p-4 mb-4 rounded text-sm border border-blue-100">
        仅配置的押金通道才能参与押金收款轮询。
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-[#f8faff]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">入网通道</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">通道编号</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">押金通道名称</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">最后修改时间</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">操作人名称</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredChannels.map(channel => (
              <tr key={channel.id} className="hover:bg-blue-50/30">
                <td className="px-6 py-4 text-xs text-gray-600">{channel.name}</td>
                <td className="px-6 py-4 text-xs text-gray-600">{channel.code}</td>
                <td className="px-6 py-4 text-xs text-gray-600">{channel.depositChannelName}</td>
                <td className="px-6 py-4 text-xs text-gray-500">{channel.lastModified}</td>
                <td className="px-6 py-4 text-xs text-gray-600">{operator}</td>
                <td className="px-6 py-4 text-xs text-primary-600 space-x-2">
                  <button onClick={() => openConfig(channel)} className="hover:underline">配置押金通道</button>
                  <button onClick={() => openDetails(channel)} className="hover:underline">查看详情</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showConfigModal && configChannel && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-gray-900 mb-6">配置押金通道 - {configChannel.name}</h3>
            <div className="space-y-2 mb-6 max-h-60 overflow-y-auto">
              {DEPOSIT_CHANNELS.map(dc => (
                <div 
                  key={dc.id}
                  onClick={() => setSelectedDepositChannel(dc)}
                  className={`p-3 rounded-xl cursor-pointer border ${selectedDepositChannel?.id === dc.id ? 'border-primary-600 bg-primary-50' : 'border-gray-200'}`}
                >
                  {dc.name}
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-500 mb-4 bg-gray-50 p-2 rounded">接收验证码手机号: 138****3800</p>
            
            <div className="flex gap-2 mb-6">
              <input 
                type="text" 
                placeholder="请输入验证码 (1234)" 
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
              <button onClick={() => setShowConfigModal(false)} className="px-6 py-3 rounded-full text-sm font-bold text-gray-700 hover:bg-gray-100">取消</button>
              <button onClick={saveConfig} className="px-6 py-3 rounded-full text-sm font-bold bg-primary-600 text-white hover:bg-primary-700">保存</button>
            </div>
          </div>
        </div>
      )}
      {showDetailsModal && selectedChannel && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-4">通道详情</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">入网通道名称</span>
                <span className="text-sm font-medium text-gray-900">{selectedChannel.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">通道编号</span>
                <span className="text-sm font-medium text-gray-900">{selectedChannel.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">押金通道名称</span>
                <span className="text-sm font-medium text-gray-900">{selectedChannel.depositChannelName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">最后更新</span>
                <span className="text-sm font-medium text-gray-900">{selectedChannel.lastModified}</span>
              </div>
              <div className="border-t pt-4">
                <h4 className="font-bold text-gray-900 mb-2">已配置商户</h4>
                <table className="min-w-full text-sm text-left">
                  <thead className="bg-[#f8faff]">
                    <tr className="text-gray-500 text-xs uppercase">
                      <th className="p-2 font-bold">商户名称</th>
                      <th className="p-2 font-bold">微信商户号</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t">
                      <td className="p-2 text-gray-700">商户A</td>
                      <td className="p-2 text-gray-700">1234567890</td>
                    </tr>
                    <tr className="border-t">
                      <td className="p-2 text-gray-700">商户B</td>
                      <td className="p-2 text-gray-700">0987654321</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="flex justify-end pt-4 border-t">
              <button onClick={() => setShowDetailsModal(false)} className="px-6 py-2 rounded-lg text-sm font-bold bg-primary-600 text-white hover:bg-primary-700">关闭</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
