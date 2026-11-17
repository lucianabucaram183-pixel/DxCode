import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GtgyTransactionItem, GtgyTxnStatus } from '../types/gtgyTransaction';
import { MOCK_GTGY_TRANSACTIONS } from '../data/gtgyTransactionData';

interface GtgyTransactionState {
  transactions: GtgyTransactionItem[];
  setTransactions: (items: GtgyTransactionItem[]) => void;
  updateOrderStatus: (id: string, newStatus?: GtgyTxnStatus) => void;
  resetTransactions: () => void;
}

export const useGtgyTransactionStore = create<GtgyTransactionState>()(
  persist(
    (set) => ({
      transactions: MOCK_GTGY_TRANSACTIONS,
      setTransactions: (items) => set({ transactions: items }),
      updateOrderStatus: (id: string, newStatus = '支付成功') =>
        set((state) => ({
          transactions: state.transactions.map((t) => {
            if (t.id === id) {
              const now = new Date();
              const compStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
              return {
                ...t,
                txnStatus: newStatus,
                completedAt: t.completedAt === '—' ? compStr : t.completedAt,
              };
            }
            return t;
          }),
        })),
      resetTransactions: () => set({ transactions: MOCK_GTGY_TRANSACTIONS }),
    }),
    {
      name: 'dxcl_gtgy_tx_store_v3',
    }
  )
);
