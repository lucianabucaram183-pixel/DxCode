import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MerchantPreCheckItem } from '../types/merchantPreCheck';
import { getPreCheckItemById, approvePreCheck, rejectPreCheck } from '../utils/merchantPreCheckStorage';

export const QUICK_REJECT_TAGS = [
  '缺少资料',
  '商户信息有误',
  'P图/套图/翻拍',
  '反馈驳回',
  '结算卡有误',
  '其他',
  '三合照不合规',
  '告知书/确认书有误',
];

export const usePreCheckReviewViewModel = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [record, setRecord] = useState<MerchantPreCheckItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [rejectReason, setRejectReason] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMsg({ text, type });
    setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  // 加载商户预检详情
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    const item = getPreCheckItemById(id);
    if (item) {
      setRecord(item);
    }
    setLoading(false);
  }, [id]);

  // 快捷填入或反选驳回标签（双向联动）
  const handleTagToggle = useCallback((tag: string) => {
    setSelectedTags(prevSelected => {
      const isSelected = prevSelected.includes(tag);
      const nextSelected = isSelected
        ? prevSelected.filter(t => t !== tag)
        : [...prevSelected, tag];

      setRejectReason(prevReason => {
        if (isSelected) {
          const parts = prevReason
            .split(/[,，\n]+/)
            .map(p => p.trim())
            .filter(p => p && p !== tag);
          return parts.join('，');
        } else {
          const trimmed = prevReason.trim();
          if (!trimmed) return tag;
          const parts = trimmed.split(/[,，\n]+/).map(p => p.trim()).filter(Boolean);
          if (!parts.includes(tag)) {
            parts.push(tag);
          }
          return parts.join('，');
        }
      });

      return nextSelected;
    });
  }, []);

  // 手动输入或修改驳回原因时，同步高亮选中的标签
  const handleRejectReasonChange = useCallback((value: string) => {
    setRejectReason(value);
    const matched = QUICK_REJECT_TAGS.filter(tag => value.includes(tag));
    setSelectedTags(matched);
  }, []);

  // 审核通过
  const handleApprove = useCallback(async () => {
    if (!record) return;
    setSubmitting(true);
    try {
      const updated = approvePreCheck(record.id, '平台管理员');
      if (updated) {
        setRecord(updated);
        showToast(`商户【${record.merchantName}】预检审核已通过！`, 'success');
        setTimeout(() => {
          navigate('/audit/merchant-precheck');
        }, 1200);
      }
    } catch (e) {
      console.error(e);
      showToast('审核通过处理失败，请稍后重试', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [record, navigate, showToast]);

  // 审核驳回
  const handleReject = useCallback(async () => {
    if (!record) return;
    const cleanReason = rejectReason.trim();
    if (!cleanReason) {
      showToast('请输入或选择驳回原因！', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const updated = rejectPreCheck(record.id, cleanReason, '平台管理员');
      if (updated) {
        setRecord(updated);
        showToast(`已驳回商户【${record.merchantName}】的入网预检申请`, 'success');
        setTimeout(() => {
          navigate('/audit/merchant-precheck');
        }, 1200);
      }
    } catch (e) {
      console.error(e);
      showToast('驳回处理失败，请稍后重试', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [record, rejectReason, navigate, showToast]);

  // 返回商户预检列表
  const handleBack = useCallback(() => {
    navigate('/audit/merchant-precheck');
  }, [navigate]);

  return {
    record,
    loading,
    rejectReason,
    setRejectReason: handleRejectReasonChange,
    selectedTags,
    toggleRejectTag: handleTagToggle,
    handleTagClick: handleTagToggle,
    submitting,
    previewImage,
    setPreviewImage,
    toastMsg,
    handleApprove,
    handleReject,
    handleBack,
    quickTags: QUICK_REJECT_TAGS,
  };
};
