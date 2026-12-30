/* Monta os cards de oferta em qualquer lista com [data-ofertas]. */
{
  const ICONES = {
    presencial:
      '<svg class="icone" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2 2 7.5V10h20V7.5zM4 11.5h3V18H4zM10.5 11.5h3V18h-3zM17 11.5h3V18h-3zM2 19.5h20V22H2z"/></svg>',
    ead:
      '<svg class="icone" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5 4h14a2 2 0 0 1 2 2v10H3V6a2 2 0 0 1 2-2zm5 3v6l5-3zM1 17.5h22a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 1 17.5z"/></svg>',
    semipresencial:
      '<svg class="icone" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a8 8 0 0 0-8 8c0 5.5 8 12 8 12s8-6.5 8-12a8 8 0 0 0-8-8zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/></svg>',
  };

  const blocoPreco = ({ de, por }) => {
    const [reais, centavos] = emReais(por).split(",");
    return `
      <p class="oferta__de">De <s>R$ ${emReais(de)}</s> por</p>
      <p class="oferta__por" aria-label="R$ ${emReais(por)}${CAMPANHA.periodo}">
        <span aria-hidden="true"><small>R$</small>${reais}<span class="oferta__fim"><b>,${centavos}</b><i>${CAMPANHA.periodo}</i></span></span>
      </p>
      <p class="oferta__economia">Economize R$&nbsp;${emReais(de - por)}${CAMPANHA.periodo}</p>`;
  };

  const card = (oferta) => {
    const encerrada = promocaoEncerrada();
    const aberta = inscricaoAberta(oferta);
    const nome = NOMES_MODALIDADE[oferta.modalidade];
    const detalhes = [...(oferta.detalhes ?? [])];
    if (oferta.aulas) detalhes.push(["Aulas", oferta.aulas.toLowerCase()]);
    if (oferta.nucleos) {
      detalhes.push(["Núcleos disponíveis", oferta.nucleos.map(nomeDoNucleo).join(", ").replace(/, ([^,]+)$/, " e $1")]);
    }
    const conversa = CAMPANHA.whatsapp.replace("&text&", () =>
      `&text=${encodeURIComponent(`Paz do Senhor! Quero me inscrever no curso ${nomeDoCurso(oferta)}.`)}&`);
    return `
      <li class="oferta vidro" data-modalidade="${oferta.modalidade}">
        <div class="oferta__topo">
          <p class="oferta__modalidade">${ICONES[oferta.modalidade]} ${nome}</p>
          <h3 class="oferta__nivel">${oferta.nivel}<span>em Teologia</span></h3>
          <p class="oferta__frase">${oferta.frase}</p>
          ${detalhes.map(([rotulo, texto]) =>
            `<p class="oferta__detalhe">${rotulo}: <b>${texto}</b></p>`).join("")}
          ${oferta.requisito ? `<p class="oferta__requisito"><b>Pré-requisito obrigatório</b> ${oferta.requisito}</p>` : ""}
        </div>
        <div class="oferta__base">
          ${encerrada ? '<p class="oferta__frase">Promoção encerrada.</p>' : blocoPreco(oferta)}
          <a class="botao" draggable="false"
             href="${aberta ? `index.html?curso=${oferta.id}` : encerrada ? CAMPANHA.whatsapp : conversa}"
             ${aberta ? `data-curso="${oferta.id}"` : ""}
             aria-label="${encerrada ? "Consultar valor do" : "Quero me inscrever no"} ${oferta.nivel} ${nome}">
            ${encerrada ? "Consultar valor" : `Quero o ${oferta.nivel.split(" ")[0]}`}
          </a>
        </div>
      </li>`;
  };

  document.querySelectorAll("[data-ofertas]").forEach((lista) => {
    const filtro = lista.dataset.ofertas;
    let ofertas = CAMPANHA.ofertas;
    if (filtro !== "todas") {
      // Nas páginas de modalidade o Médio vem primeiro
      ofertas = ofertas.filter((o) => o.modalidade === filtro).sort((a, b) => (b.nivel === "Médio") - (a.nivel === "Médio"));
    }
    lista.innerHTML = ofertas.map(card).join("");
  });

  if (!promocaoEncerrada()) {
    document.querySelectorAll("[data-menor-preco]").forEach((alvo) => {
      const precos = CAMPANHA.ofertas
        .filter((o) => o.modalidade === alvo.dataset.menorPreco)
        .map((o) => o.por);
      alvo.innerHTML = `A partir de <b>R$ ${emReais(Math.min(...precos))}<small>${CAMPANHA.periodo}</small></b>`;
    });
  }
}
