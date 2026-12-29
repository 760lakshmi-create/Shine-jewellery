import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowRight, Check, MapPin, Package, Pencil, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

type SavedAddress = { line1: string; city: string; postalCode: string };
const emptyAddress: SavedAddress = { line1: '', city: '', postalCode: '' };

export default function Profile() {
  const [, setLocation] = useLocation();
  const { user, logout } = useAuth();
  const [address, setAddress] = useState<SavedAddress>(emptyAddress);
  const [draft, setDraft] = useState<SavedAddress>(emptyAddress);
  const [editing, setEditing] = useState(false);
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem('shine_customer_token');
    if (!token) return;
    let active = true;
    setLoadingAddress(true);
    fetch('/api/customer/account-data', { headers: { Authorization: `Bearer ${token}` } })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Could not load your saved address.');
        return result;
      })
      .then(result => {
        if (!active) return;
        const saved = { line1: result.savedAddress?.line1 || '', city: result.savedAddress?.city || '', postalCode: result.savedAddress?.postalCode || '' };
        setAddress(saved);
        setDraft(saved);
      })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load your saved address.'); })
      .finally(() => { if (active) setLoadingAddress(false); });
    return () => { active = false; };
  }, [user]);

  if (!user) {
    return <div className="min-h-screen px-5 pb-24 pt-32 text-center sm:pt-36"><UserRound className="mx-auto mb-5 h-9 w-9 text-primary"/><h1 className="mb-5 font-serif text-4xl">Sign in to view your profile</h1><Link href="/login" className="inline-flex min-h-11 items-center border-b border-primary px-2 text-sm text-primary">Go to Login</Link></div>;
  }

  const saveAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingAddress(true); setError(''); setNotice('');
    try {
      const token = localStorage.getItem('shine_customer_token');
      if (!token) throw new Error('Please sign in again to save your address.');
      const response = await fetch('/api/customer/address', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(draft) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save your address.');
      const saved = { line1: result.savedAddress.line1, city: result.savedAddress.city, postalCode: result.savedAddress.postalCode };
      setAddress(saved); setDraft(saved); setEditing(false); setNotice('Delivery address saved to your account.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save your address.'); }
    finally { setSavingAddress(false); }
  };

  return <main className="min-h-screen bg-[#f7f4ef] px-4 pb-24 pt-28 text-[#2d2925] sm:px-6 sm:pt-36">
    <div className="mx-auto max-w-3xl">
      <p className="mb-2 text-[10px] uppercase tracking-[.25em] text-[#987548]">Private client</p>
      <h1 className="font-serif text-4xl sm:text-5xl">Your profile</h1>
      <p className="mt-2 text-sm text-[#81776d]">Manage your account, orders, and delivery address.</p>

      <section className="mt-7 grid gap-4 sm:grid-cols-2" aria-label="Profile details">
        <div className="border border-[#e2dacf] bg-white p-5 sm:p-6"><p className="text-[10px] uppercase tracking-widest text-[#987548]">Name</p><p className="mt-2 font-serif text-2xl">{user.firstName} {user.lastName}</p><p className="mt-5 text-[10px] uppercase tracking-widest text-[#987548]">Email</p><p className="mt-2 break-words text-sm">{user.email}</p></div>
        <Link href="/order-history" className="group flex min-h-40 items-center justify-between gap-4 border border-[#e2dacf] bg-white p-5 transition hover:border-[#b8a17b] sm:p-6"><div><span className="mb-3 grid h-10 w-10 place-items-center bg-[#f5f1e8] text-[#987548]"><Package className="h-5 w-5"/></span><span className="block font-serif text-2xl">Your orders</span><span className="mt-1 block text-sm text-[#81776d]">View orders and track deliveries</span></div><ArrowRight className="h-5 w-5 shrink-0 text-[#987548] transition group-hover:translate-x-1"/></Link>
      </section>

      <section className="mt-4 border border-[#e2dacf] bg-white p-5 sm:p-6" aria-labelledby="saved-address-title">
        <div className="flex items-start justify-between gap-4"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center bg-[#f5f1e8] text-[#987548]"><MapPin className="h-5 w-5"/></span><div><h2 id="saved-address-title" className="font-serif text-2xl">Delivery address</h2><p className="mt-1 text-sm text-[#81776d]">Use this address for a quicker checkout.</p></div></div>{!editing && <button type="button" onClick={() => { setDraft(address); setEditing(true); setError(''); setNotice(''); }} className="inline-flex min-h-10 shrink-0 items-center gap-2 border border-[#ded6ca] px-3 text-[10px] uppercase tracking-wider text-[#725b36] hover:border-[#987548]"><Pencil className="h-3.5 w-3.5"/><span>{address.line1 ? 'Edit' : 'Add'}</span></button>}</div>
        {notice && <p role="status" className="mt-4 flex items-center gap-2 text-sm text-[#4f7048]"><Check className="h-4 w-4"/>{notice}</p>}
        {error && <p role="alert" className="mt-4 border border-[#ead7d5] bg-[#fff9f7] p-3 text-sm text-[#8a3f4f]">{error}</p>}
        {editing ? <form onSubmit={saveAddress} className="mt-5 space-y-3">
          <label className="block text-[10px] uppercase tracking-widest text-[#81776d]">Street address<input required autoComplete="street-address" value={draft.line1} onChange={event => setDraft({ ...draft, line1: event.target.value })} className="mt-2 min-h-12 w-full border border-[#ded6ca] bg-[#fdfcf9] px-3 text-sm normal-case tracking-normal outline-none focus:border-[#987548]" placeholder="House, street, area"/></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-[10px] uppercase tracking-widest text-[#81776d]">City<input required autoComplete="address-level2" value={draft.city} onChange={event => setDraft({ ...draft, city: event.target.value })} className="mt-2 min-h-12 w-full border border-[#ded6ca] bg-[#fdfcf9] px-3 text-sm normal-case tracking-normal outline-none focus:border-[#987548]"/></label><label className="block text-[10px] uppercase tracking-widest text-[#81776d]">Pincode<input required inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{5,6}" maxLength={6} value={draft.postalCode} onChange={event => setDraft({ ...draft, postalCode: event.target.value.replace(/\D/g, '').slice(0, 6) })} className="mt-2 min-h-12 w-full border border-[#ded6ca] bg-[#fdfcf9] px-3 text-sm normal-case tracking-normal outline-none focus:border-[#987548]"/></label></div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => { setEditing(false); setDraft(address); setError(''); }} className="min-h-11 border border-[#ded6ca] px-5 text-xs">Cancel</button><button disabled={savingAddress} className="min-h-11 bg-[#302b25] px-5 text-xs uppercase tracking-widest text-white disabled:opacity-60">{savingAddress ? 'Saving…' : 'Save address'}</button></div>
        </form> : <p className="mt-4 pl-[52px] text-sm leading-6 text-[#625b52]">{loadingAddress ? 'Loading saved address…' : address.line1 ? <>{address.line1}<br/>{address.city}, {address.postalCode}</> : 'No delivery address saved yet.'}</p>}
      </section>

      <Button onClick={() => { logout(); setLocation('/'); }} variant="outline" className="mt-6 min-h-11 rounded-none border-[#d9d0c1] bg-transparent px-5 text-[10px] uppercase tracking-widest">Sign out</Button>
    </div>
  </main>;
}
