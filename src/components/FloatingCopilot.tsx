import { Loader2, MessageSquare, Send, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiCopilotChat } from '../api';
import type { CopilotMessage } from '../types';

interface FloatingCopilotProps {
  authToken: string | null;
  sessionId: string;
  messages: CopilotMessage[];
  onMessagesUpdate: (messages: CopilotMessage[]) => void;
}

export function FloatingCopilot({
  authToken,
  sessionId,
  messages,
  onMessagesUpdate,
}: FloatingCopilotProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const query = input.trim();
    if (!query || loading) return;

    setError(null);
    const userMsg: CopilotMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
    };
    const nextHistory = [...messages, userMsg];
    onMessagesUpdate(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const data = await apiCopilotChat({
        token: authToken,
        message: query,
        sessionId,
      });

      const assistantMsg: CopilotMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply.content,
        citations: data.reply.citations,
      };
      onMessagesUpdate([...nextHistory, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach BIS Copilot right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-6 right-6 z-50">
      {open ? (
        <div
          role="dialog"
          aria-label="BIS Copilot Assistant"
          className="flex h-[500px] w-[min(92vw,400px)] flex-col justify-between rounded-2xl border border-white/20 bg-[#111111] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <h2 className="font-display text-sm font-bold text-white">BIS Copilot</h2>
              <p className="text-[11px] text-[#A1A1AA]">
                Regulatory Q&amp;A · Standards &amp; QCOs
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close BIS Copilot"
              className="rounded-lg border border-white/15 p-1.5 text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#0B0B0B] p-4 text-xs leading-relaxed text-[#A1A1AA]">
                Ask any BIS compliance question — such as mobile phone CRS standards, IS 13252 (Part 1), IS 16333 (Part 3), SAR limits, or Manakonline filing timelines.
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl p-3.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-6 border border-white/20 bg-[#1B1B1B] text-white'
                      : 'mr-4 border border-white/10 bg-[#0B0B0B] text-white'
                  }`}
                >
                  <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    {msg.role === 'user' ? 'You' : 'BIS Copilot'}
                  </p>
                  <div className="whitespace-pre-line">{msg.content}</div>
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/10 pt-2">
                      {msg.citations.map((c, idx) => (
                        <span
                          key={idx}
                          className="rounded border border-white/15 bg-[#141414] px-2 py-0.5 font-mono text-[10px] text-white/90"
                        >
                          {c.code}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0B0B] p-3 text-xs text-[#A1A1AA]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-white" aria-hidden="true" />
                <span>Consulting BIS regulatory database...</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                {error}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-white/10 p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask BIS Copilot..."
              aria-label="Ask BIS Copilot"
              className="flex-1 rounded-xl border border-white/15 bg-[#0B0B0B] px-3.5 py-2.5 text-xs text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to BIS Copilot"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#0B0B0B] hover:bg-white/90 disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2.5 rounded-full bg-white px-5 py-3 text-xs font-semibold text-[#0B0B0B] shadow-2xl hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap"
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span>BIS Copilot</span>
        </button>
      )}
    </div>
  );
}
