import React, { useState } from 'react';
import { Bell, CheckCircle2, MapPin, MessageCircle, Phone } from 'lucide-react';
import {
  GUEST_TESTIMONIALS,
  HOTEL_INFO,
  type HotelSpecialEvent,
} from '../data/hotelData';

interface TestimonialsAndContactSectionProps {
  events: HotelSpecialEvent[];
  pushPermission: NotificationPermission | 'unsupported';
  subscribedEvents: boolean;
  onEnableNotifications: () => Promise<void>;
  onSendTestEventAlert: (evt: HotelSpecialEvent) => void;
  isOnline: boolean;
}

export const TestimonialsAndContactSection: React.FC<TestimonialsAndContactSectionProps> = ({
  events,
  pushPermission,
  subscribedEvents,
  onEnableNotifications,
  onSendTestEventAlert,
  isOnline,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Room & Group Reservation');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !message.trim()) {
      setFeedback({ type: 'err', text: 'Please fill in your name, a valid email address, and your message.' });
      return;
    }

    if (!isOnline) {
      const queued = JSON.parse(localStorage.getItem('zioelite_offline_contacts') || '[]');
      queued.push({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        topic,
        message: message.trim(),
        queuedAt: new Date().toISOString(),
      });
      localStorage.setItem('zioelite_offline_contacts', JSON.stringify(queued));
      setFeedback({
        type: 'ok',
        text: 'You are offline. Your inquiry has been saved and will be delivered automatically when your connection returns.',
      });
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          topic,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not send message.' });
      } else {
        setFeedback({
          type: 'ok',
          text: `Thank you, ${name.trim()}. Your message (${data.inquiry.id}) has reached our Uyo reception desk.`,
        });
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error while sending inquiry. Please try WhatsApp or retry shortly.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Special Events & Push Notifications Section */}
      <section
        id="events"
        className="border-y border-[#E5E0D5] dark:border-[#242320] bg-[#F3F1EC] dark:bg-[#101012] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8C6621] dark:text-[#D8B15B]">
                Special Event Updates &amp; Push Alerts
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#141311] dark:text-[#F5F2EB]">
                Evenings &amp; Gatherings at Zioelite
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onEnableNotifications}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#141311] dark:bg-[#C89B3C] px-5 py-2.5 text-sm font-semibold text-white dark:text-[#0B0B0C] hover:bg-[#2B2925] dark:hover:bg-[#D8B15B] transition-colors whitespace-nowrap"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {subscribedEvents
                  ? 'Push Alerts Enabled'
                  : pushPermission === 'denied'
                    ? 'Notifications Blocked in Browser'
                    : 'Enable Event & Booking Push Alerts'}
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {events.slice(0, 3).map((evt) => (
              <article
                key={evt.id}
                className="flex flex-col justify-between rounded-lg border border-[#E2DDD2] dark:border-[#262522] bg-white dark:bg-[#151517] p-6"
              >
                <div>
                  <p className="text-xs text-[#6B655C] dark:text-[#A39C90]">
                    {evt.venue} · {evt.schedule}
                  </p>
                  <h3 className="mt-2.5 font-serif text-2xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                    {evt.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#4F4A42] dark:text-[#C5BEB2]">
                    {evt.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#ECE7DD] dark:border-[#262522] pt-4">
                  <span className="text-xs text-[#8C6621] dark:text-[#E5C270]">
                    {evt.highlight}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSendTestEventAlert(evt)}
                    className="text-xs font-semibold text-[#141311] dark:text-[#F5F2EB] underline underline-offset-4 hover:text-[#8C6621] dark:hover:text-[#E5C270] whitespace-nowrap shrink-0"
                  >
                    Preview Alert
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Guest Testimonials */}
      <section
        id="reviews"
        className="mx-auto max-w-7xl px-6 py-20 sm:px-8 lg:px-12 lg:py-24"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#8C6621] dark:text-[#D8B15B]">
            Guest Voices
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#141311] dark:text-[#F5F2EB]">
            Why Guests Return to Redemption Estate
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {GUEST_TESTIMONIALS.map((review) => (
            <figure
              key={review.id}
              className="flex flex-col justify-between rounded-lg border border-[#E5E0D5] dark:border-[#242320] bg-white dark:bg-[#131315] p-7"
            >
              <blockquote className="text-sm sm:text-[15px] leading-relaxed text-[#383530] dark:text-[#D5CEC2]">
                “{review.quote}”
              </blockquote>
              <figcaption className="mt-6 border-t border-[#ECE7DD] dark:border-[#242320] pt-4">
                <p className="font-semibold text-sm text-[#141311] dark:text-[#F5F2EB]">
                  {review.guestName}
                </p>
                <p className="mt-0.5 text-xs text-[#6B655C] dark:text-[#A39C90]">
                  {review.role} · {review.roomClass} · {review.stayDate}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Direct Contact Form & Exact Uyo Address */}
      <section
        id="contact"
        className="border-t border-[#E5E0D5] dark:border-[#242320] bg-[#F3F1EC] dark:bg-[#101012] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
            {/* Address & Direct Numbers */}
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[#8C6621] dark:text-[#D8B15B]">
                Find &amp; Reach Us
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                Direct Concierge &amp; Reservations Desk
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5C574F] dark:text-[#B3ACA0]">
                Planning a corporate retreat, extended stay in Uyo, or private evening at our VIP Bar or Bush Bar? Send a note directly to our reception team or start a live WhatsApp chat.
              </p>

              <div className="mt-8 space-y-5 border-t border-[#E2DDD2] dark:border-[#262522] pt-6 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#8C6621] dark:text-[#D8B15B]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#141311] dark:text-[#F5F2EB]">Hotel Address</p>
                    <p className="mt-0.5 text-[#5C574F] dark:text-[#B3ACA0]">
                      {HOTEL_INFO.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#8C6621] dark:text-[#D8B15B]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#141311] dark:text-[#F5F2EB]">Front Desk Phone</p>
                    <a
                      href={HOTEL_INFO.phonePrimaryHref}
                      className="mt-0.5 block font-mono tabular-nums text-[#5C574F] dark:text-[#C5BEB2] hover:text-[#8C6621] dark:hover:text-[#E5C270]"
                    >
                      {HOTEL_INFO.phonePrimary}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#8C6621] dark:text-[#D8B15B]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#141311] dark:text-[#F5F2EB]">WhatsApp Concierge</p>
                    <a
                      href={`https://wa.me/${HOTEL_INFO.whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 block font-mono tabular-nums text-[#5C574F] dark:text-[#C5BEB2] hover:text-[#8C6621] dark:hover:text-[#E5C270]"
                    >
                      {HOTEL_INFO.phoneWhatsApp} (WhatsApp)
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct Contact Form */}
            <form
              onSubmit={handleContactSubmit}
              className="lg:col-span-7 rounded-lg border border-[#E2DDD2] dark:border-[#262522] bg-white dark:bg-[#151517] p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234..."
                    className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                    Inquiry Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
                  >
                    <option value="Room & Group Reservation">Room &amp; Group Reservation</option>
                    <option value="VIP Bar & Bush Bar Table">VIP Bar &amp; Bush Bar Table</option>
                    <option value="Restaurant & Catering">Restaurant &amp; Catering</option>
                    <option value="Corporate & PMS Partnership">Corporate &amp; PMS Partnership</option>
                    <option value="General Inquiry">General Inquiry</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="contact-message" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your dates, room preferences, or questions for our Uyo team..."
                    className="mt-1.5 w-full rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-4">
                <span className="text-xs text-[#6B655C] dark:text-[#A39C90]">
                  Typical response time under 15 minutes
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] rounded-md bg-[#141311] dark:bg-[#C89B3C] px-6 py-2.5 text-sm font-semibold text-white dark:text-[#0B0B0C] hover:bg-[#2B2925] dark:hover:bg-[#D8B15B] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`mt-4 flex items-start gap-2 rounded-md p-3 text-xs ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200'
                  }`}
                >
                  {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />}
                  <span>{feedback.text}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </section>
    </>
  );
};
