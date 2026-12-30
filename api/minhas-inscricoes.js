/* Minhas inscrições: acha as inscrições pagas pelo CPF/CNPJ e pelo e-mail usado nelas.
   Só leitura: não devolve o código da inscrição, que é o que permite editar. */
const { rota, Falha } = require("./_lib/http");
const { planilha } = require("./_lib/planilha");
const { COLUNAS_FICHA, lerRespostas, ocultarDocumentos } = require("./_lib/ficha");
const { CAMPANHA } = require("../js/dados.js");
const { perguntasDoCurso } = require("../js/campos-matricula.js");
const V = require("../js/validacao.js");

module.exports = rota("POST", async (corpo) => {
  const documento = V.limparDocumento(corpo.documento);
  const email = String(corpo.email ?? "").trim().toLowerCase();
  if (!V.documentoValido(documento)) throw new Falha(400, "Confira o CPF ou CNPJ.");
  if (!V.emailValido(email)) throw new Falha(400, "Confira o e-mail.");

  const { bloqueada, inscricoes } = await planilha("minhas", {
    documento: V.mascararDocumento(documento), email, colunas: COLUNAS_FICHA,
  });
  if (bloqueada) throw new Falha(429, "Muitas tentativas com este CPF/CNPJ. Espere 15 minutos e tente de novo.");
  // A mesma frase para CPF e e-mail errados: não revela quem é aluno
  if (!inscricoes.length) {
    throw new Falha(404, "Não encontramos inscrição paga com esse CPF/CNPJ e e-mail. Confira os dados ou fale com a secretaria.");
  }
  return {
    inscricoes: inscricoes.map(({ curso, cursoNome, data, ficha }) => ({
      curso: cursoNome,
      data,
      perguntas: perguntasDoCurso(CAMPANHA.ofertas.find((o) => o.id === curso)),
      respostas: ficha ? ocultarDocumentos(lerRespostas(ficha)) : null,
    })),
  };
});
