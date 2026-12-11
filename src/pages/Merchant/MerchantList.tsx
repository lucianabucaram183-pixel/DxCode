import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, RefreshCw, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, MoreHorizontal, AlertCircle, CheckCircle2, Info, ArrowRight, XCircle, X, Save, PencilLine, UserPlus, Layers, Download } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import MultiSelect from '../../components/ui/MultiSelect';
import M3Select from '../../components/ui/M3Select';
import MerchantDetailModal from '../../components/merchant/MerchantDetailModal';
import MerchantBasicInfoChangeModal, { RegionSearchSelect } from '../../components/merchant/MerchantBasicInfoChangeModal';
import UpdateHuaxiaSubMerchantModal from '../../components/merchant/UpdateHuaxiaSubMerchantModal';
import CsvImportModal from '../../components/merchant/CsvImportModal';
import ImportChannelSelectModal, { ImportChannelType, ImportActionType } from '../../components/merchant/ImportChannelSelectModal';
import HuaxiaGtCsvImportModal from '../../components/merchant/HuaxiaGtCsvImportModal';
import MerchantRejectImportModal from '../../components/merchant/MerchantRejectImportModal';
import ImportClearMerchantDataModal from '../../components/merchant/ImportClearMerchantDataModal';
import BatchCloseTransactionImportModal from '../../components/merchant/BatchCloseTransactionImportModal';
import UpdateThirdPartyMerchantModal from '../../components/merchant/UpdateThirdPartyMerchantModal';
import ClearMerchantModal from '../../components/merchant/ClearMerchantModal';
import MerchantResetPasswordModal from '../../components/merchant/MerchantResetPasswordModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useDxbAgreementStore } from '../../store/useDxbAgreementStore';
import type { DxbAgreement } from '../../types/dxbAgreement';
import { ChannelSwitchModal, BatchChannelSwitchModal, CsvSelectModal, checkChannelSwitchEligibility, validateChannelSwitchImportRow, CHANNEL_RANGE_TIP, type SwitchEligibilityCtx } from '../../components/merchant/ChannelSwitchModal';
import ChannelPickModal from '../../components/merchant/ChannelPickModal';
import { useBatchAuditStore, nextBatchAuditId, type BatchAuditApplication, type BatchActivityChangeDetail } from '../../utils/batchAudit';
import BatchActivityChangeModal from '../../components/merchant/BatchActivityChangeModal';
import { routeChannelSwitchSubmit, routeReOnboardSubmit, routeDirectSwitchSubmit, switchReOnboardAudit } from '../../utils/channelSwitchSubmit';
import { SWITCH_LIMIT_TIP, isChannelSwitchLimitReached } from '../../utils/channelSwitchLimit';
import { DEVICE_PRODUCT_NAMES, getCatalogByProductName } from '../../constants/deviceCatalog';
import { hasReOnboardChannel } from '../../utils/reonboardChannels';
import { usePermission } from '../../hooks/usePermission';
import { useOrgStore } from '../../store/useOrgStore';
import {
  appendStatusUpdateRecord,
  applyMerchantOverrides,
  saveMerchantOverride,
  formatNow,
  readStatusUpdateRecords,
  readSettlementApplications,
  readInfoChangeReviewRecords,
  INFO_CHANGE_REVIEW_EVENT,
  updateSettlementApplicationSign,
  updateStatusUpdateRecordSign,
  revokeSettlementApplication,
  hasPendingChange,
  hasPendingSettlementApplication,
  CHANNEL_SWITCH_CHANGED_EVENT,
  appendInfoChangeReviewRecord,
} from '../../utils/merchantStorage';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import type { MerchantDevice } from '../../utils/merchantDevices';
import { getMerchantSignupActivity } from '../../utils/merchantActivity';
import RuleInfoModal from '../../components/ui/RuleInfoModal';
import SettlementCycleChangeModal from '../../components/merchant/SettlementCycleChangeModal';
import BatchSettlementCycleModal from '../../components/merchant/BatchSettlementCycleModal';
import MerchantSettlerChangeModal from '../../components/merchant/MerchantSettlerChangeModal';
import D0SignedAgreementModal from '../../components/merchant/D0SignedAgreementModal';
import { buildSignUrl, type SettlementType } from '../../data/d0SettlementRules';
import SignLinkModal from '../../components/merchant/SignLinkModal';
import * as XLSX from 'xlsx';

/** 商户转移弹窗：商户明细列表每页最多展示条数（超过则分页） */
const ASSIGN_PAGE_SIZE = 10;
/** 商户转移：可选全部组织人员的角色（其余操作人仅限本组织及以下组织） */
const ASSIGN_FULL_SCOPE_ROLES = ['多鑫平台人员', '系统管理员', '超级管理员'];

/** 批量清除商户自定义图标（用户提供 SVG） */
function BatchDeleteIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1025 1024"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M970.415124 108.167609v325.899824c0 13.870201 11.275775 25.145975 25.245761 25.145976 13.870201 0 25.245761-11.275775 25.245761-25.145976v-341.266809c0-51.090236-41.710388-92.800624-92.800624-92.800624H361.52329c-13.870201 0-25.145975 11.275775-25.145976 25.145975 0 13.870201 11.275775 25.145975 25.145976 25.145976h551.016176c31.831612 0 57.875658 26.044046 57.875658 57.875658z" />
      <path d="M311.231339 969.517053H105.573183c-31.831612 0-57.875658-26.044046-57.875658-57.875658V237.988696c0-31.831612 26.044046-57.875658 57.875658-57.875658h625.655817c31.831612 0 57.875658 26.044046 57.875658 57.875658v73.442214c0 13.870201 11.275775 25.145975 25.245761 25.145976 13.870201 0 25.245761-11.275775 25.245761-25.145976v-88.809199c0-50.99045-41.710388-92.800624-92.800624-92.800623h-652.597934c-51.090236 0-92.800624 41.810173-92.800623 92.800623v704.486455c0 51.090236 41.710388 92.800624 92.800623 92.800624H311.331125c13.870201 0 25.145975-11.275775 25.145975-25.145976-0.099786-13.969986-11.37556-25.245761-25.245761-25.245761z" />
      <path d="M153.071136 842.090821c-16.065484 0-24.846619-8.88092-24.846618-24.946405s8.88092-24.946404 24.846618-24.946404h278.501657c16.065484 0 24.846619 8.88092 24.846618 24.946404s-8.88092 24.946404-24.846618 24.946405H153.071136zM153.071136 668.064705c-16.065484 0-24.846619-8.88092-24.846618-24.946404s8.88092-24.946404 24.846618-24.946405h278.501657c16.065484 0 24.846619 8.88092 24.846618 24.946405s-8.88092 24.946404-24.846618 24.946404H153.071136zM149.57864 494.038589c-13.770415 0-21.354122-8.88092-21.354122-24.946404s7.583707-24.946404 21.354122-24.946404h418.301305c13.770415 0 21.354122 8.88092 21.354122 24.946404s-7.583707 24.946404-21.354122 24.946404H149.57864zM153.170922 320.012473c-16.065484 0-24.846619-8.88092-24.846619-24.946404s8.88092-24.946404 24.846619-24.946404h487.153381c16.065484 0 24.846619 8.88092 24.846619 24.946404s-8.781134 24.946404-24.846619 24.946404H153.170922z" />
      <path d="M616.176184 1021.704931c-33.627753 0-60.969012-27.341259-60.969012-60.969012V647.508868h400.140324v313.227051c0 33.627753-27.341259 60.969012-60.969012 60.969012H616.176184z m-16.664198-60.969012c0 9.180277 7.483921 16.664198 16.664198 16.664198h278.2023c9.180277 0 16.664198-7.483921 16.664198-16.664198V691.813682H599.511986v268.922237z" />
      <path d="M820.038199 937.386085c-12.07406 0-21.952836-9.878776-21.952836-22.052622V753.880335c0-12.173845 9.878776-22.052621 21.952836-22.052621s21.952836 9.878776 21.952836 22.052621V915.233678c0 12.173845-9.77899 22.152407-21.952836 22.152407z m-129.52173 0c-12.07406 0-21.952836-9.878776-21.952836-22.052622V753.880335c0-12.173845 9.878776-22.052621 21.952836-22.052621s21.952836 9.878776 21.952835 22.052621V915.233678c0 12.173845-9.878776 22.152407-21.952835 22.152407zM547.922822 691.414539c-33.627753 0-61.068798-27.441045-61.068797-61.168583v-19.458195c0-33.727538 27.441045-61.068798 61.068797-61.068798h414.709024c33.627753 0 61.068798 27.441045 61.068797 61.068798v19.458195c0 33.727538-27.441045 61.168583-61.068797 61.168583H547.922822z m0-97.290976c-9.180277 0-16.664198 7.483921-16.664198 16.664198v19.458195c0 9.180277 7.483921 16.664198 16.664198 16.664198h414.709024c9.180277 0 16.664198-7.483921 16.664198-16.664198v-19.458195c0-9.180277-7.483921-16.664198-16.664198-16.664198H547.922822z" />
      <path d="M669.561489 587.837069c-22.950692 0-41.510817-18.560125-41.510817-41.510817v-25.844475c0-22.850906 18.65991-41.510817 41.510817-41.510816h171.331904c22.950692 0 41.510817 18.560125 41.510817 41.510816v25.844475c0 22.850906-18.65991 41.510817-41.510817 41.510817H669.561489z m168.637692-44.205028v-20.356266H672.355486v20.356266H838.199181z" />
    </svg>
  );
}

/** 同步三方信息图标：环形双向箭头 + 中心节点，表达与三方通道双向同步 */
function SyncThirdPartyIcon({ size = 18, spinning = false }: { size?: number; spinning?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
      className={spinning ? 'animate-spin' : undefined}
    >
      <path d="M20.2 12a8.2 8.2 0 0 1-13.9 5.8" />
      <path d="M3.8 12a8.2 8.2 0 0 1 13.9-5.8" />
      <path d="M18.2 2.9v3.4h-3.4" />
      <path d="M5.8 21.1v-3.4h3.4" />
      <circle cx="12" cy="12" r="2.4" />
      <path d="M12 9.6v-.8M12 15.2v-.8" opacity={0.55} />
    </svg>
  );
}

/** 导入三方商户信息图标（用户提供 SVG） */
function ImportThirdIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M19 20C22.866 20 26 16.866 26 13C26 9.13401 22.866 6 19 6C15.134 6 12 9.13401 12 13C12 16.866 15.134 20 19 20Z" fill="none" strokeLinejoin="round" />
      <path d="M37 30V40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M41 34L37 30L33 34" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 28H18.8C14.3196 28 12.0794 28 10.3681 28.8719C8.86278 29.6389 7.63893 30.8628 6.87195 32.3681C6 34.0794 6 36.3196 6 40.8V42H27" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 批量关停交易图标（用户提供 SVG） */
function BatchCloseTransactionIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M519.466534 1024c-211.807055 0-384.111679-172.304624-384.111679-384.175495L135.354855 447.545307l768.287174 0 0 192.343014C903.642029 851.695376 731.337405 1024 519.466534 1024zM200.447713 512.638165l0 127.250156c0 175.87835 143.140471 319.082637 319.082637 319.082637 176.005983 0 319.082637-143.204288 319.082637-319.082637L838.612988 512.638165 200.447713 512.638165z" />
      <path d="M519.466534 864.267232c-52.840085 0-95.980057-42.82089-96.426773-95.597158l0-64.709959c0-53.159167 43.203789-96.49059 96.426773-96.49059 53.159167 0 96.49059 43.331422 96.49059 96.49059l0 64.709959C615.446591 821.446342 572.306618 864.267232 519.466534 864.267232zM519.466534 672.562383c-17.294279 0-31.397732 14.103453-31.397732 31.397732l0 63.816527c0 17.294279 14.103453 31.397732 31.397732 31.397732 17.294279 0 31.397732-14.103453 31.397732-31.397732l0-63.816527C550.864265 686.602019 536.760813 672.562383 519.466534 672.562383z" />
      <path d="M775.753708 384.175495l-65.092858 0L710.66085 246.26798c0-99.872866-85.833229-181.238938-191.194316-181.238938-105.424903 0-191.258133 81.302256-191.258133 181.238938l0 137.907516-65.092858 0L263.115543 246.26798c0-135.80157 114.997383-246.26798 256.287174-246.26798 141.289792 0 256.287174 110.466409 256.287174 246.26798L775.689892 384.175495z" />
    </svg>
  );
}

/** 批量变更结算周期图标（用户提供 SVG） */
function BatchSettleIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 628 628"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="m156.97 7.7-3.902 3.002v85.237l3.901 3.002c5.253 4.052 8.854 3.902 13.356-.6l3.752-3.602V11.903L170.325 8.3c-4.502-4.502-8.103-4.652-13.356-.6M417.484 7.55c-3.301 3.002-3.301 3.902-3.301 45.77v42.62l3.901 3c4.952 3.903 8.254 3.903 12.756.301l3.601-2.851.45-42.169.45-42.168-3.75-3.752c-4.503-4.502-9.755-4.802-14.107-.75" />
      <path d="M0 299.429v260.365h352.505l-5.252-8.554c-2.851-4.652-5.102-9.004-5.102-9.755 0-.6-72.632-1.2-161.321-1.2H19.509V139.609h538.737v3.301c0 1.951.3 38.267.6 80.736.45 42.468.75 85.087.75 94.691l.15 17.258 9.005 6.303 9.003 6.453V39.064H442.695v19.509l58.226.3 58.075.45.45 34.065.3 34.215H500.17c-32.864 0-61.377.45-63.478.9-2.85.601-2.55 0 1.651-2.25 7.353-4.052 14.857-11.705 17.258-17.708 4.952-11.705 1.2-28.362-8.404-37.216l-4.952-4.502 1.05 16.957c.75 13.806.45 17.708-1.35 21.46-5.103 9.604-18.008 13.055-27.312 7.353-8.854-5.403-10.055-8.854-9.604-28.213l.3-17.407-3.302 2.851c-10.655 9.754-13.956 26.862-7.653 39.167 3.601 7.053 12.155 15.157 17.558 16.508 2.1.45 3.751 1.35 3.751 1.95 0 .45-54.324.9-120.803.9-66.48 0-120.803-.15-120.803-.3 0 0 2.851-1.8 6.453-3.901 18.608-10.955 21.76-37.367 6.152-52.223l-5.402-5.102.9 18.158c1.051 16.957.9 18.308-2.1 22.06-6.603 8.403-15.607 10.504-25.061 6.002-9.004-4.202-10.955-9.304-10.955-27.912 0-18.308-.75-19.209-8.254-8.704-6.003 8.404-7.203 23.56-2.551 32.564 3.752 7.203 9.904 13.206 16.807 16.207 4.802 2.101-.6 2.251-62.577 2.401h-67.98v-69.03h124.555V39.064H0z" />
      <path d="M181.58 48.819v9.754H405.18V39.064H181.58zM52.523 206.388v54.774h108.048V151.614H52.523zm98.744.3.3 43.97H63.028v-88.54l43.97.3 43.819.45zM175.578 206.388v54.774h108.047V151.614H175.578zm98.743.3.3 43.97h-88.539v-88.54l43.97.3 43.819.45zM299.382 153.565c-.45.9-.6 25.511-.45 54.324l.45 52.523 53.724.45 53.573.3V151.614h-53.273c-41.418 0-53.574.45-54.024 1.95m97.543 52.823v43.52l-43.82.45-43.969.3v-88.54l43.97.3 43.819.45zM421.686 206.388v54.774h108.047V151.614H421.686zm97.543 0v44.27H432.49l-.6-43.22c-.3-23.71-.3-43.519 0-44.269.3-.6 19.958-1.05 43.969-1.05h43.369zM172.576 330.943v59.276h114.05V271.667h-114.05zm99.044-.45v43.219h-85.538v-42.469c0-23.41.3-42.919.75-43.219.3-.45 19.51-.75 42.77-.6h42.018zM49.522 329.442v56.275h114.05v-112.55H49.522zm100.544 0v42.769H63.028v-85.538h87.038zM298.632 330.193v54.023h56.725l3.151-4.952 3.001-4.802-26.111-.45-26.262-.3v-87.039h88.54v55.675l4.501-2.701 4.502-2.551v-60.927H298.632zM421.686 302.43c0 14.407.3 26.262.75 26.262.6 0 2.851-1.05 5.252-2.251l4.502-2.401v-37.367h87.039v16.508c0 16.357 0 16.657 3.901 18.008 2.101.9 4.502 1.5 5.253 1.5.75 0 1.35-9.904 1.35-23.26v-23.26H421.686zM451.699 330.193c-23.56 4.952-44.12 15.456-64.078 32.714-34.515 29.713-54.324 82.086-48.622 128.606 1.801 15.157 4.352 26.112 9.004 38.267 4.803 12.456 5.403 13.206 8.854 10.055 3.152-2.852 10.955-3.302 15.457-1.05 3.602 2.1 3.752 2.25-1.8-9.755-8.254-18.458-10.805-30.613-10.805-54.024 0-16.957.6-23.26 3.151-33.014 10.204-37.517 33.165-65.88 67.38-82.987 28.962-14.706 69.63-15.907 100.394-3.151 11.405 4.802 34.065 19.058 34.215 21.61.15.75-3.902 3.6-8.854 6.302-8.704 4.502-8.854 4.802-5.252 6.303 12.305 5.252 49.671 19.508 54.474 20.859 7.053 1.95 7.053 3.452.75-34.065l-4.802-28.963-8.404 9.304-8.404 9.304-8.103-7.053c-16.357-13.956-39.918-25.36-61.977-29.863-15.757-3.301-46.07-3.001-62.578.6M52.523 454.297v54.474h108.048V400.724l-54.024-.3-54.024-.45zm98.294-.3v43.52l-43.82.45-43.969.3v-87.039l25.211-.3c13.806-.3 33.465-.45 43.82-.45h18.758zM175.578 454.747v54.024h108.047l.3-54.024.45-54.023H175.578zm98.293-.75v43.52l-43.82.45-43.969.3v-86.889l6.453-.45c3.452-.3 23.26-.45 43.82-.45h37.516z" />
      <path d="m298.932 454.297.45 53.724 14.106.45c17.408.45 18.308.3 16.808-5.252-1.05-4.052-1.501-4.202-11.105-4.652l-10.055-.45.3-43.82.45-43.82 15.307-.45c15.457-.45 15.457-.45 17.708-4.801l2.401-4.502h-46.67zM424.837 413.78c3.452 6.452 6.753 12.305 7.504 13.205.6.75 6.152 10.505 12.305 21.31l11.255 19.958h-31.214v22.51h45.02v13.506h-45.77l.15 10.205v10.054l22.81.45 22.81.45v34.366h27.012v-34.516h22.36c25.36 0 24.16.75 24.16-13.806v-7.053l-22.81-.45-22.96-.45v-12.006l22.51-.75 22.51-.75v-21.009l-15.307-.45c-8.554-.15-15.457-.751-15.457-1.051 0-.45 8.104-15.007 18.008-32.264 9.905-17.408 18.008-31.964 18.008-32.264 0-.45-6.603-.75-14.556-.75h-14.707l-14.856 28.212c-8.254 15.456-16.057 30.013-17.408 32.264l-2.55 4.202-16.208-30.464c-8.854-16.807-16.807-31.364-17.558-32.414-1.05-1.2-6.303-1.8-16.507-1.8h-14.857z" />
      <path d="M595.762 419.332c0 .45 1.351 4.352 3.152 8.704 12.155 31.063 11.855 67.38-.9 98.743-15.607 37.817-52.824 68.43-91.69 75.183-5.854 1.05-17.559 1.5-28.213 1.05-15.157-.6-20.41-1.5-32.415-5.552-12.755-4.352-36.166-16.057-36.015-18.008.15-.6 4.351-3.601 9.454-6.753l9.304-5.852-30.764-10.355c-16.957-5.552-31.514-10.054-32.414-9.904-1.5.45 6.753 65.729 8.404 65.729.45 0 4.352-4.352 8.854-9.755 4.352-5.402 8.553-9.754 9.154-9.754s5.552 3.001 11.105 6.753c13.205 8.854 25.81 14.706 42.168 19.659 12.305 3.751 15.607 4.051 37.517 4.051 19.658 0 26.111-.6 35.565-3.151 53.274-14.556 90.94-52.073 106.547-106.247 3.001-10.204 3.452-15.456 3.452-37.366 0-21.76-.45-27.162-3.302-36.766-5.552-19.059-6.003-19.809-9.304-17.708-3.001 1.8-9.004.9-16.957-2.551-1.501-.6-2.702-.75-2.702-.15" />
    </svg>
  );
}

export interface Merchant {
  id: string;
  createTime: string;
  merchantName: string;
  operatingName: string;
  contactPerson: string;
  contactPhone: string;
  aggregatedMerchantId: string;
  merchantNature: string;
  accountType: string;
  duoxinbaoAccount: string;
  channel: string;
  auditStatus: string;
  thirdPartyMerchantId: string;
  merchantStatus: string;
  transactionStatus: string;
  onboardingTime: string;
  /** 最近一笔交易时间（用于连续交易核验） */
  lastTransactionTime?: string;
  wechatPush: string;
  settlementType?: string;
  d0Status?: string;
  /** 是否曾开通过 D0（用于「开通后又关闭，现重新开通」场景判定） */
  d0EverOpened?: boolean;
  /** 结算人是否已发生变更（变更账户类型 / 营业执照法人变更） */
  settlePersonChanged?: boolean;
  /** 上次人脸识别是否未通过（仅用于演示「识别不通过」场景） */
  faceVerifyFailed?: boolean;
  /** 商户当前生效费率（进件时选择 / 变更后持久化） */
  channelFee?: Record<string, string>;
  /** 商户费率类型：固定费率 / 灵活费率 */
  rateType?: 'fixed' | 'flexible';
  legalPerson?: string;
  verifyTime?: string; // 校验时间（兴业通道入网校验）
  merchantAbbr?: string;
  merchantType?: string;
  businessLicense?: string;      // 统一社会信用代码
  wechatMerchantId?: string;     // 微信子商户号
  alipayMerchantId?: string;     // 支付宝子商户号
  unionpayMerchantId?: string;   // 银联（云闪付）商户号
  douyinMerchantId?: string;     // 抖音子商户号
  salesPerson?: string;
  salesPersonAccount?: string;
  teamName?: string;
  /** 所属运营中心（团队组织层级：集团 -> 运营中心 -> 分公司） */
  operatingCenter?: string;
  /** 所属分公司 */
  branchCompany?: string;
  signupActivity?: string; // 报名活动
  /** 切换通道提交人（发起切换通道时的操作人） */
  channelChangeSubmitter?: string;
  /** 切换通道提交来源：展业端 / 商户端 / 多鑫创联小程序 / 管理后台 */
  channelChangeSubmitSource?: '展业端' | '商户端' | '多鑫创联小程序' | '管理后台';
  /** 切换通道提交时间 */
  channelChangeSubmitTime?: string;
  /** 切换通道是否经「终审驳回→补件」再次进入终审中（用于控制终审中是否展示驳回原因） */
  channelSwitchResubmitted?: boolean;
  /** 切换通道审核状态（提交切换后写入，专供「切换通道商户」列表展示；不覆盖 auditStatus，以免污染商户列表变更前通道状态） */
  channelSwitchAuditStatus?: string;
  deviceInfo?: string; // 设备信息
  qrCodeId?: string; // 二维码ID / 设备SN
  deviceTypes?: string[]; // 设备类型列表（支持多设备，用于商户列表筛选）
  /** 服务费是否已退还（用于「清除商户」条件校验，默认视为已退还） */
  serviceFeeReturned?: boolean;
  /** 已缴纳服务费金额（用于「清除商户」条件展示，缺省 99） */
  serviceFeeAmount?: number;
  /**
   * 该商户绑定的全部设备（支持一台商户多台设备）。
   * 增量字段：为空时读取方回退到 deviceInfo / qrCodeId / deviceTypes 三个旧字段，语义不变。
   */
  devices?: MerchantDevice[];
  /** 审核/覆盖操作审计记录（只写不展示，为将来审计留底） */
  auditRecords?: { time: string; content: string; operator: string }[];
  // ===== 商户基本信息变更弹窗扩展字段 =====
  networkTime?: string;
  businessHours?: string;
  category1?: string;
  category2?: string;
  expansionMethod?: string;
  serviceProviderCode?: string;
  salesPersonPhone?: string;
  bankManagerName?: string;
  bankManagerPhone?: string;
  businessType?: string;
  registeredName?: string;
  registeredAddress?: string;
  merchantRegion?: string;
  actualAddress?: string;
  licenseExpiry?: string;
  bankName?: string;
  unionPayCode?: string;
  branchName?: string;
  branchRegion?: string;
  accountHolderName?: string;
  accountNumber?: string;
  idType?: string;
  idNumber?: string;
  reservedPhone?: string;
  idAddress?: string;
  needCard?: boolean; // 是否需要开卡，false 时结算信息只显示一行
  settlementCardImg?: string; // 结算卡照片
  idCardExpiry?: string; // 证件有效期
  companyScale?: string; // 公司规模
  // ===== 支付通道切换（生产环境界面改造）扩展字段 =====
  /** 通道变更状态：无 / 切换中（历史数据可能仍为「待审核 / 待商户确认」，统一按「切换中」展示） */
  channelChangeStatus?: '无' | '切换中' | '待审核' | '待商户确认';
  /** 通道切换消息通知对象：展业端 / 商户端 */
  notifyTarget?: '展业端' | '商户端';
  /** 是否为「需手工提交走测试流程」的通道切换演示商户（提交前不在切换通道商户页展示） */
  channelSwitchDemo?: boolean;
  /** 通道切换资料补充提交人角色：merchant=商户自行补充；sales=展业人员代补充（默认） */
  channelChangeSubmitterRole?: 'merchant' | 'sales';
  /** 资料补充提交人姓名（补充资料动作的提交人，独立于切换通道记录提交人） */
  supplementSubmitter?: string;
  /** 资料补充提交人角色：merchant=商户自行补充；sales=展业人员补充 */
  supplementSubmitterRole?: 'merchant' | 'sales';
  /** 资料补充提交时间 */
  supplementSubmitTime?: string;
  /** 资料补充内容（本次补件补充的资料说明） */
  supplementContent?: string;
  /** 目标通道（切换中）：切换完成后成为主通道 */
  targetChannel?: string;
  /** 切换中当前环节文案（如「待团队客服审核」），仅切换中展示 */
  channelChangeStep?: string;
  /** 已入网通道数（含主通道） */
  enrolledChannelCount?: number;
  /** 首次入网时间（始终不变，区别于 onboardingTime 可随切换变化） */
  firstEntryTime?: string;
  /** 归属人（切换通道权限判断，默认=业务员） */
  owner?: string;
}

export const MOCK_MERCHANTS: Merchant[] = [
  // ===== [TEST-DATA] D0 结算演示：用于验证操作列「更多 → 开通D0协议」入口 =====
  { id: '3501', createTime: '2026-09-01 09:06:00', merchantName: '易生D0测试商户A', merchantAbbr: 'S3501', merchantType: '企业', operatingName: '易生D0-A', contactPerson: '人3501', contactPhone: '13900003501', aggregatedMerchantId: '8392017564839501', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900003501', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800003501', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 09:36:00', lastTransactionTime: '2026-09-15 10:26:00', wechatPush: '绑定', legalPerson: '人3501', settlementType: 'D0', d0Status: '已开通', d0EverOpened: true },
  { id: '3502', createTime: '2026-09-01 09:07:00', merchantName: '易生D0测试商户B', merchantAbbr: 'S3502', merchantType: '个体户', operatingName: '易生D0-B', contactPerson: '人3502', contactPhone: '13900003502', aggregatedMerchantId: '8392017564839502', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13900003502', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800003502', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 09:37:00', lastTransactionTime: '2026-09-15 10:27:00', wechatPush: '绑定', legalPerson: '人3502', settlementType: 'D0', d0Status: '已开通', d0EverOpened: true },
  // 易生 — 不需要开卡（结算信息只显示一行）
  { id: '1', createTime: '2026-05-27 10:00:00', merchantName: '北京恒通商贸有限公司', merchantAbbr: 'S1', merchantType: '企业', operatingName: '经营1', contactPerson: '人1', contactPhone: '13900000001', aggregatedMerchantId: '8392017564839201', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900000001', channel: '易生', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人1' },
  { id: '2', createTime: '2026-05-27 10:01:00', merchantName: '上海鑫源科技发展有限公司', merchantAbbr: 'S2', merchantType: '企业', operatingName: '经营2', contactPerson: '人2', contactPhone: '13900000002', aggregatedMerchantId: '5728491036284759', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13900000002', channel: '易生', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人2' },
  { id: '3', createTime: '2026-05-27 10:02:00', merchantName: '广州百汇电子商务有限公司', merchantAbbr: 'S3', merchantType: '企业', operatingName: '经营3', contactPerson: '人3', contactPhone: '13900000003', aggregatedMerchantId: '1048573291048573', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13900000003', channel: '易生', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人3', settlementType: 'T1' },
  { id: '4', createTime: '2026-05-27 10:03:00', merchantName: '深圳鹏程物流有限公司', merchantAbbr: 'S4', merchantType: '个体户', operatingName: '经营4', contactPerson: '人4', contactPhone: '13900000004', aggregatedMerchantId: '9876543210987654', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13900000004', channel: '易生', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人4' },
  { id: '5', createTime: '2026-05-27 10:04:00', merchantName: '杭州锦绣文化传播有限公司', merchantAbbr: 'S5', merchantType: '个体户', operatingName: '经营5', contactPerson: '人5', contactPhone: '13900000005', aggregatedMerchantId: '3847561928374651', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13900000005', channel: '易生', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人5' },
  { id: '6', createTime: '2026-05-27 10:05:00', merchantName: '南京瑞丰进出口贸易有限公司', merchantAbbr: 'S6', merchantType: '个体户', operatingName: '经营6', contactPerson: '人6', contactPhone: '13900000006', aggregatedMerchantId: '7263548192736451', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13900000006', channel: '易生', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人6', settlementType: 'D1' },
  { id: '7', createTime: '2026-05-27 10:06:00', merchantName: '成都锦城餐饮管理有限公司', merchantAbbr: 'S7', merchantType: '个人', operatingName: '经营7', contactPerson: '人7', contactPhone: '13900000007', aggregatedMerchantId: '9182736459182736', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13900000007', channel: '易生', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人7' },
  // 乐刷
  { id: '8', createTime: '2026-05-27 10:07:00', merchantName: '武汉光谷信息技术有限公司', merchantAbbr: 'S8', merchantType: '企业', operatingName: '经营8', contactPerson: '人8', contactPhone: '13800000008', aggregatedMerchantId: '5647382915647382', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13800000008', channel: '乐刷', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人8' },
  { id: '9', createTime: '2026-05-27 10:08:00', merchantName: '西安大唐文化旅游有限公司', merchantAbbr: 'S9', merchantType: '企业', operatingName: '经营9', contactPerson: '人9', contactPhone: '13800000009', aggregatedMerchantId: '8374609756097560', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13800000009', channel: '乐刷', auditStatus: '审核通过', thirdPartyMerchantId: '800000009', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-28 10:09:00', wechatPush: '绑定', legalPerson: '人9', deviceTypes: ['碰一下云音箱', '鑫如意', '扫码王'] },
  { id: '10', createTime: '2026-05-27 10:09:00', merchantName: '重庆山城建设工程有限公司', merchantAbbr: 'S10', merchantType: '企业', operatingName: '经营10', contactPerson: '人10', contactPhone: '13800000010', aggregatedMerchantId: '1928374651928374', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13800000010', channel: '乐刷', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人10' },
  { id: '11', createTime: '2026-05-27 10:10:00', merchantName: '天津渤海金融服务有限公司', merchantAbbr: 'S11', merchantType: '个体户', operatingName: '经营11', contactPerson: '人11', contactPhone: '13800000011', aggregatedMerchantId: '6574839206574839', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13800000011', channel: '乐刷', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人11' },
  { id: '12', createTime: '2026-05-27 10:11:00', merchantName: '苏州园林设计研究院', merchantAbbr: 'S12', merchantType: '个体户', operatingName: '经营12', contactPerson: '人12', contactPhone: '13800000012', aggregatedMerchantId: '3849201756093849', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000012', channel: '乐刷', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人12' },
  { id: '13', createTime: '2026-05-27 10:12:00', merchantName: '青岛海洋渔业开发有限公司', merchantAbbr: 'S13', merchantType: '个体户', operatingName: '经营13', contactPerson: '人13', contactPhone: '13800000013', aggregatedMerchantId: '7260918374609183', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13800000013', channel: '乐刷', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人13' },
  { id: '14', createTime: '2026-05-27 10:13:00', merchantName: '厦门海峡航运有限公司', merchantAbbr: 'S14', merchantType: '个人', operatingName: '经营14', contactPerson: '人14', contactPhone: '13800000014', aggregatedMerchantId: '5647382910564738', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000014', channel: '乐刷', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人14' },
  // 富友
  { id: '15', createTime: '2026-05-28 10:00:00', merchantName: '长沙湘江智能制造有限公司', merchantAbbr: 'S15', merchantType: '企业', operatingName: '经营15', contactPerson: '人15', contactPhone: '13700000015', aggregatedMerchantId: '9182736450918273', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13700000015', channel: '富友', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人15' },
  { id: '16', createTime: '2026-05-28 10:01:00', merchantName: '郑州中原农业科技发展有限公司', merchantAbbr: 'S16', merchantType: '企业', operatingName: '经营16', contactPerson: '人16', contactPhone: '13700000016', aggregatedMerchantId: '8374609751837460', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13700000016', channel: '富友', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人16' },
  { id: '17', createTime: '2026-05-28 10:02:00', merchantName: '济南齐鲁医药连锁有限公司', merchantAbbr: 'S17', merchantType: '企业', operatingName: '经营17', contactPerson: '人17', contactPhone: '13700000017', aggregatedMerchantId: '1928374650192837', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13700000017', channel: '富友', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关停', onboardingTime: '', wechatPush: '绑定', legalPerson: '人17' },
  { id: '18', createTime: '2026-05-28 10:03:00', merchantName: '沈阳东北重工机械有限公司', merchantAbbr: 'S18', merchantType: '个体户', operatingName: '经营18', contactPerson: '人18', contactPhone: '13700000018', aggregatedMerchantId: '6574839201657483', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13700000018', channel: '富友', auditStatus: '审核通过', thirdPartyMerchantId: '800000018', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-28 10:09:00', wechatPush: '绑定', legalPerson: '人18', deviceTypes: [] },
  { id: '19', createTime: '2026-05-28 10:04:00', merchantName: '大连港湾国际贸易有限公司', merchantAbbr: 'S19', merchantType: '个体户', operatingName: '经营19', contactPerson: '人19', contactPhone: '13700000019', aggregatedMerchantId: '3849201756384920', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13700000019', channel: '富友', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人19' },
  { id: '20', createTime: '2026-05-28 10:05:00', merchantName: '哈尔滨冰雪旅游开发公司', merchantAbbr: 'S20', merchantType: '个体户', operatingName: '经营20', contactPerson: '人20', contactPhone: '13700000020', aggregatedMerchantId: '7260918374726091', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13700000020', channel: '富友', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人20' },
  { id: '21', createTime: '2026-05-28 10:06:00', merchantName: '长春一汽零部件供应公司', merchantAbbr: 'S21', merchantType: '个人', operatingName: '经营21', contactPerson: '人21', contactPhone: '13700000021', aggregatedMerchantId: '5647382912564738', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13700000021', channel: '富友', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人21' },
  // 银盛
  { id: '22', createTime: '2026-05-28 10:07:00', merchantName: '石家庄华北建材批发市场', merchantAbbr: 'S22', merchantType: '企业', operatingName: '经营22', contactPerson: '人22', contactPhone: '13600000022', aggregatedMerchantId: '9182736452918273', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600000022', channel: '银盛', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人22' },
  { id: '23', createTime: '2026-05-28 10:08:00', merchantName: '太原晋商金融服务公司', merchantAbbr: 'S23', merchantType: '企业', operatingName: '经营23', contactPerson: '人23', contactPhone: '13600000023', aggregatedMerchantId: '8374609752837460', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13600000023', channel: '银盛', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人23' },
  { id: '24', createTime: '2026-05-28 10:09:00', merchantName: '呼和浩特草原牧业发展有限公司', merchantAbbr: 'S24', merchantType: '企业', operatingName: '经营24', contactPerson: '人24', contactPhone: '13600000024', aggregatedMerchantId: '1928374652192837', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13600000024', channel: '银盛', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人24' },
  { id: '25', createTime: '2026-05-28 10:10:00', merchantName: '乌鲁木齐西域贸易公司', merchantAbbr: 'S25', merchantType: '个体户', operatingName: '经营25', contactPerson: '人25', contactPhone: '13600000025', aggregatedMerchantId: '6574839202657483', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13600000025', channel: '银盛', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人25' },
  { id: '26', createTime: '2026-05-28 10:11:00', merchantName: '兰州黄河水利建设公司', merchantAbbr: 'S26', merchantType: '个体户', operatingName: '经营26', contactPerson: '人26', contactPhone: '13600000026', aggregatedMerchantId: '3849201757384920', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13600000026', channel: '银盛', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关停', onboardingTime: '', wechatPush: '绑定', legalPerson: '人26' },
  { id: '27', createTime: '2026-05-28 10:12:00', merchantName: '银川西夏文化旅游公司', merchantAbbr: 'S27', merchantType: '个体户', operatingName: '经营27', contactPerson: '人27', contactPhone: '13600000027', aggregatedMerchantId: '7260918375726091', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13600000027', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000027', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-29 10:09:00', wechatPush: '绑定', legalPerson: '人27', rateType: 'flexible' },
  { id: '28', createTime: '2026-05-28 10:13:00', merchantName: '西宁青藏高原特产公司', merchantAbbr: 'S28', merchantType: '个人', operatingName: '经营28', contactPerson: '人28', contactPhone: '13600000028', aggregatedMerchantId: '5647382913564738', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13600000028', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000028', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-28 10:13:00', lastTransactionTime: '2026-09-01 10:00:00', wechatPush: '绑定', legalPerson: '人28' },
  // 国通
  { id: '29', createTime: '2026-05-29 10:00:00', merchantName: '拉萨雪域高原旅游公司', merchantAbbr: 'S29', merchantType: '企业', operatingName: '经营29', contactPerson: '人29', contactPhone: '13500000029', aggregatedMerchantId: '9182736453918273', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000029', channel: '国通', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人29' },
  { id: '30', createTime: '2026-05-29 10:01:00', merchantName: '昆明春城花卉种植公司', merchantAbbr: 'S30', merchantType: '企业', operatingName: '经营30', contactPerson: '人30', contactPhone: '13500000030', aggregatedMerchantId: '8374609753837460', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13500000030', channel: '国通', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人30' },
  { id: '31', createTime: '2026-05-29 10:02:00', merchantName: '南宁东盟贸易发展有限公司', merchantAbbr: 'S31', merchantType: '企业', operatingName: '经营31', contactPerson: '人31', contactPhone: '13500000031', aggregatedMerchantId: '1928374653192837', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13500000031', channel: '国通', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人31' },
  { id: '32', createTime: '2026-05-29 10:03:00', merchantName: '贵阳黔山矿产资源公司', merchantAbbr: 'S32', merchantType: '个体户', operatingName: '经营32', contactPerson: '人32', contactPhone: '13500000032', aggregatedMerchantId: '6574839203657483', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13500000032', channel: '国通', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人32' },
  { id: '33', createTime: '2026-05-29 10:04:00', merchantName: '海口南海渔业开发有限公司', merchantAbbr: 'S33', merchantType: '个体户', operatingName: '经营33', contactPerson: '人33', contactPhone: '13500000033', aggregatedMerchantId: '3849201758384920', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000033', channel: '国通', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人33' },
  { id: '34', createTime: '2026-05-29 10:05:00', merchantName: '福州闽江航运有限公司', merchantAbbr: 'S34', merchantType: '个体户', operatingName: '经营34', contactPerson: '人34', contactPhone: '13500000034', aggregatedMerchantId: '7260918376726091', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13500000034', channel: '国通', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人34' },
  { id: '35', createTime: '2026-05-29 10:06:00', merchantName: '南昌赣江物流有限公司', merchantAbbr: 'S35', merchantType: '个人', operatingName: '经营35', contactPerson: '人35', contactPhone: '13500000035', aggregatedMerchantId: '5647382914564738', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000035', channel: '国通', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关停', onboardingTime: '', wechatPush: '绑定', legalPerson: '人35' },
  // 中投
  { id: '43', createTime: '2026-05-30 10:00:00', merchantName: '台州沿海渔业公司', merchantAbbr: 'S43', merchantType: '企业', operatingName: '经营43', contactPerson: '人43', contactPhone: '13300000043', aggregatedMerchantId: '9182736455918273', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13300000043', channel: '中投', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人43' },
  { id: '44', createTime: '2026-05-30 10:01:00', merchantName: '湖州丝绸纺织公司', merchantAbbr: 'S44', merchantType: '企业', operatingName: '经营44', contactPerson: '人44', contactPhone: '13300000044', aggregatedMerchantId: '8374609755837460', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13300000044', channel: '中投', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关停', onboardingTime: '', wechatPush: '绑定', legalPerson: '人44' },
  { id: '45', createTime: '2026-05-30 10:02:00', merchantName: '衢州绿色农产品公司', merchantAbbr: 'S45', merchantType: '企业', operatingName: '经营45', contactPerson: '人45', contactPhone: '13300000045', aggregatedMerchantId: '1928374655192837', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13300000045', channel: '中投', auditStatus: '审核通过', thirdPartyMerchantId: '800000045', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-30 10:09:00', wechatPush: '绑定', legalPerson: '人45', rateType: 'flexible' },
  { id: '46', createTime: '2026-05-30 10:03:00', merchantName: '丽水生态旅游开发公司', merchantAbbr: 'S46', merchantType: '个体户', operatingName: '经营46', contactPerson: '人46', contactPhone: '13300000046', aggregatedMerchantId: '6574839205657483', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13300000046', channel: '中投', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人46' },
  { id: '47', createTime: '2026-05-30 10:04:00', merchantName: '舟山海岛旅游公司', merchantAbbr: 'S47', merchantType: '个体户', operatingName: '经营47', contactPerson: '人47', contactPhone: '13300000047', aggregatedMerchantId: '3849201760384920', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13300000047', channel: '中投', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人47' },
  { id: '48', createTime: '2026-05-30 10:05:00', merchantName: '珠海横琴金融服务公司', merchantAbbr: 'S48', merchantType: '个体户', operatingName: '经营48', contactPerson: '人48', contactPhone: '13300000048', aggregatedMerchantId: '7260918378726091', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13300000048', channel: '中投', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人48' },
  { id: '49', createTime: '2026-05-30 10:06:00', merchantName: '东莞制造业供应链公司', merchantAbbr: 'S49', merchantType: '个人', operatingName: '经营49', contactPerson: '人49', contactPhone: '13300000049', aggregatedMerchantId: '5647382916564738', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13300000049', channel: '中投', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人49' },
  // 拉卡拉
  { id: '50', createTime: '2026-05-30 10:07:00', merchantName: '佛山陶瓷艺术公司', merchantAbbr: 'S50', merchantType: '企业', operatingName: '经营50', contactPerson: '人50', contactPhone: '13200000050', aggregatedMerchantId: '9182736456918273', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13200000050', channel: '拉卡拉', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人50' },
  { id: '51', createTime: '2026-05-30 10:08:00', merchantName: '中山灯饰照明公司', merchantAbbr: 'S51', merchantType: '企业', operatingName: '经营51', contactPerson: '人51', contactPhone: '13200000051', aggregatedMerchantId: '8374609756837460', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13200000051', channel: '拉卡拉', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人51' },
  { id: '52', createTime: '2026-05-30 10:09:00', merchantName: '惠州电子信息产业公司', merchantAbbr: 'S52', merchantType: '企业', operatingName: '经营52', contactPerson: '人52', contactPhone: '13200000052', aggregatedMerchantId: '1928374656192837', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13200000052', channel: '拉卡拉', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人52' },
  { id: '53', createTime: '2026-05-30 10:10:00', merchantName: '江门五金制品公司', merchantAbbr: 'S53', merchantType: '个体户', operatingName: '经营53', contactPerson: '人53', contactPhone: '13200000053', aggregatedMerchantId: '6574839206657483', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13200000053', channel: '拉卡拉', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关停', onboardingTime: '', wechatPush: '绑定', legalPerson: '人53' },
  { id: '54', createTime: '2026-05-30 10:11:00', merchantName: '汕头经济特区贸易公司', merchantAbbr: 'S54', merchantType: '个体户', operatingName: '经营54', contactPerson: '人54', contactPhone: '13200000054', aggregatedMerchantId: '3849201761384920', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13200000054', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800000054', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-30 10:12:00', wechatPush: '绑定', legalPerson: '人54', rateType: 'flexible' },
  { id: '55', createTime: '2026-05-30 10:13:00', merchantName: '湛江海洋资源开发公司', merchantAbbr: 'S55', merchantType: '个体户', operatingName: '经营55', contactPerson: '人55', contactPhone: '13200000055', aggregatedMerchantId: '7260918379726091', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13200000055', channel: '拉卡拉', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人55' },
  { id: '56', createTime: '2026-05-30 10:14:00', merchantName: '茂名石油化工公司', merchantAbbr: 'S56', merchantType: '个人', operatingName: '经营56', contactPerson: '人56', contactPhone: '13200000056', aggregatedMerchantId: '5647382917564738', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13200000056', channel: '拉卡拉', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人56' },
  // 兴业自收单（仅个体户+对私法人）；报名活动为兴业银行西安分行，可用于「批量修改审核状态」测试
  { id: '57', createTime: '2026-06-01 10:00:00', merchantName: '肇庆端砚文化产业公司', merchantAbbr: 'S57', merchantType: '个体户', operatingName: '经营57', contactPerson: '人57', contactPhone: '13100000057', aggregatedMerchantId: '9182736457918273', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13100000057', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人57', signupActivity: '兴业银行西安分行' },
  // 平安自收单（仅个体户+对私法人）
  { id: '58', createTime: '2026-06-01 10:01:00', merchantName: '清远生态旅游公司', merchantAbbr: 'S58', merchantType: '个体户', operatingName: '经营58', contactPerson: '人58', contactPhone: '13000000058', aggregatedMerchantId: '8374609757837460', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13000000058', channel: '平安自收单', auditStatus: '审核通过', thirdPartyMerchantId: '800000058', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-01 10:02:00', wechatPush: '绑定', legalPerson: '人58' },
  // 兴业自收单（14条：7种审核状态各2条；报名活动郑州/西安各7条；设备信息碰一下云音箱/扫码王各7条）
  { id: '59', createTime: '2026-06-02 09:00:00', merchantName: '韶关有色金属公司', merchantAbbr: 'S59', merchantType: '个体户', operatingName: '经营59', contactPerson: '人59', contactPhone: '13500000059', aggregatedMerchantId: '1928374657192837', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000059', channel: '兴业自收单', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人59', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '60', createTime: '2026-06-02 09:01:00', merchantName: '阳江刀剪制造公司', merchantAbbr: 'S60', merchantType: '个体户', operatingName: '经营60', contactPerson: '人60', contactPhone: '13500000060', aggregatedMerchantId: '6574839207657483', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000060', channel: '兴业自收单', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人60', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '61', createTime: '2026-06-02 09:02:00', merchantName: '云浮石材加工公司', merchantAbbr: 'S61', merchantType: '个体户', operatingName: '经营61', contactPerson: '人61', contactPhone: '13500000061', aggregatedMerchantId: '3849201762384920', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000061', channel: '兴业自收单', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人61', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '62', createTime: '2026-06-02 09:03:00', merchantName: '汕尾渔业合作社', merchantAbbr: 'S62', merchantType: '个体户', operatingName: '经营62', contactPerson: '人62', contactPhone: '13500000062', aggregatedMerchantId: '7260918380726091', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000062', channel: '兴业自收单', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人62', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '63', createTime: '2026-06-02 09:04:00', merchantName: '河源水资源开发公司', merchantAbbr: 'S63', merchantType: '个体户', operatingName: '经营63', contactPerson: '人63', contactPhone: '13500000063', aggregatedMerchantId: '5647382918564738', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000063', channel: '兴业自收单', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人63', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '64', createTime: '2026-06-02 09:05:00', merchantName: '梅州客家文化传播公司', merchantAbbr: 'S64', merchantType: '个体户', operatingName: '经营64', contactPerson: '人64', contactPhone: '13500000064', aggregatedMerchantId: '9182736458918273', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000064', channel: '兴业自收单', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人64', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '65', createTime: '2026-06-02 09:06:00', merchantName: '潮州陶瓷工艺公司', merchantAbbr: 'S65', merchantType: '个体户', operatingName: '经营65', contactPerson: '人65', contactPhone: '13500000065', aggregatedMerchantId: '8374609758837460', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000065', channel: '兴业自收单', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人65', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '66', createTime: '2026-06-02 09:07:00', merchantName: '揭阳五金不锈钢公司', merchantAbbr: 'S66', merchantType: '个体户', operatingName: '经营66', contactPerson: '人66', contactPhone: '13500000066', aggregatedMerchantId: '1928374658192837', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000066', channel: '兴业自收单', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人66', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '67', createTime: '2026-06-02 09:08:00', merchantName: '南宁东盟跨境贸易公司', merchantAbbr: 'S67', merchantType: '个体户', operatingName: '经营67', contactPerson: '人67', contactPhone: '13500000067', aggregatedMerchantId: '6574839208657483', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000067', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人67', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '68', createTime: '2026-06-02 09:09:00', merchantName: '柳州汽车制造配套公司', merchantAbbr: 'S68', merchantType: '个体户', operatingName: '经营68', contactPerson: '人68', contactPhone: '13500000068', aggregatedMerchantId: '3849201763384920', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000068', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人68', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '69', createTime: '2026-06-02 09:10:00', merchantName: '桂林山水旅游开发公司', merchantAbbr: 'S69', merchantType: '个体户', operatingName: '经营69', contactPerson: '人69', contactPhone: '13500000069', aggregatedMerchantId: '7260918381726091', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000069', channel: '兴业自收单', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人69', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '70', createTime: '2026-06-02 09:11:00', merchantName: '北海远洋深海渔业开发有限公司', merchantAbbr: 'S70', merchantType: '个体户', operatingName: '经营70', contactPerson: '人70', contactPhone: '13500000070', aggregatedMerchantId: '5647382919564738', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000070', channel: '兴业自收单', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人70', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '71', createTime: '2026-06-02 09:12:00', merchantName: '三亚热带旅游开发公司', merchantAbbr: 'S71', merchantType: '个体户', operatingName: '经营71', contactPerson: '人71', contactPhone: '13500000071', aggregatedMerchantId: '9182736459918273', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000071', channel: '兴业自收单', auditStatus: '审核通过', thirdPartyMerchantId: '800000071', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-02 09:13:00', wechatPush: '绑定', legalPerson: '人71', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱', needCard: false },
  { id: '72', createTime: '2026-06-02 09:14:00', merchantName: '三沙海洋资源开发公司', merchantAbbr: 'S72', merchantType: '个体户', operatingName: '经营72', contactPerson: '人72', contactPhone: '13500000072', aggregatedMerchantId: '8374609759837460', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000072', channel: '兴业自收单', auditStatus: '审核通过', thirdPartyMerchantId: '800000072', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-02 09:15:00', wechatPush: '绑定', legalPerson: '人72', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  // [TEST-DATA] 自测导入三方商户信息用（与 CsvImportModal mockHeadOfficeData 的 101-104 对应）
  { id: '101', createTime: '2026-08-01 10:00:00', merchantName: '儋州热带农业公司', merchantAbbr: 'S101', merchantType: '企业', operatingName: '经营101', contactPerson: '人101', contactPhone: '13500000101', aggregatedMerchantId: '1928374659192837', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000101', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人101', businessLicense: 'L101TESTCODE', signupActivity: '兴业银行西安分行', deviceInfo: '碰一下云音箱' },
  { id: '102', createTime: '2026-08-02 10:00:00', merchantName: '儋州热带农业分公司', merchantAbbr: 'S102', merchantType: '企业', operatingName: '经营102', contactPerson: '人102', contactPhone: '13500000102', aggregatedMerchantId: '6574839209657483', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000102', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人102', businessLicense: 'L102TESTCODE', signupActivity: '兴业银行西安分行', deviceInfo: '碰一下云音箱' },
  { id: '103', createTime: '2026-08-03 10:00:00', merchantName: '五指山生态旅游公司', merchantAbbr: 'S103', merchantType: '企业', operatingName: '经营103', contactPerson: '人103', contactPhone: '13500000103', aggregatedMerchantId: '3849201764384920', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000103', channel: '兴业自收单', auditStatus: '审核通过', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人103', businessLicense: 'L103TESTCODE', signupActivity: '兴业银行郑州分行', deviceInfo: '扫码王' },
  { id: '104', createTime: '2026-08-04 10:00:00', merchantName: '文昌航天旅游公司', merchantAbbr: 'S104', merchantType: '企业', operatingName: '经营104', contactPerson: '人104', contactPhone: '13500000104', aggregatedMerchantId: '7260918382726091', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000104', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人104', businessLicense: 'L104错误代码', signupActivity: '兴业银行西安分行', deviceInfo: '碰一下云音箱' },
  { id: '106', createTime: '2026-08-06 10:00:00', merchantName: '万宁冲浪旅游开发公司', merchantAbbr: 'S106', merchantType: '企业', operatingName: '经营106', contactPerson: '人106', contactPhone: '13500000106', aggregatedMerchantId: '5647382920564738', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000106', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人106', businessLicense: 'L106TESTCODE', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  // [TEST-DATA] 重复商户：演示多条异常候选（同名称/证件号不同聚合商户号）
  { id: '201', createTime: '2026-08-03 11:00:00', merchantName: '五指山生态旅游公司', merchantAbbr: 'S201', merchantType: '企业', operatingName: '经营201', contactPerson: '人201', contactPhone: '13500000201', aggregatedMerchantId: '9182736451123456', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000201', channel: '兴业自收单', auditStatus: '审核驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人201', businessLicense: 'L103TESTCODE', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '202', createTime: '2026-08-03 12:00:00', merchantName: '五指山生态旅游公司', merchantAbbr: 'S202', merchantType: '企业', operatingName: '经营202', contactPerson: '人202', contactPhone: '13500000202', aggregatedMerchantId: '8374609752234567', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000202', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人202', businessLicense: 'L202TESTCODE', signupActivity: '兴业银行郑州分行', deviceInfo: '扫码王' },
  { id: '203', createTime: '2026-08-04 11:00:00', merchantName: '文昌航天旅游公司', merchantAbbr: 'S203', merchantType: '企业', operatingName: '经营203', contactPerson: '人203', contactPhone: '13500000203', aggregatedMerchantId: '1928374653345678', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000203', channel: '兴业自收单', auditStatus: '审核驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人203', businessLicense: 'L104TESTCODE', signupActivity: '兴业银行西安分行', deviceInfo: '碰一下云音箱' },
  // 华夏自收单-GT（仅支持个体工商户 + 对私法人）
  { id: '301', createTime: '2026-08-05 09:00:00', merchantName: '广州市天河区星月便利店（个体工商户）', merchantAbbr: 'S301', merchantType: '个体户', operatingName: '星月便利店', contactPerson: '陈星月', contactPhone: '13800000301', aggregatedMerchantId: '9182736450918301', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000301', channel: '华夏自收单-GT', auditStatus: '终审中', thirdPartyMerchantId: '', alipayMerchantId: '', wechatMerchantId: '', unionpayMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '陈星月', businessLicense: '91440101MA5DEMPL01', category1: '零售', category2: '综合百货', merchantRegion: '广东省-广州市-天河区', actualAddress: '广东省广州市天河区天河路123号', registeredAddress: '广东省广州市天河区天河路123号首层', branchName: '华夏银行广州天河支行', accountNumber: '6217003800001234567', deviceInfo: '碰一下云音箱' },
  { id: '302', createTime: '2026-08-05 09:15:00', merchantName: '成都市锦江区悦来茶楼', merchantAbbr: 'S302', merchantType: '个体户', operatingName: '悦来茶楼', contactPerson: '张悦来', contactPhone: '13800000302', aggregatedMerchantId: '8374609751838302', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000302', channel: '华夏自收单-GT', auditStatus: '终审中', thirdPartyMerchantId: '', alipayMerchantId: '', wechatMerchantId: '', unionpayMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '张悦来', businessLicense: '91510104MA6BMFXC02', category1: '餐饮', category2: '休闲茶饮', merchantRegion: '四川省-成都市-锦江区', actualAddress: '四川省成都市锦江区春熙路88号', registeredAddress: '四川省成都市锦江区春熙路88号二层', branchName: '华夏银行成都锦江支行', accountNumber: '6217003800002345678', deviceInfo: '扫码王' },
  { id: '303', createTime: '2026-08-05 09:30:00', merchantName: '杭州市西湖区云栖餐饮管理有限公司', merchantAbbr: 'S303', merchantType: '个体户', operatingName: '云栖餐饮', contactPerson: '赵云栖', contactPhone: '13800000303', aggregatedMerchantId: '1928374650198303', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000303', channel: '华夏自收单-GT', auditStatus: '终审中', thirdPartyMerchantId: '', alipayMerchantId: '', wechatMerchantId: '', unionpayMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '赵云栖', businessLicense: '91330106MA2GYQWX03', category1: '餐饮', category2: '正餐餐饮', merchantRegion: '浙江省-杭州市-西湖区', actualAddress: '浙江省杭州市西湖区文三路456号', registeredAddress: '浙江省杭州市西湖区文三路456号三楼', branchName: '华夏银行杭州西湖支行', accountNumber: '6217003800003456789', deviceInfo: '碰一下云音箱' },
  // [TEST-DATA] 华夏自收单-GT 异常数据模拟商户（税号或名称一致，可触发异常候选匹配）
  { id: '304', createTime: '2026-08-06 09:00:00', merchantName: '长沙市岳麓区湘味轩餐饮店', merchantAbbr: 'S304', merchantType: '个体户', operatingName: '湘味轩餐饮店', contactPerson: '刘湘味', contactPhone: '13800000304', aggregatedMerchantId: '9182736450918304', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000304', channel: '华夏自收单-GT', auditStatus: '终审中', thirdPartyMerchantId: '', alipayMerchantId: '', wechatMerchantId: '', unionpayMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '刘湘味', businessLicense: '91430104MA4PAKXH08', category1: '餐饮', category2: '正餐餐饮', merchantRegion: '湖南省-长沙市-岳麓区', actualAddress: '湖南省长沙市岳麓区麓谷大道66号', registeredAddress: '湖南省长沙市岳麓区麓谷大道66号一层', branchName: '华夏银行长沙分行营业部', accountNumber: '6217003800004567890', deviceInfo: '碰一下云音箱' },
  { id: '305', createTime: '2026-08-06 09:15:00', merchantName: '郑州市金水区豫丰隆百货商行', merchantAbbr: 'S305', merchantType: '个体户', operatingName: '豫丰隆百货', contactPerson: '王豫丰', contactPhone: '13800000305', aggregatedMerchantId: '8374609751838305', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000305', channel: '华夏自收单-GT', auditStatus: '审核驳回', thirdPartyMerchantId: '', alipayMerchantId: '', wechatMerchantId: '', unionpayMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '王豫丰', businessLicense: '91410105MA3XBJXJ09', category1: '零售', category2: '综合百货', merchantRegion: '河南省-郑州市-金水区', actualAddress: '河南省郑州市金水区花园路88号', registeredAddress: '河南省郑州市金水区花园路88号首层', branchName: '华夏银行郑州金水支行', accountNumber: '6217003800005678901', deviceInfo: '扫码王' },
  { id: '306', createTime: '2026-08-06 09:30:00', merchantName: '昆明市五华区滇味食品商贸有限公司', merchantAbbr: 'S306', merchantType: '个体户', operatingName: '滇味食品商贸', contactPerson: '杨滇味', contactPhone: '13800000306', aggregatedMerchantId: '1928374650198306', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000306', channel: '华夏自收单-GT', auditStatus: '终审中', thirdPartyMerchantId: '', alipayMerchantId: '', wechatMerchantId: '', unionpayMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '杨滇味', businessLicense: '91530102MA6XYZ8888', category1: '零售', category2: '食品饮料', merchantRegion: '云南省-昆明市-五华区', actualAddress: '云南省昆明市五华区人民中路168号', registeredAddress: '云南省昆明市五华区人民中路168号二层', branchName: '华夏银行昆明五华支行', accountNumber: '6217003800006789012', deviceInfo: '碰一下云音箱' },
  // 华夏自收单-GT 审核通过商户（便于即刻体验变更基础信息与更新商户号功能）
  { id: '307', createTime: '2026-08-07 10:00:00', merchantName: '洛阳市洛龙区盛唐文旅商行', merchantAbbr: 'S307', merchantType: '个体户', operatingName: '盛唐文旅商行', contactPerson: '李盛唐', contactPhone: '13800000307', aggregatedMerchantId: '9182736450918307', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000307', channel: '华夏自收单-GT', auditStatus: '审核通过', thirdPartyMerchantId: 'GT8800000307', alipayMerchantId: '20888800000307', wechatMerchantId: 'wx_gt_307', unionpayMerchantId: '802000000307', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-08-07 10:30:00', wechatPush: '绑定', legalPerson: '李盛唐', businessLicense: '91410300MA45HX0101', category1: '餐饮', category2: '正餐餐饮', merchantRegion: '河南省-洛阳市-洛龙区', actualAddress: '河南省洛阳市洛龙区开元大道101号', registeredAddress: '河南省洛阳市洛龙区开元大道101号一层', branchName: '华夏银行洛阳分行营业部', accountNumber: '6217003800001234567', deviceInfo: '碰一下云音箱' },
  // 演示用「已清除」状态商户（供「导入清除商户数据」演示异常-已清除场景，不出现在常规列表业务流）
  { id: '888', createTime: '2026-04-01 10:00:00', merchantName: '演示已清除商户科技有限公司', merchantAbbr: 'S888', merchantType: '企业', operatingName: '演示已清除', contactPerson: '演示人', contactPhone: '13900000888', aggregatedMerchantId: '8888888888888888', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900000888', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000888', merchantStatus: '已清除', transactionStatus: '关停', onboardingTime: '2026-04-01 10:30:00', wechatPush: '解绑', legalPerson: '演示法人', salesPerson: '演示员', teamName: '演示团队' },
  // 批量审核表示例申请（000005 批量清除商户）对应的系统商户，供清除商户表落地时匹配补全
  { id: '510', createTime: '2026-03-12 09:20:00', merchantName: '济南市泉城书店', merchantAbbr: 'S510', merchantType: '个体户', operatingName: '泉城书店', contactPerson: '杨文静', contactPhone: '13700000510', aggregatedMerchantId: '8392017564830051', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13700000510', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '830000051', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-03-12 09:50:00', wechatPush: '绑定', legalPerson: '杨文静', salesPerson: '马超', salesPersonAccount: '1350000010', teamName: '团队1', settlementType: 'T1' },
  { id: '511', createTime: '2026-03-15 14:10:00', merchantName: '洛阳市牡丹花坊', merchantAbbr: 'S511', merchantType: '个体户', operatingName: '牡丹花坊', contactPerson: '高秀兰', contactPhone: '13700000511', aggregatedMerchantId: '8392017564830052', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13700000511', channel: '乐刷', auditStatus: '审核通过', thirdPartyMerchantId: '830000052', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-03-15 14:40:00', wechatPush: '绑定', legalPerson: '高秀兰', salesPerson: '马超', salesPersonAccount: '1350000010', teamName: '团队1', settlementType: 'T1' },
  // ===== [TEST-DATA] D0/结算方式变更 专项测试数据（全部审核通过；每通道按已要求的结算周期各 2 条）=====
  // 易生：D1 / T1 / D0，各 2 条
  { id: '308', createTime: '2026-09-01 09:00:00', merchantName: '易生D1测试商户A', merchantAbbr: 'S308', merchantType: '企业', operatingName: '易生D1-A', contactPerson: '人308', contactPhone: '13900000308', aggregatedMerchantId: '8392017564839308', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900000308', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000308', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 09:30:00', lastTransactionTime: '2026-09-15 10:20:00', wechatPush: '绑定', legalPerson: '人308', settlementType: 'D1' },
  { id: '309', createTime: '2026-09-01 09:01:00', merchantName: '易生D1测试商户B', merchantAbbr: 'S309', merchantType: '企业', operatingName: '易生D1-B', contactPerson: '人309', contactPhone: '13900000309', aggregatedMerchantId: '8392017564839309', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13900000309', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000309', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 09:31:00', wechatPush: '绑定', legalPerson: '人309', settlementType: 'D1' },
  { id: '310', createTime: '2026-09-01 09:02:00', merchantName: '易生T1测试商户A', merchantAbbr: 'S310', merchantType: '企业', operatingName: '易生T1-A', contactPerson: '人310', contactPhone: '13900000310', aggregatedMerchantId: '8392017564839310', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900000310', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000310', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 09:32:00', lastTransactionTime: '2026-09-15 10:22:00', wechatPush: '绑定', legalPerson: '人310', settlementType: 'T1' },
  { id: '311', createTime: '2026-09-01 09:03:00', merchantName: '易生T1测试商户B', merchantAbbr: 'S311', merchantType: '企业', operatingName: '易生T1-B', contactPerson: '人311', contactPhone: '13900000311', aggregatedMerchantId: '8392017564839311', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13900000311', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000311', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 09:33:00', wechatPush: '绑定', legalPerson: '人311', settlementType: 'T1' },
  { id: '312', createTime: '2026-09-01 09:04:00', merchantName: '易生D1测试商户C', merchantAbbr: 'S312', merchantType: '企业', operatingName: '易生D1-C', contactPerson: '人312', contactPhone: '13900000312', aggregatedMerchantId: '8392017564839312', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900000312', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000312', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 09:34:00', lastTransactionTime: '2026-09-15 10:24:00', wechatPush: '绑定', legalPerson: '人312', settlementType: 'D1' },
  { id: '313', createTime: '2026-09-01 09:05:00', merchantName: '易生T1测试商户C', merchantAbbr: 'S313', merchantType: '企业', operatingName: '易生T1-C', contactPerson: '人313', contactPhone: '13900000313', aggregatedMerchantId: '8392017564839313', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13900000313', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000313', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 09:35:00', wechatPush: '绑定', legalPerson: '人313', settlementType: 'T1' },
  // 拉卡拉：D1 / D0，各 2 条
  { id: '314', createTime: '2026-09-01 10:00:00', merchantName: '拉卡拉D1测试商户A', merchantAbbr: 'S314', merchantType: '企业', operatingName: '拉卡拉D1-A', contactPerson: '人314', contactPhone: '13200000314', aggregatedMerchantId: '9182736456918314', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13200000314', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800000314', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 10:30:00', lastTransactionTime: '2026-09-16 10:30:00', wechatPush: '绑定', legalPerson: '人314', settlementType: 'D1' },
  { id: '315', createTime: '2026-09-01 10:01:00', merchantName: '拉卡拉D1测试商户B', merchantAbbr: 'S315', merchantType: '企业', operatingName: '拉卡拉D1-B', contactPerson: '人315', contactPhone: '13200000315', aggregatedMerchantId: '9182736456918315', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13200000315', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800000315', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 10:31:00', wechatPush: '绑定', legalPerson: '人315', settlementType: 'D1' },
  { id: '316', createTime: '2026-09-01 10:02:00', merchantName: '拉卡拉D1测试商户C', merchantAbbr: 'S316', merchantType: '企业', operatingName: '拉卡拉D1-C', contactPerson: '人316', contactPhone: '13200000316', aggregatedMerchantId: '9182736456918316', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13200000316', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800000316', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 10:32:00', lastTransactionTime: '2026-09-16 10:32:00', wechatPush: '绑定', legalPerson: '人316', settlementType: 'D1' },
  { id: '317', createTime: '2026-09-01 10:03:00', merchantName: '拉卡拉D1测试商户D', merchantAbbr: 'S317', merchantType: '企业', operatingName: '拉卡拉D1-D', contactPerson: '人317', contactPhone: '13200000317', aggregatedMerchantId: '9182736456918317', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13200000317', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800000317', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 10:33:00', wechatPush: '绑定', legalPerson: '人317', settlementType: 'D1' },
  // 国通：D1 / D0，各 2 条
  { id: '318', createTime: '2026-09-01 11:00:00', merchantName: '国通D1测试商户A', merchantAbbr: 'S318', merchantType: '企业', operatingName: '国通D1-A', contactPerson: '人318', contactPhone: '13500000318', aggregatedMerchantId: '9182736453918318', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000318', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000318', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 11:30:00', lastTransactionTime: '2026-09-17 10:30:00', wechatPush: '绑定', legalPerson: '人318', settlementType: 'D1' },
  { id: '319', createTime: '2026-09-01 11:01:00', merchantName: '国通D1测试商户B', merchantAbbr: 'S319', merchantType: '企业', operatingName: '国通D1-B', contactPerson: '人319', contactPhone: '13500000319', aggregatedMerchantId: '9182736453918319', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13500000319', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000319', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 11:31:00', wechatPush: '绑定', legalPerson: '人319', settlementType: 'D1' },
  { id: '320', createTime: '2026-09-01 11:02:00', merchantName: '国通D1测试商户C', merchantAbbr: 'S320', merchantType: '企业', operatingName: '国通D1-C', contactPerson: '人320', contactPhone: '13500000320', aggregatedMerchantId: '9182736453918320', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000320', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000320', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 11:32:00', lastTransactionTime: '2026-09-17 10:32:00', wechatPush: '绑定', legalPerson: '人320', settlementType: 'D1' },
  { id: '321', createTime: '2026-09-01 11:03:00', merchantName: '国通D1测试商户D', merchantAbbr: 'S321', merchantType: '企业', operatingName: '国通D1-D', contactPerson: '人321', contactPhone: '13500000321', aggregatedMerchantId: '9182736453918321', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13500000321', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000321', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 11:33:00', wechatPush: '绑定', legalPerson: '人321', settlementType: 'D1' },
  // 银盛：D1 / D0，各 2 条
  { id: '322', createTime: '2026-09-01 12:00:00', merchantName: '银盛D1测试商户A', merchantAbbr: 'S322', merchantType: '企业', operatingName: '银盛D1-A', contactPerson: '人322', contactPhone: '13600000322', aggregatedMerchantId: '9182736452918322', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600000322', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000322', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 12:30:00', lastTransactionTime: '2026-09-18 10:30:00', wechatPush: '绑定', legalPerson: '人322', settlementType: 'D1' },
  { id: '323', createTime: '2026-09-01 12:01:00', merchantName: '银盛D1测试商户B', merchantAbbr: 'S323', merchantType: '企业', operatingName: '银盛D1-B', contactPerson: '人323', contactPhone: '13600000323', aggregatedMerchantId: '9182736452918323', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13600000323', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000323', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 12:31:00', wechatPush: '绑定', legalPerson: '人323', settlementType: 'D1' },
  { id: '324', createTime: '2026-09-01 12:02:00', merchantName: '银盛D1测试商户C', merchantAbbr: 'S324', merchantType: '企业', operatingName: '银盛D1-C', contactPerson: '人324', contactPhone: '13600000324', aggregatedMerchantId: '9182736452918324', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600000324', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000324', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 12:32:00', lastTransactionTime: '2026-09-18 10:32:00', wechatPush: '绑定', legalPerson: '人324', settlementType: 'D1' },
  { id: '325', createTime: '2026-09-01 12:03:00', merchantName: '银盛D1测试商户D', merchantAbbr: 'S325', merchantType: '企业', operatingName: '银盛D1-D', contactPerson: '人325', contactPhone: '13600000325', aggregatedMerchantId: '9182736452918325', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13600000325', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000325', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-09-01 12:33:00', wechatPush: '绑定', legalPerson: '人325', settlementType: 'D1' },
  // ===== [TEST-DATA] 国通「变更结算方式」专项场景数据（均满足平台条件：入网>90天 + 近期有交易）=====
  // 场景1 人脸识别不通过：生成链接并识别后返回「不通过」，需重新获取链接
  { id: '326', createTime: '2026-09-01 13:00:00', merchantName: '国通场景-人脸不通过', merchantAbbr: 'S326', merchantType: '企业', operatingName: '国通人脸不通过', contactPerson: '人326', contactPhone: '13500000326', aggregatedMerchantId: '9182736453918326', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000326', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000326', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 13:30:00', lastTransactionTime: '2026-09-17 11:00:00', wechatPush: '绑定', legalPerson: '人326', settlementType: 'D1', faceVerifyFailed: true },
  // 场景2 有其它资料正在变更：需在「商户资料变更记录」中存在该商户进行中的记录（由下方种子逻辑写入）
  { id: '327', createTime: '2026-09-01 13:01:00', merchantName: '国通场景-其它变更中', merchantAbbr: 'S327', merchantType: '企业', operatingName: '国通其它变更中', contactPerson: '人327', contactPhone: '13500000327', aggregatedMerchantId: '9182736453918327', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000327', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000327', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 13:31:00', lastTransactionTime: '2026-09-17 11:01:00', wechatPush: '绑定', legalPerson: '人327', settlementType: 'D1' },
  // 场景3 曾开通D0后关闭、结算人未变：免人脸识别，直接显示「人脸识别已通过」
  { id: '328', createTime: '2026-09-01 13:02:00', merchantName: '国通场景-重开通免人脸', merchantAbbr: 'S328', merchantType: '企业', operatingName: '国通重开通免人脸', contactPerson: '人328', contactPhone: '13500000328', aggregatedMerchantId: '9182736453918328', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000328', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000328', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 13:32:00', lastTransactionTime: '2026-09-17 11:02:00', wechatPush: '绑定', legalPerson: '人328', settlementType: 'D1', d0Status: '已关闭', d0EverOpened: true, settlePersonChanged: false },
  // 场景4 曾开通D0后关闭、结算人已变：与正常开通一致，需人脸识别
  { id: '329', createTime: '2026-09-01 13:03:00', merchantName: '国通场景-重开通需人脸', merchantAbbr: 'S329', merchantType: '企业', operatingName: '国通重开通需人脸', contactPerson: '人329', contactPhone: '13500000329', aggregatedMerchantId: '9182736453918329', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000329', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000329', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 13:33:00', lastTransactionTime: '2026-09-17 11:03:00', wechatPush: '绑定', legalPerson: '人329', settlementType: 'D1', d0Status: '已关闭', d0EverOpened: true, settlePersonChanged: true },
  // 场景5 全部条件已满足、仅差人脸识别：入网>90天 + 连续交易>30天 + 无其它变更中，首次开通 D0
  //       → 弹窗内规则清单全部打对号，底部按钮为「获取人脸识别链接」，需完成识别后才能开通
  { id: '331', createTime: '2026-09-01 13:04:00', merchantName: '国通场景-仅差人脸识别', merchantAbbr: 'S331', merchantType: '企业', operatingName: '国通仅差人脸识别', contactPerson: '人331', contactPhone: '13500000331', aggregatedMerchantId: '9182736453918331', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000331', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800000331', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 13:34:00', lastTransactionTime: '2026-09-17 11:04:00', wechatPush: '绑定', legalPerson: '人331', settlementType: 'D1' },
  // ===== [TEST-DATA] 国通「费率变更」专项数据（灵活费率 → 费率可编辑，提交后写入商户资料变更记录）=====
  // 说明：rateType='flexible' 时「费率变更」页输入框可编辑；channelFee 表示商户当前生效费率
  //（未配置则回退为该通道默认费率），提交后按字段前后差异生成变更明细并在记录表新增「费率变更」记录。
  { id: '3421', createTime: '2026-05-04 15:00:00', merchantName: '国通灵活费率-费率可变更A', merchantAbbr: 'S3421', merchantType: '企业', operatingName: '国通费率变更-A', contactPerson: '人3421', contactPhone: '13500003421', aggregatedMerchantId: '9182736453919421', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500003421', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800003421', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 15:00:00', lastTransactionTime: '2026-11-20 10:00:00', wechatPush: '绑定', legalPerson: '人3421', settlementType: 'D1', rateType: 'flexible', channelFee: { wechatRate: '0.37', alipayRate: '0.36', douyinRate: '0.38', yunshanFlash1000DebitRate: '0.45', yunshanFlash1000DebitCap: '20', yunshanFlash1000CreditRate: '0.60', yunshanFlashOver1000DebitRate: '0.59', yunshanFlashOver1000DebitCap: '20', yunshanFlashOver1000CreditRate: '0.60' } },
  // 对照户：同样按国通灵活费率模拟值（T1 结算，页面可调范围提示一致）
  { id: '3422', createTime: '2026-05-04 15:01:00', merchantName: '国通灵活费率-费率可变更B', merchantAbbr: 'S3422', merchantType: '企业', operatingName: '国通费率变更-B', contactPerson: '人3422', contactPhone: '13500003422', aggregatedMerchantId: '9182736453919422', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13500003422', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800003422', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 15:01:00', lastTransactionTime: '2026-11-21 10:00:00', wechatPush: '绑定', legalPerson: '人3422', settlementType: 'T1', rateType: 'flexible', channelFee: { wechatRate: '0.37', alipayRate: '0.36', douyinRate: '0.38', yunshanFlash1000DebitRate: '0.45', yunshanFlash1000DebitCap: '20', yunshanFlash1000CreditRate: '0.60', yunshanFlashOver1000DebitRate: '0.59', yunshanFlashOver1000DebitCap: '20', yunshanFlashOver1000CreditRate: '0.60' } },
  // ===== [TEST-DATA] 银盛「变更结算方式」专项场景数据 =====
  // 场景 非首次开通D0：银盛仅限 1 次机会开通 D0，该商户已开通过 → 点击变更直接提示不可再次申请
  { id: '330', createTime: '2026-09-01 14:00:00', merchantName: '银盛场景-非首次开通D0', merchantAbbr: 'S330', merchantType: '企业', operatingName: '银盛非首次开通D0', contactPerson: '人330', contactPhone: '13600000330', aggregatedMerchantId: '9182736452918330', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600000330', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000330', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 14:30:00', lastTransactionTime: '2026-09-18 11:00:00', wechatPush: '绑定', legalPerson: '人330', settlementType: 'D1', d0Status: '已开通', d0EverOpened: true },
  // 场景 批量变更-非首次D0+灵活费率：曾开通过 D0 且为灵活费率 → 灵活费率可批量（对照户，仅单户变更有签约提醒）
  { id: '3417', createTime: '2026-05-04 10:04:00', merchantName: '银盛批量-非首次D0灵活费率', merchantAbbr: 'S3417', merchantType: '企业', operatingName: '银盛批量灵活费率', contactPerson: '人3417', contactPhone: '13600003417', aggregatedMerchantId: '9182736452919417', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600003417', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800003417', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 10:34:00', lastTransactionTime: '2026-10-20 11:04:00', wechatPush: '绑定', legalPerson: '人3417', settlementType: 'D1', d0Status: '已关闭', d0EverOpened: true, rateType: 'flexible' },
  // 场景 批量变更-非首次D0+固定费率：曾开通过 D0 且为固定费率 → 批量变更 D0 时可正常批量提交
  { id: '3418', createTime: '2026-05-04 10:05:00', merchantName: '银盛批量-非首次D0固定费率', merchantAbbr: 'S3418', merchantType: '企业', operatingName: '银盛批量固定费率', contactPerson: '人3418', contactPhone: '13600003418', aggregatedMerchantId: '9182736452919418', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13600003418', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800003418', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 10:35:00', lastTransactionTime: '2026-10-20 11:05:00', wechatPush: '绑定', legalPerson: '人3418', settlementType: 'D1', d0Status: '已关闭', d0EverOpened: true, rateType: 'fixed' },
  // ===== [TEST-DATA] 易生渠道「商户基本信息变更」专项数据（审核通过 → 操作列可见「变更」）=====
  { id: '901', createTime: '2026-10-19 10:00:00', merchantName: '商户信息变更易生', merchantAbbr: 'S901', merchantType: '个人', operatingName: '商户信息变更易生经营部', contactPerson: '张易生', contactPhone: '13900000901', aggregatedMerchantId: '8392017564839901', merchantNature: '个人', accountType: '对私法人', duoxinbaoAccount: '13900000901', salesPersonPhone: '13900000901', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000901', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 10:30:00', wechatPush: '绑定', legalPerson: '张易生', settlementType: 'T1' },
  { id: '902', createTime: '2026-10-19 10:01:00', merchantName: '普通商户信息变更易生', merchantAbbr: 'S902', merchantType: '企业', operatingName: '普通商户信息变更易生经营部', contactPerson: '李易生', contactPhone: '13900000902', aggregatedMerchantId: '8392017564839902', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900000902', salesPersonPhone: '13900000902', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800000902', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-01 10:35:00', wechatPush: '绑定', legalPerson: '李易生', settlementType: 'T1' },
  // ===== [TEST-DATA] 银盛渠道「商户基本信息变更」专项数据（审核通过 → 操作列可见「变更」）=====
  { id: '903', createTime: '2026-10-19 11:00:00', merchantName: '小微商户信息变更', merchantAbbr: 'S903', merchantType: '个人', operatingName: '小微商户信息变更经营部', contactPerson: '张小微', contactPhone: '13600000903', aggregatedMerchantId: '9182736452918903', merchantNature: '个人', accountType: '对私法人', duoxinbaoAccount: '13600000903', salesPersonPhone: '13600000903', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000903', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-02 10:30:00', wechatPush: '绑定', legalPerson: '张小微', settlementType: 'T1' },
  { id: '904', createTime: '2026-10-19 11:01:00', merchantName: '普通商户信息变更', merchantAbbr: 'S904', merchantType: '企业', operatingName: '普通商户信息变更经营部', contactPerson: '李银盛', contactPhone: '13600000904', aggregatedMerchantId: '9182736452918904', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600000904', salesPersonPhone: '13600000904', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000904', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-02 10:35:00', wechatPush: '绑定', legalPerson: '李银盛', settlementType: 'T1' },
  // ===== [TEST-DATA] 拉卡拉渠道「商户基本信息变更」专项数据（个人=小微商户信息变更 / 企业=普通商户信息变更）=====
  { id: '905', createTime: '2026-10-19 12:00:00', merchantName: '小微商户信息变更', merchantAbbr: 'S905', merchantType: '个人', operatingName: '小微商户信息变更经营部', contactPerson: '张小微', contactPhone: '13700000905', aggregatedMerchantId: '9182736451918905', merchantNature: '个人', accountType: '对私法人', duoxinbaoAccount: '13700000905', salesPersonPhone: '13700000905', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800000905', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-03 10:30:00', wechatPush: '绑定', legalPerson: '张小微', settlementType: 'T1' },
  { id: '906', createTime: '2026-10-19 12:01:00', merchantName: '普通商户信息变更', merchantAbbr: 'S906', merchantType: '企业', operatingName: '普通商户信息变更经营部', contactPerson: '李普通', contactPhone: '13700000906', aggregatedMerchantId: '9182736451918906', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13700000906', salesPersonPhone: '13700000906', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800000906', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-03 10:35:00', wechatPush: '绑定', legalPerson: '李普通', settlementType: 'T1' },
  // ===== [TEST-DATA] 结算周期专项：每通道「审核通过」商户，T1 且已满足开通D0条件 各 2 户 + D1 且已满足开通D0条件 各 2 户 =====
  // 易生：D1 且已满足开通D0条件（入网>90天 + 近期有交易） ×2
  { id: '3401', createTime: '2026-05-04 09:00:00', merchantName: '易生D1待开D0商户A', merchantAbbr: 'S3401', merchantType: '企业', operatingName: '易生D1待开D0-A', contactPerson: '人3401', contactPhone: '13900003401', aggregatedMerchantId: '8392017564839401', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900003401', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800003401', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 09:30:00', lastTransactionTime: '2026-10-20 10:00:00', wechatPush: '绑定', legalPerson: '人3401', settlementType: 'D1' },
  { id: '3402', createTime: '2026-05-04 09:01:00', merchantName: '易生D1待开D0商户B', merchantAbbr: 'S3402', merchantType: '企业', operatingName: '易生D1待开D0-B', contactPerson: '人3402', contactPhone: '13900003402', aggregatedMerchantId: '8392017564839402', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13900003402', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800003402', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 09:31:00', lastTransactionTime: '2026-10-20 10:01:00', wechatPush: '绑定', legalPerson: '人3402', settlementType: 'D1' },
  // 易生：非D0但满足开通D0条件（入网>90天 + 近期有交易） ×2
  { id: '3403', createTime: '2026-05-04 09:02:00', merchantName: '易生待开D0商户A', merchantAbbr: 'S3403', merchantType: '企业', operatingName: '易生待开D0-A', contactPerson: '人3403', contactPhone: '13900003403', aggregatedMerchantId: '8392017564839403', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900003403', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800003403', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 09:32:00', lastTransactionTime: '2026-10-20 10:02:00', wechatPush: '绑定', legalPerson: '人3403', settlementType: 'T1' },
  { id: '3404', createTime: '2026-05-04 09:03:00', merchantName: '易生待开D0商户B', merchantAbbr: 'S3404', merchantType: '企业', operatingName: '易生待开D0-B', contactPerson: '人3404', contactPhone: '13900003404', aggregatedMerchantId: '8392017564839404', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13900003404', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800003404', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 09:33:00', lastTransactionTime: '2026-10-20 10:03:00', wechatPush: '绑定', legalPerson: '人3404', settlementType: 'T1' },
  // 银盛：D1 且已满足开通D0条件 ×2
  { id: '3405', createTime: '2026-05-04 10:00:00', merchantName: '银盛D1待开D0商户A', merchantAbbr: 'S3405', merchantType: '企业', operatingName: '银盛D1待开D0-A', contactPerson: '人3405', contactPhone: '13600003405', aggregatedMerchantId: '9182736452919405', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600003405', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800003405', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 10:30:00', lastTransactionTime: '2026-10-20 11:00:00', wechatPush: '绑定', legalPerson: '人3405', settlementType: 'D1' },
  { id: '3406', createTime: '2026-05-04 10:01:00', merchantName: '银盛D1待开D0商户B', merchantAbbr: 'S3406', merchantType: '企业', operatingName: '银盛D1待开D0-B', contactPerson: '人3406', contactPhone: '13600003406', aggregatedMerchantId: '9182736452919406', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13600003406', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800003406', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 10:31:00', lastTransactionTime: '2026-10-20 11:01:00', wechatPush: '绑定', legalPerson: '人3406', settlementType: 'D1' },
  // 银盛：非D0但满足开通D0条件 ×2
  { id: '3407', createTime: '2026-05-04 10:02:00', merchantName: '银盛待开D0商户A', merchantAbbr: 'S3407', merchantType: '企业', operatingName: '银盛待开D0-A', contactPerson: '人3407', contactPhone: '13600003407', aggregatedMerchantId: '9182736452919407', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600003407', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800003407', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 10:32:00', lastTransactionTime: '2026-10-20 11:02:00', wechatPush: '绑定', legalPerson: '人3407', settlementType: 'T1' },
  { id: '3408', createTime: '2026-05-04 10:03:00', merchantName: '银盛待开D0商户B', merchantAbbr: 'S3408', merchantType: '企业', operatingName: '银盛待开D0-B', contactPerson: '人3408', contactPhone: '13600003408', aggregatedMerchantId: '9182736452919408', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13600003408', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800003408', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 10:33:00', lastTransactionTime: '2026-10-20 11:03:00', wechatPush: '绑定', legalPerson: '人3408', settlementType: 'T1' },
  // 拉卡拉：D1 且已满足开通D0条件 ×2
  { id: '3409', createTime: '2026-05-04 11:00:00', merchantName: '拉卡拉D1待开D0商户A', merchantAbbr: 'S3409', merchantType: '企业', operatingName: '拉卡拉D1待开D0-A', contactPerson: '人3409', contactPhone: '13200003409', aggregatedMerchantId: '9182736456919409', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13200003409', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800003409', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 11:30:00', lastTransactionTime: '2026-10-20 12:00:00', wechatPush: '绑定', legalPerson: '人3409', settlementType: 'D1' },
  { id: '3410', createTime: '2026-05-04 11:01:00', merchantName: '拉卡拉D1待开D0商户B', merchantAbbr: 'S3410', merchantType: '企业', operatingName: '拉卡拉D1待开D0-B', contactPerson: '人3410', contactPhone: '13200003410', aggregatedMerchantId: '9182736456919410', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13200003410', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800003410', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 11:31:00', lastTransactionTime: '2026-10-20 12:01:00', wechatPush: '绑定', legalPerson: '人3410', settlementType: 'D1' },
  // 拉卡拉：非D0但满足开通D0条件 ×2
  { id: '3411', createTime: '2026-05-04 11:02:00', merchantName: '拉卡拉待开D0商户A', merchantAbbr: 'S3411', merchantType: '企业', operatingName: '拉卡拉待开D0-A', contactPerson: '人3411', contactPhone: '13200003411', aggregatedMerchantId: '9182736456919411', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13200003411', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800003411', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 11:32:00', lastTransactionTime: '2026-10-20 12:02:00', wechatPush: '绑定', legalPerson: '人3411', settlementType: 'T1' },
  { id: '3412', createTime: '2026-05-04 11:03:00', merchantName: '拉卡拉待开D0商户B', merchantAbbr: 'S3412', merchantType: '企业', operatingName: '拉卡拉待开D0-B', contactPerson: '人3412', contactPhone: '13200003412', aggregatedMerchantId: '9182736456919412', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13200003412', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800003412', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 11:33:00', lastTransactionTime: '2026-10-20 12:03:00', wechatPush: '绑定', legalPerson: '人3412', settlementType: 'T1' },
  // 国通：D1 且已满足开通D0条件 ×2（d0Status 已关闭 + 曾开通 + 结算人未变，免人脸识别）
  { id: '3413', createTime: '2026-05-04 12:00:00', merchantName: '国通D1待开D0商户A', merchantAbbr: 'S3413', merchantType: '企业', operatingName: '国通D1待开D0-A', contactPerson: '人3413', contactPhone: '13500003413', aggregatedMerchantId: '9182736453919413', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500003413', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800003413', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 12:30:00', lastTransactionTime: '2026-10-20 13:00:00', wechatPush: '绑定', legalPerson: '人3413', settlementType: 'D1', d0Status: '已关闭', d0EverOpened: true, settlePersonChanged: false },
  { id: '3414', createTime: '2026-05-04 12:01:00', merchantName: '国通D1待开D0商户B', merchantAbbr: 'S3414', merchantType: '企业', operatingName: '国通D1待开D0-B', contactPerson: '人3414', contactPhone: '13500003414', aggregatedMerchantId: '9182736453919414', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13500003414', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800003414', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 12:31:00', lastTransactionTime: '2026-10-20 13:01:00', wechatPush: '绑定', legalPerson: '人3414', settlementType: 'D1', d0Status: '已关闭', d0EverOpened: true, settlePersonChanged: false },
  // 国通：非D0但满足开通D0条件 ×2（d0Status 已关闭 + 曾开通 + 结算人未变，免人脸识别）
  { id: '3415', createTime: '2026-05-04 12:02:00', merchantName: '国通待开D0商户A', merchantAbbr: 'S3415', merchantType: '企业', operatingName: '国通待开D0-A', contactPerson: '人3415', contactPhone: '13500003415', aggregatedMerchantId: '9182736453919415', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500003415', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800003415', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 12:32:00', lastTransactionTime: '2026-10-20 13:02:00', wechatPush: '绑定', legalPerson: '人3415', settlementType: 'T1', d0Status: '已关闭', d0EverOpened: true, settlePersonChanged: false },
  { id: '3416', createTime: '2026-05-04 12:03:00', merchantName: '国通待开D0商户B', merchantAbbr: 'S3416', merchantType: '企业', operatingName: '国通待开D0-B', contactPerson: '人3416', contactPhone: '13500003416', aggregatedMerchantId: '9182736453919416', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13500003416', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800003416', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-01 12:33:00', lastTransactionTime: '2026-10-20 13:03:00', wechatPush: '绑定', legalPerson: '人3416', settlementType: 'T1', d0Status: '已关闭', d0EverOpened: true, settlePersonChanged: false },
  // ===== [TEST-DATA] 18费率通道专项数据（详情页展示与国通一致）=====
  { id: '907', createTime: '2026-10-23 10:00:00', merchantName: '18费率通道小微商户', merchantAbbr: 'S907', merchantType: '个人', operatingName: '18费率通道小微经营部', contactPerson: '张十八', contactPhone: '13700000907', aggregatedMerchantId: '9182736451918907', merchantNature: '个人', accountType: '对私法人', duoxinbaoAccount: '13700000907', salesPersonPhone: '13700000907', channel: '18费率通道', auditStatus: '审核通过', thirdPartyMerchantId: '800000907', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-04 10:30:00', wechatPush: '绑定', legalPerson: '张十八', settlementType: 'T1' },
  { id: '908', createTime: '2026-10-23 10:01:00', merchantName: '18费率通道普通商户', merchantAbbr: 'S908', merchantType: '企业', operatingName: '18费率通道普通经营部', contactPerson: '李十八', contactPhone: '13700000908', aggregatedMerchantId: '9182736451918908', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13700000908', salesPersonPhone: '13700000908', channel: '18费率通道', auditStatus: '审核通过', thirdPartyMerchantId: '800000908', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-04 10:35:00', wechatPush: '绑定', legalPerson: '李十八', settlementType: 'T1' },
  // ===== [TEST-DATA] 通道切换演示商户：审核通过 + 正常 + 交易开启；仅出现在主列表，需手工提交切换后才进入「切换通道商户」页（channelSwitchDemo 标记，提交前不自动展示）=====
  { id: '8001', createTime: '2026-06-10 10:00:00', merchantName: '通道切换-易生测试商户A', merchantAbbr: 'SCS01', merchantType: '企业', operatingName: '通道切换易生A', contactPerson: '人8001', contactPhone: '13900008001', aggregatedMerchantId: '8392017564838001', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900008001', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800008001', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-10 10:30:00', wechatPush: '绑定', legalPerson: '人8001', channelSwitchDemo: true },
  { id: '8002', createTime: '2026-06-10 10:01:00', merchantName: '通道切换-乐刷测试商户B', merchantAbbr: 'SCS02', merchantType: '企业', operatingName: '通道切换乐刷B', contactPerson: '人8002', contactPhone: '13800008002', aggregatedMerchantId: '5728491036288002', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13800008002', channel: '乐刷', auditStatus: '审核通过', thirdPartyMerchantId: '800008002', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-10 10:31:00', wechatPush: '绑定', legalPerson: '人8002', channelSwitchDemo: true },
  { id: '8003', createTime: '2026-06-10 10:02:00', merchantName: '通道切换-国通测试商户C', merchantAbbr: 'SCS03', merchantType: '企业', operatingName: '通道切换国通C', contactPerson: '人8003', contactPhone: '13500008003', aggregatedMerchantId: '9182736453918003', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500008003', channel: '国通', auditStatus: '审核通过', thirdPartyMerchantId: '800008003', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-10 10:32:00', wechatPush: '绑定', legalPerson: '人8003', channelSwitchDemo: true },
  { id: '8004', createTime: '2026-06-10 10:03:00', merchantName: '通道切换-银盛测试商户D', merchantAbbr: 'SCS04', merchantType: '企业', operatingName: '通道切换银盛D', contactPerson: '人8004', contactPhone: '13600008004', aggregatedMerchantId: '9182736452918004', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13600008004', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800008004', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-10 10:33:00', wechatPush: '绑定', legalPerson: '人8004', channelSwitchDemo: true },
  { id: '8005', createTime: '2026-06-10 10:04:00', merchantName: '通道切换-拉卡拉测试商户E', merchantAbbr: 'SCS05', merchantType: '企业', operatingName: '通道切换拉卡拉E', contactPerson: '人8005', contactPhone: '13200008005', aggregatedMerchantId: '8374609756918005', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13200008005', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800008005', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-10 10:34:00', wechatPush: '绑定', legalPerson: '人8005', channelSwitchDemo: true },
  { id: '8006', createTime: '2026-06-10 10:05:00', merchantName: '通道切换-中投测试商户F', merchantAbbr: 'SCS06', merchantType: '企业', operatingName: '通道切换中投F', contactPerson: '人8006', contactPhone: '13300008006', aggregatedMerchantId: '1928374655198006', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13300008006', channel: '中投', auditStatus: '审核通过', thirdPartyMerchantId: '800008006', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-10 10:35:00', wechatPush: '绑定', legalPerson: '人8006', channelSwitchDemo: true },
  // ===== [TEST-DATA] 重新入网演示：主通道已审核通过，且「切换通道商户」中存在该商户审核通过的目标通道（见 reonboardChannels 演示记录）=====
  { id: '8101', createTime: '2026-04-08 09:30:00', merchantName: '重新入网-易生回归国通商户A', merchantAbbr: 'SRN01', merchantType: '企业', operatingName: '重新入网易生回归国通A', contactPerson: '人8101', contactPhone: '13900008101', aggregatedMerchantId: '9182736453918101', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900008101', channel: '易生', auditStatus: '审核通过', thirdPartyMerchantId: '800008101', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-08 10:00:00', wechatPush: '绑定', legalPerson: '人8101' },
  { id: '8102', createTime: '2026-04-09 09:40:00', merchantName: '重新入网-银盛回归拉卡拉商户B', merchantAbbr: 'SRN02', merchantType: '企业', operatingName: '重新入网银盛回归拉卡拉B', contactPerson: '人8102', contactPhone: '13900008102', aggregatedMerchantId: '9182736452918102', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13900008102', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800008102', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-04-09 10:00:00', wechatPush: '绑定', legalPerson: '人8102' },
];

/** 重新入网演示商户 id（用于固定其切换状态，避免被「切换中」演示数据覆盖） */
const REONBOARD_DEMO_MERCHANT_IDS = new Set(['8101', '8102']);

/** 城市 -> 省份/区域 映射（用于商户基本信息变更弹窗的地址类字段填充） */
const CITY_REGION_MAP: Record<string, { province: string; region: string }> = {
  北京: { province: '北京市', region: '朝阳区' },
  上海: { province: '上海市', region: '浦东新区' },
  广州: { province: '广东省', region: '天河区' },
  深圳: { province: '广东省', region: '南山区' },
  杭州: { province: '浙江省', region: '西湖区' },
  南京: { province: '江苏省', region: '江宁区' },
  成都: { province: '四川省', region: '高新区' },
  武汉: { province: '湖北省', region: '洪山区' },
  西安: { province: '陕西省', region: '雁塔区' },
  重庆: { province: '重庆市', region: '渝北区' },
  天津: { province: '天津市', region: '滨海新区' },
  苏州: { province: '江苏省', region: '工业园区' },
  青岛: { province: '山东省', region: '市南区' },
  厦门: { province: '福建省', region: '思明区' },
  长沙: { province: '湖南省', region: '岳麓区' },
  郑州: { province: '河南省', region: '金水区' },
  济南: { province: '山东省', region: '历下区' },
  沈阳: { province: '辽宁省', region: '浑南区' },
  大连: { province: '辽宁省', region: '甘井子区' },
  哈尔滨: { province: '黑龙江省', region: '南岗区' },
  长春: { province: '吉林省', region: '朝阳区' },
  石家庄: { province: '河北省', region: '长安区' },
  太原: { province: '山西省', region: '小店区' },
  呼和浩特: { province: '内蒙古自治区', region: '赛罕区' },
  乌鲁木齐: { province: '新疆维吾尔自治区', region: '天山区' },
  兰州: { province: '甘肃省', region: '城关区' },
  银川: { province: '宁夏回族自治区', region: '金凤区' },
  西宁: { province: '青海省', region: '城西区' },
  拉萨: { province: '西藏自治区', region: '城关区' },
  昆明: { province: '云南省', region: '五华区' },
  南宁: { province: '广西壮族自治区', region: '青秀区' },
  贵阳: { province: '贵州省', region: '观山湖区' },
  海口: { province: '海南省', region: '龙华区' },
  福州: { province: '福建省', region: '鼓楼区' },
  南昌: { province: '江西省', region: '红谷滩区' },
  合肥: { province: '安徽省', region: '蜀山区' },
  无锡: { province: '江苏省', region: '新吴区' },
  宁波: { province: '浙江省', region: '鄞州区' },
  温州: { province: '浙江省', region: '鹿城区' },
  嘉兴: { province: '浙江省', region: '南湖区' },
  绍兴: { province: '浙江省', region: '越城区' },
  金华: { province: '浙江省', region: '婺城区' },
  台州: { province: '浙江省', region: '椒江区' },
  湖州: { province: '浙江省', region: '吴兴区' },
  衢州: { province: '浙江省', region: '柯城区' },
  丽水: { province: '浙江省', region: '莲都区' },
  舟山: { province: '浙江省', region: '定海区' },
  珠海: { province: '广东省', region: '香洲区' },
  东莞: { province: '广东省', region: '南城街道' },
  佛山: { province: '广东省', region: '禅城区' },
  中山: { province: '广东省', region: '东区街道' },
  惠州: { province: '广东省', region: '惠城区' },
  江门: { province: '广东省', region: '蓬江区' },
  汕头: { province: '广东省', region: '龙湖区' },
  湛江: { province: '广东省', region: '赤坎区' },
  茂名: { province: '广东省', region: '茂南区' },
  肇庆: { province: '广东省', region: '端州区' },
  清远: { province: '广东省', region: '清城区' },
  韶关: { province: '广东省', region: '浈江区' },
  阳江: { province: '广东省', region: '江城区' },
  云浮: { province: '广东省', region: '云城区' },
  汕尾: { province: '广东省', region: '城区' },
  河源: { province: '广东省', region: '源城区' },
  梅州: { province: '广东省', region: '梅江区' },
  潮州: { province: '广东省', region: '湘桥区' },
  揭阳: { province: '广东省', region: '榕城区' },
  柳州: { province: '广西壮族自治区', region: '城中区' },
  桂林: { province: '广西壮族自治区', region: '七星区' },
  北海: { province: '广西壮族自治区', region: '海城区' },
  三亚: { province: '海南省', region: '吉阳区' },
  三沙: { province: '海南省', region: '西沙区' },
  儋州: { province: '海南省', region: '那大镇' },
  五指山: { province: '海南省', region: '通什镇' },
  文昌: { province: '海南省', region: '文城镇' },
  万宁: { province: '海南省', region: '万城镇' },
  洛阳: { province: '河南省', region: '洛龙区' },
};

const STREETS = ['望京路', '创新大道', '商务大道', '科技园路', '滨江路', '文华路', '工业路', '人民路'];
const STREET_NOS = ['12号', '88号', '156号', '230号', '301号', '56号', '99号', '168号'];
const BANKS = ['中国建设银行', '中国工商银行', '中国农业银行', '招商银行', '兴业银行'];

/** 根据商户名称推断行业类目 */
function inferCategory(name: string): { category1: string; category2: string } {
  const rules: [RegExp, string, string][] = [
    [/餐饮|美食|酒馆|咖啡/, '餐饮', '餐饮服务'],
    [/科技|网络|信息|智能|数据|软件|电子|精密/, '科技', '信息技术服务'],
    [/商贸|贸易|进出口|供应链|批发|零售|超市|市场|百货/, '批发零售', '批发零售业'],
    [/物流|运输|快递|航运|货运|港口/, '物流', '运输服务'],
    [/文化|传媒|影视|广告|旅游|旅行/, '文化', '文化艺术服务'],
    [/制造|机械|重工|汽车|五金|建材|石化|石油|化工/, '制造', '制造业'],
    [/农业|牧业|渔业|林业|种植|养殖|粮食|水产/, '农业', '农林牧渔业'],
    [/建设|工程|建筑|水利/, '建筑', '建筑业'],
    [/金融|保险|基金|投资|资本/, '金融', '金融服务'],
    [/医药|医疗|健康|连锁/, '医药', '医药零售'],
  ];
  for (const [re, category1, category2] of rules) {
    if (re.test(name)) return { category1, category2 };
  }
  return { category1: '零售', category2: '综合零售' };
}

/**
 * 为商户补充「商户基本信息变更」弹窗所需的扩展字段。
 * 生成规则基于已有字段推导，保证与系统内展示的数据保持一致：
 * - 注册名称 = 商户名称、开户人 = 联系人、预留电话 = 联系人电话、账号类型 = 既有账号类型、入网时间 = 创建时间
 */
function buildMerchantDetailFields(m: Merchant, i: number) {
  const mName = String(m?.merchantName || '');
  const city = Object.keys(CITY_REGION_MAP).find((c) => mName.includes(c)) || '北京';
  const { province, region } = CITY_REGION_MAP[city];
  const street = STREETS[i % STREETS.length];
  const streetNo = STREET_NOS[i % STREET_NOS.length];
  const addr = `${province}${region}${street}${streetNo}`;
  // 所属区域展示完整「省-市-区/县」（如 广东省湛江市赤坎区；直辖市为 北京市朝阳区）
  const regionName = province.endsWith('市') ? `${province}${region}` : `${province}${city}市${region}`;
  const { category1, category2 } = inferCategory(mName);
  const year = 1970 + (i % 30);
  const month = String((i % 12) + 1).padStart(2, '0');
  const day = String((i % 28) + 1).padStart(2, '0');
  const bankName = BANKS[i % BANKS.length];

  return {
    networkTime: m.networkTime ?? m.createTime,
    businessHours: m.businessHours ?? '08:30-21:00',
    category1: m.category1 ?? category1,
    category2: m.category2 ?? category2,
    expansionMethod: m.expansionMethod ?? ['业务员拓展', '三方商户推荐报备', '银行客户推荐'][i % 3],
    serviceProviderCode: m.serviceProviderCode ?? `SP${String(i + 1).padStart(6, '0')}`,
    salesPersonPhone: m.salesPersonPhone ?? `13500000${String((i % 10) + 1).padStart(2, '0')}`,
    bankManagerName: m.bankManagerName ?? `客户经理${(i % 8) + 1}`,
    bankManagerPhone: m.bankManagerPhone ?? `13800000${String((i % 8) + 1).padStart(2, '0')}`,
    businessType: m.businessType ?? m.merchantNature,
    registeredName: m.registeredName ?? m.merchantName,
    registeredAddress: m.registeredAddress ?? addr,
    merchantRegion: m.merchantRegion ?? regionName,
    actualAddress: m.actualAddress ?? addr,
    licenseExpiry: m.licenseExpiry ?? '2023-01-01 ~ 长期',
    idCardExpiry: m.idCardExpiry ?? '2023-01-01 ~ 2043-01-01',
    companyScale: m.companyScale ?? '0-50人',
    bankName: m.bankName ?? bankName,
    unionPayCode: m.unionPayCode ?? `105${String(5000 + i * 31).padStart(8, '0')}`,
    branchName: m.branchName ?? `${bankName}${city}${region}支行`,
    branchRegion: m.branchRegion ?? regionName,
    accountHolderName: m.accountHolderName ?? m.contactPerson,
    accountType: m.accountType,
    accountNumber: m.accountNumber ?? `6217${String(38000000 + i * 1317).padStart(10, '0')}`,
    idType: m.idType ?? '身份证',
    idNumber: m.idNumber ?? `410101${year}${month}${day}${String(100 + i).padStart(3, '0')}${i % 10}`,
    reservedPhone: m.reservedPhone ?? m.contactPhone,
    idAddress: m.idAddress ?? addr,
    thirdPartyMerchantId: m.thirdPartyMerchantId,
    alipayMerchantId: m.alipayMerchantId ?? (m.thirdPartyMerchantId ? `20888804${String(4980000 + i * 113).slice(0, 8)}` : undefined),
    wechatMerchantId: m.wechatMerchantId ?? (m.thirdPartyMerchantId ? `917908${String(660 + (i % 100)).padStart(3, '0')}` : undefined),
    unionpayMerchantId: m.unionpayMerchantId ?? (m.thirdPartyMerchantId ? m.thirdPartyMerchantId : undefined),
    // 抖音子商户号为国通通道特有：仅国通商户生成，其余通道不下发
    douyinMerchantId: m.douyinMerchantId ?? (m.thirdPartyMerchantId && m.channel === '国通' ? `71${String(8800000 + i * 97).slice(0, 9)}` : undefined),
  };
}

/** 当前时间字符串 yyyy-MM-dd HH:mm:ss */
function nowStr() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** 模拟调取三方接口查询返回的商户号（演示用，随机成功/失败并返回失败原因） */
function fetchThirdPartyMerchantId(): Promise<{ success: boolean; merchantId?: string; reason?: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const success = Math.random() > 0.3;
      if (success) {
        const ts = Date.now().toString().slice(-6);
        const rand = Math.floor(Math.random() * 9000 + 1000);
        resolve({ success: true, merchantId: `TP${ts}${rand}` });
      } else {
        const reasons = ['三方接口超时', '商户未在三方法系统中建档', '通道返回未知错误', '签名校验失败'];
        resolve({ success: false, reason: reasons[Math.floor(Math.random() * reasons.length)] });
      }
    }, 800);
  });
}

/** 模拟调取三方接口同步最新商户资料（兴业自收单「更新三方资料」，演示用随机成功/失败） */
function fetchThirdPartyInfo(): Promise<{ success: boolean; reason?: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const success = Math.random() > 0.3;
      if (success) {
        resolve({ success: true });
      } else {
        const reasons = ['三方接口超时', '通道返回未知错误', '签名校验失败'];
        resolve({ success: false, reason: reasons[Math.floor(Math.random() * reasons.length)] });
      }
    }, 800);
  });
}

const MERCHANT_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '企业', label: '企业' },
  { value: '个体户', label: '个体户' },
  { value: '个人', label: '个人' },
];

const AUDIT_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '待预检', label: '待预检' },
  { value: '预检中', label: '预检中' },
  { value: '预检驳回', label: '预检驳回' },
  { value: '待签约', label: '待签约' },
  { value: '终审中', label: '终审中' },
  { value: '终审驳回', label: '终审驳回' },
  { value: '终审拒绝', label: '终审拒绝' },
  { value: '终审转人工', label: '终审转人工' },
  { value: '审核通过', label: '审核通过' },
  { value: '未提交', label: '未提交' },
];

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '易生', label: '易生' },
  { value: '乐刷', label: '乐刷' },
  { value: '富友', label: '富友' },
  { value: '银盛', label: '银盛' },
  { value: '国通', label: '国通' },
  { value: '易生特殊费率', label: '易生特殊费率' },
  { value: '中投', label: '中投' },
  { value: '兴业自收单', label: '兴业自收单' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '平安自收单', label: '平安自收单' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
  { value: '18费率通道', label: '18费率通道' },
];


// 为模拟数据补充「所属运营中心 / 所属分公司」（按索引轮转），便于体验列表新增字段
const OPERATION_CENTERS = ['华北运营中心', '华东运营中心', '华南运营中心', '华中运营中心'];
const BRANCH_COMPANIES = ['北京分公司', '上海分公司', '广州分公司', '深圳分公司'];
MOCK_MERCHANTS.forEach((m, i) => {
  if (m.operatingCenter == null) m.operatingCenter = OPERATION_CENTERS[i % OPERATION_CENTERS.length];
  if (m.branchCompany == null) m.branchCompany = BRANCH_COMPANIES[i % BRANCH_COMPANIES.length];
});

const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_MERCHANTS.map((_, i) => `团队${Math.floor(i / 6) + 1}`))].map(t => ({ value: t, label: t })),
];

const OPERATION_CENTER_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_MERCHANTS.map((m) => m.operatingCenter).filter(Boolean) as string[])].map((t) => ({ value: t, label: t })),
];
const BRANCH_COMPANY_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_MERCHANTS.map((m) => m.branchCompany).filter(Boolean) as string[])].map((t) => ({ value: t, label: t })),
];

const MERCHANT_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '正常', label: '正常' },
  { value: '已清除', label: '已清除' },
];

const TRANSACTION_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '开启', label: '开启' },
  { value: '关停', label: '关停' },
];

const SETTLEMENT_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: 'D0', label: 'D0' },
  { value: 'D1', label: 'D1' },
  { value: 'T1', label: 'T1' },
];

const SETTLEMENT_TYPES = ['T1', 'D1', 'D0'] as const;

/**
 * 为未显式指定结算周期的商户生成默认值（按通道支持的类型，排除 D0）。
 * 保证演示数据中不出现 D0，且 D1/T1 尽量平均。
 */
function defaultSettlementType(_channel: string | undefined, index: number): SettlementType {
  const pool: SettlementType[] = ['D1', 'T1'];
  return pool[index % pool.length];
}

/** 商户表设备类型模拟值：取商户表设备产品目录的「产品名称」 */
const DEVICE_TYPE_VALUES = DEVICE_PRODUCT_NAMES;

/** 历史设备类型（旧模拟值）→ 目录产品名称，保证旧数据也能落到目录口径 */
const LEGACY_DEVICE_TYPE_TO_PRODUCT: Record<string, string> = {
  碰一下云音箱: '碰一下云音箱Alihzrpyx',
  碰一下音箱: '碰一下云音箱Alihzrpyx',
  鑫如意: '碰一下云音箱Alihzrpyx',
  华智融云音箱: '华智融云音箱MDP810',
  云音箱: '华智融云音箱MDP810',
  纯码牌: '纯码牌MP001',
  扫码王: '扫码王MP0003',
  碰一下: '碰一下N7',
  插件: '插件chajian',
  '18码牌': '18码牌18MP',
  碰码牌: '哆鑫宝碰码牌pmp',
  哆鑫宝碰码牌: '哆鑫宝碰码牌pmp',
  华智融云打印机: '华智融云打印机NOP701',
  '哆鑫宝-大趋打印机': '华智融云打印机NOP701',
  云打印机: '华智融云打印机NOP701',
  D2单屏收银机: 'D2单屏收银机SM-D2',
  抖音点餐桌码: '抖音点餐桌码DY-DC',
  支付宝点餐桌码: '支付宝点餐码ZFB-DC',
};

/** 把任意历史设备类型名称归一为目录产品名称 */
function toCatalogProductName(name: string): string {
  const key = String(name || '').trim();
  if (!key) return key;
  if (getCatalogByProductName(key)) return key;
  return LEGACY_DEVICE_TYPE_TO_PRODUCT[key] || key;
}

/** 商户详情设备信息中带操作按钮的设备类型（每个商户至少绑定其中一种，便于演示操作列） */
const ACTIONABLE_DEVICE_TYPES = ['碰一下云音箱Alihzrpyx', '扫码王MP0003'];

export function ModifyPhoneModal({ merchant, onClose }: { merchant: Merchant, onClose: () => void }) {
  const [newPhone, setNewPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'changing' | 'changed' | 'refreshing' | 'refreshed'>('idle');
  const [copied, setCopied] = useState(false);

  const handleChangePhone = async () => {
    if (!/^\d{11}$/.test(newPhone)) return;
    setLoading(true);
    setStatus('changing');
    await new Promise(resolve => setTimeout(resolve, 1500));
    setLoading(false);
    setStatus('changed');
    
    // Simulate refreshing link
    setStatus('refreshing');
    await new Promise(resolve => setTimeout(resolve, 3000));
    setStatus('refreshed');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText('https://www.duoxinchuanglian.com/');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
      <div className="bg-white rounded-lg p-6 w-[400px]">
        <h3 className="text-lg font-medium mb-4">修改签约手机号</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-500 mb-1">原手机号</label>
            <input type="text" value={merchant.contactPhone} readOnly className="w-full border border-gray-300 rounded px-3 py-2 bg-gray-50" />
          </div>
          <div>
            <label className="block text-sm text-gray-500 mb-1">需变更手机号</label>
            <input 
              type="text" 
              maxLength={11}
              value={newPhone} 
              onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ''))}
              className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-primary-500" 
              placeholder="请输入11位数字"
            />
          </div>
        </div>

        {status === 'changed' && <div className="text-sm text-green-600 mt-4">已变更</div>}
        {status === 'refreshing' && <div className="text-sm text-gray-600 mt-4">正在刷新签约链接...</div>}
        {status === 'refreshed' && (
          <div className="mt-4 relative">
            {copied && <div className="absolute -top-10 left-0 right-0 bg-gray-700 text-white text-xs rounded px-2 py-1 text-center">已复制签约链接</div>}
            <div className="text-sm text-green-600">已刷新签约链接</div>
            <div className="flex items-center justify-between border border-gray-200 p-2 mt-2 bg-gray-50 rounded">
              <span className="text-sm text-gray-600 truncate">https://www.duoxinchuanglian.com/</span>
              <button 
                onClick={handleCopy}
                className="text-xs text-primary-600 hover:text-primary-800"
              >复制</button>
            </div>
          </div>
        )}

        <div className="flex justify-end space-x-2 mt-6">
          <button onClick={onClose} className="px-4 py-2 border rounded hover:bg-gray-50 text-sm">取消</button>
          <button 
            onClick={handleChangePhone}
            disabled={loading || !/^\d{11}$/.test(newPhone)}
            className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 text-sm disabled:bg-gray-400"
          >
            {loading ? '变更中...' : '变更'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MerchantList() {
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';
  const role = useAuthStore((s) => s.user?.role);
  const isAdmin = !role || /admin|管理|超级/i.test(role || '');
  const switchCtx: SwitchEligibilityCtx = { isAdmin, ownerName: operator };
  // 支付通道切换：弹窗/批量/CSV 圈选状态与 24h 限频集合
  const [switchModal, setSwitchModal] = useState<Merchant | null>(null);
  // 切换通道第一步：选择目标通道（先判定是否已入网，推荐直接切换）
  const [pickSwitchMerchant, setPickSwitchMerchant] = useState<Merchant | null>(null);
  const [switchMode, setSwitchMode] = useState<'switch' | 'reOnBoard'>('switch');
  const [switchInitTarget, setSwitchInitTarget] = useState('');
  const [batchSwitchOpen, setBatchSwitchOpen] = useState(false);
  const [channelTip, setChannelTip] = useState<string | null>(null);
  const [csvSelectOpen, setCsvSelectOpen] = useState(false);
  const [recentSwitchIds, setRecentSwitchIds] = useState<Set<string>>(new Set());

  // 不持久化商户数据：每次进入/刷新都使用初始 mock 数据，
  // 导入覆盖、审核驳回等操作仅存在于本次会话内存中，刷新即恢复，便于演示文件重复使用。
  // 「变更基础信息」保存的覆盖数据（MERCHANT_EDIT_OVERRIDES）会在此处合并，保证修改后的数据在列表页可见。
  const buildMerchants = buildAllMerchants;
  const [merchants, setMerchants] = useState<Merchant[]>(buildMerchants);
  const fetchMerchants = () => setMerchants(buildMerchants());
  // 更多筛选默认收起
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [filters, setFilters] = useState({
    merchantName: '',
    operatingName: '',
    merchantId: '',
    qrCodeId: '',
    aggregatedMerchantId: '',
    thirdPartyMerchantId: '',
    auditStatus: ['全部'],
    merchantStatus: '全部',
    transactionStatus: '全部',
    legalInfo: '',
    createDateStart: '',
    createDateEnd: '',
    onboardingDateStart: '',
    onboardingDateEnd: '',
    firstEntryDateStart: '',
    firstEntryDateEnd: '',
    duoxinbaoAccount: '',
    channel: ['全部'],
    merchantType: ['全部'],
    salesPerson: '',
    teamName: ['全部'],
    operatingCenter: ['全部'],
    branchCompany: ['全部'],
    settlementType: '全部',
    region: '全部',
    channelChangeStatus: '全部',
    enrolledChannelCountMin: '',
    enrolledChannelCountMax: '',
  });

  // 收起状态下已生效的「更多筛选」条件数量（用于提示用户存在隐藏条件）
  const hiddenFilterCount = [
    filters.merchantId,
    filters.qrCodeId,
    filters.transactionStatus !== '全部' ? filters.transactionStatus : '',
    filters.legalInfo,
    filters.createDateStart,
    filters.createDateEnd,
    filters.onboardingDateStart,
    filters.onboardingDateEnd,
    filters.firstEntryDateStart,
    filters.firstEntryDateEnd,
    filters.region !== '全部' ? filters.region : '',
    filters.channelChangeStatus !== '全部' ? filters.channelChangeStatus : '',
    ...filters.merchantType.filter((v) => v !== '全部'),
    filters.salesPerson,
    ...filters.teamName.filter((v) => v !== '全部'),
    ...filters.operatingCenter.filter((v) => v !== '全部'),
    ...filters.branchCompany.filter((v) => v !== '全部'),
    filters.settlementType !== '全部' ? filters.settlementType : '',
  ].filter(Boolean).length;

  // 切换通道提交后的起始审核状态：国通/银盛/兴业从终审中开始，其余（易生/平安/拉卡拉等）从待签约开始（与切换通道商户页一致）
  // —— 支付通道切换：发起 / 批量 / CSV 圈选 处理器 ——
  const handleConfirmSwitch = (
    id: string,
    target: string,
    opts?: { activity?: string; notify?: '展业端' | '商户端'; reOnboard?: boolean; fastApprove?: boolean },
  ) => {
    const submitTime = formatNow();
    const m = merchants.find((x) => x.id === id);
    // 24h 内「发起 + 重提」累计已达 3 次：提交前再校验一次，避免绕过菜单置灰
    if (m && isChannelSwitchLimitReached(m.id)) {
      showToast(SWITCH_LIMIT_TIP, 'error');
      return;
    }
    // 重新入网：生成切换通道商户记录，审核状态按渠道展示「待审核 / 待签约」
    if (m && opts?.reOnboard) {
      const auditStatus = routeReOnboardSubmit({ ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId }, target, operator, submitTime, opts?.activity, opts?.notify ?? '管理后台');
      setMerchants((prev) => prev.map((x) => x.id === id ? {
        ...x,
        channelChangeStatus: '待审核',
        targetChannel: target,
        channelChangeStep: `切换中·${target}`,
        channelChangeSubmitter: operator,
        channelChangeSubmitTime: submitTime,
        channelChangeSubmitSource: opts?.notify ?? '管理后台',
        notifyTarget: opts?.notify,
        channelSwitchAuditStatus: auditStatus,
      } : x));
      window.dispatchEvent(new CustomEvent(CHANNEL_SWITCH_CHANGED_EVENT));
      setRecentSwitchIds((prev) => new Set(prev).add(id));
      showToast(`已重新入网至「${target}」，切换通道记录审核状态：${auditStatus}`, 'success');
      return;
    }
    // 直接切换：目标通道为历史已入网通道，复用历史资质立即割接生效（不进入资料填写 / 终审 / 签约）
    if (m && opts?.fastApprove) {
      const recordStatus = routeDirectSwitchSubmit(
        { ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId },
        target,
        m.channel,
        operator,
        submitTime,
        opts?.activity,
        opts?.notify ?? '管理后台',
      );
      setMerchants((prev) => prev.map((x) => x.id === id ? {
        ...x,
        channel: target,
        channelChangeStatus: '无',
        targetChannel: target,
        channelChangeStep: `已切换·${target}`,
        channelChangeSubmitter: operator,
        channelChangeSubmitTime: submitTime,
        channelChangeSubmitSource: opts?.notify ?? '管理后台',
        notifyTarget: opts?.notify,
        channelSwitchAuditStatus: recordStatus,
      } : x));
      window.dispatchEvent(new CustomEvent(CHANNEL_SWITCH_CHANGED_EVENT));
      setRecentSwitchIds((prev) => new Set(prev).add(id));
      showToast(`已成功直接切换至【${target}】，收单与结算已即刻割接生效！`, 'success');
      return;
    }
    if (m) {
      // 本地即时反映「待审核」状态（不提前改通道，等待审核通过后由 override 落地）
      setMerchants((prev) => prev.map((x) => x.id === id ? {
        ...x,
        channelChangeStatus: '待审核',
        targetChannel: target,
        channelChangeStep: `切换中·${target}`,
        channelChangeSubmitter: operator,
        channelChangeSubmitTime: submitTime,
        channelChangeSubmitSource: opts?.notify ?? '管理后台',
        notifyTarget: opts?.notify,
      } : x));
      // 统一落库：写入切换通道商户 override + 生成商户预检记录（含所选活动）
      routeChannelSwitchSubmit({ ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId }, target, operator, submitTime, opts?.activity, opts?.notify ?? '管理后台');
    }
    // 广播事件，通知「切换通道商户」页（若已挂载）重新读取 override
    window.dispatchEvent(new CustomEvent(CHANNEL_SWITCH_CHANGED_EVENT));
    setRecentSwitchIds((prev) => new Set(prev).add(id));
    showToast('提交成功，已发消息通知商户配合后续事宜。', 'success');
  };
  const handleConfirmBatch = (ids: string[], target: string, activity?: string, notify?: '展业端' | '商户端') => {
    // 信任批量弹窗「匹配成功」已校验过的 id（口径与 checkChannelSwitchEligibility 一致：
    // 审核通过 / 待签约 / 终审驳回 / 预检驳回 / 待提交 / 未提交 等均可发起，不再二次限制为「审核通过」）
    const selected = merchants.filter((m) => ids.includes(m.id));
    // 24h 内「发起 + 重提」累计已达 3 次的商户：提交前再校验一次并跳过
    const limited = selected.filter((m) => isChannelSwitchLimitReached(m.id));
    const eligible = selected.filter((m) => !isChannelSwitchLimitReached(m.id));
    if (eligible.length === 0) {
      showToast(limited.length > 0 ? SWITCH_LIMIT_TIP : '所选商户均不符合通道切换条件，请检查审核状态', 'error');
      return;
    }
    const submitTime = formatNow();
    const switched = eligible;
    // 批量切换不判断目标通道是否已入网，统一按「重新入网」流程走（审核状态按渠道取值）
    const batchAuditStatus = switchReOnboardAudit(target);
    // 本地即时反映「待审核」状态（不提前改通道，等待审核通过后由 override 落地）
    setMerchants((prev) => prev.map((m) => (ids.includes(m.id)) ? {
      ...m,
      channelChangeStatus: '待审核',
      targetChannel: target,
      channelChangeStep: `切换中·${target}`,
      channelChangeSubmitter: operator,
      channelChangeSubmitTime: submitTime,
      channelChangeSubmitSource: notify ?? '管理后台',
      channelSwitchAuditStatus: batchAuditStatus,
      notifyTarget: notify,
    } : m));
    // 统一按重新入网链路落库（生成切换记录 + 商户预检，按渠道进入待审核/待签约）
    switched.forEach((m) => {
      const payload = { ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId };
      routeReOnboardSubmit(payload, target, operator, submitTime, activity, notify ?? '管理后台');
    });
    // 广播事件，通知「切换通道商户」页（若已挂载）重新读取 override
    window.dispatchEvent(new CustomEvent(CHANNEL_SWITCH_CHANGED_EVENT));
    setRecentSwitchIds((prev) => { const n = new Set(prev); eligible.forEach((m) => n.add(m.id)); return n; });
    // 批量切换不进入批量审核：提交后直接生成切换通道商户记录（待审核），走通道变更审核流
    showToast(
      limited.length > 0
        ? `已提交 ${switched.length} 户通道切换申请；${limited.length} 户${SWITCH_LIMIT_TIP}，已跳过。`
        : `已提交 ${switched.length} 户通道切换申请，已生成切换通道记录并通知商户配合后续事宜。`,
      limited.length > 0 ? 'error' : 'success',
    );
  };
  const handleCsvApply = (rows: { id: string; target: string; activity?: string }[]) => {
    if (rows.length === 0) {
      showToast('没有可导入的匹配商户', 'error');
      return;
    }
    const byId = new Map<string, Merchant>(merchants.map((m) => [m.id, m] as [string, Merchant]));
    const submitTime = formatNow();
    const switched: string[] = [];
    const skipped: string[] = [];
    const targetById = new Map<string, string>();
    rows.forEach((row) => {
      const m = byId.get(row.id);
      if (!m) return;
      // 提交前按统一规则复核（弹窗解析后数据可能变化，避免绕过条件）
      const check = validateChannelSwitchImportRow(m, row.target);
      if (!check.ok) {
        skipped.push(`${m.merchantName}：${check.reason || '不满足切换条件'}`);
        return;
      }
      // 导入批量切换不判断目标通道是否已入网，统一按「重新入网」流程落库
      const payload = { ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId };
      routeReOnboardSubmit(payload, check.target, operator, submitTime, row.activity, '管理后台');
      switched.push(row.id);
      targetById.set(row.id, check.target);
    });
    if (switched.length === 0) {
      showToast(`导入失败：${skipped.length} 条单据不满足切换条件（${skipped.slice(0, 2).join('；')}）`, 'error');
      return;
    }
    if (skipped.length > 0) {
      showToast(`已提交 ${switched.length} 条，跳过 ${skipped.length} 条不满足切换条件（${skipped.slice(0, 2).join('；')}）`, 'error');
    }
    // 即时反馈：主列表标记「待审核」
    setMerchants((prev) => prev.map((m) => (switched.includes(m.id)) ? {
      ...m,
      channelChangeStatus: '待审核',
      targetChannel: targetById.get(m.id) || m.targetChannel,
      channelChangeStep: `切换中·${targetById.get(m.id) || ''}`,
      channelChangeSubmitter: operator,
      channelChangeSubmitTime: submitTime,
      channelChangeSubmitSource: '管理后台',
      channelSwitchAuditStatus: switchReOnboardAudit(targetById.get(m.id) || m.channel),
    } : m));
    setSelectedIds((prev) => { const n = new Set(prev); switched.forEach((i) => n.add(i)); return n; });
    setRecentSwitchIds((prev) => { const n = new Set(prev); switched.forEach((i) => n.add(i)); return n; });
    // 广播事件，通知「切换通道商户」页（若已挂载）重新读取 override
    window.dispatchEvent(new CustomEvent(CHANNEL_SWITCH_CHANGED_EVENT));
    if (skipped.length === 0) {
      showToast('提交成功，已发消息通知商户配合后续事宜。', 'success');
    }
  };

  // 结算周期选项固定为全部 / D0 / D1 / T1（不再与所属通道联动）
  const settlementTypeOptions = SETTLEMENT_TYPE_OPTIONS;

  // 监听「商户资料变更审核」页审核通过关停交易申请 → 实际将商户交易状态置为关闭
  useEffect(() => {
    const handler = (e: Event) => {
      const ids = (e as CustomEvent<string[]>).detail || [];
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setMerchants((prev) => prev.map((m) => (idSet.has(m.id) ? { ...m, transactionStatus: '关停' } : m)));
      showToast(`已根据审核结果关停 ${ids.length} 户商户交易`, 'success');
    };
    window.addEventListener('close-transaction-approved', handler as EventListener);
    return () => window.removeEventListener('close-transaction-approved', handler as EventListener);
  }, []);

  // 监听「商户资料变更审核」页审核通过清除商户申请 → 实际将商户状态置为已清除
  useEffect(() => {
    const handler = (e: Event) => {
      const ids = (e as CustomEvent<string[]>).detail || [];
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setMerchants((prev) => prev.map((m) => (idSet.has(m.id) ? { ...m, merchantStatus: '已清除' } : m)));
      showToast(`已根据审核结果清除 ${ids.length} 户商户`, 'success');
    };
    window.addEventListener('clear-merchant-approved', handler as EventListener);
    return () => window.removeEventListener('clear-merchant-approved', handler as EventListener);
  }, []);

  // [TEST-DATA] 保证「国通场景2（其它变更中）」商户在变更记录中存在一条进行中的记录
  useEffect(() => {
    const recs = readStatusUpdateRecords();
    const exists = recs.some((r) => r.merchantId === '327');
    if (!exists) {
      appendStatusUpdateRecord({
        id: 'seed-327-inprogress',
        merchantId: '327',
        merchantName: '国通场景-其它变更中',
        aggregatedMerchantId: '9182736453918327',
        channel: '国通',
        operationType: '变更基础信息',
        operator: '康蕊怡',
        operationTime: '2026-09-20 10:15:00',
        auditStatus: '审核中',
        merchantStatus: '正常',
        changes: [{ field: '结算卡号', oldValue: '6222****1234', newValue: '6222****5678' }],
      });
    }
  }, []);

  // 批量变更结算周期：选中的商户
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  // 批量变更活动弹窗（新路径：提交后仅生成批量审核表记录，审核通过后落地活动商户列表）
  const [isBatchActivityOpen, setBatchActivityOpen] = useState(false);
  // 统一活动口径：活动选项与「原活动」均以「活动商户库 activityTag」为准（与活动商户列表展示/导出字段一致）
  const baMerchants = useBankActivityStore((s) => s.merchants);
  const activityOptions = useMemo(() => {
    const tags = Array.from(new Set(baMerchants.map((m) => m.activityTag).filter(Boolean)));
    return tags.sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
  }, [baMerchants]);
  /** 按三方商户号查活动库当前 activityTag；统一口径时以活动库为准，主列表报名活动兜底 */
  const findActivityTagByThirdNo = (no?: string, fallback?: string): string => {
    if (!no) return fallback || '—';
    const hit = baMerchants.find((m) => m.thirdPartyMerchantNo === no);
    return hit?.activityTag || fallback || '—';
  };
  // 商户转移：在职人员接收列表 + 弹窗状态
  const teamMembers = useOrgStore((s) => s.teamMembers);
  const organizations = useOrgStore((s) => s.organizations);
  // 注意：currentUser 由下方 usePermission() 提供（含 roles 等），此处仅取 authUser 用于登录账号/角色判定
  const authUser = useAuthStore((s) => s.user);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignReceiver, setAssignReceiver] = useState<string>('');
  // 商户转移弹窗：商户明细列表当前页码
  const [assignPage, setAssignPage] = useState(1);
  // 业务接收人范围：多鑫平台人员 / 系统管理员 / 超级管理员可选全部在职人员；
  // 其他操作人仅可选自己所在组织及以下组织（分公司 / 运营中心 / 集团链路）的人员
  const assignableReceivers = useMemo(() => {
    const inService = teamMembers.filter((m) => m.status === '在职' && m.accountStatus === '正常');
    // 当前操作人对应的人员记录（按登录账号匹配），用于确定其所在组织
    const operatorMember = teamMembers.find((m) => m.account && m.account === (authUser?.username || ''));
    // 全范围角色：多鑫平台人员 / 系统管理员 / 超级管理员（或找不到人员记录时默认全量）
    const isFullScope =
      !authUser?.username ||
      ASSIGN_FULL_SCOPE_ROLES.some((r) => (authUser?.role || '').includes(r)) ||
      !operatorMember;
    if (isFullScope) return inService;
    const myOrg = organizations.find((o) => o.id === operatorMember!.orgId);
    if (!myOrg) return inService.filter((m) => m.orgId === operatorMember!.orgId);
    return inService.filter((m) =>
      m.orgId === myOrg.id ||
      m.parentCompany === myOrg.orgName ||
      m.parentCenter === myOrg.orgName ||
      m.parentGroup === myOrg.orgName
    );
  }, [teamMembers, organizations, authUser]);
  // 商户转移：选中商户基本信息（聚合商户号 / 商户名称 / 所属区域 / 所属团队 / 所属运营中心 / 所属分公司）
  const assignRows = useMemo(
    () => merchants
      .filter((m) => selectedIds.has(m.id))
      .map((m) => ({
        id: m.id,
        aggregatedMerchantId: m.aggregatedMerchantId || '—',
        merchantName: m.merchantName,
        region: m.merchantRegion || '—',
        teamName: m.teamName || '—',
        operatingCenter: m.operatingCenter || '—',
        branchCompany: m.branchCompany || '—',
      })),
    [merchants, selectedIds],
  );
  const assignTotalPages = Math.max(1, Math.ceil(assignRows.length / ASSIGN_PAGE_SIZE));
  const curAssignPage = Math.min(assignPage, assignTotalPages);
  const assignPageRows = assignRows.slice((curAssignPage - 1) * ASSIGN_PAGE_SIZE, curAssignPage * ASSIGN_PAGE_SIZE);

  // 商户转移：导出转移明细（选中商户基本信息 + 当前已选业务接收人）
  const handleExportAssignDetail = () => {
    if (assignRows.length === 0) return;
    const receiver = teamMembers.find((m) => m.id === assignReceiver);
    const wsData = [
      ['聚合商户号', '商户名称', '所属区域', '所属团队', '所属运营中心', '所属分公司', '业务接收人'],
      ...assignRows.map((r) => [
        r.aggregatedMerchantId,
        r.merchantName,
        r.region,
        r.teamName,
        r.operatingCenter,
        r.branchCompany,
        receiver ? `${receiver.name}（${receiver.account}）` : '—',
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 20 }, { wch: 30 }, { wch: 20 }, { wch: 16 }, { wch: 20 }, { wch: 20 }, { wch: 22 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '转移明细');
    XLSX.writeFile(wb, '商户转移-转移明细.xlsx');
  };
  const handleAssignMerchants = () => {
    if (!assignReceiver) { showToast('请选择业务接收人', 'error'); return; }
    const receiver = teamMembers.find((m) => m.id === assignReceiver);
    if (!receiver) return;
    const ids = [...selectedIds];
    const operator = authUser?.username || '系统管理员';
    const now = formatNow();
    setMerchants((prev) => prev.map((m) => (ids.includes(m.id)
      ? { ...m, salesPerson: receiver.name, salesPersonAccount: receiver.account, teamName: receiver.orgName }
      : m)));
    // 确认转移后逐户写入「商户资料变更记录」（业务员 / 团队归属变更明细）
    const assigned = merchants.filter((m) => ids.includes(m.id));
    assigned.forEach((m) => {
      appendStatusUpdateRecord({
        id: `${m.id}-${Date.now()}`,
        merchantId: m.aggregatedMerchantId || m.id,
        merchantName: m.merchantName,
        operatingName: m.operatingName,
        merchantNature: m.merchantNature,
        contactPerson: m.contactPerson,
        contactPhone: m.contactPhone,
        aggregatedMerchantId: m.aggregatedMerchantId,
        channel: m.channel,
        source: '管理后台',
        optType: '商户转移',
        operationType: '商户转移',
        operator,
        operationTime: now,
        auditStatus: '已变更',
        changes: [
          { field: '业务员', oldValue: m.salesPerson || '—', newValue: `${receiver.name}（${receiver.account}）` },
          { field: '团队归属', oldValue: m.teamName || '—', newValue: receiver.orgName },
        ],
      });
    });
    setAssignOpen(false);
    setAssignReceiver('');
    showToast(`已将 ${ids.length} 家商户转移给 ${receiver.name}（${receiver.account}）`, 'success');
  };
  // 勾选变化后清除跨通道提示
  useEffect(() => { setChannelTip(null); }, [selectedIds]);
  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleSelectAll = (ids: string[]) =>
    setSelectedIds((prev) => {
      const allSelected = ids.length > 0 && ids.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allSelected) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpPageInput, setJumpPageInput] = useState('');

  // 批量勾选仅对「当前页」有效：翻页或改变每页条数时清空已勾选
  useEffect(() => {
    setSelectedIds(new Set());
  }, [currentPage, pageSize]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [modifyPhoneMerchant, setModifyPhoneMerchant] = useState<Merchant | null>(null);
  const [detailMerchant, setDetailMerchant] = useState<Merchant | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    id: string;
    merchantName: string;
    action: 'open' | 'close';
  } | null>(null);
  /** 单户关停交易申请：目标商户、申请原因与校验态 */
  const [closeApplyTarget, setCloseApplyTarget] = useState<Merchant | null>(null);
  const [closeApplyReason, setCloseApplyReason] = useState('');
  const [closeApplyError, setCloseApplyError] = useState(false);
  const [settleCycleModal, setSettleCycleModal] = useState<Merchant | null>(null);
  const [batchSettleModal, setBatchSettleModal] = useState<Merchant[] | null>(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [channelSelectOpen, setChannelSelectOpen] = useState(false);
  const [huaxiaGtImportOpen, setHuaxiaGtImportOpen] = useState(false);
  /** 终审驳回导入（按通道区分） */
  const [rejectImportOpen, setRejectImportOpen] = useState(false);
  const [rejectImportChannel, setRejectImportChannel] = useState<ImportChannelType>('华夏自收单-GT');
  const [clearImportOpen, setClearImportOpen] = useState(false);
  /** 清除商户弹窗目标商户 */
  const [clearTarget, setClearTarget] = useState<Merchant | null>(null);
  /** 登录密码重置弹窗目标商户 */
  const [resetPwdTarget, setResetPwdTarget] = useState<Merchant | null>(null);
  /** 批量关停交易：导入表格式抽屉 */
  const [batchCloseImportOpen, setBatchCloseImportOpen] = useState(false);

  const handleSelectImportChannel = (channel: ImportChannelType, action: ImportActionType = 'pass') => {
    setChannelSelectOpen(false);
    if (action === 'reject') {
      // 终审中 → 终审驳回：独立导入流程，按通道校验
      setRejectImportChannel(channel);
      setRejectImportOpen(true);
      return;
    }
    if (channel === '兴业自收单') {
      setCsvImportOpen(true);
    } else if (channel === '华夏自收单-GT') {
      setHuaxiaGtImportOpen(true);
    }
  };
  const [rowAuditModal, setRowAuditModal] = useState<{ merchant: Merchant; reason: string } | null>(null);
  const [changeModal, setChangeModal] = useState<Merchant | null>(null);
  const [editMerchant, setEditMerchant] = useState<Merchant | null>(null);
  const d0Agreement = useDxbAgreementStore((state) =>
    state.agreements.find((item) => item.agreementType === '开通D0协议')
  );
  const [d0AgreementPreview, setD0AgreementPreview] = useState<{
    merchant: Merchant;
    agreement: DxbAgreement;
  } | null>(null);
  /** 结算周期为 D0 的商户：已签署协议图片预览 */
  const [signedAgreementMerchant, setSignedAgreementMerchant] = useState<Merchant | null>(null);

  /** 银盛：「查询变更状态」弹窗数据（签约链接 / 未查询到变更记录 / 变更成功） */
  const [signQuery, setSignQuery] = useState<{
    merchant: Merchant;
    appId: string;
    signUrl: string;
    signStatus: string;
    notFound: boolean;
    detailText?: string;
    finishedTime?: string;
  } | null>(null);

  /** 银盛：打开「查询变更状态」弹窗 */
  const handleOpenSignQuery = (merchant: Merchant) => {
    const apps = readSettlementApplications().filter(
      (a) => a.merchantId === merchant.id && (a.channel || '').includes('银盛'),
    );
    // ① 存在未结束的申请：无需平台审核的可直接签约；强制申请需平台审核通过后才可签约
    const pending = apps.find((a) => !['已通过', '已驳回', '已撤销', '已作废'].includes(a.status));
    const approved = apps.find((a) => a.status === '已通过' && a.signStatus !== '已签约');
    const target = pending || approved;
    if (target) {
      if (target.applyKind === 'force' && target.status !== '已通过') {
        // 平台尚未审核通过：查不到可签约的变更记录
        setSignQuery({
          merchant,
          appId: target.id,
          signUrl: '',
          signStatus: target.signStatus || '',
          notFound: true,
        });
        return;
      }
      // 无签约链接时自动生成一条，便于运营直接复制发给商户
      let url = target.signUrl || '';
      if (!url) {
        url = buildSignUrl(merchant.id).url;
        updateSettlementApplicationSign(target.id, { signUrl: url, signStatus: '待签约' });
      }
      setSignQuery({
        merchant,
        appId: target.id,
        signUrl: url,
        signStatus: target.signStatus || '待签约',
        notFound: false,
        detailText: `结算周期：${target.fromType} → ${target.toType}`,
      });
      return;
    }
    // ② 已签约成功：展示变更成功
    const signed = apps.find((a) => a.signStatus === '已签约');
    if (signed) {
      setSignQuery({
        merchant,
        appId: signed.id,
        signUrl: signed.signUrl || '',
        signStatus: '已签约',
        notFound: false,
        detailText: `结算周期：${signed.fromType} → ${signed.toType}`,
        finishedTime: signed.signTime,
      });
      return;
    }
    // ③ 无任何变更记录
    setSignQuery({ merchant, appId: '', signUrl: '', signStatus: '', notFound: true });
  };

  /** 银盛：重新获取签约链接 */
  const handleRefreshSignLink = () => {
    if (!signQuery) return;
    const { url } = buildSignUrl(signQuery.merchant.id);
    updateSettlementApplicationSign(signQuery.appId, { signUrl: url, signStatus: '待签约' });
    setSignQuery((prev) => (prev ? { ...prev, signUrl: url, signStatus: '待签约' } : prev));
  };

  /** 银盛：商户签约成功 → 结算周期直接变更生效（不走三方审核） */
  const handleSignSuccess = () => {
    if (!signQuery) return;
    const now = formatNow();
    updateSettlementApplicationSign(signQuery.appId, {
      status: '已通过',
      // 商户签约成功后，终审状态置为「审核通过」
      finalStatus: '审核通过',
      signStatus: '已签约',
      signTime: now,
      // 三方更新时间：银盛签约成功时间
      thirdPartyUpdateTime: now,
    });
    const app = readSettlementApplications().find((a) => a.id === signQuery.appId);
    const hasRecord = readStatusUpdateRecords().some((r) => r.appId === signQuery.appId);
    if (app && !hasRecord) {
      appendStatusUpdateRecord({
        id: 'SR-' + Date.now() + '-' + app.id,
        appId: app.id,
        merchantId: app.merchantId,
        merchantName: app.merchantName,
        operatingName: app.operatingName,
        merchantNature: app.merchantNature,
        thirdPartyMerchantId: app.thirdPartyMerchantId,
        aggregatedMerchantId: app.aggregatedMerchantId,
        channel: app.channel,
        source: app.source || '管理后台',
        operationType: '变更结算周期',
        optType: '变更结算周期',
        operator: app.submitter || '系统管理员',
        operationTime: now,
        recordTime: now,
        auditStatus: '已变更',
        finalStatus: '终审通过',
        signStatus: '已签约',
        signUrl: signQuery.signUrl,
        changes: [{ field: '结算周期', oldValue: app.fromType, newValue: app.toType }],
      });
    } else {
      updateStatusUpdateRecordSign({
        appId: signQuery.appId,
        merchantId: signQuery.merchant.id,
        signStatus: '已签约',
        signUrl: signQuery.signUrl,
        auditStatus: '已变更',
        finalStatus: '终审通过',
      });
    }
    window.dispatchEvent(new CustomEvent('settlement-application-changed'));
    setSignQuery((prev) =>
      prev ? { ...prev, signStatus: '已签约', notFound: false, finishedTime: now } : prev,
    );
    showToast('商户签约成功，结算周期已变更', 'success');
  };

  /** 银盛：商户签约失败（可重新获取链接重签） */
  const handleSignFail = () => {
    if (!signQuery) return;
    updateSettlementApplicationSign(signQuery.appId, { signStatus: '签约失败' });
    setSignQuery((prev) => (prev ? { ...prev, signStatus: '签约失败' } : prev));
    showToast('商户签约失败，可重新获取签约链接', 'error');
  };

  /** 银盛：撤销该变更申请（释放「无其它变更中」占用） */
  const handleRevokeSign = () => {
    if (!signQuery) return;
    revokeSettlementApplication(signQuery.appId);
    window.dispatchEvent(new CustomEvent('settlement-application-changed'));
    setSignQuery(null);
    showToast('该变更申请已撤销', 'success');
  };
  const [updateSubMerchantModal, setUpdateSubMerchantModal] = useState<Merchant | null>(null);
  const [updateThirdPartyModalItem, setUpdateThirdPartyModalItem] = useState<Merchant | null>(null);
  const [signupActivityModal, setSignupActivityModal] = useState<Merchant | null>(null);
  const [signupActivityForm, setSignupActivityForm] = useState<string>('');
  const [signupActivityError, setSignupActivityError] = useState<string>('');
  const [settlerChangeModal, setSettlerChangeModal] = useState<Merchant | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error'; center?: boolean } | null>(null);
  const [updatingThirdPartyId, setUpdatingThirdPartyId] = useState<string | null>(null);
  const [updatingThirdPartyInfoId, setUpdatingThirdPartyInfoId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { hasButton, currentUser, maskValue } = usePermission();
  // 团队角色（集团 / 运营中心 / 分公司）商户列表：不展示联系电话、哆鑫宝账号脱敏
  const TEAM_ROLES = ['集团', '运营中心', '分公司'];
  const isTeamRole = currentUser.roles.some((r) => TEAM_ROLES.includes(r));

  const handleSaveSubMerchantIds = (
    target: Merchant,
    wechatId: string,
    alipayId: string,
    unionpayId: string
  ) => {
    const oldWechat = (target.wechatMerchantId || '').trim();
    const oldAlipay = (target.alipayMerchantId || '').trim();
    const oldUnionpay = (target.unionpayMerchantId || target.thirdPartyMerchantId || '').trim();

    const changes: { field: string; oldValue: string; newValue: string }[] = [];
    if (oldWechat !== wechatId) {
      changes.push({ field: '微信子商户号', oldValue: oldWechat || '—', newValue: wechatId || '—' });
    }
    if (oldAlipay !== alipayId) {
      changes.push({ field: '支付宝子商户号', oldValue: oldAlipay || '—', newValue: alipayId || '—' });
    }
    if (oldUnionpay !== unionpayId) {
      changes.push({ field: '云闪付子商户号', oldValue: oldUnionpay || '—', newValue: unionpayId || '—' });
    }

    const updated: Merchant = {
      ...target,
      wechatMerchantId: wechatId,
      alipayMerchantId: alipayId,
      unionpayMerchantId: unionpayId,
      douyinMerchantId: undefined,
      thirdPartyMerchantId: unionpayId || target.thirdPartyMerchantId,
    };

    saveMerchantOverride(updated as unknown as { id: string } & Record<string, unknown>);
    appendStatusUpdateRecord({
      id: `${Date.now()}-${target.id}`,
      merchantId: target.aggregatedMerchantId,
      merchantName: target.merchantName,
      operatingName: target.operatingName,
      merchantNature: target.merchantNature,
      contactPerson: target.contactPerson,
      contactPhone: target.contactPhone,
      aggregatedMerchantId: target.aggregatedMerchantId,
      thirdPartyMerchantId: updated.thirdPartyMerchantId,
      channel: target.channel,
      auditStatus: target.auditStatus,
      merchantStatus: target.merchantStatus,
      operationType: '商户号变更',
      operator,
      operationTime: nowStr(),
      changes,
    });

    setMerchants((prev) => prev.map((m) => (m.id === target.id ? updated : m)));
    setUpdateSubMerchantModal(null);
    showToast(`商户「${target.merchantName}」子商户号已更新成功！`, 'success');
  };

  /** 更新三方商户号核心保存处理（联动碰一下云音箱绑定/解绑/审计日志） */
  const handleSaveThirdPartyIds = (
    target: Merchant,
    thirdPartyId: string,
    wechatId: string,
    alipayId: string,
    unionpayId: string,
    douyinId: string,
    terminalNotice?: string
  ) => {
    const updated: Merchant = {
      ...target,
      thirdPartyMerchantId: thirdPartyId,
      wechatMerchantId: wechatId,
      alipayMerchantId: alipayId,
      unionpayMerchantId: unionpayId,
      douyinMerchantId: target.channel === '国通' ? douyinId : undefined,
    };

    saveMerchantOverride(updated as unknown as { id: string } & Record<string, unknown>);

    const changes: { field: string; oldValue: string; newValue: string }[] = [];
    if ((target.thirdPartyMerchantId || '') !== thirdPartyId) {
      changes.push({
        field: '三方商户号',
        oldValue: target.thirdPartyMerchantId || '—',
        newValue: thirdPartyId || '—',
      });
    }
    if ((target.wechatMerchantId || '') !== wechatId) {
      changes.push({
        field: '微信子商户号',
        oldValue: target.wechatMerchantId || '—',
        newValue: wechatId || '—',
      });
    }
    if ((target.alipayMerchantId || '') !== alipayId) {
      changes.push({
        field: '支付宝子商户号',
        oldValue: target.alipayMerchantId || '—',
        newValue: alipayId || '—',
      });
    }
    if ((target.unionpayMerchantId || '') !== unionpayId) {
      changes.push({
        field: '银联子商户号',
        oldValue: target.unionpayMerchantId || '—',
        newValue: unionpayId || '—',
      });
    }
    if (target.channel === '国通' && (target.douyinMerchantId || '') !== douyinId) {
      changes.push({
        field: '抖音子商户号',
        oldValue: target.douyinMerchantId || '—',
        newValue: douyinId || '—',
      });
    }

    appendStatusUpdateRecord({
      id: `${Date.now()}-${target.id}`,
      merchantId: target.aggregatedMerchantId || target.id,
      merchantName: target.merchantName,
      operatingName: target.operatingName,
      merchantNature: target.merchantNature,
      contactPerson: target.contactPerson,
      contactPhone: target.contactPhone,
      aggregatedMerchantId: target.aggregatedMerchantId,
      thirdPartyMerchantId: thirdPartyId,
      channel: target.channel,
      auditStatus: target.auditStatus,
      merchantStatus: target.merchantStatus,
      operationType: '商户号变更',
      operator,
      operationTime: nowStr(),
      changes:
        changes.length > 0
          ? changes
          : [
              {
                field: '三方商户号',
                oldValue: target.thirdPartyMerchantId || '—',
                newValue: thirdPartyId || '—',
              },
            ],
      applyReason: terminalNotice || '更新三方商户号',
    });

    setMerchants((prev) => prev.map((m) => (m.id === target.id ? updated : m)));
    setUpdateThirdPartyModalItem(null);
  };

  const handleStatusChange = (id: string, newMerchantStatus: string, newTransactionStatus: string) => {
    const target = merchants.find(m => m.id === id);
    if (target) {
      appendStatusUpdateRecord({
        id: Date.now().toString(),
        merchantId: target.id,
        merchantName: target.merchantName,
        operatingName: target.operatingName,
        merchantNature: target.merchantNature,
        contactPerson: target.contactPerson,
        contactPhone: target.contactPhone,
        aggregatedMerchantId: target.aggregatedMerchantId,
        channel: target.channel,
        operationType: newTransactionStatus === '关停' ? '关停商户交易' : '恢复商户交易',
        operator: operator,
        operationTime: nowStr(),
        changes: [
          { field: '商户状态', oldValue: target.merchantStatus, newValue: newMerchantStatus },
          { field: '交易状态', oldValue: target.transactionStatus, newValue: newTransactionStatus },
        ].filter(c => c.oldValue !== c.newValue),
      });
    }
    setMerchants(prev => prev.map(m => m.id === id ? { ...m, merchantStatus: newMerchantStatus, transactionStatus: newTransactionStatus } : m));
    setOpenMenuId(null);
  };

  /** 单户关停交易：提交申请（不再即时生效），生成「商户资料变更审核」待审核记录 */
  const handleSubmitCloseApply = () => {
    const target = closeApplyTarget;
    if (!target) return;
    const reason = closeApplyReason.trim();
    if (reason.length < 5) {
      setCloseApplyError(true);
      return;
    }
    // 同一商户存在待审核的关停交易申请时，不允许重复提交
    const duplicated = readInfoChangeReviewRecords().some(
      (r) => r.merchantId === target.id && r.changeType === '关停交易' && r.auditStatus === '待审核',
    );
    if (duplicated) {
      showToast('该商户已有待审核的关停交易申请，请勿重复提交', 'error');
      return;
    }
    appendInfoChangeReviewRecord({
      id: `close-${Date.now()}-${target.id}`,
      merchantId: target.id,
      merchantName: target.merchantName,
      operatingName: target.operatingName || '',
      aggregatedMerchantId: target.aggregatedMerchantId || '',
      merchantNature: target.merchantNature || target.merchantType || '',
      channel: target.channel || '',
      thirdPartyMerchantId: target.thirdPartyMerchantId || '',
      submitTime: nowStr(),
      submitter: operator,
      changeType: '关停交易',
      activityBefore: '—',
      activityAfter: '—',
      source: '管理后台',
      auditStatus: '待审核',
      auditTime: '—',
      finalStatus: '—',
      thirdPartyUpdateTime: '—',
      changes: [{ field: '交易状态', before: target.transactionStatus || '开启', after: '关停' }],
      applyReason: reason,
    });
    showToast('关停交易申请已提交，待审核通过后方可关停', 'success');
    setCloseApplyTarget(null);
    setCloseApplyReason('');
    setCloseApplyError(false);
  };

  /** 登录密码重置：二次确认弹窗提交后写入「商户资料变更记录」 */
  const handleResetLoginPassword = (password: string, mode: 'default' | 'custom' | 'random') => {
    const target = resetPwdTarget;
    if (!target) return;

    const modeText = mode === 'random' ? '随机生成' : mode === 'custom' ? '自定义' : '默认密码';
    appendStatusUpdateRecord({
      id: `${Date.now()}-${target.id}`,
      merchantId: target.id,
      merchantName: target.merchantName,
      operatingName: target.operatingName,
      merchantNature: target.merchantNature,
      contactPerson: target.contactPerson,
      contactPhone: target.contactPhone,
      aggregatedMerchantId: target.aggregatedMerchantId,
      thirdPartyMerchantId: target.thirdPartyMerchantId,
      channel: target.channel,
      merchantStatus: target.merchantStatus,
      source: '商户列表',
      operationType: '登录密码重置',
      operator,
      operationTime: nowStr(),
      auditStatus: '已执行',
      changes: [
        { field: '登录账号', oldValue: target.duoxinbaoAccount || '—', newValue: target.duoxinbaoAccount || '—' },
        { field: '登录密码', oldValue: '—', newValue: `已重置（${modeText}）` },
      ],
    });

    setResetPwdTarget(null);
    showToast(`商户「${target.merchantName}」登录密码重置成功！`, 'success');
  };

  const getMenuPortalStyle = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const menuWidth = 192;
    const margin = 6;
    const padding = 12;
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    let left = rect.right - menuWidth;
    if (left < padding) left = padding;
    if (left + menuWidth > vw - padding) left = vw - menuWidth - padding;

    const spaceBelow = vh - rect.bottom - margin - padding;
    const spaceAbove = rect.top - margin - padding;

    // Position above if space below is tight (less than 300px) and above has more space
    const showAbove = spaceBelow < 300 && spaceAbove > spaceBelow;

    if (showAbove) {
      return {
        position: 'fixed' as const,
        bottom: `${vh - rect.top + margin}px`,
        left: `${left}px`,
        maxHeight: `${Math.max(180, spaceAbove)}px`,
      };
    } else {
      return {
        position: 'fixed' as const,
        top: `${rect.bottom + margin}px`,
        left: `${left}px`,
        maxHeight: `${Math.max(180, spaceBelow)}px`,
      };
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-portal-trigger]') || target.closest('[data-portal-menu]')) {
        return;
      }
      setOpenMenuId(null);
    };
    const handleScrollOrResize = (event: Event) => {
      const target = event.target as HTMLElement;
      if (target && target.closest && target.closest('[data-portal-menu]')) {
        return;
      }
      setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleMultiFilterChange = (key: string, values: string[]) => {
    let newValues = values;
    const lastValue = values[values.length - 1];
    
    if (lastValue === '全部') {
      newValues = ['全部'];
    } else if (values.includes('全部') && values.length > 1) {
      newValues = values.filter(v => v !== '全部');
    }
    
    setFilters(prev => ({ ...prev, [key]: newValues }));
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({
      merchantName: '',
      operatingName: '',
      merchantId: '',
      qrCodeId: '',
      aggregatedMerchantId: '',
      thirdPartyMerchantId: '',
      auditStatus: ['全部'],
      merchantStatus: '全部',
      transactionStatus: '全部',
      legalInfo: '',
      createDateStart: '',
      createDateEnd: '',
      onboardingDateStart: '',
      onboardingDateEnd: '',
      duoxinbaoAccount: '',
      channel: ['全部'],
      merchantType: ['全部'],
      salesPerson: '',
      teamName: ['全部'],
      operatingCenter: ['全部'],
      branchCompany: ['全部'],
      settlementType: '全部',
      region: '全部',
      channelChangeStatus: '全部',
      enrolledChannelCountMin: '',
      enrolledChannelCountMax: '',
      });
      setCurrentPage(1);
      };

  const filteredData = useMemo(() => {
    return merchants.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.operatingName && !item.operatingName.includes(filters.operatingName)) return false;
      if (filters.merchantId && !item.id.includes(filters.merchantId)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.thirdPartyMerchantId) {
        const query = filters.thirdPartyMerchantId.trim();
        const matched = Boolean(
          (item.thirdPartyMerchantId && item.thirdPartyMerchantId.includes(query)) ||
          (item.alipayMerchantId && item.alipayMerchantId.includes(query)) ||
          (item.wechatMerchantId && item.wechatMerchantId.includes(query)) ||
          (item.unionpayMerchantId && item.unionpayMerchantId.includes(query))
        );
        if (!matched) return false;
      }
      
      const auditStatusFilter = Array.isArray(filters.auditStatus) ? filters.auditStatus : [filters.auditStatus];
      if (auditStatusFilter.length > 0 && !auditStatusFilter.includes('全部')) {
        if (!auditStatusFilter.includes(item.auditStatus)) return false;
      }
      
      if (filters.merchantStatus !== '全部' && item.merchantStatus !== filters.merchantStatus) return false;
      if (filters.transactionStatus !== '全部' && (item.transactionStatus || '关停') !== filters.transactionStatus) return false;
      if (filters.legalInfo && !item.legalPerson?.includes(filters.legalInfo)) return false;
      if (filters.duoxinbaoAccount && !item.duoxinbaoAccount.includes(filters.duoxinbaoAccount)) return false;
      if (filters.qrCodeId && filters.qrCodeId.trim()) {
        if (!(item.qrCodeId || '').includes(filters.qrCodeId.trim())) return false;
      }
      
      if (filters.salesPerson && !item.salesPerson?.includes(filters.salesPerson) && !item.duoxinbaoAccount.includes(filters.salesPerson)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName || '')) return false;
      if (filters.operatingCenter.length > 0 && !filters.operatingCenter.includes('全部') && !filters.operatingCenter.includes(item.operatingCenter || '')) return false;
      if (filters.branchCompany.length > 0 && !filters.branchCompany.includes('全部') && !filters.branchCompany.includes(item.branchCompany || '')) return false;
      
      const channelFilter = Array.isArray(filters.channel) ? filters.channel : [filters.channel];
      if (channelFilter.length > 0 && !channelFilter.includes('全部')) {
        if (!channelFilter.includes(item.channel)) return false;
      }

      // 通道变更状态筛选（取值仅：无 / 切换中，历史状态统一归入切换中）
      if (filters.channelChangeStatus === '无') {
        if (item.channelChangeStatus && item.channelChangeStatus !== '无') return false;
      } else if (filters.channelChangeStatus === '切换中') {
        if (!item.channelChangeStatus || item.channelChangeStatus === '无') return false;
      }
      // 已入网通道数区间筛选
      if (filters.enrolledChannelCountMin !== '' && (item.enrolledChannelCount ?? 0) < Number(filters.enrolledChannelCountMin)) return false;
      if (filters.enrolledChannelCountMax !== '' && (item.enrolledChannelCount ?? 0) > Number(filters.enrolledChannelCountMax)) return false;

      const merchantTypeFilter = Array.isArray(filters.merchantType) ? filters.merchantType : [filters.merchantType];
      if (merchantTypeFilter.length > 0 && !merchantTypeFilter.includes('全部')) {
        if (!merchantTypeFilter.includes(item.merchantType || '')) return false;
      }
      
      if (filters.createDateStart && item.createTime < filters.createDateStart) return false;
      if (filters.createDateEnd && item.createTime > filters.createDateEnd) return false;
      if (filters.onboardingDateStart && item.onboardingTime < filters.onboardingDateStart) return false;
      if (filters.onboardingDateEnd && item.onboardingTime > filters.onboardingDateEnd) return false;
      if (filters.firstEntryDateStart && (!item.firstEntryTime || item.firstEntryTime < filters.firstEntryDateStart)) return false;
      if (filters.firstEntryDateEnd && (!item.firstEntryTime || item.firstEntryTime > filters.firstEntryDateEnd + ' 23:59:59')) return false;

      if (filters.settlementType !== '全部' && item.settlementType !== filters.settlementType) return false;

      if (filters.region !== '全部') {
        // 三级区域筛选：按「省-市-区」前缀匹配（兼容带/不带分隔符两种存储格式）
        const normRegion = (v?: string) => (v || '').replace(/[-\s]/g, '');
        if (!normRegion(item.merchantRegion).startsWith(normRegion(filters.region))) return false;
      }

      return true;
    });
  }, [merchants, filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  // 筛选结果变化时清空已勾选：避免筛选后残留旧勾选，导致角标数量与实际可见勾选不一致
  useEffect(() => {
    setSelectedIds(new Set());
  }, [filteredData]);

  /** center=true 时提示居中展示（如兴业「更新三方资料」），否则沿用右上角 */
  const showToast = (text: string, type: 'success' | 'error' = 'success', center = false) => {
    setToastMsg({ text, type, center });
    setTimeout(() => setToastMsg(null), center ? 2000 : 3000);
  };

  // ===== 同步三方信息：仅支持兴业自收单通道、且需勾选审核通过的商户 =====
  const [syncingThirdParty, setSyncingThirdParty] = useState(false);
  /** 已勾选且审核状态为「审核通过」的商户 */
  const selectedApprovedMerchants = useMemo(
    () => merchants.filter((m) => selectedIds.has(m.id) && (m.auditStatus || '').trim() === '审核通过'),
    [merchants, selectedIds],
  );
  const selectedApprovedCount = selectedApprovedMerchants.length;

  const handleSyncThirdParty = () => {
    if (syncingThirdParty) return;
    if (selectedApprovedCount === 0) {
      showToast('请先勾选审核通过的商户', 'error');
      return;
    }
    // 仅支持兴业自收单通道：选中商户中只要存在非兴业自收单，即提示检查数据
    const targets = selectedApprovedMerchants.filter((m) => m.channel === '兴业自收单');
    if (targets.length !== selectedApprovedCount) {
      showToast('该功能仅支持兴业自收单通道商户，请检查数据后重试', 'error');
      return;
    }
    setSyncingThirdParty(true);
    showToast(`正在同步 ${targets.length} 个兴业自收单商户的三方信息…`);
    window.setTimeout(() => {
      setSyncingThirdParty(false);
      showToast(`已同步 ${targets.length} 个兴业自收单商户的三方信息`);
    }, 1200);
  };

  /** 审核表数据版本号：监听审核记录变更事件触发重算，用于「清除商户」重复申请拦截 */
  const [infoChangeReviewVersion, setInfoChangeReviewVersion] = useState(0);
  useEffect(() => {
    const bump = () => setInfoChangeReviewVersion((v) => v + 1);
    window.addEventListener(INFO_CHANGE_REVIEW_EVENT, bump);
    return () => window.removeEventListener(INFO_CHANGE_REVIEW_EVENT, bump);
  }, []);

  /** 已申请清除、等待审核中的商户标识（名称 / 聚合商户号 / 三方商户号），用于「清除商户」重复申请拦截。
   *  数据源为「商户资料变更审核表」中「清除商户」且「待审核」的申请；
   *  审核驳回后可重新申请，审核通过后商户已清除（按钮不再显示），均无需拦截。 */
  const pendingClearKeys = useMemo(() => {
    const keys = new Set<string>();
    readInfoChangeReviewRecords()
      .filter((r) => r.changeType === '清除商户' && (r.auditStatus || '').trim() === '待审核')
      .forEach((r) => {
        if (r.merchantName) keys.add(r.merchantName.trim());
        if (r.aggregatedMerchantId) keys.add((r.aggregatedMerchantId || '').trim());
        if (r.thirdPartyMerchantId) keys.add((r.thirdPartyMerchantId || '').trim());
      });
    return keys;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [infoChangeReviewVersion]);

  /** 打开单户清除弹窗：若该商户已申请清除且等待审核中，仅提示，不重复发起 */
  const openClearTarget = (item: Merchant) => {
    const hit =
      pendingClearKeys.has(item.merchantName.trim()) ||
      pendingClearKeys.has((item.aggregatedMerchantId || '').trim()) ||
      pendingClearKeys.has((item.thirdPartyMerchantId || '').trim());
    if (hit) {
      showToast('该商户已申请清除，等待审核中', 'error');
      setOpenMenuId(null);
      return;
    }
    setClearTarget(item);
    setOpenMenuId(null);
  };

  /** 商户报名活动变更 - 保存 */
  const handleSaveSignupActivity = () => {
    if (!signupActivityModal) return;
    if (!signupActivityForm.trim()) {
      setSignupActivityError('请选择报名银行活动');
      return;
    }
    const oldValue = signupActivityModal.signupActivity || '—';
    const newValue = signupActivityForm.trim();
    if (oldValue === newValue) {
      setSignupActivityError('未检测到变更，请修改后再保存');
      return;
    }

    // 更新商户数据
    const updated: Merchant = { ...signupActivityModal, signupActivity: newValue };
    saveMerchantOverride(updated as unknown as { id: string } & Record<string, unknown>);
    appendStatusUpdateRecord({
      id: `${Date.now()}-${updated.id}`,
      merchantId: updated.id,
      merchantName: updated.merchantName,
      operatingName: updated.operatingName,
      merchantNature: updated.merchantNature,
      contactPerson: updated.contactPerson,
      contactPhone: updated.contactPhone,
      thirdPartyMerchantId: updated.thirdPartyMerchantId,
      aggregatedMerchantId: updated.aggregatedMerchantId,
      channel: updated.channel,
      auditStatus: updated.auditStatus,
      merchantStatus: updated.merchantStatus,
      operationType: '变更报名活动',
      operator,
      operationTime: formatNow(),
      changes: [{ field: '报名银行活动', oldValue, newValue }],
    });

    // 刷新列表
    fetchMerchants();
    setSignupActivityModal(null);
    setSignupActivityForm('');
    setSignupActivityError('');
    showToast('报名银行活动已更新', 'success');
  };

  const handleRowAuditConfirm = () => {
    if (!rowAuditModal) return;
    const target = rowAuditModal.merchant;
    const reason = rowAuditModal.reason.trim();
    if (reason.length < 5) {
      showToast('驳回原因至少需要 5 个字。', 'error');
      return;
    }
    const record = { time: nowStr(), content: `审核状态由终审中变更为终审驳回（驳回原因：${reason}）`, operator };
    setMerchants(prev => prev.map(m => (m.id === target.id ? { ...m, auditStatus: '终审驳回', auditRecords: [...(m.auditRecords ?? []), record] } : m)));
    appendStatusUpdateRecord({
      id: Date.now().toString(),
      merchantId: target.aggregatedMerchantId,
      merchantName: target.merchantName,
      operatingName: target.operatingName,
      merchantNature: target.merchantNature,
      contactPerson: target.contactPerson,
      contactPhone: target.contactPhone,
      aggregatedMerchantId: target.aggregatedMerchantId,
      channel: target.channel,
      operationType: '审核状态变更记录',
      operator,
      operationTime: nowStr(),
      auditStatus: '终审驳回',
      rejectReason: reason,
      changes: [
        { field: '审核状态', oldValue: '终审中', newValue: '终审驳回' },
      ],
    });
    setRowAuditModal(null);
    showToast(`商户「${target.merchantName}」的审核状态已由「终审中」修改为「终审驳回」。`, 'success');
  };

  /** 终止切通道：正在流程中的商户，将通道变更状态复位为「无」，使其可再次发起切换 */
  const handleTerminateChannelSwitch = (item: Merchant) => {
    setOpenMenuId(null);
    const prevStatus = item.channelChangeStatus || '—';
    const record = { time: nowStr(), content: `通道切换终止，变更状态由「${prevStatus}」恢复为「无」`, operator };
    setMerchants((prev) => prev.map((m) => (m.id === item.id ? {
      ...m,
      channelChangeStatus: '无',
      targetChannel: '',
      channelChangeStep: '',
      channelChangeSubmitTime: '',
      auditRecords: [...(m.auditRecords ?? []), record],
    } : m)));
    appendStatusUpdateRecord({
      id: Date.now().toString(),
      merchantId: item.aggregatedMerchantId,
      merchantName: item.merchantName,
      operatingName: item.operatingName,
      merchantNature: item.merchantNature,
      contactPerson: item.contactPerson,
      contactPhone: item.contactPhone,
      aggregatedMerchantId: item.aggregatedMerchantId,
      channel: item.channel,
      operationType: '终止切通道',
      operator,
      operationTime: nowStr(),
      auditStatus: item.auditStatus,
      merchantStatus: item.merchantStatus,
      changes: [
        { field: '通道变更状态', oldValue: prevStatus, newValue: '无' },
      ],
    });
    showToast(`商户「${item.merchantName}」通道切换已终止，可重新发起切换。`, 'success');
  };

  /** 终止入网：终审中商户直接终止入网，审核状态置为「终止入网」并记录进商户资料变更记录 */
  const handleTerminateOnboarding = (item: Merchant) => {
    setOpenMenuId(null);
    const record = { time: nowStr(), content: `审核状态由终审中变更为终止入网`, operator };
    setMerchants(prev => prev.map(m => (m.id === item.id ? { ...m, auditStatus: '终止入网', auditRecords: [...(m.auditRecords ?? []), record] } : m)));
    appendStatusUpdateRecord({
      id: Date.now().toString(),
      merchantId: item.aggregatedMerchantId,
      merchantName: item.merchantName,
      operatingName: item.operatingName,
      merchantNature: item.merchantNature,
      contactPerson: item.contactPerson,
      contactPhone: item.contactPhone,
      aggregatedMerchantId: item.aggregatedMerchantId,
      channel: item.channel,
      operationType: '终止入网',
      operator,
      operationTime: nowStr(),
      auditStatus: '终止入网',
      merchantStatus: item.merchantStatus,
      changes: [
        { field: '审核状态', oldValue: item.auditStatus, newValue: '终止入网' },
      ],
    });
    showToast(`商户「${item.merchantName}」已终止入网。`, 'success');
  };

  /** 更新三方商户号：调取三方接口查询返回的商户号，写回三方商户号字段并提示成功/失败 */
  const handleUpdateThirdPartyMerchantId = async (item: Merchant) => {
    if (updatingThirdPartyId) return;
    setUpdatingThirdPartyId(item.id);
    setOpenMenuId(null);
    try {
      const res = await fetchThirdPartyMerchantId();
      if (res.success && res.merchantId) {
        const oldId = item.thirdPartyMerchantId || '空';
        const updatedUnionpay = res.merchantId;
        const updatedAlipay = `20888804${String(Date.now()).slice(-8)}`;
        const updatedWechat = `917908${String(Date.now()).slice(-3)}`;
        setMerchants(prev => prev.map(m => (m.id === item.id ? { 
          ...m, 
          thirdPartyMerchantId: res.merchantId as string,
          unionpayMerchantId: updatedUnionpay,
          alipayMerchantId: updatedAlipay,
          wechatMerchantId: updatedWechat,
        } : m)));
        saveMerchantOverride({ 
          id: item.id, 
          thirdPartyMerchantId: res.merchantId,
          unionpayMerchantId: updatedUnionpay,
          alipayMerchantId: updatedAlipay,
          wechatMerchantId: updatedWechat,
        });
        appendStatusUpdateRecord({
          id: `${item.id}-${Date.now()}`,
          merchantId: item.aggregatedMerchantId,
          merchantName: item.merchantName,
          operatingName: item.operatingName,
          merchantNature: item.merchantNature,
          contactPerson: item.contactPerson,
          contactPhone: item.contactPhone,
          aggregatedMerchantId: item.aggregatedMerchantId,
          thirdPartyMerchantId: res.merchantId,
          channel: item.channel,
          auditStatus: item.auditStatus,
          merchantStatus: item.merchantStatus,
          operationType: '商户号变更',
          operator,
          operationTime: nowStr(),
          changes: [
            { field: '三方商户号', oldValue: item.thirdPartyMerchantId || '—', newValue: res.merchantId as string },
            { field: '微信子商户号', oldValue: item.wechatMerchantId || '—', newValue: updatedWechat },
            { field: '支付宝子商户号', oldValue: item.alipayMerchantId || '—', newValue: updatedAlipay },
            { field: '银联商户号', oldValue: item.unionpayMerchantId || '—', newValue: updatedUnionpay },
          ],
        });
        showToast(`商户「${item.merchantName}」的三方商户号已更新为「${res.merchantId}」。`, 'success');
      } else {
        showToast(`更新失败：${res.reason ?? '未知错误'}`, 'error');
      }
    } finally {
      setUpdatingThirdPartyId(null);
    }
  };

  /** 兴业自收单「更新三方资料」：调三方接口拉取最新资料覆盖本地，成功/失败均提示，并生成「三方商户信息覆盖」变更记录 */
  const handleUpdateThirdPartyInfo = async (item: Merchant) => {
    if (updatingThirdPartyInfoId) return;
    setUpdatingThirdPartyInfoId(item.id);
    setOpenMenuId(null);
    try {
      const res = await fetchThirdPartyInfo();
      if (res.success) {
        const val = (v?: string) => v || '—';
        appendStatusUpdateRecord({
          id: `${item.id}-${Date.now()}`,
          merchantId: item.aggregatedMerchantId,
          merchantName: item.merchantName,
          operatingName: item.operatingName,
          merchantNature: item.merchantNature,
          contactPerson: item.contactPerson,
          contactPhone: item.contactPhone,
          aggregatedMerchantId: item.aggregatedMerchantId,
          thirdPartyMerchantId: item.thirdPartyMerchantId,
          channel: item.channel,
          auditStatus: item.auditStatus,
          merchantStatus: item.merchantStatus,
          operationType: '三方商户信息覆盖',
          operator,
          operationTime: nowStr(),
          changes: [
            { field: '商户名称', oldValue: val(item.merchantName), newValue: val(item.merchantName) },
            { field: '统一社会信用代码', oldValue: val(item.businessLicense), newValue: val(item.businessLicense) },
            { field: '审核状态', oldValue: val(item.auditStatus), newValue: val(item.auditStatus) },
            { field: '三方商户号', oldValue: val(item.thirdPartyMerchantId), newValue: val(item.thirdPartyMerchantId) },
            { field: '微信子商户号', oldValue: val(item.wechatMerchantId), newValue: val(item.wechatMerchantId) },
            { field: '支付宝子商户号', oldValue: val(item.alipayMerchantId), newValue: val(item.alipayMerchantId) },
            { field: '银联商户号', oldValue: val(item.unionpayMerchantId), newValue: val(item.unionpayMerchantId) },
          ],
        });
        showToast('更新成功', 'success', true);
      } else {
        showToast('更新失败，请稍后重试', 'error', true);
      }
    } finally {
      setUpdatingThirdPartyInfoId(null);
    }
  };

  // 分页导航 - 生成显示页码
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= maxVisible; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - maxVisible + 1; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const handleJumpPage = () => {
    const target = parseInt(jumpPageInput, 10);
    if (target >= 1 && target <= totalPages) {
      setCurrentPage(target);
      setJumpPageInput('');
    }
  };

  const handleJumpKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleJumpPage();
  };

  return (
    <div className="space-y-4">
      {/* Toast 提示 */}
      {toastMsg && (toastMsg.center ? (
        <div className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none animate-in fade-in duration-150">
          <div
            className={`flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border text-sm font-semibold ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {toastMsg.type === 'error' ? <XCircle size={20} /> : <CheckCircle2 size={20} />}
            {toastMsg.text}
          </div>
        </div>
      ) : (
        <div className="fixed top-20 right-8 z-[200] animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {toastMsg.type === 'error' ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
            {toastMsg.text}
          </div>
        </div>
      ))}

      {/* Filters Card (MD3 风格重构) */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        {/* 默认展示 2 行：商户名称 / 经营名称 / 聚合商户号 / 哆鑫宝账号 / 三方商户号 / 商户状态 / 所属通道 / 审核状态 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">商户名称:</label>
            <input 
              type="text" 
              placeholder="请输入商户名称" 
              value={filters.merchantName}
              onChange={(e) => handleFilterChange('merchantName', e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">经营名称:</label>
            <input 
              type="text" 
              placeholder="请输入经营名称" 
              value={filters.operatingName}
              onChange={(e) => handleFilterChange('operatingName', e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">聚合商户号:</label>
            <input 
              type="text" 
              placeholder="请输入聚合商户号" 
              value={filters.aggregatedMerchantId}
              onChange={(e) => handleFilterChange('aggregatedMerchantId', e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">哆鑫宝账号:</label>
            <input 
              type="text" 
              placeholder="请输入哆鑫宝账号" 
              value={filters.duoxinbaoAccount}
              onChange={(e) => handleFilterChange('duoxinbaoAccount', e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">三方商户号:</label>
            <input 
              type="text" 
              placeholder="请输入三方商户号" 
              value={filters.thirdPartyMerchantId}
              onChange={(e) => handleFilterChange('thirdPartyMerchantId', e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">商户状态:</label>
            <div className="flex-1 min-w-0">
              <M3Select 
                value={filters.merchantStatus}
                onChange={(val) => handleFilterChange('merchantStatus', val)}
                options={MERCHANT_STATUS_OPTIONS}
                placeholder="选择商户状态"
                searchable={false}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">所属通道:</label>
            <div className="flex-1 min-w-0">
              <MultiSelect 
                options={CHANNEL_OPTIONS}
                value={filters.channel}
                onChange={(values) => handleMultiFilterChange('channel', values)}
                placeholder="选择所属通道"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">审核状态:</label>
            <div className="flex-1 min-w-0">
              <MultiSelect 
                options={AUDIT_STATUS_OPTIONS}
                value={filters.auditStatus}
                onChange={(values) => handleMultiFilterChange('auditStatus', values)}
                placeholder="选择审核状态"
              />
            </div>
          </div>
        </div>

        {/* 更多筛选：默认收起，展开后依次展示 */}
        {filtersExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center pt-4 border-t border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">商户ID:</label>
              <input 
                type="text" 
                placeholder="请输入商户ID" 
                value={filters.merchantId}
                onChange={(e) => handleFilterChange('merchantId', e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">码牌ID:</label>
              <input 
                type="text" 
                placeholder="请输入码牌ID" 
                value={filters.qrCodeId}
                onChange={(e) => handleFilterChange('qrCodeId', e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">交易状态:</label>
              <div className="flex-1 min-w-0">
                <M3Select 
                  value={filters.transactionStatus}
                  onChange={(val) => handleFilterChange('transactionStatus', val)}
                  options={TRANSACTION_STATUS_OPTIONS}
                  placeholder="选择交易状态"
                  searchable={false}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">法人信息:</label>
              <input 
                type="text" 
                placeholder="请输入法人信息" 
                value={filters.legalInfo}
                onChange={(e) => handleFilterChange('legalInfo', e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>
            <div className="flex items-center gap-2 lg:col-span-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">创建时间:</label>
              <div className="flex-1 min-w-0">
                <DateRangePicker 
                  startDate={filters.createDateStart}
                  endDate={filters.createDateEnd}
                  onChange={(start, end) => {
                    setFilters(prev => ({ ...prev, createDateStart: start, createDateEnd: end }));
                  }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2 lg:col-span-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right leading-snug">当前通道入网时间:</label>
              <div className="flex-1 min-w-0">
                <DateRangePicker 
                  startDate={filters.onboardingDateStart}
                  endDate={filters.onboardingDateEnd}
                  onChange={(start, end) => {
                    setFilters(prev => ({ ...prev, onboardingDateStart: start, onboardingDateEnd: end }));
                  }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2 lg:col-span-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">首次入网时间:</label>
              <div className="flex-1 min-w-0">
                <DateRangePicker 
                  startDate={filters.firstEntryDateStart}
                  endDate={filters.firstEntryDateEnd}
                  onChange={(start, end) => {
                    setFilters(prev => ({ ...prev, firstEntryDateStart: start, firstEntryDateEnd: end }));
                  }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">所属区域:</label>
              <div className="flex-1 min-w-0">
                <RegionSearchSelect
                  value={filters.region === '全部' ? '' : filters.region}
                  onChange={(val) => handleFilterChange('region', val || '全部')}
                  allowAllLevels
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">通道变更状态:</label>
              <div className="flex-1 min-w-0">
                <M3Select
                  value={filters.channelChangeStatus}
                  onChange={(val) => handleFilterChange('channelChangeStatus', val)}
                  options={[
                    { value: '全部', label: '全部' },
                    { value: '无', label: '无' },
                    { value: '切换中', label: '切换中' },
                  ]}
                  placeholder="选择通道变更状态"
                  searchable={false}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">商户类型:</label>
              <div className="flex-1 min-w-0">
                <MultiSelect 
                  options={MERCHANT_TYPE_OPTIONS}
                  value={filters.merchantType}
                  onChange={(values) => handleMultiFilterChange('merchantType', values)}
                  placeholder="选择商户类型"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">业务员信息:</label>
              <input 
                type="text" 
                placeholder="请输入账号/姓名" 
                value={filters.salesPerson}
                onChange={(e) => handleFilterChange('salesPerson', e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">所属团队:</label>
              <div className="flex-1 min-w-0">
                <MultiSelect
                  options={TEAM_OPTIONS}
                  value={filters.teamName}
                  onChange={(values) => handleMultiFilterChange('teamName', values)}
                  placeholder="选择所属团队"
                  searchable={true}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">所属运营中心:</label>
              <div className="flex-1 min-w-0">
                <MultiSelect
                  options={OPERATION_CENTER_OPTIONS}
                  value={filters.operatingCenter}
                  onChange={(values) => handleMultiFilterChange('operatingCenter', values)}
                  placeholder="选择所属运营中心"
                  searchable={true}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">所属分公司:</label>
              <div className="flex-1 min-w-0">
                <MultiSelect
                  options={BRANCH_COMPANY_OPTIONS}
                  value={filters.branchCompany}
                  onChange={(values) => handleMultiFilterChange('branchCompany', values)}
                  placeholder="选择所属分公司"
                  searchable={true}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">结算周期:</label>
              <div className="flex-1 min-w-0">
                <M3Select 
                  value={filters.settlementType}
                  onChange={(val) => handleFilterChange('settlementType', val)}
                  options={settlementTypeOptions}
                  placeholder="选择结算周期"
                  searchable={false}
                />
              </div>
            </div>
          </div>
        )}

        {/* 筛选、重置与展开/收起控制栏（统一右侧排列） */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button 
            onClick={() => {
              setCurrentPage(1);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} />
            筛选
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 active:scale-[0.98] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => setFiltersExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            {filtersExpanded ? (
              <>收起 <ChevronUp size={14} /></>
            ) : (
              <>
                展开 <ChevronDown size={14} />
                {hiddenFilterCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-primary-100 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 text-[10px] font-bold">
                    {hiddenFilterCount}
                  </span>
                )}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100">
        {/* 表格标题栏 + 操作按钮 */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-semibold text-gray-800">商户信息列表</span>
            <span className="text-xs text-gray-400">共 {filteredData.length} 条</span>
            <RuleInfoModal title="商户列表规则说明" sections={[
              {
                title: '基础规则',
                items: [
                  '商户列表展示所有已创建的商户信息，支持按多种条件筛选和查看详情。',
                  '商户状态分为：正常、已清除；交易状态分为：开启、关停。',
                  '业务员信息显示业务员账号和姓名，支持按账号或姓名模糊搜索。',
                  '所属团队为多选项筛选，支持搜索团队名称快速定位。',
                  '点击"详情"按钮可查看商户完整信息，包括主体信息、结算信息、费率信息、附件信息和设备信息。',
                  '审核通过的商户可进行关停/开启交易、清除商户、密码重置等操作。',
                ]
              },
              {
                title: '无交易提醒规则',
                items: [
                  '1个月无交易：通过站内信提醒业务员和商户；提醒两次，提醒时间为第15天和第25天。',
                  '3个月无交易：通过站内信提醒业务员和商户；提醒三次，提醒时间分别为满30天一次、第二个月第一天一次、第三个月第一天一次。',
                  '6个月无交易：通过站内信提醒业务员和商户；提醒时间分别为第四个月第一天一次、第五个月第一天一次，第六个月内每10天提醒一次（共三次）。',
                  '9个月无交易：通过站内信提醒业务员和商户；第七个月和第八个月每月各提醒一次，第九个月内提醒三次，分别在第250天、260天、270天各一次。',
                ]
              },
              {
                title: '恢复商户操作说明',
                items: [
                  '恢复商户时需先查询各通道商户状态：若为沉默商户，需通过接口先完成通道侧商户激活，再恢复平台侧商户。',
                  '通道沉睡商户激活策略：国通（星驿付）、易生、银盛、富友等可通过接口激活；拉卡拉、中投、乐刷需走人工通道激活后才能操作恢复，否则恢复的商户仍无法正常交易。',
                ]
              },
            ]} iconOnly />
          </div>
          <div className="flex items-center space-x-3">
            {/* 批量关停交易：点击直接打开导入表格抽屉，无需先勾选商户 */}
            {hasButton('btn:merchant:batch-close-transaction') && (
            <div className="group relative inline-flex">
              <button
                onClick={() => setBatchCloseImportOpen(true)}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
                aria-label="批量关停交易"
              >
                <BatchCloseTransactionIcon size={18} />
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                批量关停交易
              </span>
            </div>
            )}

            {/* 批量变更结算周期：icon + tooltip */}
            {hasButton('btn:merchant:batch-settlement-cycle') && (
            <div className="group relative inline-flex">
              <button
                onClick={() => {
                  // 勾选仅对当前页有效：只取当前页中已勾选的商户
                  const selected = paginatedData.filter((m) => selectedIds.has(m.id));
                  if (selected.length === 0) {
                    showToast('请先勾选要批量变更的商户', 'error');
                    return;
                  }
                  // 批量变更要求所选商户「入网审核状态」为审核通过
                  const notApproved = selected.filter((m) => (m.auditStatus || '').trim() !== '审核通过');
                  if (notApproved.length > 0) {
                    showToast('仅入网审核通过后才可变更结算周期', 'error');
                    return;
                  }
                  // 批量变更要求所选商户「所属通道」一致
                  const channelSet = new Set(selected.map((m) => m.channel));
                  if (channelSet.size > 1) {
                    showToast('所选商户的所属通道不一致，请选择所属通道一致的商户', 'error');
                    return;
                  }
                  // 批量变更要求所选商户「当前结算方式」一致
                  const typeSet = new Set(selected.map((m) => (m.settlementType as string) || 'T1'));
                  if (typeSet.size > 1) {
                    showToast('所选商户的当前结算周期不一致，请选择当前结算周期一致的商户', 'error');
                    return;
                  }
                  setBatchSettleModal(selected);
                }}
                disabled={selectedIds.size === 0}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="批量变更结算周期"
              >
                <BatchSettleIcon size={18} />
                {selectedIds.size > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white shadow-sm">
                    {selectedIds.size > 99 ? '99+' : selectedIds.size}
                  </span>
                )}
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                批量变更结算周期
              </span>
            </div>
            )}

            {/* 批量变更活动：icon + tooltip（新路径：提交后生成批量审核表，审核通过后落地活动商户列表） */}
            <div className="group relative inline-flex">
              <button
                onClick={() => {
                  // 勾选仅对当前页有效：只取当前页中已勾选的商户
                  const selected = paginatedData.filter((m) => selectedIds.has(m.id));
                  if (selected.length === 0) {
                    showToast('请先勾选要批量变更活动的商户', 'error');
                    return;
                  }
                  setBatchActivityOpen(true);
                }}
                disabled={selectedIds.size === 0}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="批量变更活动"
              >
                <Layers size={18} />
                {selectedIds.size > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white shadow-sm">
                    {selectedIds.size > 99 ? '99+' : selectedIds.size}
                  </span>
                )}
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                批量变更活动
              </span>
            </div>

            {/* 批量变更活动弹窗（仅生成批量审核表记录，不改商户数据） */}
            {isBatchActivityOpen && (
              <BatchActivityChangeModal
                rows={paginatedData.filter((m) => selectedIds.has(m.id)).map((m) => {
                  // 变更条件：入网审核通过 且 三方商户号非空（可匹配活动商户库）
                  const approved = (m.auditStatus || '').trim() === '审核通过';
                  const hasThirdNo = !!(m.thirdPartyMerchantId || '').trim();
                  return {
                    merchantName: m.merchantName,
                    thirdPartyMerchantNo: m.thirdPartyMerchantId,
                    oldActivity: findActivityTagByThirdNo(m.thirdPartyMerchantId, getMerchantSignupActivity(m)),
                    region: m.merchantRegion || '—',
                    aggregatedMerchantId: m.aggregatedMerchantId,
                    teamName: m.teamName || '—',
                    salesPersonInfo: [m.salesPerson, m.salesPersonPhone].filter(Boolean).join(' / ') || '—',
                    eligible: approved && hasThirdNo,
                    ineligibleReason: !approved ? '入网审核未通过' : !hasThirdNo ? '三方商户号缺失，无法匹配活动商户库' : '',
                  };
                })}
                activityOptions={activityOptions}
                onClose={() => setBatchActivityOpen(false)}
                onConfirm={(newActivity) => {
                  // 仅对具备变更条件（审核通过且有三方商户号）的商户提交
                  const selected = paginatedData.filter((m) => selectedIds.has(m.id))
                    .filter((m) => (m.auditStatus || '').trim() === '审核通过' && !!(m.thirdPartyMerchantId || '').trim());
                  if (selected.length === 0) return;
                  const activityDetails: BatchActivityChangeDetail[] = selected.map((m) => ({
                    merchantName: m.merchantName,
                    thirdPartyMerchantNo: m.thirdPartyMerchantId,
                    region: '—',
                    oldActivity: findActivityTagByThirdNo(m.thirdPartyMerchantId, getMerchantSignupActivity(m)),
                    newActivity,
                  }));
                  const app: BatchAuditApplication = {
                    id: nextBatchAuditId(),
                    type: '批量变更活动',
                    count: selected.length,
                    channel: '—',
                    applicant: operator,
                    applyTime: formatNow(),
                    auditStatus: '待审核',
                    auditor: '—',
                    auditTime: '—',
                    details: [],
                    activityDetails,
                  };
                  useBatchAuditStore.getState().appendApplication(app);
                  setBatchActivityOpen(false);
                  showToast(`已提交批量变更活动申请（${selected.length} 户，待审核），审核通过后同步至活动商户列表`, 'success');
                }}
              />
            )}

            {/* 批量切换通道：icon + tooltip */}
            <div className="group relative inline-flex">
              <button
                onClick={() => {
                  const selected = paginatedData.filter((m) => selectedIds.has(m.id));
                  if (selected.length === 0) { showToast('请先勾选要批量切换通道的商户', 'error'); return; }
                  const channels = new Set(selected.map((m) => m.channel));
                  if (channels.size > 1) { setChannelTip('只能同时操作相同通道的商户'); return; }
                  setChannelTip(null);
                  setBatchSwitchOpen(true);
                }}
                disabled={selectedIds.size === 0}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="批量切换通道"
              >
                <ArrowRight size={18} />
                {selectedIds.size > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white shadow-sm">
                    {selectedIds.size > 99 ? '99+' : selectedIds.size}
                  </span>
                )}
              </button>
              {channelTip ? (
                <div className="absolute top-full left-1/2 mt-2 -translate-x-1/2 z-50 px-2.5 py-1 rounded bg-rose-600 text-white text-xs whitespace-nowrap shadow-lg">
                  {channelTip}
                </div>
              ) : (
                <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                  批量切换通道
                </span>
              )}
            </div>

            {/* 商户转移：icon + tooltip */}
            <div className="group relative inline-flex">
              <button
                onClick={() => {
                  if (selectedIds.size === 0) { showToast('请先勾选要转移的商户', 'error'); return; }
                  setAssignReceiver('');
                  setAssignPage(1);
                  setAssignOpen(true);
                }}
                disabled={selectedIds.size === 0}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="商户转移"
              >
                <UserPlus size={18} />
                {selectedIds.size > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white shadow-sm">
                    {selectedIds.size > 99 ? '99+' : selectedIds.size}
                  </span>
                )}
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                商户转移
              </span>
            </div>

            {/* 导入通道切换数据：icon + tooltip */}
            <div className="group relative inline-flex">
              <button
                onClick={() => setCsvSelectOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
                aria-label="导入通道切换数据"
              >
                <ImportThirdIcon size={18} />
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                导入通道切换数据
              </span>
            </div>

            {/* 导入三方商户信息：icon + tooltip */}
            {hasButton('btn:merchant:import') && (
            <div className="group relative inline-flex">
              <button
                onClick={() => setChannelSelectOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
                aria-label="导入三方商户信息"
              >
                <ImportThirdIcon size={18} />
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                导入三方商户信息
              </span>
            </div>
            )}

            {/* 导入清除商户数据：icon + tooltip */}
            {hasButton('btn:merchant:clear-import') && (
            <div className="group relative inline-flex">
              <button
                onClick={() => setClearImportOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
                aria-label="导入清除商户数据"
              >
                <BatchDeleteIcon size={18} />
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                导入清除商户数据
              </span>
            </div>
            )}

            {/* 同步三方信息：icon + tooltip */}
            {hasButton('btn:merchant:sync-third-party') && (
            <div className="group relative inline-flex">
              {selectedApprovedCount > 0 && (
                <span
                  className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary-600 text-white text-[10px] font-semibold leading-[18px] text-center ring-2 ring-white"
                  aria-label={`已勾选审核通过商户 ${selectedApprovedCount} 个`}
                >
                  {selectedApprovedCount}
                </span>
              )}
              <button
                onClick={handleSyncThirdParty}
                disabled={syncingThirdParty}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer disabled:cursor-wait disabled:opacity-60"
                aria-label="同步三方信息"
              >
                <SyncThirdPartyIcon size={18} spinning={syncingThirdParty} />
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                {syncingThirdParty ? '同步中…' : '同步三方信息'}
              </span>
            </div>
            )}
          </div>
        </div>
        <div className="overflow-x-auto min-h-[400px]">
          <table className="min-w-full divide-y divide-gray-200 table-fixed">
            <thead className="bg-[#f8faff]">
              <tr>
                <th className="w-12 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                    checked={paginatedData.length > 0 && paginatedData.every((m) => selectedIds.has(m.id))}
                    onChange={() => toggleSelectAll(paginatedData.map((m) => m.id))}
                  />
                </th>
                <th className="w-12 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">ID</th>
                <th className="w-40 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">创建时间</th>
                <th className="w-64 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">商户名称</th>
                <th className="w-64 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">经营名称</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">联系人</th>
                {!isTeamRole && (<th className="w-32 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">联系电话</th>)}
                <th className="w-48 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">聚合商户号</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">商户性质</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">账户类型</th>
                <th className="w-32 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">哆鑫宝账号</th>
                <th className="w-40 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">业务员信息</th>
                <th className="w-28 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">所属团队</th>
                <th className="w-32 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">所属运营中心</th>
                <th className="w-32 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">所属分公司</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">所属通道</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">结算周期</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">审核状态</th>
                <th className="w-52 min-w-[210px] px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">三方商户号</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">交易状态</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">商户状态</th>
                <th className="w-40 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">当前通道入网时间</th>
                <th className="w-40 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">首次入网时间</th>
                <th className="w-40 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">通道变更状态</th>
                <th className="w-32 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider sticky right-0 bg-[#f8faff] shadow-[-2px_0_4px_rgba(0,0,0,0.02)] whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedData.length > 0 ? (
                paginatedData.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-blue-50/30">
                    <td className="px-2 py-4 whitespace-nowrap text-xs text-gray-900 border-r border-gray-50 text-center">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-blue-600 cursor-pointer"
                        checked={selectedIds.has(item.id)}
                        onChange={() => toggleSelect(item.id)}
                      />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-900 border-r border-gray-50 text-center">{item.id}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-500 border-r border-gray-50 text-center">{item.createTime}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.merchantName}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.operatingName}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.contactPerson}</td>
                    {!isTeamRole && (<td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.contactPhone}</td>)}
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.aggregatedMerchantId}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.merchantNature}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.accountType}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{isTeamRole ? maskValue('duoxinbaoAccount', item.duoxinbaoAccount) : item.duoxinbaoAccount}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.salesPerson || '-'}（{isTeamRole ? maskValue('duoxinbaoAccount', item.duoxinbaoAccount) : item.duoxinbaoAccount}）</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.teamName || '-'}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.operatingCenter || '-'}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.branchCompany || '-'}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span>{item.channel}</span>
                        {hasReOnboardChannel(item) && (
                          <span
                            className="px-1.5 py-0.5 rounded-full bg-violet-50 text-violet-600 text-[10px] font-semibold border border-violet-100"
                            title="该商户已存在审核通过的通道记录，切换通道时可使用「重新入网」"
                          >
                            可重新入网
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-center border-r border-gray-50">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.settlementType === 'D0' 
                          ? 'bg-blue-50 text-blue-600' 
                          : item.settlementType === 'D1'
                          ? 'bg-purple-50 text-purple-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}>
                        {item.settlementType || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs border-r border-gray-50 text-gray-600 text-center">{item.auditStatus}</td>
                    <td className="px-3 py-3 text-xs border-r border-gray-50 text-left whitespace-nowrap">
                      {item.thirdPartyMerchantId?.includes('\n') ? (
                        <div className="font-mono text-xs space-y-0.5 inline-block text-left w-full min-w-[190px]">
                          {item.thirdPartyMerchantId.split('\n').map((line, idx) => (
                            <div key={idx} className={idx === 0 ? "text-center font-medium text-gray-900 tracking-tight" : "text-gray-700 text-[11.5px]"}>
                              {line}
                            </div>
                          ))}
                          {item.channel === '国通' && item.douyinMerchantId && (
                            <div className="flex items-center justify-between text-gray-600 gap-1 text-[11.5px]">
                              <span className="text-gray-500 font-sans">抖音号：</span>
                              <span className="text-gray-800">{item.douyinMerchantId}</span>
                            </div>
                          )}
                        </div>
                      ) : (item.thirdPartyMerchantId || item.alipayMerchantId || item.wechatMerchantId || item.unionpayMerchantId || (item.channel === '国通' && item.douyinMerchantId)) ? (
                        <div className="font-mono text-xs space-y-0.5 inline-block text-left w-full min-w-[190px]">
                          <div className="text-center font-medium text-gray-900 tracking-tight">
                            {item.thirdPartyMerchantId || item.unionpayMerchantId || '-'}
                          </div>
                          <div className="flex items-center justify-between text-gray-600 gap-1 text-[11.5px]">
                            <span className="text-gray-500 font-sans">支付宝号：</span>
                            <span className="text-gray-800">{item.alipayMerchantId || '-'}</span>
                          </div>
                          <div className="flex items-center justify-between text-gray-600 gap-1 text-[11.5px]">
                            <span className="text-gray-500 font-sans">微信号：</span>
                            <span className="text-gray-800">{item.wechatMerchantId || '-'}</span>
                          </div>
                          <div className="flex items-center justify-between text-gray-600 gap-1 text-[11.5px]">
                            <span className="text-gray-500 font-sans">银联商户号：</span>
                            <span className="text-gray-800">{item.unionpayMerchantId || item.thirdPartyMerchantId || '-'}</span>
                          </div>
                          {/* 抖音号：仅国通通道展示 */}
                          {item.channel === '国通' && (
                            <div className="flex items-center justify-between text-gray-600 gap-1 text-[11.5px]">
                              <span className="text-gray-500 font-sans">抖音号：</span>
                              <span className="text-gray-800">{item.douyinMerchantId || '-'}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center text-gray-400">-</div>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs border-r border-gray-50 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.transactionStatus === '开启' 
                          ? 'bg-emerald-50 text-emerald-600' 
                          : 'bg-rose-50 text-rose-600'
                      }`}>
                        {item.transactionStatus || '关停'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs border-r border-gray-50 text-gray-600 text-center">{item.merchantStatus}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-500 border-r border-gray-50 text-center">{item.onboardingTime || '-'}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-500 border-r border-gray-50 text-center">{item.firstEntryTime || '-'}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">
                      {!item.channelChangeStatus || item.channelChangeStatus === '无' ? (
                        <span className="text-gray-400">无</span>
                      ) : (
                        <div className="flex flex-col items-center gap-1">
                          <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            切换中
                          </span>
                          {item.targetChannel && (
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 text-[10px] font-semibold whitespace-nowrap">
                              目标通道 {item.targetChannel}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-center text-xs font-medium sticky right-0 bg-white shadow-[-2px_0_4px_rgba(0,0,0,0.02)] border-l border-gray-50">
                      <div className="flex justify-center space-x-2 text-primary-600">
                        {item.auditStatus.trim() === '审核通过' && (
                          <button
                            onClick={() => setChangeModal(item)}
                            className="hover:text-primary-900"
                          >
                            变更
                          </button>
                        )}

                        {/* 兴业自收单：审核通过后可在操作列「更新三方资料」（权限可配置） */}
                        {item.auditStatus.trim() === '审核通过' &&
                          item.channel?.includes('兴业') &&
                          hasButton('btn:merchant:update-third-party-info') && (
                            <button
                              onClick={() => handleUpdateThirdPartyInfo(item)}
                              disabled={updatingThirdPartyInfoId === item.id}
                              className="hover:text-primary-900 disabled:text-gray-400 disabled:cursor-not-allowed"
                            >
                              {updatingThirdPartyInfoId === item.id ? '更新中…' : '更新三方资料'}
                            </button>
                          )}

                        {item.auditStatus.trim() === '终审拒绝' && <button className="hover:text-primary-900">重新进件</button>}
                        <button onClick={() => setDetailMerchant(item)} className="hover:text-primary-900">详情</button>
                        <div className="relative">
                          <button 
                            data-portal-trigger="true"
                            onClick={(e) => {
                              console.log('Item:', item);
                              setAnchorEl(e.currentTarget);
                              setOpenMenuId(openMenuId === item.id ? null : item.id);
                            }}
                            className="flex items-center hover:text-primary-900"
                          >
                            更多 <ChevronDown size={14} className="ml-0.5" />
                          </button>
                          
                          {openMenuId === item.id && anchorEl && createPortal(
                            <div 
                              data-portal-menu="true"
                              style={getMenuPortalStyle(anchorEl)}
                              className="w-48 bg-white border border-gray-200 rounded-xl shadow-2xl z-[9999] py-1 text-center overflow-y-auto overscroll-contain divide-y divide-gray-100 animate-in fade-in zoom-in-95 duration-100"
                            >
                              <div className="flex flex-col">
                                {/* 不可切换时隐藏；通道不在可切换范围 / 24h 内已达 3 次时按钮置灰、不可点击 */}
                                {(() => {
                                  const el = checkChannelSwitchEligibility(item, switchCtx, recentSwitchIds);
                                  if (el.ok) {
                                    return (
                                      <button
                                        title="发起通道切换"
                                        onClick={() => { setPickSwitchMerchant(item); setOpenMenuId(null); }}
                                        className="w-full px-4 py-2 text-sm text-left cursor-pointer hover:bg-gray-50 text-primary-600"
                                      >
                                        切换通道
                                      </button>
                                    );
                                  }
                                  if (el.reason === CHANNEL_RANGE_TIP) {
                                    return (
                                      <button
                                        type="button"
                                        aria-disabled="true"
                                        tabIndex={-1}
                                        title={`该商户所属通道「${item.channel}」不支持切换通道`}
                                        className="w-full px-4 py-2 text-sm text-left text-gray-300 cursor-not-allowed select-none"
                                      >
                                        切换通道
                                      </button>
                                    );
                                  }
                                  // 同一商户 24h 内「发起 + 重提」累计已达 3 次
                                  if (el.reason === SWITCH_LIMIT_TIP) {
                                    return (
                                      <button
                                        type="button"
                                        aria-disabled="true"
                                        tabIndex={-1}
                                        title={SWITCH_LIMIT_TIP}
                                        className="w-full px-4 py-2 text-sm text-left text-gray-300 cursor-not-allowed select-none"
                                      >
                                        切换通道
                                      </button>
                                    );
                                  }
                                  return null;
                                })()}
                                {/* 结算周期已是 D0：展示该商户已签署的「笔笔提（D+0）业务开通承诺函」图片 */}
                                {item.settlementType === 'D0' && (
                                  <button
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setSignedAgreementMerchant(item);
                                    }}
                                    className="w-full px-4 py-2 text-sm text-left cursor-pointer hover:bg-gray-50 text-primary-600"
                                  >
                                    查看D0协议
                                  </button>
                                )}
                                {/* 非 D0 但已开通 D0：仍可查看协议模板（dxb协议管理上传） */}
                                {item.settlementType !== 'D0' && item.d0Status === '已开通' && (
                                  <button
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      if (!d0Agreement?.fileUrl) {
                                        showToast('开通D0协议暂未上传，请先到「系统管理 → dxb协议管理」上传', 'error');
                                        return;
                                      }
                                      setD0AgreementPreview({ merchant: item, agreement: d0Agreement });
                                    }}
                                    className="w-full px-4 py-2 text-sm text-left cursor-pointer hover:bg-gray-50 text-primary-600"
                                  >
                                    开通D0协议
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    showToast(`已向商户【${item.merchantName}】发起微信绑定，请商户在微信端确认`, 'success');
                                  }}
                                  className="w-full px-4 py-2 text-sm text-left cursor-pointer hover:bg-gray-50 text-primary-600"
                                >
                                  绑定微信
                                </button>
                                {item.auditStatus.trim() === '未提交' && item.merchantStatus !== '已清除' && (
                                  <>
                                    <button
                                      onClick={() => {
                                        openClearTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left cursor-pointer"
                                    >
                                      清除商户
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '待预检' && item.merchantStatus !== '已清除' && (
                                  <>
                                    <button
                                      onClick={() => {
                                        openClearTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left cursor-pointer"
                                    >
                                      清除商户
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '预检中' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '预检驳回' && item.merchantStatus !== '已清除' && (
                                  <>
                                    <button
                                      onClick={() => {
                                        openClearTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left cursor-pointer"
                                    >
                                      清除商户
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查看驳回原因</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '终审中' && (
                                  <>
                                    {(item.channel?.trim() === '兴业自收单' || item.channel?.trim() === '华夏自收单-GT') && (
                                      <button
                                        onClick={() => {
                                          setRowAuditModal({ merchant: item, reason: '' });
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left border-b border-gray-100"
                                      >
                                        修改审核状态
                                      </button>
                                    )}
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                    <button
                                      onClick={() => handleTerminateOnboarding(item)}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >终止入网</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '终审驳回' && item.merchantStatus !== '已清除' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查看驳回原因</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">补充驳回原因</button>
                                    <button
                                      onClick={() => {
                                        openClearTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left cursor-pointer"
                                    >
                                      清除商户
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '终审拒绝' && item.merchantStatus !== '已清除' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查看拒绝原因</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">补充拒绝原因</button>
                                    <button
                                      onClick={() => {
                                        openClearTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left cursor-pointer"
                                    >
                                      清除商户
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '待签约' && item.merchantStatus !== '已清除' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查询签约链接</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">签约状态查询</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left" onClick={() => { setModifyPhoneMerchant(item); setOpenMenuId(null); }}>修改签约手机号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查询修改状态</button>
                                    <button
                                      onClick={() => {
                                        openClearTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left cursor-pointer"
                                    >
                                      清除商户
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '审核通过' && item.merchantStatus !== '已清除' && (
                                  <>
                                    <button
                                      onClick={() => {
                                        openClearTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left border-b border-gray-100 cursor-pointer"
                                    >
                                      清除商户
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left border-b border-gray-100">修改账号</button>
                                    <button
                                      onClick={() => {
                                        setResetPwdTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left border-b border-gray-100 cursor-pointer"
                                    >登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left border-b border-gray-100">退款密码重置</button>
                                    <button 
                                      onClick={() => {
                                        // 重复申请校验已挪到弹窗内（点击确定时校验），此处直接打开弹窗
                                        setSettleCycleModal(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-blue-600 text-sm text-left border-b border-gray-100 font-medium"
                                    >
                                      开启D0交易
                                    </button>
                                    {item.channel?.trim() === '华夏自收单-GT' && (
                                      <button
                                        onClick={() => {
                                          setUpdateSubMerchantModal(item);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full px-4 py-2 hover:bg-gray-50 text-blue-600 text-sm text-left border-b border-gray-100 font-medium"
                                      >
                                        更新商户号
                                      </button>
                                    )}
                                    {item.channel?.includes('兴业') &&
                                      hasButton('btn:merchant:update-third-party-info') && (
                                        <button
                                          onClick={() => handleUpdateThirdPartyInfo(item)}
                                          className="w-full px-4 py-2 hover:bg-gray-50 text-red-600 font-semibold text-sm text-left cursor-pointer"
                                        >
                                          更新三方资料
                                        </button>
                                      )}
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">发起终端绑定</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">同步终端状态</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">发起终端解绑</button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setUpdateThirdPartyModalItem(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-blue-600 text-sm text-left font-medium cursor-pointer"
                                    >
                                      更新三方商户号
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">刷新经纬度</button>
                                  </>
                                )}
                                {hasButton('btn:merchant:toggle-transaction') &&
                                  item.merchantStatus !== '热区已关停' && item.merchantStatus !== '已清除' && (
                                  item.transactionStatus === '开启' ? (
                                    <button
                                      onClick={() => {
                                        setCloseApplyReason('');
                                        setCloseApplyError(false);
                                        setCloseApplyTarget(item);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-600 font-semibold text-sm text-left"
                                    >
                                      关停交易
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setConfirmModal({
                                          id: item.id,
                                          merchantName: item.merchantName,
                                          action: 'open'
                                        });
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-green-600 font-semibold text-sm text-left"
                                    >
                                      开启交易
                                    </button>
                                  )
                                )}
                              </div>
                            </div>,
                            document.body
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={22} className="px-4 py-10 text-center text-gray-400 text-sm">暂无数据</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Wrapper */}
        <div className="px-6 py-4 flex items-center justify-between border-t border-gray-200 bg-[#fbfcfd]">
          <div className="flex items-center text-xs text-gray-500 space-x-1">
            <span>{filteredData.length === 0 ? '0-0' : `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, filteredData.length)}`} 共 {filteredData.length.toLocaleString()}条</span>
            <div className="flex items-center ml-4 space-x-1">
              <button 
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="w-7 h-7 border border-gray-200 flex items-center justify-center rounded hover:bg-gray-50 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed"
              ><ChevronLeft size={14}/></button>
              {getPageNumbers().map((page, idx) =>
                typeof page === 'string' ? (
                  <span key={`ellipsis-${idx}`} className="px-1 text-gray-300">...</span>
                ) : (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`w-7 h-7 border border-gray-200 flex items-center justify-center rounded text-xs hover:bg-gray-50 ${
                      page === currentPage ? 'border-primary-600 bg-primary-600 text-white shadow-sm' : 'text-gray-500'
                    }`}
                  >{page}</button>
                )
              )}
              <button 
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="w-7 h-7 border border-gray-200 flex items-center justify-center rounded hover:bg-gray-50 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed"
              ><ChevronRight size={14}/></button>
            </div>
            
            <div className="flex items-center ml-4">
              <select 
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="border border-gray-200 rounded px-2 py-1 text-xs outline-none bg-white font-medium"
              >
                <option value={10}>10条/页</option>
                <option value={20}>20条/页</option>
                <option value={50}>50条/页</option>
              </select>
            </div>

            <div className="flex items-center ml-4 space-x-1">
              <span className="text-gray-400">跳至</span>
              <input 
                className="w-10 h-7 border border-gray-300 rounded text-center outline-none focus:border-primary-500 font-medium" 
                value={jumpPageInput}
                placeholder={String(currentPage)}
                onChange={(e) => setJumpPageInput(e.target.value.replace(/\D/g, ''))}
                onKeyDown={handleJumpKeyDown}
                onBlur={handleJumpPage}
              />
              <span className="text-gray-400">页</span>
            </div>
          </div>
        </div>
        {modifyPhoneMerchant && (
          <ModifyPhoneModal 
            merchant={modifyPhoneMerchant} 
            onClose={() => setModifyPhoneMerchant(null)} 
          />
        )}
        {detailMerchant && (
          <MerchantDetailModal
            merchant={detailMerchant}
            onClose={() => setDetailMerchant(null)}
            onSwitchChannel={(m) => { setDetailMerchant(null); setPickSwitchMerchant(m); }}
          />
        )}
        {editMerchant && (
          <MerchantBasicInfoChangeModal
            merchant={editMerchant}
            onClose={() => setEditMerchant(null)}
            onSaved={() => {
              // 商户基本信息变更保存后，重新加载商户列表（合并覆盖数据）
              setMerchants(buildMerchants());
            }}
          />
        )}
        {updateSubMerchantModal && (
          <UpdateHuaxiaSubMerchantModal
            merchant={updateSubMerchantModal}
            onClose={() => setUpdateSubMerchantModal(null)}
            onSave={(wechatId, alipayId, unionpayId) => {
              handleSaveSubMerchantIds(updateSubMerchantModal, wechatId, alipayId, unionpayId);
            }}
          />
        )}
        {updateThirdPartyModalItem && (
          <UpdateThirdPartyMerchantModal
            merchant={updateThirdPartyModalItem}
            onClose={() => setUpdateThirdPartyModalItem(null)}
            onSave={(thirdPartyId, wechatId, alipayId, unionpayId, douyinId, terminalNotice) => {
              handleSaveThirdPartyIds(
                updateThirdPartyModalItem,
                thirdPartyId,
                wechatId,
                alipayId,
                unionpayId,
                douyinId,
                terminalNotice
              );
            }}
            showToast={showToast}
          />
        )}
        <CsvImportModal
          open={csvImportOpen}
          onClose={() => setCsvImportOpen(false)}
          onBackToSelectChannel={() => {
            setCsvImportOpen(false);
            setChannelSelectOpen(true);
          }}
          merchants={merchants}
          onBatchUpdate={(updated) => {
            // 记录三方商户信息覆盖操作（供高级角色在操作记录页查看覆盖记录），
            // 变更明细固定 7 项：商户名称、统一社会信用代码、审核状态、三方商户号、
            // 微信子商户号、支付宝子商户号、银联商户号（前后一致也展示）。
            updated.forEach((u) => {
              const old = merchants.find((m) => m.id === u.id);
              if (!old) return;
              const changes: { field: string; oldValue: string; newValue: string }[] = [
                { field: '商户名称', oldValue: old.merchantName, newValue: u.merchantName },
                { field: '统一社会信用代码', oldValue: old.businessLicense || '', newValue: u.businessLicense || '' },
                { field: '审核状态', oldValue: old.auditStatus, newValue: u.auditStatus },
                { field: '三方商户号', oldValue: old.thirdPartyMerchantId || '', newValue: u.thirdPartyMerchantId || '' },
                { field: '微信子商户号', oldValue: old.wechatMerchantId || '', newValue: u.wechatMerchantId || '' },
                { field: '支付宝子商户号', oldValue: old.alipayMerchantId || '', newValue: u.alipayMerchantId || '' },
                { field: '银联商户号', oldValue: old.unionpayMerchantId || '', newValue: u.unionpayMerchantId || '' },
              ];
              // 7 项均无变化则不产生记录；否则固定展示全部 7 项
              if (!changes.some((c) => c.oldValue !== c.newValue)) return;
              appendStatusUpdateRecord({
                id: `${Date.now()}-${u.id}`,
                merchantId: u.id,
                merchantName: u.merchantName,
                operatingName: u.operatingName,
                merchantNature: u.merchantNature,
                contactPerson: u.contactPerson,
                contactPhone: u.contactPhone,
                aggregatedMerchantId: u.aggregatedMerchantId,
                channel: u.channel,
                operationType: '三方商户信息覆盖',
                operator,
                operationTime: nowStr(),
                changes,
              });
            });
            // 批量覆盖更新系统商户数据（三方字段覆盖系统字段，审核状态置为审核通过）
            setMerchants((prev) => {
              const next = prev.map((m) => {
                const found = updated.find((u) => u.id === m.id);
                return found || m;
              });
              return next;
            });
            if (updated.length > 0) {
              // 跳转至第一个被覆盖商户所在页，便于用户立即看到更新结果
              const firstIdx = filteredData.findIndex((m) => m.id === updated[0].id);
              if (firstIdx >= 0) {
                setCurrentPage(Math.floor(firstIdx / pageSize) + 1);
              }
            }
          }}
        />

        {/* 导入三方数据通道选择流程弹窗 */}
        <ImportChannelSelectModal
          open={channelSelectOpen}
          onClose={() => setChannelSelectOpen(false)}
          onSelect={handleSelectImportChannel}
        />

        {/* 终审驳回导入弹窗（按通道匹配聚合商户号后回写审核状态与驳回原因） */}
        <MerchantRejectImportModal
          open={rejectImportOpen}
          channel={rejectImportChannel}
          onClose={() => setRejectImportOpen(false)}
          onBackToSelect={() => {
            setRejectImportOpen(false);
            setChannelSelectOpen(true);
          }}
          merchants={merchants}
          onSubmit={(items) => {
            const time = nowStr();
            items.forEach(({ merchant: u, rejectReason }) => {
              appendStatusUpdateRecord({
                id: `${Date.now()}-${u.id}`,
                merchantId: u.aggregatedMerchantId,
                merchantName: u.merchantName,
                operatingName: u.operatingName,
                merchantNature: u.merchantNature,
                contactPerson: u.contactPerson,
                contactPhone: u.contactPhone,
                aggregatedMerchantId: u.aggregatedMerchantId,
                channel: u.channel || rejectImportChannel,
                operationType: '审核状态变更记录',
                operator,
                operationTime: time,
                auditStatus: '终审驳回',
                rejectReason,
                changes: [{ field: '审核状态', oldValue: '终审中', newValue: '终审驳回' }],
              });
            });
            setMerchants((prev) =>
              prev.map((m) => {
                const hit = items.find((i) => i.merchant.id === m.id);
                if (!hit) return m;
                return {
                  ...m,
                  auditStatus: '终审驳回',
                  auditRecords: [
                    ...(m.auditRecords ?? []),
                    {
                      time,
                      content: `导入更新：审核状态由终审中变更为终审驳回（驳回原因：${hit.rejectReason}）`,
                      operator,
                    },
                  ],
                };
              }),
            );
            if (items.length > 0) {
              showToast(`已更新 ${items.length} 家商户审核状态为「终审驳回」。`, 'success');
            }
          }}
        />

        {/* 华夏自收单-GT 导入三方数据与国通通道报备弹窗 */}
        <HuaxiaGtCsvImportModal
          open={huaxiaGtImportOpen}
          onClose={() => setHuaxiaGtImportOpen(false)}
          onBackToSelectChannel={() => {
            setHuaxiaGtImportOpen(false);
            setChannelSelectOpen(true);
          }}
          merchants={merchants}
          onBatchUpdate={(updated) => {
            // 记录华夏自收单-GT三方商户信息覆盖与国通通道报备记录
            updated.forEach((u) => {
              const old = merchants.find((m) => m.id === u.id);
              if (!old) return;
              const changes: { field: string; oldValue: string; newValue: string }[] = [
                { field: '商户名称', oldValue: old.merchantName, newValue: u.merchantName },
                { field: '统一社会信用代码', oldValue: old.businessLicense || '', newValue: u.businessLicense || '' },
                { field: '审核状态', oldValue: old.auditStatus, newValue: u.auditStatus },
                { field: '三方商户号', oldValue: old.thirdPartyMerchantId || '', newValue: u.thirdPartyMerchantId || '' },
                { field: '银联商户号', oldValue: old.unionpayMerchantId || '', newValue: u.unionpayMerchantId || '' },
                { field: '微信子商户号', oldValue: old.wechatMerchantId || '', newValue: u.wechatMerchantId || '' },
                { field: '支付宝子商户号', oldValue: old.alipayMerchantId || '', newValue: u.alipayMerchantId || '' },
                { field: '实际经营地址', oldValue: old.actualAddress || '', newValue: u.actualAddress || '' },
              ];
              saveMerchantOverride(u as unknown as { id: string } & Record<string, unknown>);
              appendStatusUpdateRecord({
                id: `${Date.now()}-${u.id}`,
                merchantId: u.aggregatedMerchantId,
                merchantName: u.merchantName,
                operatingName: u.operatingName,
                merchantNature: u.merchantNature,
                contactPerson: u.contactPerson,
                contactPhone: u.contactPhone,
                aggregatedMerchantId: u.aggregatedMerchantId,
                channel: u.channel,
                operationType: '三方商户信息覆盖',
                operator,
                operationTime: nowStr(),
                changes,
              });
            });
            // 批量覆盖更新系统商户数据（三方字段覆盖系统字段，审核状态置为审核通过）
            setMerchants((prev) => {
              const next = prev.map((m) => {
                const found = updated.find((u) => u.id === m.id);
                return found || m;
              });
              return next;
            });
            if (updated.length > 0) {
              // 跳转至第一个被覆盖商户所在页，便于用户立即看到更新结果
              const firstIdx = filteredData.findIndex((m) => m.id === updated[0].id);
              if (firstIdx >= 0) {
                setCurrentPage(Math.floor(firstIdx / pageSize) + 1);
              }
            }
          }}
        />

        {/* 导入清除商户数据弹窗 */}
        <ImportClearMerchantDataModal
          open={clearImportOpen}
          onClose={() => setClearImportOpen(false)}
          merchants={merchants}
          onSubmitted={(count) => showToast(`已申请，等待审核（${count} 家商户）`, 'success')}
        />

        {/* 清除商户弹窗（单个商户） */}
        <ClearMerchantModal
          open={!!clearTarget}
          merchant={clearTarget}
          onClose={() => setClearTarget(null)}
          onSubmit={({ merchant, reasonText, unboundCount }) => {
            alert(
              `已提交「${merchant.merchantName}」清除申请：${reasonText}` +
                (unboundCount > 0 ? `\n已自动解绑 ${unboundCount} 台设备` : '') +
                '\n请前往「商户资料变更审核表」进行审核',
            );
          }}
        />

        {/* 登录密码重置弹窗（自定义 / 随机生成，可复制） */}
        <MerchantResetPasswordModal
          open={!!resetPwdTarget}
          merchant={resetPwdTarget}
          onCancel={() => setResetPwdTarget(null)}
          onConfirm={handleResetLoginPassword}
        />
        {/* 申请关停交易：提交后进入平台审核，审核通过后方可关停 */}
        {closeApplyTarget && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[10002] p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[28px] shadow-2xl p-6 w-[480px] max-w-full border border-gray-100 animate-in zoom-in-95 duration-200">
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 shadow-sm">
                  <AlertCircle size={22} />
                </span>
                <span>申请关停交易</span>
              </h3>

              <div className="bg-slate-50 rounded-2xl p-4 mb-4 text-sm text-left text-gray-600 space-y-1.5 border border-slate-100">
                <div>
                  <span className="text-gray-400 font-medium text-xs">商户名: </span>
                  <span className="text-gray-800 font-semibold text-sm">{closeApplyTarget.merchantName}</span>
                </div>
                <div>
                  <span className="text-gray-400 font-medium text-xs">聚合商户号: </span>
                  <span className="text-gray-800 font-mono text-sm">{closeApplyTarget.aggregatedMerchantId || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 font-medium text-xs">所属通道: </span>
                  <span className="text-gray-800 text-sm">{closeApplyTarget.channel || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 font-medium text-xs">当前交易状态: </span>
                  <span className="text-gray-800 text-sm">{closeApplyTarget.transactionStatus || '开启'}</span>
                </div>
                <div className="pt-1 text-amber-700 text-xs leading-relaxed">
                  关停后该商户将无法进行交易业务。提交申请后需经平台审核，审核通过后方可完成关停交易。
                </div>
              </div>

              <div className="mb-5">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  申请关停原因 <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={closeApplyReason}
                  onChange={(e) => {
                    setCloseApplyReason(e.target.value);
                    if (e.target.value.trim().length >= 5) setCloseApplyError(false);
                  }}
                  rows={3}
                  placeholder="请填写申请关停原因（至少 5 个字）"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none transition-all resize-none ${
                    closeApplyError
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
                  }`}
                />
                {closeApplyError && <div className="mt-1 text-xs text-rose-500">申请关停原因至少填写 5 个字</div>}
              </div>

              <div className="flex justify-end gap-3 font-medium">
                <button
                  onClick={() => { setCloseApplyTarget(null); setCloseApplyReason(''); setCloseApplyError(false); }}
                  className="px-5 py-2.5 rounded-full border border-gray-300 hover:bg-slate-50 text-gray-700 text-sm font-semibold transition-all shadow-sm"
                >
                  取消
                </button>
                <button
                  onClick={handleSubmitCloseApply}
                  className="px-5 py-2.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold shadow-sm shadow-rose-200 transition-all"
                >
                  提交申请
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 开启交易：二次确认后即时生效 */}
        {confirmModal && confirmModal.action === 'open' && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[10002] p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[28px] shadow-2xl p-6 w-[440px] max-w-full text-center md:text-left border border-gray-100 animate-in zoom-in-95 duration-200">
              <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center justify-center md:justify-start gap-2">
                <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 shadow-sm">
                  <CheckCircle2 size={22} />
                </span>
                <span>确认开启交易？</span>
              </h3>

              <div className="bg-slate-50 rounded-2xl p-4 mb-5 text-sm text-left text-gray-600 space-y-1.5 border border-slate-100">
                <div>
                  <span className="text-gray-400 font-medium text-xs">商户名: </span>
                  <span className="text-gray-800 font-semibold text-sm">{confirmModal.merchantName}</span>
                </div>
                <div>
                  <span className="text-gray-400 font-medium text-xs">确认提示: </span>
                  <span className="text-gray-700 text-sm">开启后将恢复该商户的交易业务，请确认是否操作。</span>
                </div>
              </div>

              <div className="flex justify-end gap-3 font-medium">
                <button
                  onClick={() => setConfirmModal(null)}
                  className="px-5 py-2.5 rounded-full border border-gray-300 hover:bg-slate-50 text-gray-700 text-sm font-semibold transition-all shadow-sm"
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    handleStatusChange(confirmModal.id, '正常', '开启');
                    setConfirmModal(null);
                  }}
                  className="px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold shadow-sm shadow-emerald-200 transition-all"
                >
                  确认
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 批量关停交易：导入表格式抽屉 */}
        <BatchCloseTransactionImportModal
          open={batchCloseImportOpen}
          onClose={() => setBatchCloseImportOpen(false)}
          merchants={merchants}
          operator={operator}
          onSubmitted={(matched) => {
            // 申请记录已由弹窗写入关停申请 store，这里只做提示
            showToast(`已提交 ${matched.length} 户「关停交易」审核申请，等待审核`, 'success');
          }}
        />

        {/* 行级修改审核状态弹窗 */}
        {rowAuditModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[28px] shadow-2xl p-7 w-[480px] max-w-full border border-gray-100 animate-in zoom-in-95 duration-200">
              <h3 className="text-xl font-bold text-gray-900 mb-5 flex items-center gap-3">
                <span className="w-11 h-11 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 shadow-sm">
                  <AlertCircle size={22} />
                </span>
                修改审核状态
              </h3>

              <div className="bg-slate-50 rounded-2xl p-5 mb-4 border border-slate-100 space-y-3">
                <div className="text-sm flex items-center gap-2">
                  <span className="text-gray-400 font-medium">商户名称: </span>
                  <span className="text-gray-800 font-semibold">{rowAuditModal.merchant.merchantName}</span>
                </div>
                <div className="text-sm flex items-center gap-2">
                  <span className="text-gray-400 font-medium">所属通道: </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                    {rowAuditModal.merchant.channel}
                  </span>
                </div>
                <div className="text-sm flex items-center gap-2">
                  <span className="text-gray-400 font-medium">状态变更: </span>
                  <span className="text-gray-800 font-semibold">
                    终审中
                    <ArrowRight size={14} className="inline mx-1.5 text-amber-500" />
                    终审驳回
                  </span>
                </div>
              </div>

              <div className="mb-4">
                <div className="text-sm mb-2 flex items-center">
                  <span className="text-gray-700 font-medium">驳回原因</span>
                </div>
                <textarea
                  value={rowAuditModal.reason}
                  onChange={(e) => setRowAuditModal(prev => prev && { ...prev, reason: e.target.value })}
                  rows={3}
                  placeholder="请输入驳回原因（至少 5 个字）…"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 resize-none transition-all"
                />
              </div>

              <p className="text-xs text-amber-700 mb-4">审核驳回后不可直接恢复，需通过重新变更流程处理</p>

              <div className="flex justify-end gap-3 font-medium">
                <button
                  onClick={() => setRowAuditModal(null)}
                  className="px-6 py-2.5 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-all shadow-sm"
                >
                  取消
                </button>
                <button
                  onClick={handleRowAuditConfirm}
                  disabled={rowAuditModal.reason.trim().length < 5}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold shadow-md transition-all active:scale-[0.97] ${
                    rowAuditModal.reason.trim().length < 5
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                      : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-600/25'
                  }`}
                >
                  确认修改
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 商户转移弹窗 */}
        {assignOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[28px] shadow-2xl w-[760px] max-w-full border border-gray-100 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between px-7 py-3.5 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <UserPlus size={18} className="text-blue-600" /> 商户转移
                </h3>
                <button
                  onClick={() => setAssignOpen(false)}
                  className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="px-7 py-5 space-y-4">
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-sm text-gray-700 flex items-center justify-between">
                  <div>
                    已选商户：<span className="font-bold text-blue-600">{selectedIds.size}</span> 家
                  </div>
                  {assignRows.length > 0 && (
                    <button
                      onClick={handleExportAssignDetail}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Download size={13} className="text-blue-600" />
                      导出明细
                    </button>
                  )}
                </div>

                {/* 选中商户基本信息：聚合商户号 / 商户名称 / 所属区域 / 所属团队 / 所属运营中心 / 所属分公司（每页最多 10 条） */}
                {assignRows.length > 0 && (
                  <div className="border border-gray-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-gray-600 font-semibold border-b border-gray-200">
                        <tr>
                          <th className="px-3 py-2.5 font-mono">聚合商户号</th>
                          <th className="px-3 py-2.5">商户名称</th>
                          <th className="px-3 py-2.5">所属区域</th>
                          <th className="px-3 py-2.5">所属团队</th>
                          <th className="px-3 py-2.5">所属运营中心</th>
                          <th className="px-3 py-2.5">所属分公司</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {assignPageRows.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/60">
                            <td className="px-3 py-2.5 font-mono text-gray-600">{r.aggregatedMerchantId}</td>
                            <td className="px-3 py-2.5 font-semibold text-gray-800">{r.merchantName}</td>
                            <td className="px-3 py-2.5 text-gray-500">{r.region}</td>
                            <td className="px-3 py-2.5 text-gray-500">{r.teamName}</td>
                            <td className="px-3 py-2.5 text-gray-500">{r.operatingCenter}</td>
                            <td className="px-3 py-2.5 text-gray-500">{r.branchCompany}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {assignRows.length > ASSIGN_PAGE_SIZE && (
                      <div className="flex items-center justify-end gap-3 px-3 py-2 border-t border-gray-100 text-[11px] text-gray-500">
                        <button
                          type="button"
                          disabled={curAssignPage <= 1}
                          onClick={() => setAssignPage(curAssignPage - 1)}
                          className="px-2.5 py-1 rounded-lg border border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          上一页
                        </button>
                        <span className="font-mono">{curAssignPage} / {assignTotalPages}</span>
                        <button
                          type="button"
                          disabled={curAssignPage >= assignTotalPages}
                          onClick={() => setAssignPage(curAssignPage + 1)}
                          className="px-2.5 py-1 rounded-lg border border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          下一页
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <div className="text-sm mb-2 text-gray-700 font-medium">业务接收人（仅显示在职人员）</div>
                  <M3Select
                    value={assignReceiver}
                    onChange={(v) => setAssignReceiver(v as string)}
                    options={assignableReceivers.map((m) => ({ value: m.id, label: `${m.name}（${m.account}）· ${m.orgName}` }))}
                    placeholder="请选择业务接收人"
                    searchable={false}
                  />
                  {assignableReceivers.length === 0 && (
                    <p className="text-xs text-amber-600 mt-2">当前没有可用的在职人员</p>
                  )}
                  <p className="text-xs text-gray-400 mt-2">转移后，所选商户的业务员将更新为接收人，团队归属同步更新为接收人所属团队。</p>
                </div>
              </div>

              <div className="px-7 py-4 border-t border-gray-100 flex justify-end gap-3 font-medium">
                <button
                  onClick={() => setAssignOpen(false)}
                  className="px-6 py-2.5 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-all shadow-sm"
                >
                  取消
                </button>
                <button
                  onClick={handleAssignMerchants}
                  disabled={!assignReceiver}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold shadow-md transition-all active:scale-[0.97] ${
                    assignReceiver
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                  }`}
                >
                  确认转移
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 变更确认弹窗 */}
        {changeModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[28px] shadow-2xl w-[640px] max-w-full border border-gray-100 animate-in zoom-in-95 duration-200 overflow-hidden">
              {/* 标题栏 */}
              <div className="flex items-center justify-between px-7 py-3.5 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">选择</h3>
                <button
                  onClick={() => setChangeModal(null)}
                  className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* 按钮区域 */}
              <div className="px-7 py-5 flex flex-wrap gap-3">
                {/* 乐刷 / 富友 / 中投 渠道不开放「商户基本信息变更」入口 */}
                {!['乐刷', '富友', '中投'].includes(changeModal.channel) && (
                  <button
                    onClick={() => { setChangeModal(null); setEditMerchant(changeModal); }}
                    className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 active:scale-[0.97]"
                  >
                    商户基本信息变更
                  </button>
                )}
                <button
                  onClick={() => { setChangeModal(null); setSignupActivityForm(changeModal?.signupActivity || ''); setSignupActivityError(''); setSignupActivityModal(changeModal); }}
                  className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 active:scale-[0.97]"
                >
                  商户报名活动变更
                </button>
                <button
                  onClick={() => {
                    // 重复申请校验已挪到弹窗内（点击确定时校验），此处直接打开弹窗
                    setChangeModal(null);
                    setSettleCycleModal(changeModal);
                  }}
                  className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 active:scale-[0.97]"
                >
                  商户结算周期变更
                </button>
                {changeModal.channel === '国通' && changeModal.auditStatus.trim() === '审核通过' && (
                  <button
                    onClick={() => { setChangeModal(null); setSettlerChangeModal(changeModal); }}
                    className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 active:scale-[0.97]"
                  >
                    商户结算人变更
                  </button>
                )}
                {/* 银盛：查询变更状态（获取签约链接 / 未查询到变更记录 / 变更成功） */}
                {changeModal.channel === '银盛' && (
                  <button
                    onClick={() => { setChangeModal(null); handleOpenSignQuery(changeModal); }}
                    className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 active:scale-[0.97]"
                  >
                    查询变更状态
                  </button>
                )}
              </div>

              {/* 底部按钮 */}
              <div className="px-7 py-3 border-t border-gray-100 flex justify-end gap-3">
                <button
                  onClick={() => setChangeModal(null)}
                  className="px-6 py-2 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-all shadow-sm"
                >
                  关闭
                </button>
                <button
                  onClick={() => {
                    setChangeModal(null);
                    showToast('变更操作已确认', 'success');
                  }}
                  className="px-6 py-2 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all active:scale-[0.97]"
                >
                  确定
                </button>
              </div>
            </div>
          </div>
        )}

      {/* 银盛：签约链接弹窗（查询变更状态） */}
      <SignLinkModal
        open={!!signQuery}
        onClose={() => setSignQuery(null)}
        merchantName={signQuery?.merchant.merchantName}
        signUrl={signQuery?.signUrl}
        signStatus={signQuery?.signStatus}
        notFound={signQuery?.notFound}
        detailText={signQuery?.detailText}
        finishedTime={signQuery?.finishedTime}
        onRefresh={handleRefreshSignLink}
        onSignSuccess={handleSignSuccess}
        onSignFail={handleSignFail}
        onRevoke={handleRevokeSign}
      />

        {/* 商户报名活动变更弹窗 */}
        {signupActivityModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-lg max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
              {/* 头部 */}
              <div className="px-7 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center text-primary-600 shadow-sm">
                    <PencilLine size={20} />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">商户报名活动变更</h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      商户号：{signupActivityModal.aggregatedMerchantId || '—'} · 当前操作人：{operator}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSignupActivityModal(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
                >
                  <X size={18} />
                </button>
              </div>

              {/* 表单内容 */}
              <div className="flex-1 overflow-y-auto px-7 py-6">
                <div className="space-y-4">
                  {/* 商户信息 */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-gray-400 font-medium">商户名称：</span>
                      <span className="text-gray-800 font-semibold">{signupActivityModal.merchantName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-gray-400 font-medium">所属通道：</span>
                      <span className="text-gray-800 font-semibold">{signupActivityModal.channel}</span>
                    </div>
                  </div>

                  {/* 报名银行活动选择 */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      报名银行活动 <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={signupActivityForm}
                      onChange={(e) => setSignupActivityForm(e.target.value)}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition bg-white"
                    >
                      <option value="">请选择银行活动</option>
                      <option value="兴业银行郑州分行">兴业银行郑州分行</option>
                      <option value="兴业银行西安分行">兴业银行西安分行</option>
                    </select>
                  </div>

                  {/* 错误提示 */}
                  {signupActivityError && (
                    <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                      <AlertCircle size={16} />
                      {signupActivityError}
                    </div>
                  )}
                </div>
              </div>

              {/* 底部按钮 */}
              <div className="px-7 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50 shrink-0">
                <button
                  onClick={() => setSignupActivityModal(null)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition"
                >
                  取消
                </button>
                <button
                  onClick={handleSaveSignupActivity}
                  className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 shadow-sm flex items-center gap-2 transition"
                >
                  <Save size={16} />
                  保存修改
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 商户结算人变更弹窗 */}
        {settlerChangeModal && (
          <MerchantSettlerChangeModal
            merchant={settlerChangeModal}
            onClose={() => setSettlerChangeModal(null)}
            onNotify={showToast}
          />
        )}

        {/* 商户更多：开通D0协议 PDF 预览 */}
        {d0AgreementPreview && (
          <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="flex h-[86vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl animate-in zoom-in-95 duration-200 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-zinc-800">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">开通D0协议</h3>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-zinc-400">
                    {d0AgreementPreview.merchant.merchantName} · {d0AgreementPreview.agreement.fileName}
                  </p>
                </div>
                <button
                  onClick={() => setD0AgreementPreview(null)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                  title="关闭预览"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 bg-slate-100 dark:bg-zinc-950">
                <iframe
                  src={d0AgreementPreview.agreement.fileUrl}
                  title={`${d0AgreementPreview.merchant.merchantName} 开通D0协议`}
                  className="h-full w-full border-0"
                />
              </div>
              <div className="border-t border-slate-100 px-5 py-3 text-right dark:border-zinc-800">
                <button
                  onClick={() => setD0AgreementPreview(null)}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                >
                  关闭预览
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 结算周期为 D0：已签署协议图片预览 */}
        {signedAgreementMerchant && (
          <D0SignedAgreementModal
            merchant={signedAgreementMerchant}
            onClose={() => setSignedAgreementMerchant(null)}
            onToast={showToast}
          />
        )}

        {/* 单户结算方式变更弹窗 */}
        {settleCycleModal && (() => {
          const hasPending = hasPendingChange(settleCycleModal.id);
          return (
            <SettlementCycleChangeModal
              merchant={settleCycleModal}
              hasPendingChange={hasPending}
              onClose={() => setSettleCycleModal(null)}
              onNotify={showToast}
              onFeeSubmitted={(fee) => {
                // 持久化商户变更后的费率，供列表与下次打开弹窗回显
                saveMerchantOverride({ id: settleCycleModal.id, channelFee: fee });
                setMerchants((prev) => prev.map((m) => (m.id === settleCycleModal.id ? { ...m, channelFee: fee } : m)));
              }}
              onSubmitted={(updated, _target, applyKind) => {
                // 申请已提交，列表中的结算周期保持原值
                if (applyKind === 'force') {
                  // 不满足 90/30 条件但仍在平台内申请：需先通过平台审核，再自动发送通道审核
                  showToast(`商户「${updated.merchantName}」结算周期变更已申请，待平台审核通过后可自动发送通道审核`, 'success');
                } else {
                  showToast(`商户「${updated.merchantName}」结算周期变更已申请，待通道审核`, 'success');
                }
              }}
            />
          );
        })()}

        {/* 批量结算方式变更弹窗 */}
        {batchSettleModal && (
          <BatchSettlementCycleModal
            merchants={batchSettleModal}
            onClose={() => setBatchSettleModal(null)}
            onSubmitted={(_updatedList, summary) => {
              // 申请已提交，等待三方审核通过后才生效，列表结算周期保持原值
              let msg = `已提交 ${summary.directCount} 户直接变更、${summary.applyCount} 户申请`;
              if (summary.excludedCount > 0) {
                msg += `；${summary.excludedCount} 户需单户变更，未提交，如需处理请使用单户变更结算周期功能`;
              }
              showToast(msg, 'success');
            }}
          />
        )}

        {/* 支付通道切换：选择通道（第一步）/ 切换通道页（第二步） / 批量 / CSV 圈选 弹窗 */}
        {pickSwitchMerchant && (
          <ChannelPickModal
            merchant={pickSwitchMerchant}
            ctx={switchCtx}
            recent={recentSwitchIds}
            onClose={() => setPickSwitchMerchant(null)}
            onDirectSwitch={(target) => {
              const m = pickSwitchMerchant;
              setPickSwitchMerchant(null);
              // 已入网通道选择「直接切换」：复用历史资质立即割接生效（不进入资料填写页）
              handleConfirmSwitch(m.id, target, { fastApprove: true });
            }}
            onGoSwitch={(target, mode) => {
              setSwitchMode(mode);
              setSwitchInitTarget(target);
              setSwitchModal(pickSwitchMerchant);
              setPickSwitchMerchant(null);
            }}
          />
        )}
        {switchModal && (
          <ChannelSwitchModal
            merchant={switchModal}
            ctx={switchCtx}
            recent={recentSwitchIds}
            mode={switchMode}
            initialTarget={switchInitTarget}
            onClose={() => setSwitchModal(null)}
            onConfirmSwitch={handleConfirmSwitch}
          />
        )}
        {batchSwitchOpen && (
          <BatchChannelSwitchModal
            merchants={merchants.filter((m) => selectedIds.has(m.id))}
            ctx={switchCtx}
            recent={recentSwitchIds}
            onClose={() => setBatchSwitchOpen(false)}
            onConfirmBatch={handleConfirmBatch}
          />
        )}
        {csvSelectOpen && (
          <CsvSelectModal
            allMerchants={merchants}
            onClose={() => setCsvSelectOpen(false)}
            onApply={handleCsvApply}
          />
        )}

      </div>
    </div>
  );
}

/** 生成校验时间，保证晚于创建时间：同日 18:00 之前创建则当日 18:00 校验，否则次日 09:00 校验 */
function computeVerifyTime(createTime: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(createTime || '');
  if (!m) return createTime;
  const [, y, mo, d, hh, mi, ss] = m;
  const timeSec = Number(hh) * 3600 + Number(mi) * 60 + Number(ss);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (timeSec < 18 * 3600) {
    return `${y}-${mo}-${d} 18:00:00`;
  }
  const dt = new Date(Number(y), Number(mo) - 1, Number(d) + 1, 9, 0, 0);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} 09:00:00`;
}

/** 供「兴业异常商户表」等页面复用：返回与列表一致的当前商户数据（含覆盖）。并补齐全量 verifyTime 便于筛选。 */
export function getMerchantsForVerify(): Merchant[] {
  return applyMerchantOverrides(
    MOCK_MERCHANTS.map((m, i) => {
      const base = {
        ...m,
        ...buildMerchantDetailFields(m, i),
        salesPerson: m.salesPerson || `业务员${(i % 10) + 1}`,
        salesPersonAccount: m.salesPersonAccount || `13500000${String((i % 10) + 1).padStart(2, '0')}`,
        teamName: m.teamName || `团队${Math.floor(i / 6) + 1}`,
        settlementType: m.settlementType || defaultSettlementType(m.channel, i),
      } as Merchant;
      // 所有商户均生成校验时间（必须晚于创建时间）
      base.verifyTime = computeVerifyTime(m.createTime);
      // 三方商户号为空时派生填充，保证表格该列全部有值
      if (!m.thirdPartyMerchantId) {
        base.thirdPartyMerchantId = `8${String(100000000 + i * 7).padStart(11, '0')}`;
      }
      return base;
    })
  );
}

/** 供「切换通道商户」等页面复用：返回与商户列表一致的当前商户数据（含覆盖与切换演示字段） */
export function buildAllMerchants(): Merchant[] {
  return applyMerchantOverrides(
    MOCK_MERCHANTS.map((m, i) => {
      const baseDeviceTypes = (m.deviceTypes || (() => {
        // 约每 11 个商户有 1 个无设备；其余随机绑定 1~3 种设备，用于演示"包含"筛选
        if (i % 11 === 10) return [];
        const count = (i % 3) + 1;
        const picked = new Set<string>();
        for (let k = 0; k < count; k++) {
          picked.add(DEVICE_TYPE_VALUES[(i * 3 + k) % DEVICE_TYPE_VALUES.length]);
        }
        return Array.from(picked);
      })()).map(toCatalogProductName);
      /** 保证每个商户至少绑定一种「可操作设备」（碰一下云音箱 / 扫码王），已有则不重复添加 */
      const deviceTypes = baseDeviceTypes.some((t) => ACTIONABLE_DEVICE_TYPES.includes(t))
        ? baseDeviceTypes
        : [...baseDeviceTypes, ACTIONABLE_DEVICE_TYPES[i % ACTIONABLE_DEVICE_TYPES.length]];
      /** 设备台数：与 deviceTypes 保持一致（每种设备类型对应一台设备），用于演示一台商户多台设备 */
      const devices: MerchantDevice[] = deviceTypes.map((type, k) => {
        const catalog = getCatalogByProductName(type);
        return {
          qrCodeId: `${100000 + ((i * 7919 + k * 104729) % 900000)}`,
          sn: m.deviceInfo ? (k === 0 ? m.deviceInfo : `${m.deviceInfo}-${k + 1}`) : `SN${m.id.padStart(6, '0')}${k > 0 ? `-${k + 1}` : ''}`,
          type,
          category: catalog?.category,
          deviceTypeName: catalog?.deviceType,
        };
      });
      // 支付通道切换演示字段：通道变更状态统一为「无」（不再模拟「切换中」数据）
      // 重新入网演示商户展示已入网 2 个通道
      const isReOnboardDemo = REONBOARD_DEMO_MERCHANT_IDS.has(m.id);
      const chgStatus: Merchant['channelChangeStatus'] = '无';
      return {
        ...m,
        ...buildMerchantDetailFields(m, i),
        salesPerson: m.salesPerson || `业务员${(i % 10) + 1}`,
        salesPersonAccount: m.salesPersonAccount || `13500000${String((i % 10) + 1).padStart(2, '0')}`,
        teamName: m.teamName || `团队${Math.floor(i / 6) + 1}`,
        settlementType: m.settlementType || defaultSettlementType(m.channel, i),
        deviceTypes,
        /** 绑定设备的商户生成六位数码牌ID（无设备时为空） */
        qrCodeId: m.qrCodeId || (devices.length ? devices[0].qrCodeId : ''),
        /** 设备信息仍代表主设备，语义不变 */
        deviceInfo: m.deviceInfo || (devices.length ? devices[0].sn : undefined),
        /** 该商户绑定的全部设备（1~3 台） */
        devices,
        /** 服务费：约每 10 个商户有 1 个未退还，用于演示「未退费商户」场景 */
        serviceFeeReturned: m.serviceFeeReturned ?? i % 10 !== 9,
        /** 已缴纳服务费金额 */
        serviceFeeAmount: m.serviceFeeAmount ?? 99,
        // —— 支付通道切换演示字段 ——
        channelChangeStatus: chgStatus,
        targetChannel: undefined,
        channelChangeStep: undefined,
        enrolledChannelCount: isReOnboardDemo ? 2 : 1,
        firstEntryTime: m.onboardingTime || m.createTime,
        owner: m.salesPerson || `业务员${(i % 10) + 1}`,
      };
    })
  ).map((m, i) => ({
    ...m,
    // 费率类型以 mock 数据源为准，避免本地编辑覆盖数据中的旧值把它覆盖成固定费率
    rateType: (MOCK_MERCHANTS[i] as Merchant).rateType || 'fixed',
  }));
}
