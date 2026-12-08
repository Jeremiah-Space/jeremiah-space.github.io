// 소식 묶음 2차: 분류 섞기 · 보기 바꾸기 · 달력 · 사진 크게 보기 · 읽은 만큼 막대 (바깥 라이브러리 없음)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. 교회 소식 분류 · 쪽은 서버가 거른다 (실제 템플릿)

// 2. 게시판 보기 바꾸기: 칸이 지금 자리에서 새 자리로 미끄러짐 (처음 · 끝 자리를 재서 그 차이만큼 옮김)
const bd = document.querySelector('.bd2'), vbtn = bd ? [...document.querySelectorAll('[data-view]')] : [];
vbtn.forEach(b => b.addEventListener('click', () => {
  if (b.getAttribute('aria-pressed') === 'true') return;
  const lis = [...bd.children], first = lis.map(li => li.getBoundingClientRect());
  vbtn.forEach(x => x.setAttribute('aria-pressed', x === b));
  bd.classList.toggle('is-grid', b.dataset.view === 'grid');
  if (calm) return;
  lis.forEach((li, i) => {
    const last = li.getBoundingClientRect();
    li.animate([{ transform: `translate(${first[i].left - last.left}px,${first[i].top - last.top}px)`, opacity: .4 }, { transform: 'none', opacity: 1 }],
      { duration: 520, delay: i * 30, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
  });
}));

// 3. 일정 달력: 칸은 서버가 그린다. 달을 넘기면 그 달 쪽을 받아 칸만 바꾸며 옆으로 밀고, 행사 날짜를 누르면 아래 줄로
const cal = document.querySelector('.cal2');
if (cal) {
  const go = async (a, dir) => {
    const url = a.href;   // 아래에서 화살표 주소를 다음 달로 바꾸므로 먼저 잡아 둔다
    try {
      const r = await fetch(url, { headers: { Accept: 'text/html' } }); if (!r.ok) throw 0;
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html'), n = doc.querySelector('.cal2');
      ['.cal2__head h2', '.cal2__days'].forEach(s => cal.querySelector(s).innerHTML = n.querySelector(s).innerHTML);
      cal.querySelectorAll('[data-step]').forEach((x, i) => x.href = n.querySelectorAll('[data-step]')[i].href);
      history.replaceState(null, '', url);
      if (!calm) cal.querySelector('.cal2__days').animate([{ transform: `translateX(${dir * 40}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
    } catch { location.href = url; }
  };
  cal.querySelectorAll('[data-step]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a, +a.dataset.step); }));
  cal.querySelector('.cal2__days').addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return; const li = document.querySelector(a.getAttribute('href')); if (!li) return; e.preventDefault();
    li.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
    li.classList.remove('is-hit'); void li.offsetWidth; li.classList.add('is-hit');
  });
}

// 4. 앨범 MEDIA 판: 최근 목록에 마우스를 올리면 큰 사진이 바뀜
const mdImg = document.querySelector('.md__photo img'), mdCap = document.querySelector('.md__photo span'), mdLink = document.querySelector('.md__photo');
document.querySelectorAll('.md__frame li a').forEach(a => {
  const swap = () => { mdLink.href = a.href; if (mdImg.getAttribute('src') === a.dataset.img) return; mdImg.classList.remove('is-swap'); void mdImg.offsetWidth; mdImg.src = a.dataset.img; mdCap.textContent = a.textContent; mdImg.classList.add('is-swap'); };
  a.addEventListener('mouseenter', swap); a.addEventListener('focus', swap);
});

// 5. 앨범 상세 크게 보기: ← → · 밀기 · Esc, 누른 사진 자리에서 커지며 열림
const lb = document.querySelector('.lb');
if (lb) {
  const btns = [...document.querySelectorAll('.lb-open')], srcs = btns.map(b => b.querySelector('img').getAttribute('src'));
  const img = lb.querySelector('img'), cnt = lb.querySelector('.lb__count');
  let i = 0, opener;
  const show = (n, dir) => {
    i = (n + srcs.length) % srcs.length; img.src = srcs[i]; img.alt = `${i + 1}번 사진`; cnt.textContent = `${i + 1} / ${srcs.length}`;
    if (dir && !calm) img.animate([{ transform: `translateX(${dir * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
  };
  btns.forEach((b, n) => b.addEventListener('click', () => {
    opener = b; show(n); lb.showModal();
    if (!calm) { const r = b.getBoundingClientRect(), t = img.getBoundingClientRect(); const s = r.width / t.width;
      img.animate([{ transform: `translate(${r.left + r.width / 2 - (t.left + t.width / 2)}px,${r.top + r.height / 2 - (t.top + t.height / 2)}px) scale(${s})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }); }
  }));
  lb.querySelector('.lb__prev').onclick = () => show(i - 1, -1);
  lb.querySelector('.lb__next').onclick = () => show(i + 1, 1);
  lb.querySelector('.lb__close').onclick = () => lb.close();
  lb.addEventListener('close', () => opener && opener.focus());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1, -1); if (e.key === 'ArrowRight') show(i + 1, 1); });
  let x0 = null;
  lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); x0 = null; });
}

// 6. 글 상세: 읽은 만큼 맨 위 막대가 참
const bar = document.querySelector('.readbar i'), art = document.querySelector('.pv__body');
if (bar && art) {
  const upd = () => { const r = art.getBoundingClientRect(), total = r.height - innerHeight * .5; bar.style.transform = `scaleX(${Math.min(1, Math.max(0, (innerHeight * .5 - r.top) / total))})`; };
  addEventListener('scroll', upd, { passive: true }); upd();
}
