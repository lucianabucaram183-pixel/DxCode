import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ImagePlus, RefreshCw, Trash2, Upload, X, ZoomIn } from 'lucide-react';
import M3Select, { M3SelectOption } from '../../components/ui/M3Select';
import { buildProviderQrUrl } from '../../store/useProviderAuthQrStore';
import {
  PayChannelType,
  ProviderAuthQrFormPayload,
  ProviderAuthQrItem,
} from '../../types/providerAuthQr';
import { PAY_CHANNEL_FORM_OPTIONS } from '../../viewmodels/useProviderAuthQrViewModel';
import { Md3RadioGroup } from './PayChannelBadge';

interface ProviderAuthQrFormModalProps {
  isOpen: boolean;
  editingItem: ProviderAuthQrItem | null;
  channelOptions: M3SelectOption[];
  onClose: () => void;
  onSubmit: (payload: ProviderAuthQrFormPayload) => void;
  onPreviewImage?: (item: ProviderAuthQrItem) => void;
}

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'];

export const ProviderAuthQrFormModal: React.FC<ProviderAuthQrFormModalProps> = ({
  isOpen,
  editingItem,
  channelOptions,
  onClose,
  onSubmit,
  onPreviewImage,
}) => {
  const [channel, setChannel] = useState('');
  const [payChannel, setPayChannel] = useState<PayChannelType>('微信');
  const [qrImage, setQrImage] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadSeedRef = useRef('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setChannel(editingItem.channel);
      setPayChannel(editingItem.payChannel);
      setQrImage(editingItem.qrImage);
      setQrUrl(editingItem.qrUrl);
      setFileName(editingItem.fileName || '');
      uploadSeedRef.current = '';
    } else {
      setChannel('');
      setPayChannel('微信');
      setQrImage('');
      setQrUrl('');
      setFileName('');
      uploadSeedRef.current = '';
    }
    setErrorMsg('');
    setIsDragging(false);
  }, [isOpen, editingItem]);

  if (!isOpen) return null;

  const isEdit = Boolean(editingItem);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type) && !/\.(png|jpe?g|webp|svg)$/i.test(file.name)) {
      setErrorMsg('仅支持上传 PNG、JPG、JPEG、WEBP 或 SVG 格式的二维码图片');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setErrorMsg('上传图片大小不能超过 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setErrorMsg('读取图片失败，请重试');
        return;
      }
      const suffix = Date.now().toString().slice(-6);
      uploadSeedRef.current = suffix;
      const targetChannel = channel || 'channel';
      setQrImage(dataUrl);
      setQrUrl(buildProviderQrUrl(targetChannel, payChannel, suffix));
      setFileName(file.name);
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleChannelChange = (val: string | string[]) => {
    const nextChannel = typeof val === 'string' ? val : val[0] || '';
    setChannel(nextChannel);
    if (uploadSeedRef.current && nextChannel) {
      setQrUrl(buildProviderQrUrl(nextChannel, payChannel, uploadSeedRef.current));
    }
    setErrorMsg('');
  };

  const handlePayChannelChange = (nextPayChannel: PayChannelType) => {
    setPayChannel(nextPayChannel);
    if (uploadSeedRef.current && channel) {
      setQrUrl(buildProviderQrUrl(channel, nextPayChannel, uploadSeedRef.current));
    }
    setErrorMsg('');
  };

  const handleClearImage = () => {
    setQrImage('');
    setQrUrl('');
    setFileName('');
    uploadSeedRef.current = '';
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!channel) {
      setErrorMsg('请选择所属通道');
      return;
    }
    if (!payChannel) {
      setErrorMsg('请选择支付渠道');
      return;
    }
    if (!qrImage) {
      setErrorMsg('请上传认证二维码图片');
      return;
    }

    const finalUrl =
      uploadSeedRef.current
        ? buildProviderQrUrl(channel, payChannel, uploadSeedRef.current)
        : qrUrl || buildProviderQrUrl(channel, payChannel, Date.now().toString().slice(-6));

    onSubmit({
      channel,
      payChannel,
      qrImage,
      qrUrl: finalUrl,
      fileName: fileName || `${channel}-${payChannel}服务商认证码.png`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {isEdit ? '编辑服务商认证二维码' : '新增服务商认证二维码'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              配置所属通道、支付渠道并上传对应的认证二维码图片
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X size={18} />
          </button>
        </div>

        {/* 表单内容 */}
        <form onSubmit={handleFormSubmit} className="p-6 space-y-5 text-xs">
          {/* 1. 所属通道（单选） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-2">
              所属通道 <span className="text-rose-500">*</span>
            </label>
            <M3Select
              value={channel}
              onChange={handleChannelChange}
              options={channelOptions}
              placeholder="请选择所属通道"
              searchable={true}
            />
          </div>

          {/* 2. 支付渠道（单选：微信、支付宝） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-2">
              支付渠道 <span className="text-rose-500">*</span>
            </label>
            <Md3RadioGroup
              options={PAY_CHANNEL_FORM_OPTIONS}
              value={payChannel}
              onChange={handlePayChannelChange}
              ariaLabel="支付渠道选择"
            />
          </div>

          {/* 3. 上传图片 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-slate-700 dark:text-zinc-300">
                上传图片 <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                支持 PNG / JPG / WEBP / SVG，大小不超过 5MB
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileChange}
              className="hidden"
              aria-label="上传认证二维码图片"
            />

            {qrImage ? (
              <div className="rounded-2xl border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 p-4 flex items-center gap-4">
                <div
                  className="relative group w-24 h-24 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 p-1.5 shrink-0 flex items-center justify-center overflow-hidden cursor-pointer"
                  onClick={() =>
                    onPreviewImage?.({
                      id: editingItem?.id || 'preview',
                      channel: channel || '未选择通道',
                      payChannel,
                      qrImage,
                      qrUrl,
                      fileName,
                      operator: editingItem?.operator || '',
                      operatedAt: editingItem?.operatedAt || '',
                    })
                  }
                  title="点击放大预览"
                >
                  <img
                    src={qrImage}
                    alt="认证二维码预览"
                    className="w-full h-full object-contain rounded-lg"
                  />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <ZoomIn size={18} />
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
                    {fileName || `${channel || '通道'}-${payChannel}认证二维码.png`}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate font-mono">
                    {qrUrl || '提交后自动生成认证二维码 URL'}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-primary-400 hover:text-primary-600 font-semibold transition-colors cursor-pointer"
                    >
                      <RefreshCw size={13} />
                      重新上传
                    </button>
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                      清除
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-7 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-950/30'
                    : 'border-slate-300 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/40 hover:border-primary-400 hover:bg-slate-50 dark:hover:bg-zinc-800/70'
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center mx-auto mb-2.5">
                  <ImagePlus size={22} />
                </div>
                <div className="font-semibold text-slate-700 dark:text-zinc-200 flex items-center justify-center gap-1.5">
                  <Upload size={14} className="text-primary-500" />
                  点击上传或将二维码图片拖拽至此区域
                </div>
                <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                  建议上传清晰完整的服务商官方微信 / 支付宝认证二维码图片
                </p>
              </div>
            )}
          </div>

          {/* 校验提示 */}
          {errorMsg && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-medium">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 底部按钮 */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-xs transition-colors cursor-pointer"
            >
              {isEdit ? '保存修改' : '确认新增'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
