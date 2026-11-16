import { useCallback, useMemo, useRef, useState } from 'react';
import dxbBgUrl from '../assets/images/dxb-qr-bg.png';
import {
  CODE_TYPE_CONFIG_MAP,
  EMPTY_QR_CODE_TYPES,
} from '../store/useBatchEmptyCodeStore';
import { formatDateTime } from '../store/useProviderAuthQrStore';
import { EmptyQrCodeType } from '../types/batchEmptyCode';
import {
  GeneratedMerchantQr,
  MerchantQrBackground,
  MerchantQrBackgroundOption,
} from '../types/merchantQr';
import { generateMerchantQrImage } from '../utils/merchantQrCanvas';

export const QR_BACKGROUND_OPTIONS: MerchantQrBackgroundOption[] = [
  {
    value: 'none',
    label: '无',
    description: '纯白底卡片，二维码与码牌编号上下居中排版',
  },
  {
    value: 'dxb',
    label: '哆鑫宝背景',
    description: '哆鑫宝官方付款立牌背景，在预留空白区域内展示二维码与编号',
  },
];

export function useMerchantQrViewModel() {
  // ─── 1. 表单状态（三个项默认均未选择 / 置空） ───
  const [background, setBackground] = useState<MerchantQrBackground | ''>('');
  const [plateNo, setPlateNo] = useState<string>('');
  const [codeType, setCodeType] = useState<EmptyQrCodeType | ''>('');

  // ─── 2. 状态机与生成产物 ───
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQr, setGeneratedQr] = useState<GeneratedMerchantQr | null>(null);

  // ─── 3. Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToastMsg({ type, message });
      toastTimerRef.current = setTimeout(() => {
        setToastMsg(null);
      }, 3000);
    },
    []
  );

  // ─── 4. 表单完整性与目标扫码链接计算 ───
  const trimmedPlateNo = plateNo.trim();
  const isFormComplete = Boolean(background && trimmedPlateNo && codeType);

  const qrTargetUrl = useMemo(() => {
    if (!codeType || !trimmedPlateNo) return '';
    const prefix = CODE_TYPE_CONFIG_MAP[codeType]?.urlPrefix || 'https://dxb.dxcl.com/normal/';
    return `${prefix}${trimmedPlateNo}`;
  }, [codeType, trimmedPlateNo]);

  // ─── 5. 表单字段变更响应（输入变化时清除上一版已生成状态，确保一致性） ───
  const handleBackgroundChange = useCallback((val: MerchantQrBackground) => {
    setBackground(val);
  }, []);

  const handlePlateNoChange = useCallback((val: string) => {
    // 码牌编号支持数字与常见编号格式
    setPlateNo(val.replace(/\s+/g, ''));
  }, []);

  const handleCodeTypeChange = useCallback((val: EmptyQrCodeType) => {
    setCodeType(val);
  }, []);

  // ─── 6. 点击确认按钮生成图片 ───
  const handleGenerate = useCallback(
    async (qrCanvasElement: HTMLCanvasElement | null) => {
      if (!isFormComplete || !background || !codeType || !trimmedPlateNo) {
        showToast('请完整填写二维码背景、码牌编号和码牌类型', 'error');
        return;
      }
      if (!qrCanvasElement) {
        showToast('二维码组件初始化中，请稍候重试', 'error');
        return;
      }

      setIsGenerating(true);
      try {
        const imageUrl = await generateMerchantQrImage({
          background,
          plateNo: trimmedPlateNo,
          qrCanvas: qrCanvasElement,
          bgImageUrl: dxbBgUrl,
        });

        const newQr: GeneratedMerchantQr = {
          imageUrl,
          background,
          plateNo: trimmedPlateNo,
          codeType,
          qrUrl: qrTargetUrl,
          createdAt: formatDateTime(new Date()),
        };

        setGeneratedQr(newQr);
        showToast(
          `商户二维码已生成（${background === 'dxb' ? '哆鑫宝背景' : '无背景'}），可点击下载到本地`,
          'success'
        );
      } catch (err: any) {
        showToast(err?.message || '生成图片失败，请重试', 'error');
      } finally {
        setIsGenerating(false);
      }
    },
    [isFormComplete, background, codeType, trimmedPlateNo, qrTargetUrl, showToast]
  );

  // ─── 7. 点击下载支持将图片下载到本地 ───
  const handleDownload = useCallback(() => {
    if (!generatedQr) {
      showToast('请先生成商户二维码图片后再下载', 'error');
      return;
    }

    const bgLabel = generatedQr.background === 'dxb' ? '哆鑫宝背景' : '无背景';
    const fileName = `商户二维码_${generatedQr.codeType}_NO.${generatedQr.plateNo}_${bgLabel}.png`;

    const a = document.createElement('a');
    a.href = generatedQr.imageUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    showToast(`已成功下载图片「${fileName}」到本地`, 'success');
  }, [generatedQr, showToast]);

  return {
    backgroundOptions: QR_BACKGROUND_OPTIONS,
    codeTypeOptions: EMPTY_QR_CODE_TYPES,

    background,
    plateNo,
    codeType,
    isFormComplete,
    qrTargetUrl,

    isGenerating,
    generatedQr,
    toastMsg,

    handleBackgroundChange,
    handlePlateNoChange,
    handleCodeTypeChange,
    handleGenerate,
    handleDownload,
  };
}
