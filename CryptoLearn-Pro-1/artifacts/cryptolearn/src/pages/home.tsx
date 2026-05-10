import { useState } from "react";
import { Link } from "wouter";
import {
  useGetCourses,
  getGetCoursesQueryKey,
  useGetCoursesStats,
  getGetCoursesStatsQueryKey,
} from "@workspace/api-client-react";
import { BookOpen, BarChart2, Users, Video, Lock, Play, Star, ChevronLeft } from "lucide-react";
import Navbar from "@/components/navbar";

function CourseCard({ course }: { course: { id: number; title: string; description: string; duration: string; isPaid: boolean; price: number; imageUrl?: string | null; lessonsCount: number } }) {
  return (
    <Link href={`/course/${course.id}`} data-testid={`card-course-${course.id}`}>
      <div className="group relative rounded-lg border border-[#2b3139] bg-[#1e2329] overflow-hidden hover:border-[#f0b90b]/50 transition-all duration-200 cursor-pointer hover:shadow-lg hover:shadow-[#f0b90b]/5">
        {/* Image */}
        <div className="relative h-40 overflow-hidden">
          {course.imageUrl ? (
            <img
              src={course.imageUrl}
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-[#2b3139] flex items-center justify-center">
              <BookOpen className="h-10 w-10 text-gray-600" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e11]/80 to-transparent" />
          {course.isPaid ? (
            <div className="absolute top-2 left-2 flex items-center gap-1 rounded bg-[#f0b90b] px-2 py-0.5 text-xs font-bold text-black">
              <Lock className="h-3 w-3" />
              {course.price} USDT
            </div>
          ) : (
            <div className="absolute top-2 left-2 rounded bg-[#0ecb81]/20 border border-[#0ecb81]/30 px-2 py-0.5 text-xs font-bold text-[#0ecb81]">
              مجاني
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-bold text-white text-sm leading-snug mb-2 group-hover:text-[#f0b90b] transition-colors line-clamp-2">
            {course.title}
          </h3>
          <p className="text-xs text-gray-400 line-clamp-2 mb-3">{course.description}</p>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <BookOpen className="h-3 w-3" />
              {course.lessonsCount} درس
            </span>
            <span className="flex items-center gap-1">
              <Video className="h-3 w-3" />
              {course.duration}
            </span>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-[#f0b90b]/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </Link>
  );
}

export default function Home() {
  const [tab, setTab] = useState<"all" | "free" | "paid">("all");

  const { data: courses = [], isLoading } = useGetCourses({
    query: { queryKey: getGetCoursesQueryKey() },
  });
  const { data: stats } = useGetCoursesStats({
    query: { queryKey: getGetCoursesStatsQueryKey() },
  });

  const filtered = courses.filter((c) => {
    if (tab === "free") return !c.isPaid;
    if (tab === "paid") return c.isPaid;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0b0e11]">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#1e2329]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#f0b90b]/5 via-transparent to-[#0ecb81]/5" />
        <div className="mx-auto max-w-7xl px-4 py-16 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#f0b90b]/30 bg-[#f0b90b]/10 px-3 py-1 text-xs text-[#f0b90b] mb-6">
                <Star className="h-3 w-3 fill-[#f0b90b]" />
                منصة التعليم الاحترافي الأولى عربياً
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-white leading-tight mb-4">
                تعلم التداول{" "}
                <span className="text-[#f0b90b]">كالمحترفين</span>
                <br />
                من الصفر للاحتراف
              </h1>
              <p className="text-gray-400 text-sm leading-relaxed mb-8 max-w-md">
                دورات شاملة باللغة العربية تغطي التحليل الفني، استراتيجيات التداول، وإدارة رأس المال — مع محاكي تداول حي يشبه Binance الحقيقية
              </p>

              <div className="flex items-center gap-3 flex-wrap">
                <Link href="#courses">
                  <button
                    className="flex items-center gap-2 rounded bg-[#f0b90b] px-5 py-2.5 text-sm font-bold text-black hover:bg-[#d4a017] transition-colors"
                    data-testid="button-browse-courses"
                  >
                    ابدأ التعلم الآن
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </Link>
                <Link href="/simulator">
                  <button
                    className="flex items-center gap-2 rounded border border-[#2b3139] px-5 py-2.5 text-sm font-medium text-gray-300 hover:border-[#f0b90b]/50 hover:text-white transition-colors"
                    data-testid="button-open-simulator"
                  >
                    <BarChart2 className="h-4 w-4" />
                    جرّب المحاكي
                  </button>
                </Link>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "دورة تعليمية", value: stats?.totalCourses ?? 13, icon: BookOpen, color: "#f0b90b" },
                { label: "فيديو شرح", value: stats?.totalVideos ?? 13, icon: Video, color: "#0ecb81" },
                { label: "محاكي رصيد USDT", value: stats?.simulatorBalance ? `${stats.simulatorBalance.toLocaleString()}` : "10,000", icon: BarChart2, color: "#f0b90b" },
                { label: "طالب مسجّل", value: stats?.totalStudents ?? 0, icon: Users, color: "#0ecb81" },
              ].map((s) => (
                <div key={s.label} className="rounded-lg border border-[#2b3139] bg-[#1e2329] p-5 text-center">
                  <div className="flex justify-center mb-2">
                    <s.icon className="h-6 w-6" style={{ color: s.color }} />
                  </div>
                  <div className="text-2xl font-black" style={{ color: s.color }}>{s.value}</div>
                  <div className="text-xs text-gray-400 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Courses */}
      <section id="courses" className="mx-auto max-w-7xl px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-xl font-black text-white">الدورات التعليمية</h2>
            <p className="text-sm text-gray-400 mt-1">من أساسيات التداول إلى الاستراتيجيات الاحترافية</p>
          </div>
          {/* Tabs */}
          <div className="flex gap-1 rounded-lg border border-[#2b3139] bg-[#1e2329] p-1">
            {(["all", "free", "paid"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                data-testid={`button-tab-${t}`}
                className={`rounded px-4 py-1.5 text-xs font-medium transition-colors ${
                  tab === t
                    ? "bg-[#f0b90b] text-black"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {t === "all" ? "الكل" : t === "free" ? "مجاني" : "مدفوع"}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-[#2b3139] bg-[#1e2329] h-64 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        )}
      </section>

      {/* Features */}
      <section className="border-t border-[#1e2329] bg-[#0f1217]">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <h2 className="text-xl font-black text-white text-center mb-10">لماذا CryptoLearn PRO؟</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: "محتوى عربي احترافي", desc: "شرح بسيط وعميق باللغة العربية من محترفين في التداول", icon: "🎓" },
              { title: "محاكي تداول حي", desc: "تدرّب على الشراء والبيع بأموال افتراضية بيئة مطابقة لـ Binance", icon: "📊" },
              { title: "اختبارات تفاعلية", desc: "قيّم فهمك بعد كل دورة واحصل على شهادة إتمام", icon: "✅" },
              { title: "دورات من الصفر للاحتراف", desc: "مسار تعليمي متدرج من المبتدئ حتى المتداول المحترف", icon: "🚀" },
              { title: "أسعار رمزية", desc: "دورات مدفوعة بـ 2 USDT فقط، وخمس دورات مجانية تماماً", icon: "💰" },
              { title: "تحديثات مستمرة", desc: "محتوى يُحدَّث باستمرار ليواكب تطورات سوق الكريبتو", icon: "🔄" },
            ].map((f) => (
              <div key={f.title} className="rounded-lg border border-[#2b3139] bg-[#1e2329] p-5">
                <div className="text-2xl mb-3">{f.icon}</div>
                <h3 className="font-bold text-white text-sm mb-2">{f.title}</h3>
                <p className="text-xs text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1e2329] bg-[#0b0e11] py-8">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="h-6 w-6 rounded bg-[#f0b90b] flex items-center justify-center">
              <BookOpen className="h-3.5 w-3.5 text-black" />
            </div>
            <span className="font-bold text-white text-sm">CryptoLearn <span className="text-[#f0b90b]">PRO</span></span>
          </div>
          <p className="text-xs text-gray-500">جميع الحقوق محفوظة © 2025 CryptoLearn PRO</p>
          <p className="text-xs text-gray-600 mt-1">التداول ينطوي على مخاطر عالية. المحتوى للأغراض التعليمية فقط.</p>
        </div>
      </footer>
    </div>
  );
}
