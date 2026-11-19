import { create } from 'zustand';
import { MOCK_MONITOR_MERCHANTS } from '../data/gtgyMonitorData';
import {
  AddRiskMerchantPayload,
  GuyueRiskMerchantItem,
  GuyueRiskTier,
} from '../types/guyueRiskMerchant';
import { useGuyueRiskRecordStore } from './useGuyueRiskRecordStore';

// 初始提取谷雨数据监控中贷记卡占比 >= 50%（预警线、处置线、红线以上）的商户数据
function createInitialRiskMerchants(): GuyueRiskMerchantItem[] {
  const eligible = MOCK_MONITOR_MERCHANTS.filter((m) => m.creditRatio >= 50.0);

  return eligible.map((m, idx) => {
    const ratio = m.creditRatio;
    let riskTier: GuyueRiskTier = 'warning';
    let riskStatus: '处置中' | '受限' | '待恢复' = '待恢复';

    if (ratio >= 60.0) {
      riskTier = 'exceeded';
      riskStatus = '处置中';
    } else if (ratio >= 55.0) {
      riskTier = 'high_risk';
      riskStatus = '受限';
    } else {
      riskTier = 'warning';
      riskStatus = '待恢复';
    }

    const day = 10 + (idx % 8);
    const hour = 9 + (idx % 9);
    const minute = 15 + (idx % 40);

    return {
      id: m.id || `risk_${idx + 1}`,
      merchantName: m.merchantName,
      operatingName: m.operatingName,
      aggregateMerchantNo: m.aggregateMerchantNo,
      thirdPartyMerchantNo: m.thirdPartyMerchantNo || `TP892348${String(20000 + idx)}`,
      merchantNature: m.merchantNature as '企业' | '个体户' | '个人',
      salespersonName: m.salespersonName || '张明远',
      branchCompany: m.branchCompany || '河南分公司',
      operationCenter: m.operationCenter || '华中运营中心',
      groupName: m.groupName || '中原商贸集团',
      totalAmount: m.totalAmount,
      creditAmount: m.creditAmount,
      creditRatio: m.creditRatio,
      marginToRedLine: m.marginToRedLine,
      riskTier,
      riskStatus,
      actionTaken:
        m.actionTaken ||
        (ratio >= 60.0
          ? '限制贷记卡收款，保留借记卡与余额'
          : ratio >= 55.0
          ? '转人工复核'
          : '后台与展业端提示业务员关注，防范超限'),
      dilutionNeeded: m.dilutionNeeded || 0,
      disposalTriggerTime: `2026-11-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`,
      source: '系统自动判定',
    };
  });
}

interface GuyueRiskMerchantState {
  merchants: GuyueRiskMerchantItem[];
  addMerchant: (payload: AddRiskMerchantPayload) => void;
  releaseSingleMerchant: (id: string, reason: string, operator: string) => void;
  releaseBatchMerchants: (ids: string[], reason: string, operator: string) => void;
  resetToInitial: () => void;
}

const STORAGE_KEY = 'dxcl_guyue_risk_merchants_v1';

function loadStoredMerchants(): GuyueRiskMerchantItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to load risk merchants from localStorage', err);
  }
  return createInitialRiskMerchants();
}

function saveStoredMerchants(data: GuyueRiskMerchantItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to save risk merchants to localStorage', err);
  }
}

export const useGuyueRiskMerchantStore = create<GuyueRiskMerchantState>((set) => ({
  merchants: loadStoredMerchants(),

  addMerchant: (payload) =>
    set((state) => {
      const now = new Date();
      const nowStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      const ratio = payload.creditRatio;
      let riskTier: GuyueRiskTier = 'warning';
      if (ratio >= 60.0) riskTier = 'exceeded';
      else if (ratio >= 55.0) riskTier = 'high_risk';
      else riskTier = 'warning';

      const marginToRedLine = Number((60.0 - ratio).toFixed(2));
      const dilutionNeeded =
        ratio > 60.0
          ? Math.round((payload.creditAmount - payload.totalAmount * 0.6) / 0.6)
          : 0;

      const newItem: GuyueRiskMerchantItem = {
        id: `manual_risk_${Date.now()}`,
        merchantName: payload.merchantName,
        operatingName: payload.operatingName,
        aggregateMerchantNo: payload.aggregateMerchantNo,
        thirdPartyMerchantNo: payload.thirdPartyMerchantNo || `TP892348${Math.floor(10000 + Math.random() * 90000)}`,
        merchantNature: payload.merchantNature,
        salespersonName: payload.salespersonName,
        branchCompany: payload.branchCompany,
        operationCenter: payload.operationCenter,
        groupName: payload.groupName,
        totalAmount: payload.totalAmount,
        creditAmount: payload.creditAmount,
        creditRatio: payload.creditRatio,
        marginToRedLine,
        riskTier,
        riskStatus: payload.riskStatus,
        actionTaken: payload.actionTaken,
        dilutionNeeded,
        disposalTriggerTime: nowStr,
        source: '手动添加',
        remark: payload.remark,
      };

      // 联动写入全量风控审计流水
      useGuyueRiskRecordStore.getState().addRecord({
        merchantId: newItem.id,
        merchantName: newItem.merchantName,
        operatingName: newItem.operatingName,
        aggregateMerchantNo: newItem.aggregateMerchantNo,
        thirdPartyMerchantNo: newItem.thirdPartyMerchantNo,
        merchantNature: newItem.merchantNature,
        salespersonName: newItem.salespersonName,
        branchCompany: newItem.branchCompany,
        operationCenter: newItem.operationCenter,
        groupName: newItem.groupName,
        category: '人工手动风控',
        subType: '手动纳管商户',
        beforeStatus: '正常在保',
        afterStatus: newItem.riskStatus,
        riskTier: newItem.riskTier,
        totalAmountSnapshot: newItem.totalAmount,
        creditAmountSnapshot: newItem.creditAmount,
        creditRatioSnapshot: newItem.creditRatio,
        triggeredThreshold: newItem.creditRatio >= 60 ? 60 : newItem.creditRatio >= 55 ? 55 : 50,
        actionTaken: newItem.actionTaken,
        reason: payload.remark || '风控人员手工录入纳管商户并指定风控处置策略',
        basisCategory: '外部协查纳管',
        operator: 'admin',
        operatorRole: '风控合规专员',
        createdAt: nowStr,
      });

      const updated = [newItem, ...state.merchants];
      saveStoredMerchants(updated);
      return { merchants: updated };
    }),

  releaseSingleMerchant: (id, reason, operator) =>
    set((state) => {
      const now = new Date();
      const nowStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      let releasedMerchant: GuyueRiskMerchantItem | null = null;
      const updated = state.merchants.map((m) => {
        if (m.id === id) {
          releasedMerchant = m;
          return {
            ...m,
            riskStatus: '已解除' as const,
            riskTier: 'released' as const,
            releaseTime: nowStr,
            releaseOperator: operator,
            releaseReason: reason,
          };
        }
        return m;
      });

      if (releasedMerchant) {
        const m: GuyueRiskMerchantItem = releasedMerchant;
        useGuyueRiskRecordStore.getState().addRecord({
          merchantId: m.id,
          merchantName: m.merchantName,
          operatingName: m.operatingName,
          aggregateMerchantNo: m.aggregateMerchantNo,
          thirdPartyMerchantNo: m.thirdPartyMerchantNo,
          merchantNature: m.merchantNature,
          salespersonName: m.salespersonName,
          branchCompany: m.branchCompany,
          operationCenter: m.operationCenter,
          groupName: m.groupName,
          category: '人工手动解除',
          subType: '单笔人工解除',
          beforeStatus: m.riskStatus,
          afterStatus: '已解除',
          riskTier: 'safe',
          totalAmountSnapshot: m.totalAmount,
          creditAmountSnapshot: m.creditAmount,
          creditRatioSnapshot: m.creditRatio,
          triggeredThreshold: 60.0,
          actionTaken: '人工解除风控处置，恢复全渠道正常收款，进入15天观察期',
          reason,
          basisCategory: reason.includes('凭据')
            ? '真实凭据核验'
            : reason.includes('走访')
            ? '实地走访排查'
            : reason.includes('稀释')
            ? '流水自然稀释'
            : '机构专项特批',
          approvalNo: `APPR-${Date.now().toString().slice(-6)}`,
          operator,
          operatorRole: '风控合规主管',
          createdAt: nowStr,
        });
      }

      saveStoredMerchants(updated);
      return { merchants: updated };
    }),

  releaseBatchMerchants: (ids, reason, operator) =>
    set((state) => {
      const now = new Date();
      const nowStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      const batchNo = `BATCH-REL-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(10 + Math.random() * 90)}`;

      const targetSet = new Set(ids);
      const updated = state.merchants.map((m) => {
        if (targetSet.has(m.id)) {
          // 联动写入批量解除流水
          useGuyueRiskRecordStore.getState().addRecord({
            merchantId: m.id,
            merchantName: m.merchantName,
            operatingName: m.operatingName,
            aggregateMerchantNo: m.aggregateMerchantNo,
            thirdPartyMerchantNo: m.thirdPartyMerchantNo,
            merchantNature: m.merchantNature,
            salespersonName: m.salespersonName,
            branchCompany: m.branchCompany,
            operationCenter: m.operationCenter,
            groupName: m.groupName,
            category: '人工手动解除',
            subType: '批量人工解除',
            beforeStatus: m.riskStatus,
            afterStatus: '已解除',
            riskTier: 'safe',
            totalAmountSnapshot: m.totalAmount,
            creditAmountSnapshot: m.creditAmount,
            creditRatioSnapshot: m.creditRatio,
            triggeredThreshold: 60.0,
            actionTaken: '批量人工集中解除风控处置，恢复全渠道正常收款权限',
            reason,
            basisCategory: reason.includes('凭据')
              ? '真实凭据核验'
              : reason.includes('走访')
              ? '实地走访排查'
              : '机构专项特批',
            approvalNo: batchNo,
            operator,
            operatorRole: '合规总监/风控专班',
            createdAt: nowStr,
          });

          return {
            ...m,
            riskStatus: '已解除' as const,
            riskTier: 'released' as const,
            releaseTime: nowStr,
            releaseOperator: operator,
            releaseReason: reason,
          };
        }
        return m;
      });

      saveStoredMerchants(updated);
      return { merchants: updated };
    }),

  resetToInitial: () => {
    const initial = createInitialRiskMerchants();
    saveStoredMerchants(initial);
    set({ merchants: initial });
  },
}));
