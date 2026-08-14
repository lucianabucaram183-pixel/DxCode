import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Search } from 'lucide-react';
import { Organization } from '../../../store/useOrgStore';
import OrgTreeNode, {
  TreeNodeData,
  OrgTreeContext,
  OrgTreeContextValue,
} from './OrgTreeNode';

interface OrgTreeProps {
  organizations: Organization[];
  onSelect?: (node: TreeNodeData, path: TreeNodeData[]) => void;
  controlledKey?: string | null;
  controlledExpandedKeys?: Set<string>;
  onExpandedChange?: (keys: Set<string>) => void;
}

function buildFullTree(orgs: Organization[]) {
  const roots: TreeNodeData[] = [];
  const childrenMap = new Map<string, TreeNodeData[]>();
  const nodeMap = new Map<string, TreeNodeData>();
  const parentMap = new Map<string, string>();

  const allNodes: TreeNodeData[] = orgs
    .filter((o) => o.orgLevel === '集团' || o.orgLevel === '运营中心' || o.orgLevel === '分公司')
    .map((o) => ({
      id: o.id,
      orgName: o.orgName,
      orgCode: o.orgCode,
      orgLevel: o.orgLevel as '集团' | '运营中心' | '分公司',
      memberCount: o.merchantCount || 0,
      hasChildren: false,
    }));

  allNodes.forEach((n) => nodeMap.set(n.id, n));

  allNodes.filter((n) => n.orgLevel === '集团').forEach((n) => roots.push(n));

  orgs
    .filter((o) => o.orgLevel === '运营中心')
    .forEach((o) => {
      const parent = allNodes.find((n) => n.orgLevel === '集团' && n.orgName === o.parentGroup);
      if (parent) {
        const child = nodeMap.get(o.id)!;
        if (!childrenMap.has(parent.id)) childrenMap.set(parent.id, []);
        childrenMap.get(parent.id)!.push(child);
        parentMap.set(child.id, parent.id);
      }
    });

  orgs
    .filter((o) => o.orgLevel === '分公司')
    .forEach((o) => {
      const parent = allNodes.find((n) => n.orgLevel === '运营中心' && n.orgName === o.parentCenter);
      if (parent) {
        const child = nodeMap.get(o.id)!;
        if (!childrenMap.has(parent.id)) childrenMap.set(parent.id, []);
        childrenMap.get(parent.id)!.push(child);
        parentMap.set(child.id, parent.id);
      }
    });

  allNodes.forEach((n) => {
    n.hasChildren = (childrenMap.get(n.id)?.length || 0) > 0;
  });

  return { roots, childrenMap, nodeMap, parentMap };
}

function findPath(
  nodeId: string,
  nodeMap: Map<string, TreeNodeData>,
  parentMap: Map<string, string>
): TreeNodeData[] {
  const path: TreeNodeData[] = [];
  let currentId: string | undefined = nodeId;
  while (currentId) {
    const node = nodeMap.get(currentId);
    if (node) path.unshift(node);
    currentId = parentMap.get(currentId);
  }
  return path;
}

const OrgTree: React.FC<OrgTreeProps> = ({
  organizations,
  onSelect,
  controlledKey,
  controlledExpandedKeys,
  onExpandedChange,
}) => {
  const [treeRoots, setTreeRoots] = useState<TreeNodeData[]>([]);
  const [childrenMap, setChildrenMap] = useState<Map<string, TreeNodeData[]>>(new Map());
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [loadedKeys, setLoadedKeys] = useState<Set<string>>(new Set());
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(new Set());
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState('');
  const [matchedKeys, setMatchedKeys] = useState<Set<string> | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  const fullTreeRef = useRef<{
    roots: TreeNodeData[];
    childrenMap: Map<string, TreeNodeData[]>;
    nodeMap: Map<string, TreeNodeData>;
    parentMap: Map<string, string>;
  } | null>(null);

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onExpandedChangeRef = useRef(onExpandedChange);
  onExpandedChangeRef.current = onExpandedChange;

  useEffect(() => {
    const fullTree = buildFullTree(organizations);
    fullTreeRef.current = fullTree;

    setInitialLoading(true);
    const timer = setTimeout(() => {
      setTreeRoots(fullTree.roots);
      setInitialLoading(false);

      if (fullTree.roots.length > 0) {
        const first = fullTree.roots[0];
        setSelectedKey(first.id);
        onSelectRef.current?.(first, [first]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [organizations]);

  useEffect(() => {
    if (controlledKey !== undefined) {
      setSelectedKey(controlledKey);
    }
  }, [controlledKey]);

  const loadedKeysRef = useRef(loadedKeys);
  loadedKeysRef.current = loadedKeys;
  const loadChildrenRef = useRef<((nodeId: string) => Promise<void>) | null>(null);

  useEffect(() => {
    if (!controlledExpandedKeys) return;
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      let changed = false;
      controlledExpandedKeys.forEach((id) => {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
    controlledExpandedKeys.forEach((id) => {
      if (!loadedKeysRef.current.has(id)) {
        loadChildrenRef.current?.(id);
      }
    });
  }, [controlledExpandedKeys]);

  const loadChildren = useCallback(
    async (nodeId: string) => {
      if (loadedKeys.has(nodeId)) return;

      setLoadingKeys((prev) => new Set(prev).add(nodeId));

      await new Promise((resolve) => setTimeout(resolve, 300));

      const children = fullTreeRef.current?.childrenMap.get(nodeId) || [];

      setChildrenMap((prev) => {
        const next = new Map(prev);
        next.set(nodeId, children);
        return next;
      });
      setLoadedKeys((prev) => new Set(prev).add(nodeId));
      setLoadingKeys((prev) => {
        const next = new Set(prev);
        next.delete(nodeId);
        return next;
      });
    },
    [loadedKeys]
  );
  loadChildrenRef.current = loadChildren;

  const handleToggle = useCallback(
    (node: TreeNodeData) => {
      if (!node.hasChildren) return;

      if (expandedKeys.has(node.id)) {
        const next = new Set(expandedKeys);
        next.delete(node.id);
        setExpandedKeys(next);
        onExpandedChangeRef.current?.(next);
      } else {
        const next = new Set(expandedKeys);
        next.add(node.id);
        setExpandedKeys(next);
        onExpandedChangeRef.current?.(next);
        if (!loadedKeys.has(node.id)) {
          loadChildren(node.id);
        }
      }
    },
    [expandedKeys, loadedKeys, loadChildren]
  );

  const handleSelect = useCallback(
    (node: TreeNodeData) => {
      setSelectedKey(node.id);
      const fullTree = fullTreeRef.current;
      if (fullTree) {
        const path = findPath(node.id, fullTree.nodeMap, fullTree.parentMap);
        onSelectRef.current?.(node, path);
      }
    },
    []
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchValue(value);

      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }

      searchTimerRef.current = setTimeout(() => {
        const trimmed = value.trim();

        if (!trimmed) {
          setMatchedKeys(null);
          return;
        }

        const keyword = trimmed.toLowerCase();
        const fullTree = fullTreeRef.current;
        if (!fullTree) return;

        const matched = new Set<string>();
        const expandIds = new Set<string>();

        const searchInNodes = (nodes: TreeNodeData[], ancestors: string[]) => {
          nodes.forEach((node) => {
            const isMatch =
              node.orgName.toLowerCase().includes(keyword) ||
              node.orgCode.toLowerCase().includes(keyword);
            const children = fullTree.childrenMap.get(node.id) || [];

            if (isMatch) {
              matched.add(node.id);
              ancestors.forEach((id) => {
                matched.add(id);
                expandIds.add(id);
              });
            }

            if (children.length > 0) {
              searchInNodes(children, [...ancestors, node.id]);
            }
          });
        };

        searchInNodes(fullTree.roots, []);

        setMatchedKeys(matched);
        setExpandedKeys(expandIds);
        onExpandedChangeRef.current?.(expandIds);

        expandIds.forEach((id) => {
          if (!loadedKeys.has(id)) {
            loadChildren(id);
          }
        });
      }, 300);
    },
    [loadedKeys, loadChildren]
  );

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const contextValue = useMemo<OrgTreeContextValue>(
    () => ({
      expandedKeys,
      loadedKeys,
      loadingKeys,
      selectedKey,
      searchValue,
      matchedKeys,
      childrenMap,
      onToggle: handleToggle,
      onSelect: handleSelect,
    }),
    [
      expandedKeys,
      loadedKeys,
      loadingKeys,
      selectedKey,
      searchValue,
      matchedKeys,
      childrenMap,
      handleToggle,
      handleSelect,
    ]
  );

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 pt-3 pb-2 font-semibold text-sm text-gray-800 shrink-0">
        组织架构
      </div>

      <div className="px-3 pb-2 shrink-0">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜索团队/账号"
            value={searchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full h-8 pl-8 pr-7 text-sm border border-gray-200 rounded-md outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 bg-white"
          />
          {searchValue && (
            <button
              onClick={() => handleSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {initialLoading ? (
          <div className="text-center py-6">
            <span className="inline-block w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
            <div className="mt-2 text-xs text-gray-400">加载中...</div>
          </div>
        ) : (
          <OrgTreeContext.Provider value={contextValue}>
            {treeRoots.map((node) => (
              <OrgTreeNode key={node.id} node={node} level={0} />
            ))}
          </OrgTreeContext.Provider>
        )}
      </div>
    </div>
  );
};

export default OrgTree;