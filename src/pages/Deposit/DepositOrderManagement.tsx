import React from 'react';

export default function DepositOrderManagement() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">押金订单管理</h1>
      <div className="mb-4">筛选条件...</div>
      <table className="w-full border text-sm">
        <thead className="bg-gray-50 border-b">
            <tr>
                <th className="p-3 text-left">押金订单号</th>
                <th className="p-3 text-left">真商信息</th>
                <th className="p-3 text-left">押金金额</th>
                <th className="p-3 text-left">支付状态</th>
                <th className="p-3 text-left">操作</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td className="p-3">ORD123456789</td>
                <td className="p-3">商户A/微信</td>
                <td className="p-3">200.00</td>
                <td className="p-3 text-green-600">支付成功</td>
                <td className="p-3"><button className="text-primary-600">退款</button></td>
            </tr>
        </tbody>
      </table>
    </div>
  );
}
