/* Etapa 2: assina o plano do curso no Mercado Pago. O valor nunca vem do navegador. */
const { rota, Falha, exigirInscricao } = require("./_lib/http");
const { planilha, AUTORIZADO, estaPaga } = require("./_lib/planilha");
const mp = require("./_lib/mercadopago");
const { CAMPANHA, promocaoEncerrada } = require("../js/dados.js");

const INCERTO =
  "O Mercado Pago demorou a responder e não sabemos se a cobrança passou. " +
  "Aguarde alguns minutos e confira seu e-mail antes de tentar de novo.";

const RECUSA =
  "O cartão foi recusado pelo banco ou pela segurança do Mercado Pago. " +
  "Confira os dados, veja se há um aviso no app do banco ou use outro cartão de crédito.";

const SEM_PAGAMENTO = "O pagamento está indisponível agora. Nada foi cobrado. Fale com a gente pelo WhatsApp.";

const traduzir = (erro, antesDeCobrar) => {
  if (!(erro instanceof mp.ErroMercadoPago)) return erro;
  console.error(erro.message);
  if (antesDeCobrar) return new Falha(503, SEM_PAGAMENTO);
  if (erro.recusado) return new Falha(402, RECUSA);
  if (erro.naoCobrou) return new Falha(503, SEM_PAGAMENTO);
  return new Falha(504, INCERTO, { incerto: true });
};

module.exports = rota("POST", async (corpo) => {
  const id = exigirInscricao(corpo.inscricao);
  if (corpo.aceite !== true) throw new Falha(400, "Aceite o termo de matrícula para continuar.");
  if (promocaoEncerrada()) throw new Falha(410, "A promoção terminou. Consulte os valores no WhatsApp.");

  const token = String(corpo.token ?? "");
  if (!/^[\w-]{16,64}$/.test(token)) throw new Falha(400, "Confira os dados do cartão.");

  // Registra o aceite e conta a tentativa
  const inscricao = await planilha("pagar", { id });
  if (estaPaga(inscricao.status)) return { situacao: "pago" };
  if (inscricao.tentativas > 10) {
    throw new Falha(429, "Foram muitas tentativas. Fale com a gente pelo WhatsApp.");
  }
  const curso = CAMPANHA.ofertas.find((o) => o.id === inscricao.curso);
  if (!curso) throw new Falha(400, "Curso não encontrado.");

  // O valor da cobrança vem do plano no Mercado Pago. Se alguém mudar o plano e não
  // mudar o site, ninguém paga um valor diferente do que viu na página.
  const plano = await mp.buscarPlano(curso.plano).catch((erro) => { throw traduzir(erro, true); });
  if (plano.status !== "active" || plano.auto_recurring.transaction_amount !== curso.por) {
    console.error(`plano de ${curso.id} inativo ou com valor diferente do site`);
    throw new Falha(503, SEM_PAGAMENTO);
  }

  // Uma assinatura recusada continua sendo cobrada pelo Mercado Pago por alguns dias.
  // Ela é cancelada antes de um novo pagamento, para o aluno não pagar duas vezes.
  if (inscricao.assinatura) {
    try {
      await mp.cancelarAssinatura(inscricao.assinatura);
    } catch (erro) {
      if (!erro.recusado) throw new Falha(503, "Não conseguimos preparar o pagamento. Nada foi cobrado. Tente de novo.");
    }
  }

  const assinatura = await mp
    .criarAssinatura({
      inscricao: id,
      plano: curso.plano,
      email: inscricao.email,
      token,
    })
    .catch((erro) => { throw traduzir(erro); });
  if (assinatura.status !== "authorized") throw new Falha(402, RECUSA);
  // Se falhar aqui, a notificação do Mercado Pago repete o registro
  await planilha("atualizar", { id, status: AUTORIZADO, assinatura: assinatura.id })
    .catch((erro) => console.error(erro.message));
  return { situacao: "pago" };
});
