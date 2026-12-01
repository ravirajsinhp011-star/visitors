import { useEffect, useState } from 'react'; import { api } from '../api.js';
export default function Visit() {
  const saved = JSON.parse(localStorage.getItem('visitor') || '{}');
  const [f, setF] = useState({ name: saved.name || '', email: saved.email || '' });
  const [files, setFiles] = useState([]); const [consent, setConsent] = useState(false);
  const [cfg, setCfg] = useState({ maxMb: 5, maxFiles: 5 }); const [hello, setHello] = useState(null);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null);
  useEffect(() => { api('/api/config').then(setCfg).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(() => /\S+@\S+\.\S+/.test(f.email) && api('/api/visitor/lookup', { method: 'POST', body: { email: f.email } }).then(setHello).catch(() => {}), 400); return () => clearTimeout(t); }, [f.email]);
  const pick = e => { const l = [...e.target.files]; if (l.length > cfg.maxFiles) return setErr(`Choose up to ${cfg.maxFiles} photos.`); const big = l.find(x => x.size > cfg.maxMb * 1048576); if (big) return setErr(`"${big.name}" is over ${cfg.maxMb} MB.`); setErr(''); setFiles(l); };
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true);
    const fd = new FormData(); fd.append('name', f.name); fd.append('email', f.email); fd.append('consent', consent); files.forEach(x => fd.append('photos', x));
    try { const d = await api('/api/upload', { method: 'POST', form: fd }); localStorage.setItem('visitor', JSON.stringify(f)); setDone(d); } catch (x) { setErr(x.message); } setBusy(false);
  };
  if (done) return <main className="wrap center"><div className="card done"><div className="tick">✓</div><h1>{done.pending ? 'Photos received' : 'Look up at the screen!'}</h1>
    <p>{done.pending ? 'Your photos will appear once a host approves them.' : `Your ${done.count === 1 ? 'photo is' : 'photos are'} on the wall now${done.returning ? ', followed by your earlier ones' : ''}.`}</p>
    <button className="btn" onClick={() => { setDone(null); setFiles([]); setConsent(false); }}>Add more photos</button></div></main>;
  return <main className="wrap"><section className="hero"><h1>Put your face on the wall.</h1><p>Add a few photos and watch them appear on the big screen in seconds.</p></section>
    <form className="card" onSubmit={submit}>
      <label>Your name<input required maxLength={60} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Aarav Shah" /></label>
      <label>Email<input required type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} placeholder="you@example.com" /><small>{hello?.returning ? `Welcome back, ${hello.name}! Your earlier photos will play too.` : 'We use this only to recognise you when you visit again.'}</small></label>
      <label className="drop">{files.length ? `${files.length} photo${files.length > 1 ? 's' : ''} selected` : 'Choose photos'}<small>JPG, PNG or WebP · up to {cfg.maxFiles} photos · {cfg.maxMb} MB each</small><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={pick} /></label>
      {!!files.length && <div className="thumbs">{files.map(x => <img key={x.name + x.size} src={URL.createObjectURL(x)} alt="" />)}</div>}
      <label className="check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /><span>I agree that my photos and first name will be shown publicly on this display. I can ask the host to remove them any time.</span></label>
      {err && <div className="error" role="alert">{err}</div>}
      <button className="btn" disabled={busy || !consent || !files.length}>{busy ? 'Uploading…' : 'Upload photos'}</button>
    </form></main>;
}
