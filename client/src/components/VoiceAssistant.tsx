import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, Volume2, X, Languages } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface CommandHandler {
  patterns: RegExp[];
  description: string;
  action: (match: RegExpMatchArray) => string;
}

// Designed cleanly so Tamil voice command patterns ('ta-IN') can be plugged in next!
export default function VoiceAssistant({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { notifications, unreadCount } = useAuth();
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('Try saying: "Search tomatoes", "Open equipment", "Find seeds", or "Read notifications".');
  const [lang, setLang] = useState<'en-IN' | 'ta-IN'>('en-IN');
  const recRef = useRef<any>(null);

  if (!open) return null;

  const speak = (text: string) => {
    setReply(text);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN';
      window.speechSynthesis.speak(u);
    }
  };

  const commands: CommandHandler[] = [
    {
      patterns: [/(?:search|find|buy)\s+(?:product[s]?\s+)?(?:for\s+)?(.+)/i],
      description: 'Search marketplace products',
      action: (m) => {
        const q = m[1].trim();
        if (q.includes('seed')) {
          navigate(`/seed-exchange?q=${encodeURIComponent(q.replace(/seeds?/i, '').trim())}`);
          return `Opening seed exchange for ${q}.`;
        }
        if (q.includes('tractor') || q.includes('tiller') || q.includes('equipment') || q.includes('sprayer')) {
          navigate(`/equipment?q=${encodeURIComponent(q)}`);
          return `Searching equipment rental for ${q}.`;
        }
        navigate(`/marketplace?q=${encodeURIComponent(q)}`);
        return `Searching marketplace for ${q}.`;
      },
    },
    {
      patterns: [/marketplace|shop|products/i],
      description: 'Open Marketplace',
      action: () => { navigate('/marketplace'); return 'Opening the direct marketplace.'; },
    },
    {
      patterns: [/equipment|tractor|rent/i],
      description: 'Open Equipment Rental',
      action: () => { navigate('/equipment'); return 'Opening agricultural equipment rentals.'; },
    },
    {
      patterns: [/seed/i],
      description: 'Open Seed Exchange',
      action: () => { navigate('/seed-exchange'); return 'Opening the seed exchange platform.'; },
    },
    {
      patterns: [/garden|terrace/i],
      description: 'Open Community Gardens',
      action: () => { navigate('/community-garden'); return 'Opening community gardens.'; },
    },
    {
      patterns: [/disease|leaf|detect|ai/i],
      description: 'Open AI Crop Detection',
      action: () => { navigate('/disease-detection'); return 'Opening crop disease detection.'; },
    },
    {
      patterns: [/weather|rain|forecast/i],
      description: 'Open Weather',
      action: () => { navigate('/weather'); return 'Opening weather and farming alerts.'; },
    },
    {
      patterns: [/price|mandi|market/i],
      description: 'Open Market Prices',
      action: () => { navigate('/market-prices'); return 'Opening agricultural market prices.'; },
    },
    {
      patterns: [/calendar|plan/i],
      description: 'Open Crop Calendar',
      action: () => { navigate('/crop-calendar'); return 'Opening your crop calendar.'; },
    },
    {
      patterns: [/soil/i],
      description: 'Open Soil Health',
      action: () => { navigate('/soil-health'); return 'Opening soil health analyzer.'; },
    },
    {
      patterns: [/forum|community/i],
      description: 'Open Farmer Community',
      action: () => { navigate('/forum'); return 'Opening the farmer community forum.'; },
    },
    {
      patterns: [/scheme|government/i],
      description: 'Open Government Schemes',
      action: () => { navigate('/schemes'); return 'Opening government schemes portal.'; },
    },
    {
      patterns: [/dashboard|profile|home/i],
      description: 'Open Dashboard / Home',
      action: (m) => {
        if (m[0].toLowerCase().includes('home')) {
          navigate('/');
          return 'Navigating to home page.';
        }
        navigate('/dashboard');
        return 'Opening your dashboard.';
      },
    },
    {
      patterns: [/notification|alert|message/i],
      description: 'Read unread notifications',
      action: () => {
        if (!notifications.length) return 'You have no notifications right now.';
        const top = notifications.slice(0, 2).map((n) => n.title).join('. ');
        return `You have ${unreadCount} unread notifications. Latest: ${top}.`;
      },
    },
  ];

  const handleCommand = (text: string) => {
    setTranscript(text);
    for (const c of commands) {
      for (const re of c.patterns) {
        const match = text.match(re);
        if (match) {
          speak(c.action(match));
          return;
        }
      }
    }
    speak(`Sorry, I did not recognize "${text}". Try "open equipment", "search rice", or "weather".`);
  };

  const toggleListen = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      speak('Voice recognition is not supported in this browser. Please type a command below.');
      return;
    }
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = lang;
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      speak('Could not capture audio. Check microphone permission or type your command.');
    };
    rec.onresult = (e: any) => {
      const said = e.results?.[0]?.[0]?.transcript || '';
      if (said) handleCommand(said);
    };
    recRef.current = rec;
    rec.start();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-bold text-forest">Voice Assistant</h3>
            <p className="text-xs text-slate-500">Simple English (Tamil-ready architecture)</p>
          </div>
          <button onClick={onClose} aria-label="Close voice assistant" className="rounded-full p-2 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Languages className="h-4 w-4 text-pine" />
          <button
            onClick={() => setLang('en-IN')}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${lang === 'en-IN' ? 'bg-forest text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            English (Active)
          </button>
          <button
            onClick={() => {
              setLang('en-IN');
              setReply('Tamil voice command pack is planned for v2. Architecture uses pluggable locale handlers.');
            }}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-400"
          >
            தமிழ் (Planned v2)
          </button>
        </div>

        <div className="my-5 flex flex-col items-center">
          <button
            onClick={toggleListen}
            className={`flex h-20 w-20 items-center justify-center rounded-full shadow-card transition ${
              listening ? 'step-pulse bg-harvest text-white' : 'bg-forest text-white hover:bg-pine'
            }`}
            aria-label={listening ? 'Stop listening' : 'Start listening'}
          >
            {listening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
          </button>
          <span className="mt-2 text-xs font-semibold text-slate-500">
            {listening ? 'Listening… speak now' : 'Tap microphone to speak'}
          </span>
        </div>

        <div className="rounded-2xl bg-mint/35 p-3.5 text-sm text-forest">
          <div className="flex items-start gap-2">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
            <div>
              {transcript && <div className="mb-1 text-xs text-slate-500">You said: “{transcript}”</div>}
              <p>{reply}</p>
            </div>
          </div>
        </div>

        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (transcript.trim()) handleCommand(transcript.trim());
          }}
        >
          <input
            className="input flex-1"
            placeholder="Or type command (e.g. search rice)..."
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
          />
          <button className="btn-primary px-4" type="submit">Go</button>
        </form>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {['Search tomato', 'Open equipment', 'Find seeds', 'Weather', 'Read notifications'].map((chip) => (
            <button
              key={chip}
              onClick={() => handleCommand(chip)}
              className="rounded-full bg-cream px-2.5 py-1 text-xs font-medium text-forest hover:bg-sprout"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
