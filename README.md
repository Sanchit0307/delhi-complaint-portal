# Delhi NCR Complaint Portal

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Gemini](https://img.shields.io/badge/Google_Gemini-AI-4285F4?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Deploy](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)

An independent civic-tech application that helps Delhi NCR residents turn a plain-language civic complaint into a structured grievance representation. Users can review the generated letter, edit it, and share or print it through the available export options.

**Live application:** [Delhi NCR Complaint Portal](https://delhi-complaint-portal-fduhfggb8-sanchit0307s-projects.vercel.app/)  
**Source code:** [Sanchit0307/delhi-complaint-portal](https://github.com/Sanchit0307/delhi-complaint-portal)

---

## The problem

Reporting a civic issue can involve more friction than simply describing what went wrong. Residents may be unsure which department to contact, how to structure a formal representation, or how to communicate the issue clearly.

The portal provides a guided workflow for preparing a grievance letter. It is a drafting assistant; it does not submit complaints to government departments or guarantee an official response.

## Features

- **Four-step complaint workflow:** Select a department, enter complaint details, review the generated letter, then share or export it.
- **AI-assisted drafting:** Uses the Google Gemini API to generate a formal grievance letter from the submitted details.
- **Fallback letter generation:** Provides a locally generated template when Gemini is unavailable or not configured.
- **Department selection:** Includes Municipal Corporation of Delhi (MCD), Delhi Jal Board (DJB), Delhi Police, New Delhi Municipal Council (NDMC), and Public Works Department (PWD).
- **English and Hindi:** The wizard and letter-generation flow support both languages.
- **Editable output:** Review and modify the generated letter before sharing it.
- **Sharing and export:** Copy the letter, open a pre-filled WhatsApp message, open an email draft for the selected department, or use the browser print dialog to save the letter as a PDF.
- **Request validation and rate limiting:** Validates API input with Zod and applies an Upstash Redis sliding-window rate limit to the generation endpoint.
- **Server-side API integration:** The Gemini API key and Upstash credentials are read on the server and are not intended to be exposed to the browser.

## How it works

1. **Choose a department** that best matches the civic issue.
2. **Enter the complaint details**, including name, address, optional contact number, problem description, urgency, and language.
3. **Generate and review the letter.** The server validates the request and attempts Gemini generation. If the AI service is unavailable, the server can return a fallback letter.
4. **Share or export.** Copy the text, open WhatsApp, create an email draft, or print/save the letter as a PDF.

The application does not maintain a complaint-submission database. The generated letter is prepared for the user to review and send through their chosen channel.

## Technology stack

| Area | Technology | Role |
|---|---|---|
| Framework | Next.js 16 (App Router) | Application structure and server API route |
| UI | React 19 | Interactive, multi-step complaint wizard |
| Language | TypeScript 5 | Typed application and API code |
| Styling | Tailwind CSS 3.4 | Responsive interface styling |
| AI | Google Gen AI SDK (`@google/genai`) | Gemini-powered letter generation |
| Validation | Zod 4 | Server-side request validation |
| Rate limiting | Upstash Redis + `@upstash/ratelimit` | Distributed request limiting |
| Icons | Lucide React | Interface icons |
| Deployment | Vercel | Hosting and serverless deployment |

## Architecture overview

```text
app/
├── api/
│   └── generate-letter/
│       └── route.ts          # Request handling, validation, AI orchestration
├── layout.tsx                # Root layout and font configuration
├── page.tsx                  # Main wizard and shared UI state
└── globals.css               # Global styles and print styles

components/
├── printable-letter.tsx      # Printable letter view
└── wizard/
    ├── department-step.tsx
    ├── details-step.tsx
    ├── generated-letter-step.tsx
    ├── progress-indicator.tsx
    ├── share-export-step.tsx
    └── wizard-header.tsx

lib/
├── ai/
│   ├── fallback-letter.ts    # English/Hindi fallback templates
│   └── gemini.ts             # Gemini client, prompt and error handling
├── validation/
│   └── complaint-schema.ts   # Zod request schema
├── constants.ts              # Departments, disclaimers and translations
└── rate-limit.ts              # Upstash rate limiter and client IP handling
```

### API endpoint

`POST /api/generate-letter`

The route applies rate limiting, enforces a request-body size limit, validates the submitted payload, and then attempts AI generation. It returns a generated or fallback letter when processing succeeds, and appropriate error responses for invalid, oversized, rate-limited, or unavailable requests.

## Run locally

### Prerequisites

- Node.js (use a current supported LTS release)
- npm
- A Google Gemini API key
- Upstash Redis REST credentials

### 1. Clone the repository

```bash
git clone https://github.com/Sanchit0307/delhi-complaint-portal.git
cd delhi-complaint-portal
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token
```

You can obtain a Gemini API key from [Google AI Studio](https://aistudio.google.com/) and create a Redis database in [Upstash](https://upstash.com/).

Keep these values private. Do not commit `.env.local`, API keys, or tokens to Git.

The generation endpoint currently fails closed when the Upstash credentials are missing or the rate-limit service cannot be reached. Configure the Redis variables to use the endpoint locally.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server after building |
| `npm run lint` | Runs the repository's configured lint script |

## Configuration for deployment

Set the same three environment variables in your Vercel project settings:

- `GEMINI_API_KEY`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Redeploy after changing environment variables. Never use a `NEXT_PUBLIC_` prefix for these server-side secrets.

## Privacy, limitations and disclaimer

- The portal is an independent project and is **not affiliated with, endorsed by, or operated by** the Government of NCT of Delhi, MCD, DJB, Delhi Police, NDMC, PWD, or any other government agency.
- It drafts a letter; it does not file, register, track, or guarantee resolution of a government complaint.
- Users should verify the selected department, contact details, facts, and final letter before sending it.
- The application code does not implement a complaint database. Information entered into the form is sent to the application's generation endpoint to prepare the letter. Avoid entering sensitive information that is not necessary for the complaint.
- AI-generated text may contain errors. Review and correct it before relying on or submitting it.
- Department contact details and grievance procedures can change. Verify them through the relevant department's official channels.

## Contributing

Contributions, bug reports, and suggestions are welcome. For substantial changes, please open an issue first to discuss the proposed improvement.

1. Fork the repository.
2. Create a feature branch.
3. Make a focused change.
4. Run the relevant checks, including `npm run build`.
5. Open a pull request describing the change and how it was tested.

## License

No license is currently specified in this repository. Unless a license is added, the code is not explicitly granted for reuse, modification, or redistribution.

---

Built as an independent civic-tech project for making formal grievance drafting more accessible to Delhi NCR residents.
