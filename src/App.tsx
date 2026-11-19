import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import Login from './pages/Login/Login';
import Home from './pages/Home/Home';
import DataCockpit from './pages/Dashboard/DataCockpit';
import Placeholder from './pages/Placeholder/Placeholder';
import ProductList from './pages/Product/ProductList';
import ProductForm from './pages/Product/ProductForm';
import ApplicationList from './pages/Application/ApplicationList';
import AgentApplicationList from './pages/Application/AgentApplicationList';
import MenuManagement from './pages/System/MenuManagement';
import RoleManagement from './pages/System/RoleManagement';
import UserManagement from './pages/System/UserManagement';
import DepositRefundSettings from './pages/System/DepositRefundSettings';
import MerchantList from './pages/Merchant/MerchantList';
import MerchantOperationLog from './pages/Merchant/MerchantOperationLog';
import MerchantInfoChangeReview from './pages/Merchant/MerchantInfoChangeReview';
import MerchantClearRecords from './pages/Merchant/MerchantClearRecords';
import MerchantXingyeAnomalyPage from './pages/Merchant/MerchantXingyeAnomalyPage';
import ChannelSwitchMerchants from './pages/Merchant/ChannelSwitchMerchants';
import BatchAuditTable from './pages/Audit/BatchAuditTable';
import MerchantPreCheckPage from './pages/Audit/MerchantPreCheckPage';
import PreCheckReviewPage from './pages/Audit/PreCheckReviewPage';
import DepositModeConfig from './pages/Deposit/DepositModeConfig';
import ChannelAccess from './pages/Deposit/ChannelAccess';
import MerchantManagement from './pages/Deposit/MerchantManagement';
import UnifiedMerchantConfig from './pages/Deposit/UnifiedMerchantConfig';
import PollingRuleConfig from './pages/Deposit/PollingRuleConfig';
import DepositOrderManagement from './pages/Deposit/DepositOrderManagement';
import FenceConfig from './pages/Risk/FenceConfig';
import GuyueRiskMerchantsPage from './pages/Risk/GuyueRiskMerchantsPage';
import GuyueRiskRecordsPage from './pages/Risk/GuyueRiskRecordsPage';
import InterceptionRecord from './pages/Risk/InterceptionRecord';
import AnomalyRecord from './pages/Risk/AnomalyRecord';
import DeviceRecord from './pages/Risk/DeviceRecord';
import BannerManagement from './pages/ContentDelivery/BannerManagement';
import AmapStoreList from './pages/Application/AmapStore/AmapStoreList';
import TaobaoFlowCoinList from './pages/Application/TaobaoFlowCoin/TaobaoFlowCoinList';
import ZhongyuanLoanIntentPage from './pages/ValueAdded/ZhongyuanLoanIntent/ZhongyuanLoanIntentPage';
import NetworkEntryStatistics from './pages/DataAnalysis/NetworkEntryStatistics';
import LockedCustomerStatistics from './pages/DataAnalysis/LockedCustomerStatistics';
import DeviceActivationData from './pages/DataAnalysis/DeviceActivationData';
import DeviceAchievementData from './pages/DataAnalysis/DeviceAchievementData';
import DepositCashbackRecord from './pages/DataAnalysis/DepositCashbackRecord';
import MonthlyActivationTarget from './pages/DataAnalysis/MonthlyActivationTarget';
import MerchantTransactionStats from './pages/DataAnalysis/MerchantTransactionStats';
import AggregateSalesmanReward from './pages/DataAnalysis/AggregateSalesmanReward';
import MerchantCashbackStats from './pages/DataAnalysis/MerchantCashbackStats';
import AggregateRewardPage from './pages/Finance/AggregateRewardPage';
import AggregateWithdrawAudit from './pages/Finance/AggregateWithdrawAudit';
import TeamAdvance from './pages/Finance/TeamAdvance';
import ServiceRefundAudit from './pages/Finance/ServiceRefundAudit';
import AppRefundAudit from './pages/Finance/AppRefundAudit';
import ProductInvoiceManagement from './pages/Finance/ProductInvoiceManagement';
import AppDeviceCenter from './pages/AppDevice/AppDeviceCenter';
import SoftwareMarket from './pages/AppDevice/SoftwareMarket';
import ProductArchive from './pages/Ops/ProductArchive';
import ProductAudit from './pages/Ops/ProductAudit';
import SpeakerBroadcastConfigPage from './pages/Ops/SpeakerBroadcastConfigPage';
import DeviceList from './pages/Inventory/DeviceList';
import SoftwareList from './pages/Inventory/SoftwareList';
import HardwareList from './pages/Inventory/HardwareList';
import InboundAudit from './pages/Inventory/InboundAudit';
import TransferRecords from './pages/Inventory/TransferRecords';
import BindRecords from './pages/Inventory/BindRecords';
import DeviceDepositRecordsPage from './pages/Inventory/DeviceDepositRecordsPage';
import { useAuthStore } from './store/useAuthStore';
import TeamManagement from './pages/TeamManagement/TeamManagement';
import MemberOperationLog from './pages/MemberOperationLog';
import TransferAudit from './pages/TeamManagement/TransferAudit';
import ActivityMerchantsPage from './pages/BankActivity/ActivityMerchantsPage';
import GuyueMerchantsPage from './pages/BankActivity/GuyueMerchantsPage';
import BankPoliciesPage from './pages/BankActivity/BankPoliciesPage';
import BankPolicyDetailPage from './pages/BankActivity/BankPolicyDetailPage';
import BankPolicyEditPage from './pages/BankActivity/BankPolicyEditPage';
import ActivityTagsPage from './pages/BankActivity/ActivityTagsPage';
import GtgyTransactionDetailsPage from './pages/Transaction/GtgyTransactionDetailsPage';
import TransactionDataMonitorPage from './pages/Transaction/TransactionDataMonitorPage';
import MerchantSubsidiesPage from './pages/BankActivity/MerchantSubsidiesPage';
import QuotaChangeRecordsPage from './pages/BankActivity/QuotaChangeRecordsPage';
import ProviderAuthQrPage from './pages/QrCode/ProviderAuthQrPage';
import BatchEmptyCodePage from './pages/QrCode/BatchEmptyCodePage';
import BatchExportQrPage from './pages/QrCode/BatchExportQrPage';
import MerchantQrPage from './pages/QrCode/MerchantQrPage';

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Home />} />

          {/* 银行活动管理 */}
          <Route path="bank-activity">
            <Route index element={<Navigate to="merchants" replace />} />
            <Route path="merchants" element={<ActivityMerchantsPage />} />
            <Route path="guyue-merchants" element={<GuyueMerchantsPage />} />
            <Route path="policies" element={<BankPoliciesPage />} />
            <Route path="policies/detail/:id" element={<BankPolicyDetailPage />} />
            <Route path="policies/edit/:id" element={<BankPolicyEditPage />} />
            <Route path="tags" element={<ActivityTagsPage />} />
            <Route path="subsidies" element={<MerchantSubsidiesPage />} />
            <Route path="quota-changes" element={<QuotaChangeRecordsPage />} />
          </Route>

          <Route path="product" element={<Navigate to="/value-added/products" replace />} />
          <Route path="order" element={<Navigate to="/transaction/gtgy-details" replace />} />
          
          {/* 交易管理 */}
          <Route path="transaction">
            <Route index element={<Navigate to="data-monitor" replace />} />
            <Route path="data-monitor" element={<TransactionDataMonitorPage />} />
            <Route path="gtgy-details" element={<GtgyTransactionDetailsPage />} />
          </Route>
          <Route path="merchant">
            <Route index element={<Navigate to="list" replace />} />
            <Route path="list" element={<MerchantList />} />
            <Route path="channel-switch" element={<ChannelSwitchMerchants />} />
            <Route path="xingye-anomaly" element={<MerchantXingyeAnomalyPage />} />
            <Route path="operation-log" element={<MerchantOperationLog />} />
            <Route path="initial-review" element={<MerchantPreCheckPage />} />
            <Route path="initial-review/review/:id" element={<PreCheckReviewPage />} />
            <Route path="review-records" element={<Placeholder />} />
            <Route path="clear-records" element={<MerchantClearRecords />} />
            <Route path="info-change-review" element={<MerchantInfoChangeReview />} />
          </Route>
          {/* 审核管理：批量审核表 */}
          <Route path="audit" element={<Navigate to="/merchant/initial-review" replace />} />
          <Route path="audit/batch-review-records" element={<BatchAuditTable />} />
          <Route path="audit/merchant-precheck" element={<MerchantPreCheckPage />} />
          <Route path="audit/merchant-precheck/review/:id" element={<PreCheckReviewPage />} />
          <Route path="report" element={<DataCockpit />} />
          <Route path="channel" element={<Placeholder />} />
          <Route path="ops" element={<Navigate to="/ops/deposit/mode" replace />} />
          <Route path="ops/training" element={<Navigate to="/school" replace />} />
          <Route path="ops/deposit">
            <Route index element={<Navigate to="mode" replace />} />
            <Route path="mode" element={<DepositModeConfig />} />
            <Route path="channel" element={<ChannelAccess />} />
            <Route path="merchant" element={<MerchantManagement />} />
            <Route path="unified" element={<UnifiedMerchantConfig />} />
            <Route path="polling" element={<PollingRuleConfig />} />
            <Route path="order" element={<DepositOrderManagement />} />
          </Route>
          <Route path="ops/product-archive" element={<ProductArchive />} />
          <Route path="ops/product-audit" element={<ProductAudit />} />
          <Route path="ops/speaker-broadcast" element={<SpeakerBroadcastConfigPage />} />
          <Route path="app-device">
            <Route index element={<Navigate to="list" replace />} />
            <Route path="list" element={<AppDeviceCenter initialTab="list" />} />
            <Route path="software-market" element={<SoftwareMarket />} />
            <Route path="rewards" element={<AppDeviceCenter initialTab="rewards" />} />
            <Route path="records" element={<AppDeviceCenter initialTab="records" />} />
            {/* <Route path="config" element={<AppDeviceCenter initialTab="config" />} /> */}
          </Route>
          <Route path="ops/app-device/*" element={<Navigate to="/app-device/list" replace />} />
          <Route path="risk">
            <Route index element={<Navigate to="guyue-merchants" replace />} />
            <Route path="guyue-merchants" element={<GuyueRiskMerchantsPage />} />
            <Route path="guyue-records" element={<GuyueRiskRecordsPage />} />
            <Route path="fence" element={<FenceConfig />} />
            <Route path="interception" element={<InterceptionRecord />} />
            <Route path="anomaly" element={<AnomalyRecord />} />
            <Route path="device" element={<DeviceRecord />} />
          </Route>
          <Route path="system">
            <Route index element={<Navigate to="menu" replace />} />
            <Route path="menu" element={<MenuManagement />} />
            <Route path="role" element={<RoleManagement />} />
            <Route path="user" element={<UserManagement />} />
            <Route path="deposit-refund-setting" element={<DepositRefundSettings />} />
          </Route>

          <Route path="qr-code">
            <Route index element={<Navigate to="provider-auth" replace />} />
            <Route path="provider-auth" element={<ProviderAuthQrPage />} />
            <Route path="batch-empty-code" element={<BatchEmptyCodePage />} />
            <Route path="batch-export" element={<BatchExportQrPage />} />
            <Route path="merchant-qr" element={<MerchantQrPage />} />
          </Route>
          <Route path="team">
            <Route index element={<TeamManagement />} />
            <Route path="member-log" element={<MemberOperationLog />} />
            <Route path="transfer-audit" element={<TransferAudit />} />
          </Route>
          <Route path="finance" element={<Navigate to="refund-service" replace />} />
          <Route path="finance/refund-service" element={<ServiceRefundAudit />} />
          <Route path="finance/refund-app" element={<AppRefundAudit />} />
          <Route path="finance/product-invoice" element={<ProductInvoiceManagement />} />
          <Route path="finance/aggregate-reward" element={<AggregateRewardPage />} />
          <Route path="finance/aggregate-withdraw-audit" element={<AggregateWithdrawAudit />} />
          <Route path="finance/team-advance" element={<TeamAdvance />} />

          <Route path="inventory">
            <Route index element={<Navigate to="devices" replace />} />
            <Route path="software" element={<SoftwareList />} />
            <Route path="hardware" element={<HardwareList />} />
            <Route path="devices" element={<DeviceList />} />
            <Route path="device-transfer-records" element={<TransferRecords category="设备" />} />
            <Route path="software-transfer-records" element={<TransferRecords category="软件" />} />
            <Route path="hardware-transfer-records" element={<TransferRecords category="硬件" />} />
            <Route path="device-bind-records" element={<BindRecords category="设备" />} />
            <Route path="hardware-bind-records" element={<BindRecords category="硬件" />} />
            <Route path="device-deposit-records" element={<DeviceDepositRecordsPage />} />
            <Route path="inbound-audit" element={<InboundAudit />} />
          </Route>

          <Route path="school" element={<Placeholder />} />
          
          {/* 经营服务 */}
          <Route path="business-service">
            <Route index element={<Navigate to="amap-store" replace />} />
            <Route path="amap-store" element={<AmapStoreList />} />
            <Route path="taobao-flowcoin" element={<TaobaoFlowCoinList />} />
          </Route>
          
          {/* 增值服务 */}
          <Route path="value-added">
            <Route index element={<Navigate to="products" replace />} />
            <Route path="products" element={<ProductList />} />
            <Route path="products/add" element={<ProductForm />} />
            <Route path="products/edit/:id" element={<ProductForm />} />
            <Route path="applications" element={<ApplicationList />} />
            <Route path="agent-applications" element={<AgentApplicationList />} />
            <Route path="ads" element={<Placeholder />} />
            <Route path="amap-store" element={<Navigate to="/business-service/amap-store" replace />} />
            <Route path="taobao-flowcoin" element={<Navigate to="/business-service/taobao-flowcoin" replace />} />
            <Route path="zy-loan-intent" element={<ZhongyuanLoanIntentPage />} />
          </Route>
          
          <Route path="market" element={<Navigate to="/business-service/amap-store" replace />} />
          
          <Route path="content-delivery">
            <Route index element={<Navigate to="banner" replace />} />
            <Route path="banner" element={<BannerManagement />} />
          </Route>
          
          <Route path="data-analysis">
            <Route index element={<Navigate to="network-entry" replace />} />
            <Route path="network-entry" element={<NetworkEntryStatistics />} />
            <Route path="locked-customer" element={<LockedCustomerStatistics />} />
            <Route path="device-activation" element={<DeviceActivationData />} />
            <Route path="device-achievement" element={<DeviceAchievementData />} />
            <Route path="deposit-cashback" element={<DepositCashbackRecord />} />
            <Route path="monthly-activation" element={<MonthlyActivationTarget />} />
            <Route path="merchant-transaction-stats" element={<MerchantTransactionStats />} />
            <Route path="aggregate-salesman-reward" element={<AggregateSalesmanReward />} />
            <Route path="cashback-stats" element={<MerchantCashbackStats />} />
          </Route>
          
          <Route path="app-manage">
            <Route index element={<Navigate to="banner" replace />} />
            <Route path="banner" element={<Placeholder />} />
            <Route path="school" element={<Placeholder />} />
          </Route>
        </Route>
        
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
