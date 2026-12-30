/* Base das rotas: método, JSON e erros em português. */

class Falha extends Error {
  constructor(status, mensagem, extra) {
    super(mensagem);
    this.status = status;
    this.extra = extra;
  }
}

const rota = (metodo, tratar) => async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== metodo) {
    res.setHeader("Allow", metodo);
    return res.status(405).json({ erro: "Método não permitido." });
  }
  try {
    const corpo = metodo === "POST" ? req.body : req.query;
    if (!corpo || typeof corpo !== "object") throw new Falha(400, "Dados inválidos.");
    return res.status(200).json(await tratar(corpo, req));
  } catch (erro) {
    if (erro instanceof Falha) return res.status(erro.status).json({ erro: erro.message, ...erro.extra });
    // Só a mensagem técnica: nunca registrar o corpo, que tem dados pessoais
    console.error(req.url.split("?")[0], erro.message);
    return res.status(500).json({ erro: "Algo falhou do nosso lado. Tente de novo em instantes." });
  }
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const exigirInscricao = (id) => {
  if (!UUID.test(id)) throw new Falha(400, "Inscrição não encontrada.");
  return id;
};

const variavel = (nome) => {
  const valor = process.env[nome];
  if (!valor) {
    console.error(`Falta configurar a variável ${nome}`);
    throw new Falha(503, "O pagamento online ainda não está disponível. Fale com a gente pelo WhatsApp.");
  }
  return valor;
};

module.exports = { Falha, rota, exigirInscricao, variavel, UUID };
