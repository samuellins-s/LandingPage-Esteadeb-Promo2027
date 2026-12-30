/* Luz interativa: reflexo no vidro, inclinação 3D, onda de cor nos botões
   e o foco de luz que segue o cursor. */
{
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let foco = null;
  let inclinado = null;
  let evento = null;

  if (!calmo) {
    foco = document.createElement("div");
    foco.className = "luz-cursor";
    document.body.append(foco);
  }

  const definir = (el, vars) => {
    for (const nome in vars) el.style.setProperty(nome, vars[nome]);
  };

  const endireitar = () => {
    inclinado?.classList.remove("inclinado");
    inclinado = null;
  };

  /* A onda de cor nasce no ponto de entrada; por isso só é medida ao entrar */
  const marcarBotao = (e) => {
    const area = e.target.closest?.(".botao, .portal");
    if (!area || area.contains(e.relatedTarget)) return;
    const botao = area.matches(".botao") ? area : area.querySelector(".botao");
    const r = botao.getBoundingClientRect();
    definir(botao, { "--bx": `${e.clientX - r.left}px`, "--by": `${e.clientY - r.top}px` });
  };

  const iluminar = () => {
    const e = evento;
    evento = null;
    const vidro = e.target.closest?.(".vidro");

    if (vidro) {
      const r = vidro.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      definir(vidro, { "--mx": `${x}px`, "--my": `${y}px` });

      if (e.pointerType === "mouse" && !calmo && vidro.matches(".portal, .oferta")) {
        if (inclinado !== vidro) endireitar();
        inclinado = vidro;
        vidro.classList.add("inclinado");
        definir(vidro, {
          "--rx": `${(0.5 - y / r.height) * 9}deg`,
          "--ry": `${(x / r.width - 0.5) * 11}deg`,
        });
      }
    }
    if (inclinado && inclinado !== vidro) endireitar();

    if (foco && e.pointerType === "mouse") {
      foco.classList.add("acesa");
      foco.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    }
  };

  const agendar = (e) => {
    if (!evento) requestAnimationFrame(iluminar);
    evento = e;
  };

  document.addEventListener("pointerover", marcarBotao, { passive: true });
  document.addEventListener("pointermove", agendar, { passive: true });
  document.addEventListener("pointerdown", agendar, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => {
    endireitar();
    foco?.classList.remove("acesa");
  });
}
