import OpenAI from 'openai';

// Never log raw PDF contents; only lengths for observability.
export async function extractPdfText(buffer: Buffer): Promise<string> {
  console.log(`[PDF] Attempting to extract text from ${buffer.length} byte PDF`);
  
  // Use OpenAI Assistants API to extract PDF text
  if (process.env.OPENAI_API_KEY) {
    try {
      console.log('[PDF] Using OpenAI Assistants API to extract PDF text...');
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      
      // Create a File object from the buffer
      const file = new File([buffer], 'document.pdf', { type: 'application/pdf' });
      
      // Upload the file
      const uploadedFile = await client.files.create({
        file: file,
        purpose: 'assistants',
      });
      
      // Create an assistant with file search
      const assistant = await client.beta.assistants.create({
        model: 'gpt-4o-mini',
        instructions: 'You extract text from PDF files. Return only the extracted text content without any additional commentary.',
        tools: [{ type: 'file_search' }],
      });
      
      // Create a thread with the file
      const thread = await client.beta.threads.create({
        messages: [
          {
            role: 'user',
            content: 'Extract all text content from the attached PDF file.',
            attachments: [
              {
                file_id: uploadedFile.id,
                tools: [{ type: 'file_search' }],
              },
            ],
          },
        ],
      });
      
      // Run the assistant
      const run = await client.beta.threads.runs.createAndPoll(thread.id, {
        assistant_id: assistant.id,
      });
      
      // Get the response
      if (run.status === 'completed') {
        const messages = await client.beta.threads.messages.list(thread.id);
        const assistantMessage = messages.data.find((msg) => msg.role === 'assistant');
        
        if (assistantMessage && assistantMessage.content[0]?.type === 'text') {
          const extractedText = assistantMessage.content[0].text.value;
          
          // Cleanup
          await client.files.del(uploadedFile.id).catch(() => {});
          await client.beta.assistants.del(assistant.id).catch(() => {});
          
          if (extractedText.trim().length > 0) {
            console.log(`[PDF] Successfully extracted ${extractedText.length} characters using OpenAI`);
            return extractedText;
          }
        }
      }
      
      // Cleanup on failure
      await client.files.del(uploadedFile.id).catch(() => {});
      await client.beta.assistants.del(assistant.id).catch(() => {});
      
    } catch (err) {
      console.warn('[PDF] OpenAI extraction failed, trying fallback methods:', err instanceof Error ? err.message : err);
    }
  }
  
  // Fallback to pdf-parse
  try {
    console.log('[PDF] Trying pdf-parse extraction...');
    const pdfParse = (await import('pdf-parse')).default;
    
    let result;
    try {
      result = await pdfParse(buffer);
    } catch (innerErr) {
      if (innerErr instanceof Error && innerErr.message.includes('test/data')) {
        console.log('[PDF] Working around pdf-parse test file bug...');
        result = await pdfParse(buffer, { version: 'v2.0.550' });
      } else {
        throw innerErr;
      }
    }
    
    if (result && result.text && result.text.trim().length > 0) {
      console.log(`[PDF] Successfully extracted ${result.text.length} characters using pdf-parse`);
      return result.text;
    }
  } catch (err) {
    console.warn('[PDF] pdf-parse failed:', err instanceof Error ? err.message : err);
  }

  // Final fallback to pdfjs-dist  
  try {
    console.log('[PDF] Trying pdfjs-dist extraction...');
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    
    pdfjsLib.GlobalWorkerOptions.workerSrc = '';
    
    const loadingTask = pdfjsLib.getDocument({ 
      data: new Uint8Array(buffer),
      useSystemFonts: false,
      verbosity: 0,
    });
    
    const pdf = await loadingTask.promise;
    let text = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ('str' in item ? (item as { str?: string }).str || '' : ''))
        .join(' ');
      text += pageText + '\n';
    }

    if (text.trim().length > 0) {
      console.log(`[PDF] Successfully extracted ${text.length} characters using pdfjs-dist`);
      return text;
    }
  } catch (err) {
    console.warn('[PDF] pdfjs-dist also failed:', err instanceof Error ? err.message : err);
  }

  console.error('[PDF] All extraction methods failed');
  throw new Error('Unable to extract text from PDF. Please upload a text-based PDF.');
}
