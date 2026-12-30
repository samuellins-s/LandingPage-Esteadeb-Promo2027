/* Confere direto no Mercado Pago se a primeira mensalidade já foi paga.
   Rede de segurança para quando o aviso se perde ou chega antes da hora. */
const { planilha, PAGO, AUTORIZADO } = require("./planilha");
const mp = require("./mercadopago");

module.exports = async ({ id, status, assinatura }) => {
  if (status !== AUTORIZADO || !assinatura) return;
  try {
    const { results = [] } = await mp.buscarMensalidades(assinatura);
    const situacoes = results.map((m) => m.payment?.status);
    if (situacoes.includes("approved")) await planilha("atualizar", { id, status: PAGO, assinatura });
    else console.warn(`mensalidade ainda sem aprovação: ${situacoes.join(", ") || "nenhuma cobrança"}`);
  } catch (erro) {
    // A ficha do aluno não depende desta conferência
    console.error("conferir", erro.message);
  }
};
