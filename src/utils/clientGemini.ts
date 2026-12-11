import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { AiPersonality } from '../types/vatira';

const OPTIONAL_KEY_STORAGE = 'vatira_optional_gemini_key_v1';

export function getOptionalGeminiKey(): string {
  try {
    return localStorage.getItem(OPTIONAL_KEY_STORAGE)?.trim() || '';
  } catch {
    return '';
  }
}

export function saveOptionalGeminiKey(key: string): void {
  try {
    const clean = key.trim();
    if (clean) {
      localStorage.setItem(OPTIONAL_KEY_STORAGE, clean);
    } else {
      localStorage.removeItem(OPTIONAL_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

interface ClientHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: Array<{
    name: string;
    mimeType: string;
    base64Data?: string;
    textContent?: string;
  }>;
}

export async function streamWithOptionalGeminiKey(params: {
  apiKey: string;
  messages: ClientHistoryMessage[];
  personality: AiPersonality;
  allowContext: boolean;
  contextSnapshot: unknown;
  signal: AbortSignal;
  onChunk: (accumulated: string) => void;
}): Promise<string> {
  const { apiKey, messages, personality, allowContext, contextSnapshot, signal, onChunk } = params;

  const ai = new GoogleGenAI({ apiKey });
  const thinkingLevel =
    personality.detailLevel === 'aprofundado' || personality.tone === 'analitico'
      ? ThinkingLevel.MEDIUM
      : ThinkingLevel.LOW;

  const contextSection =
    allowContext && contextSnapshot
      ? `\n\nDADOS ATUAIS DO VATIRA:\n${JSON.stringify(contextSnapshot).slice(0, 20000)}`
      : '';

  const systemInstruction = `Você é a VATIRA IA, assistente pessoal de Vinícius Vilela no aplicativo VATIRA.
Idioma: Português brasileiro (R$, DD/MM/AAAA). Tom: ${personality.tone}. Detalhe: ${personality.detailLevel}. ${personality.customDirective || ''}
Seja prático, exato nos cálculos, honesto sobre estimativas e nunca prometa rendimentos financeiros.${contextSection}`;

  const contents = messages.slice(-20).map((msg) => {
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (msg.attachments) {
      for (const att of msg.attachments.slice(0, 4)) {
        if (att.textContent) {
          parts.push({ text: `[Arquivo: ${att.name}]\n${att.textContent.slice(0, 15000)}` });
        } else if (att.base64Data && att.mimeType) {
          parts.push({ inlineData: { mimeType: att.mimeType, data: att.base64Data } });
        }
      }
    }
    parts.push({ text: msg.content || 'Analise o conteúdo.' });
    return {
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });

  const stream = await ai.models.generateContentStream({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel },
    },
  });

  let accumulated = '';
  for await (const chunk of stream) {
    if (signal.aborted) break;
    const text = chunk.text;
    if (text) {
      accumulated += text;
      onChunk(accumulated);
    }
  }
  return accumulated;
}

export async function generateSummaryWithOptionalKey(
  apiKey: string,
  scope: string,
  contextSnapshot: unknown
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Gere um resumo prático em português brasileiro (3 a 5 frases) para Vinícius Vilela sobre "${scope}". Dados: ${JSON.stringify(contextSnapshot ?? {}).slice(0, 16000)}`,
    config: {
      systemInstruction:
        'Você é a VATIRA IA. Seja preciso, objetivo, transparente sobre estimativas e nunca invente dados.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });
  return response.text ?? '';
}
