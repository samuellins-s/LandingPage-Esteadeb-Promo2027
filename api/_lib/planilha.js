/* Conversa com o Apps Script da planilha, que guarda as inscrições e envia os emails. */
const { variavel, Falha } = require("./http");

const planilha = async (acao, dados) => {
  const url = variavel("PLANILHA_URL");
  const chave = variavel("PLANILHA_CHAVE");
  const resposta = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chave, acao, ...dados }),
    signal: AbortSignal.timeout(25000),
  });
  const retorno = await resposta.json().catch(() => null);
  if (!retorno) throw new Error(`Planilha respondeu ${resposta.status} sem JSON`);
  if (retorno.naoEncontrada) throw new Falha(404, "Inscrição não encontrada.");
  if (retorno.erro) throw new Error(`Planilha: ${retorno.erro}`);
  return retorno;
};

const PAGO = "Pago";
const AUTORIZADO = "Cartão autorizado";
const RECUSADO = "Recusado";

module.exports = { planilha, PAGO, AUTORIZADO, RECUSADO, estaPaga: (s) => s === PAGO || s === AUTORIZADO };
