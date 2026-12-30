/* Tradução entre o site e as colunas da planilha de matrículas. */
const { modalidadeNaFicha } = require("../../js/dados.js");
const { CAMPOS_MATRICULA } = require("../../js/campos-matricula.js");

const CAMPOS = CAMPOS_MATRICULA.flatMap((s) => s.campos);
const COLUNAS_FICHA = [...new Set(CAMPOS.map((c) => c.coluna))];

const MODALIDADES = { presencial: "Presencial", ead: "Educação a Distância - EAD" };

/* As duas abas da planilha usam os mesmos textos nas colunas Modalidade e Nível */
const modalidadeNaPlanilha = (curso, nucleo) => (curso.nucleos ? modalidadeNaFicha(nucleo) : MODALIDADES[curso.modalidade]);
/* Na inscrição ainda não se sabe se o Bacharelado é Integrado ou Subsequente: a ficha é que pergunta */
const nivelNaPlanilha = (curso) => curso.nivelFicha ?? (curso.nivel === "Médio" ? "Médio" : "Bacharelado");

/* "linha" vem como { coluna: valor } */
const lerRespostas = (linha) => {
  const respostas = Object.fromEntries(CAMPOS.map((c) => [c.id, String(linha[c.coluna] ?? "")]));
  // Rua e número dividem a mesma coluna
  const junto = respostas.endereco;
  const corte = junto.lastIndexOf(", ");
  respostas.endereco = corte < 0 ? junto : junto.slice(0, corte);
  respostas.numero = corte < 0 ? "" : junto.slice(corte + 2);
  return respostas;
};

/* Quem consulta só pela busca não vê CPF e RG inteiros */
const ocultarDocumentos = (respostas) => ({
  ...respostas,
  cpf: respostas.cpf.replace(/^\d{3}(.*)\d{2}$/, "•••$1••"),
  rg: respostas.rg.replace(/[^\s.\-/](?=(?:.*[^\s.\-/]){3})/g, "•"),
});

module.exports = { COLUNAS_FICHA, modalidadeNaPlanilha, nivelNaPlanilha, lerRespostas, ocultarDocumentos };
