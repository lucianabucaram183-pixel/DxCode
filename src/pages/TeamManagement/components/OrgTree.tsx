import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Organization, TeamMember } from '../../../store/useOrgStore';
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
  /** 当前登录用户的组织归属；存在时组织树仅展示该用户所属集团及其下级 */
  currentUserOrg?: { orgId?: string; orgName?: string; orgLevel?: string } | null;
  /** 成员数据：用于在集团/运营中心下生成「业务员」虚拟分支并统计直属人数 */
  members?: TeamMember[];
}

type OrgScope =
  | { mode: 'all' }
  /** 集团：根节点为所属集团，展示整个集团并默认展开集团 */
  | { mode: 'group'; group: string }
  /** 运营中心：根=上级集团，仅展示该运营中心及其下级，默认展开集团（运营中心本身折叠） */
  | { mode: 'operationCenter'; group: string; ocId: string; ocName: string }
  /** 分公司：根=上级集团，展示上级集团/运营中心/该分公司，默认展开至分公司（业务员在右侧成员列表） */
  | { mode: 'branch'; branchId: string };

/** 根据当前用户组织归属，计算组织树展示范围 */
function getUserScope(
  currentUserOrg: OrgTreeProps['currentUserOrg'],
  organizations: Organization[]
): OrgScope {
  if (!currentUserOrg?.orgId) return { mode: 'all' };

  // 分公司：仅展示该分公司及其吸收的团队
  if (currentUserOrg.orgLevel === '分公司') {
    const branch = organizations.find((o) => o.id === currentUserOrg.orgId);
    if (branch) return { mode: 'branch', branchId: branch.id };
    return { mode: 'all' };
  }

  // 运营中心：归属到上级集团，仅展示该运营中心及其下级
  if (currentUserOrg.orgLevel === '运营中心') {
    const oc = organizations.find((o) => o.id === currentUserOrg.orgId);
    if (oc) return { mode: 'operationCenter', group: oc.parentGroup, ocId: oc.id, ocName: oc.orgName };
    return { mode: 'all' };
  }

  // 集团：归属到其所在的集团
  let groupName: string | null = null;
  if (currentUserOrg.orgLevel === '集团' && currentUserOrg.orgName) {
    groupName = currentUserOrg.orgName;
  } else {
    const userOrg = organizations.find((o) => o.id === currentUserOrg.orgId);
    groupName = userOrg?.parentGroup || currentUserOrg.orgName || null;
  }
  return groupName ? { mode: 'group', group: groupName } : { mode: 'all' };
}

function buildScopedTree(
  orgs: Organization[],
  scope: OrgScope,
  members: TeamMember[] = []
) {
  const roots: TreeNodeData[] = [];
  const childrenMap = new Map<string, TreeNodeData[]>();
  const nodeMap = new Map<string, TreeNodeData>();
  const parentMap = new Map<string, string>();

  // 确定可见组织集合
  let visible: Organization[];
  if (scope.mode === 'all') {
    visible = orgs;
  } else if (scope.mode === 'group') {
    visible = orgs.filter((o) => o.parentGroup === scope.group || o.orgName === scope.group);
  } else if (scope.mode === 'operationCenter') {
    visible = orgs.filter(
      (o) =>
        o.orgName === scope.group || // 上级集团
        o.id === scope.ocId || // 该运营中心
        (o.orgLevel === '分公司' && o.parentCenter === scope.ocName) // 该运营中心下的分公司
    );
  } else {
    const branch = orgs.find((o) => o.id === scope.branchId);
    if (!branch) {
      visible = orgs;
    } else {
      const oc = orgs.find((o) => o.orgLevel === '运营中心' && o.orgName === branch.parentCenter);
      const groupName = oc?.parentGroup || branch.parentGroup;
      visible = orgs.filter(
        (o) =>
          o.orgName === groupName || // 上级集团
          o.id === oc?.id || // 上级运营中心
          o.id === branch.id // 该分公司（业务员为个人，在右侧成员列表展示）
      );
    }
  }

  const allNodes: TreeNodeData[] = visible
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

  // 根节点统一为集团（各归属模式下可见集合中仅含对应集团）
  allNodes.filter((n) => n.orgLevel === '集团').forEach((n) => roots.push(n));

  // 建立层级关系（集团 → 运营中心 → 分公司；业务员为个人，不作为树节点）
  visible.forEach((o) => {
    const node = nodeMap.get(o.id);
    if (!node) return;
    let parentName: string | undefined;
    let parentLevel: TreeNodeData['orgLevel'] | undefined;
    if (o.orgLevel === '运营中心') {
      parentName = o.parentGroup;
      parentLevel = '集团';
    } else if (o.orgLevel === '分公司') {
      parentName = o.parentCenter;
      parentLevel = '运营中心';
    }
    if (!parentName || !parentLevel) return;
    const parent = allNodes.find((n) => n.orgLevel === parentLevel && n.orgName === parentName);
    if (parent) {
      if (!childrenMap.has(parent.id)) childrenMap.set(parent.id, []);
      childrenMap.get(parent.id)!.push(node);
      parentMap.set(node.id, parent.id);
    }
  });

  allNodes.forEach((n) => {
    n.hasChildren = (childrenMap.get(n.id)?.length || 0) > 0;
  });

  // 业务员虚拟分支：集团 / 运营中心下直属的业务员（个人）以「业务员」分支挂载
  allNodes
    .filter((n) => n.orgLevel === '集团' || n.orgLevel === '运营中心')
    .forEach((n) => {
      const directSalespeople = members.filter((m) => m.orgId === n.id && m.role === '业务员');
      const salesNode: TreeNodeData = {
        id: `sales-${n.id}`,
        orgName: '业务员',
        orgCode: `${n.orgCode}-S`,
        orgLevel: '业务员',
        memberCount: directSalespeople.length,
        hasChildren: false,
      };
      nodeMap.set(salesNode.id, salesNode);
      if (!childrenMap.has(n.id)) childrenMap.set(n.id, []);
      childrenMap.get(n.id)!.push(salesNode);
      parentMap.set(salesNode.id, n.id);
      n.hasChildren = true;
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
  currentUserOrg,
  members = [],
}) => {
  const [treeRoots, setTreeRoots] = useState<TreeNodeData[]>([]);
  const [childrenMap, setChildrenMap] = useState<Map<string, TreeNodeData[]>>(new Map());
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [loadedKeys, setLoadedKeys] = useState<Set<string>>(new Set());
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(new Set());
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  const fullTreeRef = useRef<{
    roots: TreeNodeData[];
    childrenMap: Map<string, TreeNodeData[]>;
    nodeMap: Map<string, TreeNodeData>;
    parentMap: Map<string, string>;
  } | null>(null);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onExpandedChangeRef = useRef(onExpandedChange);
  onExpandedChangeRef.current = onExpandedChange;

  useEffect(() => {
    const scope = getUserScope(currentUserOrg, organizations);
    const scopedTree = buildScopedTree(organizations, scope, members);
    fullTreeRef.current = scopedTree;

    setInitialLoading(true);
    const timer = setTimeout(() => {
      setTreeRoots(scopedTree.roots);
      setInitialLoading(false);

      if (scopedTree.roots.length > 0) {
        const first = scopedTree.roots[0];
        let selectedNode = first;
        let selectedPath: TreeNodeData[] = [first];

        // 归属过滤时：默认展开根节点及其归属链上的自身节点（展示下一级），更深层级保持折叠但数据可用
        if (scope.mode !== 'all') {
          const expandIds = scopedTree.roots.map((r) => r.id);
          if (scope.mode === 'operationCenter') {
            expandIds.push(scope.ocId);
            const ocNode = scopedTree.nodeMap.get(scope.ocId);
            if (ocNode) {
              selectedNode = ocNode;
              selectedPath = [first, ocNode];
            }
          } else if (scope.mode === 'branch') {
            const branchOrg = organizations.find((o) => o.id === scope.branchId);
            const ocOrg = organizations.find(
              (o) => o.orgLevel === '运营中心' && o.orgName === branchOrg?.parentCenter
            );
            if (ocOrg) expandIds.push(ocOrg.id);
            expandIds.push(scope.branchId);
            const ocNode = ocOrg ? scopedTree.nodeMap.get(ocOrg.id) : undefined;
            const branchNode = scopedTree.nodeMap.get(scope.branchId);
            const chain: TreeNodeData[] = [];
            if (ocNode) chain.push(ocNode);
            if (branchNode) {
              chain.push(branchNode);
              selectedNode = branchNode;
              selectedPath = [first, ...chain];
            }
          }
          const initialExpanded = new Set<string>(expandIds);
          setExpandedKeys(initialExpanded);
          onExpandedChangeRef.current?.(initialExpanded);

          const nextChildrenMap = new Map<string, TreeNodeData[]>();
          expandIds.forEach((id) => {
            nextChildrenMap.set(id, scopedTree.childrenMap.get(id) || []);
          });
          setChildrenMap(nextChildrenMap);
          setLoadedKeys((prev) => {
            const next = new Set(prev);
            expandIds.forEach((id) => next.add(id));
            return next;
          });
        }

        setSelectedKey(selectedNode.id);
        onSelectRef.current?.(selectedNode, selectedPath);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [organizations, currentUserOrg, members]);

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

  const contextValue = useMemo<OrgTreeContextValue>(
    () => ({
      expandedKeys,
      loadedKeys,
      loadingKeys,
      selectedKey,
      childrenMap,
      onToggle: handleToggle,
      onSelect: handleSelect,
    }),
    [expandedKeys, loadedKeys, loadingKeys, selectedKey, childrenMap, handleToggle, handleSelect]
  );

  return (
    <div className="flex flex-col h-full">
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