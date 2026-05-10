import { useState, useRef } from "react";
import { useParams, Link } from "wouter";
import {
  useGetCourse,
  getGetCourseQueryKey,
  useGetCourseAccess,
  getGetCourseAccessQueryKey,
  useSubmitQuiz,
  useGetQuizResult,
  getGetQuizResultQueryKey,
  getGetUserProgressQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronUp,
  Lock,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  CheckCircle,
  XCircle,
  BookOpen,
  Clock,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";
import Navbar from "@/components/navbar";

function VideoPlayer({ filename, title }: { filename: string; title: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const videoSrc = `${base}/videos/${filename}`;

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); }
  };
  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };
  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  };
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    if (!v) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    v.currentTime = pct * v.duration;
  };
  const fullscreen = () => videoRef.current?.requestFullscreen();

  return (
    <div className="rounded-lg border border-[#2b3139] bg-black overflow-hidden group" data-testid="video-player">
      <div className="relative aspect-video bg-black">
        <video
          ref={videoRef}
          src={videoSrc}
          className={`w-full h-full object-contain ${error ? "hidden" : ""}`}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => setPlaying(false)}
          onError={() => setError(true)}
          onLoadedMetadata={() => setLoaded(true)}
          preload="metadata"
          playsInline
        />

        {/* Error / file missing state */}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
            <AlertCircle className="h-10 w-10 text-[#f0b90b] mb-3" />
            <p className="text-sm font-bold text-white mb-1">الفيديو غير موجود بعد</p>
            <p className="text-xs text-gray-400 leading-relaxed">
              ضع ملف الفيديو في المجلد:<br />
              <code className="text-[#f0b90b] bg-black/40 px-2 py-0.5 rounded mt-1 inline-block">
                artifacts/cryptolearn/public/videos/
              </code>
            </p>
            <p className="text-xs text-gray-500 mt-2">اسم الملف المطلوب: <span className="text-gray-300">{filename}</span></p>
          </div>
        )}

        {/* Play overlay (before playing) */}
        {!playing && !error && (
          <button
            onClick={toggle}
            className="absolute inset-0 flex items-center justify-center group/btn"
            data-testid="button-play-video"
          >
            <div className="h-16 w-16 rounded-full bg-[#f0b90b]/90 flex items-center justify-center group-hover/btn:scale-110 transition-transform shadow-lg shadow-black/50">
              <Play className="h-7 w-7 text-black mr-[-2px]" fill="black" />
            </div>
          </button>
        )}
      </div>

      {/* Controls */}
      {!error && (
        <div className="bg-[#0f1217] px-3 py-2">
          {/* Progress bar */}
          <div
            className="h-1 bg-[#2b3139] rounded cursor-pointer mb-2 relative overflow-hidden"
            onClick={handleSeek}
            data-testid="video-progress"
          >
            <div className="absolute inset-y-0 left-0 bg-[#f0b90b] rounded" style={{ width: `${progress}%` }} />
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggle} className="text-gray-400 hover:text-white transition-colors" data-testid="button-toggle-play">
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button onClick={toggleMute} className="text-gray-400 hover:text-white transition-colors" data-testid="button-toggle-mute">
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <span className="text-xs text-gray-500 flex-1 truncate">{title}</span>
            <button onClick={fullscreen} className="text-gray-400 hover:text-white transition-colors" data-testid="button-fullscreen">
              <Maximize className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function renderContent(content: string) {
  return content.split("\n").map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={i} className="mb-1.5 text-sm text-gray-300 leading-relaxed">
        {parts.map((part, j) =>
          part.startsWith("**") && part.endsWith("**") ? (
            <strong key={j} className="text-white font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={j}>{part}</span>
          )
        )}
      </p>
    );
  });
}

export default function CoursePage() {
  const { id: rawId } = useParams<{ id: string }>();
  const id = Number(rawId);
  const queryClient = useQueryClient();

  const { data: course, isLoading } = useGetCourse(id, {
    query: { enabled: !!id, queryKey: getGetCourseQueryKey(id) },
  });
  const { data: access } = useGetCourseAccess(id, {
    query: { enabled: !!id, queryKey: getGetCourseAccessQueryKey(id) },
  });
  const { data: quizResult, refetch: refetchQuiz } = useGetQuizResult(id, {
    query: { enabled: !!id, queryKey: getGetQuizResultQueryKey(id) },
  });

  const submitQuiz = useSubmitQuiz();

  const [openLesson, setOpenLesson] = useState<number | null>(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [localResult, setLocalResult] = useState<{ score: number; total: number; passed: boolean } | null>(null);

  const hasAccess = !course?.isPaid || access?.hasAccess;

  const handleAnswer = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const handleSubmitQuiz = () => {
    if (!course?.quiz?.length) return;
    const answersArray = course.quiz.map((q, i) => ({
      questionId: q.id,
      selectedIndex: answers[i] ?? -1,
    }));
    submitQuiz.mutate(
      { courseId: id, data: { answers: answersArray } },
      {
        onSuccess: (data) => {
          setLocalResult({ score: data.score, total: data.total, passed: data.passed });
          setSubmitted(true);
          queryClient.invalidateQueries({ queryKey: getGetQuizResultQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey() });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0b0e11]">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 py-10 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg bg-[#1e2329] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#0b0e11] flex items-center justify-center">
        <Navbar />
        <p className="text-gray-400">الدورة غير موجودة</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e11]">
      <Navbar />

      {/* Header */}
      <div className="border-b border-[#1e2329] bg-[#0f1217]">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <Link href="/" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-[#f0b90b] mb-4 transition-colors" data-testid="link-back-home">
            <ArrowLeft className="h-3 w-3" />
            العودة للرئيسية
          </Link>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                {course.isPaid ? (
                  <span className="inline-flex items-center gap-1 rounded bg-[#f0b90b]/15 border border-[#f0b90b]/30 px-2 py-0.5 text-xs font-bold text-[#f0b90b]">
                    <Lock className="h-3 w-3" /> {course.price} USDT
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-[#0ecb81]/15 border border-[#0ecb81]/30 px-2 py-0.5 text-xs font-bold text-[#0ecb81]">
                    مجاني
                  </span>
                )}
                {hasAccess && quizResult?.passed && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#0ecb81]/15 border border-[#0ecb81]/30 px-2 py-0.5 text-xs text-[#0ecb81]">
                    <CheckCircle className="h-3 w-3" /> مكتملة
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-black text-white">{course.title}</h1>
              <p className="text-sm text-gray-400 mt-2 leading-relaxed">{course.description}</p>
              <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> {course.lessons?.length ?? 0} درس</span>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {course.duration}</span>
              </div>
            </div>
            {course.imageUrl && (
              <img src={course.imageUrl} alt={course.title} className="h-24 w-40 rounded-lg object-cover hidden sm:block" />
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        {/* Locked state */}
        {!hasAccess && (
          <div className="rounded-lg border border-[#f0b90b]/30 bg-[#f0b90b]/5 p-8 text-center">
            <Lock className="h-12 w-12 text-[#f0b90b] mx-auto mb-4" />
            <h3 className="text-xl font-black text-white mb-2">هذه الدورة مدفوعة</h3>
            <p className="text-sm text-gray-400 mb-6">
              ادفع {course.price} USDT مرة واحدة للحصول على وصول دائم لجميع الدروس والاختبار
            </p>
            <Link href={`/payment/${course.id}`}>
              <button className="rounded bg-[#f0b90b] px-8 py-3 font-bold text-black hover:bg-[#d4a017] transition-colors" data-testid="button-unlock-course">
                افتح الدورة الآن — {course.price} USDT
              </button>
            </Link>
          </div>
        )}

        {/* Video player */}
        {hasAccess && course.videoFilename && (
          <VideoPlayer filename={course.videoFilename} title={course.title} />
        )}

        {/* Lessons */}
        {hasAccess && course.lessons && course.lessons.length > 0 && (
          <div>
            <h2 className="text-base font-bold text-white mb-4">محتوى الدورة</h2>
            <div className="space-y-2">
              {course.lessons.map((lesson, idx) => (
                <div
                  key={lesson.id}
                  className="rounded-lg border border-[#2b3139] bg-[#1e2329] overflow-hidden"
                  data-testid={`card-lesson-${lesson.id}`}
                >
                  <button
                    onClick={() => setOpenLesson(openLesson === idx ? null : idx)}
                    className="w-full flex items-center justify-between px-4 py-3 text-right hover:bg-white/3 transition-colors"
                    data-testid={`button-lesson-${lesson.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="h-6 w-6 rounded-full bg-[#f0b90b]/15 flex items-center justify-center text-xs font-bold text-[#f0b90b]">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-medium text-white">{lesson.title}</span>
                    </div>
                    {openLesson === idx ? (
                      <ChevronUp className="h-4 w-4 text-gray-500 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-gray-500 flex-shrink-0" />
                    )}
                  </button>
                  {openLesson === idx && (
                    <div className="px-4 pb-4 border-t border-[#2b3139] pt-4">
                      <div className="prose-invert max-w-none">
                        {renderContent(lesson.content)}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quiz */}
        {hasAccess && course.quiz && course.quiz.length > 0 && (
          <div>
            <h2 className="text-base font-bold text-white mb-4">اختبار الدورة</h2>

            {/* Previous result */}
            {quizResult && !submitted && (
              <div className={`rounded-lg border p-4 mb-4 text-sm ${quizResult.passed ? "border-[#0ecb81]/30 bg-[#0ecb81]/5" : "border-[#f6465d]/30 bg-[#f6465d]/5"}`}>
                <div className="flex items-center gap-2">
                  {quizResult.passed ? (
                    <CheckCircle className="h-4 w-4 text-[#0ecb81]" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#f6465d]" />
                  )}
                  <span className={quizResult.passed ? "text-[#0ecb81]" : "text-[#f6465d]"}>
                    نتيجتك السابقة: {quizResult.score}/{quizResult.total} —{" "}
                    {quizResult.passed ? "اجتزت الاختبار!" : "لم تجتز الاختبار"}
                  </span>
                </div>
              </div>
            )}

            {/* Result after submit */}
            {submitted && localResult && (
              <div className={`rounded-lg border p-6 mb-6 text-center ${localResult.passed ? "border-[#0ecb81]/30 bg-[#0ecb81]/5" : "border-[#f6465d]/30 bg-[#f6465d]/5"}`}>
                {localResult.passed ? (
                  <CheckCircle className="h-12 w-12 text-[#0ecb81] mx-auto mb-2" />
                ) : (
                  <XCircle className="h-12 w-12 text-[#f6465d] mx-auto mb-2" />
                )}
                <p className={`text-xl font-black ${localResult.passed ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>
                  {localResult.score}/{localResult.total}
                </p>
                <p className="text-sm text-gray-300 mt-1">
                  {localResult.passed ? "أحسنت! لقد اجتزت الاختبار بنجاح" : "لم تجتز الاختبار. راجع الدروس وحاول مرة أخرى"}
                </p>
                {!localResult.passed && (
                  <button
                    onClick={() => { setSubmitted(false); setAnswers({}); setLocalResult(null); }}
                    className="mt-3 text-xs text-[#f0b90b] hover:underline"
                    data-testid="button-retry-quiz"
                  >
                    أعد الاختبار
                  </button>
                )}
              </div>
            )}

            <div className="space-y-4">
              {course.quiz.map((q, qi) => (
                <div key={q.id} className="rounded-lg border border-[#2b3139] bg-[#1e2329] p-4" data-testid={`card-question-${q.id}`}>
                  <p className="text-sm font-medium text-white mb-3">
                    <span className="text-[#f0b90b]">{qi + 1}. </span>{q.question}
                  </p>
                  <div className="space-y-2">
                    {q.options.map((opt, oi) => {
                      const isSelected = answers[qi] === oi;
                      const isCorrect = submitted && oi === q.correctIndex;
                      const isWrong = submitted && isSelected && oi !== q.correctIndex;
                      return (
                        <button
                          key={oi}
                          onClick={() => handleAnswer(qi, oi)}
                          disabled={submitted}
                          className={`w-full text-right rounded border px-3 py-2.5 text-sm transition-all ${
                            isCorrect
                              ? "border-[#0ecb81] bg-[#0ecb81]/10 text-[#0ecb81]"
                              : isWrong
                              ? "border-[#f6465d] bg-[#f6465d]/10 text-[#f6465d]"
                              : isSelected
                              ? "border-[#f0b90b] bg-[#f0b90b]/10 text-[#f0b90b]"
                              : "border-[#2b3139] text-gray-300 hover:border-[#f0b90b]/40 hover:text-white"
                          } disabled:cursor-default`}
                          data-testid={`button-option-${q.id}-${oi}`}
                        >
                          <span className="text-xs opacity-60 ml-2">{String.fromCharCode(0x41 + oi)}.</span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {!submitted && (
              <button
                onClick={handleSubmitQuiz}
                disabled={
                  submitQuiz.isPending ||
                  Object.keys(answers).length < (course.quiz?.length ?? 0)
                }
                className="mt-6 w-full rounded bg-[#f0b90b] py-3 text-sm font-bold text-black hover:bg-[#d4a017] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                data-testid="button-submit-quiz"
              >
                {submitQuiz.isPending ? (
                  <><div className="h-4 w-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> جاري التحقق...</>
                ) : (
                  "إرسال الإجابات"
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
