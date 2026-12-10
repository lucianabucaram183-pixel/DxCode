import { useState } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { useDxbAgreementStore } from '../../../store/useDxbAgreementStore';
import {
  DXB_AGREEMENT_TYPES,
  type DxbAgreement,
  type DxbAgreementType,
} from '../../../types/dxbAgreement';

type ToastType = 'success' | 'error' | 'info';

export function useDxbAgreementViewModel() {
  const agreements = useDxbAgreementStore((state) => state.agreements);
  const uploadAgreement = useDxbAgreementStore((state) => state.uploadAgreement);
  const user = useAuthStore((state) => state.user);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: ToastType } | null>(null);
  const [previewAgreement, setPreviewAgreement] = useState<DxbAgreement | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadType, setUploadType] = useState<DxbAgreementType>(DXB_AGREEMENT_TYPES[0]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState('');

  const showToast = (text: string, type: ToastType = 'success') => {
    setToastMsg({ text, type });
    window.setTimeout(() => setToastMsg(null), 3000);
  };

  const isPdfFile = (file: File) => {
    const isPdfName = /\.pdf$/i.test(file.name);
    const isPdfType = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';
    return isPdfName && isPdfType;
  };

  const handleFileUpload = (agreement: DxbAgreement, file?: File) => {
    if (!file) return;

    if (!isPdfFile(file)) {
      showToast('仅支持上传 PDF 格式的协议文件！', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const fileUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!fileUrl) {
        showToast('读取协议文件失败，请重新上传！', 'error');
        return;
      }

      try {
        const res = uploadAgreement(agreement.id, {
          fileName: file.name,
          fileUrl,
          operator: user?.username || '当前操作人',
        });
        showToast(res.message, res.success ? 'success' : 'error');
      } catch {
        showToast('附件保存失败，请尝试上传体积更小的 PDF 文件！', 'error');
      }
    };
    reader.onerror = () => showToast('读取协议文件失败，请重新上传！', 'error');
    reader.readAsDataURL(file);
  };

  const openUploadModal = () => {
    setUploadType(DXB_AGREEMENT_TYPES[0]);
    setUploadFile(null);
    setUploadError('');
    setIsUploadModalOpen(true);
  };

  const closeUploadModal = () => {
    setIsUploadModalOpen(false);
    setUploadFile(null);
    setUploadError('');
  };

  const handleModalFileChange = (file?: File) => {
    if (!file) return;
    if (!isPdfFile(file)) {
      setUploadFile(null);
      setUploadError('仅支持上传 PDF 格式的协议文件！');
      return;
    }
    setUploadFile(file);
    setUploadError('');
  };

  const handleConfirmModalUpload = () => {
    if (!uploadFile) {
      setUploadError('请选择要上传的 PDF 文件！');
      return;
    }

    const target = agreements.find((item) => item.agreementType === uploadType);
    if (!target) {
      setUploadError('未找到对应协议类型，请刷新页面后重试！');
      return;
    }

    handleFileUpload(target, uploadFile);
    closeUploadModal();
  };

  const openPreview = (agreement: DxbAgreement) => {
    if (!agreement.fileUrl) {
      showToast('该协议暂无附件，请先上传 PDF 文件！', 'info');
      return;
    }
    setPreviewAgreement(agreement);
  };

  const closePreview = () => setPreviewAgreement(null);

  const handleDownload = (agreement: DxbAgreement) => {
    if (!agreement.fileUrl || !agreement.fileName) {
      showToast('该协议暂无附件，请先上传 PDF 文件！', 'info');
      return;
    }

    const link = document.createElement('a');
    link.href = agreement.fileUrl;
    link.download = agreement.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`已开始下载【${agreement.fileName}】`, 'success');
  };

  return {
    agreements,
    toastMsg,
    previewAgreement,
    isUploadModalOpen,
    uploadType,
    uploadFile,
    uploadError,
    agreementTypes: DXB_AGREEMENT_TYPES,
    setUploadType,
    handleFileUpload,
    openUploadModal,
    closeUploadModal,
    handleModalFileChange,
    handleConfirmModalUpload,
    openPreview,
    closePreview,
    handleDownload,
  };
}
