import { useEffect, useRef, useState } from 'react'; import { api } from '../api.js';
export default function Display() {
  const [cur, setCur] = useState(null);
  const S = useRef({ q: [], all: [], i: 0, last: null, sec: 8, t: null, tag: null });
  useEffect(() => {
    const s = S.current;
    const next = () => {
      clearTimeout(s.t); let it = s.q.shift();
      if (!it && s.all.length) { it = { ...s.all[s.i++ % s.all.length], tag: 'loop' }; }
      s.tag = it?.tag; setCur(it ? { ...it, k: Math.random() } : null); s.t = setTimeout(next, s.sec * 1000);
    };
    const poll = async () => {
      try {
        const d = await api(`/api/slideshow?after=${s.last ?? ''}`); s.sec = d.seconds; s.all = d.all;
        if (s.last !== null) for (const p of d.fresh) { s.q.push({ url: p.url, name: p.name, tag: 'new' }); p.previous.forEach(x => s.q.push({ url: x.url, name: p.name, tag: 'earlier' })); }
        const idle = s.tag === 'loop' || !s.tag; s.last = d.maxId;
        if (s.q.length && idle) next(); else if (s.tag === undefined && s.all.length) next();
      } catch {}
    };
    poll(); const p = setInterval(poll, 3000); s.t = setTimeout(next, 1500);
    return () => { clearInterval(p); clearTimeout(s.t); };
  }, []);
  return <div className="stage">{cur ? <figure key={cur.k}><div className="bg" style={{ backgroundImage: `url(${cur.url})` }} /><img src={cur.url} alt="" />
    <figcaption className={cur.tag}><b>{cur.name}</b><span>{cur.tag === 'new' ? 'just added' : cur.tag === 'earlier' ? 'welcome back — from an earlier visit' : ''}</span></figcaption></figure>
    : <div className="empty"><h1>Photo Wall</h1><p>Scan the QR code or open this site on your phone to add the first photo.</p></div>}</div>;
}
