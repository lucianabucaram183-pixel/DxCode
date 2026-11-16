import React from 'react';
import { useLocation } from 'react-router-dom';

export default function Placeholder() {
  const location = useLocation();
  
  // Convert path to title
  const getTitle = (path: string) => {
    const map: Record<string, string> = {
      '/merchant': '商户管理',
      '/audit/batch-review-records': '批量审核表',
      '/report': '报表统计',
      '/channel': '通道管理',
      '/risk': '风控管理',
      '/system': '系统管理',
      '/qr-code': '聚合码管理',
      '/qr-code/provider-auth': '服务商认证二维码',
      '/qr-code/batch-empty-code': '批量生成空码',
      '/qr-code/batch-export': '批量导出二维码',
      '/qr-code/merchant-qr': '生成商户二维码',
      '/team': '团队管理',
      '/customer': '客户管理',
      '/finance': '财务管理',
      '/school': '商学院',
      '/value-added': '增值服务',
      '/ads': '广告管理',
    };
    return map[path] || '页面开发中';
  };

  const title = getTitle(location.pathname);

  return (
    <div className="bg-white rounded-lg shadow-sm p-8 border border-gray-100 min-h-[600px] flex flex-col items-center justify-center text-center">
      <div className="w-24 h-24 bg-primary-50 text-primary-500 rounded-full flex items-center justify-center mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
      </div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">{title}</h1>
      <p className="text-gray-500 max-w-md">
        该模块的二级菜单和相关页面功能正在开发中，后续将陆续补充完善。
      </p>
    </div>
  );
}
