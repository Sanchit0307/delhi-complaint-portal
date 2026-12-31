import { Globe, Landmark } from "lucide-react";
import { UI_TRANSLATIONS } from "@/lib/constants";

type Translations = (typeof UI_TRANSLATIONS)["en"];

interface WizardHeaderProps {
  lang: "en" | "hi";
  t: Translations;
  onToggleLang: () => void;
}

export function WizardHeader({ lang, t, onToggleLang }: WizardHeaderProps) {
  return (
    <header className="no-print bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <Landmark className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">{t.title}</h1>
            <p className="text-xs text-slate-400 hidden sm:block">{t.subtitle}</p>
          </div>
        </div>

        {/* Language Toggle Button */}
        <button
          onClick={onToggleLang}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition"
        >
          <Globe className="w-4 h-4 text-blue-400" />
          <span>{lang === "en" ? "हिंदी में बदलें" : "Switch to English"}</span>
        </button>
      </div>
    </header>
  );
}
