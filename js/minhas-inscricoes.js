/* Minhas inscrições: busca por CPF/CNPJ e e-mail, lista e ficha só para leitura.
   Os dados ficam só na memória da página e somem quando a pessoa sai dela. */
{
  const telas = Object.fromEntries([...document.querySelectorAll("[data-tela]")].map((t) => [t.dataset.tela, t]));
  const form = document.querySelector("[data-busca]");
  const botao = form.querySelector("[type='submit']");
  const recado = form.querySelector("[data-recado]");
  const lista = document.querySelector("[data-lista]");
  const secoes = document.querySelector("[data-secoes]");
  const documento = form.querySelector("#documento");
  const email = form.querySelector("#email");
  let inscricoes = [];

  Validacao.aplicarMascara(documento, Validacao.mascararDocumento);
  const regras = [
    [documento, () => (Validacao.documentoValido(documento.value) ? "" : "Confira o CPF ou CNPJ.")],
    [email, () => (Validacao.emailValido(email.value.trim()) ? "" : "Confira o e-mail.")],
  ];
  regras.forEach(([campo, regra]) => {
    campo.addEventListener("change", () => { if (campo.value) marcarErro(campo, regra()); });
    campo.addEventListener("input", () => { if (campo.hasAttribute("aria-invalid")) marcarErro(campo, regra()); });
  });

  const mostrar = ({ tela = "busca", item } = {}) => {
    if (!inscricoes.length) tela = "busca";
    if (tela === "ficha") {
      const { curso, perguntas, respostas } = inscricoes[item];
      telas.ficha.querySelector("[data-curso]").textContent = curso;
      const entradas = Ficha.montar(secoes, perguntas);
      Ficha.preencher(entradas, respostas);
      Ficha.visualizar(secoes, entradas, true);
    } else {
      secoes.replaceChildren();
    }
    Object.entries(telas).forEach(([nome, el]) => { el.hidden = nome !== tela; });
    scrollTo({ top: 0, behavior: "instant" });
    telas[tela].querySelector("h1").focus({ preventScroll: true });
  };

  const abrir = (estado) => { history.pushState(estado, ""); mostrar(estado); };
  addEventListener("popstate", () => mostrar(history.state ?? {}));
  document.querySelectorAll("[data-voltar]").forEach((b) => b.addEventListener("click", () => history.back()));

  const texto = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent });
  const montarLista = () => lista.replaceChildren(...inscricoes.map(({ curso, data, respostas }, item) => {
    const li = document.createElement("li");
    const alvo = texto(respostas ? "button" : "div", "inscricao vidro", "");
    const dados = texto("span", "inscricao__dados", "");
    dados.append(
      texto("b", "", curso),
      texto("span", "", `Inscrição de ${new Date(data).toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}`));
    alvo.append(dados);
    if (respostas) {
      alvo.type = "button";
      alvo.append(texto("span", "inscricao__acao", "Ver ficha"));
      alvo.addEventListener("click", () => abrir({ tela: "ficha", item }));
    } else {
      dados.append(texto("span", "", "Ficha ainda não preenchida. O link está no e-mail de confirmação."));
    }
    li.append(alvo);
    return li;
  }));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (botao.disabled) return;
    recado.textContent = "";
    regras.forEach(([campo, regra]) => marcarErro(campo, regra()));
    const errado = form.querySelector("[aria-invalid]");
    if (errado) return errado.focus();
    await comEspera(botao, "Buscando...", async () => {
      try {
        ({ inscricoes } = await Api.enviar("minhas-inscricoes", {
          documento: Validacao.limparDocumento(documento.value), email: email.value.trim(),
        }));
        montarLista();
        abrir({ tela: "lista" });
      } catch (erro) {
        recado.textContent = erro.message;
      }
    });
  });

  // Em computador compartilhado, o "voltar" do navegador não mostra os dados de quem saiu
  addEventListener("pagehide", () => {
    inscricoes = [];
    documento.value = "";
    lista.replaceChildren();
    mostrar();
  });
}
