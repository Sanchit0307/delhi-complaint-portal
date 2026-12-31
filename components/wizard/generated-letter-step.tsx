import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { UI_TRANSLATIONS } from "@/lib/constants";

type Translations = (typeof UI_TRANSLATIONS)["en"];

interface GeneratedLetterStepProps {
  loading: boolean;
  letterText: string;
  lang: "en" | "hi";
  t: Translations;
  onLetterChange: (value: string) => void;
  onBack: () => void;
  onRegenerate: () => void;
  onProceed: () => void;
}

export function GeneratedLetterStep({
  loading,
  letterText,
  lang,
  t,
  onLetterChange,
  onBack,
  onRegenerate,
  onProceed,
}: GeneratedLetterStepProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">{t.step3Heading}</h2>
        <p className="text-sm text-slate-600">{t.step3Subheading}</p>
      </div>

      {loading ? (
        <div className="py-16 text-center space-y-4">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin mx-auto" />
          <h3 className="font-semibold text-slate-800 text-lg">
            {lang === "hi"
              ? "आधिकारिक शिकायत पत्र तैयार किया जा रहा है..."
              : "Drafting Official Grievance Representation..."}
          </h3>
          <p className="text-sm text-slate-500">
            {lang === "hi"
              ? "गूगल जैमिनी एआई द्वारा दिल्ली नागरिक प्रशासन मानक प्रारूप में संपादन जारी है।"
              : "Consulting Gemini AI & formatting according to Delhi Civic Administration standards."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Printable Formal Letter Sheet (No Seal/Stamp) */}
          <div className="bg-slate-50 p-6 md:p-8 rounded-lg border border-slate-300 font-serif text-slate-800 shadow-inner">
            <textarea
              rows={16}
              value={letterText}
              onChange={(e) => onLetterChange(e.target.value)}
              className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-sm md:text-base leading-relaxed resize-y font-serif"
            ></textarea>
          </div>

          <div className="flex flex-wrap justify-between gap-4">
            <div className="flex gap-3">
              <button
                onClick={onBack}
                className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 text-sm font-medium"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t.backBtn}</span>
              </button>
              <button
                onClick={onRegenerate}
                className="flex items-center gap-2 px-4 py-2 border border-blue-200 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 text-sm font-medium"
              >
                <span>{t.regenerateBtn}</span>
              </button>
            </div>

            <button
              onClick={onProceed}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-6 py-2 rounded-lg text-sm transition"
            >
              <span>{t.proceedExport}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
