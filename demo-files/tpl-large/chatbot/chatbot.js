// 안내 챗봇 (PRD K3) — 시안 mockup/chatbot/chat.js v2(보고서 64 승인)를 옮김. 답 찾기는 서버(/api/public/chatbot/ask)가 한다.
// 움직임은 레퍼런스대로: 같은 쪽 말풍선 묶기, 시간 · ✓→✓✓, 답 길이만큼 기다리는 점, 누른 빠른 답은 사라짐, 쓰는 칸이 늘어남.
// 서버에서 온 글은 모두 textContent로 넣는다(HTML로 넣지 않음). 대화는 어디에도 남기지 않는다.
// 관리자 미리 대화는 window.cbMount(칸)으로 같은 창을 붙인다(data-endpoint = 미리 대화 주소).
(() => {
function mount(root) {
  let cfg; try { cfg = JSON.parse(root.dataset.config); } catch { return; }
  root.replaceChildren();
  const ENDPOINT = root.dataset.endpoint || '#';
  const inline = root.classList.contains('cb--inline');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const svg = (html) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; };
  const KK = '<path d="M12 4C6.9 4 3 7.1 3 11c0 2.5 1.6 4.6 4.1 5.8l-.9 3.3c-.1.3.3.6.6.4l3.9-2.6c.4 0 .9.1 1.3.1 5.1 0 9-3.1 9-7S17.1 4 12 4z"/demo-files/tpl-large/>/index.html';
  const avatar = () => { const a = el('span', 'cb__avatar'); a.setAttribute('aria-hidden', 'true'); const i = el('img'); i.src = '/demo-files/tpl-large/img/logo-mark.png'; i.alt = ''; a.append(i); return a; };

  /* 틀 */
  let open = null;
  if (!inline) {
    open = el('button', 'cb__open'); open.type = 'button'; open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', 'cb-win');
    open.append(avatar(), el('span', null, '무엇이든 물어보세요'));
    root.append(open);
  }
  const win = el('section', 'cb__win'); win.id = 'cb-win'; win.setAttribute('aria-label', cfg.name + ' 챗봇');
  const head = el('header', 'cb__head'), who = el('div');
  who.append(el('h2', 'cb__name', cfg.name), el('p', 'cb__status', '자동 안내 · 바로 답해요'));
  const tools = el('div', 'cb__tools');
  const talkA = (t, cls) => {
    const a = el('a', cls); a.href = t.href; a.append(svg(cfg.kakao ? KK : '<path d="M4 5h16v11H11l-5 4v-4H4z"/demo-files/tpl-large/>/index.html'), document.createTextNode(cls === 'cb__talk' ? (cfg.kakao ? '카톡 상담' : t.href.startsWith('tel:') ? '전화' : '상담 남기기') : t.label));
    if (t.external) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };
  if (cfg.talk) { const t = talkA(cfg.talk, 'cb__talk'); if (!cfg.kakao) t.classList.add('cb__talk--form'); tools.append(t); }
  let close = null;
  if (!inline) { close = el('button', 'cb__close'); close.type = 'button'; close.setAttribute('aria-label', '닫기'); const s = svg('<path d="M2 2l10 10M12 2 2 12"/demo-files/tpl-large/>/index.html'); s.setAttribute('viewBox', '0 0 14 14'); close.append(s); tools.append(close); }
  head.append(avatar(), who, tools);
  const log = el('ol', 'cb__log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite'); log.setAttribute('aria-label', '대화'); log.tabIndex = 0;
  const day = el('li', 'cb__day', '오늘'); day.setAttribute('aria-hidden', 'true'); log.append(day);
  const typing = el('div', 'cb__typing'); typing.hidden = true;
  const dots = el('span', 'cb__dots'); dots.setAttribute('aria-hidden', 'true'); dots.append(el('i'), el('i'), el('i'));
  typing.append(dots, el('span', 'vh', '답을 쓰는 중'));
  const quick = el('div', 'cb__quick'); quick.setAttribute('role', 'group'); quick.setAttribute('aria-label', '빠른 질문');
  const form = el('form', 'cb__composer'), lab = el('label', 'vh', '질문 쓰기'), field = el('textarea'), send = el('button', 'cb__send');
  field.id = 'cb-msg' + (inline ? 'i' : ''); lab.htmlFor = field.id; field.rows = 1; field.maxLength = 200; field.placeholder = '궁금한 것을 적어 주세요'; field.autocomplete = 'off';
  send.type = 'submit'; send.setAttribute('aria-label', '보내기'); const sv = svg('<path d="M3.5 11.2 20 4.5l-6.7 16.5-2.2-7.5z" fill="currentColor"/demo-files/tpl-large/>/index.html'); sv.setAttribute('width', '20'); sv.setAttribute('height', '20'); send.append(sv);
  form.append(lab, field, send);
  win.append(head, log, typing, quick, form);
  root.append(win);

  /* 말풍선 */
  const now = () => new Date().toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  const down = () => log.scrollTo({ top: log.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  function add(from, fill) {
    const last = log.lastElementChild;
    if (last?.classList.contains('cb__msg--' + from)) last.classList.add('is-grouped');
    const li = el('li', 'cb__msg cb__msg--' + from), b = el('div', 'cb__bubble'), meta = el('span', 'cb__meta');
    fill(b);
    meta.append(el('span', 'vh', from === 'me' ? '나, ' : '교회 안내, '), el('time', null, now()));
    if (from === 'me') { const t = el('span', 'cb__tick', '✓'); t.setAttribute('aria-label', '보냄'); meta.append(t); }
    li.append(b, meta); log.append(li); down(); return li;
  }
  const lines = (b, list) => (list || []).forEach(l => b.append(el('p', null, l)));
  const links = (b, list) => {
    if (!list?.length) return;
    const box = el('div', 'cb__acts');
    list.forEach(x => { const a = el('a', null, x.label); a.href = x.href; if (x.external) { a.target = '_blank'; a.rel = 'noopener'; } box.append(a); });
    b.append(box);
  };
  const setQuick = list => { quick.replaceChildren(...(list || []).map(k => { const q = el('button', 'cb__qbtn', k); q.type = 'button'; return q; })); quick.hidden = !quick.children.length; quick.scrollLeft = 0; };

  /* 서버와 주고받기: CSRF 토큰은 XSRF-TOKEN 쿠키를 X-XSRF-TOKEN 헤더로 돌려보낸다 */
  const cookie = n => document.cookie.split('; ').find(c => c.startsWith(n + '='))?.split('=')[1];
  const csrf = async () => { if (!cookie('XSRF-TOKEN')) await fetch('#', { credentials: 'same-origin' }); return decodeURIComponent(cookie('XSRF-TOKEN') || ''); };
  async function post(q, retry = true) {
    const res = await fetch(ENDPOINT, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': await csrf() }, body: JSON.stringify({ q }) });
    const data = await res.json().catch(() => null);
    if (res.status === 403 && data?.code === 'CSRF' && retry) { await fetch('#', { credentials: 'same-origin' }); return post(q, false); }
    if (!res.ok) throw new Error(res.status === 429 ? '질문이 너무 많아요. 1분 뒤 다시 물어봐 주세요.' : '지금은 답하지 못했어요. 잠시 뒤 다시 물어봐 주세요.');
    return data;
  }

  async function ask(text) {
    const t = text.trim(); if (!t) return;
    add('me', b => { b.textContent = t; });
    field.value = ''; grow();
    typing.hidden = false; log.scrollTo({ top: log.scrollHeight });
    const started = Date.now();
    let a, err;
    try { a = await post(t); } catch (x) { err = x.message; }
    const len = a ? [...(a.lines || []), ...(a.rows || []).map(r => r.name + r.value)].join('').length : 20;
    const wait = reduce ? 0 : Math.max(0, Math.min(600 + len * 18, 2200) - (Date.now() - started));   // 답이 길수록 조금 더 기다림
    setTimeout(() => {
      typing.hidden = true;
      log.querySelectorAll('.cb__msg--me .cb__tick').forEach(x => { x.textContent = '✓✓'; x.setAttribute('aria-label', '읽음'); });
      if (err) { add('bot', b => lines(b, [err])); return; }
      add('bot', b => {
        lines(b, a.lines);
        if (a.rows?.length) { const dl = el('dl'); a.rows.forEach(r => { const d = el('div'); d.append(el('dt', null, r.name), el('dd', null, r.value)); dl.append(d); }); b.append(dl); }
        links(b, a.links);
        if (a.kind === 'miss') {
          if (cfg.talk) links(b, [cfg.talk]);
          b.append(el('small', null, '이 질문은 교회가 답을 더 넣을 수 있게 이름 없이 남겨져요.'));
        }
      });
      if (a.kind === 'miss' && cfg.talk && cfg.kakao) log.lastElementChild.querySelector('.cb__acts:last-of-type a')?.classList.add('kk');
      setQuick(a.also);
    }, wait);
  }
  const grow = () => { field.style.height = 'auto'; field.style.height = Math.min(field.scrollHeight, 120) + 'px'; field.style.overflowY = field.scrollHeight > 120 ? 'auto' : 'hidden'; };

  form.addEventListener('submit', e => { e.preventDefault(); ask(field.value); });
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(field.value); } });   // 한글 조합 중 Enter는 무시
  field.addEventListener('input', grow);
  quick.addEventListener('click', e => {
    const b = e.target.closest('.cb__qbtn'); if (!b) return;
    ask(b.textContent); b.remove(); if (!quick.children.length) quick.hidden = true; field.focus();
  });

  /* 처음 말 */
  add('bot', b => lines(b, (cfg.hello || '').split(/\n+/)));
  setQuick(cfg.quick);

  /* 열고 닫기 */
  const set = on => { root.classList.toggle('is-open', on); open?.setAttribute('aria-expanded', on); if (on) setTimeout(() => field.focus(), 200); else open?.focus(); };
  open?.addEventListener('click', () => set(true));
  close?.addEventListener('click', () => set(false));
  if (!inline) root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.classList.contains('is-open')) set(false);
    if (e.key === 'Tab' && root.classList.contains('is-open')) {   // 창 안에서 초점 돌기
      const f = [...win.querySelectorAll('button, a, textarea, [tabindex="0"]')].filter(x => x.offsetParent);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });
  root.chat = { ask, set };
}
window.cbMount = mount;
const page = document.getElementById('cb');
if (page && !page.hasAttribute('data-manual')) mount(page);
})();
