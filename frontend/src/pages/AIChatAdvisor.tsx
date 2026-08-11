import React, { useState, useEffect, useRef, useCallback } from 'react';
import { aiService, firebaseService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Bot, Send, User, Sparkles, MapPin, Loader2,
  Plus, Clock, MessageSquare, BarChart3,
  Lightbulb, AlertTriangle, Target, History, Brain
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  message: string;
  timestamp: Date;
  isStreaming?: boolean;
}

interface ChatSession {
  sessionId: string;
  created_at: string;
  preview: string;
  messageCount: number;
}

// ─── Markdown Renderer (inline - light theme friendly) ─────────────────────────
const renderMarkdown = (text: string): React.ReactNode => {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    // Heading 3
    if (line.startsWith('### ')) {
      return <h3 key={i} className="text-sm font-extrabold text-slate-950 mt-4 mb-1.5">{line.replace('### ', '')}</h3>;
    }
    // Heading 2
    if (line.startsWith('## ')) {
      return <h2 key={i} className="text-base font-extrabold text-slate-950 mt-5 mb-2">{line.replace('## ', '')}</h2>;
    }
    // Heading 1
    if (line.startsWith('# ')) {
      return <h1 key={i} className="text-lg font-black text-slate-950 mt-5 mb-2">{line.replace('# ', '')}</h1>;
    }
    // Bullet point
    if (line.startsWith('- ') || line.startsWith('• ')) {
      const content = line.replace(/^[-•] /, '');
      return (
        <div key={i} className="flex gap-2 my-1">
          <span className="text-[#FFBA00] mt-0.5 shrink-0 font-extrabold">•</span>
          <span className="text-slate-700">{formatInline(content)}</span>
        </div>
      );
    }
    // Numbered list
    if (/^\d+\. /.test(line)) {
      const num = line.match(/^(\d+)\./)?.[1] || '1';
      const content = line.replace(/^\d+\. /, '');
      return (
        <div key={i} className="flex gap-2.5 my-1">
          <span className="text-[#FFBA00] font-black shrink-0 w-4">{num}.</span>
          <span className="text-slate-700">{formatInline(content)}</span>
        </div>
      );
    }
    // Empty line
    if (line.trim() === '') return <div key={i} className="h-2" />;
    // Normal paragraph
    return <p key={i} className="leading-relaxed my-1 text-slate-700">{formatInline(line)}</p>;
  });
};

const formatInline = (text: string): React.ReactNode => {
  // Handle **bold** and *italic*
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-extrabold text-slate-950">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={i} className="italic text-slate-500">{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="px-1.5 py-0.5 bg-slate-100 rounded text-amber-700 font-mono text-[11px] border border-slate-200/50">{part.slice(1, -1)}</code>;
    }
    return part;
  });
};

// ─── Typing Indicator ─────────────────────────────────────────────────────────
const TypingDots: React.FC = () => (
  <div className="flex items-center gap-1.5 px-4 py-3">
    {[0, 1, 2].map(i => (
      <div
        key={i}
        className="w-2 h-2 bg-[#FFBA00] rounded-full animate-bounce"
        style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.9s' }}
      />
    ))}
  </div>
);

// ─── Suggestion Chips ─────────────────────────────────────────────────────────
const SUGGESTION_CHIPS = [
  { icon: <BarChart3 className="w-4 h-4" />, label: "Best location from my analyses?", color: "hover:border-yellow-400" },
  { icon: <Target className="w-4 h-4" />, label: "Which business has the lowest risk?", color: "hover:border-yellow-400" },
  { icon: <Lightbulb className="w-4 h-4" />, label: "Suggest alternatives for my best location.", color: "hover:border-yellow-400" },
  { icon: <AlertTriangle className="w-4 h-4" />, label: "What are the highest risk areas I've scanned?", color: "hover:border-yellow-400" },
];

// ─── Main Component ───────────────────────────────────────────────────────────
export const AIChatAdvisor: React.FC = () => {
  const { user } = useAuth();
  const uid = user?.id || 'guest';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [analyses, setAnalyses] = useState<any[]>([]);
  const [contextLoaded, setContextLoaded] = useState(false);
  const [initLoading, setInitLoading] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Initialize session + load Firebase data ──────────────────────────────
  useEffect(() => {
    const init = async () => {
      const newId = `session-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      setSessionId(newId);

      // Create session entry in Firebase
      await firebaseService.createChatSession(uid, newId);

      // Load past analyses from Firebase for context grounding
      const pastAnalyses = await firebaseService.loadAnalyses(uid);
      setAnalyses(pastAnalyses);
      setContextLoaded(true);

      // Load sidebar sessions
      const pastSessions = await firebaseService.loadChatSessions(uid);
      setSessions(pastSessions);

      setInitLoading(false);
    };
    init();
  }, [uid]);

  // ── Auto-scroll ───────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Auto-resize textarea ──────────────────────────────────────────────────
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
    }
  };

  // ── Send message ──────────────────────────────────────────────────────────
  const handleSend = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    const trimmed = text.trim();

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      message: trimmed,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setLoading(true);

    // Save user message to Firebase
    await firebaseService.saveChatMessage(uid, sessionId, 'user', trimmed);

    try {
      const data = await aiService.chat({
        message: trimmed,
        session_id: sessionId,
        context: analyses.length > 0 ? analyses[0] : undefined,
        firebase_context: analyses.length > 0 ? analyses : undefined,
      } as any);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        message: data.message,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMsg]);

      // Save AI response to Firebase
      await firebaseService.saveChatMessage(uid, sessionId, 'assistant', data.message);

      // Refresh sidebar sessions
      const updatedSessions = await firebaseService.loadChatSessions(uid);
      setSessions(updatedSessions);

    } catch (err: any) {
      const errMsg = err?.response?.data?.error || 'I encountered an error connecting to the AI service. Please try again.';
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        message: `⚠️ ${errMsg}`,
        timestamp: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  }, [loading, uid, sessionId, analyses]);

  // ── Load past session ─────────────────────────────────────────────────────
  const loadSession = async (sid: string) => {
    setSessionId(sid);
    const msgs = await firebaseService.loadChatSession(uid, sid);
    setMessages(msgs.map((m: any, i: number) => ({
      id: i.toString(),
      sender: m.sender,
      message: m.message,
      timestamp: new Date(m.timestamp || Date.now()),
    })));
    setSidebarOpen(false); // Auto close sidebar for focus
  };

  // ── New chat ──────────────────────────────────────────────────────────────
  const newChat = async () => {
    const newId = `session-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    setSessionId(newId);
    setMessages([]);
    await firebaseService.createChatSession(uid, newId);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-[#FAFAF9] bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] overflow-hidden font-sans relative">

      {/* ── LEFT SIDEBAR (History - White layout) ────────────────────────────── */}
      <aside className={`shrink-0 flex flex-col bg-white border-r border-slate-200 transition-all duration-300 z-30 ${sidebarOpen ? 'w-72' : 'w-0 overflow-hidden'}`}>
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <span className="text-xs font-black text-slate-800 uppercase tracking-wider">Chat History Log</span>
          <span className="text-[10px] px-2 py-0.5 bg-slate-150 text-slate-500 font-bold rounded-full">{sessions.length} Session{sessions.length !== 1 ? 's' : ''}</span>
        </div>

        {/* Session List */}
        <div className="flex-1 overflow-y-auto py-2 scrollbar-thin smooth-gpu-scroll">
          {sessions.length === 0 && (
            <div className="h-full flex items-center justify-center p-4 text-center">
              <p className="text-xs text-slate-400 font-semibold leading-relaxed">No past logs detected.<br />Start a new conversation!</p>
            </div>
          )}
          {sessions.map(s => (
            <button
              key={s.sessionId}
              onClick={() => loadSession(s.sessionId)}
              className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors group cursor-pointer border-b border-slate-100 flex items-start gap-3 ${
                s.sessionId === sessionId ? 'bg-yellow-50/30 border-l-4 border-[#FFBA00]' : 'border-l-4 border-transparent'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-slate-400 mt-0.5 shrink-0 group-hover:text-[#FFBA00] transition-colors" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-700 truncate leading-tight group-hover:text-black transition-colors">{s.preview}</p>
                <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1 font-semibold">
                  <Clock className="w-2.5 h-2.5 text-slate-300" />
                  {s.created_at ? new Date(s.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'Today'}
                  {' · '}{s.messageCount} msg{s.messageCount !== 1 ? 's' : ''}
                </p>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* ── MAIN CHAT AREA ──────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col min-w-0 relative">

        {/* Top Bar (Light theme) */}
        <div className="shrink-0 h-16 border-b border-slate-200/80 flex items-center justify-between px-6 bg-white/95 backdrop-blur-sm z-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#FFBA00] flex items-center justify-center shadow-md">
              <Bot className="w-4 h-4 text-black animate-pulse" />
            </div>
            <div>
              <h1 className="text-sm font-black text-slate-800 tracking-tight">MarketMind AI Advisor</h1>
              <p className="text-[10px] text-slate-400 flex items-center gap-1 font-bold">
                <Sparkles className="w-2.5 h-2.5 text-[#FFBA00]" />
                Powered by OpenRouter · Grounded on analyses
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View History Button */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`px-3.5 py-2 text-xs font-bold border rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-sm ${
                sidebarOpen 
                  ? 'border-yellow-400 bg-yellow-50/50 text-[#C48C02]' 
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              View History
            </button>

            {/* Open New Chat Button */}
            <button
              onClick={newChat}
              className="px-3.5 py-2 text-xs font-black bg-[#FFBA00] hover:bg-[#FF9F00] text-black border border-yellow-400 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-md shadow-yellow-500/5 animate-fade-in"
            >
              <Plus className="w-3.5 h-3.5 text-black" />
              Open New Chat
            </button>
          </div>
        </div>

        {/* Messages / Welcome Screen */}
        <div className="flex-1 overflow-y-auto scrollbar-thin smooth-gpu-scroll relative">

          {initLoading ? (
            /* Loading State */
            <div className="h-full flex items-center justify-center">
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#FFBA00] flex items-center justify-center shadow-xl shadow-yellow-500/20 animate-pulse">
                  <Brain className="w-6 h-6 text-black" />
                </div>
                <p className="text-slate-500 text-sm font-medium">Loading your market context...</p>
              </div>
            </div>
          ) : !hasMessages ? (
            /* Welcome Screen — Centered input box style */
            <div className="h-full flex flex-col items-center justify-center px-6 max-w-3xl mx-auto w-full animate-slide-up-fade">
              {/* Logo + Greeting */}
              <div className="text-center mb-8">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-[#FFBA00] flex items-center justify-center shadow-lg shadow-yellow-500/10 mb-5 animate-bounce">
                  <Brain className="w-8 h-8 text-black" />
                </div>
                <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-2">
                  Hello, {user?.name?.split(' ')[0] || 'Explorer'} 👋
                </h2>
                <p className="text-slate-400 text-sm leading-relaxed max-w-md mx-auto">
                  I'm <strong className="text-slate-700">MarketMind</strong> — your AI expansion adviser.
                  {analyses.length > 0
                    ? ` Grounded on your ${analyses.length} recent local market scans.`
                    : ' Run a market search first to ground my queries in real Tamil Nadu POIs.'}
                </p>
              </div>

              {/* Centered Input Box */}
              <div className="w-full max-w-2xl bg-white border border-slate-200/80 rounded-3xl px-4 py-3.5 shadow-xl shadow-slate-100 focus-within:border-yellow-400 focus-within:ring-2 focus-within:ring-yellow-400/10 transition-all flex items-end gap-3 mb-8">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything about market analysis, locations, or business strategy..."
                  rows={1}
                  disabled={loading}
                  className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 resize-none focus:outline-none leading-relaxed min-h-[24px] max-h-40 disabled:opacity-50"
                />
                <button
                  onClick={() => handleSend(input)}
                  disabled={!input.trim() || loading}
                  className="shrink-0 w-9 h-9 rounded-xl bg-[#FFBA00] hover:bg-[#FF9F00] text-black border border-yellow-400/50 flex items-center justify-center shadow-md transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin text-black" /> : <Send className="w-4 h-4 text-black" />}
                </button>
              </div>

              {/* Suggestion Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full max-w-2xl">
                {SUGGESTION_CHIPS.map((chip, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(chip.label)}
                    className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-slate-200/60 text-left transition-all hover:border-yellow-400 hover:scale-[1.01] hover:shadow-md hover:shadow-slate-100 active:scale-95 cursor-pointer group"
                  >
                    <div className="text-slate-400 group-hover:text-[#FFBA00] transition-colors mt-0.5 shrink-0">{chip.icon}</div>
                    <span className="text-xs text-slate-600 group-hover:text-slate-800 transition-colors font-semibold leading-snug">{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Messages Stream */
            <div className="max-w-3xl mx-auto w-full px-4 py-6 space-y-6">
              {messages.map(msg => {
                const isUser = msg.sender === 'user';
                return (
                  <div key={msg.id} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} animate-slide-up-fade`}>
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs font-extrabold shadow shadow-slate-100 ${
                      isUser
                        ? 'bg-[#FFBA00] text-black border border-yellow-400/50'
                        : 'bg-white border border-slate-200 text-slate-600'
                    }`}>
                      {isUser
                        ? (user?.name?.[0]?.toUpperCase() || <User className="w-4 h-4" />)
                        : <Bot className="w-4 h-4 text-[#FFBA00]" />
                      }
                    </div>

                    {/* Bubble */}
                    <div className={`flex flex-col max-w-[78%] ${isUser ? 'items-end' : 'items-start'}`}>
                      <div className={`px-4.5 py-3 rounded-2xl text-[13px] shadow-sm leading-relaxed ${
                        isUser
                          ? 'bg-yellow-500/10 border border-yellow-500/20 text-slate-800 rounded-tr-sm'
                          : 'bg-white border border-slate-200/80 text-slate-700 rounded-tl-sm'
                      }`} style={{ borderLeft: !isUser ? '3px solid #FFBA00' : undefined }}>
                        {isUser
                          ? <p className="leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                          : <div className="space-y-0.5 text-[12.5px]">{renderMarkdown(msg.message)}</div>
                        }
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1.5 font-bold">
                        {msg.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Typing indicator */}
              {loading && (
                <div className="flex gap-3 flex-row animate-slide-up-fade">
                  <div className="w-8 h-8 rounded-xl shrink-0 bg-white border border-slate-200 flex items-center justify-center shadow-sm">
                    <Bot className="w-4 h-4 text-[#FFBA00]" />
                  </div>
                  <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-sm shadow-sm" style={{ borderLeft: '3px solid #FFBA00' }}>
                    <TypingDots />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* ── FLOATING INPUT BAR (Only visible if stream started) ──────────────── */}
        {hasMessages && (
          <div className="shrink-0 px-4 pb-4 pt-2 bg-gradient-to-t from-[#FAFAF9] to-transparent">
            <div className="max-w-3xl mx-auto animate-slide-up-fade">

              {/* Quick actions */}
              {!loading && (
                <div className="flex flex-wrap gap-2 mb-3 px-1">
                  {['Compare my locations', 'What should I do next?', 'Show risk summary'].map((q, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(q)}
                      className="px-3.5 py-1.5 text-xs font-bold rounded-full bg-white border border-slate-200/80 text-slate-600 hover:text-black hover:border-yellow-400 hover:bg-yellow-50/30 transition-all cursor-pointer shadow-sm"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Input box */}
              <div className="flex items-end gap-3 bg-white border border-slate-200/85 rounded-2xl px-4 py-3 shadow-xl shadow-slate-100 focus-within:border-yellow-400 focus-within:ring-2 focus-within:ring-yellow-400/10 transition-all">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message..."
                  rows={1}
                  disabled={loading}
                  className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 resize-none focus:outline-none leading-relaxed min-h-[24px] max-h-40 disabled:opacity-50"
                />
                <button
                  onClick={() => handleSend(input)}
                  disabled={!input.trim() || loading}
                  className="shrink-0 w-9 h-9 rounded-xl bg-[#FFBA00] hover:bg-[#FF9F00] text-black border border-yellow-400/50 flex items-center justify-center shadow-md transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin text-black" /> : <Send className="w-4 h-4 text-black" />}
                </button>
              </div>

              <p className="text-center text-[10px] text-slate-400 mt-2 font-medium">
                Press Enter to send · Shift+Enter for new line
              </p>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};
