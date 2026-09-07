import React, { useState } from 'react';

export default function PollingRuleConfig() {
  return (
    <div className="flex gap-6 min-h-[calc(100vh-140px)]">
      <div className="w-64 border rounded p-4">通道树...</div>
      <div className="flex-1 space-y-6">
        <div className="h-48 border rounded p-4">所选通道下已启用的间连商户只读列表</div>
        <div className="flex-1 border rounded p-4">
          <h3 className="font-bold mb-4">轮询规则配置区域</h3>
          <div className="space-y-4">
            <label className="block"><input type="radio" name="rule" className="mr-2" /> 按时间轮询</label>
            <label className="block"><input type="radio" name="rule" className="mr-2" /> 按笔数轮询</label>
          </div>
        </div>
      </div>
    </div>
  );
}
