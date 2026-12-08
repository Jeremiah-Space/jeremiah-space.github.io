// 중형 홈 (시안 mockup/medium/index.html v2 스크립트에서 옮김, 보고서 61). 서랍 · 공통 모션은 sub.js가 먼저 붙인다
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = s => [...document.querySelectorAll(s)];

  // 머리 줄: 첫 화면 위에서는 투명, 내리거나 서랍을 열면 흰 바탕
  const hd = document.querySelector('.hd--over'), dr = document.getElementById('drawer');
  if (hd) {
    const solid = () => hd.classList.toggle('is-solid', scrollY > 8 || !dr.hidden);
    addEventListener('scroll', solid, { passive: true });
    document.querySelector('.hd__menu')?.addEventListener('click', solid);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setTimeout(solid, 0); });
    solid();
  }

  // 첫 화면: 6초마다 다음 장, 막대가 남은 시간만큼 참. 마우스를 올리면 멈춤, 움직임 줄이기면 넘기지 않음
  const S = $$('.hx__s'), D = $$('.hx__bar button');
  if (S.length > 1 && D.length === S.length) {
    let at = S.findIndex(s => s.classList.contains('is-on')), t;
    if (at < 0) at = 0;
    const show = i => {
      S[at].classList.remove('is-on'); D[at].removeAttribute('aria-selected');
      at = (i + S.length) % S.length;
      S[at].classList.add('is-on'); D[at].setAttribute('aria-selected', 'true');
      D.forEach(d => d.classList.remove('run')); void D[at].offsetWidth; if (!reduce) D[at].classList.add('run');
    };
    const play = () => { clearInterval(t); if (!reduce) t = setInterval(() => show(at + 1), 6000); };
    D.forEach((d, i) => d.addEventListener('click', () => { show(i); play(); }));
    const hx = document.querySelector('.hx');
    hx.addEventListener('mouseenter', () => { clearInterval(t); hx.classList.add('hold'); });
    hx.addEventListener('mouseleave', () => { hx.classList.remove('hold'); show(at); play(); });
    show(at); play();
  }

  // 예배 시간: 오늘 요일 줄에 "오늘" (요일 글은 "주일" · "수요일" · "화~토" · "매일" 꼴)
  const W = '일월화수목금토', d = new Date().getDay();
  const today = txt => {
    if (!txt) return false;
    if (txt.includes('매일')) return true;
    const r = txt.match(/([일월화수목금토])\s*[~\-–]\s*([일월화수목금토])/);
    if (r) { const a = W.indexOf(r[1]), b = W.indexOf(r[2]); return a <= b ? d >= a && d <= b : d >= a || d <= b; }
    return (d === 0 && txt.includes('주일')) || txt.includes(W[d] + '요');
  };
  $$('.tx__col div[data-day]').forEach(r => { if (today(r.dataset.day)) r.classList.add('is-today'); });

  // 이번 주 설교: 재생 단추를 누르면 그 자리에서 유튜브 영상
  document.querySelector('.wx__play')?.addEventListener('click', e => {
    const b = e.currentTarget, f = b.parentElement, v = document.createElement('iframe');
    v.className = 'wx__video'; v.src = b.dataset.embed + '?autoplay=1'; v.title = b.dataset.title || '설교 영상';
    v.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture'; v.allowFullscreen = true;
    f.classList.add('is-playing'); f.append(v); b.remove(); v.focus();
  });

  // 앨범: 목록에 마우스를 올리거나 초점이 가면 큰 사진이 바뀜
  const big = document.querySelector('[data-ax-img]');
  if (big) $$('.ax__list a').forEach(a => {
    const go = () => {
      if (big.getAttribute('src') === a.dataset.img) return;
      $$('.ax__list a').forEach(x => x.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true');
      big.classList.add('swap');
      setTimeout(() => { big.src = a.dataset.img; big.alt = a.querySelector('b').textContent; big.classList.remove('swap'); }, reduce ? 0 : 180);
    };
    a.addEventListener('mouseenter', go); a.addEventListener('focus', go);
  });

  // 맨 위로 단추: 첫 화면을 지나야 나타남
  const up = document.querySelector('.h2 ~ .top');
  if (up) { const tg = () => up.classList.toggle('is-on', scrollY > 600); addEventListener('scroll', tg, { passive: true }); tg(); }

  // 구역이 화면에 들어올 때 올라옴
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-rise');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    $$('[data-rise]').forEach(el => io.observe(el));
  }
})();
