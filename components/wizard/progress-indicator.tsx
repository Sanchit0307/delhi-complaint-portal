import { Check } from "lucide-react";
import { UI_TRANSLATIONS } from "@/lib/constants";

type Translations = (typeof UI_TRANSLATIONS)["en"];

interface ProgressIndicatorProps {
  step: number;
  t: Translations;
}

export function ProgressIndicator({ step, t }: ProgressIndicatorProps) {
  return (
    <div className="mb-8">
      <div className="flex justify-between items-center mb-2">
        {[1, 2, 3, 4].map((stepNum) => (
          <div
            key={stepNum}
            className={`flex items-center gap-2 text-xs font-semibold ${
              step >= stepNum ? "text-blue-600" : "text-slate-400"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                step === stepNum
                  ? "bg-blue-600 text-white ring-4 ring-blue-100"
                  : step > stepNum
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {step > stepNum ? <Check className="w-4 h-4" /> : stepNum}
            </div>
            <span className="hidden md:inline">
              {stepNum === 1
                ? t.step1
                : stepNum === 2
                ? t.step2
                : stepNum === 3
                ? t.step3
                : t.step4}
            </span>
          </div>
        ))}
      </div>
      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
        <div
          className="bg-blue-600 h-full transition-all duration-300 ease-in-out"
          style={{ width: `${((step - 1) / 3) * 100}%` }}
        ></div>
      </div>
    </div>
  );
}
