import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Search,
  Check,
  X,
  Building2,
  Network,
  Store,
} from 'lucide-react';

export interface TeamTreeNode {
  id: string;
  name: string;
  level: '集团' | '运营中心' | '分公司';
  children?: TeamTreeNode[];
}

interface ZhongyuanTeamTreeSelectProps {
  treeData: TeamTreeNode[];
  value: string[];
  onChange: (newValue: string[]) => void;
  placeholder?: string;
}

export default function ZhongyuanTeamTreeSelect({
  treeData,
  value,
  onChange,
  placeholder = '请选择所属团队',
}: ZhongyuanTeamTreeSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  // 初始化默认展开第一层（集团）
  useEffect(() => {
    if (treeData && treeData.length > 0) {
      setExpandedKeys(new Set(treeData.map((g) => g.id)));
    }
  }, [treeData]);

  // 点击外部自动关闭
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // 展开/折叠节点
  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // 递归收集节点及其所有子节点的 name
  const getAllDescendantNames = (node: TeamTreeNode): string[] => {
    const names = [node.name];
    if (node.children) {
      node.children.forEach((child) => {
        names.push(...getAllDescendantNames(child));
      });
    }
    return names;
  };

  // 切换单个节点勾选状态（同时智能支持子节点批量级联勾选）
  const toggleNodeSelection = (node: TeamTreeNode, e: React.MouseEvent) => {
    e.stopPropagation();
    const isSelected = value.includes(node.name);

    if (isSelected) {
      // 取消勾选自身
      onChange(value.filter((v) => v !== node.name));
    } else {
      // 勾选自身
      onChange([...value, node.name]);
    }
  };

  // 快捷全选该节点及其所有子组织
  const toggleBranchSelection = (node: TeamTreeNode, e: React.MouseEvent) => {
    e.stopPropagation();
    const branchNames = getAllDescendantNames(node);
    const isAllBranchSelected = branchNames.every((n) => value.includes(n));

    if (isAllBranchSelected) {
      // 全部移除
      onChange(value.filter((v) => !branchNames.includes(v)));
    } else {
      // 全部补充
      const toAdd = branchNames.filter((n) => !value.includes(n));
      onChange([...value, ...toAdd]);
    }
  };

  // 关键词过滤树状结构
  const filteredTree = useMemo(() => {
    if (!searchQuery.trim()) return treeData;
    const q = searchQuery.trim().toLowerCase();

    const filterNode = (node: TeamTreeNode): TeamTreeNode | null => {
      const matchesSelf = node.name.toLowerCase().includes(q) || node.level.toLowerCase().includes(q);
      const filteredChildren = node.children
        ? (node.children.map(filterNode).filter(Boolean) as TeamTreeNode[])
        : [];

      if (matchesSelf || filteredChildren.length > 0) {
        return {
          ...node,
          children: filteredChildren.length > 0 ? filteredChildren : node.children,
        };
      }
      return null;
    };

    return treeData.map(filterNode).filter(Boolean) as TeamTreeNode[];
  }, [treeData, searchQuery]);

  // 当搜索有内容时，自动展开所有节点
  useEffect(() => {
    if (searchQuery.trim()) {
      const allIds = new Set<string>();
      const collectIds = (nodes: TeamTreeNode[]) => {
        nodes.forEach((n) => {
          allIds.add(n.id);
          if (n.children) collectIds(n.children);
        });
      };
      collectIds(filteredTree);
      setExpandedKeys(allIds);
    }
  }, [searchQuery, filteredTree]);

  // 获取级别图标与徽章颜色
  const getLevelBadge = (level: TeamTreeNode['level']) => {
    switch (level) {
      case '集团':
        return (
          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            集团
          </span>
        );
      case '运营中心':
        return (
          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
            运营中心
          </span>
        );
      case '分公司':
        return (
          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            分公司
          </span>
        );
      default:
        return null;
    }
  };

  const getLevelIcon = (level: TeamTreeNode['level']) => {
    switch (level) {
      case '集团':
        return <Building2 size={13} className="text-indigo-500 shrink-0" />;
      case '运营中心':
        return <Network size={13} className="text-sky-500 shrink-0" />;
      case '分公司':
        return <Store size={13} className="text-emerald-500 shrink-0" />;
      default:
        return null;
    }
  };

  // 递归渲染树节点
  const renderTreeNode = (node: TeamTreeNode, depth: number = 0) => {
    const isExpanded = expandedKeys.has(node.id);
    const hasChildren = node.children && node.children.length > 0;
    const isChecked = value.includes(node.name);

    // 检查该分支下是否全部选中
    const branchNames = hasChildren ? getAllDescendantNames(node) : [node.name];
    const isBranchAllChecked = hasChildren && branchNames.every((n) => value.includes(n));
    const isBranchPartialChecked =
      hasChildren && !isBranchAllChecked && branchNames.some((n) => value.includes(n));

    return (
      <div key={node.id} className="select-none text-xs">
        <div
          className={`flex items-center justify-between py-1.5 px-2 rounded-xl transition-colors cursor-pointer ${
            isChecked
              ? 'bg-primary-50/70 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-semibold'
              : 'hover:bg-slate-100/80 dark:hover:bg-zinc-800/60 text-slate-700 dark:text-zinc-200'
          }`}
          style={{ paddingLeft: `${depth * 18 + 8}px` }}
          onClick={(e) => toggleNodeSelection(node, e)}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1 pr-2">
            {/* 展开/收起切换箭头 */}
            {hasChildren ? (
              <button
                type="button"
                onClick={(e) => toggleExpand(node.id, e)}
                className="w-4 h-4 rounded flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-700 cursor-pointer shrink-0 transition-transform"
              >
                {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
            ) : (
              <span className="w-4 h-4 shrink-0" />
            )}

            {/* 复选框 */}
            <div
              className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                isChecked
                  ? 'bg-primary-500 border-primary-500 text-white'
                  : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
              }`}
            >
              {isChecked && <Check size={10} strokeWidth={3} />}
            </div>

            {/* 图标与级别 */}
            {getLevelIcon(node.level)}
            <span className="truncate font-medium">{node.name}</span>
            {getLevelBadge(node.level)}
          </div>

          {/* 针对有子项的节点，显示整层全选捷径 */}
          {hasChildren && (
            <button
              type="button"
              onClick={(e) => toggleBranchSelection(node, e)}
              className="text-[10px] text-primary-600 dark:text-primary-400 hover:underline px-1.5 py-0.5 rounded hover:bg-primary-100/50 dark:hover:bg-primary-950/50 cursor-pointer shrink-0"
              title="一键选中/取消该分支所有下级机构"
            >
              {isBranchAllChecked ? '全选已选' : isBranchPartialChecked ? '补全分支' : '选此分支'}
            </button>
          )}
        </div>

        {/* 子节点列表 */}
        {hasChildren && isExpanded && (
          <div className="space-y-0.5 mt-0.5">
            {node.children!.map((child) => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* 触发按钮 */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-left flex items-center justify-between hover:border-primary-500 transition-colors cursor-pointer outline-none focus:ring-2 focus:ring-primary-500/20"
      >
        <span className="truncate text-slate-700 dark:text-zinc-300">
          {value.length === 0
            ? placeholder
            : `已选 ${value.length} 个团队 (${value.slice(0, 2).join('、')}${
                value.length > 2 ? '等' : ''
              })`}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-1">
          {value.length > 0 && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange([]);
              }}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-0.5 rounded hover:bg-slate-200 dark:hover:bg-zinc-700 cursor-pointer"
            >
              <X size={12} />
            </span>
          )}
          <ChevronDown
            size={14}
            className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {/* 下拉浮层 (树形结构展示 + 搜索) */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1.5 w-full min-w-[320px] max-w-[420px] z-50 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 flex flex-col max-h-[380px]">
          {/* 搜索输入框 */}
          <div className="p-2.5 border-b border-slate-100 dark:border-zinc-800">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索集团、运营中心或分公司..."
                className="w-full pl-8 pr-7 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 outline-none focus:ring-1 focus:ring-primary-500 transition-all"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* 树主体列表 */}
          <div className="p-2 overflow-y-auto flex-1 space-y-0.5">
            {filteredTree.length === 0 ? (
              <div className="py-8 text-center text-slate-400 dark:text-zinc-500 text-xs">
                未搜索到相关团队机构
              </div>
            ) : (
              filteredTree.map((groupNode) => renderTreeNode(groupNode, 0))
            )}
          </div>

          {/* 底部状态与操作栏 */}
          <div className="p-2.5 bg-slate-50/70 dark:bg-zinc-800/50 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-zinc-400">
              已选{' '}
              <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">
                {value.length}
              </strong>{' '}
              项
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChange([])}
                className="px-2.5 py-1 rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-200/60 dark:hover:bg-zinc-700 cursor-pointer font-medium"
              >
                清空
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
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
