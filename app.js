(() => {
  const S = window.SITE || {};
  const $ = (q, e = document) => e.querySelector(q);
  const $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const progresso = (el) => limitar(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - innerHeight));

  /* ── Filme de abertura: quadros renderizados, tocados pela rolagem ── */
  const cine = $(".cine"), canvas = $(".cine-canvas"), ctx = canvas.getContext("2d", { alpha: false });
  const retrato = matchMedia("(max-width: 760px)");
  const etiquetas = $(".etiquetas"), fios = $(".fios"), faixas = [...$$(".momento"), etiquetas];
  // deslocamento da etiqueta em relação à peça (fração da tela): [x, y]
  const LADO = { rolamento: [-.1, .2], cubo: [-.1, .19], disco: [.055, .035], pinca: [.1, -.015], porcas: [.0, -.15] };
  let conj, quadros, trilha, atual = 0, ultimo = -1, vezCarga = 0;

  function preparar() {
    conj = retrato.matches ? S.frames.mobile : S.frames.desktop;
    quadros = new Array(conj.total); trilha = null; ultimo = -1;
    const vez = ++vezCarga;
    fetch(conj.trilha).then((r) => r.json()).then((t) => { if (vez === vezCarga) { trilha = t; ultimo = -1; } }).catch(() => {});
    // carrega em passadas, para cobrir o filme inteiro cedo
    const fila = [];
    for (const passo of reduzir ? [conj.total] : [8, 4, 2, 1]) for (let i = 0; i < conj.total; i += passo) if (!fila.includes(i)) fila.push(i);
    const proximo = () => {
      if (vez !== vezCarga || !fila.length) return;
      const i = fila.shift(), img = new Image();
      img.onload = () => { quadros[i] = img; ultimo = -1; proximo(); };
      img.onerror = proximo;
      img.src = conj.src.replace("{n}", String(i + 1).padStart(4, "0"));
    };
    for (let n = 0; n < 6; n++) proximo();
  }
  const perto = (i) => { for (let d = 0; d < conj.total; d++) { if (quadros[i - d]) return i - d; if (quadros[i + d]) return i + d; } return -1; };

  function medir() {
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); ultimo = -1;
  }
  const caber = (img) => { const e = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight), w = img.naturalWidth * e, h = img.naturalHeight * e; return [(canvas.width - w) / 2, (canvas.height - h) / 2, w, h]; };

  function desenhar(f) {
    if (Math.abs(f - ultimo) < .004) return;
    const i = Math.floor(f), a = perto(i); if (a < 0) return;
    const r = caber(quadros[a]);
    ctx.globalAlpha = 1; ctx.drawImage(quadros[a], ...r);
    const b = quadros[i + 1], t = f - i;
    if (a === i && b && t > .02) { ctx.globalAlpha = t; ctx.drawImage(b, ...r); } // mistura com o quadro seguinte
    ultimo = f;
    if (trilha && !retrato.matches) ligarEtiquetas(f, r);
  }

  function ligarEtiquetas(f, r) {
    const k = canvas.width / canvas.clientWidth, W = canvas.clientWidth, H = canvas.clientHeight;
    const i = Math.floor(f), j = Math.min(i + 1, conj.total - 1), t = f - i; let d = "";
    for (const li of etiquetas.children) {
      const p = li.dataset.peca, A = trilha[p][i], B = trilha[p][j], L = LADO[p];
      const x = (r[0] + (A[0] + (B[0] - A[0]) * t) * r[2]) / k, y = (r[1] + (A[1] + (B[1] - A[1]) * t) * r[3]) / k;
      const lx = limitar(x + L[0] * W, 24, W - 210), ly = limitar(y + L[1] * H, 90, H - 60);
      li.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`;
      // o fio sai da borda do balão em direção à peça
      const cx = lx + 17, cy = ly + 17, an = Math.atan2(y - cy, x - cx);
      d += `<path d="M${cx + Math.cos(an) * 17} ${cy + Math.sin(an) * 17}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="4"/>`;
    }
    fios.innerHTML = d;
  }

  function marcarFaixas(p) {
    for (const m of faixas) {
      const de = +m.dataset.de, ate = +m.dataset.ate;
      m.classList.toggle("ativo", p >= de && (p < ate || ate >= 1));
    }
    $(".cine-palco").classList.toggle("titulo", p < .2);
    fios.classList.toggle("ativo", etiquetas.classList.contains("ativo") && !retrato.matches);
  }

  /* ── Esteira dos cinco elos: rolagem vertical vira horizontal ── */
  const elos = $(".elos"), trilho = $(".esteira-trilho"), esteira = $(".esteira");
  let posE = 0;
  const moverEsteira = () => {
    const alvo = progresso(elos) * Math.max(0, trilho.offsetWidth - innerWidth);
    posE += (alvo - posE) * .16; if (Math.abs(alvo - posE) < .2) posE = alvo;
    trilho.style.transform = `translate3d(${-posE.toFixed(1)}px,0,0)`;
  };
  // se o teclado ou a busca rolar a faixa por dentro, devolve para a rolagem da página
  if (!reduzir) esteira.addEventListener("scroll", () => { esteira.scrollLeft = 0; });
  if (!reduzir) esteira.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault(); scrollBy({ top: (e.key === "ArrowRight" ? 1 : -1) * (elos.offsetHeight - innerHeight) / 4, behavior: "smooth" });
  });

  /* ── Fundo em descida: cada trecho da página tem um andar da fábrica ── */
  const torre = $(".fundo-torre"), paradas = $$("[data-andar]"), F = S.fundo || {}, telao = $(".fundo-video");
  const ANDARES = 7, fracao = (f) => (2.8 + 8 * f) / 63.2; // centro de cada andar dentro da imagem
  let pontos = [], posF = -1, filme = [], ultF = -1;
  const mapear = () => { pontos = paradas.map((e) => { const r = e.getBoundingClientRect(); return [r.top + scrollY + r.height / 2, +e.dataset.andar]; }).sort((a, b) => a[0] - b[0]); };
  const andarEm = (y) => {
    if (y <= pontos[0][0]) return pontos[0][1];
    for (let i = 1; i < pontos.length; i++) if (y <= pontos[i][0]) { const [a, b] = [pontos[i - 1], pontos[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
    return pontos.at(-1)[1];
  };
  function descer() {
    const alvo = andarEm(scrollY + innerHeight / 2);
    if (posF < 0 || reduzir) posF = alvo; posF += (alvo - posF) * .1; if (Math.abs(alvo - posF) < .0005) posF = alvo;
    if (F.total) return passarFilme(posF / ANDARES * (F.total - 1));
    const H = torre.offsetHeight, y = limitar(H * fracao(posF) - innerHeight / 2, 0, Math.max(0, H - innerHeight));
    torre.style.transform = `translate3d(0,${(-y).toFixed(1)}px,0)`;
  }
  // Vídeo do Google Flow fatiado em quadros (ver google-flow.md). Só entra quando fundo.total > 0.
  function passarFilme(f) {
    const i = Math.round(f);
    for (const d of [0, 1, 2, 3, -1, 4, 5, 6, 8, 10, 12]) { const n = i + d; if (n >= 0 && n < F.total && !filme[n]) { const im = filme[n] = new Image(); im.onload = () => { ultF = -1; }; im.src = F.src.replace("{n}", String(n + 1).padStart(4, "0")); } }
    let k = -1; for (let d = 0; d < F.total && k < 0; d++) for (const n of [i - d, i + d]) if (filme[n]?.naturalWidth) { k = n; break; }
    if (k < 0 || k === ultF) return;
    const im = filme[k], w = telao.width = Math.round(innerWidth * Math.min(devicePixelRatio || 1, 1.5)), h = telao.height = Math.round(w * innerHeight / innerWidth);
    const e = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    telao.getContext("2d").drawImage(im, (w - im.naturalWidth * e) / 2, (h - im.naturalHeight * e) / 2, im.naturalWidth * e, im.naturalHeight * e); ultF = k;
  }
  if (F.total) { telao.hidden = false; torre.hidden = true; torre.style.display = "none"; }
  mapear(); new ResizeObserver(mapear).observe(document.body); addEventListener("resize", () => { mapear(); ultF = -1; });
  if (reduzir) { addEventListener("scroll", descer, { passive: true }); addEventListener("load", descer); }
  const visivel = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -100 && r.top < innerHeight + 100; };
  function ciclo() {
    if (visivel(cine)) {
      const alvo = progresso(cine) * (conj.total - 1);
      atual += (alvo - atual) * .14; if (Math.abs(alvo - atual) < .01) atual = alvo;
      desenhar(atual); marcarFaixas(atual / (conj.total - 1));
    }
    if (visivel(elos)) moverEsteira();
    if (cine.getBoundingClientRect().bottom < innerHeight + 50) descer();
    requestAnimationFrame(ciclo);
  }
  preparar(); medir();
  addEventListener("resize", medir);
  retrato.addEventListener("change", () => { atual = 0; fios.innerHTML = ""; preparar(); medir(); });
  if (reduzir) { marcarFaixas(0); const t = setInterval(() => { if (quadros[0]) { desenhar(0); clearInterval(t); } }, 60); addEventListener("resize", () => desenhar(0)); }
  else requestAnimationFrame(ciclo);

  /* ── Topo e menu ── */
  const topo = $(".topo"), menu = $(".menu"), bm = $(".menu-botao");
  const pintarTopo = () => topo.classList.toggle("papel", cine.getBoundingClientRect().bottom < 90 || menu.classList.contains("aberto"));
  addEventListener("scroll", pintarTopo, { passive: true }); pintarTopo();
  const abrir = (v) => { menu.classList.toggle("aberto", v); bm.setAttribute("aria-expanded", v); bm.textContent = v ? "Fechar" : "Menu"; pintarTopo(); };
  bm.addEventListener("click", () => abrir(!menu.classList.contains("aberto")));
  menu.addEventListener("click", (e) => e.target.closest("a") && abrir(false));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("aberto")) { abrir(false); bm.focus(); } });
  $$("[data-ano]").forEach((e) => (e.textContent = new Date().getFullYear()));

  /* ── Colmeia: 200 porcas, 37 azuis = 18,5% ── */
  const col = $(".colmeia");
  {
    const C = 20, L = 10, R = 20, dx = R * Math.sqrt(3), dy = R * 1.5, r = R - 2.2, f = r * .5; let s = "";
    for (let c = 0; c < C; c++) for (let l = 0; l < L; l++) {
      const x = dx * (c + .5 + (l % 2) * .5), y = R + dy * l, n = c * L + l;
      const h = [...Array(6)].map((_, i) => { const a = Math.PI / 3 * i + Math.PI / 6; return `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`; }).join("L");
      s += `<path${n < 37 ? ` class="a" style="transition-delay:${n * 28}ms"` : ""} fill-rule="evenodd" d="M${h}ZM${x - f} ${y}a${f} ${f} 0 1 0 ${2 * f} 0a${f} ${f} 0 1 0 ${-2 * f} 0Z"/>`;
    }
    col.innerHTML = `<svg viewBox="0 0 ${dx * (C + .5)} ${dy * (L - 1) + 2 * R}" aria-hidden="true">${s}</svg>`;
    new IntersectionObserver((e, o) => e[0].isIntersecting && (col.classList.add("viva"), o.disconnect()), { threshold: .35 }).observe(col);
  }

  /* ── WhatsApp e contatos (config.js) ── */
  const num = String(S.whatsapp?.numero || "").replace(/\D/g, ""), email = S.contato?.email || "";
  const contatos = $(".contatos");
  const link = (href, txt) => { const a = document.createElement("a"); a.href = href; a.textContent = txt; contatos.append(contatos.childNodes.length ? " ou " : "Se preferir, ", a); contatos.hidden = false; };
  if (num) {
    const url = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`, w = $(".whats");
    w.href = url; link(url, "chame no WhatsApp");
    new IntersectionObserver(([e]) => (w.hidden = e.isIntersecting || scrollY < innerHeight), { threshold: 0 }).observe($(".form"));
    addEventListener("scroll", () => { const r = $(".form").getBoundingClientRect(); w.hidden = scrollY < innerHeight || (r.top < innerHeight && r.bottom > 0); }, { passive: true });
  }
  if (email) link(`mailto:${email}`, email);

  /* ── Formulário ── */
  $$("[data-papel]").forEach((a) => a.addEventListener("click", () => { $(`input[name=papel][value="${a.dataset.papel}"]`).checked = true; }));
  const form = $(".form"), status = $(".form-status"), botao = $("button", form);
  const avisar = (t, c = "") => { status.textContent = t; status.className = `form-status campo--todo ${c}`; };
  const conferir = (c) => {
    const ok = c.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value) : c.type === "tel" ? c.value.replace(/\D/g, "").length >= 10 : c.value.trim().length > 1;
    const campo = c.closest(".campo"); campo.classList.toggle("erro", !ok); c.setAttribute("aria-invalid", !ok);
    let av = $(".aviso", campo);
    if (!ok && !av) { av = document.createElement("span"); av.className = "aviso"; av.id = c.id + "-aviso"; campo.append(av); c.setAttribute("aria-describedby", av.id); }
    if (av) av.textContent = ok ? "" : c.type === "email" ? "Digite um e-mail completo, como nome@empresa.com.br" : c.type === "tel" ? "Inclua o DDD e o número" : "Preencha este campo";
    return ok;
  };
  form.addEventListener("input", (e) => e.target.closest(".erro") && conferir(e.target));
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (form.elements._honey.value) return;
    const ruins = $$("[required]", form).filter((c) => !conferir(c));
    if (ruins.length) { ruins[0].focus(); return avisar("Confira os campos marcados.", "falha"); }
    if (!email && !S.contato?.web3formsChave) return avisar("O envio ainda não está ligado neste site. Fale com a CPL pelo LinkedIn.", "falha");
    const dados = Object.fromEntries(new FormData(form)); delete dados._honey;
    const w3 = S.contato.web3formsChave;
    const url = w3 ? "https://api.web3forms.com/submit" : `https://formsubmit.co/ajax/${encodeURIComponent(email)}`;
    const corpo = w3 ? { access_key: w3, subject: S.contato.assunto, from_name: S.nome, ...dados } : { _subject: S.contato.assunto, _template: "table", ...dados };
    botao.disabled = true; avisar("Enviando…");
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(corpo) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) === "false") throw new Error(j.message || r.status);
      form.reset(); avisar("Cadastro enviado. A CPL vai responder pelo contato que você deixou.");
    } catch (e) {
      console.warn("Falha no envio:", e);
      avisar(num ? "Não foi possível enviar agora. Seus dados continuam aqui: tente de novo ou chame no WhatsApp." : "Não foi possível enviar agora. Seus dados continuam aqui: tente de novo em instantes.", "falha");
    } finally { botao.disabled = false; }
  });
})();
