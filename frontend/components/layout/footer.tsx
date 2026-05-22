import { LogoSvg } from './header/logo-svg';
import { SidebarLinks } from './sidebar/product-sidebar-links';
import { API_BASE_URL } from '@/lib/constants';
import Link from 'next/link';

async function getCMSPages() {
  try {
    const response = await fetch(`${API_BASE_URL}/pages`, {
      next: { revalidate: 3600 },
    });
    
    if (!response.ok) return [];
    
    const data = await response.json();
    return (data.pages || data.data || []).filter((page: any) => page.status === 'PUBLISHED');
  } catch (error) {
    console.error('Error fetching CMS pages:', error);
    return [];
  }
}

export async function Footer() {
  const cmsPages = await getCMSPages();

  return (
    <footer className="p-sides">
      <div
        style={{ backgroundColor: '#1800ad' }}
        className="w-full md:h-[532px] p-sides md:p-11 text-white rounded-[12px] flex flex-col justify-between max-md:gap-8"
      >
        <div className="flex flex-col justify-between md:flex-row">
          <LogoSvg className="md:basis-3/4 max-md:w-full max-w-[1200px] h-auto block" />
          <div className="max-md:hidden text-right">
            <ul className="mt-5 flex flex-col gap-1.5 leading-5">
              {cmsPages.length > 0 ? (
                cmsPages.map((page: any) => (
                  <li key={page.id}>
                    <Link
                      href={`/${page.handle}`}
                      className="text-background/80 transition-colors hover:underline hover:text-background"
                    >
                      {page.title}
                    </Link>
                  </li>
                ))
              ) : (
                <li className="text-background/60">Chưa có trang CMS</li>
              )}
            </ul>
          </div>
          <span className="mt-3 italic font-semibold md:hidden">Tinh gọn. Tối giản. Không nhàm chán.</span>
        </div>
        <div className="flex justify-between max-md:contents text-muted-foreground">
          <div className="flex flex-col md:flex-row gap-4 max-w-[450px] w-full">
            <SidebarLinks className="max-md:flex-col" size="base" invert />
          </div>
          <p className="text-base">{new Date().getFullYear()}© — Đã đăng ký bản quyền</p>
        </div>
      </div>
    </footer>
  );
}

