/* Etapa 1: registra a identificação na planilha. */
const { randomUUID } = require("crypto");
const { marcarNucleo } = require("./_lib/nucleo");
const { rota, Falha } = require("./_lib/http");
const { planilha } = require("./_lib/planilha");
const { modalidadeNaPlanilha, nivelNaPlanilha } = require("./_lib/ficha");
const { CAMPANHA, REQUISITO_CUMPRIDO, promocaoEncerrada, inscricaoAberta, nomeDoCurso, emReais } = require("../js/dados.js");
const V = require("../js/validacao.js");

module.exports = rota("POST", async (corpo, req) => {
  const curso = CAMPANHA.ofertas.find((o) => o.id === corpo.curso);
  const nome = String(corpo.nome ?? "").trim().replace(/\s+/g, " ");
  const email = String(corpo.email ?? "").trim().toLowerCase();
  const whatsapp = V.limparTelefone(corpo.whatsapp);
  const documento = V.limparDocumento(corpo.documento);

  // Campo invisível: só robôs preenchem
  if (corpo.site) return { inscricao: randomUUID() };
  if (!curso) throw new Falha(400, "Curso não encontrado.");
  if (promocaoEncerrada()) throw new Falha(410, "A promoção terminou. Consulte os valores no WhatsApp.");
  if (!inscricaoAberta(curso)) throw new Falha(503, "A inscrição online deste curso ainda não abriu. Fale com a gente pelo WhatsApp.");
  if (!V.nomeCompleto(nome) || nome.length > 255) throw new Falha(400, "Informe nome e sobrenome.");
  if (!V.emailValido(email)) throw new Falha(400, "Confira o e-mail.");
  if (!V.celularValido(whatsapp)) throw new Falha(400, "Confira o WhatsApp.");
  if (!V.documentoValido(documento)) throw new Falha(400, "Confira o CPF ou CNPJ.");

  if (curso.requisito && !Object.hasOwn(REQUISITO_CUMPRIDO, corpo.requisito)) {
    throw new Falha(400, `Este curso é só para quem cumpre o pré-requisito: ${curso.requisito}.`);
  }
  if (curso.nucleos && !curso.nucleos.includes(corpo.nucleo)) throw new Falha(400, "Escolha o núcleo onde vai estudar.");

  const inscricao = curso.nucleos ? marcarNucleo(randomUUID(), corpo.nucleo) : randomUUID();
  // Só o script antigo da planilha usa este nome. O atual grava modalidade, nível e requisito
  const cursoNome = nomeDoCurso(curso) +
    (curso.nucleos ? `, Núcleo ${corpo.nucleo}` : "") +
    (curso.requisito ? ` (${REQUISITO_CUMPRIDO[corpo.requisito]})` : "");
  await planilha("criar", {
    id: inscricao, nome, email, whatsapp,
    documento: V.mascararDocumento(documento),
    curso: curso.id,
    cursoNome,
    modalidade: modalidadeNaPlanilha(curso, corpo.nucleo),
    nivel: nivelNaPlanilha(curso),
    requisito: curso.requisito ? REQUISITO_CUMPRIDO[corpo.requisito] : "",
    valor: `R$ ${emReais(curso.por)}`,
    site: `https://${req.headers.host}`,
  });
  return { inscricao };
});
