// 중형 새가족 · 교육과양육 · 공동체 동작 (시안 mockup/medium/med3.js, 보고서 46 · 47). 바깥 라이브러리 없음
const calm3 = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. 새가족 안내: 내려가면 세로선이 차고, 왼쪽 큰 번호가 지금 걸음으로 넘어감
const ng = document.querySelector('.ng');
if (ng) {
  const rows = [...ng.querySelectorAll('.ng__row')], num = ng.querySelector('.ng__now b'), name = ng.querySelector('.ng__name'), fill = ng.querySelector('.ng__fill'), dots = [...ng.querySelectorAll('.ng__rail > i:not(.ng__fill)')];
  let cur = -1;
  const upd = () => {
    if (ng.closest('[hidden]')) return;
    const mid = innerHeight * .45, r = ng.querySelector('.ng__rows').getBoundingClientRect();
    fill.style.setProperty('--p', Math.min(1, Math.max(0, (mid - r.top) / r.height)));
    let k = 0; rows.forEach((li, i) => { if (li.getBoundingClientRect().top < mid) k = i; });
    dots.forEach((d, i) => d.classList.toggle('is-on', i <= k));
    if (k !== cur) { cur = k; num.textContent = rows[k].dataset.n; name.textContent = rows[k].querySelector('h3').lastChild.textContent;
      if (!calm3) { num.classList.remove('is-flip'); void num.offsetWidth; num.classList.add('is-flip'); } }
  };
  addEventListener('scroll', upd, { passive: true }); addEventListener('hashchange', () => setTimeout(upd, 0)); upd();
}

// 2. 새가족 등록 · 기도 요청: 필수 칸을 채울수록 막대가 참, 보내면 서버에 접수하고 상자가 뒤집히거나 선을 그으며 알림
/* 서버와 주고받기: CSRF 토큰은 XSRF-TOKEN 쿠키를 X-XSRF-TOKEN 헤더로 돌려보낸다 (write.js와 같음) */
const ck = n => document.cookie.split('; ').find(c => c.startsWith(n + '='))?.split('=')[1];
const csrf3 = async () => { if (!ck('XSRF-TOKEN')) await fetch('#', { credentials: 'same-origin' }); return decodeURIComponent(ck('XSRF-TOKEN') || ''); };
async function api3(url, body, retry = true) {
  const res = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': await csrf3() }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (res.status === 403 && data?.code === 'CSRF' && retry) { await fetch('#', { credentials: 'same-origin' }); return api3(url, body, false); }
  if (!res.ok) throw new Error(data?.message || '잠시 뒤 다시 시도해 주세요.');
  return data;
}
const v3 = (f, id) => f.querySelector('#' + id)?.value.trim() || '';
const docs3 = f => [...f.querySelectorAll('[data-doc-id]')].map(x => Number(x.dataset.docId));
document.querySelectorAll('.nfc__front, .pyf').forEach(f => {
  const req = [...f.querySelectorAll('[required]')].filter((x, i, a) => x.type !== 'radio' || a.findIndex(y => y.name === x.name) === i);
  const ok = x => x.type === 'checkbox' ? x.checked : x.type === 'radio' ? !!f.querySelector(`[name="${x.name}"]:checked`) : x.value.trim() !== '' && x.checkValidity();
  const bar = f.querySelector('.nfc__bar'), cnt = f.querySelector('.nfc__count b'), err = f.querySelector('.nfc__err'), send = f.querySelector('button[type=submit]');
  const upd = () => { const n = req.filter(ok).length; if (bar) bar.style.setProperty('--p', n / req.length); if (cnt) cnt.textContent = n; if (n === req.length) err.hidden = true; };
  const fail = (t, el) => { err.textContent = t; err.hidden = false; el?.focus(); };
  const msg0 = err.textContent;
  f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const miss = req.find(x => !ok(x)); if (miss) { fail(miss.validationMessage && miss.value ? miss.validationMessage : msg0, miss); return; }
    send.disabled = true;
    try {
      if (f.classList.contains('pyk')) {   // 답변 확인 (로그인하지 않은 요청)
        const c = await api3('#', { code: v3(f, 'k-code'), password: f.querySelector('#k-pw').value });
        const out = f.querySelector('.pyk__out'); out.replaceChildren();
        const head = document.createElement('p'); head.className = 'pyk__head'; head.textContent = `${c.code} · ${c.title}`; out.append(head);
        if (!c.replies.length) { const p = document.createElement('p'); p.textContent = '아직 답변이 없습니다. 맡은 교역자가 확인하고 있습니다.'; out.append(p); }
        c.replies.forEach(r => { const p = document.createElement('blockquote'); p.textContent = r.body; const s = document.createElement('small'); s.textContent = r.by; p.append(s); out.append(p); });
        out.hidden = false; err.hidden = true; send.disabled = false; return;
      }
      if (f.classList.contains('pyf')) {   // 상담 · 기도 요청 (K1)
        const r = await api3('#', { kind: f.querySelector('[name=kind]:checked').value, name: v3(f, 'p-name'), phone: v3(f, 'p-tel'),
          body: f.querySelector('#p-msg').value.trim(), openness: f.querySelector('[name=open]:checked').value, password: f.querySelector('#p-pw')?.value || null, agreedDocIds: docs3(f) });
        const done = f.querySelector('.pyf__done'); done.querySelector('[data-done-msg]').textContent = r.message || ''; done.hidden = false;
        const code = document.getElementById('k-code'); if (code && r.code) code.value = r.code;
        return;
      }
      await api3('#', { name: v3(f, 'n-name'), phone: v3(f, 'n-tel'), birthDate: v3(f, 'n-birth') || null, area: v3(f, 'n-town'),
        howFound: v3(f, 'n-how'), message: v3(f, 'n-msg'), agreedDocIds: docs3(f) });
      const card = f.closest('.nfc'), back = card.querySelector('.nfc__back');
      f.hidden = true; back.hidden = false; card.classList.remove('is-flip'); void card.offsetWidth; card.classList.add('is-flip'); back.querySelector('h2').setAttribute('tabindex', '-1'); back.querySelector('h2').focus();
      back.querySelector('[data-again]').onclick = () => { f.reset(); upd(); send.disabled = false; back.hidden = true; f.hidden = false; f.querySelector('input').focus(); };
    } catch (x) { send.disabled = false; fail(x.message); }
  });
});

// 3. 교회학교: 부서를 고르면 사진이 옆으로 닦이듯 바뀌고 두 상자 글이 바뀜
const dbtn = [...document.querySelectorAll('.scc__btns button')];
dbtn.forEach(b => b.addEventListener('click', () => {
  if (b.getAttribute('aria-pressed') === 'true') return;
  dbtn.forEach(x => x.setAttribute('aria-pressed', x === b));
  const fig = document.querySelector('.scp'), old = fig.querySelector('img'), img = old.cloneNode();
  img.src = b.dataset.img; img.style.objectPosition = b.dataset.pos; img.classList.add('is-new');
  fig.insertBefore(img, fig.querySelector('figcaption'));
  const done = () => { old.remove(); img.classList.remove('is-new'); };
  calm3 ? done() : img.addEventListener('animationend', done, { once: true });
  fig.querySelector('[data-d-name]').textContent = b.textContent;
  ['time', 'desc', 'who', 'sub'].forEach(k => { const el = document.querySelector(`[data-d-${k}]`); if (el) el.textContent = b.dataset[k] || ''; });
}));

// 4. 제자훈련: 교재 표지가 마우스를 따라 살짝 기울어짐
const book = document.querySelector('.book__in');
if (book && !calm3) {
  const box = book.closest('.trd');
  box.addEventListener('mousemove', e => { const r = book.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    book.style.setProperty('--ry', `${Math.max(-25, Math.min(25, x * 30))}deg`); book.style.setProperty('--rx', `${Math.max(-15, Math.min(15, -y * 20))}deg`); });
  box.addEventListener('mouseleave', () => { book.style.removeProperty('--ry'); book.style.removeProperty('--rx'); });
}

// 5. 섬김 접기 줄: 연 항목에 맞춰 옆 큰 사진이 바뀜
document.querySelectorAll('.sv2 details').forEach(d => d.addEventListener('toggle', () => {
  if (!d.open) return;
  const fig = document.querySelector('.sv2__img'), old = fig.querySelector('img'); if (old.getAttribute('src') === d.dataset.img) return;
  const img = old.cloneNode(); img.src = d.dataset.img; img.classList.add('is-new'); fig.append(img);
  const done = () => { old.remove(); img.classList.remove('is-new'); };
  calm3 ? done() : img.addEventListener('animationend', done, { once: true });
}));

// 6. 선교회 괄호 틀: 화면에 들어오면 가운데서 양옆으로 그려짐 (주소 #으로 들어올 때 미리 그려지지 않도록 쪽이 자리 잡은 뒤 지켜봄)
const ms = document.querySelector('.ms');
if (ms && !calm3 && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !ms.closest('[hidden]')) { ms.classList.add('is-draw'); io.disconnect(); } }), { rootMargin: '0px 0px -15% 0px' });
  const watch = () => setTimeout(() => { io.disconnect(); io.observe(ms); }, 250);
  addEventListener('load', watch); addEventListener('hashchange', watch);
} else if (ms) ms.classList.add('is-draw');
