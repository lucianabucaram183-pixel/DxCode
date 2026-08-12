import { create } from 'zustand';

export interface Product {
  id: string;
  name: string;
  type: 'loan' | 'credit_card';
  description: string;
  advantages: string[];
  link?: string;
  qrCode?: string;
  posters: string[];
  operationProcess?: string;
}

interface ProductState {
  products: Product[];
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, product: Omit<Product, 'id'>) => void;
  deleteProduct: (id: string) => void;
}

export const useProductStore = create<ProductState>((set) => ({
  products: [
    {
      id: '1',
      name: '中原收单贷',
      type: 'loan',
      description: '凭营业执照即可申请，最快30分钟到账，解决您的经营周转需求。',
      advantages: ['无抵押', '纯线上', '放款快'],
      link: 'https://example.com',
      qrCode: 'qr.png',
      posters: ['poster1.png'],
      operationProcess: '<p>1. 扫描二维码</p><p>2. 填写基本信息</p><p>3. 提交申请等待审核</p>'
    },
    {
      id: '2',
      name: '消费贷',
      type: 'loan',
      description: '满足日常消费需求',
      advantages: ['利息低', '额度高'],
      link: 'https://example.com',
      qrCode: 'qr.png',
      posters: ['poster1.png'],
      operationProcess: '<p>1. 点击链接</p><p>2. 授权查询征信</p><p>3. 获得额度并提现</p>'
    }
  ],
  addProduct: (product) => set((state) => ({ 
    products: [...state.products, { ...product, id: Date.now().toString() }] 
  })),
  updateProduct: (id, product) => set((state) => ({
    products: state.products.map(p => p.id === id ? { ...product, id } : p)
  })),
  deleteProduct: (id) => set((state) => ({
    products: state.products.filter(p => p.id !== id)
  }))
}));
