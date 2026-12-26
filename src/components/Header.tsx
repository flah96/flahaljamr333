import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Smartphone, X } from 'lucide-react';
import { useCompare } from '../context/CompareContext';

const NAV_LINKS = [
  { to: '/brands', label: 'التصنيفات' },
  { to: '/compare', label: 'المقارنة' },
  { to: '/reviews', label: 'المراجعات' },
  { to: '/apps', label: 'التطبيقات' },
  { to: '/articles', label: 'المقالات' },
];

export function Header() {
  const location = useLocation();
  const { compareIds } = useCompare();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-40">
        <div className="sudnoya-container h-[64px] flex items-center justify-between gap-4">
          {/* Logo on right (RTL start) */}
          <Link
            to="/"
            className="flex items-center gap-2 text-xl font-bold text-[#0B3B60] whitespace-nowrap shrink-0"
            aria-label="سدنويا — الرئيسية"
          >
            <span className="w-8 h-8 rounded bg-[#0B3B60] text-white inline-flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </span>
            <span>سدنويا</span>
          </Link>

          {/* Center navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-[15px] font-medium text-[#475569]"
          >
            {NAV_LINKS.map((item) => {
              const active =
                location.pathname === item.to ||
                (item.to !== '/' && location.pathname.startsWith(item.to));
              const isCompare = item.to === '/compare' && compareIds.length > 0;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-[#0B3B60] border-[#F29C1F] font-bold'
                      : 'border-transparent hover:text-[#0B3B60] hover:border-[#CBD5E1]'
                  }`}
                >
                  {item.label}
                  {isCompare ? (
                    <span className="mr-1 text-xs text-[#0B3B60] tabular-nums font-bold">
                      ({compareIds.length})
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Left action button + mobile toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/recommend"
              className="hidden md:inline-flex btn-primary px-5 py-2 text-sm font-bold whitespace-nowrap"
            >
              رشّح لي هاتفاً
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="فتح القائمة"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-[#CBD5E1] bg-white text-[#0B3B60] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="قائمة التنقل">
          <div
            className="absolute inset-0 bg-[#0B3B60]/40"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            id="mobile-nav-drawer"
            className="absolute top-0 right-0 bottom-0 w-[80vw] max-w-[300px] bg-white border-l border-[#E2E8F0] p-5 flex flex-col gap-5 overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <span className="text-xl font-bold text-[#0B3B60]">سدنويا</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="إغلاق القائمة"
                className="w-10 h-10 rounded border border-[#CBD5E1] bg-white flex items-center justify-center text-[#0B3B60] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav aria-label="تنقل الجوال" className="flex flex-col gap-1">
              <Link
                to="/"
                className={`px-3 py-2.5 rounded text-base font-medium ${
                  location.pathname === '/'
                    ? 'bg-[#0B3B60] text-white font-bold'
                    : 'text-[#334155] hover:bg-[#F4F6F9]'
                }`}
              >
                الرئيسية
              </Link>
              {NAV_LINKS.map((item) => {
                const active = location.pathname.startsWith(item.to);
                const isCompare = item.to === '/compare' && compareIds.length > 0;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3 py-2.5 rounded text-base font-medium flex items-center justify-between ${
                      active
                        ? 'bg-[#0B3B60] text-white font-bold'
                        : 'text-[#334155] hover:bg-[#F4F6F9]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isCompare ? (
                      <span className="text-xs font-bold tabular-nums">
                        {compareIds.length}/3
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[#E2E8F0] flex flex-col gap-1 text-sm text-[#5B6B7F]">
              <Link to="/about" className="px-3 py-2 hover:text-[#0B3B60]">
                من نحن
              </Link>
              <Link to="/contact" className="px-3 py-2 hover:text-[#0B3B60]">
                اتصل بنا
              </Link>
              <Link to="/privacy" className="px-3 py-2 hover:text-[#0B3B60]">
                سياسة الخصوصية
              </Link>
            </div>

            <div className="mt-auto pt-3">
              <Link
                to="/recommend"
                className="w-full btn-primary py-3 px-4 font-bold text-sm"
              >
                رشّح لي هاتفاً
              </Link>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
