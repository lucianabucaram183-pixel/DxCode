import type { Merchant } from '../../pages/Merchant/MerchantList';
import { ChannelSwitchModal } from './ChannelSwitchModal';

interface Props {
  merchant: Merchant;
  onClose: () => void;
}

/**
 * 切换通道商户 —— 详情
 * 直接复用「切换通道」发起页（ChannelSwitchModal）的只读模式，
 * 保证 UI 样式（含 8 大模块与附件）与商户列表的切换通道页面完全一致。
 */
export default function ChannelSwitchDetailModal({ merchant, onClose }: Props) {
  return <ChannelSwitchModal merchant={merchant} readOnly onClose={onClose} />;
}
