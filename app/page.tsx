"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { PrintableLetter } from "@/components/printable-letter";
import { DepartmentStep } from "@/components/wizard/department-step";
import { DetailsStep } from "@/components/wizard/details-step";
import { GeneratedLetterStep } from "@/components/wizard/generated-letter-step";
import { ProgressIndicator } from "@/components/wizard/progress-indicator";
import { ShareExportStep } from "@/components/wizard/share-export-step";
import { WizardHeader } from "@/components/wizard/wizard-header";
import { DEPARTMENTS, Department, DISCLAIMER, UI_TRANSLATIONS } from "@/lib/constants";

export default function Home() {
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [step, setStep] = useState<number>(1);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);

  // Form State
  const [userName, setUserName] = useState<string>("");
  const [userPhone, setUserPhone] = useState<string>("");
  const [userAddress, setUserAddress] = useState<string>("");
  const [userProblem, setUserProblem] = useState<string>("");
  const [urgency, setUrgency] = useState<string>("Normal");

  // AI & Generated State
  const [loading, setLoading] = useState<boolean>(false);
  const [letterText, setLetterText] = useState<string>("");

  const t = UI_TRANSLATIONS[lang];

  const handleGenerateLetter = async () => {
    if (!selectedDept || !userName.trim() || !userAddress.trim() || !userProblem.trim()) {
      alert(lang === "hi" ? "कृपया सभी आवश्यक जानकारी भरें (*)" : "Please fill in all required fields (*)");
      return;
    }

    setLoading(true);
    setStep(3);

    try {
      const res = await fetch("/api/generate-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department: selectedDept.shortName,
          name: userName,
          phone: userPhone,
          address: userAddress,
          problem: userProblem,
          urgency,
          lang,
        }),
      });

      const data = await res.json();
      if (data.letter) {
        setLetterText(data.letter);
      } else {
        throw new Error(data.error || "Failed to generate letter");
      }
    } catch (error: any) {
      console.error("Generation Error:", error);
      // Emergency client-side fallback letter generator
      const fallbackText = lang === "hi" 
        ? `PUBLIC GRIEVANCE REPRESENTATION NOTICE
राष्ट्रीय राजधानी क्षेत्र दिल्ली सरकार (GNCTD) शिकायत प्रारूप
दिनांक: ${new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })}

सेवा में,
मुख्य कार्यकारी अधिकारी / संबंधित अधिकारी,
${selectedDept.nameHi},
राष्ट्रीय राजधानी क्षेत्र दिल्ली (GNCTD)।

विषय: ${userAddress} क्षेत्र में नागरिक समस्या के निवारण हेतु औपचारिक शिकायत पत्र।

महोदय/महोदया,

सप्रमाण निवेदन है कि मैं, ${userName}, दिल्ली के ${userAddress} का निवासी हूँ। मैं इस पत्र के माध्यम से आपके सम्मानित विभाग का ध्यान हमारे क्षेत्र में व्याप्त निम्नलिखित गंभीर नागरिक समस्या की ओर आकृष्ट कराना चाहता हूँ:

"${userProblem}"

उक्त समस्या के कारण स्थानीय निवासियों, महिलाओं, बच्चों एवं बुजुर्गों को अत्यधिक असुविधा एवं स्वास्थ्य/सुरक्षा संबंधी जोखिमों का सामना करना पड़ रहा है।

दिल्ली सरकार के नागरिक सेवा गारंटी अधिनियम एवं सार्वजनिक शिकायत निवारण दिशानिर्देशों के तहत, आम नागरिकों को स्वच्छ एवं सुरक्षित वातावरण प्राप्त करने का मौलिक अधिकार है। प्राथमिकता स्तर (${urgency}) को ध्यान में रखते हुए अनुरोध है कि:

1. संबंधित टीम को तुरंत स्थल निरीक्षण (Site Inspection) हेतु निर्देशित करें।
2. इस समस्या के स्थायी समाधान हेतु आवश्यक मरम्मत / कार्रवाई अविलंब प्रारंभ की जाए।

धन्यवाद।

भवदीय,
${userName}
पता: ${userAddress}
संपर्क: ${userPhone || 'N/A'}`
        : `PUBLIC GRIEVANCE REPRESENTATION NOTICE
Government of National Capital Territory of Delhi (GNCTD) Grievance Format
Date: ${new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}

TO,
The Executive Engineer / Competent Authority,
${selectedDept.nameEn},
Government of NCT of Delhi, New Delhi.

SUBJECT: Formal Representation regarding Urgent Grievance at ${userAddress}.

Respected Sir / Madam,

I am writing this formal representation to bring to your urgent attention a persistent civic issue impacting the residents of ${userAddress}.

DETAILS OF GRIEVANCE:
"${userProblem}"

IMPACT ON RESIDENTS:
Due to the unaddressed state of this problem, local residents and senior citizens are subjected to severe inconvenience and potential safety hazards daily.

REQUEST FOR RECTIFICATION:
In accordance with Public Grievance Redressal Mechanism guidelines, I respectfully request your office to:
1. Depute a field officer for an immediate on-site inspection.
2. Initiate prompt corrective measures to resolve the issue permanently.

Thanking You.

Yours Sincerely,

${userName}
Address: ${userAddress}
Phone/Contact: ${userPhone || 'N/A'}`;

      setLetterText(fallbackText);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedDept(null);
    setUserName("");
    setUserPhone("");
    setUserAddress("");
    setUserProblem("");
    setLetterText("");
  };

  return (
    <div className="flex-1 flex flex-col justify-between min-h-screen">
      <WizardHeader
        lang={lang}
        t={t}
        onToggleLang={() => setLang(lang === "en" ? "hi" : "en")}
      />

      {/* Main Container */}
      <main className="no-print max-w-4xl mx-auto w-full px-4 py-8 flex-1">
        <ProgressIndicator step={step} t={t} />

        {step === 1 && (
          <DepartmentStep
            departments={DEPARTMENTS}
            selectedDept={selectedDept}
            lang={lang}
            t={t}
            onSelectDept={setSelectedDept}
            onContinue={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <DetailsStep
            userName={userName}
            userPhone={userPhone}
            userAddress={userAddress}
            userProblem={userProblem}
            urgency={urgency}
            t={t}
            onNameChange={setUserName}
            onPhoneChange={setUserPhone}
            onAddressChange={setUserAddress}
            onProblemChange={setUserProblem}
            onUrgencyChange={setUrgency}
            onBack={() => setStep(1)}
            onGenerate={handleGenerateLetter}
          />
        )}

        {step === 3 && (
          <GeneratedLetterStep
            loading={loading}
            letterText={letterText}
            lang={lang}
            t={t}
            onLetterChange={setLetterText}
            onBack={() => setStep(2)}
            onRegenerate={handleGenerateLetter}
            onProceed={() => setStep(4)}
          />
        )}

        {step === 4 && (
          <ShareExportStep
            selectedDept={selectedDept}
            userName={userName}
            letterText={letterText}
            lang={lang}
            t={t}
            onBack={() => setStep(3)}
            onReset={handleReset}
          />
        )}
      </main>

      {/* Sticky Global Disclaimer Footer */}
      <footer className="no-print bg-slate-900 text-slate-300 border-t border-slate-800 py-6 px-4 mt-12">
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
            <ShieldCheck className="w-4 h-4" />
            <span>{t.disclaimerTitle}</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">{DISCLAIMER[lang]}</p>
          <div className="pt-2 border-t border-slate-800 text-center text-[11px] text-slate-500">
            &copy; 2026 Delhi NCR Citizen Grievance Assistance Portal. Free Independent Tool.
          </div>
        </div>
      </footer>

      <PrintableLetter letterText={letterText} lang={lang} />
    </div>
  );
}
