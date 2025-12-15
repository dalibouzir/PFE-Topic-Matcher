import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { extractPdfText } from '../../../lib/pdf';
import { PREFILL_SYSTEM_PROMPT, buildPrefillPrompt } from '../../../lib/prompts';
import type { PrefillResponse } from '../../../types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024; // 12MB

function badRequest(message: string) {
  return NextResponse.json({ message }, { status: 400 });
}

export async function POST(req: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ message: 'OPENAI_API_KEY is missing on the server.' }, { status: 500 });
  }

  console.info('[prefill] request start', { url: req.url, method: req.method });

  const formData = await req.formData();
  const cvFile = formData.get('cv') as File | null;
  if (!cvFile) {
    return badRequest('CV PDF requis pour le pré-remplissage.');
  }

  if (cvFile.type && cvFile.type !== 'application/pdf' && !cvFile.name.toLowerCase().endsWith('.pdf')) {
    return badRequest('Le CV doit être un PDF.');
  }
  if (cvFile.size > MAX_FILE_SIZE_BYTES) {
    return badRequest('CV trop volumineux (max 12MB).');
  }

  try {
    const cvBuffer = Buffer.from(await cvFile.arrayBuffer());
    const cvText = await extractPdfText(cvBuffer);

    console.info('Prefill PDF length', { cvChars: cvText.length });

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: PREFILL_SYSTEM_PROMPT },
        { role: 'user', content: buildPrefillPrompt(cvText) }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 500,
    });

    const outputText = response.choices[0]?.message?.content;
    if (!outputText) {
      return NextResponse.json({ message: 'Réponse AI introuvable.' }, { status: 500 });
    }

    const parsed = JSON.parse(outputText) as PrefillResponse;
    console.info('[prefill] success', { fields: Object.keys(parsed || {}) });
    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Prefill error', error);
    const message = error instanceof Error ? error.message : 'Erreur lors du pré-remplissage.';
    const status = message.includes('PDF') ? 400 : 500;
    return NextResponse.json({ message }, { status });
  }
}
