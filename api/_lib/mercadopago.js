/* Chamadas à API do Mercado Pago. O Access Token nunca sai do servidor. */
const { variavel } = require("./http");

class ErroMercadoPago extends Error {
  constructor(status, causa) {
    super(`Mercado Pago respondeu ${status || "sem conexão"}: ${causa}`);
    this.status = status;
  }
  /* Recusa clara (4xx). Fora disso, não dá para saber se a cobrança passou. */
  get recusado() { return this.status >= 400 && this.status < 500 && ![401, 403, 408, 409, 429].includes(this.status); }
  /* Problema de configuração ou limite: com certeza nada foi cobrado */
  get naoCobrou() { return [401, 403, 429].includes(this.status); }
}

const chamar = async (metodo, caminho, corpo, idempotencia) => {
  const token = variavel("MP_ACCESS_TOKEN");
  let resposta;
  try {
    resposta = await fetch(`https://api.mercadopago.com${caminho}`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(idempotencia && { "X-Idempotency-Key": idempotencia }),
      },
      body: corpo && JSON.stringify(corpo),
      signal: AbortSignal.timeout(15000),
    });
  } catch (erro) {
    throw new ErroMercadoPago(0, erro.name);
  }
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new ErroMercadoPago(resposta.status, dados.message || dados.error || "");
  return dados;
};

const seguro = encodeURIComponent;

module.exports = {
  ErroMercadoPago,

  /* O valor vem do plano. A assinatura já nasce ativa e cobrando. */
  criarAssinatura: ({ inscricao, plano, email, token }) =>
    chamar("POST", "/preapproval", {
      preapproval_plan_id: plano,
      external_reference: inscricao,
      payer_email: email,
      card_token_id: token,
      status: "authorized",
    }, token),

  buscarPlano: (id) => chamar("GET", `/preapproval_plan/${seguro(id)}`),
  cancelarAssinatura: (id) => chamar("PUT", `/preapproval/${seguro(id)}`, { status: "cancelled" }),
  buscarAssinatura: (id) => chamar("GET", `/preapproval/${seguro(id)}`),
  buscarMensalidade: (id) => chamar("GET", `/authorized_payments/${seguro(id)}`),
  buscarMensalidades: (assinatura) => chamar("GET", `/authorized_payments/search?preapproval_id=${seguro(assinatura)}`),
};
