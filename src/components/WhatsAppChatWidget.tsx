import React, { useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { HOTEL_INFO, OFFICIAL_BANK_ACCOUNT } from '../data/hotelData';

interface ChatBubble {
  id: string;
  sender: 'concierge' | 'guest';
  text: string;
  time: string;
}

const QUICK_PROMPTS: { label: string; reply: string }[] = [
  {
    label: 'Official bank account',
    reply: `Official payment account: ${OFFICIAL_BANK_ACCOUNT.accountName} · Account Number: ${OFFICIAL_BANK_ACCOUNT.accountNumber} · ${OFFICIAL_BANK_ACCOUNT.bankName}. We accept both Bank Transfer and Debit/Credit Card payments.`,
  },
  {
    label: 'Room rates tonight',
    reply:
      'Our nightly rates across our 12 rooms are: Executive Suite ₦35,000, Standard Room ₦30,000, and Deluxe Room ₦25,000. All rooms include AC, Wi-Fi, TV, telephone, safe, minibar, wardrobe, toiletries, and fresh towels.',
  },
  {
    label: 'Hotel directions',
    reply: `We are located at ${HOTEL_INFO.address}. Front Desk is reachable 24/7 on ${HOTEL_INFO.phonePrimary}.`,
  },
  {
    label: 'VIP Bar & Bush Bar hours',
    reply:
      'Restaurant opens 7:00 AM – 10:30 PM, VIP Bar 12:00 PM – 1:00 AM, and our open-air thatched Bush Bar runs 4:00 PM – 12:00 AM daily.',
  },
];

function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const WhatsAppChatWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatBubble[]>([
    {
      id: 'welcome',
      sender: 'concierge',
      text: `Welcome to ${HOTEL_INFO.name}! How may our Uyo concierge assist with your room reservation, dining, or arrival today?`,
      time: nowLabel(),
    },
  ]);

  const handleQuickPrompt = (prompt: (typeof QUICK_PROMPTS)[number]) => {
    const t = nowLabel();
    setMessages((prev) => [
      ...prev,
      { id: `g-${Date.now()}`, sender: 'guest', text: prompt.label, time: t },
      { id: `c-${Date.now() + 1}`, sender: 'concierge', text: prompt.reply, time: t },
    ]);
  };

  const handleSendLocal = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const t = nowLabel();
    setMessages((prev) => [
      ...prev,
      { id: `g-${Date.now()}`, sender: 'guest', text, time: t },
      {
        id: `c-${Date.now() + 1}`,
        sender: 'concierge',
        text: `Thank you! Tap "Open Live WhatsApp Chat" below to send this directly to our desk on ${HOTEL_INFO.phoneWhatsApp} for an immediate human reply.`,
        time: t,
      },
    ]);
    setDraft('');
  };

  const lastGuestText =
    [...messages].reverse().find((m) => m.sender === 'guest')?.text ||
    'Hello Zioelite Luxury Hotel, I would like to inquire about booking a room in Uyo.';

  const whatsappHref = `https://wa.me/${HOTEL_INFO.whatsappDigits}?text=${encodeURIComponent(
    draft.trim() || lastGuestText
  )}`;

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {open && (
        <div
          role="dialog"
          aria-label="Zioelite WhatsApp Live Concierge"
          className="mb-3 w-[340px] max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-xl border border-[#DDD7CB] dark:border-[#2B2A26] bg-white dark:bg-[#141416] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#0E4F38] px-4 py-3.5 text-white">
            <div>
              <p className="text-sm font-semibold leading-tight">Zioelite WhatsApp Desk</p>
              <p className="mt-0.5 font-mono text-[11px] text-emerald-100 tabular-nums">
                {HOTEL_INFO.phoneWhatsApp} · Replies in minutes
              </p>
            </div>
            <button
              type="button"
              aria-label="Close WhatsApp chat"
              onClick={() => setOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-md text-white/85 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="max-h-64 space-y-3 overflow-y-auto bg-[#F6F4EE] dark:bg-[#0D0D0F] p-4 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'guest' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 leading-relaxed ${
                    m.sender === 'guest'
                      ? 'bg-[#14533C] text-white'
                      : 'border border-[#E5E0D5] dark:border-[#262522] bg-white dark:bg-[#18181B] text-[#141311] dark:text-[#F5F2EB]'
                  }`}
                >
                  {m.text}
                </div>
                <span className="mt-1 text-[10px] text-[#7A746A]">{m.time}</span>
              </div>
            ))}
          </div>

          {/* Quick Replies */}
          <div className="flex flex-wrap gap-1.5 border-t border-[#ECE7DD] dark:border-[#242320] bg-white dark:bg-[#141416] px-3 py-2.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => handleQuickPrompt(q)}
                className="rounded-md border border-[#DCD6CA] dark:border-[#2F2E2A] bg-[#FAF9F6] dark:bg-[#1B1B1E] px-2.5 py-1 text-[11px] font-medium text-[#3A3732] dark:text-[#D5CEC2] hover:border-[#0E4F38] dark:hover:border-emerald-500 transition-colors"
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* Composer + Real WhatsApp Launch */}
          <form
            onSubmit={handleSendLocal}
            className="border-t border-[#ECE7DD] dark:border-[#242320] p-3 space-y-2.5"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your question..."
                aria-label="WhatsApp concierge message"
                className="flex-1 min-h-[40px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-1.5 text-xs text-[#141311] dark:text-[#F5F2EB] focus:border-[#0E4F38] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-10 w-10 items-center justify-center rounded-md bg-[#141311] dark:bg-[#2A2926] text-white hover:bg-[#2B2925]"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#126B4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E593D] transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Open Live WhatsApp Chat
            </a>
          </form>
        </div>
      )}

      {/* Floating Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close WhatsApp concierge' : 'Chat on WhatsApp'}
        className="flex h-12 items-center gap-2 rounded-full bg-[#126B4A] px-4 text-sm font-semibold text-white shadow-lg hover:bg-[#0E593D] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline whitespace-nowrap">WhatsApp Chat</span>
      </button>
    </div>
  );
};
