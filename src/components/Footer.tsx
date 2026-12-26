import { Link } from 'react-router-dom';
import { Smartphone } from 'lucide-react';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0B3B60] text-white mt-12">
      <div className="sudnoya-container py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/15">
          <div className="flex flex-col gap-3">
            <Link to="/" className="inline-flex items-center gap-2 text-xl font-bold text-white">
              <span className="w-8 h-8 rounded bg-[#F29C1F] text-[#0B3B60] inline-flex items-center justify-center">
                <Smartphone className="w-4 h-4" />
              </span>
              <span>سدنويا</span>
            </Link>
            <p className="text-sm text-white/80 leading-relaxed max-w-xs">
              دليل سوداني خفيف ومجاني لمقارنة الهواتف الذكية ومعرفة المواصفات والأسعار التقريبية بالجنيه السوداني.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-bold text-[#F29C1F] mb-1">روابط سريعة</h3>
            <Link to="/brands" className="text-sm text-white/85 hover:text-white">
              التصنيفات والشركات
            </Link>
            <Link to="/compare" className="text-sm text-white/85 hover:text-white">
              مقارنة الهواتف
            </Link>
            <Link to="/recommend" className="text-sm text-white/85 hover:text-white">
              رشّح لي هاتفاً
            </Link>
            <Link to="/reviews" className="text-sm text-white/85 hover:text-white">
              المراجعات
            </Link>
            <Link to="/apps" className="text-sm text-white/85 hover:text-white">
              التطبيقات
            </Link>
            <Link to="/articles" className="text-sm text-white/85 hover:text-white">
              المقالات
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-bold text-[#F29C1F] mb-1">معلومات الموقع</h3>
            <Link to="/about" className="text-sm text-white/85 hover:text-white">
              من نحن
            </Link>
            <Link to="/contact" className="text-sm text-white/85 hover:text-white">
              اتصل بنا
            </Link>
            <Link to="/privacy" className="text-sm text-white/85 hover:text-white">
              سياسة الخصوصية
            </Link>
          </div>
        </div>

        <div className="pt-5 text-center sm:text-right text-xs text-white/75 tabular-nums">
          © {year} سدنويا — دليل معلوماتي
        </div>
      </div>
    </footer>
  );
}
