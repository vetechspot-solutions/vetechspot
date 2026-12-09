import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Download,
  Lock,
  RefreshCw,
  Server,
  X,
} from 'lucide-react';
import {
  formatNaira,
  type PaymentStatus,
  type PhysicalRoom,
  type PhysicalRoomStatus,
  type ReservationRecord,
  type ReservationStatus,
} from '../data/hotelData';

interface PmsLog {
  id: string;
  direction: 'outbound' | 'inbound' | 'manual';
  summary: string;
  timestamp: string;
  success: boolean;
}

interface PmsOverview {
  hotel: string;
  rooms: PhysicalRoom[];
  reservations: ReservationRecord[];
  contactsCount: number;
  pmsConfig: {
    providerName: string;
    webhookUrl: string;
    lastSyncedAt: string | null;
  };
  pmsLogs: PmsLog[];
}

interface PmsSyncModalProps {
  open: boolean;
  onClose: () => void;
  onDataChanged: () => void;
}

export const PmsSyncModal: React.FC<PmsSyncModalProps> = ({
  open,
  onClose,
  onDataChanged,
}) => {
  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'claimed' | 'env'>('loading');
  // Kept strictly in React memory — never persisted to localStorage
  const [staffToken, setStaffToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<'rooms' | 'reservations' | 'sync' | 'events'>('rooms');
  const [overview, setOverview] = useState<PmsOverview | null>(null);
  const [providerName, setProviderName] = useState('Zioelite Direct PMS Bridge');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Event broadcast form
  const [evtTitle, setEvtTitle] = useState('');
  const [evtVenue, setEvtVenue] = useState<'Bush Bar' | 'VIP Bar' | 'Restaurant'>('Bush Bar');
  const [evtSchedule, setEvtSchedule] = useState('Tonight · 7:00 PM');
  const [evtDesc, setEvtDesc] = useState('');

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/pms/auth/status');
      const data = await res.json();
      setAuthMode(data.mode || 'unclaimed');
    } catch {
      setAuthMode('unclaimed');
    }
  }, []);

  const loadOverview = useCallback(async (token: string) => {
    const res = await fetch('/api/pms/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      setStaffToken(null);
      return;
    }
    if (!res.ok) return;
    const data = (await res.json()) as PmsOverview;
    setOverview(data);
    setProviderName(data.pmsConfig.providerName);
    setWebhookUrl(data.pmsConfig.webhookUrl);
  }, []);

  useEffect(() => {
    if (!open) return;
    loadAuthStatus();
    if (staffToken) {
      loadOverview(staffToken);
    }
  }, [open, staffToken, loadAuthStatus, loadOverview]);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = authMode === 'unclaimed' ? '/api/pms/auth/claim' : '/api/pms/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setStaffToken(data.token);
        setPasscodeInput('');
        await loadOverview(data.token);
      }
    } catch {
      setAuthError('Unable to reach hotel PMS server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRoomStatus = async (roomNumber: string, status: PhysicalRoomStatus) => {
    if (!staffToken) return;
    const res = await fetch(`/api/pms/rooms/${encodeURIComponent(roomNumber)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOverview(staffToken);
      onDataChanged();
      setStatusMessage(`Room ${roomNumber} updated to ${status}.`);
    }
  };

  const handleReservationStatus = async (
    id: string,
    updates: { status?: ReservationStatus; paymentStatus?: PaymentStatus }
  ) => {
    if (!staffToken) return;
    const res = await fetch(`/api/pms/reservations/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      await loadOverview(staffToken);
      onDataChanged();
      setStatusMessage(
        updates.paymentStatus === 'paid'
          ? 'Payment verified as Paid and live notification sent to guest.'
          : 'Reservation updated and live guest notification sent.'
      );
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffToken) return;
    setStatusMessage(null);
    const res = await fetch('/api/pms/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ providerName, webhookUrl }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMessage(data.error || 'Could not save PMS configuration.');
    } else {
      await loadOverview(staffToken);
      setStatusMessage('PMS integration profile saved.');
    }
  };

  const handleRunSync = async () => {
    if (!staffToken) return;
    setSyncing(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/pms/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      const data = await res.json();
      setStatusMessage(data.summary || 'PMS sync completed.');
      await loadOverview(staffToken);
      onDataChanged();
    } finally {
      setSyncing(false);
    }
  };

  const handleDownloadExport = async (format: 'ics' | 'csv') => {
    if (!staffToken) return;
    const res = await fetch(`/api/pms/export.${format}`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zioelite-pms-reservations.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleBroadcastEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffToken) return;
    const res = await fetch('/api/events/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        title: evtTitle,
        venue: evtVenue,
        schedule: evtSchedule,
        description: evtDesc,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setEvtTitle('');
      setEvtDesc('');
      setStatusMessage(`Live push alert broadcast: "${data.event.title}".`);
      onDataChanged();
    } else {
      setStatusMessage(data.error || 'Could not broadcast event.');
    }
  };

  const copyEndpoint = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Zioelite Hotel Management System & PMS Sync"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#E2DDD2] dark:border-[#2C2B27] bg-white dark:bg-[#131315] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E0D5] dark:border-[#242320] px-6 py-4">
          <div className="flex items-center gap-3">
            <Server className="h-5 w-5 text-[#8C6621] dark:text-[#D8B15B]" aria-hidden="true" />
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                Hotel Management System (PMS) Sync Hub
              </h2>
              <p className="text-xs text-[#6B655C] dark:text-[#A39C90]">
                12-room live ledger, REST webhook bridge, iCal/CSV export &amp; event push dispatcher
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close PMS Hub"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-md text-[#5C574F] dark:text-[#B3ACA0] hover:bg-[#F3F1EC] dark:hover:bg-[#1E1E22]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!staffToken ? (
            <div className="mx-auto max-w-md py-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#141311] dark:text-[#F5F2EB]">
                <Lock className="h-4 w-4 text-[#8C6621] dark:text-[#D8B15B]" aria-hidden="true" />
                <span>
                  {authMode === 'unclaimed'
                    ? 'First-Run Front Desk Passcode Setup'
                    : 'Front Desk Staff Sign-In'}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#5C574F] dark:text-[#A9A295]">
                {authMode === 'unclaimed'
                  ? 'Set a staff passcode (minimum 6 characters) to protect Zioelite’s 12-room PMS sync console, reservation statuses, and outbound webhooks.'
                  : 'Enter your Zioelite staff passcode to manage room statuses, sync with external PMS software, and send live guest updates.'}
              </p>

              <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="pms-passcode" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                    {authMode === 'unclaimed' ? 'Create Staff Passcode' : 'Staff Passcode'}
                  </label>
                  <input
                    id="pms-passcode"
                    type="password"
                    required
                    minLength={6}
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
                  />
                </div>

                {authError && (
                  <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-400">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full min-h-[44px] rounded-md bg-[#141311] dark:bg-[#C89B3C] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#0B0B0C] hover:bg-[#2B2925] dark:hover:bg-[#D8B15B] disabled:opacity-50"
                >
                  {authBusy
                    ? 'Verifying...'
                    : authMode === 'unclaimed'
                      ? 'Set Passcode & Open PMS Console'
                      : 'Unlock PMS Sync Console'}
                </button>
              </form>
            </div>
          ) : (
            <div>
              {/* Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D5] dark:border-[#242320] pb-4">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F1EC] dark:bg-[#0D0D0F] p-1">
                  {(
                    [
                      ['rooms', '12-Room Grid'],
                      ['reservations', `Reservations (${overview?.reservations.length || 0})`],
                      ['sync', 'PMS API & Export'],
                      ['events', 'Push Broadcast'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        activeTab === id
                          ? 'bg-white dark:bg-[#1E1E22] text-[#141311] dark:text-[#F5F2EB] shadow-xs'
                          : 'text-[#5C574F] dark:text-[#A39C90] hover:text-[#141311] dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleRunSync}
                  disabled={syncing}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-[#D8B15B] whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                  {syncing ? 'Syncing...' : 'Sync PMS Now'}
                </button>
              </div>

              {statusMessage && (
                <p
                  role="status"
                  className="mt-4 rounded-md bg-[#FAF6EC] dark:bg-[#1E1A12] border border-[#E5D3A3] dark:border-[#3A301B] px-4 py-2.5 text-xs text-[#6B4E14] dark:text-[#E5C270]"
                >
                  {statusMessage}
                </p>
              )}

              {/* Tab 1: 12-Room Occupancy Grid */}
              {activeTab === 'rooms' && overview && (
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {overview.rooms.map((room) => (
                    <div
                      key={room.roomNumber}
                      className="rounded-lg border border-[#E5E0D5] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#0D0D0F] p-4"
                    >
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono text-base font-semibold tabular-nums text-[#141311] dark:text-[#F5F2EB]">
                          Room {room.roomNumber}
                        </span>
                        <span className="text-[11px] capitalize text-[#8C6621] dark:text-[#E5C270]">
                          {room.roomClass}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#6B655C] dark:text-[#9D968A]">
                        {room.wing}
                      </p>
                      <select
                        aria-label={`Status for Room ${room.roomNumber}`}
                        value={room.status}
                        onChange={(e) =>
                          handleRoomStatus(room.roomNumber, e.target.value as PhysicalRoomStatus)
                        }
                        className="mt-3 w-full min-h-[38px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#161619] px-2.5 py-1.5 text-xs text-[#141311] dark:text-[#F5F2EB]"
                      >
                        <option value="available">Available</option>
                        <option value="occupied">Occupied</option>
                        <option value="housekeeping">Housekeeping</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab 2: Live Reservations Queue */}
              {activeTab === 'reservations' && overview && (
                <div className="mt-6 space-y-3">
                  {overview.reservations.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#6B655C] dark:text-[#9D968A]">
                      No reservations recorded yet. Create a booking from the main page to test real-time PMS status updates.
                    </p>
                  ) : (
                    overview.reservations.map((res) => (
                      <div
                        key={res.id}
                        className="flex flex-col gap-3 rounded-lg border border-[#E5E0D5] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#0D0D0F] p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="text-xs">
                          <p className="font-mono font-semibold tabular-nums text-[#8C6621] dark:text-[#E5C270]">
                            {res.confirmationCode} · Room {res.assignedRoomNumber} ({res.roomClassName})
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[#141311] dark:text-[#F5F2EB]">
                            {res.guestName} · {res.guestPhone}
                          </p>
                          <p className="mt-0.5 font-mono text-[#6B655C] dark:text-[#A39C90] tabular-nums">
                            {res.checkIn} → {res.checkOut} · {formatNaira(res.totalAmount)} ·{' '}
                            {res.paymentMethod === 'card' ? 'Card' : 'Transfer'}
                            {res.paymentReference ? ` (Ref: ${res.paymentReference})` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            aria-label={`Payment status for ${res.confirmationCode}`}
                            value={res.paymentStatus || 'pending_verification'}
                            onChange={(e) =>
                              handleReservationStatus(res.id, {
                                paymentStatus: e.target.value as PaymentStatus,
                              })
                            }
                            className="min-h-[40px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#161619] px-3 py-1.5 text-xs font-medium text-[#141311] dark:text-[#F5F2EB]"
                          >
                            <option value="pending_verification">Transfer Unverified</option>
                            <option value="pay_on_arrival">Card at Desk</option>
                            <option value="paid">Paid &amp; Verified</option>
                          </select>

                          <select
                            aria-label={`Status for ${res.confirmationCode}`}
                            value={res.status}
                            onChange={(e) =>
                              handleReservationStatus(res.id, {
                                status: e.target.value as ReservationStatus,
                              })
                            }
                            className="min-h-[40px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#161619] px-3 py-1.5 text-xs font-medium text-[#141311] dark:text-[#F5F2EB]"
                          >
                            <option value="confirmed">Confirmed</option>
                            <option value="room_assigned">Room Assigned</option>
                            <option value="checked_in">Checked In</option>
                            <option value="checked_out">Checked Out</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 3: External PMS Integration Bridge & Exports */}
              {activeTab === 'sync' && overview && (
                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <form onSubmit={handleSaveConfig} className="space-y-4">
                    <h3 className="font-serif text-xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                      Outbound PMS Webhook Bridge
                    </h3>
                    <div>
                      <label htmlFor="pms-provider" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                        PMS Software / Provider Name
                      </label>
                      <input
                        id="pms-provider"
                        type="text"
                        value={providerName}
                        onChange={(e) => setProviderName(e.target.value)}
                        placeholder="e.g. Cloudbeds, Opera PMS, Hotelogix"
                        className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-xs text-[#141311] dark:text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="pms-webhook" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                        External PMS Webhook URL (HTTPS)
                      </label>
                      <input
                        id="pms-webhook"
                        type="url"
                        value={webhookUrl}
                        onChange={(e) => setWebhookUrl(e.target.value)}
                        placeholder="https://pms.yourhotel.com/webhooks/zioelite"
                        className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-xs font-mono text-[#141311] dark:text-[#F5F2EB]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] rounded-md bg-[#141311] dark:bg-[#C89B3C] px-5 py-2 text-xs font-semibold text-white dark:text-[#0B0B0C]"
                    >
                      Save PMS Bridge Settings
                    </button>

                    <div className="border-t border-[#ECE7DD] dark:border-[#242320] pt-4">
                      <p className="text-xs font-semibold text-[#141311] dark:text-[#F5F2EB]">
                        Download PMS Data Feeds
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadExport('ics')}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] px-3.5 py-2 text-xs font-medium text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Export iCal (.ics)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadExport('csv')}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] px-3.5 py-2 text-xs font-medium text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Export CSV
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="space-y-4">
                    <h3 className="font-serif text-xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                      Inbound PMS Endpoints &amp; Sync Log
                    </h3>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2 rounded-md border border-[#E5E0D5] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#0D0D0F] px-3 py-2">
                        <span className="truncate font-mono text-[#5C574F] dark:text-[#B3ACA0]">
                          POST {origin}/api/pms/webhook
                        </span>
                        <button
                          type="button"
                          onClick={() => copyEndpoint('webhook', `${origin}/api/pms/webhook`)}
                          className="shrink-0 text-[#8C6621] dark:text-[#E5C270]"
                          aria-label="Copy webhook URL"
                        >
                          {copiedKey === 'webhook' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-[#6B655C] dark:text-[#9D968A]">
                        Include header <code className="font-mono">X-PMS-Webhook-Secret</code> matching your server secret to push real-time room assignments from Opera, Cloudbeds, or front-desk software.
                      </p>
                    </div>

                    <div className="max-h-48 space-y-2 overflow-y-auto border-t border-[#ECE7DD] dark:border-[#242320] pt-3">
                      {overview.pmsLogs.map((log) => (
                        <div key={log.id} className="text-xs text-[#4F4A42] dark:text-[#C5BEB2]">
                          <span className="font-mono text-[10px] text-[#8C6621] dark:text-[#D8B15B]">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {log.direction}
                          </span>
                          <p className="mt-0.5">{log.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: Broadcast Live Special Event Notification */}
              {activeTab === 'events' && (
                <form onSubmit={handleBroadcastEvent} className="mt-6 max-w-xl space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#141311] dark:text-[#F5F2EB]">
                    <Bell className="h-4 w-4 text-[#8C6621] dark:text-[#D8B15B]" aria-hidden="true" />
                    <span>Publish Special Event Push Notification</span>
                  </div>
                  <p className="text-xs text-[#5C574F] dark:text-[#A9A295]">
                    New events immediately appear on the website and trigger live push notifications to connected guests.
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="evt-title" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                        Event Title
                      </label>
                      <input
                        id="evt-title"
                        type="text"
                        required
                        value={evtTitle}
                        onChange={(e) => setEvtTitle(e.target.value)}
                        placeholder="e.g. Saturday Jazz & Fresh Grill at Bush Bar"
                        className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-xs text-[#141311] dark:text-[#F5F2EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="evt-venue" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                        Venue
                      </label>
                      <select
                        id="evt-venue"
                        value={evtVenue}
                        onChange={(e) => setEvtVenue(e.target.value as 'Bush Bar' | 'VIP Bar' | 'Restaurant')}
                        className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-xs text-[#141311] dark:text-[#F5F2EB]"
                      >
                        <option value="Bush Bar">Bush Bar</option>
                        <option value="VIP Bar">VIP Bar</option>
                        <option value="Restaurant">Restaurant</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="evt-schedule" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                        Schedule
                      </label>
                      <input
                        id="evt-schedule"
                        type="text"
                        value={evtSchedule}
                        onChange={(e) => setEvtSchedule(e.target.value)}
                        className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-xs text-[#141311] dark:text-[#F5F2EB]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="evt-desc" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                        Event Details
                      </label>
                      <textarea
                        id="evt-desc"
                        rows={3}
                        required
                        value={evtDesc}
                        onChange={(e) => setEvtDesc(e.target.value)}
                        placeholder="Describe dining specials, music, or guest perks..."
                        className="mt-1.5 w-full rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-xs text-[#141311] dark:text-[#F5F2EB]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-md bg-[#C89B3C] px-5 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-[#D8B15B]"
                  >
                    Broadcast Push Alert to Guests
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
