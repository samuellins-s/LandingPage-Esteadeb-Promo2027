/* Faíscas de luz subindo ao fundo, inspiradas na chama da logo.
   Desviam do cursor e estouram onde a pessoa toca.
   Desenha 30 vezes por segundo e em resolução simples, para não pesar. */
document.querySelectorAll("[data-faiscas]").forEach((tela) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = tela.getContext("2d");
  const cores = {
    presencial: ["#ffd400", "#ffb000"],
    ead: ["#8be9ff", "#ffffff"],
    semipresencial: ["#9ff7c9", "#ffd400"],
  }[document.body.dataset.modalidade] || ["#ffd400", "#8be9ff"];
  let largura, altura, faiscas = [], quadro = null, visivel = true, anterior = 0, vidros = [];

  const nova = (y) => ({
    x: Math.random() * largura,
    y: y ?? altura + 10,
    raio: 1 + Math.random() * 2.4,
    vel: 0.25 + Math.random() * 0.8,
    fase: Math.random() * 6.28,
    cor: cores[Math.random() < 0.6 ? 0 : 1],
  });

  const palco = tela.parentElement;
  let ponteiro = null;
  const local = (e) => {
    const r = tela.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  palco.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") ponteiro = local(e);
  }, { passive: true });
  palco.addEventListener("pointerleave", () => { ponteiro = null; });
  palco.addEventListener("pointerdown", (e) => {
    const p = local(e);
    for (let i = 0; i < 16; i++) {
      const angulo = Math.random() * 6.283;
      const forca = 1.5 + Math.random() * 4;
      faiscas.push({
        ...nova(p.y), x: p.x, fase: 0, vida: 1,
        dx: Math.cos(angulo) * forca, dy: Math.sin(angulo) * forca,
      });
    }
  }, { passive: true });

  const medir = () => {
    largura = tela.clientWidth;
    altura = tela.clientHeight;
    tela.width = largura;
    tela.height = altura;
    const total = Math.min(60, Math.round(largura / 16));
    faiscas = Array.from({ length: total }, () => nova(Math.random() * altura));
    const base = tela.getBoundingClientRect();
    vidros = [...palco.querySelectorAll(".vidro")].map((v) => {
      const r = v.getBoundingClientRect();
      return [r.left - base.left, r.top - base.top, r.width, r.height];
    });
  };

  const desenhar = (agora) => {
    quadro = requestAnimationFrame(desenhar);
    if (agora - anterior < 30) return;
    anterior = agora;
    ctx.clearRect(0, 0, largura, altura);
    faiscas = faiscas.filter((f) => f.vida === undefined || f.vida > 0);
    faiscas.forEach((f, i) => {
      f.y -= f.vel * 2;
      f.fase += 0.04;
      if (f.vida !== undefined) {
        f.x += f.dx * 2; f.y += f.dy * 2;
        f.dx *= 0.9; f.dy *= 0.9;
        f.vida -= 0.036;
      } else if (f.y < -10) {
        faiscas[i] = nova();
        return;
      }
      let perto = 0;
      if (ponteiro) {
        const dx = f.x - ponteiro.x, dy = f.y - ponteiro.y;
        const dist = Math.hypot(dx, dy) || 1;
        perto = Math.max(0, 1 - dist / 150);
        f.x += (dx / dist) * perto * 4.4;
        f.y += (dy / dist) * perto * 4.4;
      }
      ctx.globalAlpha = f.vida !== undefined
        ? Math.max(0, f.vida)
        : Math.min(1, Math.max(0, Math.min(1, f.y / altura)) * (0.5 + Math.sin(f.fase * 2) * 0.3) + perto);
      ctx.fillStyle = f.cor;
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(f.fase) * 14, f.y, f.raio, 0, 6.283);
      ctx.fill();
    });
    // Nenhuma faísca passa por trás dos textos dos painéis
    vidros.forEach((v) => ctx.clearRect(...v));
  };

  const alternar = () => {
    cancelAnimationFrame(quadro);
    if (visivel && !document.hidden) quadro = requestAnimationFrame(desenhar);
  };

  new ResizeObserver(medir).observe(tela);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; alternar(); }).observe(tela);
  document.addEventListener("visibilitychange", alternar);
  medir();
});
