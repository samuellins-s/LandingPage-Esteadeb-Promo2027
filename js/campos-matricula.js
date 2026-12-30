/* ==========================================================================
   CAMPOS DO FORMULÁRIO DE MATRÍCULA
   "coluna" é o título exato da coluna na planilha de matrículas. A página
   monta o formulário e o servidor confere as respostas a partir desta lista.
   ========================================================================== */

const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");

// No navegador, os núcleos vêm de js/dados.js, carregado antes deste arquivo
const DADOS_NUCLEOS = typeof module !== "undefined" ? require("./dados.js") : { NUCLEOS, modalidadeNaFicha };

const CAMPOS_MATRICULA = [
  {
    titulo: "Curso",
    // Cada campo desta seção só aparece nos cursos que precisam dele. Campo "fixo" só mostra
    // o que foi escolhido na inscrição: o servidor ignora qualquer valor enviado nele.
    porCurso: true,
    campos: [
      {
        id: "nucleo", coluna: "Modalidade", rotulo: "Núcleo onde vai estudar", fixo: true, largo: true,
        opcoes: DADOS_NUCLEOS.NUCLEOS.map(DADOS_NUCLEOS.modalidadeNaFicha), nomes: DADOS_NUCLEOS.NUCLEOS,
        ajuda: "É o núcleo escolhido na inscrição e não pode ser alterado aqui.",
      },
      {
        id: "nivel", coluna: "Nível", rotulo: "Tipo de Bacharelado", obrigatorio: true, largo: true,
        opcoes: ["Bacharelado Integrado", "Bacharelado Subsequente"],
        ajuda: "Integrado é o Curso Livre de Teologia completo. Subsequente é exclusivo para quem já cursou o nível Médio na Esteadeb.",
      },
    ],
  },
  {
    titulo: "Dados pessoais",
    campos: [
      { id: "nome", coluna: "Nome Completo", rotulo: "Nome completo", obrigatorio: true, largo: true, auto: "name" },
      { id: "nascimento", coluna: "Data de Nascimento", rotulo: "Data de nascimento", tipo: "date", obrigatorio: true, auto: "bday" },
      { id: "cidadeNascimento", coluna: "Cidade Nascimento", rotulo: "Cidade de nascimento", obrigatorio: true },
      { id: "sexo", coluna: "Sexo", rotulo: "Sexo", obrigatorio: true, opcoes: ["M", "F"], nomes: ["Masculino", "Feminino"] },
      { id: "estadoCivil", coluna: "Estado Civil", rotulo: "Estado civil", obrigatorio: true, opcoes: ["Casado", "Solteiro", "Viúvo", "Divorciado"] },
      { id: "cpf", coluna: "CPF", rotulo: "CPF", tipo: "cpf", obrigatorio: true },
      { id: "rg", coluna: "RG", rotulo: "RG", obrigatorio: true, sigiloso: true },
      { id: "orgao", coluna: "Órgão Expedidor", rotulo: "Órgão expedidor" },
      { id: "profissao", coluna: "Profissão", rotulo: "Profissão", obrigatorio: true },
      { id: "mae", coluna: "Nome da Mãe", rotulo: "Nome da mãe", obrigatorio: true },
      { id: "pai", coluna: "Nome do Pai", rotulo: "Nome do pai" },
    ],
  },
  {
    titulo: "Contato e endereço",
    campos: [
      { id: "email", coluna: "E-mail", rotulo: "E-mail", tipo: "email", obrigatorio: true, auto: "email" },
      { id: "whatsapp", coluna: "Whatsapp (DDD + NUMERO )", rotulo: "WhatsApp com DDD", tipo: "celular", obrigatorio: true, auto: "tel-national" },
      { id: "celular2", coluna: "Celular 2", rotulo: "Outro celular", tipo: "telefone" },
      { id: "fixo", coluna: "Telefone Fixo", rotulo: "Telefone fixo", tipo: "telefone" },
      { id: "cep", coluna: "CEP", rotulo: "CEP", tipo: "cep", obrigatorio: true, auto: "postal-code", ajuda: "O endereço é preenchido pelo CEP." },
      { id: "endereco", coluna: "Endereço Residencial", rotulo: "Endereço", obrigatorio: true, auto: "address-line1" },
      // A planilha tem uma coluna só: o número entra depois da rua
      { id: "numero", coluna: "Endereço Residencial", juntar: true, rotulo: "Número", obrigatorio: true, ajuda: "Sem número? Escreva S/N." },
      { id: "bairro", coluna: "Bairro", rotulo: "Bairro", obrigatorio: true },
      { id: "cidade", coluna: "Cidade", rotulo: "Cidade", obrigatorio: true, auto: "address-level2" },
      { id: "uf", coluna: "UF", rotulo: "UF", obrigatorio: true, opcoes: UFS, auto: "address-level1" },
    ],
  },
  {
    titulo: "Vida na igreja",
    campos: [
      { id: "igreja", coluna: "Igreja da qual é membro", rotulo: "Igreja da qual é membro", obrigatorio: true },
      { id: "congregacao", coluna: "Congregação", rotulo: "Congregação", obrigatorio: true },
      { id: "funcao", coluna: "Função que exerce na Igreja no momento", rotulo: "Função que exerce hoje na igreja", obrigatorio: true, largo: true },
      { id: "conversao", coluna: "Data de Conversão", rotulo: "Data de conversão", tipo: "date" },
      { id: "batismo", coluna: "Data do Batismo em Águas", rotulo: "Data do batismo em águas", tipo: "date" },
    ],
  },
  {
    titulo: "Escolaridade",
    campos: [
      {
        id: "formacao", coluna: "Nível de Formação (Indicar Último Concluído)", rotulo: "Último nível concluído", obrigatorio: true,
        opcoes: ["Fundamental", "Nível Médio", "Nível Superior Incompleto", "Nível Superior Completo", "Pós Graduação"],
      },
      { id: "anoFormacao", coluna: "Ano do término onde fez o curso do nível de formação", rotulo: "Ano de término", tipo: "ano", obrigatorio: true },
      { id: "instituicao", coluna: "Instituição onde fez o curso do nível de formação", rotulo: "Instituição onde estudou", obrigatorio: true },
      { id: "cidadeFormacao", coluna: "Cidade onde fez o curso do nível de formação", rotulo: "Cidade da instituição", obrigatorio: true },
    ],
  },
];

/* "nucleo" aparece nos cursos com núcleos; "nivel" só quando o curso não o define em dados.js */
const perguntasDoCurso = (curso) => [
  ...(curso.nucleos ? ["nucleo"] : []),
  ...(curso.nivel !== "Médio" && !curso.nivelFicha ? ["nivel"] : []),
];

const secoesDaFicha = (perguntas) =>
  CAMPOS_MATRICULA
    .map((s) => (s.porCurso ? { ...s, campos: s.campos.filter((c) => perguntas.includes(c.id)) } : s))
    .filter((s) => s.campos.length);

/* Devolve a mensagem de erro do campo, ou "" quando está certo */
const erroDoCampo = (campo, valor, V) => {
  if (campo.fixo) return "";
  const texto = String(valor ?? "").trim();
  if (!texto) return campo.obrigatorio ? "Preencha este campo." : "";
  if (texto.length > 255) return "Use no máximo 255 caracteres.";
  if (campo.opcoes && !campo.opcoes.includes(texto)) return "Escolha uma das opções.";
  switch (campo.tipo) {
    case "cpf": return V.cpfValido(V.limparDocumento(texto)) ? "" : "Confira o CPF.";
    case "email": return V.emailValido(texto) ? "" : "Confira o e-mail.";
    case "celular": return V.celularValido(texto) ? "" : "Informe DDD e celular com 9 dígitos.";
    case "telefone": return V.telefoneValido(texto) ? "" : "Informe DDD e número.";
    case "cep": return V.digitos(texto).length === 8 ? "" : "O CEP tem 8 números.";
    case "ano": return /^(19|20)\d{2}$/.test(texto) ? "" : "Informe o ano com 4 números.";
    case "date": {
      const certa = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(texto) && !Number.isNaN(Date.parse(texto));
      return certa && Date.parse(texto) <= Date.now() ? "" : "Confira a data.";
    }
  }
  return "";
};

if (typeof module !== "undefined") module.exports = { CAMPOS_MATRICULA, perguntasDoCurso, secoesDaFicha, erroDoCampo };
