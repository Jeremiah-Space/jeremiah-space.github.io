// N5 교육 · 행사 신청 (FR-N5-05 ~ 08): 상세의 신청 창, 비회원 내 신청 확인 · 취소. api() · say() · esc()는 main.js 것을 쓴다.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // 상세: 신청 창
  const dlg = $("#ev-dlg");
  if (dlg) {
    const form = $("#ev-form"), done = $("#ev-done"), err = $("#ev-err");
    let applied = false;
    // 회원은 이름 · 휴대폰을 미리 채운다 (FR-N5-06)
    if (dlg.dataset.member === "true") {
      api("GET", "#").then((me) => {
        if (!$("#e-name").value) $("#e-name").value = me.name || "";
        if (!$("#e-tel").value) $("#e-tel").value = me.phone || "";
        if (!$("#e-mail").value) $("#e-mail").value = me.email || "";
      }).catch(() => {});
    }
    $$("[data-open]").forEach((b) => b.addEventListener("click", () => { form.hidden = false; done.hidden = true; err.hidden = true; dlg.showModal(); $("#e-name").focus(); }));
    $$("[data-close]", dlg).forEach((b) => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    // 신청을 마치고 닫으면 남은 자리 · 상태를 새로 보여 준다
    dlg.addEventListener("close", () => { if (applied) location.reload(); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const miss = [];
      if (!$("#e-name").value.trim()) miss.push("이름");
      if (!/^01[0-9]-?\d{3,4}-?\d{4}$/.test($("#e-tel").value.trim())) miss.push("휴대폰(010-0000-0000)");
      if ($("#e-mail").value.trim() && !$("#e-mail").checkValidity()) miss.push("이메일");
      if (!$("#e-ok").checked) miss.push("개인정보 동의");
      if (miss.length) { err.textContent = `다음을 확인해 주세요: ${miss.join(" · ")}`; err.hidden = false; return; }
      const answers = $$("[data-q]", form).map((q) => (q.querySelector("input[type=radio]:checked") || q.querySelector("textarea"))?.value.trim() || "");
      const btn = form.querySelector("[type=submit]");
      btn.disabled = true;
      try {
        const r = await api("POST", `#`, {
          name: $("#e-name").value.trim(), phone: $("#e-tel").value.trim(), companions: Number($("#e-with")?.value || 0),
          answers, email: $("#e-mail").value.trim() || null, agreedDocIds: [Number($("#e-ok").dataset.docId)]
        });
        applied = true;
        $("#ev-code").textContent = r.code;
        $("#ev-done-t").textContent = r.status === "WAITING" ? `대기 ${r.waitRank}번으로 받았습니다` : "신청을 받았습니다";
        $("#ev-done-msg").textContent = r.status === "WAITING" ? r.message : "담당자가 확인하면 확정을 알려 드립니다. 이메일을 적으셨다면 메일로도 보냅니다.";
        form.hidden = true; done.hidden = false; done.focus();
      } catch (x) { err.textContent = x.message; err.hidden = false; err.focus?.(); }
      finally { btn.disabled = false; }
    });
  }

  // 비회원 내 신청 확인 · 취소
  const ck = $("#ck-form");
  if (ck) {
    const out = $("#ck-result"), err = $("#ck-err");
    let last = null;
    const show = (r) => {
      $("#ck-title").textContent = r.title;
      const pill = $("#ck-pill");
      pill.textContent = r.statusLabel;
      pill.className = "ev-pill" + (r.status === "CANCELED" ? " off" : "");
      $("#ck-code").textContent = r.code;
      $("#ck-when").textContent = r.when;
      $("#ck-who").textContent = r.name + (r.companions ? ` · 함께 오는 사람 ${r.companions}명` : "");
      $("#ck-close").textContent = r.status === "CANCELED" ? "취소한 신청입니다" : r.cancellable ? `${r.closesOn}까지 취소할 수 있습니다` : `${r.closesOn} 마감 · 취소 기간이 지났습니다`;
      $("#ck-event").href = `/demo-files/tpl-medium/events/${r.programId}/index.html`;
      const c = $("#ck-cancel");
      c.hidden = !r.cancellable; c.disabled = false; c.textContent = "신청 취소";
      out.hidden = false;
    };
    ck.addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = $("#ck-no").value.trim().toUpperCase(), last4 = $("#ck-tel").value.trim();
      if (!code || !/^\d{4}$/.test(last4)) { say(err, "접수 번호와 휴대폰 뒤 4자리(숫자 4개)를 적어 주세요."); out.hidden = true; return; }
      try {
        const r = await api("POST", "#", { code, last4 });
        last = { code, last4 }; err.hidden = true; show(r); out.focus();
      } catch (x) { out.hidden = true; say(err, x.message); }
    });
    $("#ck-cancel").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      if (!last || !confirm("이 신청을 취소할까요? 취소하면 되돌릴 수 없습니다.")) return;
      btn.disabled = true;
      try { show(await api("POST", "#", last)); }
      catch (x) { btn.disabled = false; say(err, x.message); }
    });
  }
})();
