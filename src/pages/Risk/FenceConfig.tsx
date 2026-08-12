import React, { useState } from 'react';
import { Search, RotateCcw, Plus } from 'lucide-react';

interface FenceConfig {
  id: number;
  type: string;
  distance: number;
  updateTime: string;
  opAccount: string;
  merchantId: string;
  status: '启用' | '停用';
}

const mockData: FenceConfig[] = [
  { id: 1, type: '单商户设置', distance: 999, updateTime: '2026-05-19 23:36:47', opAccount: 'admin', merchantId: '858862322326893985', status: '停用' },
  { id: 2, type: '单商户设置', distance: 1, updateTime: '2026-05-19 23:25:19', opAccount: 'admin', merchantId: '673295965228566523', status: '启用' },
  { id: 3, type: '单商户设置', distance: 10, updateTime: '2026-05-14 11:16:52', opAccount: 'chenbb', merchantId: '767986839725525662', status: '启用' },
  { id: 4, type: '单商户设置', distance: 50, updateTime: '2026-03-05 23:58:29', opAccount: 'admin', merchantId: '297259227332296265', status: '停用' },
  { id: 5, type: '单商户设置', distance: 999, updateTime: '2026-01-31 11:30:23', opAccount: 'admin', merchantId: '677895858386337872', status: '停用' },
  { id: 6, type: '单商户设置', distance: 999, updateTime: '2026-01-31 11:12:19', opAccount: 'admin', merchantId: '967798579983275269', status: '停用' },
  { id: 7, type: '单商户设置', distance: 10, updateTime: '2026-01-31 10:42:06', opAccount: 'admin', merchantId: '932876873675693629', status: '停用' },
  { id: 8, type: '单商户设置', distance: 1, updateTime: '2026-05-19 23:28:28', opAccount: 'admin', merchantId: '733338759972833772', status: '启用' },
  { id: 9, type: '全局设置', distance: 10000, updateTime: '2026-03-06 09:33:08', opAccount: 'admin', merchantId: '-', status: '启用' },
];

export default function FenceConfigPage() {
  const [data, setData] = useState<FenceConfig[]>(mockData);
  const [isOpen, setIsOpen] = useState(false);
  const [modalType, setModalType] = useState<'add' | 'edit'>('add');
  const [editingItem, setEditingItem] = useState<FenceConfig | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: number | null }>({ isOpen: false, id: null });
  const [errorMsg, setErrorMsg] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [newMerchantId, setNewMerchantId] = useState('');
  const [searchResult, setSearchResult] = useState<{ id: string; name: string } | null>(null);
  const [searchInfo, setSearchInfo] = useState('');
  const [fenceDistance, setFenceDistance] = useState('');

  const handleSearch = () => {
    const num = parseInt(newMerchantId);
    if (!isNaN(num) && num >= 1 && num <= 100) {
      setSearchResult({ id: newMerchantId, name: `商户(${num})` });
      setSearchInfo('');
      setErrorMsg('');
    } else {
      setSearchResult(null);
      setSearchInfo('未找到匹配的商户');
    }
  };

  const handleSubmit = () => {
    if (modalType === 'add') {
      if (!searchResult || !fenceDistance) {
        setErrorMsg('请输入必填项');
        return;
      }
      const newConfig: FenceConfig = {
        id: Date.now(),
        type: '单商户设置',
        distance: parseInt(fenceDistance) || 0,
        updateTime: new Date().toLocaleString(),
        opAccount: 'admin',
        merchantId: searchResult.id,
        status: '启用'
      };
      setData(prev => [...prev, newConfig]);
    } else {
        setData(prev => prev.map(item => item.id === editingItem?.id ? {...item, distance: parseInt(fenceDistance) || item.distance} : item));
    }
    setIsOpen(false);
    setErrorMsg('');
    setNewMerchantId('');
    setSearchResult(null);
    setFenceDistance('');
  };

  const handleDelete = () => {
    if (deleteConfirm.id) {
        setData(prev => prev.filter(i => i.id !== deleteConfirm.id));
        setDeleteConfirm({ isOpen: false, id: null });
    }
  };

  const toggleStatus = (id: number) => {
    setData(prev => prev.map(item => 
      item.id === id ? { ...item, status: item.status === '启用' ? '停用' : '启用' } : item
    ));
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-600">商户号:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600" placeholder="请输入商户号" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">操作账号:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600" placeholder="请输入操作账号" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">状态:</span>
          <select className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600 w-32">
            <option>全部</option>
            <option>启用</option>
            <option>停用</option>
          </select>
        </div>
        <button className="bg-blue-600 text-white px-5 py-2 rounded-full flex items-center gap-1 hover:bg-blue-700">
          <Search size={16} /> 查询
        </button>
        <button className="border border-gray-300 px-5 py-2 rounded-full flex items-center gap-1 hover:bg-gray-100 text-gray-700">
          <RotateCcw size={16} /> 重置
        </button>
      </div>

      <button onClick={() => { setModalType('add'); setIsOpen(true); }} className="bg-blue-600 text-white px-5 py-2.5 rounded-full flex items-center gap-1 hover:bg-blue-700 shadow-sm">
        <Plus size={18} /> 新增
      </button>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
            <thead className="bg-[#f8faff] text-gray-600 font-medium">
                <tr>
                    <th className="p-4">序号</th>
                    <th className="p-4">类型</th>
                    <th className="p-4">围栏距离(KM)</th>
                    <th className="p-4">更新时间</th>
                    <th className="p-4">操作账号</th>
                    <th className="p-4">商户号</th>
                    <th className="p-4">状态</th>
                    <th className="p-4 text-center">操作</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {data.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((item, index) => (
                    <tr key={item.id} className="text-center text-gray-800 hover:bg-gray-50">
                        <td className="p-4">{(currentPage - 1) * pageSize + index + 1}</td>
                        <td className="p-4">{item.type}</td>
                        <td className="p-4">{item.distance}</td>
                        <td className="p-4">{item.updateTime}</td>
                        <td className="p-4">{item.opAccount}</td>
                        <td className="p-4">{item.merchantId}</td>
                        <td className="p-4 text-sm">
                          <span className={`px-2 py-1 rounded-full ${item.status === '启用' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="p-4 space-x-3">
                          <button onClick={() => { setModalType('edit'); setEditingItem(item); setIsOpen(true); }} className="text-blue-600 hover:text-blue-800">编辑</button>
                          {item.type !== '全局设置' && (
                            <>
                                <button onClick={() => toggleStatus(item.id)} className={item.status === '启用' ? 'text-red-600 hover:text-red-800' : 'text-blue-600 hover:text-blue-800'}>
                                  {item.status === '启用' ? '停用' : '启用'}
                                </button>
                                <button onClick={() => setDeleteConfirm({ isOpen: true, id: item.id })} className="text-red-600 hover:text-red-800">删除</button>
                            </>
                          )}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
        {/* 分页 */}
        <div className="flex items-center justify-end gap-2 p-4 text-sm text-gray-600 border-t">
          <span>1-{data.length} 共{data.length}条</span>
          <button disabled className="px-2 py-1 border rounded text-gray-400">&lt;</button>
          <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded border border-blue-200">1</span>
          <button disabled className="px-2 py-1 border rounded text-gray-400">&gt;</button>
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="border rounded p-1">
            <option value={10}>10 条/页</option>
            <option value={20}>20 条/页</option>
            <option value={50}>50 条/页</option>
          </select>
        </div>
      </div>
      
        {isOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-xl">
                <h3 className="font-semibold text-lg text-gray-900">{modalType === 'add' ? '新增' : '编辑'}</h3>
                <div className="space-y-4">
                   <div className="space-y-1">
                     <label className="text-sm text-gray-700">
                        <span className="text-red-500 mr-1">*</span>商户号:
                     </label>
                     <div className="flex gap-2">
                         <input 
                            placeholder="请输入商户号进行搜索" 
                            value={modalType === 'add' ? newMerchantId : editingItem?.merchantId}
                            disabled={modalType === 'edit'}
                            onChange={(e) => { setNewMerchantId(e.target.value); setSearchResult(null); setSearchInfo(''); }}
                            className="flex-1 border border-gray-300 rounded-lg p-2.5 outline-none focus:border-blue-600" 
                        />
                         {modalType === 'add' && (
                             <button 
                                onClick={handleSearch}
                                disabled={!newMerchantId}
                                className={`px-4 py-2 rounded-lg ${!newMerchantId ? 'bg-gray-200 text-gray-400' : 'bg-blue-600 text-white'}`}
                             >
                                搜索
                             </button>
                         )}
                     </div>
                     {searchResult && (
                        <div className="text-sm mt-1 bg-blue-100 text-blue-800 p-2 rounded">
                           已选商户 {searchResult.id} ({searchResult.name}) 
                           <button onClick={() => setSearchResult(null)} className="text-red-500 ml-2">取消</button>
                        </div>
                     )}
                     {searchInfo && <div className="text-sm mt-1 text-orange-500">{searchInfo}</div>}
                   </div>
                   <div className="space-y-1">
                     <label className="text-sm text-gray-700">
                        <span className="text-red-500 mr-1">*</span>围栏距离(KM):
                     </label>
                     <input 
                        placeholder="请输入围栏距离"
                        defaultValue={modalType === 'edit' ? editingItem?.distance : fenceDistance}
                        onChange={(e) => setFenceDistance(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-blue-600" 
                    />
                     <span className="text-xs text-gray-500">围栏距离范围为 1 - 999 KM</span>
                   </div>
                   {errorMsg && <div className="text-center font-bold text-red-600 bg-red-100 p-2 rounded">{errorMsg}</div>}
                </div>
                <div className="flex justify-end gap-3 pt-4">
                    <button onClick={() => setIsOpen(false)} className="px-5 py-2 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-100">取消</button>
                    <button onClick={handleSubmit} className="px-5 py-2 rounded-full bg-blue-600 text-white hover:bg-blue-700">提交</button>
                </div>
            </div>
        </div>
      )}
        {/* 删除确认 modal */}
        {deleteConfirm.isOpen && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-xl">
                    <h3 className="font-semibold text-lg text-gray-900">确认删除</h3>
                    <p className="text-gray-600">确定要删除该电子围栏配置吗?</p>
                    <div className="flex justify-end gap-3 pt-4">
                        <button onClick={() => setDeleteConfirm({ isOpen: false, id: null })} className="px-5 py-2 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-100">取消</button>
                        <button onClick={handleDelete} className="px-5 py-2 rounded-full bg-red-600 text-white hover:bg-red-700">确认</button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
}
