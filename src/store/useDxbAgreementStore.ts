import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DXB_AGREEMENT_TYPES,
  type DxbAgreement,
  type DxbAgreementUploadPayload,
} from '../types/dxbAgreement';

const DEFAULT_AGREEMENTS: DxbAgreement[] = [
  { id: 'dxb-agreement-d0', agreementType: DXB_AGREEMENT_TYPES[0], agreementName: '哆鑫宝开通D0协议' },
  { id: 'dxb-agreement-privacy', agreementType: DXB_AGREEMENT_TYPES[1], agreementName: '哆鑫宝APP隐私政策' },
  { id: 'dxb-agreement-user', agreementType: DXB_AGREEMENT_TYPES[2], agreementName: '哆鑫宝用户协议' },
];

interface DxbAgreementState {
  agreements: DxbAgreement[];
  /** 上传/覆盖协议附件（同一协议仅保留最新文件） */
  uploadAgreement: (
    id: string,
    payload: DxbAgreementUploadPayload
  ) => { success: boolean; message: string };
}

const nowString = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const useDxbAgreementStore = create<DxbAgreementState>()(
  persist(
    (set, get) => ({
      agreements: DEFAULT_AGREEMENTS,

      uploadAgreement: (id, payload) => {
        const target = get().agreements.find((item) => item.id === id);
        if (!target) {
          return { success: false, message: '未找到对应的协议记录！' };
        }

        set({
          agreements: get().agreements.map((item) =>
            item.id === id
              ? {
                  ...item,
                  fileName: payload.fileName,
                  fileUrl: payload.fileUrl,
                  operator: payload.operator,
                  updatedAt: nowString(),
                }
              : item
          ),
        });

        return {
          success: true,
          message: target.fileName
            ? `已用【${payload.fileName}】覆盖原附件！`
            : `协议附件【${payload.fileName}】上传成功！`,
        };
      },
    }),
    {
      name: 'dxb-agreement-storage',
      partialize: (state) => ({ agreements: state.agreements }),
      merge: (persisted, current) => {
        const saved = (persisted || {}) as Partial<DxbAgreementState>;
        const savedAgreements = Array.isArray(saved.agreements) ? saved.agreements : [];
        const savedMap = new Map(savedAgreements.map((item) => [item.id, item]));
        return {
          ...current,
          agreements: current.agreements.map((item) => ({
            ...item,
            ...(savedMap.get(item.id) || {}),
          })),
        };
      },
    }
  )
);
