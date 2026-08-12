import React, { useState } from 'react';
import { Plus, ChevronLeft, ChevronRight, Edit2, Trash2, Download } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import { DEPOSIT_CHANNELS } from '../../data/depositChannels';
import * as XLSX from 'xlsx';

const INITIAL_MERCHANTS = Array.from({ length: 55 }).map((_, i) => ({
  id: `${i + 1}`,
  channel: DEPOSIT_CHANNELS[i % DEPOSIT_CHANNELS.length].name,
  name: `商户 ${i + 1}`,
  aggId: `AGG${10000 + i}`,
  thirdPartyId: `TP${20000 + i}`,
  wxSubId: `WX${30000 + i}`,
  aliSubId: `ALI${40000 + i}`,
  enabled: i % 3 !== 0,
  operator: '管理员',
  updatedAt: '2026-05-21 08:30:00',
}));

export default function MerchantManagement() {
  const [merchants, setMerchants] = useState(INITIAL_MERCHANTS);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchParams, setSearchParams] = useState({ channel: '', status: '', merchantName: '', aggId: '', thirdPartyId: '', updatedAtStart: '', updatedAtEnd: '' });
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [merchantToDelete, setMerchantToDelete] = useState<any>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [editingMerchant, setEditingMerchant] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = merchants.filter(m => 
    (!searchParams.channel || m.channel === searchParams.channel) &&
    (!searchParams.status || (searchParams.status === '启用' ? m.enabled : !m.enabled)) &&
    (!searchParams.merchantName || m.name.includes(searchParams.merchantName)) &&
    (!searchParams.aggId || m.aggId.includes(searchParams.aggId)) &&
    (!searchParams.thirdPartyId || m.thirdPartyId.includes(searchParams.thirdPartyId))
  );

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleStatus = (id: string) => {
    setMerchants(prev => prev.map(m => m.id === id ? { ...m, enabled: !m.enabled, updatedAt: new Date().toLocaleString() } : m));
  };

  const deleteMerchant = (merchant: any) => {
    setMerchantToDelete(merchant);
    setShowDeleteModal(true);
    setVerificationCode('');
    setCountdown(0);
  };

  const startCountdown = () => {
    setIsSendingCode(true);
    setCountdown(60);
    const timer = setInterval(() => {
        setCountdown(prev => {
            if (prev <= 1) {
                clearInterval(timer);
                setIsSendingCode(false);
                return 0;
            }
            return prev - 1;
        });
    }, 1000);
  };

  const handleDeleteConfirm = () => {
    if (verificationCode !== '123456') { // Mock validation
        alert('验证码错误');
        return;
    }
    setMerchants(prev => prev.filter(m => m.id !== merchantToDelete.id));
    setShowDeleteModal(false);
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Merchants");
    XLSX.writeFile(wb, "Merchants.xlsx");
  };

  const openModal = (merchant: any = null) => {
    setEditingMerchant(merchant);
    setForm(merchant ? { ...merchant } : { channel: '', name: '', aggId: '', thirdPartyId: '', wxSubId: '', aliSubId: '' });
    setError(null);
    setShowModal(true);
  };

  const [form, setForm] = useState({ channel: '', name: '', aggId: '', thirdPartyId: '', wxSubId: '', aliSubId: '' });

  const handleSave = () => {
    const missing = [];
    if (!form.channel) missing.push('所属押金通道');
    if (!form.name) missing.push('商户名称');
    if (!form.aggId) missing.push('聚合商户号');
    if (!form.thirdPartyId) missing.push('三方商户号');
    if (!form.wxSubId) missing.push('微信子商户号');

    if (missing.length > 0) {
        setError(`请填写以下必填项: ${missing.join(', ')}`);
        return;
    }
    setError(null);
    setMerchants(prev => editingMerchant ? prev.map(m => m.id === editingMerchant.id ? { ...m, ...form, updatedAt: new Date().toLocaleString() } : m) : [...prev, { ...form, id: Date.now().toString(), enabled: true, operator: '管理员', updatedAt: new Date().toLocaleString() }]);
    setShowModal(false);
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold text-gray-900">间连商户管理</h1>
        <div className="flex gap-3">
          <button onClick={exportExcel} className="flex items-center gap-2 bg-white text-gray-700 border border-gray-300 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 shadow-sm">
            <Download size={16} /> 导出
          </button>
          <button onClick={() => openModal()} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 shadow-sm">
            <Plus size={16} /> 新增间连商户
          </button>
        </div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {[
          { label: '押金通道', key: 'channel', type: 'select', options: DEPOSIT_CHANNELS.map(c => c.name) },
          { label: '商户状态', key: 'status', type: 'select', options: ['启用', '停用'] },
        ].map(field => (
          <div key={field.key} className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500">{field.label}</label>
            <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500" onChange={(e) => setSearchParams({...searchParams, [field.key]: e.target.value})}>
                <option value="">全部</option>
                {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        ))}
        <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500">更新时间范围</label>
            <DateRangePicker 
                startDate={searchParams.updatedAtStart} 
                endDate={searchParams.updatedAtEnd} 
                onChange={(start, end) => setSearchParams({...searchParams, updatedAtStart: start, updatedAtEnd: end})} 
            />
        </div>
        {[
          { label: '商户名称', key: 'merchantName', type: 'text' },
          { label: '聚合商户号', key: 'aggId', type: 'text' },
          { label: '三方商户号', key: 'thirdPartyId', type: 'text' },
        ].map(field => (
          <div key={field.key} className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500">{field.label}</label>
            <input type={field.type} placeholder={`请输入${field.label}`} className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500" onChange={(e) => setSearchParams({...searchParams, [field.key]: e.target.value})} />
          </div>
        ))}
        <div className="flex items-end gap-2 col-span-full justify-end">
            <button className="px-5 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">重置</button>
            <button className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">查询</button>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {['押金通道', '商户名称', '聚合商户号', '三方商户号', '微信子商户号', '支付宝子商户号', '操作人', '更新时间', '状态', '操作'].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginated.map(m => (
              <tr key={m.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm text-gray-700">{m.channel}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{m.name}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{m.aggId}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{m.thirdPartyId}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{m.wxSubId}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{m.aliSubId}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{m.operator}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{m.updatedAt}</td>
                <td className="px-6 py-4 text-sm">
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${m.enabled ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}`}>
                        {m.enabled ? '启用' : '停用'}
                    </div>
                </td>
                <td className="px-6 py-4 text-sm flex gap-3">
                  <button onClick={() => toggleStatus(m.id)} className="text-blue-600 hover:text-blue-800 font-medium text-xs">{m.enabled ? '停用' : '启用'}</button>
                  <button onClick={() => openModal(m)} className="text-gray-600 hover:text-gray-800"><Edit2 size={16} /></button>
                  <button onClick={() => deleteMerchant(m)} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-gray-500">共 {filtered.length} 条</div>
            <div className="flex items-center gap-2">
                <select value={pageSize} onChange={(e) => {setPageSize(Number(e.target.value)); setCurrentPage(1)}} className="border rounded p-1 text-sm">
                    {[10, 20, 50].map(s => <option key={s} value={s}>{s}条/页</option>)}
                </select>
                <button disabled={currentPage === 1} onClick={() => setCurrentPage(1)} className="p-1 border rounded hover:bg-gray-50">首页</button>
                <button disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} className="p-1 border rounded hover:bg-gray-50"><ChevronLeft size={16}/></button>
                <span className="text-sm">第 {currentPage} 页</span>
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)} className="p-1 border rounded hover:bg-gray-50"><ChevronRight size={16}/></button>
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(totalPages)} className="p-1 border rounded hover:bg-gray-50">尾页</button>
            </div>
        </div>
      </div>
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl">
                <h3 className="text-lg font-bold mb-6">{editingMerchant ? '编辑商户' : '新增间连商户'}</h3>
                {error && <div className="text-red-500 text-sm bg-red-50 p-3 rounded-lg mb-4">{error}</div>}
                <div className="space-y-4">
                    <div>
                        <label className="text-sm font-bold block mb-1">所属押金通道<span className="text-red-500">*</span></label>
                        <select className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none disabled:bg-gray-100 disabled:cursor-not-allowed" value={form.channel} onChange={e => setForm({...form, channel: e.target.value})} disabled={!!editingMerchant}>
                            <option value="">请选择押金通道</option>
                            {DEPOSIT_CHANNELS.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-sm font-bold block mb-1">商户名称<span className="text-red-500">*</span></label>
                        <input type="text" placeholder="请输入商户名称" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none" />
                    </div>
                    <div>
                        <label className="text-sm font-bold block mb-1">聚合商户号<span className="text-red-500">*</span></label>
                        <input type="text" placeholder="请输入聚合商户号" value={form.aggId} onChange={e => setForm({...form, aggId: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none" />
                    </div>
                    <div>
                        <label className="text-sm font-bold block mb-1">三方商户号<span className="text-red-500">*</span></label>
                        <input type="text" placeholder="请输入三方商户号" value={form.thirdPartyId} onChange={e => setForm({...form, thirdPartyId: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none" />
                    </div>
                    <div>
                        <label className="text-sm font-bold block mb-1">微信子商户号<span className="text-red-500">*</span></label>
                        <input type="text" placeholder="请输入微信子商户号" value={form.wxSubId} onChange={e => setForm({...form, wxSubId: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none" />
                    </div>
                    <div>
                        <label className="text-sm font-bold block mb-1">支付宝子商户号</label>
                        <input type="text" placeholder="请输入支付宝子商户号" value={form.aliSubId} onChange={e => setForm({...form, aliSubId: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none" />
                    </div>
                </div>
                <div className="flex justify-end gap-3 mt-8">
                    <button onClick={() => setShowModal(false)} className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50">取消</button>
                    <button onClick={handleSave} className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700">确认</button>
                </div>
            </div>
        </div>
      )}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl space-y-4">
                <h3 className="text-lg font-bold text-gray-900">确认删除</h3>
                <p className="text-sm text-gray-600">确定要删除商户 "{merchantToDelete?.name}" 吗？此操作不可逆。</p>
                <div className="bg-gray-50 p-3 rounded-lg flex justify-between items-center text-sm">
                    <span className="text-gray-500">手机号</span>
                    <span className="font-mono font-medium">138****8888</span>
                </div>
                <div className="flex gap-2">
                    <input type="text" placeholder="输入验证码" value={verificationCode} onChange={e => setVerificationCode(e.target.value)} className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none" />
                    <button onClick={startCountdown} disabled={isSendingCode || countdown > 0} className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-bold text-gray-700 disabled:opacity-50">
                        {isSendingCode ? `${countdown}s后发送` : '获取验证码'}
                    </button>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                    <button onClick={() => setShowDeleteModal(false)} className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50">取消</button>
                    <button onClick={handleDeleteConfirm} className="px-6 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700">确认删除</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
