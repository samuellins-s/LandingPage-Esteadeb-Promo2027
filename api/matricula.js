/* Etapa final: ficha de matrícula. Só abre para inscrição paga. */
const { rota, Falha, exigirInscricao } = require("./_lib/http");
const { planilha, estaPaga } = require("./_lib/planilha");
const { CAMPANHA, nomeDoCurso } = require("../js/dados.js");
const { perguntasDoCurso, secoesDaFicha, erroDoCampo } = require("../js/campos-matricula.js");
const { COLUNAS_FICHA, lerRespostas, modalidadeNaPlanilha } = require("./_lib/ficha");
const { lerNucleo } = require("./_lib/nucleo");
const conferir = require("./_lib/conferir");
const V = require("../js/validacao.js");

// O núcleo é o da inscrição: a ficha só mostra, e o que vier do navegador é ignorado
const modalidadeDaInscricao = (id, curso) => modalidadeNaPlanilha(curso, curso.nucleos && lerNucleo(id));

const SEM_FICHA = "Não encontramos sua ficha na planilha. Fale com a secretaria.";

const abrir = async (id, extra) => {
  const inscricao = await planilha("consultar", { id: exigirInscricao(id), ...extra });
  if (!estaPaga(inscricao.status)) {
    throw new Falha(402, "Ainda não recebemos a confirmação deste pagamento.", { curso: inscricao.curso });
  }
  const curso = CAMPANHA.ofertas.find((o) => o.id === inscricao.curso);
  return { inscricao, curso, perguntas: perguntasDoCurso(curso) };
};

const consultar = rota("GET", async ({ inscricao: id, ver }) => {
  const { inscricao, curso, perguntas } = await abrir(id, ver && { colunas: COLUNAS_FICHA });
  const { nome, email, whatsapp, matriculada } = inscricao;
  if (matriculada) await conferir(inscricao);
  if (matriculada && ver) {
    if (!inscricao.ficha) throw new Falha(404, SEM_FICHA, { semFicha: true });
    return { matriculada, curso: nomeDoCurso(curso), perguntas, respostas: lerRespostas(inscricao.ficha) };
  }
  return matriculada
    ? { matriculada, curso: nomeDoCurso(curso) }
    : { curso: nomeDoCurso(curso), perguntas, dados: { nome, email, whatsapp, nucleo: modalidadeDaInscricao(id, curso) } };
});

const enviar = rota("POST", async (corpo) => {
  const { inscricao, curso, perguntas } = await abrir(corpo.inscricao);
  const editar = corpo.editar === true && inscricao.matriculada;
  if (inscricao.matriculada && !editar) return { matriculada: true };

  const respostas = corpo.respostas ?? {};
  const erros = {};
  const linha = {
    // Na edição não regrava, porque a secretaria pode ter transferido o aluno de núcleo
    ...(!editar && { Modalidade: modalidadeDaInscricao(inscricao.id, curso) }),
    "Nível": curso.nivelFicha ?? "Médio",
  };
  const datas = [];

  secoesDaFicha(perguntas).flatMap((s) => s.campos).filter((c) => !c.fixo).forEach((campo) => {
    const valor = String(respostas[campo.id] ?? "").trim();
    const erro = erroDoCampo(campo, valor, V);
    if (erro) erros[campo.id] = erro;
    const resposta = {
      cpf: V.mascararDocumento, celular: V.limparTelefone, telefone: V.limparTelefone, cep: V.mascararCep,
    }[campo.tipo]?.(valor) ?? valor;
    // Sem vírgula no que é juntado, para a leitura saber onde separar
    linha[campo.coluna] = campo.juntar ? `${linha[campo.coluna]}, ${resposta.replace(/\s*,\s*/g, " ")}` : resposta;
    if (campo.tipo === "date" && valor) datas.push(campo.coluna);
  });
  if (Object.keys(erros).length) throw new Falha(400, "Confira os campos marcados.", { erros });

  const { semFicha } = await planilha("matricula", { id: inscricao.id, linha, datas, editar });
  if (semFicha) throw new Falha(404, SEM_FICHA);
  await conferir(inscricao);
  return { matriculada: true };
});

module.exports = (req, res) => (req.method === "POST" ? enviar : consultar)(req, res);
