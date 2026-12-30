import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';

// Title Case Helper Function
function toTitleCase(str: string): string {
  if (!str) return str;
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Fallback letter generator when AI model service is unavailable or key is missing
function generateFallbackLetter(data: {
  department: string;
  name: string;
  phone?: string;
  address: string;
  problem: string;
  urgency?: string;
  lang?: string;
}): string {
  const isHi = data.lang === 'hi';
  const deptName = (data.department || 'GOVERNMENT').toUpperCase();
  const formattedName = toTitleCase(data.name ? data.name.trim() : 'Citizen');
  const formattedAddress = toTitleCase(data.address ? data.address.trim() : 'Delhi NCR');
  const urgencyStr = data.urgency || 'Normal';
  const todayStr = new Date().toLocaleDateString(isHi ? 'hi-IN' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  if (isHi) {
    return `PUBLIC GRIEVANCE REPRESENTATION NOTICE
राष्ट्रीय राजधानी क्षेत्र दिल्ली सरकार (GNCTD) शिकायत प्रारूप
संदर्भ संख्या: DEL-2026-${deptName}-08921
दिनांक: ${todayStr}

सेवा में,
मुख्य कार्यकारी अधिकारी / संबंधित सक्षम अधिकारी,
${data.department} विभाग,
राष्ट्रीय राजधानी क्षेत्र दिल्ली (GNCTD)।

विषय: ${formattedAddress} क्षेत्र में नागरिक समस्या एवं जनहित शिकायत के शीघ्र समाधान हेतु औपचारिक आवेदन पत्र।

महोदय / महोदया,

सप्रमाण निवेदन है कि मैं, ${formattedName}, दिल्ली के ${formattedAddress} का निवासी हूँ। मैं इस पत्र के माध्यम से आपके सम्मानित विभाग का ध्यान हमारे क्षेत्र में व्याप्त निम्नलिखित गंभीर नागरिक समस्या की ओर आकृष्ट कराना चाहता हूँ:

"${data.problem ? data.problem.trim() : ''}"

उक्त समस्या के कारण स्थानीय निवासियों, महिलाओं, बच्चों एवं वरिष्ठ नागरिकों को अत्यधिक असुविधा एवं स्वास्थ्य व सुरक्षा संबंधी जोखिमों का सामना करना पड़ रहा है। बार-बार ध्यान आकर्षित करने के बावजूद स्थिति में अपेक्षित सुधार नहीं हो पाया है।

दिल्ली सरकार के नागरिक सेवा गारंटी अधिनियम एवं सार्वजनिक शिकायत निवारण दिशानिर्देशों के तहत आम नागरिकों को स्वच्छ एवं सुरक्षित वातावरण प्राप्त करने का अधिकार प्राप्त है। प्राथमिकता स्तर (${urgencyStr}) को ध्यान में रखते हुए, आपसे विनम्र अनुरोध है कि:

1. संबंधित कनिष्ठ अभियंता / निरीक्षक टीम को तुरंत स्थल निरीक्षण (Site Inspection) हेतु निर्देशित करें।
2. इस समस्या के स्थायी समाधान हेतु आवश्यक मरम्मत / कार्रवाई अविलंब प्रारंभ की जाए।
3. कृत कार्रवाई की सूचना शिकायतकर्ता को दी जाए।

आपकी शीघ्र एवं सकारात्मक कार्रवाई हेतु हम सदैव आभारी रहेंगे।

भवदीय,

${formattedName}
(दिल्ली एनसीआर के निवासी एवं नागरिक)
पता: ${formattedAddress}
संपर्क: ${data.phone || 'उपलब्ध नहीं'}`;
  } else {
    return `PUBLIC GRIEVANCE REPRESENTATION NOTICE
Government of National Capital Territory of Delhi (GNCTD) Grievance Format
Ref Code: DEL-2026-${deptName}-08921
Date: ${todayStr}

TO,
The Executive Engineer / Competent Authority,
${data.department} Department,
Government of NCT of Delhi, New Delhi.

SUBJECT: Formal Representation regarding Urgent Civic Grievance at ${formattedAddress}.

Respected Sir / Madam,

I am writing this formal representation to bring to your immediate attention a persistent civic issue impacting the residents of ${formattedAddress}.

DETAILS OF GRIEVANCE:
"${data.problem ? data.problem.trim() : ''}"

IMPACT ON RESIDENTS:
Due to the unaddressed state of this problem, local residents, commuters, and senior citizens are subjected to severe inconvenience and potential safety hazards on a daily basis. Despite previous verbal representations, the issue remains unresolved.

REQUEST FOR RECTIFICATION:
In accordance with the Public Grievance Redressal Mechanism and Delhi Citizen Charter guidelines, I respectfully request your office to:
1. Depute a field officer or technical team for an immediate on-site inspection.
2. Initiate prompt corrective measures to resolve the issue permanently within standard resolution timelines.
3. Provide an official acknowledgement and progress status to the complainant.

Considering the urgency level assigned to this matter (${urgencyStr}), we anticipate swift and conclusive action from your esteemed department.

Thanking You.

Yours Sincerely,

${formattedName}
(Resident & Citizen of Delhi NCR)
Address: ${formattedAddress}
Contact: ${data.phone || 'N/A'}`;
  }
}

// Model sequence to try in order of priority when experiencing high demand / availability errors
const CANDIDATE_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
];

export async function POST(req: Request) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    );
  }

  const { department, name, phone, address, problem, urgency, lang } = body;

  if (!department || !name || !address || !problem) {
    return NextResponse.json(
      { error: 'Missing required fields: department, name, address, problem' },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const formattedName = toTitleCase(name.trim());
      const formattedAddress = toTitleCase(address.trim());

      const systemInstruction = `You are an expert civic advocate and legal draftsman for Delhi NCR civic administration grievances.
Your task is to draft a formal, professionally formatted grievance representation letter addressed to the specified department.

STRICT FORMATTING & STYLISTIC RULES:
1. TITLE CASE: Always format citizen names and addresses in proper Title Case (e.g., "Rajesh Sharma", "Pocket B, Mayur Vihar Phase 1, Delhi 110091").
2. FLUENT PROSE: Convert the user's problem description into well-structured, coherent prose paragraphs. DO NOT use bullet points, numbered lists, or raw comma-separated lists.
3. FORMAL LEGAL STRUCTURE:
   - Header title: PUBLIC GRIEVANCE REPRESENTATION NOTICE
   - Organization line: Government of National Capital Territory of Delhi (GNCTD) Grievance Format
   - Reference Code: DEL-2026-${department.toUpperCase()}-XXXXX
   - Date, Addressee salutation, Formal Subject line
   - Detailed body paragraphs explaining the context, exact location, duration, and legal/civic obligation of the agency
   - Formal concluding sign-off: "Yours Sincerely, ${formattedName}" followed by "(Resident & Citizen of Delhi NCR)".
4. STAMP REMOVAL (CRITICAL): DO NOT include any physical rubber stamps, seal circles, or "VERIFIED FORMAL" stamp markers anywhere in the document text.
5. LANGUAGE: Write the letter in ${lang === 'hi' ? 'Hindi (Devanagari script)' : 'Formal English'}.
6. TONE: Highly formal, legal, assertive, and respectful.`;

      const prompt = `Department Concerned: ${department}
Complainant Name: ${formattedName}
Contact Number/Email: ${phone || 'N/A'}
Locality / Full Address: ${formattedAddress}
Urgency Level: ${urgency || 'Normal'}
Problem Context: ${problem}`;

      for (const modelName of CANDIDATE_MODELS) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction: systemInstruction,
              temperature: 0.3,
            },
          });

          const letterText = response.text || '';
          if (letterText.trim()) {
            return NextResponse.json({ letter: letterText, modelUsed: modelName });
          }
        } catch (err: any) {
          console.warn(`Gemini API call failed for model '${modelName}':`, err?.message || err);
          // Try next model in loop
        }
      }
    } catch (err: any) {
      console.warn('Gemini AI initialization failed:', err?.message || err);
    }
  } else {
    console.warn('GEMINI_API_KEY is not defined. Falling back to local smart letter generator.');
  }

  // Smart fallback generator if all AI models fail or API key is unavailable
  const fallbackLetter = generateFallbackLetter({
    department,
    name,
    phone,
    address,
    problem,
    urgency,
    lang,
  });

  return NextResponse.json({ letter: fallbackLetter, isFallback: true });
}

