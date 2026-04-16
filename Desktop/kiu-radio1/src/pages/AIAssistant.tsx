import { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Bot, User, ThumbsUp, ThumbsDown, RotateCcw, Copy, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { GoogleGenAI } from "@google/genai";

export default function AIAssistant() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string, feedback?: 'up' | 'down' }[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("KIU AI service is currently unavailable. Please ensure the AI Studio API key is configured.");
      }

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: userMessage,
        config: {
          systemInstruction: `You are KIU AI, the official intelligent assistant for Kampala International University (KIU). 
          Your goals are:
          1. Help students with academic queries (course info, study tips, KIU portal navigation).
          2. Provide information about KIU campus life, clubs, and events.
          3. Assist KIU Radio DJs with show scripts, music trivia, and news summaries.
          4. Maintain a professional, encouraging, and helpful tone.
          5. If you don't know something specific about KIU's internal current state, advise the student to check the official KIU portal or visit the administration.
          6. Use Markdown for formatting (bold, lists, etc.) to make responses readable.`,
        }
      });

      const assistantMessage = response.text || "I'm sorry, I couldn't generate a response.";
      setMessages(prev => [...prev, { role: 'assistant', content: assistantMessage }]);
    } catch (error: any) {
      console.error('AI Error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${error.message || "Could not connect to KIU AI services. Please try again later."}` }]);
    } finally {
      setLoading(false);
    }
  };

  const handleFeedback = (index: number, type: 'up' | 'down') => {
    setMessages(prev => prev.map((msg, i) => 
      i === index ? { ...msg, feedback: type } : msg
    ));
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const suggestedPrompts = [
    "Summarize today's campus news",
    "Write a script for a 30-min radio show",
    "How do I access my KIU student portal?",
    "Tips for preparing for end of semester exams"
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-900/20">
          <Sparkles className="text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white">KIU AI</h1>
          <p className="text-slate-400">Your KIU Campus & Radio assistant.</p>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl h-[60vh] flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-50">
              <Bot size={64} className="text-emerald-500" />
              <div className="space-y-2">
                <p className="text-xl font-bold text-white">Welcome to KIU AI</p>
                <p className="max-w-xs text-sm">I can help you with campus info, radio scripts, and academic support.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md w-full px-4">
                {suggestedPrompts.map((prompt) => (
                  <button 
                    key={prompt}
                    onClick={() => setInput(prompt)}
                    className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 rounded-xl transition-colors text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-4 ${msg.role === 'assistant' ? 'bg-slate-800/30 -mx-6 px-6 py-6 rounded-2xl' : ''}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${msg.role === 'assistant' ? 'bg-emerald-600 shadow-lg shadow-emerald-900/20' : 'bg-slate-700'}`}>
                {msg.role === 'assistant' ? <Bot size={20} className="text-white" /> : <User size={20} className="text-white" />}
              </div>
              <div className="flex-1 space-y-2 max-w-none">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{msg.role === 'assistant' ? 'KIU AI' : 'You'}</p>
                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => copyToClipboard(msg.content, i)}
                        className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-500 hover:text-white transition-colors"
                        title="Copy to clipboard"
                      >
                        {copiedIndex === i ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                      <button 
                        onClick={() => handleFeedback(i, 'up')}
                        className={`p-1.5 rounded-lg transition-colors ${msg.feedback === 'up' ? 'bg-emerald-500/20 text-emerald-500' : 'hover:bg-slate-700 text-slate-500 hover:text-white'}`}
                      >
                        <ThumbsUp size={14} fill={msg.feedback === 'up' ? "currentColor" : "none"} />
                      </button>
                      <button 
                        onClick={() => handleFeedback(i, 'down')}
                        className={`p-1.5 rounded-lg transition-colors ${msg.feedback === 'down' ? 'bg-rose-500/20 text-rose-500' : 'hover:bg-slate-700 text-slate-500 hover:text-white'}`}
                      >
                        <ThumbsDown size={14} fill={msg.feedback === 'down' ? "currentColor" : "none"} />
                      </button>
                    </div>
                  )}
                </div>
                <div className="markdown-body text-slate-200 text-sm leading-relaxed prose prose-invert max-w-none">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-4 animate-pulse">
              <div className="w-10 h-10 rounded-xl bg-emerald-600/50 flex-shrink-0"></div>
              <div className="flex-1 space-y-3">
                <div className="h-2 w-24 bg-slate-700 rounded"></div>
                <div className="space-y-2">
                  <div className="h-3 w-full bg-slate-800 rounded"></div>
                  <div className="h-3 w-4/5 bg-slate-800 rounded"></div>
                  <div className="h-3 w-2/3 bg-slate-800 rounded"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex flex-col gap-3">
          {messages.length > 0 && (
            <button 
              onClick={() => setMessages([])}
              className="self-start flex items-center gap-1.5 text-[10px] font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest ml-2"
            >
              <RotateCcw size={12} />
              Clear Conversation
            </button>
          )}
          <form onSubmit={handleSend} className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask KIU AI about campus, radio, or academics..."
              className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white p-3.5 rounded-2xl transition-all shadow-lg shadow-emerald-900/20 active:scale-95"
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
