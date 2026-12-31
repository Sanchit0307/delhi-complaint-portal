interface PrintableLetterProps {
  letterText: string;
  lang: "en" | "hi";
}

export function PrintableLetter({ letterText, lang }: PrintableLetterProps) {
  const printableParagraphs = letterText
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (printableParagraphs.length === 0) {
    return null;
  }

  return (
    <article
      id="printable-letter"
      className="printable-letter"
      lang={lang}
      aria-hidden="true"
    >
      <div className="printable-letter-body">
        {printableParagraphs.map((paragraph, index) => (
          <p key={index} className="printable-letter-paragraph">
            {paragraph}
          </p>
        ))}
      </div>
      <footer className="printable-letter-footer">
        {lang === "hi"
          ? "दिल्ली एनसीआर नागरिक शिकायत सहायता पोर्टल — स्वतंत्र नागरिक सुविधा टूल"
          : "Delhi NCR Citizen Grievance Assistance Portal — Independent Citizen Utility"}
      </footer>
    </article>
  );
}
