import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Construction,
  Droplets,
  Landmark,
  ShieldAlert,
} from "lucide-react";
import { Department, UI_TRANSLATIONS } from "@/lib/constants";

type Translations = (typeof UI_TRANSLATIONS)["en"];

interface DepartmentStepProps {
  departments: Department[];
  selectedDept: Department | null;
  lang: "en" | "hi";
  t: Translations;
  onSelectDept: (dept: Department) => void;
  onContinue: () => void;
}

// Icon Mapping Helper
function getIcon(iconName: string) {
  switch (iconName) {
    case "Building2":
      return <Building2 className="w-7 h-7 text-blue-600" />;
    case "Droplets":
      return <Droplets className="w-7 h-7 text-cyan-600" />;
    case "ShieldAlert":
      return <ShieldAlert className="w-7 h-7 text-rose-600" />;
    case "Landmark":
      return <Landmark className="w-7 h-7 text-amber-600" />;
    case "Construction":
      return <Construction className="w-7 h-7 text-emerald-600" />;
    default:
      return <Building2 className="w-7 h-7 text-blue-600" />;
  }
}

export function DepartmentStep({
  departments,
  selectedDept,
  lang,
  t,
  onSelectDept,
  onContinue,
}: DepartmentStepProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">{t.step1Heading}</h2>
        <p className="text-sm text-slate-600">{t.step1Subheading}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {departments.map((dept) => {
          const isSelected = selectedDept?.id === dept.id;
          return (
            <div
              key={dept.id}
              onClick={() => onSelectDept(dept)}
              className={`cursor-pointer p-5 rounded-xl border-2 transition-all flex items-start gap-4 ${
                isSelected
                  ? "border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20 shadow-md"
                  : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                {getIcon(dept.icon)}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900">
                    {lang === "hi" ? dept.nameHi : dept.nameEn}
                  </h3>
                  {isSelected && <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />}
                </div>
                <span className="inline-block text-[11px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded my-1">
                  {dept.category}
                </span>
                <p className="text-xs text-slate-600 line-clamp-2 mt-1">
                  {lang === "hi" ? dept.descriptionHi : dept.descriptionEn}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          disabled={!selectedDept}
          onClick={onContinue}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-medium px-6 py-2.5 rounded-lg transition"
        >
          <span>{t.continueBtn}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
