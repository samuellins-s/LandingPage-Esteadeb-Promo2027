/* Ficha de matrícula: preencher, visualizar (?ver=1) e editar. Os campos vêm de js/ficha.js. */
{
  const form = document.querySelector("[data-ficha]");
  const secoes = form.querySelector("[data-secoes]");
  const recado = form.querySelector("[data-recado]");
  const botao = form.querySelector("[type='submit']");
  const titulo = document.querySelector("[data-titulo]");
  const parametros = new URLSearchParams(location.search);
  const inscricao = parametros.get("inscricao") ?? "";
  const endereco = `matricula.html?inscricao=${encodeURIComponent(inscricao)}`;
  let entradas;
  let salvas = null; // respostas que já estão na planilha
  let modo = "nova"; // nova, ver ou editar
  let mexeu = false; // há respostas digitadas que ainda não foram enviadas

  const mostrar = (nome) => {
    document.querySelectorAll("[data-tela]").forEach((t) => { t.hidden = t.dataset.tela !== nome; });
  };

  const concluir = () => {
    const editou = modo === "editar";
    document.querySelector("[data-concluida-titulo]").textContent = editou ? "Alterações salvas!" : "Recebemos sua ficha!";
    history.replaceState(null, "", endereco);
    mostrar("concluida");
    scrollTo({ top: 0, behavior: "instant" });
    document.querySelector("[data-concluida-titulo]").focus({ preventScroll: true });
  };

  const TEXTOS = {
    nova: ["Ficha de matrícula", "Pagamento confirmado! Complete seus dados para o curso", "Enviar matrícula"],
    ver: ["Sua ficha de matrícula", "Confira os dados que você enviou para o curso", ""],
    editar: ["Editar ficha", "Corrija o que precisar e salve. Curso:", "Salvar alterações"],
  };

  const trocarModo = (novo) => {
    modo = novo;
    mexeu = false;
    form.parentElement.querySelectorAll("[data-voltar]").forEach((a) => { a.href = modo === "nova" ? "index.html" : endereco; });
    const [nome, abertura, envio] = TEXTOS[modo];
    titulo.textContent = nome;
    document.querySelector("[data-abertura]").textContent = abertura;
    botao.querySelector("[data-rotulo]").textContent = envio;
    recado.textContent = "";
    form.querySelector("[data-fecho='ver']").hidden = modo !== "ver";
    form.querySelector("[data-fecho='enviar']").hidden = modo === "ver";
    form.querySelector("[data-cancelar]").hidden = modo !== "editar";
    Ficha.visualizar(secoes, entradas, modo === "ver");
  };

  /* Volta ao topo, para a pessoa perceber que a ficha mudou de modo */
  const irAoTopo = () => {
    scrollTo({ top: 0, behavior: "instant" });
    titulo.focus({ preventScroll: true });
  };

  const abrirSalva = () => {
    entradas = Ficha.montar(secoes, salvas.perguntas);
    Ficha.preencher(entradas, salvas.respostas);
    Ficha.ligarCep(entradas, true);
    trocarModo("ver");
  };

  form.querySelector("[data-editar]").addEventListener("click", () => { trocarModo("editar"); irAoTopo(); });
  form.querySelector("[data-cancelar]").addEventListener("click", () => { abrirSalva(); irAoTopo(); });
  form.addEventListener("input", () => { mexeu = true; });

  /* Preenchendo, volta ao início; visualizando, à tela dos documentos; editando, à visualização */
  form.parentElement.querySelectorAll("[data-voltar]").forEach((a) => a.addEventListener("click", (e) => {
    const aviso = modo === "nova"
      ? "Sair sem enviar a ficha? O que você preencheu será perdido. Para continuar depois, use o link do e-mail de confirmação."
      : "Sair sem salvar as alterações?";
    if (mexeu && !confirm(aviso)) return e.preventDefault();
    if (modo !== "editar") return;
    e.preventDefault();
    abrirSalva();
    irAoTopo();
  }));
  document.querySelector("[data-visualizar]").href = `${endereco}&ver=1`;

  // No celular, a página do Gmail não abre a mensagem nova; o link de e-mail abre o aplicativo
  if (matchMedia("(pointer: coarse)").matches) {
    const link = document.querySelector("[data-email]");
    link.href = "mailto:esteadeb.ieadern@gmail.com?subject=Documentos%20da%20matr%C3%ADcula";
    link.removeAttribute("target");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (botao.disabled || modo === "ver") return;
    recado.textContent = "";
    entradas.forEach(({ campo, entrada }) => marcarErro(entrada, erroDoCampo(campo, entrada.value, Validacao)));
    const errado = form.querySelector("[aria-invalid]");
    if (errado) {
      recado.textContent = "Confira os campos marcados.";
      return errado.focus();
    }
    await comEspera(botao, modo === "editar" ? "Salvando..." : "Enviando...", async () => {
      try {
        const respostas = Object.fromEntries([...entradas].map(([id, { entrada }]) => [id, entrada.value]));
        await Api.enviar("matricula", { inscricao, respostas, editar: modo === "editar" });
        secoes.replaceChildren();
        concluir();
      } catch (erro) {
        Object.entries(erro.erros ?? {}).forEach(([id, texto]) => marcarErro(entradas.get(id).entrada, texto));
        recado.textContent = erro.message;
      }
    });
  });

  const abrir = async () => {
    mostrar("carregando");
    try {
      const ver = parametros.has("ver");
      const ficha = await Api.ler(`matricula?inscricao=${encodeURIComponent(inscricao)}${ver ? "&ver=1" : ""}`);
      if (ficha.matriculada && !ver) return mostrar("concluida");
      document.querySelector("[data-curso]").textContent = ficha.curso;
      if (ficha.matriculada) {
        salvas = ficha;
        abrirSalva();
      } else {
        entradas = Ficha.montar(secoes, ficha.perguntas);
        Ficha.preencher(entradas, ficha.dados);
        Ficha.ligarCep(entradas);
        trocarModo("nova");
      }
      mostrar("ficha");
    } catch (erro) {
      document.querySelector("[data-problema]").textContent = erro.message;
      const voltar = document.querySelector("[data-retomar]");
      voltar.hidden = Boolean(erro.semFicha);
      voltar.href = erro.curso ? `index.html?curso=${erro.curso}` : "index.html";
      mostrar("problema");
    }
  };
  document.querySelector("[data-tentar]").addEventListener("click", abrir);
  abrir();
}
