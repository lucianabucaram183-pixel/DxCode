import React, { useContext, createContext } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';

export interface TreeNodeData {
  id: string;
  orgName: string;
  orgCode: string;
  orgLevel: '集团' | '运营中心' | '分公司';
  memberCount: number;
  hasChildren: boolean;
}

export interface OrgTreeContextValue {
  expandedKeys: Set<string>;
  loadedKeys: Set<string>;
  loadingKeys: Set<string>;
  selectedKey: string | null;
  searchValue: string;
  matchedKeys: Set<string> | null;
  childrenMap: Map<string, TreeNodeData[]>;
  onToggle: (node: TreeNodeData) => void;
  onSelect: (node: TreeNodeData) => void;
}

export const OrgTreeContext = createContext<OrgTreeContextValue | null>(null);

const levelColors: Record<string, string> = {
  集团: '#ef4444',
  运营中心: '#f97316',
  分公司: '#3b82f6',
};

const highlightText = (text: string, keyword: string) => {
  if (!keyword) return text;
  const idx = text.toLowerCase().indexOf(keyword.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-blue-500 font-medium">{text.slice(idx, idx + keyword.length)}</span>
      {text.slice(idx + keyword.length)}
    </>
  );
};

interface OrgTreeNodeProps {
  node: TreeNodeData;
  level: number;
}

const OrgTreeNode: React.FC<OrgTreeNodeProps> = ({ node, level }) => {
  const ctx = useContext(OrgTreeContext);
  if (!ctx) return null;

  const {
    expandedKeys,
    loadedKeys,
    loadingKeys,
    selectedKey,
    searchValue,
    matchedKeys,
    childrenMap,
    onToggle,
    onSelect,
  } = ctx;

  if (matchedKeys && !matchedKeys.has(node.id)) return null;

  const isExpanded = expandedKeys.has(node.id);
  const isLoading = loadingKeys.has(node.id);
  const isSelected = selectedKey === node.id;
  const hasLoaded = loadedKeys.has(node.id);
  const children = childrenMap.get(node.id) || [];

  return (
    <div>
      <div
        className="flex items-center h-8 pr-2 cursor-pointer transition-colors duration-150"
        style={{
          paddingLeft: 8 + level * 16,
          backgroundColor: isSelected ? '#e6f7ff' : 'transparent',
          borderLeft: isSelected ? '2px solid #1890ff' : '2px solid transparent',
        }}
        onClick={() => onSelect(node)}
        onMouseEnter={(e) => {
          if (!isSelected) e.currentTarget.style.backgroundColor = '#f5f5f5';
        }}
        onMouseLeave={(e) => {
          if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
        }}
      >
        <span
          className="inline-flex justify-center items-center shrink-0"
          style={{ width: 16 }}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(node);
          }}
        >
          {node.hasChildren ? (
            isLoading ? (
              <span className="w-3 h-3 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
            ) : isExpanded ? (
              <ChevronDown size={12} className="text-gray-400" />
            ) : (
              <ChevronRight size={12} className="text-gray-400" />
            )
          ) : null}
        </span>

        <span
          className="rounded-full mr-1.5 shrink-0"
          style={{
            width: 6,
            height: 6,
            backgroundColor: levelColors[node.orgLevel] || '#999',
          }}
        />

        <span className="text-[13px] overflow-hidden text-ellipsis whitespace-nowrap flex-1">
          {highlightText(node.orgName, searchValue)}
        </span>

        <span className="text-xs text-gray-400 ml-1 shrink-0">
          {node.memberCount}
        </span>
      </div>

      {isExpanded &&
        hasLoaded &&
        children.map((child) => (
          <OrgTreeNode key={child.id} node={child} level={level + 1} />
        ))}
    </div>
  );
};

export default OrgTreeNode;