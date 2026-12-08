// 교회소개 · 예배와말씀 2차 동작 (바깥 라이브러리 없음)
const calm2 = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 칸이 지금 자리에서 새 자리로 미끄러짐 (처음 · 끝 자리를 재서 그 차이만큼 옮김)
function slide(items, change) {
  const first = items.map(li => li.getBoundingClientRect()); change(); if (calm2) return;
  items.forEach((li, i) => { if (li.hidden) return; const last = li.getBoundingClientRect(); li.animate([{ transform: `translate(${first[i].left - last.left}px,${first[i].top - last.top}px)`, opacity: first[i].width ? .4 : 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 25, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }); });
}

// 섬기는 이들: 맡은 일로 거르기, 빈 묶음 숨김
const stabs = [...document.querySelectorAll('.st__tabs button')];
stabs.forEach(b => b.addEventListener('click', () => {
  stabs.forEach(x => x.setAttribute('aria-pressed', x === b));
  const items = [...document.querySelectorAll('.sg li')];
  slide(items, () => {
    items.forEach(li => li.hidden = !(b.textContent === '전체' || li.dataset.role === b.textContent));
    document.querySelectorAll('.sg').forEach(g => g.hidden = !g.querySelector('li:not([hidden])'));
  });
}));

// 비전: 모자이크 조각을 누르면 그 설명으로 가서 밝아짐
document.querySelectorAll('.vt__mosaic a').forEach(a => a.addEventListener('click', e => {
  e.preventDefault(); const t = document.querySelector(a.getAttribute('href'));
  t.scrollIntoView({ behavior: calm2 ? 'auto' : 'smooth', block: 'center' });
  t.classList.remove('is-hit'); void t.offsetWidth; t.classList.add('is-hit');
}));

// 예배 시간: 고르면 큰 번호 · 글이 바뀌고, 아래 표의 같은 줄이 밝아짐
const wbtn = [...document.querySelectorAll('.wp__list button')];
const mark = k => document.querySelectorAll('.wt tr[data-w]').forEach(tr => tr.classList.toggle('is-on', tr.dataset.w === k));
wbtn.forEach(b => b.addEventListener('click', () => {
  wbtn.forEach(x => x.setAttribute('aria-pressed', x === b));
  const q = s => document.querySelector('[data-w-' + s + ']');
  ['name', 'time', 'place', 'desc', 'no'].forEach(s => q(s).textContent = b.dataset[s]);
  const f = document.querySelector('.wp'); f.classList.remove('is-swap'); void f.offsetWidth; f.classList.add('is-swap');
  mark(b.dataset.w);
}));
if (wbtn.length) mark(wbtn[0].dataset.w);

// 주보: 더보기 → 숨은 표지가 이어 붙음, 날짜로 찾기 (예: 2026.10)
const more = document.querySelector('.bk__more'), blis = [...document.querySelectorAll('.bk__list li')];
blis.forEach(li => { if (li.hidden) li.dataset.rest = '1'; });
if (more) more.addEventListener('click', () => {
  const hid = blis.filter(li => li.hidden && li.dataset.rest).slice(0, 6);
  hid.forEach((li, i) => { li.hidden = false; delete li.dataset.rest; if (!calm2) li.animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: i * 70, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }); });
  if (!blis.some(li => li.dataset.rest)) { more.disabled = true; more.textContent = '마지막 주보까지 보았습니다'; }
});
const buq = document.getElementById('buq');
if (buq) {
  const run = () => { const w = buq.value.trim();
    blis.forEach(li => li.hidden = w ? !li.textContent.includes(w) : !!li.dataset.rest);
    if (more) more.hidden = !!w; };
  buq.addEventListener('input', run);
  buq.form.addEventListener('submit', e => { e.preventDefault(); run(); });
}

// 설교 목록: 카드형 ↔ 목록형 (예배 종류 거르기 · 찾기는 서버가 함, 실제 템플릿)
const sm = document.querySelector('.sm2');
if (sm) {
  const cards = [...sm.children], vb = [...document.querySelectorAll('[data-view]')];
  vb.forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    vb.forEach(x => x.setAttribute('aria-pressed', x === b));
    slide(cards, () => sm.classList.toggle('is-list', b.dataset.view === 'list'));
  }));
}

// 설교 상세: 재생 단추가 퍼지며 열림 · 주소 복사
const play = document.querySelector('.sv__play');
if (play) play.addEventListener('click', () => {
  const v = play.closest('.sv'); v.classList.add('is-play');
  // 단추가 퍼진 뒤 그 자리에 유튜브 영상을 넣는다 (자동 재생)
  setTimeout(() => { const f = document.createElement('iframe'); f.src = play.dataset.embed + (play.dataset.embed.includes('?') ? '&' : '?') + 'autoplay=1';
    f.title = play.dataset.title || '설교 영상'; f.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; v.append(f); f.focus(); }, calm2 ? 0 : 600);
});
const cp = document.querySelector('[data-copy]');
if (cp) cp.addEventListener('click', e => { navigator.clipboard?.writeText(location.href).catch(() => {}); e.target.textContent = '복사했어요'; setTimeout(() => e.target.textContent = '주소 복사', 1600); });
