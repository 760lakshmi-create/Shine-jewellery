import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { Activity, ArrowRight, Check, Clock3, LogOut, MapPin, Navigation, PackageCheck, Pencil, RefreshCw, Sparkles, Truck, Wallet, X } from 'lucide-react';

const API = '/api';
class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

type Assignment = {
  _id: string;
  decision: 'offered' | 'accepted' | 'rejected' | 'cancelled';
  status: 'assigned' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'customer_rejected';
  payoutAmount: number;
  paymentStatus: 'pending' | 'paid';
  createdAt: string;
  deliveredAt?: string;
  pickupDate?: string;
  order: {
    _id: string;
    customer: { firstName: string; lastName: string; email: string; address: string; city: string; postalCode: string };
    items: { name: string; quantity: number }[];
    total: number;
    trackingNo?: string;
    courierName?: string;
  };
};
type Rider = { id: string; name: string; email: string; phone?: string; address?: { line1?: string; city?: string; postalCode?: string } };
type RiderStats = { total: number; available: number };
const money = (amount: number) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

async function api<T>(path: string, token: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers },
  });
  const responseText = await response.text();
  let result: any = {};
  if (responseText) {
    try { result = JSON.parse(responseText); }
    catch { throw new Error(`Server returned an invalid response (HTTP ${response.status}). Restart the server and try again.`); }
  } else if (response.ok) {
    throw new Error('Server returned an empty response. Restart the server and try again.');
  }
  if (!response.ok) throw new ApiError(result.message || 'Request failed.', response.status);
  return result;
}

export default function DeliveryDashboard() {
  const [, setLocation] = useLocation();
  const [token, setToken] = useState(() => localStorage.getItem('shine_delivery_token') || '');
  const [rider, setRider] = useState<Rider | null>(() => {
    try { return JSON.parse(localStorage.getItem('shine_delivery_boy') || 'null'); } catch { return null; }
  });
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [otpValues, setOtpValues] = useState<Record<string, string>>({});
  const [otpSent, setOtpSent] = useState<Record<string, boolean>>({});
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [signupAddress, setSignupAddress] = useState('');
  const [signupCity, setSignupCity] = useState('');
  const [signupPincode, setSignupPincode] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [riderStats, setRiderStats] = useState<RiderStats>({ total: 0, available: 0 });
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [editProfile, setEditProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({ name: '', phone: '', line1: '', city: '', postalCode: '' });

  const load = async (session = token) => {
    if (!session) return;
    setLoading(true);
    try {
      const [profile, jobs] = await Promise.all([
        api<Rider>('/delivery/me', session), api<Assignment[]>('/delivery/assignments', session),
      ]);
      setRider(profile); setProfileDraft({ name: profile.name, phone: profile.phone || '', line1: profile.address?.line1 || '', city: profile.address?.city || '', postalCode: profile.address?.postalCode || '' }); setAssignments(jobs); setNotice('');
    } catch (error) {
      if (error instanceof Error && /sign in|session|inactive|invalid/i.test(error.message)) signOut();
      else setNotice(error instanceof Error ? error.message : 'Could not load deliveries.');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (token) {
      void load(token);
      const jobsInterval = window.setInterval(() => void load(token), 15000);
      return () => window.clearInterval(jobsInterval);
    }
    return undefined;
  }, [token]);

  useEffect(() => {
    const refreshStats = () => fetch(`${API}/delivery/stats`).then((response) => response.json()).then((stats) => setRiderStats(stats)).catch(() => {});
    refreshStats();
    const interval = window.setInterval(refreshStats, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const signOut = () => {
    localStorage.removeItem('shine_delivery_token'); localStorage.removeItem('shine_delivery_boy');
    setToken(''); setRider(null); setAssignments([]);
  };

  const signIn = async (event: FormEvent) => {
    event.preventDefault(); setNotice(''); setLoading(true);
    try {
      const response = await fetch(`${API}/delivery/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Sign in failed.');
      localStorage.setItem('shine_delivery_token', result.token);
      localStorage.setItem('shine_delivery_boy', JSON.stringify(result.deliveryBoy));
      setToken(result.token); setRider(result.deliveryBoy); await load(result.token);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Sign in failed.'); }
    finally { setLoading(false); }
  };

  const signUp = async (event: FormEvent) => {
    event.preventDefault(); setNotice(''); setLoading(true);
    try {
      const response = await fetch(`${API}/delivery/signup`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password, address: { line1: signupAddress.trim(), city: signupCity.trim(), postalCode: signupPincode.trim() }, location: { city: signupCity.trim(), postalCode: signupPincode.trim() } }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Account creation failed.');
      const statsResponse = await fetch(`${API}/delivery/stats`);
      if (statsResponse.ok) setRiderStats(await statsResponse.json());
      setPassword(''); setMode('login'); setNotice('Account created. Sign in with your email and password.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Account creation failed.'); }
    finally { setLoading(false); }
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = await api<{ rider: Rider }>('/delivery/profile', token, { method: 'PATCH', body: JSON.stringify({ name: profileDraft.name, phone: profileDraft.phone, address: { line1: profileDraft.line1, city: profileDraft.city, postalCode: profileDraft.postalCode } }) });
      setRider(result.rider); setProfileDraft({ name: result.rider.name, phone: result.rider.phone || '', line1: result.rider.address?.line1 || '', city: result.rider.address?.city || '', postalCode: result.rider.address?.postalCode || '' });
      localStorage.setItem('shine_delivery_boy', JSON.stringify({ id: result.rider.id, name: result.rider.name, email: result.rider.email }));
      setEditProfile(false); setNotice('Profile updated successfully.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not update profile.'); }
  };

  const act = async (job: Assignment, path: string, body: Record<string, string>) => {
    try { await api(`/delivery/assignments/${job._id}/${path}`, token, { method: 'PATCH', body: JSON.stringify(body) }); await load(); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not update delivery.'); }
  };

  const sendDeliveryOtp = async (job: Assignment) => {
    try {
      const result = await api<{ message: string }>(`/delivery/assignments/${job._id}/otp`, token, { method: 'POST' });
      setOtpSent((values) => ({ ...values, [job._id]: true }));
      setNotice(result.message);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        setOtpSent((values) => ({ ...values, [job._id]: true }));
        setNotice(`${error.message} The OTP entry is ready below; check the customer’s email and spam folder.`);
        return;
      }
      setNotice(error instanceof Error ? error.message : 'Could not send the delivery OTP.');
    }
  };

  const verifyDeliveryOtp = async (job: Assignment) => {
    try {
      const result = await api<{ message: string }>(`/delivery/assignments/${job._id}/verify-otp`, token, {
        method: 'POST', body: JSON.stringify({ otp: otpValues[job._id] || '' }),
      });
      setOtpValues((values) => ({ ...values, [job._id]: '' }));
      setOtpSent((values) => ({ ...values, [job._id]: false }));
      await load();
      setNotice(result.message);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not verify the delivery OTP.'); }
  };

  const cancelDelivery = async (job: Assignment) => {
    if (!window.confirm('Cancel this delivery attempt? The customer order will stay active for reassignment.')) return;
    try {
      const result = await api<{ message: string }>(`/delivery/assignments/${job._id}/cancel`, token, { method: 'PATCH' });
      await load();
      setNotice(result.message);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not cancel this delivery.'); }
  };

  const active = useMemo(() => assignments.filter((job) => job.decision === 'accepted' && !['delivered', 'customer_rejected'].includes(job.status)), [assignments]);
  const offers = useMemo(() => assignments.filter((job) => job.decision === 'offered'), [assignments]);
  const history = useMemo(() => assignments.filter((job) => ['rejected', 'cancelled'].includes(job.decision) || ['delivered', 'customer_rejected'].includes(job.status)), [assignments]);
  const completedPayout = history.filter((job) => job.status === 'delivered').reduce((sum, job) => sum + job.payoutAmount, 0);
  const stats = [
    { value: offers.length, label: 'New offers', Icon: PackageCheck },
    { value: active.length, label: 'Active deliveries', Icon: Truck },
    { value: history.filter((job) => job.status === 'delivered').length, label: 'Completed', Icon: Check },
    { value: money(completedPayout), label: 'Earned delivery pay', Icon: Wallet },
  ];
  const jumpTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (!token) return <div className="min-h-screen bg-[#f1eee4] text-[#29241f] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-lg rounded-[22px] bg-[#fbf9f3] border border-[#e5dfd4] p-8 md:p-12 shadow-sm">
      <button onClick={() => setLocation('/')} className="text-[10px] uppercase tracking-[0.28em] text-[#a6814f]">Shine Jewelry</button>
      <Truck className="w-7 h-7 text-[#a6814f] mt-12 mb-5" strokeWidth={1.4} />
      <p className="text-[10px] uppercase tracking-[0.25em] text-[#a6814f]">Delivery partner access</p>
      <h1 className="font-serif text-4xl mt-2">{mode === 'login' ? 'Rider sign in' : 'Join as a rider'}</h1>
      <p className="text-sm text-[#887d72] mt-3">{mode === 'login' ? 'Sign in to manage offers, active deliveries and payouts.' : 'Create your delivery partner account to receive order offers.'}</p>
      <div className="grid grid-cols-2 gap-px bg-[#ded5ca] border border-[#ded5ca] my-6"><div className="bg-[#f6f2ec] p-3"><p className="text-[9px] uppercase tracking-widest text-[#887d72]">Delivery partners</p><p className="font-serif text-xl mt-1">{riderStats.total}</p></div><div className="bg-[#f6f2ec] p-3"><p className="text-[9px] uppercase tracking-widest text-[#887d72]">Available now</p><p className="font-serif text-xl mt-1">{riderStats.available}</p></div></div>
      <form onSubmit={mode === 'login' ? signIn : signUp} className="space-y-4">
        {mode === 'signup' && <input required minLength={2} autoComplete="name" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-transparent border border-[#ded5ca] p-4 text-sm outline-none focus:border-[#a6814f]" />}
        {mode === 'signup' && <>
          <input required autoComplete="street-address" placeholder="Address" value={signupAddress} onChange={(e) => setSignupAddress(e.target.value)} className="w-full bg-transparent border border-[#ded5ca] p-4 text-sm outline-none focus:border-[#a6814f]" />
          <div className="grid grid-cols-2 gap-3">
            <input required autoComplete="address-level2" placeholder="City" value={signupCity} onChange={(e) => setSignupCity(e.target.value)} className="w-full bg-transparent border border-[#ded5ca] p-4 text-sm outline-none focus:border-[#a6814f]" />
            <input required inputMode="numeric" pattern="[0-9]{5,6}" maxLength={6} autoComplete="postal-code" placeholder="Pincode" value={signupPincode} onChange={(e) => setSignupPincode(e.target.value.replace(/\D/g, '').slice(0, 6))} className="w-full bg-transparent border border-[#ded5ca] p-4 text-sm outline-none focus:border-[#a6814f]" />
          </div>
        </>}
        <input required type="email" autoComplete="username" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-transparent border border-[#ded5ca] p-4 text-sm outline-none focus:border-[#a6814f]" />
        <input required minLength={mode === 'signup' ? 8 : undefined} type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? 'Password (at least 8 characters)' : 'Password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-transparent border border-[#ded5ca] p-4 text-sm outline-none focus:border-[#a6814f]" />
        {notice && <p role="alert" className={`text-sm ${notice.startsWith('Account created') ? 'text-emerald-700' : 'text-red-700'}`}>{notice}</p>}
        <button disabled={loading} className="w-full bg-[#2d2925] text-white py-4 text-xs uppercase tracking-[0.2em] disabled:opacity-60">{loading ? 'Please wait…' : mode === 'login' ? 'Open delivery desk' : 'Create delivery account'}</button>
      </form>
      <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setNotice(''); }} className="mt-5 text-sm text-[#a6814f] underline underline-offset-4">{mode === 'login' ? 'New delivery partner? Create account' : 'Already registered? Sign in'}</button>
    </div>
  </div>;

  return <div className="flex h-screen flex-col overflow-hidden bg-[#f1eee4] text-[#29251f]">
    <header className="z-10 flex shrink-0 items-center justify-between border-b border-[#e2dacf] bg-[#f1eee4]/95 px-4 py-4 backdrop-blur md:px-8">
      <div><p className="text-[9px] uppercase tracking-[0.24em] text-[#927b51]">Shine Jewelry / Delivery desk</p><h1 className="mt-1 font-serif text-xl font-semibold sm:text-2xl">Welcome, {rider?.name || 'Rider'}</h1><p className="mt-1 text-[10px] text-[#81796e]">Deliveries sync automatically every 15 seconds.</p></div>
      <div className="flex items-center gap-1.5 sm:gap-3"><button onClick={() => setEditProfile(true)} className="flex items-center gap-2 rounded-xl border border-[#ded6ca] bg-[#fbf9f3] px-3 py-2 text-[9px] uppercase tracking-widest text-[#6d5a38] sm:text-xs"><Pencil className="w-4 h-4" /><span>Edit profile</span></button><button onClick={() => load()} aria-label="Refresh" className="rounded-xl border border-[#ded6ca] bg-[#fbf9f3] p-2 text-[#6d5a38] hover:bg-white"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button><button onClick={signOut} className="flex items-center gap-2 rounded-xl border border-[#ded6ca] bg-[#fbf9f3] px-3 py-2 text-[9px] uppercase tracking-widest text-[#6d5a38] sm:text-xs"><LogOut className="w-4 h-4" /><span className="hidden sm:inline">Sign out</span></button></div>
    </header>
    <main className="min-h-0 w-full flex-1 overflow-y-auto px-4 py-5 md:px-8 md:py-7"><div className="mx-auto max-w-6xl">
      {notice && <div role="alert" className="mb-4 rounded-xl border border-[#e8cfc5] bg-[#fbf0eb] p-3 text-sm text-[#814637]">{notice}</div>}
      <section className="relative mb-5 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#332e27] via-[#3b342a] to-[#594b35] p-5 text-[#f8f5ef] shadow-[0_12px_28px_rgba(54,45,31,.13)] sm:p-7 lg:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border border-[#cfb47d]/20"/><div className="pointer-events-none absolute -right-2 -top-8 h-40 w-40 rounded-full border border-[#cfb47d]/15"/><div className="pointer-events-none absolute bottom-0 right-28 h-28 w-28 translate-y-1/2 rounded-full bg-[#c5a46b]/10 blur-xl"/>
        <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_230px] md:items-center"><div><div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1.5 rounded-full border border-[#d8c08f]/25 bg-white/5 px-2.5 py-1 text-[9px] uppercase tracking-[.16em] text-[#e0c995]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b7c28f]"/>On the delivery desk</span><span className="text-[9px] text-[#c6bda9]">Syncing every 15 sec</span></div><h2 className="mt-4 max-w-xl font-serif text-[27px] leading-tight tracking-tight sm:text-4xl">Your delivery day,<br className="hidden sm:block"/> in motion.</h2><p className="mt-2 max-w-md text-xs leading-5 text-[#ded7ca] sm:text-sm">Keep each handoff clear, from the first offer to the customer confirmation.</p><div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] text-[#d5cbb7]"><span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-2"><Navigation size={12} className="text-[#d2b982]"/>{rider?.address?.city || 'Your delivery area'}</span><span className="rounded-lg bg-white/5 px-2.5 py-2">{new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</span></div><button onClick={() => jumpTo(offers.length ? 'delivery-offers' : 'active-deliveries')} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#e9d7ad] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#3d3426] transition hover:bg-[#f5e7c5]">{offers.length ? `Review ${offers.length} new offer${offers.length === 1 ? '' : 's'}` : active.length ? 'Continue active delivery' : 'View delivery history'}<ArrowRight size={14}/></button></div><div className="relative rounded-[18px] border border-white/10 bg-white/[.06] p-4 backdrop-blur-sm"><div className="flex items-center justify-between"><p className="text-[9px] uppercase tracking-[.18em] text-[#d3c49f]">Today's route</p><Activity size={15} className="text-[#d6bd83]"/></div><div className="mt-3 flex items-end justify-between"><div><p className="font-serif text-4xl">{active.length}</p><p className="mt-1 text-[10px] text-[#d5cbb7]">active {active.length === 1 ? 'delivery' : 'deliveries'}</p></div><div className="text-right"><p className="font-serif text-2xl text-[#e8d4a5]">{offers.length}</p><p className="mt-1 text-[9px] text-[#d5cbb7]">waiting offers</p></div></div><div className="mt-4 flex items-center gap-1.5">{[0,1,2,3,4,5,6,7,8,9,10,11].map((bar) => <span key={bar} className={`h-1 flex-1 rounded-full ${bar < Math.min(12, active.length * 3 + offers.length) ? 'bg-[#d5ba7e]' : 'bg-white/15'}`}/>)}</div><p className="mt-2 text-[9px] text-[#bdb29d]">{active.length + offers.length ? 'Your queue is ready for the next step.' : 'Ready when your next offer arrives.'}</p></div></div>
      </section>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1"><button onClick={() => jumpTo('delivery-offers')} className="shrink-0 rounded-full border border-[#e2dacf] bg-[#fbf9f3] px-3.5 py-2 text-[9px] uppercase tracking-wider text-[#6f6044] hover:bg-white">Offers <span className="ml-1 text-[#9a7a48]">{offers.length}</span></button><button onClick={() => jumpTo('active-deliveries')} className="shrink-0 rounded-full border border-[#e2dacf] bg-[#fbf9f3] px-3.5 py-2 text-[9px] uppercase tracking-wider text-[#6f6044] hover:bg-white">Active <span className="ml-1 text-[#9a7a48]">{active.length}</span></button><button onClick={() => jumpTo('delivery-history')} className="shrink-0 rounded-full border border-[#e2dacf] bg-[#fbf9f3] px-3.5 py-2 text-[9px] uppercase tracking-wider text-[#6f6044] hover:bg-white">History & payouts</button></div>
      <section className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ value, label, Icon }) => <div key={label} className="rounded-[18px] border border-[#e5dfd4] bg-[#fbf9f3] p-4 shadow-[0_2px_8px_rgba(58,48,35,.035)] sm:p-5"><Icon className="mb-3 h-5 w-5 text-[#947e57]" strokeWidth={1.4} /><p className="text-[9px] uppercase tracking-widest text-[#81796e]">{label}</p><p className="mt-1.5 font-serif text-2xl font-semibold sm:text-[28px]">{value}</p></div>)}
      </section>
      <Section id="delivery-offers" title="Delivery offers" badge={offers.length} icon={<Clock3 className="w-4 h-4" />} empty="No new delivery offers.">
        {offers.map((job) => <JobCard key={job._id} job={job} footer={<div className="flex gap-2"><button onClick={() => act(job, 'decision', { decision: 'accepted' })} className="rounded-xl bg-[#8b6d38] px-4 py-2 text-xs font-semibold uppercase tracking-widest text-white shadow-sm transition hover:bg-[#72582d]"><Check className="w-3.5 h-3.5 inline mr-2" />Accept</button><button onClick={() => act(job, 'decision', { decision: 'rejected' })} className="rounded-xl border border-[#ded5ca] bg-[#fffdf8] px-4 py-2 text-xs uppercase tracking-widest text-[#625d54] hover:bg-[#f5f0e6]"><X className="w-3.5 h-3.5 inline mr-2" />Reject</button></div>} />)}
      </Section>
      <Section id="active-deliveries" title="Active deliveries" icon={<Truck className="w-4 h-4" />} empty="Accepted deliveries will appear here.">
        {active.map((job) => {
          const footer = job.status === 'out_for_delivery'
            ? <div className="flex flex-wrap items-center gap-2">{otpSent[job._id] && <input inputMode="numeric" maxLength={6} value={otpValues[job._id] || ''} onChange={(event) => setOtpValues((values) => ({ ...values, [job._id]: event.target.value.replace(/\D/g, '').slice(0, 6) }))} placeholder="6-digit OTP" aria-label="Delivery OTP" className="w-28 border border-[#ded5ca] px-3 py-2 text-sm tracking-widest"/>}<button onClick={() => void (otpSent[job._id] ? verifyDeliveryOtp(job) : sendDeliveryOtp(job))} disabled={otpSent[job._id] && (otpValues[job._id] || '').length !== 6} className="rounded-xl bg-[#302b25] text-white px-3 py-2 text-[10px] uppercase tracking-widest hover:bg-[#4a4033] disabled:opacity-50">{otpSent[job._id] ? 'Verify & Deliver' : 'Send OTP'}</button>{otpSent[job._id] && <button onClick={() => void sendDeliveryOtp(job)} className="rounded-xl border border-[#ded5ca] px-3 py-2 text-[10px] uppercase tracking-widest">Resend OTP</button>}<button onClick={() => void cancelDelivery(job)} className="rounded-xl border border-[#e8cfc5] bg-[#fff9f6] text-red-700 px-3 py-2 text-[10px] uppercase tracking-widest">Cancel Delivery</button></div>
            : <div className="flex flex-wrap items-center gap-3"><span className="text-xs uppercase tracking-wider text-[#887d72]">{job.status.replaceAll('_', ' ')}</span><button disabled={!job.pickupDate} onClick={() => act(job, 'status', { status: 'out_for_delivery' })} className="rounded-xl bg-[#302b25] text-white px-4 py-2 text-xs uppercase tracking-widest hover:bg-[#4a4033] disabled:opacity-50">{job.pickupDate ? 'Start delivery' : 'Waiting for seller pickup'}</button></div>;
          return <JobCard key={job._id} job={job} footer={footer} />;
        })}
      </Section>
      <Section id="delivery-history" title="Delivery history & payouts" icon={<Wallet className="w-4 h-4" />} empty="Completed deliveries and payout records will appear here.">
        {history.map((job) => <JobCard key={job._id} job={job} compact footer={<div className="text-right"><p className="font-serif text-lg">{money(job.payoutAmount)}</p><p className={`text-[10px] uppercase tracking-widest mt-1 ${job.decision === 'cancelled' ? 'text-[#887d72]' : job.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-[#a6814f]'}`}>{job.decision === 'cancelled' ? 'Cancelled · no payout' : job.paymentStatus === 'paid' ? 'Paid' : job.status === 'customer_rejected' ? 'Customer declined' : 'Payout pending'}</p></div>} />)}
      </Section>
    </div></main>
    {editProfile&&<div className="fixed inset-0 z-40 bg-black/40 grid place-items-center p-4"><form onSubmit={saveProfile} className="w-full max-w-lg bg-[#fbfaf7] p-6 md:p-8 max-h-[90vh] overflow-y-auto"><div className="flex justify-between items-start"><div><p className="text-[10px] uppercase tracking-widest text-[#a6814f]">Delivery partner</p><h2 className="font-serif text-2xl mt-1">Edit profile</h2><p className="text-xs text-[#82776c] mt-1">{rider?.email}</p></div><button type="button" onClick={()=>setEditProfile(false)} aria-label="Close"><X/></button></div><label className="block text-xs uppercase tracking-widest mt-5">Full name<input required minLength={2} value={profileDraft.name} onChange={e=>setProfileDraft({...profileDraft,name:e.target.value})} className="block w-full border border-[#ded5ca] bg-white p-3 mt-2 text-sm normal-case tracking-normal"/></label><label className="block text-xs uppercase tracking-widest mt-4">Phone<input type="tel" value={profileDraft.phone} onChange={e=>setProfileDraft({...profileDraft,phone:e.target.value})} className="block w-full border border-[#ded5ca] bg-white p-3 mt-2 text-sm normal-case tracking-normal"/></label><label className="block text-xs uppercase tracking-widest mt-4">Address<input required value={profileDraft.line1} onChange={e=>setProfileDraft({...profileDraft,line1:e.target.value})} className="block w-full border border-[#ded5ca] bg-white p-3 mt-2 text-sm normal-case tracking-normal"/></label><div className="grid grid-cols-2 gap-3 mt-4"><label className="text-xs uppercase tracking-widest">City<input required value={profileDraft.city} onChange={e=>setProfileDraft({...profileDraft,city:e.target.value})} className="block w-full border border-[#ded5ca] bg-white p-3 mt-2 text-sm normal-case tracking-normal"/></label><label className="text-xs uppercase tracking-widest">Pincode<input required inputMode="numeric" pattern="[0-9]{5,6}" maxLength={6} value={profileDraft.postalCode} onChange={e=>setProfileDraft({...profileDraft,postalCode:e.target.value.replace(/\D/g,'').slice(0,6)})} className="block w-full border border-[#ded5ca] bg-white p-3 mt-2 text-sm normal-case tracking-normal"/></label></div><div className="flex justify-end gap-3 mt-6"><button type="button" onClick={()=>setEditProfile(false)} className="border border-[#ded5ca] px-5 py-3 text-xs">Cancel</button><button className="bg-[#302b25] text-white px-6 py-3 text-xs uppercase tracking-widest">Save profile</button></div></form></div>}
  </div>;
}

function Section({ id, title, icon, empty, children, badge }: { id: string; title: string; icon: ReactNode; empty: string; children: ReactNode; badge?: number }) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return <section id={id} className="mb-5 scroll-mt-5"><div className="mb-3 flex items-center gap-3 text-[#947e57]">{icon}<h2 className="font-serif text-xl font-semibold text-[#29241f]">{title}</h2>{badge !== undefined && <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#8b6d38] px-2 py-1 text-[10px] font-bold text-white shadow-sm">{badge}</span>}</div><div className="overflow-hidden rounded-[18px] border border-[#e5dfd4] bg-[#fbf9f3] shadow-[0_2px_8px_rgba(58,48,35,.035)] divide-y divide-[#ebe5da]">{hasChildren ? children : <p className="p-6 text-sm text-[#887d72]">{empty}</p>}</div></section>;
}

function JobCard({ job, footer, compact = false }: { job: Assignment; footer: ReactNode; compact?: boolean }) {
  const order = job.order;
  return <article className={`p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${compact ? 'py-4' : ''} ${job.decision === 'offered' ? 'border-l-4 border-l-[#ad8a4d] bg-gradient-to-r from-[#f6efdf] to-[#fffdf8]' : ''}`}>
    <div className="min-w-0"><div className="flex flex-wrap items-center gap-3"><p className={`font-medium ${job.decision === 'offered' ? 'text-base font-semibold text-[#342d21]' : ''}`}>Order #{order._id.slice(-7).toUpperCase()}</p><span className={`text-[10px] uppercase tracking-widest ${job.decision === 'offered' ? 'rounded-full bg-[#ead7ac] px-2.5 py-1 font-bold text-[#6a5023]' : 'text-[#a6814f]'}`}>{job.decision === 'offered' ? 'New delivery offer' : job.status.replaceAll('_', ' ')}</span></div>
      <p className="text-sm text-[#74695f] mt-1">{order.customer.firstName} {order.customer.lastName} · {order.items.reduce((count, item) => count + item.quantity, 0)} items</p>
      {!compact && <><p className="flex items-start gap-2 text-sm text-[#74695f] mt-3"><MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#a6814f]" />{order.customer.address}, {order.customer.city} {order.customer.postalCode}</p><p className="text-xs text-[#887d72] mt-2">Order value {money(order.total)} · Delivery pay {money(job.payoutAmount)}{order.courierName ? ` · ${order.courierName} ${order.trackingNo || ''}` : ''}</p>{job.pickupDate&&<p className="text-xs text-[#987548] mt-2">Seller confirmed pickup · {new Date(job.pickupDate).toLocaleString()}</p>}</>}
      {!compact && job.decision === 'accepted' && <DeliveryProgress status={job.status} />}
    </div><div className="shrink-0">{footer}</div>
  </article>;
}

function DeliveryProgress({ status }: { status: Assignment['status'] }) {
  const progress = status === 'delivered' ? 3 : status === 'out_for_delivery' ? 2 : status === 'picked_up' ? 1 : 0;
  return <div className="mt-4 max-w-md"><div className="mb-2 flex items-center justify-between text-[9px] uppercase tracking-wider text-[#81796e]"><span>Delivery progress</span><span className="text-[#8c744c]">Step {Math.min(progress + 1, 3)} of 3</span></div><div className="flex items-center gap-1.5">{['Pickup', 'On the way', 'Delivered'].map((stage, index) => <div key={stage} className="flex min-w-0 flex-1 items-center gap-1.5"><span className={`h-2 w-2 shrink-0 rounded-full ${index <= progress ? 'bg-[#9b8055] ring-2 ring-[#e8e0d0]' : 'bg-[#ddd8ce]'}`}/><span className={`truncate text-[9px] ${index <= progress ? 'font-medium text-[#685638]' : 'text-[#a29b90]'}`}>{stage}</span>{index < 2 && <span className={`h-px min-w-2 flex-1 ${index < progress ? 'bg-[#aa9161]' : 'bg-[#e1dbcf]'}`}/>}</div>)}</div></div>;
}
