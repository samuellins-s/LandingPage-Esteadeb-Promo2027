/* Etapa 1: identificação. Abre na página principal quando a pessoa escolhe um curso
   e leva ao pagamento. Voltar e avançar do navegador funcionam entre as etapas. */
{
  const tela = document.querySelector("[data-inscricao]");
  const etapas = Object.fromEntries([...tela.querySelectorAll("[data-etapa]")].map((e) => [e.dataset.etapa, e]));
  const form = etapas.identificacao.querySelector("form");
  const botao = form.querySelector("[type='submit']");
  const recado = form.querySelector("[data-recado]");
  const { nome, email, whatsapp } = form.elements;
  // Sem "name" e fora da memória do navegador: o CPF/CNPJ só existe enquanto a página está aberta
  const documento = form.querySelector("#documento");

  const requisito = form.querySelector("[data-requisito]");
  const semRequisito = form.querySelector("[data-sem-requisito]");
  const nucleo = form.querySelector("[data-nucleo]");
  const marcado = (grupo) => grupo.querySelector("input:checked")?.value ?? "";

  let curso = null;
  let registrada = { chave: "", inscricao: "" };

  Validacao.aplicarMascara(documento, Validacao.mascararDocumento);
  Validacao.aplicarMascara(whatsapp, Validacao.mascararTelefone);

  const regras = [
    [nome, () => (Validacao.nomeCompleto(nome.value) ? "" : "Informe nome e sobrenome.")],
    [email, () => (Validacao.emailValido(email.value.trim()) ? "" : "Confira o e-mail.")],
    [whatsapp, () => (Validacao.celularValido(whatsapp.value) ? "" : "Informe DDD e celular com 9 dígitos.")],
    [documento, () => (Validacao.documentoValido(documento.value) ? "" : "Confira o CPF ou CNPJ.")],
  ];
  regras.forEach(([campo, regra]) => {
    campo.addEventListener("change", () => { if (campo.value) marcarErro(campo, regra()); });
    campo.addEventListener("input", () => { if (campo.hasAttribute("aria-invalid")) marcarErro(campo, regra()); });
  });

  /* Pré-requisito e núcleo: só nos cursos que têm. O erro fica na primeira opção do grupo. */
  const erroDoRequisito = () => {
    if (!curso.requisito || REQUISITO_CUMPRIDO[marcado(requisito)]) return "";
    return marcado(requisito)
      ? "Sem o Médio em Teologia na ESTEADEB não é possível se inscrever neste curso."
      : "Marque a sua situação no Médio em Teologia para continuar.";
  };
  const erroDoNucleo = () => (!curso.nucleos || marcado(nucleo) ? "" : "Marque o núcleo onde você quer estudar.");
  const conferirGrupos = () => {
    marcarErro(requisito.querySelector("input"), erroDoRequisito());
    if (curso.nucleos) marcarErro(nucleo.querySelector("input"), erroDoNucleo());
  };
  /* Trava núcleo, dados e botão enquanto o pré-requisito não for cumprido */
  const travar = () => {
    const situacao = marcado(requisito);
    const travado = Boolean(curso.requisito) && !REQUISITO_CUMPRIDO[situacao];
    form.querySelector("[data-dados]").disabled = travado;
    botao.disabled = travado;
    form.classList.toggle("travado", travado);
    form.querySelector("[data-trava]").hidden = !travado;
    form.querySelector("[data-trava-texto]").textContent = situacao
      ? "Inscrição bloqueada. Comece pelo Médio ou volte e escolha outro curso."
      : "Marque a sua situação acima para liberar a inscrição.";
  };
  requisito.addEventListener("change", () => {
    travar();
    marcarErro(requisito.querySelector("input"), erroDoRequisito());
    semRequisito.hidden = marcado(requisito) !== "nao";
  });
  nucleo.addEventListener("change", () => marcarErro(nucleo.querySelector("input"), ""));

  const prepararGrupos = () => {
    requisito.hidden = !curso.requisito;
    requisito.querySelector("[data-curso-requisito]").textContent = curso.requisito ?? "";
    requisito.querySelectorAll("input").forEach((i) => { i.checked = false; });
    marcarErro(requisito.querySelector("input"), "");
    semRequisito.hidden = true;
    travar();

    const lista = curso.nucleos ?? [];
    nucleo.hidden = !lista.length;
    nucleo.classList.remove("com-erro");
    nucleo.querySelector(".campo__erro").textContent = "";
    nucleo.querySelector("[data-nucleo-ajuda]").textContent = lista.length > 1
      ? "É o polo dos encontros mensais. Marque um."
      : "É o polo dos encontros mensais. Este curso tem turma aberta só neste núcleo: marque para confirmar.";
    nucleo.querySelector("[data-nucleos]").innerHTML = lista.map((n) =>
      `<label><input type="radio" name="nucleo" value="${n}" autocomplete="off" aria-describedby="nucleo-erro"><span>${nomeDoNucleo(n)}</span></label>`).join("");
  };

  const mostrar = (etapa) => {
    document.body.classList.toggle("em-inscricao", Boolean(etapa));
    tela.hidden = !etapa;
    Object.entries(etapas).forEach(([nomeEtapa, el]) => { el.hidden = nomeEtapa !== etapa; });
    if (!etapa) {
      // O carrossel volta a medir os cards depois de reaparecer
      dispatchEvent(new Event("resize"));
      return;
    }
    tela.dataset.modalidade = curso.modalidade;
    etapas.identificacao.querySelector("[data-curso-nome]").textContent = nomeDoCurso(curso);
    etapas.identificacao.querySelector("[data-curso-valor]").textContent = `R$ ${emReais(curso.por)}`;
    scrollTo({ top: 0, behavior: "instant" });
    etapas[etapa].querySelector("h2").focus({ preventScroll: true });
  };

  const abrirPelaUrl = () => {
    const id = new URLSearchParams(location.search).get("curso");
    const achado = CAMPANHA.ofertas.find((o) => o.id === id);
    if (!achado || !inscricaoAberta(achado)) return mostrar(null);
    if (curso !== achado) {
      curso = achado;
      prepararGrupos();
    }
    // A etapa de pagamento só existe depois da identificação nesta mesma visita
    const pronta = history.state?.etapa === "pagamento" && registrada.inscricao === history.state.inscricao;
    mostrar(pronta ? "pagamento" : "identificacao");
  };

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-curso]");
    if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState({ etapa: "identificacao" }, "", `?curso=${link.dataset.curso}`);
    abrirPelaUrl();
  });
  addEventListener("popstate", abrirPelaUrl);

  tela.querySelectorAll("[data-voltar]").forEach((b) =>
    b.addEventListener("click", () => {
      if (history.state?.etapa) return history.back();
      // Chegou direto pela página da modalidade ou pelo email
      history.replaceState(null, "", location.pathname);
      abrirPelaUrl();
    }));

  // Enter em qualquer campo envia o formulário e leva ao pagamento
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (botao.disabled) return;
    recado.textContent = "";
    conferirGrupos();
    regras.forEach(([campo, regra]) => marcarErro(campo, regra()));
    const errado = form.querySelector("[aria-invalid]");
    if (errado) return errado.focus();

    const dados = {
      curso: curso.id, nome: nome.value.trim(), email: email.value.trim(),
      whatsapp: whatsapp.value, documento: Validacao.limparDocumento(documento.value), site: form.elements.site.value,
      ...(curso.requisito && { requisito: marcado(requisito) }), ...(curso.nucleos && { nucleo: marcado(nucleo) }),
    };
    await comEspera(botao, "Um instante...", async () => {
      try {
        // Voltar e avançar sem mudar nada não cria outra inscrição
        const chave = JSON.stringify(dados);
        if (registrada.chave !== chave) {
          const { inscricao } = await Api.enviar("inscricao", dados);
          registrada = { chave, inscricao };
        }
        history.pushState({ etapa: "pagamento", inscricao: registrada.inscricao }, "", location.search);
        Pagamento.abrir({
          inscricao: registrada.inscricao, curso, nome: dados.nome,
          documento: dados.documento, nucleo: dados.nucleo,
        });
        mostrar("pagamento");
      } catch (erro) {
        recado.textContent = erro.message;
      }
    });
  });

  // Nem o "voltar" do navegador traz o CPF/CNPJ de volta depois de sair da página
  addEventListener("pagehide", () => {
    documento.value = "";
    document.querySelector("#doc-titular").value = "";
  });

  abrirPelaUrl();
}
