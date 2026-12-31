"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  FileDown,
  Mail,
  Plus,
  Share2,
} from "lucide-react";
import { Department, DISCLAIMER, UI_TRANSLATIONS } from "@/lib/constants";

type Translations = (typeof UI_TRANSLATIONS)["en"];

interface ShareExportStepProps {
  selectedDept: Department | null;
  userName: string;
  letterText: string;
  lang: "en" | "hi";
  t: Translations;
  onBack: () => void;
  onReset: () => void;
}

export function ShareExportStep({
  selectedDept,
  userName,
  letterText,
  lang,
  t,
  onBack,
  onReset,
}: ShareExportStepProps) {
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyText = () => {
    navigator.clipboard.writeText(letterText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleOpenWhatsapp = () => {
    const message = encodeURIComponent(`*Grievance Representation Notice*\n\n${letterText}`);
    window.open(`https://wa.me/?text=${message}`, "_blank");
  };

  const handleOpenEmail = () => {
    if (!selectedDept) return;
    const subject = encodeURIComponent(`Formal Grievance: ${selectedDept.shortName} - ${userName}`);
    const body = encodeURIComponent(letterText);
    window.open(`mailto:${selectedDept.email}?subject=${subject}&body=${body}`, "_blank");
  };

  const handleDownloadPDF = async () => {
    if (!letterText.trim()) return;

    const deptLabel = (selectedDept?.shortName || "Letter")
      .replace(/[^a-zA-Z0-9_-]/g, "_");
    const dateStamp = new Date().toISOString().slice(0, 10);
    const previousTitle = document.title;

    // Wait for web fonts (including Devanagari) before opening the print dialog
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // Proceed with printing even if font readiness check fails
      }
    }

    document.title = `Grievance_${deptLabel}_${dateStamp}`;
    const restoreTitle = () => {
      document.title = previousTitle;
    };
    window.addEventListener("afterprint", restoreTitle, { once: true });

    try {
      window.print();
    } catch {
      window.removeEventListener("afterprint", restoreTitle);
      restoreTitle();
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{t.step4Heading}</h2>
        <p className="text-sm text-slate-600">{t.step4Subheading}</p>
      </div>

      {/* Department Summary Card */}
      {selectedDept && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-center justify-between">
          <div>
            <small className="text-xs uppercase font-semibold text-slate-500">Target Agency Contact:</small>
            <h4 className="font-bold text-slate-900">{selectedDept.nameEn}</h4>
            <p className="text-xs text-slate-600">Email: {selectedDept.email} | Helpline: {selectedDept.phone}</p>
          </div>
        </div>
      )}

      {/* Disclaimer Banner on Sharing Page */}
      <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg">
        <div className="flex items-center gap-2 text-amber-900 font-bold text-sm mb-1">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>{t.disclaimerTitle}</span>
        </div>
        <p className="text-xs text-amber-800 leading-relaxed">{DISCLAIMER[lang]}</p>
      </div>

      {/* Export Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={handleOpenWhatsapp}
          className="p-5 border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 rounded-xl flex items-center gap-4 text-left transition"
        >
          <div className="p-3 bg-emerald-600 text-white rounded-lg">
            <Share2 className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 text-sm">{t.shareWhatsapp}</h4>
            <p className="text-xs text-slate-600">Send formatted grievance notice via WhatsApp</p>
          </div>
        </button>

        <button
          onClick={handleOpenEmail}
          className="p-5 border border-blue-200 bg-blue-50/50 hover:bg-blue-50 rounded-xl flex items-center gap-4 text-left transition"
        >
          <div className="p-3 bg-blue-600 text-white rounded-lg">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 text-sm">{t.sendEmail}</h4>
            <p className="text-xs text-slate-600">Open Gmail with pre-filled department contact</p>
          </div>
        </button>

        <button
          onClick={handleCopyText}
          className="p-5 border border-purple-200 bg-purple-50/50 hover:bg-purple-50 rounded-xl flex items-center gap-4 text-left transition"
        >
          <div className="p-3 bg-purple-600 text-white rounded-lg">
            {copied ? <Check className="w-6 h-6" /> : <Copy className="w-6 h-6" />}
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 text-sm">
              {copied ? (lang === "hi" ? "कॉपी हो गया!" : "Copied!") : t.copyText}
            </h4>
            <p className="text-xs text-slate-600">Copy letter text to paste into 311 or CPGRAMS</p>
          </div>
        </button>

        <button
          onClick={handleDownloadPDF}
          disabled={!letterText.trim()}
          className="p-5 border border-rose-200 bg-rose-50/50 hover:bg-rose-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl flex items-center gap-4 text-left transition"
        >
          <div className="p-3 bg-rose-600 text-white rounded-lg">
            <FileDown className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-semibold text-slate-900 text-sm">{t.downloadPdf}</h4>
            <p className="text-xs text-slate-600">Print or save letter as PDF document</p>
          </div>
        </button>
      </div>

      <div className="flex justify-between items-center pt-4 border-t border-slate-200">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backBtn}</span>
        </button>

        <button
          onClick={onReset}
          className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium px-5 py-2 rounded-lg text-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>{t.fileNew}</span>
        </button>
      </div>
    </div>
  );
}
