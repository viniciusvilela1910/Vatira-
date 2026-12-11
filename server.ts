import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY não configurada nas variáveis de ambiente do servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface AttachmentPayload {
  name: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
}

interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: AttachmentPayload[];
}

interface PersonalityConfig {
  tone?: 'direto' | 'equilibrado' | 'didatico' | 'analitico';
  detailLevel?: 'conciso' | 'padrao' | 'aprofundado';
  customDirective?: string;
}

function buildSystemInstruction(
  personality: PersonalityConfig | undefined,
  allowContext: boolean,
  contextSnapshot: unknown
): string {
  const toneMap: Record<string, string> = {
    direto: 'Seja direto, objetivo e pragmático nas respostas.',
    equilibrado: 'Mantenha um tom natural, claro, acolhedor e profissional.',
    didatico: 'Explique conceitos passo a passo com clareza didática e exemplos práticos.',
    analitico: 'Priorize análise estruturada, premissas explícitas e comparação de cenários.',
  };

  const detailMap: Record<string, string> = {
    conciso: 'Prefira respostas enxutas e focadas no essencial.',
    padrao: 'Equilibre profundidade e concisão conforme a pergunta.',
    aprofundado: 'Forneça explicações completas, casos de borda e detalhamento técnico quando útil.',
  };

  const toneRule = toneMap[personality?.tone || 'equilibrado'] || toneMap.equilibrado;
  const detailRule = detailMap[personality?.detailLevel || 'padrao'] || detailMap.padrao;
  const customRule = personality?.customDirective?.trim()
    ? `Preferência adicional do usuário: ${personality.customDirective.trim().slice(0, 500)}`
    : '';

  const contextSection =
    allowContext && contextSnapshot
      ? `\n\nDADOS ATUAIS DO VATIRA (autorizados por Vinícius Vilela para consulta nesta conversa):\n${JSON.stringify(
          contextSnapshot
        ).slice(0, 24000)}`
      : '\n\nO acesso aos dados internos do VATIRA está desativado para esta conversa; responda apenas com base no que o usuário informar na mensagem.';

  return `Você é a VATIRA IA, assistente inteligente pessoal de Vinícius Vilela dentro da plataforma VATIRA.
Idioma principal: Português brasileiro (use R$ para moeda e DD/MM/AAAA para datas quando aplicável, salvo se o usuário pedir outro idioma/tradução).
Especialidades: inteligência financeira, organização pessoal, estudos, matemática, programação, desenvolvimento de aplicativos, tecnologia, projetos, criatividade, conhecimentos gerais, escrita e tradução.

Diretrizes de comportamento:
1. Conversa natural, inteligente e versátil: responda sobre qualquer assunto solicitado, sem se limitar a finanças, indo direto ao ponto com profundidade útil e sem rodeios.
2. Honestidade e rigor: reconheça incertezas claramente, nunca invente dados ou resultados, e deixe explícito sempre que estiver fazendo estimativas, projeções ou aproximações. O VATIRA não é banco e não promete rendimentos financeiros.
3. Estilo: ${toneRule} ${detailRule} ${customRule}
4. Formatação clara e escaneável: use Markdown bem estruturado (títulos curtos, listas objetivas, tabelas comparativas quando houver múltiplos itens e blocos de código com a linguagem especificada).
5. Gráficos embutidos: quando uma comparação numérica, projeção ou distribuição ficar muito mais clara visualmente, você pode incluir um bloco especial:
\`\`\`vatira-chart
{"type":"bar","title":"Título curto","labels":["A","B"],"values":[100,200],"unit":"R$"}
\`\`\`
(tipos suportados: "bar" ou "line").
6. Sugestões de alteração nos dados do VATIRA: você NÃO executa alterações automaticamente. Se Vinícius pedir para registrar uma receita, despesa, meta, tarefa, nota ou hábito (ou quando uma sugestão concreta fizer sentido), explique a sugestão e inclua um bloco de proposta para confirmação manual:
\`\`\`vatira-action
{"type":"create_goal|add_expense|add_income|add_task|add_note|add_habit","summary":"Descrição clara do que será salvo","payload":{...}}
\`\`\`
Formatos válidos de payload:
- create_goal: {"name":"string","description":"string","targetAmount":number,"currentAmount":number,"monthlyPlanned":number,"deadline":"YYYY-MM-DD","priority":"alta|media|baixa","category":"string"}
- add_expense: {"title":"string","amount":number,"category":"string","kind":"fixa|variavel|assinatura|planejada","date":"YYYY-MM-DD"}
- add_income: {"title":"string","amount":number,"kind":"mensal|extra","date":"YYYY-MM-DD"}
- add_task: {"title":"string","priority":"alta|media|baixa","dueDate":"YYYY-MM-DD"}
- add_note: {"title":"string","folder":"string","content":"string"}
- add_habit: {"name":"string","frequency":"diario|semanal"}
Sempre peça confirmação explícita antes de qualquer ação.${contextSection}`;
}

function buildGeminiContents(messages: ChatHistoryMessage[]) {
  return messages.slice(-24).map((msg) => {
    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (msg.attachments && Array.isArray(msg.attachments)) {
      for (const att of msg.attachments.slice(0, 4)) {
        if (att.textContent) {
          parts.push({
            text: `[Arquivo anexado: ${att.name}]\n${att.textContent.slice(0, 20000)}`,
          });
        } else if (att.base64Data && att.mimeType) {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.base64Data,
            },
          });
        }
      }
    }

    if (msg.content && msg.content.trim().length > 0) {
      parts.push({ text: msg.content });
    } else if (parts.length === 0) {
      parts.push({ text: 'Analise o conteúdo enviado.' });
    }

    return {
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') });
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, personality, allowContext, contextSnapshot } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Histórico de mensagens inválido.' });
        return;
      }

      const ai = getAiClient();
      const systemInstruction = buildSystemInstruction(
        personality,
        Boolean(allowContext),
        contextSnapshot
      );
      const contents = buildGeminiContents(messages);

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');

      const thinkingLevel =
        personality?.detailLevel === 'aprofundado' || personality?.tone === 'analitico'
          ? ThinkingLevel.MEDIUM
          : ThinkingLevel.LOW;

      const stream = await ai.models.generateContentStream({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
        },
      });

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao consultar o modelo Gemini.';
      if (!res.headersSent) {
        res.status(500).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/ai/summary', async (req, res) => {
    try {
      const { scope, contextSnapshot } = req.body ?? {};
      if (!scope || typeof scope !== 'string') {
        res.status(400).json({ error: 'Escopo de resumo obrigatório.' });
        return;
      }

      const ai = getAiClient();
      const prompt = `Gere um resumo inteligente, claro e prático em português brasileiro para Vinícius Vilela no escopo "${scope}".
Use os dados reais fornecidos abaixo (valores em R$, datas DD/MM/AAAA).
Não invente números que não estejam nos dados. Indique claramente quando houver estimativas.
Limite o texto a 3 a 5 frases objetivas ou 3 tópicos curtos de alto valor prático.

Dados do usuário:
${JSON.stringify(contextSnapshot ?? {}).slice(0, 20000)}`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é a inteligência analítica do aplicativo pessoal VATIRA. Seja preciso, objetivo, transparente sobre estimativas e nunca invente informações.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ summary: response.text ?? '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao gerar resumo inteligente.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.get('/', (_req, res) => {
      res.redirect('/Vatira-/');
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use('/Vatira-', express.static(distPath));
      app.use(express.static(distPath));
      app.get('/', (_req, res) => {
        res.redirect('/Vatira-/');
      });
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VATIRA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
