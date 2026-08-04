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
        className="w-full min-h-[400px] md:min-h-[532px] p-sides md:p-11 text-white rounded-[12px] flex flex-col justify-between gap-8 md:gap-12"
      >
        <div className="flex flex-col justify-between md:flex-row flex-1">
          <LogoSvg className="w-full max-w-[800px] max-h-[300px] object-contain object-left-top block" />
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
        </div>
        <div className="flex justify-between items-end max-md:flex-col max-md:gap-4 text-white/70">
          <div className="flex flex-col md:flex-row gap-8 max-w-2xl w-full">
            <SidebarLinks className="max-md:flex-col w-full" size="base" invert />
          </div>
          <p className="text-base md:text-right">{new Date().getFullYear()}© — Đã đăng ký bản quyền</p>
        </div>
      </div>
    </footer>
  );
}

