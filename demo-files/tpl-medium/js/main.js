document.documentElement.classList.add("js");

/* 모바일 메뉴 */
const toggle = document.querySelector(".menu-toggle");
const nav = document.getElementById("site-nav");
if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });
}

/* 스크롤하면 헤더 줄이기 */
const header = document.querySelector(".site-header");
if (header) {
  const onScroll = () => {
    header.classList.toggle("is-scrolled", scrollY > 40);
    /* 맨 위에선 투명, 내리거나 메뉴를 펼치면 흰 바탕. 로그인 화면은 밝은 판이 있어 늘 흰 바탕 */
    header.classList.toggle("is-solid", scrollY > 40 || document.body.classList.contains("auth-page") || document.body.classList.contains("solid-head") || !!nav?.classList.contains("is-open"));
  };
  toggle?.addEventListener("click", onScroll);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* 첫 화면 슬라이더 */
const hero = document.querySelector(".hero");
if (hero) {
  const slides = [...hero.querySelectorAll(".slide")];
  const dots = [...hero.querySelectorAll(".hero-dots button")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let i = 0, timer;
  const show = (n) => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle("is-on", k === i));
    dots.forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
  };
  const play = () => { if (!reduce) { clearInterval(timer); timer = setInterval(() => show(i + 1), 6000); } };
  hero.querySelector(".prev").addEventListener("click", () => { show(i - 1); play(); });
  hero.querySelector(".next").addEventListener("click", () => { show(i + 1); play(); });
  dots.forEach((d, k) => d.addEventListener("click", () => { show(k); play(); }));
  hero.addEventListener("mouseenter", () => clearInterval(timer));
  hero.addEventListener("mouseleave", play);
  play();
}

/* 예배 탭 */
const tablist = document.querySelector(".worship-tabs");
if (tablist) {
  const tabs = [...tablist.querySelectorAll("[role=tab]")];
  const panel = document.getElementById("worship-panel");
  const reduceTabs = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let swap;
  const fill = (t) => {
    panel.querySelector("h3").textContent = t.dataset.name;
    panel.querySelector(".when").textContent = t.dataset.when;
    panel.querySelector(".desc").textContent = t.dataset.desc;
    panel.setAttribute("aria-labelledby", t.id);
  };
  const select = (t) => {
    tabs.forEach((x) => { x.setAttribute("aria-selected", String(x === t)); x.tabIndex = x === t ? 0 : -1; });
    if (reduceTabs) { fill(t); return; }
    clearTimeout(swap);
    panel.classList.add("is-switching");
    swap = setTimeout(() => { fill(t); panel.classList.remove("is-switching"); }, 180);
  };
  tabs.forEach((t, k) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (dir) { e.preventDefault(); const n = tabs[(k + dir + tabs.length) % tabs.length]; n.focus(); select(n); }
    });
  });
}

/* 섹션 등장: 제목 → 글 → 사진 순으로 */
const items = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((el) => io.observe(el));
} else {
  items.forEach((el) => el.classList.add("is-in"));
}


/* ── 서버와 주고받기 (CSRF 토큰은 XSRF-TOKEN 쿠키를 X-XSRF-TOKEN 헤더로 돌려보낸다) ── */
const cookie = (n) => document.cookie.split("; ").find((c) => c.startsWith(n + "="))?.split("=")[1];
async function api(method, url, body, retry = true) {
  if (method !== "GET" && !cookie("XSRF-TOKEN")) await fetch("#", { credentials: "same-origin" });
  const res = await fetch(url, {
    method, credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": decodeURIComponent(cookie("XSRF-TOKEN") || "") },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 403 && data?.code === "CSRF" && retry) { await fetch("#", { credentials: "same-origin" }); return api(method, url, body, false); }
  if (!res.ok) throw Object.assign(new Error(data?.message || "잠시 뒤 다시 시도해 주세요."), { code: data?.code, status: res.status });
  return data;
}
const say = (el, text, kind = "err") => { if (!el) return; el.hidden = false; el.className = "form-msg " + kind; el.textContent = text; el.focus(); };
const docIds = (form) => [...form.querySelectorAll("[data-doc-id]")].filter((c) => c.checked).map((c) => Number(c.dataset.docId));
const val = (id) => document.getElementById(id)?.value.trim() || null;

/* 로그아웃 */
document.getElementById("logout-btn")?.addEventListener("click", async () => {
  try { await api("POST", "#"); } finally { location.href = "/"; }
});

/* 로그인 */
const loginForm = document.getElementById("login-form");
if (loginForm) {
  const msg = document.getElementById("login-msg");
  const next = new URLSearchParams(location.search).get("next");
  if (next) say(msg, "로그인하면 보던 화면으로 돌아갑니다.", "");
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!loginForm.reportValidity()) return;
    try {
      const me = await api("POST", "#", { loginId: val("l-id"), password: document.getElementById("l-pw").value, rememberMe: !!document.getElementById("l-remember")?.checked });
      if (me.mustChangePassword) { location.href = "#"; return; }
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
      location.href = safeNext || (me.role === "MEMBER" ? "/" : "#");
    } catch (err) { say(msg, err.message); }
  });
}

/* 회원가입: 승인 대기로 들어간다 */
const signupForm = document.getElementById("signup-form");
if (signupForm) {
  const msg = document.getElementById("signup-msg");
  const pw = document.getElementById("s-pw"), pw2 = document.getElementById("s-pw2");
  const check = () => pw2.setCustomValidity(pw2.value && pw.value !== pw2.value ? "비밀번호가 서로 다릅니다." : "");
  [pw, pw2].forEach((el) => el.addEventListener("input", check));
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault(); check();
    if (!signupForm.reportValidity()) return;
    try {
      const r = await api("POST", "#", { loginId: val("s-id"), password: pw.value, name: val("s-name"), phone: val("s-tel"), email: val("s-mail"), agreedDocIds: docIds(signupForm) });
      const id = val("s-id");
      signupForm.reset();
      history.replaceState(null, "", location.pathname);
      document.querySelector(".slide-auth")?.classList.remove("is-signup");
      document.getElementById("l-id").value = id;
      say(document.getElementById("login-msg"), r.message, "ok");
    } catch (err) { say(msg, err.message); }
  });
}

/* 슬라이드 로그인 · 회원가입 */
const slide = document.querySelector(".slide-auth");
if (slide) {
  // 가입 칸(약관 동의 · 안내 문구 포함)이 화면보다 길면 상자를 그만큼 늘린다. 안 그러면 아래가 잘린다.
  if ("ResizeObserver" in window) {
    const fit = () => slide.style.setProperty("--auth-need", Math.max(...[...slide.querySelectorAll(".content")].map((c) => c.offsetHeight)) + 64 + "px");
    const ro = new ResizeObserver(fit);
    slide.querySelectorAll(".content").forEach((c) => ro.observe(c));
  }
  const setMode = (signup) => {
    slide.classList.toggle("is-signup", signup);
    const hb = document.getElementById("auth-btn");
    if (hb) { hb.textContent = signup ? "로그인" : "회원가입"; hb.href = signup ? "#" : "#"; }
    const first = document.querySelector(signup ? "#s-name" : "#l-id");
    setTimeout(() => first && first.focus({ preventScroll: true }), 460);
  };
  document.getElementById("goRight").addEventListener("click", () => { history.replaceState(null, "", "#signup"); setMode(true); });
  document.getElementById("goLeft").addEventListener("click", () => { history.replaceState(null, "", location.pathname + location.search); setMode(false); });
  addEventListener("hashchange", () => setMode(location.hash === "#signup"));
  if (location.hash === "#signup") {
    const parts = slide.querySelectorAll("#slideBox,.topLayer");
    parts.forEach((el) => (el.style.transition = "none"));
    setMode(true);
    requestAnimationFrame(() => requestAnimationFrame(() => parts.forEach((el) => (el.style.transition = ""))));
  }
}

/* 새가족 신청 */
const ncForm = document.getElementById("newcomer-form");
if (ncForm) {
  ncForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!ncForm.reportValidity()) return;
    try {
      await api("POST", "#", {
        name: val("n-name"), phone: val("n-tel"), birthDate: val("n-birth"), area: val("n-area"),
        howFound: val("n-how"), message: val("n-msg"), agreedDocIds: docIds(ncForm)
      });
      ncForm.reset();
      const done = ncForm.querySelector(".form-done");
      done.hidden = false; done.focus();
      document.getElementById("newcomer-msg").hidden = true;
    } catch (err) { say(document.getElementById("newcomer-msg"), err.message); }
  });
}

/* 마이페이지 */
const profile = document.getElementById("profile-form");
if (profile) {
  api("GET", "#").then((me) => {
    document.getElementById("m-name").value = me.name || "";
    document.getElementById("m-id").value = me.loginId || "";
    document.getElementById("m-tel").value = me.phone || "";
    document.getElementById("m-mail").value = me.email || "";
    if (me.mustChangePassword) {
      say(document.getElementById("password-msg"), "임시 비밀번호로 로그인했습니다. 먼저 새 비밀번호를 정해 주세요.", "");
      document.getElementById("password")?.scrollIntoView();
    }
  }).catch(() => (location.href = "#"));
  profile.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!profile.reportValidity()) return;
    try {
      await api("PATCH", "#", { name: val("m-name"), phone: val("m-tel"), email: val("m-mail") });
      say(document.getElementById("profile-msg"), "저장했습니다.", "ok");
    } catch (err) { say(document.getElementById("profile-msg"), err.message); }
  });

  const pwForm = document.getElementById("password-form");
  const pw = document.getElementById("p-new"), pw2 = document.getElementById("p-new2");
  [pw, pw2].forEach((el) => el.addEventListener("input", () => pw2.setCustomValidity(pw2.value && pw.value !== pw2.value ? "비밀번호가 서로 다릅니다." : "")));
  pwForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pwForm.reportValidity()) return;
    try {
      await api("POST", "#", { current: document.getElementById("p-now").value, next: pw.value });
      pwForm.reset();
      say(document.getElementById("password-msg"), "비밀번호를 바꿨습니다. 다른 기기에서는 다시 로그인해야 합니다.", "ok");
    } catch (err) { say(document.getElementById("password-msg"), err.message); }
  });

  const leave = document.getElementById("leave-form");
  leave.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!leave.reportValidity()) return;
    try { await api("DELETE", "#"); location.href = "/"; }
    catch (err) { say(document.getElementById("leave-msg"), err.message); }
  });
}

/* 홈 팝업: "오늘 하루 보지 않기"는 이 브라우저에만 저장 (FR-C6-05) */
const popup = document.getElementById("home-popup");
if (popup && location.pathname === "/") {
  const key = "popup-hide-" + popup.dataset.id, today = new Date().toISOString().slice(0, 10);
  let hidden = false;
  try { hidden = localStorage.getItem(key) === today; } catch {}
  if (!hidden) popup.hidden = false;
  popup.addEventListener("click", (e) => {
    const b = e.target.closest("[data-popup]");
    if (!b) return;
    if (b.dataset.popup === "today") { try { localStorage.setItem(key, today); } catch {} }
    popup.hidden = true;
  });
}

/* 비밀번호 찾기 */
document.getElementById("reset-request-form")?.addEventListener("submit", async (e) => {
  const f = e.currentTarget; e.preventDefault();
  if (!f.reportValidity()) return;
  try { const r = await api("POST", "#", { email: val("r-mail") }); say(document.getElementById("reset-msg"), r.message, "ok"); }
  catch (err) { say(document.getElementById("reset-msg"), err.message); }
});
document.getElementById("reset-form")?.addEventListener("submit", async (e) => {
  const f = e.currentTarget; e.preventDefault();
  const a = document.getElementById("r-new"), b = document.getElementById("r-new2");
  b.setCustomValidity(a.value !== b.value ? "비밀번호가 서로 다릅니다." : "");
  if (!f.reportValidity()) return;
  try { await api("POST", "#", { token: f.dataset.token, newPassword: a.value }); location.href = "#"; }
  catch (err) { say(document.getElementById("reset-msg"), err.message); }
});

/* ── 상담 · 기도 요청 (K1) ── */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ymd = (iso) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).replace(/\.\s?/g, ".").replace(/\.$/, "");
const COUNSEL_STATUS = { RECEIVED: ["접수", "wait"], ASSIGNED: ["배정", "wait"], IN_PROGRESS: ["상담중", "go"], ANSWERED: ["답변완료", "go"], CLOSED: ["종결", "done"] };
const COUNSEL_KIND = { FAITH: "신앙 상담", FAMILY: "가정 상담", CAREER: "진로 상담", PRAYER: "기도 요청", OTHER: "기타" };
const repliesHtml = (c) => c.replies.length
  ? `<ol class="replies">${c.replies.map((r) => `<li><p>${esc(r.body).replace(/\n/g, "<br>")}</p><small>${esc(r.by)} · ${ymd(r.at)}</small></li>`).join("")}</ol>` : "";
const counselItem = (c) => {
  const [st, cls] = COUNSEL_STATUS[c.status];
  return `<li><time datetime="${c.createdAt}">${ymd(c.createdAt)}</time><div><strong>${esc(COUNSEL_KIND[c.kind])} · ${esc(c.title)}</strong>`
    + `<small>${esc(c.code)} · ${c.openness === "ANONYMOUS" ? (c.prayerShown ? "이름 없이 기도 목록에 올림" : "이름 없이 공개를 고름") : "공개 안 함"}</small>${repliesHtml(c)}</div><span class="st ${cls}">${st}</span></li>`;
};

const csForm = document.getElementById("counsel-form");
if (csForm) {
  csForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!csForm.reportValidity()) return;
    try {
      const r = await api("POST", "#", {
        kind: csForm.querySelector("[name=kind]:checked").value, name: val("c-name"), phone: val("c-tel") || "", body: document.getElementById("c-body").value.trim(),
        openness: csForm.querySelector("[name=open]:checked").value, password: document.getElementById("c-pw")?.value || null, agreedDocIds: docIds(csForm)
      });
      const keepName = val("c-name");
      csForm.reset();
      if (csForm.dataset.member === "true") document.getElementById("c-name").value = keepName;
      document.getElementById("counsel-msg").hidden = true;
      const done = csForm.querySelector(".form-done");
      done.textContent = r.message; done.hidden = false; done.focus();
      const code = document.getElementById("lk-code");
      if (code) code.value = r.code;
    } catch (err) { say(document.getElementById("counsel-msg"), err.message); }
  });
}
document.getElementById("lookup-form")?.addEventListener("submit", async (e) => {
  const f = e.currentTarget; e.preventDefault();
  if (!f.reportValidity()) return;
  const out = document.getElementById("lookup-result");
  try {
    const c = await api("POST", "#", { code: val("lk-code"), password: document.getElementById("lk-pw").value });
    document.getElementById("lookup-msg").hidden = true;
    out.innerHTML = `<ul class="my-list">${counselItem(c)}</ul>${c.replies.length ? "" : '<p class="empty-note">아직 답변이 없습니다. 맡은 교역자가 확인하고 있습니다.</p>'}`;
    out.hidden = false;
  } catch (err) { out.hidden = true; say(document.getElementById("lookup-msg"), err.message); }
});

/* ── 마이페이지: 신청 내역 · 내 교적 · 알림 ── */
/* 신청 내역 = 상담 · 기도 요청(K1) + 교육 · 행사 신청(N5). 켜진 것만 불러 날짜 순으로 한 목록에 보인다 */
const SIGNUP_ST = { APPLIED: "wait", CONFIRMED: "go", WAITING: "wait", CANCELED: "done" };
const signupItem = (a) => `<li><time datetime="${a.createdAt}">${ymd(a.createdAt)}</time><div><strong>교육 · 행사 · ${esc(a.title)}</strong>`
  + `<small>${esc(a.dates)}${a.companions ? ` · 함께 오는 사람 ${a.companions}명` : ""} · <a href="/demo-files/tpl-medium/events/${a.programId}/index.html">행사 보기</a>`
  + (a.cancellable ? ` · <a href="#" data-signup-cancel="${a.id}">신청 취소</a> (${esc(a.closesOn)}까지)` : "") + `</small></div>`
  + `<span class="st ${SIGNUP_ST[a.status]}">${esc(a.statusLabel)}</span></li>`;
const myReq = document.getElementById("my-requests");
if (myReq) {
  const load = () => Promise.all([
    myReq.dataset.counsel === "true" ? api("GET", "#").catch(() => []) : [],
    myReq.dataset.signup === "true" ? api("GET", "#").catch(() => []) : []
  ]).then(([cs, ss]) => {
    const rows = [...cs.map((c) => [c.createdAt, counselItem(c)]), ...ss.map((a) => [a.createdAt, signupItem(a)])].sort((x, y) => (x[0] < y[0] ? 1 : -1));
    myReq.innerHTML = rows.map((r) => r[1]).join("");
    document.getElementById("my-requests-empty").hidden = rows.length > 0;
  });
  load();
  myReq.addEventListener("click", async (e) => {
    const a = e.target.closest("[data-signup-cancel]");
    if (!a) return;
    e.preventDefault();
    if (!confirm("이 신청을 취소할까요? 취소하면 되돌릴 수 없습니다.")) return;
    try { await api("POST", `#`); load(); }
    catch (err) { alert(err.message); }
  });
}
const myChurch = document.getElementById("my-church");
if (myChurch) {
  api("GET", "#").then((p) => {
    const rows = [["교적", p.status], ["가정", p.household], ["등록일", p.registeredOn], ["세례", [p.baptism, p.baptizedOn].filter(Boolean).join(" · ")]].filter(([, v]) => v);
    myChurch.innerHTML = `<div class="mc-h">내 교적</div>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}<p>바꿀 내용이 있으면 교회 사무실에 말씀해 주세요.</p>`;
    myChurch.hidden = false;
  }).catch(() => {});   // 교적과 이어지지 않은 계정이면 보이지 않는다
}

const alertsList = document.getElementById("alerts-list");
if (alertsList) {
  const msg = document.getElementById("alerts-msg");
  const loadAlerts = () => api("GET", "#").then((r) => {
    document.getElementById("alerts-count").textContent = r.unread ? `읽지 않은 알림 ${r.unread}개` : `알림 ${r.total}개`;
    document.getElementById("alerts-read").hidden = !r.unread;
    document.getElementById("alerts-empty").hidden = r.rows.length > 0;
    alertsList.innerHTML = r.rows.map((n) => `<li class="${n.read ? "" : "unread"}"><time datetime="${n.at}">${ymd(n.at)}</time><div><strong>${esc(n.title)}</strong>${n.body ? `<small>${esc(n.body)}</small>` : ""}</div>`
      + (n.link ? `<a class="st go" href="${esc(n.link)}" data-read="${n.id}">보기</a>` : `<span class="st done">${n.read ? "읽음" : "새 알림"}</span>`) + "</li>").join("");
  });
  loadAlerts().catch(() => {});
  alertsList.addEventListener("click", (e) => { const a = e.target.closest("[data-read]"); if (a) api("POST", `#`).catch(() => {}); });
  document.getElementById("alerts-read").addEventListener("click", () => api("POST", "#").then(loadAlerts));

  const prefMail = document.getElementById("pref-mail"), prefPush = document.getElementById("pref-push");
  const savePref = () => api("PUT", "#", { email: prefMail.checked, push: prefPush.checked })
    .then(() => say(msg, "알림 설정을 저장했습니다.", "ok")).catch((err) => say(msg, err.message));
  api("GET", "#").then((p) => { prefMail.checked = p.email; prefPush.checked = p.push; }).catch(() => {});
  [prefMail, prefPush].forEach((c) => c.addEventListener("change", savePref));

  // 웹 푸시: 서비스 워커를 등록하고, 알림을 허락하면 구독 정보를 서버에 맡긴다
  const on = document.getElementById("push-on"), off = document.getElementById("push-off"), state = document.getElementById("push-state");
  const pushOk = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
  const showPush = (sub) => {
    on.hidden = !!sub; off.hidden = !sub;
    state.textContent = sub ? "이 기기에서 알림을 받고 있습니다." : Notification.permission === "denied"
      ? "브라우저에서 이 사이트 알림을 막아 두었습니다. 주소창 왼쪽 자물쇠에서 알림을 허용해 주세요." : "이 기기에서 알림을 켜야 받을 수 있습니다.";
  };
  if (!pushOk) { on.hidden = true; state.textContent = "이 브라우저는 알림을 지원하지 않습니다. 메일과 이 화면으로 받으실 수 있습니다."; }
  else {
    navigator.serviceWorker.register("/demo-files/tpl-medium/sw.js").then((reg) => reg.pushManager.getSubscription()).then(showPush).catch(() => {});
    on.addEventListener("click", async () => {
      try {
        if (await Notification.requestPermission() !== "granted") { showPush(null); return; }
        const reg = await navigator.serviceWorker.ready;
        const { publicKey } = await api("GET", "#");
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) });
        await api("POST", "#", sub.toJSON());
        showPush(sub); say(msg, "이 기기에서 알림을 켰습니다.", "ok");
      } catch (err) { say(msg, "알림을 켜지 못했습니다: " + err.message); }
    });
    off.addEventListener("click", async () => {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) { await api("POST", "#", { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
      showPush(null); say(msg, "이 기기 알림을 껐습니다.", "ok");
    });
  }
}

/* ── 마이페이지: 증명서 (O4) ── */
const certForm = document.getElementById("cert-form");
if (certForm) {
  const ST = { REQUESTED: ["신청", "wait"], ISSUED: ["발급", "go"], REJECTED: ["반려", "done"] };
  const KIND = { MEMBER: "교인 증명서", BAPTISM: "세례 증명서" };
  const list = document.getElementById("my-certs");
  const load = () => api("GET", "#").then((rows) => {
    list.innerHTML = rows.map((c) => `<li><time datetime="${c.createdAt}">${ymd(c.createdAt)}</time><div><strong>${KIND[c.kind]} ${c.copies}부</strong>`
      + `<small>${esc(c.purpose)}${c.no ? " · 발급 번호 " + esc(c.no) : ""}${c.rejectReason ? " · " + esc(c.rejectReason) : ""}</small></div>`
      + (c.status === "ISSUED" ? `<a class="st go" href="/demo-files/tpl-medium/certificates/${c.id}/index.html" target="_blank" rel="noopener">인쇄 · PDF</a>` : `<span class="st ${ST[c.status][1]}">${ST[c.status][0]}</span>`) + "</li>").join("");
  }).catch(() => {});
  load();
  certForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!certForm.reportValidity()) return;
    try {
      await api("POST", "#", { kind: val("ct-kind"), purpose: val("ct-purpose"), copies: Number(val("ct-copies")) });
      certForm.reset(); say(document.getElementById("cert-msg"), "신청했습니다. 승인되면 알림으로 알려 드립니다.", "ok"); load();
    } catch (err) { say(document.getElementById("cert-msg"), err.message); }
  });
}

/* 하위 메뉴 줄: 지금 보는 구간 표시 (같은 쪽 안의 #구간 링크만, D-25) */
(() => {
  const links = [...document.querySelectorAll(".tabbar a[href*='#']")].filter((a) => {
    const u = new URL(a.href, location.href);
    return u.pathname === location.pathname && u.hash && document.querySelector(u.hash);
  });
  if (!links.length || !("IntersectionObserver" in window)) return;
  const byId = new Map(links.map((a) => [new URL(a.href, location.href).hash.slice(1), a]));
  const mark = (id) => links.forEach((a) => (a === byId.get(id) ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
  const io = new IntersectionObserver((es) => {
    const on = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (on) mark(on.target.id);
  }, { rootMargin: "-150px 0px -55% 0px" });
  byId.forEach((_, id) => io.observe(document.getElementById(id)));
})();

/* 섬기는 분들: 사진을 누르면(휴대폰) 허리까지 나온 미리보기를 열고 닫는다. 넓은 화면은 커서만 올려도 CSS로 보인다 (D-27) */
(() => {
  const btns = [...document.querySelectorAll(".staff-ph")];
  if (!btns.length) return;
  const close = (except) => btns.forEach((b) => b !== except && b.setAttribute("aria-expanded", "false"));
  btns.forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = b.getAttribute("aria-expanded") !== "true";
    close(b); b.setAttribute("aria-expanded", String(open));
  }));
  document.addEventListener("click", () => close());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
})();
