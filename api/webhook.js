/* Avisos do Mercado Pago. Vale mesmo que o aluno feche a página depois de pagar. */
const { createHmac, timingSafeEqual } = require("crypto");
const { variavel, Falha, UUID } = require("./_lib/http");
const { planilha, PAGO, AUTORIZADO, RECUSADO } = require("./_lib/planilha");
const mp = require("./_lib/mercadopago");

const assinaturaValida = (req, dataId) => {
  const partes = Object.fromEntries(
    String(req.headers["x-signature"] ?? "").split(",").map((p) => p.trim().split("=", 2)));
  if (!partes.ts || !partes.v1) return false;
  const requestId = req.headers["x-request-id"];
  const segredo = variavel("MP_WEBHOOK_SECRET");
  const recebido = Buffer.from(partes.v1, "hex");
  // A documentação manda assinar o id em minúsculas, e o SDK oficial usa o id como veio
  return [dataId.toLowerCase(), dataId].some((id) => {
    const manifesto =
      (id ? `id:${id};` : "") +
      (requestId ? `request-id:${requestId};` : "") +
      `ts:${partes.ts};`;
    const esperado = createHmac("sha256", segredo).update(manifesto).digest();
    return recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
  });
};

/* Traduz o aviso em { id, status, assinatura }, ou null quando não interessa */
const interpretar = async (tipo, dataId) => {
  if (tipo === "subscription_preapproval") {
    const a = await mp.buscarAssinatura(dataId);
    return a.status === "authorized" ? { id: a.external_reference, status: AUTORIZADO, assinatura: a.id } : null;
  }
  if (tipo === "subscription_authorized_payment") {
    const m = await mp.buscarMensalidade(dataId);
    const status = { approved: PAGO, rejected: RECUSADO }[m.payment?.status];
    if (!status) {
      const situacao = `cobrança ${m.status}, pagamento ${m.payment?.status}`;
      // O aviso pode chegar antes do resultado: o erro faz o Mercado Pago repetir mais tarde
      if ([undefined, "pending", "in_process", "authorized"].includes(m.payment?.status) && m.status !== "canceled") {
        throw new Error(`mensalidade ainda sem resultado: ${situacao}`);
      }
      console.warn(`mensalidade ignorada: ${situacao}`);
      return null;
    }
    if (status === RECUSADO) console.warn(`mensalidade recusada: ${m.payment.status_detail ?? m.rejection_code ?? "sem motivo"}`);
    const id = m.external_reference || (await mp.buscarAssinatura(m.preapproval_id)).external_reference;
    return { id, status, assinatura: m.preapproval_id };
  }
  return null;
};

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const dataId = String(req.query["data.id"] ?? "");
    const tipo = String(req.query.type ?? req.body?.type ?? "");
    // Sem dados pessoais: só o tipo do aviso e o que faltou nele
    const resumo = JSON.stringify(tipo.slice(0, 60));
    if (!assinaturaValida(req, dataId)) {
      console.warn(`webhook ${resumo} recusado: assinatura ${req.headers["x-signature"] ? "não confere" : "ausente"}, id na URL: ${dataId ? "sim" : "não"}`);
      return res.status(401).end();
    }

    const aviso = await interpretar(tipo, dataId || String(req.body?.data?.id ?? ""));
    console.log(`webhook ${resumo} aceito: ${aviso?.status ?? "nada a registrar"}`);
    // A conta recebe outras vendas: só interessam as que nasceram nesta página
    if (aviso && UUID.test(aviso.id)) await planilha("atualizar", aviso);
    return res.status(200).end();
  } catch (erro) {
    // Inscrição que não é desta página
    if (erro instanceof Falha && erro.status === 404) {
      console.warn("webhook ignorado:", erro.message);
      return res.status(200).end();
    }
    console.error("webhook", erro.message);
    // Resposta de erro faz o Mercado Pago tentar de novo mais tarde
    return res.status(erro instanceof Falha ? erro.status : 500).end();
  }
};
