import React, { useState } from 'react';
import { Search, RotateCcw, Download, Plus, X, Upload } from 'lucide-react';
import { DateRangePicker } from '../../components/DateRangePicker';
import MultiSelect from '../../components/ui/MultiSelect';
import { DEVICE_CATEGORY_MULTI_OPTIONS, getDeviceCategory } from '../../constants/deviceCategories';

interface BannerItem {
  id: string;
  name: string;
  app: string;
  position: string;
  region: string;
  provinces: string[];
  cities: string[];
  image: string;
  linkType: string;
  status: '上线' | '下线';
  createTime: string;
  onlineTime: string;
  offlineTime: string;
  sort: number;
  params: string;
  devices: string[];
}

const DEFAULT_BANNER: BannerItem = {
  id: '1',
  name: '银联活动报名',
  app: 'app',
  position: '首页顶部',
  region: '河南省',
  provinces: ['河南省'],
  cities: ['全部市'],
  image: 'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=150&auto=format&fit=crop&q=60',
  linkType: '外部链接',
  status: '上线',
  createTime: '2026-01-15 22:19:21',
  onlineTime: '2026-01-28 19:18:06',
  offlineTime: '2026-01-22 09:02:37',
  sort: 1,
  params: 'activeId=990',
  devices: ['碰一下云音箱', '华智融音响', '扫码王']
};

export default function BannerManagement() {
  // Store data locally (resets to default list of 1 on page refresh)
  const [dataList, setDataList] = useState<BannerItem[]>([DEFAULT_BANNER]);

  // Filters State
  const [filters, setFilters] = useState({
    name: '',
    position: '全部',
    app: '全部',
    status: '全部',
    createStart: '',
    createEnd: '',
    onlineStart: '',
    onlineEnd: ''
  });

  const [activeFilters, setActiveFilters] = useState({ ...filters });

  const positions = ['全部', '首页顶部', '活动专区'];
  const apps = ['全部', '小程序', 'web', 'app', '公众号'];
  const statuses = ['全部', '上线', '下线'];

  // Add Banner Modal Form State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<BannerItem | null>(null);

  const [formName, setFormName] = useState('');
  const [formApp, setFormApp] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formSort, setFormSort] = useState('');
  const [formLinkType, setFormLinkType] = useState('请选择');
  const [formParams, setFormParams] = useState('');
  const [formImage, setFormImage] = useState<string | null>(null);

  // Multi-select custom dropdown states
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);

  // Dropdown open states
  const [openProvinceDropdown, setOpenProvinceDropdown] = useState(false);
  const [openCityDropdown, setOpenCityDropdown] = useState(false);
  const [openDeviceDropdown, setOpenDeviceDropdown] = useState(false);

  // Pagination or visual helpers
  const [currentPage, setCurrentPage] = useState(1);

  // Delete Action confirmation helper
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  const provinceOptions = ['全部省和直辖市', '北京市', '上海市', '广东省', '浙江省', '江苏省', '河南省', '四川省'];
  const cityOptions = ['全部市', '郑州市', '洛阳市', '广州市', '深圳市', '成都市', '杭州市', '南京市'];
  const deviceOptions = [
    '全部',
    '华智融云音箱MDP810',
    '扫码王MP0003',
    '碰一下N7',
    '碰一下云音箱CS66',
    '华智融碰一下云音箱760',
    '碰一下云音箱Alihzrpyx',
    '18码牌18MP',
    '纯码牌MP001',
    '哆鑫宝碰码牌pmp',
  ];

  // 设备分类筛选：选中分类后，设备类型仅展示该分类下的设备（可选“全部”）
  const [deviceCategoryFilters, setDeviceCategoryFilters] = useState<string[]>(['全部']);
  const visibleDeviceOptions =
    deviceCategoryFilters.length === 0 || deviceCategoryFilters.includes('全部')
      ? deviceOptions
      : deviceOptions.filter(dev => dev === '全部' || deviceCategoryFilters.includes(getDeviceCategory(dev)));

  // Provincial toggle
  const handleToggleProvince = (prov: string) => {
    if (prov === '全部省和直辖市') {
      if (selectedProvinces.includes('全部省和直辖市')) {
        setSelectedProvinces([]);
      } else {
        setSelectedProvinces([...provinceOptions]);
      }
    } else {
      let next = [...selectedProvinces];
      if (next.includes(prov)) {
        next = next.filter(p => p !== prov && p !== '全部省和直辖市');
      } else {
        next.push(prov);
        if (next.length === provinceOptions.length - 1) {
          next.push('全部省和直辖市');
        }
      }
      setSelectedProvinces(next);
    }
  };

  // Municipal toggle
  const handleToggleCity = (ct: string) => {
    if (ct === '全部市') {
      if (selectedCities.includes('全部市')) {
        setSelectedCities([]);
      } else {
        setSelectedCities([...cityOptions]);
      }
    } else {
      let next = [...selectedCities];
      if (next.includes(ct)) {
        next = next.filter(c => c !== ct && c !== '全部市');
      } else {
        next.push(ct);
        if (next.length === cityOptions.length - 1) {
          next.push('全部市');
        }
      }
      setSelectedCities(next);
    }
  };

  // Device toggle
  const handleToggleDevice = (dev: string) => {
    if (dev === '全部') {
      if (selectedDevices.includes('全部')) {
        setSelectedDevices([]);
      } else {
        setSelectedDevices([...deviceOptions]);
      }
    } else {
      let next = [...selectedDevices];
      if (next.includes(dev)) {
        next = next.filter(d => d !== dev && d !== '全部');
      } else {
        next.push(dev);
        if (next.length === deviceOptions.length - 1) {
          next.push('全部');
        }
      }
      setSelectedDevices(next);
    }
  };

  // Handle Mock Image Upload/Selection
  const handleMockUpload = () => {
    const mockImages = [
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=60',
      'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=200&auto=format&fit=crop&q=60',
      'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=200&auto=format&fit=crop&q=60'
    ];
    const item = mockImages[Math.floor(Math.random() * mockImages.length)];
    setFormImage(item);
  };

  // Reset Filters
  const handleReset = () => {
    const initialFilters = {
      name: '',
      position: '全部',
      app: '全部',
      status: '全部',
      createStart: '',
      createEnd: '',
      onlineStart: '',
      onlineEnd: ''
    };
    setFilters(initialFilters);
    setActiveFilters(initialFilters);
  };

  // Apply Filter click
  const handleSearch = () => {
    setActiveFilters({ ...filters });
  };

  // Export to Excel/CSV function
  const handleExport = () => {
    const headers = ['banner名称', '应用端', '展示位置', '展示地区', '图片链接', '跳转类型', '状态', '创建时间', '上线时间', '下线时间', '排序', '相关设备'];
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + 
      [headers.join(',')].concat(
        filteredList.map(item => `"${item.name}","${item.app}","${item.position}","${item.region}","${item.image}","${item.linkType}","${item.status}","${item.createTime}","${item.onlineTime}","${item.offlineTime}",${item.sort},"${item.devices.join('; ')}"`)
      ).join('\n');
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Banner_List_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Toggle status with mutually exclusive label
  const toggleStatus = (id: string) => {
    setDataList(prev => prev.map(item => {
      if (item.id === id) {
        const nextStatus = item.status === '上线' ? '下线' : '上线';
        return {
          ...item,
          status: nextStatus,
          onlineTime: nextStatus === '上线' ? new Date().toISOString().replace('T', ' ').substring(0, 19) : item.onlineTime,
          offlineTime: nextStatus === '下线' ? new Date().toISOString().replace('T', ' ').substring(0, 19) : item.offlineTime
        };
      }
      return item;
    }));
  };

  // Delete flow Trigger
  const triggerDelete = (id: string) => {
    setItemToDelete(id);
    setShowDeleteConfirm(true);
  };

  // On Confirm Delete
  const confirmDelete = () => {
    if (itemToDelete) {
      setDataList(prev => prev.filter(item => item.id !== itemToDelete));
      setShowDeleteConfirm(false);
      setItemToDelete(null);
    }
  };

  // Edit Trigger (pre-populates standard form)
  const triggerEdit = (item: BannerItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormApp(item.app);
    setFormPosition(item.position);
    setFormSort(item.sort.toString());
    setFormLinkType(item.linkType);
    setFormParams(item.params);
    setFormImage(item.image);
    setSelectedProvinces(item.provinces);
    setSelectedCities(item.cities);
    setSelectedDevices(item.devices);
    setShowAddModal(true);
  };

  // Open clean addition Dialog/Modal
  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormApp('小程序');
    setFormPosition('首页顶部');
    setFormSort('1');
    setFormLinkType('请选择');
    setFormParams('');
    setFormImage(null);
    setSelectedProvinces(['全部省和直辖市']);
    setSelectedCities(['全部市']);
    setSelectedDevices(['全部']);
    setShowAddModal(true);
  };

  // Confirm and Save Added or Edited item
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formName.trim()) {
      alert('请输入banner名称');
      return;
    }
    if (!formApp) {
      alert('请选择应用端');
      return;
    }
    if (!formPosition) {
      alert('请选择展示位置');
      return;
    }
    if (!formSort || isNaN(parseInt(formSort))) {
      alert('请输入有效的优先级正整数');
      return;
    }
    if (formLinkType === '请选择') {
      alert('请选择跳转类型');
      return;
    }
    if (!formImage) {
      alert('请上传或选取banner图');
      return;
    }
    if (selectedDevices.length === 0) {
      alert('请选择至少一个产品名称');
      return;
    }

    const currentFormattedTime = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const activeProvinces = selectedProvinces.filter(p => p !== '全部省和直辖市');
    const displayRegion = activeProvinces.length > 0 ? activeProvinces.join(', ') : '全国';

    if (editingItem) {
      // Edit mode
      setDataList(prev => prev.map(item => {
        if (item.id === editingItem.id) {
          return {
            ...item,
            name: formName,
            app: formApp,
            position: formPosition,
            sort: parseInt(formSort),
            linkType: formLinkType,
            params: formParams,
            image: formImage || '',
            provinces: selectedProvinces,
            cities: selectedCities,
            region: displayRegion,
            devices: selectedDevices.filter(d => d !== '全部')
          };
        }
        return item;
      }));
    } else {
      // Add mode
      const newItem: BannerItem = {
        id: (Math.random() * 10000).toFixed(0),
        name: formName,
        app: formApp,
        position: formPosition,
        region: displayRegion,
        provinces: selectedProvinces,
        cities: selectedCities,
        image: formImage || '',
        linkType: formLinkType,
        status: '上线',
        createTime: currentFormattedTime,
        onlineTime: currentFormattedTime,
        offlineTime: '-',
        sort: parseInt(formSort),
        params: formParams,
        devices: selectedDevices.filter(d => d !== '全部')
      };
      setDataList(prev => [newItem, ...prev]);
    }

    setShowAddModal(false);
  };

  // Filter computation
  const filteredList = dataList.filter(item => {
    // fuzzy search match name
    if (activeFilters.name && !item.name.toLowerCase().includes(activeFilters.name.toLowerCase())) {
      return false;
    }
    // exact match position
    if (activeFilters.position !== '全部' && item.position !== activeFilters.position) {
      return false;
    }
    // exact match app
    if (activeFilters.app !== '全部' && item.app !== activeFilters.app) {
      return false;
    }
    // exact match status
    if (activeFilters.status !== '全部' && item.status !== activeFilters.status) {
      return false;
    }
    // Create Time range check
    if (activeFilters.createStart && item.createTime < activeFilters.createStart) {
      return false;
    }
    if (activeFilters.createEnd && item.createTime > activeFilters.createEnd) {
      return false;
    }
    // Online Time range check
    if (activeFilters.onlineStart && item.onlineTime < activeFilters.onlineStart) {
      return false;
    }
    if (activeFilters.onlineEnd && item.onlineTime > activeFilters.onlineEnd) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">banner管理</h1>
        <p className="text-gray-500 text-xs mt-1">管理内容投放到应用及各终端的 Banner 图，设置优先级和生效地区范围。</p>
      </div>
      
      {/* Search Area card resembling MD3 styled panel */}
      <div className="bg-white p-6 rounded-[28px] border border-gray-100 shadow-sm mb-6 transition-all">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Banner名称：</label>
            <input 
              type="text" 
              placeholder="请输入" 
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white"
              value={filters.name}
              onChange={(e) => setFilters({...filters, name: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">展示位置：</label>
            <select 
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white cursor-pointer"
              value={filters.position}
              onChange={(e) => setFilters({...filters, position: e.target.value})}
            >
              {positions.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">应用端：</label>
            <select 
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white cursor-pointer"
              value={filters.app}
              onChange={(e) => setFilters({...filters, app: e.target.value})}
            >
              {apps.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">状态：</label>
            <select 
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white cursor-pointer"
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
            >
              {statuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* Date fields row using identical custom picker */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">创建时间：</label>
            <DateRangePicker 
              start={filters.createStart}
              end={filters.createEnd}
              onChange={(start, end) => setFilters({...filters, createStart: start, createEnd: end})}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">上线时间：</label>
            <DateRangePicker 
              start={filters.onlineStart}
              end={filters.onlineEnd}
              onChange={(start, end) => setFilters({...filters, onlineStart: start, onlineEnd: end})}
            />
          </div>
        </div>
        
        {/* Actions Button Bar */}
        <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-gray-100">
          <button 
            onClick={handleSearch}
            className="bg-primary-600 text-white font-bold text-sm px-6 py-3 rounded-full flex items-center gap-2 hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Search size={16} /> 筛选
          </button>
          <button 
            onClick={handleReset}
            className="border border-gray-300 text-gray-700 bg-white font-bold text-sm px-6 py-3 rounded-full flex items-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <RotateCcw size={16} /> 重置
          </button>
          <button 
            onClick={handleExport}
            className="md:ml-auto bg-blue-500 text-white font-bold text-sm px-6 py-3 rounded-full flex items-center gap-2 hover:bg-blue-600 transition-colors shadow-sm"
          >
            <Download size={16} /> 导出
          </button>
        </div>
      </div>

      {/* Launcher Button to Open custom Add Dialog */}
      <button 
        onClick={handleOpenAddModal}
        className="bg-primary-600 text-white font-bold text-sm px-6 py-3.5 rounded-2xl flex items-center gap-2 mb-6 hover:bg-primary-700 transition-colors shadow-sm cursor-pointer"
      >
        <Plus size={18} /> 添加banner
      </button>

      {/* Main Table area resembling Material Design 3 surface card */}
      <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-gray-600 font-semibold text-xs border-b border-gray-100">
              <tr>
                <th className="p-4 pl-6 text-[11px] uppercase tracking-wider">banner名称</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">应用端</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">展示位置</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">展示地区</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">图片预览</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">跳转类型</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">状态</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">创建时间</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">上线时间</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">下线时间</th>
                <th className="p-4 text-[11px] uppercase tracking-wider">排序</th>
                <th className="p-4 pr-6 text-right text-[11px] uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="text-gray-700 text-sm divide-y divide-gray-50 font-normal">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={12} className="p-12 text-center text-gray-400">
                    <p className="text-base font-medium mb-1">暂无对应数据</p>
                    <p className="text-xs">您可以调整筛选条件后重试</p>
                  </td>
                </tr>
              ) : (
                filteredList.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/55 transition-colors">
                    <td className="p-4 pl-6 font-bold text-gray-900">{item.name}</td>
                    <td className="p-4">
                      <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-full font-medium">
                        {item.app}
                      </span>
                    </td>
                    <td className="p-4 text-gray-600">{item.position}</td>
                    <td className="p-4 text-xs font-medium text-gray-500 max-w-[120px] truncate" title={item.region}>
                      {item.region}
                    </td>
                    <td className="p-4">
                      <img 
                        src={item.image} 
                        alt="banner preview" 
                        referrerPolicy="no-referrer"
                        className="w-20 h-10 object-cover rounded-lg border border-gray-200 bg-gray-50 hover:scale-105 transition-transform" 
                      />
                    </td>
                    <td className="p-4">
                      <span className="bg-blue-50 text-blue-600 text-xs px-2.5 py-1 rounded-full font-semibold">
                        {item.linkType}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-bold ${
                        item.status === '上线' ? 'bg-green-50 text-green-600' : 'bg-rose-50 text-rose-500'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${item.status === '上线' ? 'bg-green-500' : 'bg-rose-400'}`} />
                        {item.status}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-gray-500 whitespace-nowrap">{item.createTime}</td>
                    <td className="p-4 text-xs text-gray-500 whitespace-nowrap">{item.onlineTime}</td>
                    <td className="p-4 text-xs text-gray-500 whitespace-nowrap">{item.offlineTime}</td>
                    <td className="p-4 font-bold text-gray-900">{item.sort}</td>
                    <td className="p-4 pr-6 text-right whitespace-nowrap text-xs font-semibold space-x-3">
                      <span 
                        onClick={() => triggerEdit(item)}
                        className="text-primary-600 hover:text-primary-700 cursor-pointer"
                      >
                        编辑
                      </span>
                      <span 
                        onClick={() => triggerDelete(item.id)}
                        className="text-red-600 hover:text-red-700 cursor-pointer font-bold"
                      >
                        删除
                      </span>
                      <span 
                        onClick={() => toggleStatus(item.id)}
                        className="text-orange-500 hover:text-orange-600 cursor-pointer font-bold"
                      >
                        {item.status === '上线' ? '下线' : '上线'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination bar similar to image pagination */}
        <div className="bg-slate-50/50 p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <span>{`1-${filteredList.length} 共 ${filteredList.length} 条`}</span>
          <div className="flex items-center gap-2">
            <button className="border border-gray-200 bg-white px-2.5 py-1.5 rounded hover:bg-gray-100 disabled:opacity-50" disabled>
              &lt;
            </button>
            <span className="bg-primary-600 text-white font-bold px-2.5 py-1.5 rounded">1</span>
            <button className="border border-gray-200 bg-white px-2.5 py-1.5 rounded hover:bg-gray-100 disabled:opacity-50" disabled>
              &gt;
            </button>
            <select className="border border-gray-200 bg-white px-2 py-1 rounded ml-1">
              <option>10 条/页</option>
            </select>
          </div>
        </div>
      </div>

      {/* ==================== ADD / EDIT BANNER MODAL (MD3 COMPLIANT) ==================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all overflow-y-auto">
          <div className="bg-white rounded-[32px] w-full max-w-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100 bg-slate-50">
              <span className="text-lg font-bold text-gray-900">{editingItem ? '编辑' : '新增'}</span>
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-200/50 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleSaveForm} className="p-8 space-y-5 max-h-[72vh] overflow-y-auto custom-scrollbar">
              
              {/* Banner Name input */}
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1.5">
                  <span className="text-red-500 mr-1">*</span>banner名称：
                </label>
                <input 
                  type="text" 
                  placeholder="请输入"
                  required
                  className="w-full bg-slate-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>

              {/* App Selector and Position dropdowns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1.5">
                    <span className="text-red-500 mr-1">*</span>应用端：
                  </label>
                  <select 
                    className="w-full bg-slate-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white cursor-pointer"
                    value={formApp}
                    onChange={(e) => setFormApp(e.target.value)}
                  >
                    <option value="小程序">小程序</option>
                    <option value="web">web</option>
                    <option value="app">app</option>
                    <option value="公众号">公众号</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1.5">
                    <span className="text-red-500 mr-1">*</span>展示位置：
                  </label>
                  <select 
                    className="w-full bg-slate-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white cursor-pointer"
                    value={formPosition}
                    onChange={(e) => setFormPosition(e.target.value)}
                  >
                    <option value="首页顶部">首页顶部</option>
                    <option value="活动专区">活动专区</option>
                  </select>
                </div>
              </div>

              {/* Priority / Sort Level */}
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  <span className="text-red-500 mr-1">*</span>优先级：
                </label>
                <input 
                  type="number" 
                  min="1"
                  placeholder="请输入"
                  required
                  className="w-full bg-slate-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white"
                  value={formSort}
                  onChange={(e) => setFormSort(e.target.value)}
                />
                <span className="text-xs text-gray-400 mt-1 block">输入正整数，数值越小，越靠前展示</span>
              </div>

              {/* Link Type Select */}
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1.5">
                  <span className="text-red-500 mr-1">*</span>跳转类型：
                </label>
                <select 
                  className="w-full bg-slate-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white cursor-pointer"
                  value={formLinkType}
                  onChange={(e) => setFormLinkType(e.target.value)}
                >
                  <option value="请选择">请选择</option>
                  <option value="无链接">无链接</option>
                  <option value="外部链接">外部链接</option>
                  <option value="内部链接">内部链接</option>
                </select>
              </div>

              {/* Banner Upload Box with Preview */}
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">
                  <span className="text-red-500 mr-1">*</span>banner图：
                </label>
                <div className="flex items-start gap-4">
                  {formImage ? (
                    <div className="relative group w-32 h-20 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center shrink-0">
                      <img src={formImage} alt="Form preview" className="w-full h-full object-cover" />
                      <button 
                        type="button"
                        onClick={() => setFormImage(null)}
                        className="absolute inset-0 bg-black/40 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} /> <span className="text-[10px] ml-1">清除</span>
                      </button>
                    </div>
                  ) : (
                    <div 
                      onClick={handleMockUpload}
                      className="w-32 h-20 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100/60 cursor-pointer transition-all shrink-0"
                    >
                      <Plus className="text-gray-400 mb-1" size={20} />
                      <span className="text-xs text-gray-500 font-medium">上传</span>
                    </div>
                  )}
                  <div className="text-xs text-gray-400 mt-2">
                    <p className="font-medium text-gray-600 mb-1">仅限上传一张，支持png，jpg格式，图片最大为10m</p>
                    <p>提示：点击虚线框可立即读取备选素材进行模拟上传。</p>
                  </div>
                </div>
              </div>

              {/* Parameter Configuration */}
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  携带参数配置：
                </label>
                <input 
                  type="text" 
                  placeholder="请输入"
                  className="w-full bg-slate-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white"
                  value={formParams}
                  onChange={(e) => setFormParams(e.target.value)}
                />
                <span className="text-xs text-gray-400 mt-1 block">参数以英文 “,” 隔开，例如：key1,key2</span>
              </div>

              {/* Display Area Range selects with province and city options */}
              <div className="bg-slate-50 p-5 rounded-[24px] space-y-4">
                <span className="block text-sm font-bold text-gray-800">展示地区选择：</span>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Province Dropdown */}
                  <div className="relative">
                    <label className="block text-xs font-bold text-gray-600 mb-1">省：</label>
                    <div 
                      onClick={() => {
                        setOpenProvinceDropdown(!openProvinceDropdown);
                        setOpenCityDropdown(false);
                        setOpenDeviceDropdown(false);
                      }}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none cursor-pointer flex items-center justify-between min-h-[40px]"
                    >
                      <span className="text-gray-800 truncate max-w-[180px]">
                        {selectedProvinces.length === 0 ? '请选择' : selectedProvinces.join(', ')}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">▼</span>
                    </div>
                    {openProvinceDropdown && (
                      <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl z-20 max-h-48 overflow-y-auto p-3 space-y-1.5 animate-in fade-in duration-75">
                        {provinceOptions.map(p => {
                          const isChecked = selectedProvinces.includes(p);
                          return (
                            <label key={p} className="flex items-center gap-2 px-2 py-1 hover:bg-slate-50 rounded-lg cursor-pointer text-xs text-gray-700">
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleProvince(p)}
                                className="rounded text-primary-600 accent-primary-600"
                              />
                              {p}
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* City Dropdown */}
                  <div className="relative">
                    <label className="block text-xs font-bold text-gray-600 mb-1">市：</label>
                    <div 
                      onClick={() => {
                        setOpenCityDropdown(!openCityDropdown);
                        setOpenProvinceDropdown(false);
                        setOpenDeviceDropdown(false);
                      }}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none cursor-pointer flex items-center justify-between min-h-[40px]"
                    >
                      <span className="text-gray-800 truncate max-w-[180px]">
                        {selectedCities.length === 0 ? '请选择' : selectedCities.join(', ')}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">▼</span>
                    </div>
                    {openCityDropdown && (
                      <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl z-20 max-h-48 overflow-y-auto p-3 space-y-1.5 animate-in fade-in duration-75">
                        {cityOptions.map(c => {
                          const isChecked = selectedCities.includes(c);
                          return (
                            <label key={c} className="flex items-center gap-2 px-2 py-1 hover:bg-slate-50 rounded-lg cursor-pointer text-xs text-gray-700">
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleCity(c)}
                                className="rounded text-primary-600 accent-primary-600"
                              />
                              {c}
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 设备分类（可选“全部”，选定后设备类型仅展示该分类下的设备） */}
              <div className="relative bg-slate-50 p-5 rounded-[24px]">
                <label className="block text-sm font-bold text-gray-800 mb-1.5">设备分类：</label>
                <MultiSelect
                  options={DEVICE_CATEGORY_MULTI_OPTIONS}
                  value={deviceCategoryFilters}
                  onChange={(vals) => {
                    setDeviceCategoryFilters(vals);
                    if (vals.includes('全部') || vals.length === 0) return;
                    setSelectedDevices(prev => prev.filter(d => d === '全部' || vals.includes(getDeviceCategory(d))));
                  }}
                  placeholder="全部"
                />
              </div>

              {/* Supported Devices (Required Multi-select input) */}
              <div className="relative bg-slate-50 p-5 rounded-[24px]">
                <label className="block text-sm font-bold text-gray-800 mb-1.5">
                  <span className="text-red-500 mr-1">*</span>产品名称：
                </label>
                <div 
                  onClick={() => {
                    setOpenDeviceDropdown(!openDeviceDropdown);
                    setOpenProvinceDropdown(false);
                    setOpenCityDropdown(false);
                  }}
                  className="bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs outline-none cursor-pointer flex items-center justify-between min-h-[44px]"
                >
                  <span className="text-gray-800 font-medium truncate max-w-[400px]">
                    {selectedDevices.length === 0 ? '全选或请选择' : selectedDevices.join(', ')}
                  </span>
                  <span className="text-[10px] text-gray-400 font-mono">▼</span>
                </div>
                {openDeviceDropdown && (
                  <div className="absolute left-5 right-5 mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl z-20 p-4 space-y-2 animate-in fade-in duration-75 max-h-48 overflow-y-auto">
                    {visibleDeviceOptions.map(dev => {
                      const isChecked = selectedDevices.includes(dev);
                      return (
                        <label key={dev} className="flex items-center gap-2 px-2 py-1 hover:bg-slate-50 rounded-lg cursor-pointer text-xs text-gray-700">
                          <input 
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleDevice(dev)}
                            className="rounded text-primary-600 accent-primary-600"
                          />
                          {dev}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

            </form>

            {/* Modal Footer Controls */}
            <div className="flex items-center justify-end gap-3 px-8 py-5 bg-slate-50 border-t border-gray-100">
              <button 
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-full text-xs font-bold hover:bg-gray-100 transition-colors"
              >
                关闭
              </button>
              <button 
                type="button"
                onClick={handleSaveForm}
                className="px-6 py-2.5 bg-primary-600 text-white rounded-full text-xs font-bold hover:bg-primary-700 transition-colors shadow-sm"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DELETE SECONDARY CONFIRMATION DIALOG ==================== */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-[100] p-4 animate-in fade-in duration-100">
          <div className="bg-white rounded-[28px] max-w-sm w-full p-6 shadow-2xl border border-gray-50 text-center animate-in zoom-in-95 duration-150">
            <h3 className="text-base font-bold text-gray-900 mb-2">提示</h3>
            <p className="text-sm text-gray-500 mb-6">确定要删除该banner吗？</p>
            <div className="flex items-center justify-center gap-3">
              <button 
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-full text-xs font-bold hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button 
                onClick={confirmDelete}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-full text-xs font-bold hover:bg-red-700 transition-colors shadow-sm"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
