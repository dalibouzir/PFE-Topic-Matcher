import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { extractPdfText } from '../../../lib/pdf';
import { SYSTEM_PROMPT, buildUserPrompt } from '../../../lib/prompts';
import type { AnalyzeForm, AnalyzeResponsePayload } from '../../../types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024; // 12MB
const USE_MOCK = process.env.MOCK_OPENAI === 'true';

function badRequest(message: string) {
  return NextResponse.json({ message }, { status: 400 });
}

export async function POST(req: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ message: 'OPENAI_API_KEY is missing on the server.' }, { status: 500 });
  }

  console.info('[analyze] request start', {
    url: req.url,
    method: req.method,
    mock: USE_MOCK,
    hasKey: Boolean(process.env.OPENAI_API_KEY)
  });

  const formData = await req.formData();
  const fullName = (formData.get('fullName') as string | null)?.trim();
  const phone = (formData.get('phone') as string | null)?.trim();
  const email = (formData.get('email') as string | null)?.trim();
  const portfolio = (formData.get('portfolio') as string | null)?.trim();
  const linkedin = (formData.get('linkedin') as string | null)?.trim();

  if (!fullName || !phone || !email || !portfolio) {
    return badRequest('Please fill in all required fields.');
  }

  const cvFile = formData.get('cv') as File | null;
  const pfeFile = formData.get('pfe') as File | null;

  console.info('[analyze] files received', {
    hasCv: Boolean(cvFile),
    hasPfe: Boolean(pfeFile),
    cvSize: cvFile?.size,
    pfeSize: pfeFile?.size
  });

  if (!cvFile || !pfeFile) {
    return badRequest('Both CV and PFE Book PDFs are required.');
  }

  const files: { file: File; label: string }[] = [
    { file: cvFile, label: 'CV' },
    { file: pfeFile, label: 'PFE Book' }
  ];

  for (const { file, label } of files) {
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return badRequest(`${label} must be a PDF file.`);
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return badRequest(`${label} is too large. Please keep each file under 12MB.`);
    }
  }

  try {
    const cvBuffer = Buffer.from(await cvFile.arrayBuffer());
    const pfeBuffer = Buffer.from(await pfeFile.arrayBuffer());

    const [cvText, pfeText] = await Promise.all([
      extractPdfText(cvBuffer),
      extractPdfText(pfeBuffer)
    ]);

    console.info('Parsed PDF lengths', {
      cvChars: cvText.length,
      pfeChars: pfeText.length
    });

    const form: AnalyzeForm = { fullName, phone, email, portfolio, linkedin: linkedin || undefined };
    const userPrompt = buildUserPrompt({ form, cvText, pfeText });

    if (USE_MOCK) {
      const mock: AnalyzeResponsePayload = {
        recipientEmail: 'apply@example.com',
        top3: [
          {
            rank: 1,
            title: 'Prototype d’application web PFE',
            track: 'Full-stack',
            duration: '4-6 mois',
            location: 'Remote',
            score: 8.5,
            whyFit: [
              'Expérience démontrée en React/Next',
              'Portfolio actif',
              'Compétences back-end adaptées'
            ],
            risks: ['Adapter la roadmap aux attentes de l’entreprise'],
            pitchAngle: 'Positionnez-vous comme moteur du prototype en montrant vos précédents livrables.'
          }
        ],
        email: {
          subject: 'Candidature PFE – Alignée avec vos sujets prioritaires',
          body:
            'Bonjour,\n\nJe vous partage ma candidature PFE. Mon profil correspond aux sujets listés (voir détails ci-dessous). Je reste disponible pour un échange et joindrai mon CV dans Gmail.\n\nCordialement,\n' +
            form.fullName
        }
      };
      return NextResponse.json(mock);
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.5,
      max_tokens: 1500,
    });

    const outputText = response.choices[0]?.message?.content;
    if (!outputText) {
      return NextResponse.json({ message: 'Failed to parse AI response.' }, { status: 500 });
    }

    const parsed = JSON.parse(outputText) as AnalyzeResponsePayload;
    parsed.top3 = (parsed.top3 || []).slice(0, 3);

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Analyze error', error);
    const message =
      error instanceof Error ? error.message : 'Something went wrong while analyzing the documents.';
    const status = message.includes('PDF') || message.includes('PDFs') ? 400 : 500;
    return NextResponse.json({ message }, { status });
  }
}
