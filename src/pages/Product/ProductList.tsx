import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProductStore, Product } from '../../store/useProductStore';
import { Plus, Edit, Trash2, ExternalLink, QrCode, Image as ImageIcon, Package } from 'lucide-react';

export default function ProductList() {
  const navigate = useNavigate();
  const { products, deleteProduct } = useProductStore();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  const handleDeleteClick = (product: Product) => {
    setProductToDelete(product);
    setDeleteReason('');
    setDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (productToDelete && deleteReason.trim()) {
      deleteProduct(productToDelete.id);
      setDeleteModalOpen(false);
      setProductToDelete(null);
      // In a real app, we would send the reason to the backend for approval
      alert('删除审批已提交！');
    } else {
      alert('请填写删除原因');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            产品配置
          </h1>
          <p className="text-gray-500 mt-1">管理金融产品信息、优势及推广海报</p>
        </div>
        <button
          onClick={() => navigate('/value-added/products/add')}
          className="flex items-center px-4 py-2 bg-primary-500 text-white rounded-full hover:bg-primary-600 transition-colors"
        >
          <Plus size={18} className="mr-1" />
          添加产品
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <div key={product.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col h-full">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 bg-primary-100 text-primary-500 rounded-xl flex items-center justify-center">
                <Package size={24} />
              </div>
              <div className="flex space-x-2 text-gray-500">
                <button 
                  onClick={() => navigate(`/value-added/products/edit/${product.id}`)}
                  className="flex items-center hover:text-primary-500 transition-colors text-sm"
                >
                  <span className="mr-1">编辑</span>
                  <Edit size={16} />
                </button>
              </div>
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-2">{product.name}</h3>
            <p className="text-gray-500 text-sm mb-6 flex-grow">{product.description}</p>

            <div className="mb-6">
              <p className="text-xs text-gray-400 mb-2">产品优势</p>
              <div className="flex flex-wrap gap-2">
                {product.advantages.map((adv, idx) => (
                  <span key={idx} className="px-3 py-1 bg-primary-50 text-primary-600 text-xs rounded-full">
                    {adv}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center">
                <ExternalLink size={16} className="mr-1" />
                <span>有链接</span>
              </div>
              <div className="flex items-center">
                <QrCode size={16} className="mr-1" />
                <span>有二维码</span>
              </div>
              <div className="flex items-center">
                <ImageIcon size={16} className="mr-1" />
                <span>{product.posters.length}张海报</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Delete Approval Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">提交删除审批</h3>
            <p className="text-sm text-gray-500 mb-4">
              您正在申请删除产品 <span className="font-semibold text-gray-900">{productToDelete?.name}</span>，请填写删除原因以供审批。
            </p>
            <textarea
              className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none resize-none h-24 mb-4"
              placeholder="请输入删除原因..."
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
            ></textarea>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 rounded-lg transition-colors"
              >
                提交审批
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
