import { ArrowLeft, ArrowRight } from "lucide-react";
import { UI_TRANSLATIONS } from "@/lib/constants";

type Translations = (typeof UI_TRANSLATIONS)["en"];

interface DetailsStepProps {
  userName: string;
  userPhone: string;
  userAddress: string;
  userProblem: string;
  urgency: string;
  t: Translations;
  onNameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onAddressChange: (value: string) => void;
  onProblemChange: (value: string) => void;
  onUrgencyChange: (value: string) => void;
  onBack: () => void;
  onGenerate: () => void;
}

export function DetailsStep({
  userName,
  userPhone,
  userAddress,
  userProblem,
  urgency,
  t,
  onNameChange,
  onPhoneChange,
  onAddressChange,
  onProblemChange,
  onUrgencyChange,
  onBack,
  onGenerate,
}: DetailsStepProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">{t.step2Heading}</h2>
        <p className="text-sm text-slate-600">{t.step2Subheading}</p>
      </div>

      <div className="space-y-5 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              {t.nameLabel} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder={t.namePlaceholder}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              {t.phoneLabel}
            </label>
            <input
              type="text"
              value={userPhone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder={t.phonePlaceholder}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
            {t.addressLabel} <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={userAddress}
            onChange={(e) => onAddressChange(e.target.value)}
            placeholder={t.addressPlaceholder}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
            {t.urgencyLabel}
          </label>
          <select
            value={urgency}
            onChange={(e) => onUrgencyChange(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
          >
            <option value="Normal">{t.urgencyNormal}</option>
            <option value="Urgent">{t.urgencyUrgent}</option>
            <option value="Emergency">{t.urgencyEmergency}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
            {t.problemLabel} <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={5}
            value={userProblem}
            onChange={(e) => onProblemChange(e.target.value)}
            placeholder={t.problemPlaceholder}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          ></textarea>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-5 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-sm transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backBtn}</span>
        </button>

        <button
          onClick={onGenerate}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-lg transition text-sm"
        >
          <span>{t.generateBtn}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
