import { MAIL, QA, PRIVACY } from './ku-taro-qa-data.js?v=27.01.3';
const API = document.querySelector('meta[name="kq-api"]')?.content || ''; // 空なら、AIなしで言葉でさがすだけ
/* 浦島喰太郎「何でも質問箱」。AIは答えの番号を選ぶだけで、出す文は ku-taro-qa-data.js の物。AIが止まった時は、言葉でさがす形に戻る */
(() => {
  const TOP = 6; // 開いた時に出す数

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const norm = s => s.normalize('NFKC').toLowerCase().replace(/[\s、。？?！!・]/g, '');
  const find = text => {
    const t = norm(text); if (!t) return [];
    return QA.map((x, i) => ({ x, i, n: x.k.split(' ').filter(w => t.includes(norm(w))).length + (norm(x.q).includes(t) ? 2 : 0) }))
      .filter(r => r.n).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 4).map(r => r.x);
  };

  const tab = el('button', 'kq-tab', '何でも質問箱'); tab.type = 'button';
  tab.setAttribute('aria-expanded', 'false'); tab.setAttribute('aria-controls', 'kq-panel');
  const panel = el('section', 'kq-panel'); panel.id = 'kq-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'kq-title');
  const head = el('div', 'kq-head'), h = el('h2', '', '浦島喰太郎の何でも質問箱'); h.id = 'kq-title';
  const x = el('button', 'kq-x', '×'); x.type = 'button'; x.setAttribute('aria-label', '質問箱を閉じる');
  head.append(h, x);
  const body = el('div', 'kq-body'); body.setAttribute('aria-live', 'polite');
  const form = el('form', 'kq-form'), label = el('label', '', API ? '質問を書いてください' : '言葉で質問をさがす'), row = el('div', 'kq-row'), input = el('input'), send = el('button', 'kq-send', API ? '聞く' : 'さがす');
  input.type = 'text'; input.id = 'kq-input'; input.maxLength = 200; input.placeholder = '例：子ども連れでも大丈夫？'; input.autocomplete = 'off'; label.htmlFor = 'kq-input'; send.type = 'submit';
  row.append(input, send); form.append(label);
  if (API) form.append(el('strong', '', 'お名前・電話番号・メールアドレスは書かないでください。'));
  form.append(row);
  if (API) {
    const s = el('small', '', '質問は、答えを選ぶためにAI（米国Anthropic社）へ送ります。AIの答えは間違うことがあります。お答えできなかった質問と、「はい」「いいえ」を押した質問は、案内を良くするために記録します。'), b = el('button', 'kq-more kq-priv', 'ご質問の取り扱いについて');
    b.type = 'button'; b.onclick = () => { turn++; show('ご質問の取り扱いについて', ...PRIVACY.map(t => el('p', 'kq-p', t)), mail('お問い合わせ：')); }; form.append(s, b);
  }
  const v = new URL(import.meta.url).searchParams.get('v'); // 右下の版の番号。ページが読み込んだ版をそのまま出す
  if (v) form.append(el('span', 'kq-ver', `Ver.${v}`));
  panel.append(head, body, form);

  const mail = lead => { const p = el('p', 'kq-mail', lead), a = el('a', '', MAIL); a.href = 'mailto:' + MAIL; p.append(a); return p; };
  const list = (items, lead) => {
    body.replaceChildren(el('p', '', lead));
    for (const it of items) { const b = el('button', 'kq-ex', it.q); b.type = 'button'; b.onclick = () => answer(it); body.append(b); }
  };
  const home = () => {
    list(QA.slice(0, TOP), '知りたい事を選んでください。');
    const more = el('button', 'kq-more', 'ほかの質問も見る'); more.type = 'button';
    more.onclick = () => { list(QA, '知りたい事を選んでください。'); body.append(mail('ここに無い事は、メールでどうぞ：')); body.querySelectorAll('.kq-ex')[TOP].focus(); };
    body.append(more, mail('ここに無い事は、メールでどうぞ：'));
  };
  const back = () => { const b = el('button', 'kq-more', '質問の一覧へもどる'); b.type = 'button'; b.onclick = () => { turn++; input.value = ''; home(); body.querySelector('.kq-ex').focus(); }; return b; };
  let turn = 0; // 待っている間に別の操作をしたら、遅れて来た答えは出さない
  const show = (q, ...nodes) => { const p = el('p', 'kq-q', q); p.tabIndex = -1; body.replaceChildren(p, ...nodes, back()); body.scrollTop = 0; p.focus(); };
  const parts = it => {
    const out = [el('p', 'kq-a', it.a)];
    for (let n = 0; n < (it.l || []).length; n += 2) {
      const p = el('p'), k = el('a', '', it.l[n]), to = it.l[n + 1]; k.href = to;
      if (to[0] === '#') k.onclick = () => close(false); else { k.target = '_blank'; k.rel = 'noopener'; }
      p.append(k); out.push(p);
    }
    if (it.m) out.push(mail('メール：'));
    return out;
  };
  const answer = it => { turn++; show(it.q, ...parts(it)); };
  const near = (q, none = '近い質問が見つかりませんでした。') => { // AIを使わない時・止まった時
    const r = find(q); if (!r.length) return show(q, el('p', 'kq-a', none), mail('メールでお問い合わせください：'));
    show(q, el('p', '', 'この中にありますか？'), ...r.map(it => { const b = el('button', 'kq-ex', it.q); b.type = 'button'; b.onclick = () => answer(it); return b; }));
  };
  // 「解決しましたか？」：書いた質問にAIが答え、印（sig）が付いて来た時だけ出す。押した時だけ、質問の文を送って残す
  const ask = (q, r) => {
    const d = el('div', 'kq-ok'), t = el('p', '', 'この答えで解決しましたか？'), w = el('div', 'kq-okrow'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', t.textContent);
    const done = (ok, ...n) => {
      fetch(API.replace(/ask$/, 'ok'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, ids: r.ids, sig: r.sig, ok }), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => { });
      const p = el('div', 'kq-ok'); p.tabIndex = -1; p.append(...n); d.replaceWith(p); p.focus();
    };
    const yn = (s, f) => { const b = el('button', 'kq-yn', s); b.type = 'button'; b.onclick = f; w.append(b); };
    yn('はい', () => done(true, el('p', '', 'ありがとうございます。今後のご案内に役立てます。')));
    yn('いいえ', () => done(false, el('p', '', 'お役に立てず、申し訳ございません。よろしければ、メールでお問い合わせください。'), mail('メール：')));
    d.append(t, el('small', '', '押すと、ご質問の文を記録し、90日以内に消します。「はい」の時は、短く言い直して、AIの見本に使う場合があります。'), w); return d;
  };
  const TEXT = {
    unknown: 'その事は、ここではまだお答えできません。メールでお問い合わせください。',
    offtopic: 'こちらでは、浦島喰太郎の事だけお答えしています。',
    sick: 'ご心配をおかけしております。症状がある時は、まず医療機関にご相談ください。そのうえで、お店の名前と日にちを添えて、メールでお知らせください。',
  };
  form.onsubmit = async e => {
    e.preventDefault(); const q = input.value.trim(); if (!q || send.disabled) return;
    if (!API) return near(q);
    const my = ++turn; send.disabled = true; show(q, el('p', 'kq-a', '答えをさがしています…'));
    let r = {};
    try { r = await (await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, rec: 1, ok: 1 }), signal: AbortSignal.timeout(20000), credentials: 'omit', referrerPolicy: 'no-referrer' })).json(); } catch { }
    send.disabled = false; if (my !== turn) return; input.value = '';
    const hit = r?.kind === 'answered' && Array.isArray(r.ids) ? r.ids.map(id => QA.find(x => x.id === id)).filter(Boolean) : [];
    if (hit.length) return show(q, ...hit.flatMap(parts), ...(r.sig ? [ask(q, r)] : []));
    if (Object.hasOwn(TEXT, r?.kind)) return show(q, el('p', 'kq-a', TEXT[r.kind]), ...(r.kind === 'offtopic' ? [] : [mail('メール：')]));
    near(q, r?.kind === 'limit' ? '本日の質問箱の受付は、ここまでとなりました。' : undefined);
  };

  const open = () => { panel.hidden = false; tab.classList.add('kq-off'); tab.setAttribute('aria-expanded', 'true'); if (!body.firstChild) home(); x.focus(); };
  const close = (back = true) => { panel.hidden = true; tab.classList.remove('kq-off'); tab.setAttribute('aria-expanded', 'false'); if (back) tab.focus(); };
  tab.onclick = open; x.onclick = () => close();
  panel.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) close(); });
  document.body.append(tab, panel);
})();
