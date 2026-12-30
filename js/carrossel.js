/* Carrossel automático. Também responde a: dedo (rolagem nativa), mouse (arrastar), setas, pontos e teclado. */
document.querySelectorAll("[data-carrossel]").forEach((raiz) => {
  const trilho = raiz.querySelector("[data-trilho]");
  const pontos = raiz.querySelector("[data-pontos]");
  const cards = [...trilho.children];
  if (!cards.length) return;

  const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");
  let atual = 0;

  pontos.innerHTML = cards
    .map((_, i) => `<button type="button" aria-label="Ver promoção ${i + 1} de ${cards.length}"><i></i></button>`)
    .join("");
  const botoes = [...pontos.children];

  /* Posição de rolagem que deixa o card no centro */
  const posicaoDe = (i) =>
    cards[i].offsetLeft + cards[i].offsetWidth / 2 - trilho.clientWidth / 2;

  const maisProximo = () => {
    const distancias = cards.map((_, i) => Math.abs(posicaoDe(i) - trilho.scrollLeft));
    return distancias.indexOf(Math.min(...distancias));
  };

  const irPara = (i) => {
    const destino = (i + cards.length) % cards.length;
    trilho.scrollTo({
      left: posicaoDe(destino),
      behavior: semMovimento.matches ? "auto" : "smooth",
    });
  };

  const marcar = () => {
    atual = maisProximo();
    cards.forEach((c, i) => c.classList.toggle("ativa", i === atual));
    botoes.forEach((b, i) => {
      if (i === atual) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
  };

  let quadro;
  trilho.addEventListener("scroll", () => {
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(marcar);
  }, { passive: true });

  raiz.querySelector("[data-anterior]").addEventListener("click", () => irPara(atual - 1));
  raiz.querySelector("[data-proxima]").addEventListener("click", () => irPara(atual + 1));
  botoes.forEach((b, i) => b.addEventListener("click", () => irPara(i)));

  trilho.addEventListener("keydown", (e) => {
    if (e.target !== trilho) return;
    if (e.key === "ArrowRight") { e.preventDefault(); irPara(atual + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); irPara(atual - 1); }
  });

  /* Arrastar com o mouse. No toque, a rolagem nativa já faz o trabalho. */
  let arraste = null;
  let arrastou = false;

  trilho.addEventListener("pointerdown", (e) => {
    arrastou = false;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    arraste = { x: e.clientX, rolagem: trilho.scrollLeft, card: atual };
  });

  window.addEventListener("pointermove", (e) => {
    if (!arraste) return;
    const dx = e.clientX - arraste.x;
    if (Math.abs(dx) > 6) {
      arrastou = true;
      trilho.classList.add("arrastando");
    }
    if (arrastou) trilho.scrollLeft = arraste.rolagem - dx;
  });

  const soltar = (e) => {
    if (!arraste) return;
    const { x, card } = arraste;
    arraste = null;
    if (!arrastou) return;
    const dx = e.clientX - x;
    let destino = maisProximo();
    // Um arraste curto já basta para trocar de card
    if (destino === card && Math.abs(dx) > 50) destino = card - Math.sign(dx);
    irPara(Math.max(0, Math.min(cards.length - 1, destino)));
    // O encaixe volta só depois da animação, para não dar tranco
    setTimeout(() => trilho.classList.remove("arrastando"), 450);
  };
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);

  /* Não abre o link quando o gesto foi um arraste */
  trilho.addEventListener("click", (e) => {
    if (arrastou) { e.preventDefault(); arrastou = false; }
  }, true);

  addEventListener("resize", () => {
    trilho.scrollTo({ left: posicaoDe(atual), behavior: "instant" });
  });

  // Em telas largas começa no segundo card, para preencher os dois lados
  const inicial = innerWidth >= 860 ? 1 : 0;
  trilho.scrollTo({ left: posicaoDe(inicial), behavior: "instant" });
  marcar();

  /* ---- Rolagem automática ----
     O relógio é a animação do ponto ativo (CSS). Ela só corre com a classe
     "rodando" e, ao terminar, avança um card. */
  const pausa = raiz.querySelector("[data-pausa]");
  let sentido = 1;
  let naTela = false, mouseEmCima = false, tocando = false, focado = false;

  const ajustar = () => {
    raiz.classList.toggle("rodando", naTela && !mouseEmCima && !tocando && !focado);
  };

  pontos.addEventListener("animationend", () => {
    // Vai e volta, para nunca rebobinar todos os cards de uma vez
    if (atual === cards.length - 1) sentido = -1;
    if (atual === 0) sentido = 1;
    irPara(atual + sentido);
  });

  const parar = (parado) => {
    raiz.classList.toggle("parado", parado);
    pausa.setAttribute("aria-label", parado ? "Retomar rolagem automática" : "Pausar rolagem automática");
  };
  pausa.addEventListener("click", () => parar(!raiz.classList.contains("parado")));
  if (semMovimento.matches) pausa.hidden = true;

  // Quem está lendo ou navegando nos cards não é interrompido
  trilho.addEventListener("pointerenter", (e) => { mouseEmCima = e.pointerType === "mouse"; ajustar(); });
  trilho.addEventListener("pointerleave", () => { mouseEmCima = false; ajustar(); });
  trilho.addEventListener("touchstart", () => { tocando = true; ajustar(); }, { passive: true });
  ["touchend", "touchcancel"].forEach((tipo) =>
    trilho.addEventListener(tipo, () => { tocando = false; ajustar(); }, { passive: true }));
  raiz.addEventListener("focusin", (e) => { focado = e.target !== pausa && e.target.matches(":focus-visible"); ajustar(); });
  raiz.addEventListener("focusout", () => { focado = false; ajustar(); });
  new IntersectionObserver(([e]) => { naTela = e.isIntersecting; ajustar(); }, { threshold: 0.4 }).observe(raiz);
});
