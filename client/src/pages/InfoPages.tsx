import React, { useState } from 'react';
import { HelpCircle, Shield, FileText, Mail, Send } from 'lucide-react';
import { api, getApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const FAQS = [
  { q: 'Are payments real on UzhavanHub?', a: 'No. Checkout clearly operates in Demo Payment Mode (Cash on Delivery / Demo UPI / Demo Card). No real money is charged until a live gateway is integrated.' },
  { q: 'How are Farm Direct features preserved?', a: 'The original single-file Farm Direct app is untouched in legacy/farm-direct/ and root index.html. Its farmer/customer portals, nearby search, multi-farmer order splitting, and animated tracking bar were upgraded into a full-stack application.' },
  { q: 'How do AI Crop Detection, Weather, and Market Prices handle offline mode?', a: 'When API keys are missing or unreachable, each module explicitly labels its mode (Demo Mode / Sample Reference Dataset) rather than fabricating live predictions or prices.' },
  { q: 'How does equipment rental prevent double booking?', a: 'The backend checks date-range overlaps against all Confirmed bookings before accepting a booking request or confirming it.' },
];

export function AboutFaqPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [type, setType] = useState('feedback');

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to submit a support ticket or complaint.', 'info');
      return;
    }
    try {
      await api.post('/reports', { targetType: type, reason });
      toast('Submitted! Administrators will review your message.');
      setReason('');
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <div className="card bg-forest p-8 text-white">
        <h1 className="font-display text-3xl font-bold">About UzhavanHub</h1>
        <p className="mt-2 max-w-2xl text-sm text-mint/90">
          One Platform. Every Farming Need. UzhavanHub is a collaborative college-to-production smart agriculture platform evolving the original FarmDirect initiative into an end-to-end agricultural network.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-forest">
            <HelpCircle className="h-5 w-5 text-pine" /> Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {FAQS.map((f) => (
              <div key={f.q} className="border-b border-slate-100 pb-3 last:border-none">
                <h3 className="text-sm font-bold text-forest">{f.q}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{f.a}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-forest">
            <Mail className="h-5 w-5 text-pine" /> Help, Support & Reports
          </h2>
          <form onSubmit={submitReport} className="space-y-3">
            <div>
              <label className="label">Request Type</label>
              <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="feedback">General Feedback / Inquiry</option>
                <option value="complaint">Order / Rental Complaint</option>
                <option value="bug">Technical Issue</option>
                <option value="safety">Trust & Safety Report</option>
              </select>
            </div>
            <div>
              <label className="label">Details</label>
              <textarea required rows={4} className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Describe how we can help..." />
            </div>
            <button type="submit" className="btn-primary w-full">
              <Send className="h-4 w-4" /> Submit to Admin Team
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function LegalPage({ mode }: { mode: 'terms' | 'privacy' }) {
  const isTerms = mode === 'terms';
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="card space-y-4 p-8">
        <div className="flex items-center gap-2 text-pine">
          {isTerms ? <FileText className="h-6 w-6" /> : <Shield className="h-6 w-6" />}
          <h1 className="font-display text-3xl font-bold text-forest">
            {isTerms ? 'Terms of Use' : 'Privacy Policy'}
          </h1>
        </div>
        <p className="text-sm text-slate-600">
          {isTerms
            ? 'UzhavanHub operates as an educational collaborative platform. Checkout flows use Demo Payment Mode, and AI crop guidance is preliminary information only — always consult qualified agricultural specialists before applying treatments.'
            : 'User passwords are stored exclusively as salted bcrypt hashes. API keys remain server-side in environment variables. Uploaded images and account profiles are used solely to operate marketplace, rental, seed exchange, and community features.'}
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
          <li>Users must provide accurate product, rental, and contact details.</li>
          <li>Administrators may suspend accounts or remove posts that violate community guidelines.</li>
          <li>Government scheme links point directly to verified official portals for up-to-date eligibility rules.</li>
        </ul>
      </div>
    </div>
  );
}
