/* Etapa 2: cartão de crédito com mensalidade automática, sem sair da página.
   Número, validade e código do cartão são campos do próprio Mercado Pago: esses
   dados não passam pelo site. */
const Pagamento = (() => {
  const raiz = document.querySelector("[data-etapa='pagamento']");
  const form = raiz.querySelector("form");
  const botao = form.querySelector("[type='submit']");
  const recado = form.querySelector("[data-recado]");
  const titular = form.elements.titular;
  const docTitular = raiz.querySelector("#doc-titular");

  let pedido = null;      // { inscricao, curso, nome, documento, nucleo }
  let mp = null;
  let carregando = null;

  Validacao.aplicarMascara(docTitular, Validacao.mascararDocumento);

  const carregarCartao = () => {
    carregando ??= (async () => {
      const [{ chavePublica }] = await Promise.all([
        Api.ler("config"),
        new Promise((ok, falhou) => {
          const script = document.createElement("script");
          script.src = "https://sdk.mercadopago.com/js/v2";
          script.onload = ok;
          script.onerror = () => falhou(new Error("Não conseguimos carregar o campo do cartão. Recarregue a página e tente de novo."));
          document.head.append(script);
        }),
      ]);
      mp = new MercadoPago(chavePublica, { locale: "pt-BR" });
      const style = { fontSize: "16px", fontWeight: "500", color: "#030b52", placeholderColor: "#6a7399" };
      mp.fields.create("cardNumber", { placeholder: "0000 0000 0000 0000", style }).mount("cartao-numero");
      mp.fields.create("expirationDate", { placeholder: "MM/AA", style }).mount("cartao-validade");
      mp.fields.create("securityCode", { placeholder: "CVV", style }).mount("cartao-codigo");
    })().catch((erro) => {
      carregando = null;
      throw erro;
    });
    return carregando;
  };

  const gerarToken = async () => {
    await carregarCartao();
    const documento = Validacao.limparDocumento(docTitular.value);
    marcarErro(titular, titular.value.trim().length > 2 ? "" : "Escreva o nome como está no cartão.");
    marcarErro(docTitular, Validacao.documentoValido(documento) ? "" : "Confira o CPF/CNPJ do titular.");
    const errado = form.querySelector("[aria-invalid]");
    if (errado) { errado.focus(); return null; }
    try {
      const token = await mp.fields.createCardToken({
        cardholderName: titular.value.trim(),
        identificationType: documento.length === 11 ? "CPF" : "CNPJ",
        identificationNumber: documento,
      });
      if (token?.id) return token.id;
    } catch { /* o Mercado Pago devolve uma lista técnica: a frase abaixo basta */ }
    throw new Error("Confira o número, a validade e o código do cartão.");
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (botao.disabled) return;
    recado.textContent = "";
    if (!form.elements.aceite.checked) {
      recado.textContent = "Leia e aceite o termo de matrícula para continuar.";
      form.elements.aceite.focus();
      return;
    }
    await comEspera(botao, "Processando...", async () => {
      try {
        const token = await gerarToken();
        if (!token) return;
        await Api.enviar("pagamento", { inscricao: pedido.inscricao, aceite: true, token });
        location.assign(`matricula.html?inscricao=${pedido.inscricao}`);
      } catch (erro) {
        // Sem resposta depois do envio, o cartão pode ter sido cobrado
        recado.textContent = erro.semResposta
          ? "A conexão caiu e não sabemos se a cobrança passou. Aguarde alguns minutos e confira seu e-mail antes de tentar de novo."
          : erro.message;
      }
    });
  });

  return {
    abrir(novo) {
      pedido = novo;
      raiz.querySelector("[data-resumo-curso]").textContent = nomeDoCurso(pedido.curso);
      const nucleo = raiz.querySelector("[data-resumo-nucleo]");
      nucleo.hidden = !pedido.nucleo;
      nucleo.textContent = pedido.nucleo ? `Núcleo ${pedido.nucleo}` : "";
      raiz.querySelectorAll("[data-resumo-valor]").forEach((el) => { el.textContent = `R$ ${emReais(pedido.curso.por)}`; });
      titular.value ||= pedido.nome;
      docTitular.value = Validacao.mascararDocumento(pedido.documento);
      raiz.querySelector("[data-cobranca]").textContent =
        `R$ ${emReais(pedido.curso.por)} cobrados todo mês neste cartão, até o cancelamento.`;
      recado.textContent = "";
      carregarCartao().catch((erro) => { recado.textContent = erro.message; });
    },
  };
})();
