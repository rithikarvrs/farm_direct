import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, Tractor, ShoppingBag, Trees, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiError } from '../lib/api';

const DEMO_ACCOUNTS = [
  { label: 'Farmer & Buyer', email: 'farmer@uzhavanhub.in', pass: 'Demo@1234', icon: Sprout },
  { label: 'Customer', email: 'customer@uzhavanhub.in', pass: 'Demo@1234', icon: ShoppingBag },
  { label: 'Equipment Owner', email: 'owner@uzhavanhub.in', pass: 'Demo@1234', icon: Tractor },
  { label: 'Gardener', email: 'gardener@uzhavanhub.in', pass: 'Demo@1234', icon: Trees },
  { label: 'Admin', email: 'admin@uzhavanhub.in', pass: 'Admin@Uzhavan2026', icon: Shield },
];

export function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [serverDemoCode, setServerDemoCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password);
      toast(`Welcome back, ${user.name}!`);
      if (user.profileCompleted === false) {
        navigate('/profile-setup');
      } else {
        navigate('/welcome');
      }
    } catch (err) {
      toast(getApiError(err, 'Login failed'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const requestReset = async () => {
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail });
      toast(data.message, 'info');
      if (data.demoResetCode) setServerDemoCode(data.demoResetCode);
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: resetEmail,
        resetCode,
        newPassword,
      });
      toast(data.message);
      setForgotOpen(false);
      setEmail(resetEmail);
      setServerDemoCode('');
    } catch (err) {
      toast(getApiError(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="card p-7">
          <div className="mb-5 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest">
              <Sprout className="h-6 w-6" />
            </span>
            <h1 className="mt-3 font-display text-2xl font-bold text-forest">Sign in to UzhavanHub</h1>
            <p className="text-sm text-slate-500">One account to buy, sell, rent & list equipment</p>
          </div>

          {!forgotOpen ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Email Address</label>
                <input required type="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="label">Password</label>
                <input required type="password" className="input" placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <button disabled={busy} type="submit" className="btn-primary w-full py-3">
                {busy ? 'Signing in…' : 'Sign In →'}
              </button>
              <div className="flex items-center justify-between text-xs">
                <button type="button" onClick={() => { setForgotOpen(true); setResetEmail(email); }} className="font-semibold text-pine hover:underline">
                  Forgot password?
                </button>
                <Link to="/register" className="font-semibold text-forest hover:underline">
                  Create account
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={submitReset} className="space-y-3">
              <h2 className="font-semibold text-forest">Reset Password (Demo Mode)</h2>
              <div>
                <label className="label">Account Email</label>
                <div className="flex gap-2">
                  <input className="input flex-1" type="email" required value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
                  <button type="button" onClick={requestReset} className="btn-outline px-3 text-xs">Get Code</button>
                </div>
              </div>
              {serverDemoCode && (
                <div className="rounded-xl bg-amber-50 p-2.5 text-xs text-amber-900">
                  Demo Mode code (no email server configured): <strong>{serverDemoCode}</strong>
                </div>
              )}
              <div>
                <label className="label">6-Digit Reset Code</label>
                <input className="input" required value={resetCode} onChange={(e) => setResetCode(e.target.value)} />
              </div>
              <div>
                <label className="label">New Password</label>
                <input className="input" type="password" minLength={6} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setForgotOpen(false)} className="btn-outline flex-1">Back</button>
                <button type="submit" className="btn-primary flex-1">Update Password</button>
              </div>
            </form>
          )}
        </div>

        <div className="card bg-forest p-7 text-white">
          <h2 className="font-display text-xl font-bold text-mint">Quick Demo Accounts</h2>
          <p className="mt-1 text-xs text-white/75">
            Every account supports buying, selling, renting & listing equipment. Click any account below to autofill:
          </p>
          <div className="mt-5 space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                  setForgotOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 text-left transition hover:bg-white/20"
              >
                <acc.icon className="h-5 w-5 text-harvest" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{acc.label}</div>
                  <div className="truncate text-xs text-mint/80">{acc.email}</div>
                </div>
                <span className="text-xs font-semibold text-harvest">Use →</span>
              </button>
            ))}
          </div>
          <p className="mt-5 text-[11px] text-white/60">
            Passwords are hashed using bcrypt. JWT tokens protect private routes and ownership rules on the backend.
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast('Password and Confirm Password do not match.', 'error');
      return;
    }
    setBusy(true);
    try {
      await register({ name, email, phone, password, confirmPassword, roles: ['customer'] });
      toast('Registration successful! Let’s set up your profile.');
      navigate('/profile-setup');
    } catch (err) {
      toast(getApiError(err, 'Registration failed'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="card p-7">
        <div className="mb-5 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest">
            <UserCheck className="h-6 w-6" />
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold text-forest">Create Your Account</h1>
          <p className="mt-1 text-sm text-slate-500">
            One unified account — buy, sell, rent & list equipment freely. Next step: profile setup!
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input required className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Karthik Vel" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Email Address *</label>
              <input required type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </div>
            <div>
              <label className="label">Phone Number *</label>
              <input required className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98..." />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Password (min 6 chars) *</label>
              <input required minLength={6} type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create password" />
            </div>
            <div>
              <label className="label">Confirm Password *</label>
              <input required minLength={6} type="password" className="input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat password" />
            </div>
          </div>

          <button disabled={busy} type="submit" className="btn-primary w-full py-3">
            {busy ? 'Creating Account…' : 'Register & Create Profile →'}
          </button>
          <p className="text-center text-xs text-slate-500">
            Already registered? <Link to="/login" className="font-semibold text-forest hover:underline">Sign in here</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
