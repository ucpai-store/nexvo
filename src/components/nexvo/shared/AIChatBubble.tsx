'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Bot, User, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AIChatBubble() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Halo! 👋 Saya asisten AI NEXVO. Ada yang bisa saya bantu tentang platform kami?' },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { token } = useAuthStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/ai', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: userMessage }),
      });

      const data = await res.json();
      if (data.success) {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.data.message }]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', content: 'Maaf, saya sedang mengalami gangguan. Silakan coba lagi nanti.' }]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Maaf, terjadi kesalahan koneksi. Silakan coba lagi.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-[5.5rem] right-3 sm:bottom-20 sm:right-6 md:bottom-20 md:right-6 z-[60] w-[calc(100vw-1.5rem)] sm:w-[22rem] max-h-[50vh] sm:max-h-[65vh] flex flex-col glass-strong rounded-2xl overflow-hidden shadow-2xl glow-gold"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#D4AF37] to-[#F0D060] p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#070B14]/20 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-[#070B14]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#070B14] text-sm">NEXVO AI Assistant</h3>
                  <p className="text-[#070B14]/70 text-xs">Online • Siap membantu</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-xl bg-[#070B14]/20 flex items-center justify-center hover:bg-[#070B14]/30 transition-colors"
              >
                <X className="w-4 h-4 text-[#070B14]" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 min-h-[200px] sm:min-h-[280px] max-h-[40vh] sm:max-h-[55vh]" style={{ scrollbarWidth: 'thin' }}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    msg.role === 'user' ? 'bg-[#D4AF37]/20' : 'bg-[#1E3A5F]/30'
                  }`}>
                    {msg.role === 'user' ? (
                      <User className="w-4 h-4 text-[#D4AF37]" />
                    ) : (
                      <Bot className="w-4 h-4 text-[#3B82F6]" />
                    )}
                  </div>
                  <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#D4AF37]/20 text-foreground rounded-tr-md'
                      : 'bg-[#1E3A5F]/30 text-foreground rounded-tl-md'
                  }`}>
                    {msg.content}
                  </div>
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#1E3A5F]/30 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-[#3B82F6]" />
                  </div>
                  <div className="bg-[#1E3A5F]/30 px-4 py-3 rounded-2xl rounded-tl-md">
                    <Loader2 className="w-4 h-4 text-[#D4AF37] animate-spin" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-[#D4AF37]/10">
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Ketik pesan..."
                  className="flex-1 bg-[#0F172A]/60 border border-[#D4AF37]/20 rounded-2xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#D4AF37]/50 transition-colors"
                />
                <button
                  onClick={sendMessage}
                  disabled={!input.trim() || isLoading}
                  className="w-10 h-10 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-[#F0D060] flex items-center justify-center disabled:opacity-50 hover:shadow-lg transition-all"
                >
                  <Send className="w-4 h-4 text-[#070B14]" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-[4.5rem] right-3 sm:bottom-4 sm:right-6 md:bottom-4 md:right-6 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-[#F0D060] flex items-center justify-center shadow-lg glow-gold hover:scale-105 transition-transform"
        whileTap={{ scale: 0.95 }}
        animate={{ rotate: isOpen ? 180 : 0 }}
      >
        {isOpen ? (
          <X className="w-5 h-5 sm:w-6 sm:h-6 text-[#070B14]" />
        ) : (
          <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-[#070B14]" />
        )}
      </motion.button>
    </>
  );
}
