import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useProductStore, Product } from '../../store/useProductStore';
import { ArrowLeft, Save, Plus, X, Upload } from 'lucide-react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

export default function ProductForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { products, addProduct, updateProduct } = useProductStore();
  
  const isEdit = !!id;
  
  const [formData, setFormData] = useState<Omit<Product, 'id'>>({
    name: '',
    type: 'loan',
    description: '',
    advantages: [''],
    link: '',
    qrCode: '',
    posters: [''],
    operationProcess: ''
  });

  useEffect(() => {
    if (isEdit && id) {
      const product = products.find(p => p.id === id);
      if (product) {
        setFormData({
          name: product.name,
          type: product.type,
          description: product.description,
          advantages: product.advantages.length > 0 ? product.advantages : [''],
          link: product.link || '',
          qrCode: product.qrCode || '',
          posters: product.posters.length > 0 ? product.posters : [''],
          operationProcess: product.operationProcess || ''
        });
      }
    }
  }, [id, isEdit, products]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAdvantageChange = (index: number, value: string) => {
    const newAdvantages = [...formData.advantages];
    newAdvantages[index] = value;
    setFormData(prev => ({ ...prev, advantages: newAdvantages }));
  };

  const addAdvantage = () => {
    setFormData(prev => ({ ...prev, advantages: [...prev.advantages, ''] }));
  };

  const removeAdvantage = (index: number) => {
    const newAdvantages = formData.advantages.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, advantages: newAdvantages.length ? newAdvantages : [''] }));
  };

  const handlePosterChange = (index: number, value: string) => {
    const newPosters = [...formData.posters];
    newPosters[index] = value;
    setFormData(prev => ({ ...prev, posters: newPosters }));
  };

  const addPoster = () => {
    if (formData.posters.length < 5) {
      setFormData(prev => ({ ...prev, posters: [...prev.posters, ''] }));
    }
  };

  const removePoster = (index: number) => {
    const newPosters = formData.posters.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, posters: newPosters.length ? newPosters : [''] }));
  };

  const handleFileUpload = (index: number, type: 'poster' | 'qrCode') => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        // Simulate upload by creating a local object URL
        const url = URL.createObjectURL(file);
        if (type === 'poster') {
          handlePosterChange(index, url);
        } else {
          setFormData(prev => ({ ...prev, qrCode: url }));
        }
      }
    };
    input.click();
  };

  const handleQuillChange = (content: string) => {
    setFormData(prev => ({ ...prev, operationProcess: content }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Filter out empty advantages and posters
    const cleanedData = {
      ...formData,
      advantages: formData.advantages.filter(a => a.trim() !== ''),
      posters: formData.posters.filter(p => p.trim() !== '')
    };

    if (isEdit && id) {
      updateProduct(id, cleanedData);
    } else {
      addProduct(cleanedData);
    }
    
    navigate('/value-added/products');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex justify-between items-center">
        <button
          onClick={() => navigate('/value-added/products')}
          className="flex items-center text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft size={20} className="mr-2" />
          返回列表
        </button>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? '编辑产品' : '添加产品'}
        </h1>
        <button
          onClick={handleSubmit}
          className="flex items-center px-6 py-2 bg-primary-500 text-white rounded-full hover:bg-primary-600 transition-colors font-medium"
        >
          <Save size={18} className="mr-2" />
          保存产品
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Basic Info */}
        <div className="lg:col-span-1 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-6 pb-4 border-b border-gray-100">基本信息</h2>
          
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                产品名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors"
                placeholder="请输入产品名称"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                产品类型 <span className="text-red-500">*</span>
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors bg-white"
                required
              >
                <option value="loan">贷款</option>
                <option value="credit_card">信用卡</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                产品介绍 <span className="text-red-500">*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors resize-none"
                placeholder="请输入产品详细介绍"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                产品链接 (可选)
              </label>
              <input
                type="url"
                name="link"
                value={formData.link}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors"
                placeholder="https://"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                二维码图片 (可选)
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  name="qrCode"
                  value={formData.qrCode}
                  onChange={handleChange}
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors"
                  placeholder="请上传二维码图片"
                />
                <button 
                  type="button" 
                  onClick={() => handleFileUpload(0, 'qrCode')}
                  className="flex items-center px-4 py-2 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors whitespace-nowrap"
                >
                  <Upload size={16} className="mr-1" />
                  上传
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Advantages & Posters */}
        <div className="lg:col-span-2 space-y-6">
          {/* Advantages */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">产品优势</h2>
              <button
                type="button"
                onClick={addAdvantage}
                className="flex items-center text-sm text-primary-500 hover:text-primary-600 font-medium"
              >
                <Plus size={16} className="mr-1" />
                添加优势
              </button>
            </div>
            
            <div className="space-y-3">
              {formData.advantages.map((adv, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <input
                    type="text"
                    value={adv}
                    onChange={(e) => handleAdvantageChange(index, e.target.value)}
                    className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors"
                    placeholder={`优势 ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeAdvantage(index)}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Posters */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">产品海报 (最多5张, 4:3)</h2>
              <button
                type="button"
                onClick={addPoster}
                disabled={formData.posters.length >= 5}
                className={`flex items-center text-sm font-medium ${
                  formData.posters.length >= 5 
                    ? 'text-gray-400 cursor-not-allowed' 
                    : 'text-primary-500 hover:text-primary-600'
                }`}
              >
                <Plus size={16} className="mr-1" />
                添加海报
              </button>
            </div>
            
            <div className="space-y-3">
              {formData.posters.map((poster, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <input
                    type="text"
                    value={poster}
                    onChange={(e) => handlePosterChange(index, e.target.value)}
                    className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors"
                    placeholder="请上传海报图片"
                  />
                  <button 
                    type="button" 
                    onClick={() => handleFileUpload(index, 'poster')}
                    className="flex items-center px-4 py-2.5 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors whitespace-nowrap"
                  >
                    <Upload size={16} className="mr-1" />
                    上传
                  </button>
                  <button
                    type="button"
                    onClick={() => removePoster(index)}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Operation Process */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-6 pb-4 border-b border-gray-100">操作流程</h2>
            <div className="h-64 mb-12">
              <ReactQuill 
                theme="snow" 
                value={formData.operationProcess} 
                onChange={handleQuillChange}
                className="h-full"
                modules={{
                  toolbar: [
                    [{ 'header': [1, 2, 3, false] }],
                    ['bold', 'italic', 'underline', 'strike'],
                    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                    ['link', 'image'],
                    ['clean']
                  ]
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
