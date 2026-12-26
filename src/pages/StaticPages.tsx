import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useCatalog } from '../context/CatalogContext';
import { DEFAULT_CONTACT_EMAIL } from '../lib/constants';

export function AboutPage() {
  return (
    <>
      <SeoHead
        title="من نحن"
        description="تعرّف على رسالة سدنويا كدليل سوداني مستقل ومبسط لمساعدة الزوار في السودان على اختيار الهاتف المناسب."
      />
      <div className="sudnoya-container py-8">
        <article className="card-flat p-6 sm:p-8 max-w-3xl mx-auto space-y-4">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] flex items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium">من نحن</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
            عن <span className="heading-highlight-navy">سدنويا</span>
          </h1>
          <p className="text-sm sm:text-base text-[#334155] leading-[1.9]">
            «سدنويا» دليل سوداني خفيف وسريع، أُنشئ لمساعدة المستخدم في السودان على
            قراءة مواصفات الهواتف الذكية بوضوح، ومقارنة الخيارات المتاحة، ومعرفة السعر التقريبي
            بالجنيه السوداني بناءً على سعر الصرف المحدّث.
          </p>
          <div className="surface-muted p-5 space-y-2 text-sm text-[#1E293B] leading-relaxed">
            <h2 className="font-bold text-base text-[#0B3B60]">مبادئ النشر في سدنويا</h2>
            <p>• لا نبيع ولا نشتري الهواتف، ولا نعرض وسطاء أو متاجر أو إعلانات مضللة.</p>
            <p>• لا ننشر أي مواصفة أو سعر غير مؤكد؛ كل هاتف يبقى «مسودة» حتى يُراجع ويُعتمد.</p>
            <p>• تصميم خفيف وسريع يعمل بسلاسة على الجوال والإنترنت الضعيف.</p>
          </div>
        </article>
      </div>
    </>
  );
}

export function ContactPage() {
  const { settings } = useCatalog();
  const email = settings.contactEmail || DEFAULT_CONTACT_EMAIL;

  return (
    <>
      <SeoHead
        title="اتصل بنا"
        description="تواصل مع إدارة دليل سدنويا عبر البريد الإلكتروني فقط لأي استفسارات أو تصحيحات للمواصفات."
      />
      <div className="sudnoya-container py-8">
        <section className="card-flat p-6 sm:p-8 max-w-2xl mx-auto space-y-5">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] flex items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium">اتصل بنا</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
            اتصل <span className="heading-highlight-amber">بنا</span>
          </h1>
          <p className="text-sm sm:text-base text-[#5B6B7F] leading-relaxed">
            التواصل مع «سدنويا» متاح عبر البريد الإلكتروني فقط لاستقبال اقتراحات المحتوى أو الإبلاغ
            عن تصحيح في المواصفات والأسعار التقريبية.
          </p>

          <div className="surface-muted p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded bg-[#E8F1F8] flex items-center justify-center text-[#0B3B60] shrink-0">
                <Mail className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-[#5B6B7F]">البريد الإلكتروني الرسمي</p>
                <p className="text-sm sm:text-base font-bold text-[#1E293B] font-latin truncate" dir="ltr">
                  {email}
                </p>
              </div>
            </div>
            <a
              href={`mailto:${email}`}
              className="btn-primary px-5 py-2.5 text-sm font-bold whitespace-nowrap self-start sm:self-auto"
            >
              إرسال رسالة
            </a>
          </div>
        </section>
      </div>
    </>
  );
}

export function PrivacyPage() {
  return (
    <>
      <SeoHead
        title="سياسة الخصوصية"
        description="سياسة الخصوصية الخاصة بدليل سدنويا وكيفية تعاملنا مع البيانات وإحصائيات الاستخدام."
      />
      <div className="sudnoya-container py-8">
        <article className="card-flat p-6 sm:p-8 max-w-3xl mx-auto space-y-4">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] flex items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium">سياسة الخصوصية</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
            سياسة <span className="heading-highlight-navy">الخصوصية</span>
          </h1>
          <div className="space-y-3.5 text-sm sm:text-base text-[#334155] leading-[1.9]">
            <p>
              لا يتطلب تصفح «سدنويا» إنشاء حساب أو تسجيل دخول للزوار، ولا نجمع أي بيانات شخصية مثل
              الاسم أو رقم الهاتف أو العنوان.
            </p>
            <p>
              يتم حفظ قائمة الهواتف المضافة للمقارنة (حتى 3 أجهزة) محلياً داخل متصفحك فقط لتعمل
              بسرعة دون إرسالها إلى أي خادم خارجي.
            </p>
            <p>
              قد يستخدم الموقع أدوات تحليل الزيارات القياسية مثل Google Analytics (عند تفعيلها من
              قبل الإدارة) لفهم الصفحات الأكثر فائدة وتحسين السرعة وجودة المحتوى.
            </p>
            <p>
              تحتوي بعض الصفحات على روابط خارجية لمواقع الشركات أو التطبيقات الرسمية، وتخضع تلك
              المواقع لسياسات الخصوصية الخاصة بها.
            </p>
          </div>
        </article>
      </div>
    </>
  );
}
