import { useState, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCourse,
  getGetCourseQueryKey,
  useVerifyPayment,
  getGetCourseAccessQueryKey,
} from "@workspace/api-client-react";
import { Upload, CheckCircle, AlertCircle, Copy, ArrowRight, Lock } from "lucide-react";
import Navbar from "@/components/navbar";
import { useToast } from "@/hooks/use-toast";

export default function PaymentPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const id = Number(courseId);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: course, isLoading } = useGetCourse(id, {
    query: { enabled: !!id, queryKey: getGetCourseQueryKey(id) },
  });

  const verifyPayment = useVerifyPayment();
  const [txId, setTxId] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const BINANCE_ACCOUNT = "1238895620";
  const AMOUNT = "2 USDT";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setImagePreview(result);
      setImageBase64(result.split(",")[1]);
    };
    reader.readAsDataURL(file);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "تم النسخ", description: "تم نسخ الرقم إلى الحافظة" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageBase64 || !txId.trim()) {
      toast({ title: "خطأ", description: "يرجى رفع صورة الإيصال وإدخال رقم المعاملة", variant: "destructive" });
      return;
    }

    verifyPayment.mutate(
      { data: { imageBase64, transactionId: txId.trim(), courseId: id } },
      {
        onSuccess: (data) => {
          setResult({ success: data.success, message: data.message });
          if (data.success) {
            queryClient.invalidateQueries({ queryKey: getGetCourseAccessQueryKey(id) });
            setTimeout(() => setLocation(`/course/${id}`), 2000);
          }
        },
        onError: () => {
          setResult({ success: false, message: "فشل التحقق. يرجى المحاولة مرة أخرى." });
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-[#0b0e11]">
      <Navbar />
      <div className="mx-auto max-w-lg px-4 py-12">
        {isLoading ? (
          <div className="h-64 rounded-lg bg-[#1e2329] animate-pulse" />
        ) : (
          <>
            {/* Course info */}
            <div className="rounded-lg border border-[#2b3139] bg-[#1e2329] p-5 mb-6">
              <div className="flex items-center gap-2 text-xs text-gray-400 mb-2">
                <Lock className="h-3 w-3 text-[#f0b90b]" />
                دورة مدفوعة
              </div>
              <h2 className="font-black text-white text-lg">{course?.title}</h2>
              <p className="text-xs text-gray-400 mt-1">{course?.description}</p>
              <div className="mt-3 flex items-center gap-2">
                <span className="text-2xl font-black text-[#f0b90b]">2</span>
                <span className="text-sm text-gray-300">USDT</span>
                <span className="text-xs text-gray-500">دفعة واحدة - وصول دائم</span>
              </div>
            </div>

            {/* Payment instructions */}
            <div className="rounded-lg border border-[#f0b90b]/30 bg-[#f0b90b]/5 p-5 mb-6">
              <h3 className="font-bold text-[#f0b90b] text-sm mb-4">خطوات الدفع</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 h-5 w-5 rounded-full bg-[#f0b90b] flex items-center justify-center text-xs font-bold text-black">1</span>
                  <p className="text-sm text-gray-300">
                    افتح Binance وأرسل <strong className="text-[#f0b90b]">{AMOUNT}</strong> إلى حساب UID التالي
                  </p>
                </div>
                <div className="flex items-center gap-2 mr-8 bg-[#0b0e11] rounded border border-[#2b3139] px-3 py-2">
                  <span className="text-[#f0b90b] font-mono font-bold text-sm">{BINANCE_ACCOUNT}</span>
                  <button
                    onClick={() => handleCopy(BINANCE_ACCOUNT)}
                    className="mr-auto text-gray-500 hover:text-[#f0b90b] transition-colors"
                    data-testid="button-copy-account"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 h-5 w-5 rounded-full bg-[#f0b90b] flex items-center justify-center text-xs font-bold text-black">2</span>
                  <p className="text-sm text-gray-300">خذ لقطة شاشة لإيصال التحويل الناجح</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 h-5 w-5 rounded-full bg-[#f0b90b] flex items-center justify-center text-xs font-bold text-black">3</span>
                  <p className="text-sm text-gray-300">ارفع الصورة وأدخل رقم المعاملة (TxID) أدناه</p>
                </div>
              </div>
            </div>

            {/* Form */}
            {result ? (
              <div className={`rounded-lg border p-6 text-center ${result.success ? "border-[#0ecb81]/30 bg-[#0ecb81]/5" : "border-[#f6465d]/30 bg-[#f6465d]/5"}`}>
                {result.success ? (
                  <CheckCircle className="h-10 w-10 text-[#0ecb81] mx-auto mb-3" />
                ) : (
                  <AlertCircle className="h-10 w-10 text-[#f6465d] mx-auto mb-3" />
                )}
                <p className={`font-bold text-sm ${result.success ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>
                  {result.message}
                </p>
                {result.success && (
                  <p className="text-xs text-gray-400 mt-2">سيتم تحويلك للدورة خلال ثوانٍ...</p>
                )}
                {!result.success && (
                  <button
                    onClick={() => setResult(null)}
                    className="mt-4 text-xs text-gray-400 hover:text-white underline"
                  >
                    حاول مرة أخرى
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Image upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    صورة الإيصال *
                  </label>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    data-testid="input-receipt-image"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className={`w-full rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                      imagePreview ? "border-[#0ecb81]/50 bg-[#0ecb81]/5" : "border-[#2b3139] hover:border-[#f0b90b]/50"
                    }`}
                    data-testid="button-upload-receipt"
                  >
                    {imagePreview ? (
                      <div className="space-y-2">
                        <img src={imagePreview} alt="الإيصال" className="max-h-40 mx-auto rounded" />
                        <p className="text-xs text-[#0ecb81]">تم رفع الصورة — اضغط لتغييرها</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Upload className="h-8 w-8 text-gray-500 mx-auto" />
                        <p className="text-sm text-gray-400">اضغط لرفع صورة الإيصال</p>
                        <p className="text-xs text-gray-600">PNG, JPG حتى 10MB</p>
                      </div>
                    )}
                  </button>
                </div>

                {/* TxID */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    رقم المعاملة (Transaction ID) *
                  </label>
                  <input
                    type="text"
                    value={txId}
                    onChange={(e) => setTxId(e.target.value)}
                    placeholder="مثال: 1234567890"
                    className="w-full rounded border border-[#2b3139] bg-[#1e2329] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-[#f0b90b]/50 focus:outline-none transition-colors"
                    data-testid="input-transaction-id"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifyPayment.isPending || !imageBase64 || !txId.trim()}
                  className="w-full flex items-center justify-center gap-2 rounded bg-[#f0b90b] px-4 py-3 text-sm font-bold text-black hover:bg-[#d4a017] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  data-testid="button-verify-payment"
                >
                  {verifyPayment.isPending ? (
                    <>
                      <div className="h-4 w-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      جاري التحقق...
                    </>
                  ) : (
                    <>
                      تأكيد الدفع والوصول للدورة
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
