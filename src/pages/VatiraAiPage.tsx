import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  AudioLines,
  Check,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  Mic,
  MicOff,
  MoreVertical,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Sliders,
  Square,
  SquarePen,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { useVatira } from '../context/VatiraContext';
import type {
  AiAttachment,
  AiConversation,
  AiMessage,
  AiPendingAction,
  AiPersonality,
} from '../types/vatira';
import { checkServerHasGeminiKey } from '../utils/aiRouter';
import {
  getOptionalGeminiKey,
  saveOptionalGeminiKey,
  streamWithOptionalGeminiKey,
} from '../utils/clientGemini';
import { generateLocalAiReply } from '../utils/localAiEngine';
import { formatDateTimeBR, uid } from '../utils/formatters';

function parsePendingActions(text: string): AiPendingAction[] {
  const actions: AiPendingAction[] = [];
  const regex = /```vatira-action\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim()) as {
        type?: AiPendingAction['type'];
        summary?: string;
        payload?: Record<string, unknown>;
      };
      if (parsed.type && parsed.summary && parsed.payload) {
        actions.push({
          id: uid('act'),
          type: parsed.type,
          summary: parsed.summary,
          payload: parsed.payload,
          status: 'pendente',
        });
      }
    } catch {
      // ignora bloco malformado
    }
  }
  return actions;
}

export const VatiraAiPage: React.FC = () => {
  const {
    state,
    navigate,
    updateState,
    executeAiAction,
    rejectAiAction,
    computedFinance,
  } = useVatira();

  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFavorites, setFilterFavorites] = useState(false);
  const [attachments, setAttachments] = useState<AiAttachment[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState<{ convId: string; msgId: string; text: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [topMenuOpen, setTopMenuOpen] = useState(false);
  const [showPersonality, setShowPersonality] = useState(false);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [msgMenuId, setMsgMenuId] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const [listening, setListening] = useState(false);
  const [voiceAutoRead, setVoiceAutoRead] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [optionalApiKey, setOptionalApiKey] = useState(() => getOptionalGeminiKey());
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getOptionalGeminiKey());
  const [showApiKeyValue, setShowApiKeyValue] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const activeConv = useMemo(() => {
    return (
      state.conversations.find((c) => c.id === state.activeConversationId) ??
      state.conversations[0]
    );
  }, [state.conversations, state.activeConversationId]);

  const filteredConversations = useMemo(() => {
    return state.conversations.filter((c) => {
      if (filterFavorites && !c.favorite) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
      );
    });
  }, [state.conversations, searchQuery, filterFavorites]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, streamingText?.text]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  const createNewConversation = () => {
    const newConv: AiConversation = {
      id: uid('conv'),
      title: 'Nova conversa',
      favorite: false,
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    updateState((prev) => ({
      ...prev,
      conversations: [newConv, ...prev.conversations],
      activeConversationId: newConv.id,
    }));
    setMobileHistoryOpen(false);
    setTopMenuOpen(false);
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4);
    const loaded: AiAttachment[] = [];

    for (const file of files) {
      const isImage = file.type.startsWith('image/');
      const isText =
        file.type.startsWith('text/') ||
        /\.(txt|md|csv|json|ts|tsx|js|py|html|css)$/i.test(file.name);

      if (isText) {
        const textContent = await file.text();
        loaded.push({
          id: uid('att'),
          name: file.name,
          mimeType: file.type || 'text/plain',
          textContent: textContent.slice(0, 25000),
        });
      } else {
        const base64Data = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = String(reader.result || '');
            resolve(res.split(',')[1] || '');
          };
          reader.readAsDataURL(file);
        });
        loaded.push({
          id: uid('att'),
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64Data,
          previewUrl: isImage ? URL.createObjectURL(file) : undefined,
        });
      }
    }
    setAttachments((prev) => [...prev, ...loaded].slice(0, 4));
    setPlusMenuOpen(false);
    e.target.value = '';
  };

  const toggleVoiceInput = (enableAutoRead = false) => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setErrorMsg('Reconhecimento de voz não disponível neste navegador.');
      return;
    }

    if (enableAutoRead) {
      setVoiceAutoRead(true);
    }

    const rec = new Rec();
    rec.lang = 'pt-BR';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        if (enableAutoRead) {
          void sendMessage(transcript);
        } else {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const speakText = (text: string, msgId?: string) => {
    if (!('speechSynthesis' in window)) return;
    if (msgId && speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const clean = text
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[#*_`]/g, '')
      .slice(0, 1400);
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'pt-BR';
    utter.onend = () => setSpeakingMsgId(null);
    utter.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId ?? null);
    window.speechSynthesis.speak(utter);
  };

  const handleCopyMessage = (msg: AiMessage) => {
    navigator.clipboard?.writeText(msg.content);
    setCopiedMsgId(msg.id);
    setTimeout(() => {
      setCopiedMsgId((curr) => (curr === msg.id ? null : curr));
    }, 1800);
  };

  const handleShareMessage = async (msg: AiMessage) => {
    const clean = msg.content.replace(/```vatira-action[\s\S]*?```/g, '').trim();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'VATIRA IA',
          text: clean,
        });
        return;
      } catch {
        // Fallback para cópia
      }
    }
    navigator.clipboard?.writeText(clean);
    setCopiedMsgId(msg.id);
    setTimeout(() => {
      setCopiedMsgId((curr) => (curr === msg.id ? null : curr));
    }, 1800);
  };

  const setMessageFeedback = (msgId: string, feedback: 'up' | 'down') => {
    if (!activeConv) return;
    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== activeConv.id
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id !== msgId
                  ? m
                  : { ...m, feedback: m.feedback === feedback ? undefined : feedback }
              ),
            }
      ),
    }));
  };

  const deleteMessage = (msgId: string) => {
    if (!activeConv) return;
    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== activeConv.id
          ? c
          : { ...c, messages: c.messages.filter((m) => m.id !== msgId) }
      ),
    }));
    setMsgMenuId(null);
  };

  const stopStreaming = () => {
    abortControllerRef.current?.abort();
  };

  const streamAssistantReply = async (
    convId: string,
    historyForRequest: Array<{
      role: 'user' | 'assistant';
      content: string;
      attachments?: Array<{
        name: string;
        mimeType: string;
        base64Data?: string;
        textContent?: string;
      }>;
    }>
  ) => {
    const assistantMsgId = uid('msg');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setStreaming(true);
    setStreamingText({ convId, msgId: assistantMsgId, text: '' });

    let accumulated = '';
    const streamLocalReply = async (fullText: string) => {
      const tokens = fullText.match(/\S+\s*/g) ?? [fullText];
      const step = Math.max(2, Math.ceil(tokens.length / 26));
      for (let i = 0; i < tokens.length; i += step) {
        if (controller.signal.aborted) break;
        accumulated += tokens.slice(i, i + step).join('');
        setStreamingText({ convId, msgId: assistantMsgId, text: accumulated });
        await new Promise((resolve) => setTimeout(resolve, 14));
      }
      if (!controller.signal.aborted && accumulated.length < fullText.length) {
        accumulated = fullText;
        setStreamingText({ convId, msgId: assistantMsgId, text: accumulated });
      }
    };

    const lastUserPrompt =
      [...historyForRequest].reverse().find((m) => m.role === 'user')?.content ?? '';

    try {
      const contextSnapshot = state.settings.aiPersonality.allowDataContext
        ? {
            usuario: state.settings.displayName,
            financeiro: computedFinance,
            metas: state.goals.map((g) => ({
              nome: g.name,
              atual: g.currentAmount,
              alvo: g.targetAmount,
              mensalPlanejado: g.monthlyPlanned,
              prazo: g.deadline,
              status: g.status,
            })),
            despesasRecentes: state.expenses.slice(0, 8),
            tarefasPendentes: state.tasks.filter((t) => !t.completed).slice(0, 8),
            projetos: state.projects.map((p) => ({ nome: p.name, status: p.status })),
          }
        : null;

      // 1. Se o usuário colou uma chave Gemini própria (Opcional), usa diretamente no navegador
      const customKey = optionalApiKey.trim();
      if (customKey) {
        try {
          accumulated = await streamWithOptionalGeminiKey({
            apiKey: customKey,
            messages: historyForRequest,
            personality: state.settings.aiPersonality,
            allowContext: state.settings.aiPersonality.allowDataContext,
            contextSnapshot,
            signal: controller.signal,
            onChunk: (acc) => setStreamingText({ convId, msgId: assistantMsgId, text: acc }),
          });
          if (accumulated.trim()) return;
        } catch {
          if (controller.signal.aborted) return;
          const localFallback = generateLocalAiReply(lastUserPrompt, state, computedFinance);
          await streamLocalReply(
            `> *Não foi possível usar a chave API opcional informada; respondi automaticamente com o motor local do VATIRA.*\n\n${localFallback}`
          );
          return;
        }
      }

      // 2. Se houver servidor Express ativo com GEMINI_API_KEY configurada, usa /api/ai/chat
      const serverReady = await checkServerHasGeminiKey();
      if (serverReady) {
        const response = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: historyForRequest,
            personality: state.settings.aiPersonality,
            allowContext: state.settings.aiPersonality.allowDataContext,
            contextSnapshot,
          }),
        });

        if (response.ok && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const events = buffer.split('\n\n');
            buffer = events.pop() || '';

            for (const ev of events) {
              const line = ev.trim();
              if (!line.startsWith('data:')) continue;
              const jsonStr = line.slice(5).trim();
              if (!jsonStr) continue;
              const payload = JSON.parse(jsonStr) as { text?: string; error?: string; done?: boolean };
              if (payload.error) throw new Error(payload.error);
              if (payload.text) {
                accumulated += payload.text;
                setStreamingText({ convId, msgId: assistantMsgId, text: accumulated });
              }
            }
          }
          if (accumulated.trim()) return;
        }
      }

      // 3. Modo principal automático (100% local no navegador, sem depender de servidor externo)
      const localReply = generateLocalAiReply(lastUserPrompt, state, computedFinance);
      await streamLocalReply(localReply);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        const localReply = generateLocalAiReply(lastUserPrompt, state, computedFinance);
        await streamLocalReply(localReply);
      }
    } finally {
      if (accumulated.trim()) {
        const pendingActions = parsePendingActions(accumulated);
        const finalAssistantMsg: AiMessage = {
          id: assistantMsgId,
          role: 'assistant',
          content: accumulated,
          timestamp: new Date().toISOString(),
          pendingActions: pendingActions.length > 0 ? pendingActions : undefined,
        };

        updateState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id !== convId
              ? c
              : {
                  ...c,
                  updatedAt: new Date().toISOString(),
                  messages: [...c.messages, finalAssistantMsg],
                }
          ),
        }));

        if (voiceAutoRead) {
          speakText(accumulated, assistantMsgId);
        }
      }
      abortControllerRef.current = null;
      setStreaming(false);
      setStreamingText(null);
    }
  };

  const sendMessage = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? input).trim();
    if ((!text && attachments.length === 0) || streaming || !activeConv) return;

    setErrorMsg(null);
    setPlusMenuOpen(false);

    const userMsg: AiMessage = {
      id: uid('msg'),
      role: 'user',
      content: text || 'Analise os arquivos anexados.',
      timestamp: new Date().toISOString(),
      attachments: attachments.length ? attachments : undefined,
    };

    const convId = activeConv.id;
    const isFirstUserMsg = activeConv.messages.filter((m) => m.role === 'user').length === 0;
    const nextTitle = isFirstUserMsg
      ? (text || attachments[0]?.name || 'Conversa').slice(0, 46)
      : activeConv.title;

    const historyForRequest = [...activeConv.messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
      attachments: m.attachments?.map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        base64Data: a.base64Data,
        textContent: a.textContent,
      })),
    }));

    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== convId
          ? c
          : {
              ...c,
              title: nextTitle,
              updatedAt: new Date().toISOString(),
              messages: [...c.messages, userMsg],
            }
      ),
    }));

    setInput('');
    setAttachments([]);
    await streamAssistantReply(convId, historyForRequest);
  };

  const regenerateAssistantMessage = async (msgIndex: number) => {
    if (!activeConv || streaming) return;
    setMsgMenuId(null);
    const truncated = activeConv.messages.slice(0, msgIndex);
    if (truncated.length === 0) return;

    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== activeConv.id ? c : { ...c, messages: truncated }
      ),
    }));

    const historyForRequest = truncated.map((m) => ({
      role: m.role,
      content: m.content,
      attachments: m.attachments?.map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        base64Data: a.base64Data,
        textContent: a.textContent,
      })),
    }));

    await streamAssistantReply(activeConv.id, historyForRequest);
  };

  const updatePersonality = (patch: Partial<AiPersonality>) => {
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        aiPersonality: {
          ...prev.settings.aiPersonality,
          ...patch,
        },
      },
    }));
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-[#111A16]">
      <div className="p-3.5 border-b border-[#E5ECE7] dark:border-[#1E2B24] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#4D6156] dark:text-[#93A89C] hover:text-[#111A15] dark:hover:text-[#E8F0EB] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar ao VATIRA
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileHistoryOpen(false);
              setSidebarOpen(false);
            }}
            className="p-1.5 rounded-lg text-[#60756A] dark:text-[#93A89C] hover:bg-black/5 dark:hover:bg-white/5"
            title="Fechar histórico"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={createNewConversation}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nova conversa
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#93A89C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar conversas..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#0D1512] text-xs"
          />
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setFilterFavorites(false)}
            className={`flex-1 py-1 rounded-lg text-[11px] font-medium ${
              !filterFavorites
                ? 'bg-[#078A5B]/15 text-[#078A5B] dark:text-[#36C98A]'
                : 'text-[#60756A] dark:text-[#93A89C]'
            }`}
          >
            Todas ({state.conversations.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterFavorites(true)}
            className={`flex-1 py-1 rounded-lg text-[11px] font-medium ${
              filterFavorites
                ? 'bg-[#078A5B]/15 text-[#078A5B] dark:text-[#36C98A]'
                : 'text-[#60756A] dark:text-[#93A89C]'
            }`}
          >
            Favoritas
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {filteredConversations.map((conv) => {
          const isActive = conv.id === activeConv?.id;
          return (
            <div
              key={conv.id}
              className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[#078A5B]/12 text-[#078A5B] dark:text-[#36C98A]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5'
              }`}
              onClick={() => {
                updateState((prev) => ({ ...prev, activeConversationId: conv.id }));
                setMobileHistoryOpen(false);
              }}
            >
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">{conv.title}</div>
                <div className="text-[10px] text-[#60756A] dark:text-[#93A89C] font-mono-num">
                  {formatDateTimeBR(conv.updatedAt)}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateState((prev) => ({
                      ...prev,
                      conversations: prev.conversations.map((c) =>
                        c.id === conv.id ? { ...c, favorite: !c.favorite } : c
                      ),
                    }));
                  }}
                  className={`p-1 rounded ${
                    conv.favorite ? 'text-amber-400' : 'text-[#93A89C] opacity-0 group-hover:opacity-100'
                  }`}
                  title="Favoritar conversa"
                >
                  <Star className="w-3.5 h-3.5 fill-current" />
                </button>
                {state.conversations.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateState((prev) => {
                        const remaining = prev.conversations.filter((c) => c.id !== conv.id);
                        return {
                          ...prev,
                          conversations: remaining,
                          activeConversationId:
                            prev.activeConversationId === conv.id
                              ? remaining[0]?.id ?? ''
                              : prev.activeConversationId,
                        };
                      });
                    }}
                    className="p-1 rounded text-[#93A89C] hover:text-red-500 opacity-0 group-hover:opacity-100"
                    title="Excluir conversa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const displayedMessages = useMemo(() => {
    const base = activeConv?.messages ?? [];
    if (streamingText && streamingText.convId === activeConv?.id) {
      return [
        ...base,
        {
          id: streamingText.msgId,
          role: 'assistant' as const,
          content: streamingText.text,
          timestamp: new Date().toISOString(),
        },
      ];
    }
    return base;
  }, [activeConv?.messages, activeConv?.id, streamingText]);

  const hasSendableInput = input.trim().length > 0 || attachments.length > 0;

  return (
    <div className="h-full w-full flex overflow-hidden bg-[#F4F7F5] dark:bg-[#0D1512]">
      {/* Sidebar Desktop colapsável */}
      {sidebarOpen && (
        <aside className="hidden lg:block w-72 shrink-0 border-r border-[#D4DFD8] dark:border-[#1E2B24] h-full z-30">
          {renderSidebarContent()}
        </aside>
      )}

      {/* Drawer Mobile de Conversas */}
      {mobileHistoryOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileHistoryOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full border-r border-[#25332C]">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Área principal imersiva em tela cheia */}
      <section className="relative flex-1 flex flex-col h-full min-w-0">
        {/* Controles flutuantes superiores estilo ChatGPT */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 px-3.5 sm:px-6 pt-3 pb-7 bg-gradient-to-b from-[#F4F7F5] via-[#F4F7F5]/85 to-transparent dark:from-[#0D1512] dark:via-[#0D1512]/85 dark:to-transparent flex items-center justify-between gap-3">
          {/* Esquerda: Histórico (ícone 2 traços) + Voltar ao VATIRA */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTopMenuOpen(false);
                if (window.innerWidth < 1024) setMobileHistoryOpen(true);
                else setSidebarOpen((v) => !v);
              }}
              className="w-11 h-11 rounded-full bg-white/90 dark:bg-[#19231E]/90 backdrop-blur-md border border-[#D4DFD8] dark:border-[#2A3A32] shadow-md flex items-center justify-center text-[#111A15] dark:text-[#E8F0EB] hover:border-[#078A5B] transition-colors"
              title="Histórico de conversas"
              aria-label="Abrir histórico de conversas"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="5" y1="9" x2="19" y2="9" />
                <line x1="5" y1="15" x2="14" y2="15" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => navigate('inicio')}
              className="h-11 px-3.5 rounded-full bg-white/90 dark:bg-[#19231E]/90 backdrop-blur-md border border-[#D4DFD8] dark:border-[#2A3A32] shadow-md inline-flex items-center gap-1.5 text-xs font-medium text-[#111A15] dark:text-[#E8F0EB] hover:border-[#078A5B] transition-colors whitespace-nowrap"
              title="Voltar para o VATIRA"
            >
              <ArrowLeft className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />
              <span>VATIRA</span>
            </button>
          </div>

          {/* Direita: Botão discreto Chave API (Opcional) + Cápsula flutuante [Nova conversa | Mais opções] */}
          <div className="pointer-events-auto relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTopMenuOpen(false);
                setApiKeyDraft(optionalApiKey);
                setApiKeyModalOpen(true);
              }}
              className={`h-10 px-3 rounded-full backdrop-blur-md border shadow-md inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                optionalApiKey
                  ? 'bg-[#078A5B]/15 border-[#078A5B]/50 text-[#078A5B] dark:text-[#36C98A]'
                  : 'bg-white/90 dark:bg-[#19231E]/90 border-[#D4DFD8] dark:border-[#2A3A32] text-[#455A4F] dark:text-[#93A89C] hover:border-[#078A5B] hover:text-[#111A15] dark:hover:text-[#E8F0EB]'
              }`}
              title="Configurar chave Gemini opcional"
              aria-label="Chave API (Opcional)"
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Chave API</span>
              <span className="hidden sm:inline">
                {optionalApiKey ? 'Chave API ativa' : 'Chave API (Opcional)'}
              </span>
            </button>

            <div className="flex items-center rounded-full bg-white/90 dark:bg-[#19231E]/90 backdrop-blur-md border border-[#D4DFD8] dark:border-[#2A3A32] shadow-md p-1">
              <button
                type="button"
                onClick={createNewConversation}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#111A15] dark:text-[#E8F0EB] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                title="Nova conversa"
                aria-label="Nova conversa"
              >
                <SquarePen className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setTopMenuOpen((v) => !v)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#111A15] dark:text-[#E8F0EB] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                title="Opções da VATIRA IA"
                aria-label="Opções da VATIRA IA"
              >
                <MoreVertical className="w-[18px] h-[18px]" />
              </button>
            </div>

            {topMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-white dark:bg-[#19231E] shadow-2xl p-2 space-y-1 z-40">
                <label className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-xs">
                  <span className="text-[#111A15] dark:text-[#E8F0EB]">Usar contexto do VATIRA</span>
                  <input
                    type="checkbox"
                    checked={state.settings.aiPersonality.allowDataContext}
                    onChange={(e) => updatePersonality({ allowDataContext: e.target.checked })}
                    className="accent-[#078A5B]"
                  />
                </label>

                <label className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-xs">
                  <span className="text-[#111A15] dark:text-[#E8F0EB]">Leitura automática em voz</span>
                  <input
                    type="checkbox"
                    checked={voiceAutoRead}
                    onChange={(e) => setVoiceAutoRead(e.target.checked)}
                    className="accent-[#078A5B]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setShowPersonality((v) => !v);
                    setTopMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-xs text-left text-[#111A15] dark:text-[#E8F0EB]"
                >
                  <Sliders className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />
                  <span>Personalidade e velocidade</span>
                </button>

                <div className="border-t border-[#E5ECE7] dark:border-[#25332C] my-1" />

                <button
                  type="button"
                  onClick={() => navigate('inicio')}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-xs text-left text-[#078A5B] dark:text-[#36C98A] font-medium"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Voltar ao painel inicial</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Painel retrátil de Personalidade e velocidade */}
        {showPersonality && (
          <div className="pt-16 px-4 sm:px-6 pb-4 bg-white/95 dark:bg-[#141E19]/95 border-b border-[#E5ECE7] dark:border-[#24332C] z-10 shrink-0">
            <div className="max-w-3xl mx-auto space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111A15] dark:text-[#E8F0EB]">
                  Personalidade e velocidade da VATIRA IA
                </span>
                <button
                  type="button"
                  onClick={() => setShowPersonality(false)}
                  className="p-1 text-[#60756A] dark:text-[#93A89C]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[#60756A] dark:text-[#93A89C] mb-1">Tom de resposta</label>
                  <select
                    value={state.settings.aiPersonality.tone}
                    onChange={(e) =>
                      updatePersonality({ tone: e.target.value as AiPersonality['tone'] })
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#19231E]"
                  >
                    <option value="equilibrado">Equilibrado</option>
                    <option value="direto">Direto ao ponto</option>
                    <option value="didatico">Didático</option>
                    <option value="analitico">Analítico</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#60756A] dark:text-[#93A89C] mb-1">Nível de detalhe</label>
                  <select
                    value={state.settings.aiPersonality.detailLevel}
                    onChange={(e) =>
                      updatePersonality({
                        detailLevel: e.target.value as AiPersonality['detailLevel'],
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#19231E]"
                  >
                    <option value="conciso">Conciso (Mais rápido)</option>
                    <option value="padrao">Padrão (Ágil)</option>
                    <option value="aprofundado">Aprofundado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#60756A] dark:text-[#93A89C] mb-1">Instrução adicional</label>
                  <input
                    type="text"
                    value={state.settings.aiPersonality.customDirective}
                    onChange={(e) => updatePersonality({ customDirective: e.target.value })}
                    placeholder="Ex.: Sempre inclua exemplos práticos"
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#19231E]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Feed de mensagens em tela cheia */}
        <div
          className="flex-1 overflow-y-auto px-4 sm:px-6 pt-20 pb-36"
          onClick={() => {
            if (topMenuOpen) setTopMenuOpen(false);
            if (plusMenuOpen) setPlusMenuOpen(false);
            if (msgMenuId) setMsgMenuId(null);
          }}
        >
          <div className="max-w-3xl mx-auto space-y-6">
            {displayedMessages.length === 0 && (
              <div className="max-w-xl mx-auto pt-10 sm:pt-16 pb-8 text-center space-y-6">
                <div className="space-y-2">
                  <div className="text-xs font-semibold tracking-wide text-[#078A5B] dark:text-[#36C98A]">
                    VATIRA IA
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#111A15] dark:text-[#E8F0EB]">
                    Como posso ajudar hoje, Vinícius?
                  </h1>
                  <p className="text-sm text-[#60756A] dark:text-[#93A89C]">
                    Pergunte sobre suas finanças, metas, projetos, estudos ou qualquer outro assunto.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {[
                    'Analise meu orçamento atual e me ajude a decidir prioridades deste mês.',
                    'Quanto devo guardar por mês e por semana para minhas metas?',
                    'Como economizar minha mesada e praticar gastos conscientes?',
                    'Me dê ideias seguras de renda extra para jovens com apoio dos pais.',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="p-3.5 rounded-2xl border border-[#D4DFD8] dark:border-[#26352E] bg-white/80 dark:bg-[#19231E]/85 hover:border-[#078A5B] text-xs leading-relaxed text-[#455A4F] dark:text-[#C5D4CB] transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {displayedMessages.map((msg, idx) => {
              const isStreamingThis =
                streaming && streamingText?.msgId === msg.id && msg.role === 'assistant';

              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[88%] sm:max-w-[78%] rounded-3xl px-4 py-3 bg-[#E3ECE6] dark:bg-[#19231E] border border-[#CFE0D6] dark:border-[#26352E] text-[#111A15] dark:text-[#E8F0EB]">
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2">
                          {msg.attachments.map((att) => (
                            <div
                              key={att.id}
                              className="text-[11px] px-2.5 py-1 rounded-xl bg-black/10 dark:bg-black/25 flex items-center gap-1.5"
                            >
                              {att.previewUrl && (
                                <img
                                  src={att.previewUrl}
                                  alt={att.name}
                                  className="w-8 h-8 rounded object-cover"
                                />
                              )}
                              <span className="truncate max-w-[140px]">{att.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="text-[15px] leading-relaxed whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="space-y-2">
                  {/* Resposta da IA sem caixa, estilo editorial como na referência */}
                  <div className="text-[15px] leading-relaxed text-[#111A15] dark:text-[#E8F0EB]">
                    <MarkdownRenderer
                      content={msg.content || (isStreamingThis ? 'Pensando...' : '')}
                      pendingActions={msg.pendingActions}
                      onConfirmAction={(act) =>
                        activeConv && executeAiAction(act, activeConv.id, msg.id)
                      }
                      onRejectAction={(actId) =>
                        activeConv && rejectAiAction(actId, activeConv.id, msg.id)
                      }
                    />
                  </div>

                  {/* Barra limpa de ações abaixo da resposta (igual ao print) */}
                  {!isStreamingThis && msg.content && (
                    <div className="relative flex items-center gap-0.5 text-[#60756A] dark:text-[#93A89C] pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg)}
                        className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#111A15] dark:hover:text-[#E8F0EB] transition-colors"
                        title="Copiar resposta"
                        aria-label="Copiar resposta"
                      >
                        {copiedMsgId === msg.id ? (
                          <Check className="w-[17px] h-[17px] text-[#078A5B] dark:text-[#36C98A]" />
                        ) : (
                          <Copy className="w-[17px] h-[17px]" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setMessageFeedback(msg.id, 'up')}
                        className={`w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${
                          msg.feedback === 'up'
                            ? 'text-[#078A5B] dark:text-[#36C98A]'
                            : 'hover:text-[#111A15] dark:hover:text-[#E8F0EB]'
                        }`}
                        title="Boa resposta"
                        aria-label="Marcar como boa resposta"
                      >
                        <ThumbsUp className="w-[17px] h-[17px]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setMessageFeedback(msg.id, 'down')}
                        className={`w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${
                          msg.feedback === 'down'
                            ? 'text-red-500'
                            : 'hover:text-[#111A15] dark:hover:text-[#E8F0EB]'
                        }`}
                        title="Resposta pode melhorar"
                        aria-label="Marcar que a resposta pode melhorar"
                      >
                        <ThumbsDown className="w-[17px] h-[17px]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => speakText(msg.content, msg.id)}
                        className={`w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${
                          speakingMsgId === msg.id
                            ? 'text-[#078A5B] dark:text-[#36C98A]'
                            : 'hover:text-[#111A15] dark:hover:text-[#E8F0EB]'
                        }`}
                        title={speakingMsgId === msg.id ? 'Parar leitura' : 'Ouvir em voz alta'}
                        aria-label="Ouvir resposta em voz alta"
                      >
                        <Volume2 className="w-[17px] h-[17px]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleShareMessage(msg)}
                        className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#111A15] dark:hover:text-[#E8F0EB] transition-colors"
                        title="Compartilhar"
                        aria-label="Compartilhar resposta"
                      >
                        <Share2 className="w-[17px] h-[17px]" />
                      </button>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMsgMenuId((curr) => (curr === msg.id ? null : msg.id));
                          }}
                          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#111A15] dark:hover:text-[#E8F0EB] transition-colors"
                          title="Mais opções"
                          aria-label="Mais opções da mensagem"
                        >
                          <MoreVertical className="w-[17px] h-[17px]" />
                        </button>

                        {msgMenuId === msg.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute left-0 bottom-10 w-48 rounded-2xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-white dark:bg-[#19231E] shadow-xl p-1.5 z-30 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => void regenerateAssistantMessage(idx)}
                              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left text-[#111A15] dark:text-[#E8F0EB]"
                            >
                              <RefreshCw className="w-3.5 h-3.5 text-[#078A5B] dark:text-[#36C98A]" />
                              <span>Gerar novamente</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMessage(msg.id)}
                              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir mensagem</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Inputs ocultos para anexos */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilePick}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.csv,.json,.pdf,.ts,.tsx,.js,.py"
          multiple
          onChange={handleFilePick}
          className="hidden"
        />

        {/* Barra inferior flutuante estilo ChatGPT */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 px-3 sm:px-6 pb-3 sm:pb-5 pt-6 bg-gradient-to-t from-[#F4F7F5] via-[#F4F7F5]/95 to-transparent dark:from-[#0D1512] dark:via-[#0D1512]/95 dark:to-transparent">
          <div className="max-w-3xl mx-auto pointer-events-auto relative space-y-2">
            {errorMsg && (
              <div className="px-3.5 py-2 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-500 flex items-center justify-between">
                <span>{errorMsg}</span>
                <button type="button" onClick={() => setErrorMsg(null)}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 px-1">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-white dark:bg-[#19231E] border border-[#D4DFD8] dark:border-[#2A3A32] text-xs shadow-sm"
                  >
                    {att.previewUrl && (
                      <img src={att.previewUrl} alt={att.name} className="w-5 h-5 rounded object-cover" />
                    )}
                    <span className="max-w-[140px] truncate">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Menu flutuante do botão + */}
            {plusMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute left-0 bottom-16 w-56 rounded-2xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-white dark:bg-[#19231E] shadow-2xl p-1.5 space-y-1 z-30 text-xs"
              >
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left text-[#111A15] dark:text-[#E8F0EB]"
                >
                  <ImageIcon className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />
                  <span>Enviar imagem</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left text-[#111A15] dark:text-[#E8F0EB]"
                >
                  <Paperclip className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />
                  <span>Anexar arquivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlusMenuOpen(false);
                    void sendMessage('Faça um resumo rápido da minha situação financeira e prioridades hoje.');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left text-[#111A15] dark:text-[#E8F0EB]"
                >
                  <Sliders className="w-4 h-4 text-[#078A5B] dark:text-[#36C98A]" />
                  <span>Analisar meu mês</span>
                </button>
              </div>
            )}

            {/* Cápsula do composer */}
            <div className="rounded-[28px] bg-white dark:bg-[#19231E] border border-[#D4DFD8] dark:border-[#2A3A32] shadow-xl px-2 py-1.5 flex items-end gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPlusMenuOpen((v) => !v);
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-[#455A4F] dark:text-[#E8F0EB] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                title="Anexos e ações"
                aria-label="Anexos e ações rápidas"
              >
                <Plus className="w-5 h-5" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage();
                  }
                }}
                placeholder="Responder à VATIRA IA"
                className="flex-1 resize-none bg-transparent py-2.5 px-1.5 text-[15px] leading-snug text-[#111A15] dark:text-[#E8F0EB] placeholder:text-[#60756A] dark:placeholder:text-[#84998D] focus:outline-none max-h-36"
              />

              <button
                type="button"
                onClick={() => toggleVoiceInput(false)}
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  listening
                    ? 'bg-red-500/15 text-red-500'
                    : 'text-[#455A4F] dark:text-[#E8F0EB] hover:bg-black/5 dark:hover:bg-white/10'
                }`}
                title="Ditado por voz"
                aria-label="Ditado por voz"
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {streaming ? (
                <button
                  type="button"
                  onClick={stopStreaming}
                  className="w-10 h-10 rounded-full bg-[#078A5B] hover:bg-[#06754D] text-white flex items-center justify-center shrink-0 transition-colors"
                  title="Parar resposta"
                  aria-label="Parar geração da resposta"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              ) : hasSendableInput ? (
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  className="w-10 h-10 rounded-full bg-[#078A5B] hover:bg-[#06754D] text-white flex items-center justify-center shrink-0 transition-colors"
                  title="Enviar mensagem"
                  aria-label="Enviar mensagem"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleVoiceInput(true)}
                  className="w-10 h-10 rounded-full bg-[#078A5B] hover:bg-[#06754D] text-white flex items-center justify-center shrink-0 transition-colors"
                  title="Conversar por voz"
                  aria-label="Conversar por voz"
                >
                  <AudioLines className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Modal discreto de Chave API (Opcional) */}
      {apiKeyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setApiKeyModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#D4DFD8] dark:border-[#25332C] bg-white dark:bg-[#19231E] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#111A15] dark:text-[#E8F0EB]">
                  Chave API Gemini (Opcional)
                </h2>
                <p className="text-xs text-[#60756A] dark:text-[#93A89C] mt-1 leading-relaxed">
                  A VATIRA IA já funciona 100% localmente no navegador analisando suas metas, saldos, receitas e despesas. Se desejar, cole sua própria chave do Gemini (salva apenas neste navegador).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApiKeyModalOpen(false)}
                className="p-1.5 rounded-lg text-[#60756A] dark:text-[#93A89C] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111A15] dark:text-[#E8F0EB]">
                Sua chave API do Gemini (opcional)
              </label>
              <div className="relative">
                <input
                  type={showApiKeyValue ? 'text' : 'password'}
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="Cole sua chave aqui ou deixe em branco para modo local"
                  className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] bg-[#F8FBF9] dark:bg-[#111915] text-xs font-mono-num text-[#111A15] dark:text-[#E8F0EB] focus:outline-none focus:border-[#078A5B]"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKeyValue((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#60756A] dark:text-[#93A89C]"
                  aria-label="Mostrar ou ocultar chave"
                >
                  {showApiKeyValue ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="text-[11px] text-[#60756A] dark:text-[#93A89C]">
                Modo atual: {optionalApiKey ? 'Chave Gemini própria ativa' : 'Motor local VATIRA (100% no navegador)'}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5ECE7] dark:border-[#24332C]">
              {optionalApiKey ? (
                <button
                  type="button"
                  onClick={() => {
                    saveOptionalGeminiKey('');
                    setOptionalApiKey('');
                    setApiKeyDraft('');
                    setApiKeyModalOpen(false);
                  }}
                  className="px-3 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium text-[#455A4F] dark:text-[#C5D4CB] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Usar modo local
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setApiKeyModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-[#D4DFD8] dark:border-[#2A3A32] text-xs font-medium text-[#455A4F] dark:text-[#C5D4CB]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const clean = apiKeyDraft.trim();
                    saveOptionalGeminiKey(clean);
                    setOptionalApiKey(clean);
                    setApiKeyModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#078A5B] hover:bg-[#06754D] text-white text-xs font-medium"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
