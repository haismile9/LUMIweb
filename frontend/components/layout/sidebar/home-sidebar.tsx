import { ShopLinks } from '../shop-links';
import { Collection } from '@/lib/api/types';

interface HomeSidebarProps {
  collections: Collection[];
}

export function HomeSidebar({ collections }: HomeSidebarProps) {
  return (
    <aside className="max-md:hidden col-span-4 h-screen sticky top-0 p-sides pt-top-spacing flex flex-col justify-between">
      <div>
        <p className="italic tracking-tighter text-base">Tinh tế. Hiện đại. Đầy phong cách.</p>
        <div className="mt-5 text-base leading-tight">
          <p>Kính mắt không chỉ để nhìn, mà để thể hiện cá tính.</p>
          <p>Thiết kế tối giản, sắc nét từng chi tiết.</p>
          <p>Tự tin tỏa sáng — Dấu ấn của riêng bạn.</p>
        </div>
      </div>
      <ShopLinks collections={collections} />
    </aside>
  );
}

