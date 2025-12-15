import { NextRequest, NextResponse } from 'next/server';
import { extractPdfText } from '../../../lib/pdf';

export async function POST(req: NextRequest) {
  console.log('Prefill2 route called!');
  
  const formData = await req.formData();
  const cvFile = formData.get('cv') as File | null;
  
  if (!cvFile) {
    return NextResponse.json({ message: 'CV required' }, { status: 400 });
  }
  
  // Test PDF extraction
  const cvBuffer = Buffer.from(await cvFile.arrayBuffer());
  const cvText = await extractPdfText(cvBuffer);
  
  return NextResponse.json({ message: 'Prefill2 works with PDF!', textLength: cvText.length });
}
