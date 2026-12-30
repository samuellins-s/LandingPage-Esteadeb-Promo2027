/* ==========================================================================
   INSCRIÇÕES DO SITE
   Cole este arquivo em Extensões > Apps Script, dentro da planilha de
   matrículas, e execute a função "configurar" uma vez. Passo a passo no
   LEIA-ME.md.

   - Guarda as inscrições na aba "Inscrições do site" .
   - Envia os emails de confirmação e de pagamento pendente.
   - Grava a ficha de matrícula na aba de respostas do formulário.
   ========================================================================== */

const ABA_INSCRICOES = "Inscrições do site";
const ABA_MATRICULAS = "Respostas ao formulário 1";

// Minutos sem pagamento até enviar o email de pendência
const ESPERA_PENDENTE = 60;

const EMAIL_ESCOLA = "esteadeb.ieadern@gmail.com";
const WHATSAPP = "https://api.whatsapp.com/send/?phone=558420304038&text&type=phone_number&app_absent=0";

const COLUNAS = [
  "Criada em", "ID", "Nome", "CPF/CNPJ", "E-mail", "WhatsApp", "Modalidade", "Nível", "Curso (código)", "Valor", "Status",
  "Tentativas", "Termo aceito em", "Assinatura", "E-mail de confirmação", "E-mail de pendência",
  "Matrícula enviada em", "Site",
];

const PENDENTE = "Pendente";
const RECUSADO = "Recusado";
const AUTORIZADO = "Cartão autorizado";
const PAGO = "Pago";
const SUBSTITUIDA = "Substituída";

/* ---------- Configuração: execute uma vez ---------- */

function configurar() {
  abaInscricoes();
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("CHAVE")) {
    props.setProperty("CHAVE", Utilities.getUuid() + Utilities.getUuid());
  }
  ScriptApp.getProjectTriggers()
    .filter((g) => g.getHandlerFunction() === "enviarEmailsPendentes")
    .forEach((g) => ScriptApp.deleteTrigger(g));
  ScriptApp.newTrigger("enviarEmailsPendentes").timeBased().everyMinutes(10).create();
  console.log("Pronto. Copie a chave abaixo para a variável PLANILHA_CHAVE na Vercel:");
  console.log(props.getProperty("CHAVE"));
}

/* ---------- Entrada: só o servidor do site, com a chave ---------- */

const ACOES = { criar, pagar, atualizar, consultar, matricula, minhas };

function doPost(e) {
  let retorno;
  try {
    const pedido = JSON.parse(e.postData.contents);
    const chave = PropertiesService.getScriptProperties().getProperty("CHAVE");
    if (!chave || pedido.chave !== chave) throw new Error("chave inválida");
    if (!Object.prototype.hasOwnProperty.call(ACOES, pedido.acao)) throw new Error("ação desconhecida");
    retorno = comTrava(() => {
      separarCurso();
      return ACOES[pedido.acao](pedido);
    });
  } catch (erro) {
    console.error(erro.message);
    retorno = { erro: erro.message };
  }
  return ContentService.createTextOutput(JSON.stringify(retorno)).setMimeType(ContentService.MimeType.JSON);
}

/* Uma gravação por vez, para duas inscrições não caírem na mesma linha */
function comTrava(tarefa) {
  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    const retorno = tarefa();
    SpreadsheetApp.flush();
    return retorno;
  } finally {
    trava.releaseLock();
  }
}

/* ---------- Aba de inscrições ---------- */

function abaInscricoes() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  let aba = planilha.getSheetByName(ABA_INSCRICOES);
  if (!aba) {
    aba = planilha.insertSheet(ABA_INSCRICOES, planilha.getNumSheets());
    aba.getRange(1, 1, 1, COLUNAS.length).setValues([COLUNAS]).setFontWeight("bold");
    aba.setFrozenRows(1);
  }
  return aba;
}

/* As colunas são achadas pelo título: podem mudar de lugar, mas não de nome */
function lerTitulos(aba) {
  return aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0];
}

function posicao(titulos, coluna) {
  const c = titulos.indexOf(coluna);
  if (c < 0) throw new Error('coluna "' + coluna + '" não encontrada na aba ' + ABA_INSCRICOES);
  return c + 1;
}

/* A aba criada antes desta versão não tinha o CPF/CNPJ */
function garantirColunaDocumento(aba) {
  const titulos = lerTitulos(aba);
  if (titulos.includes("CPF/CNPJ")) return;
  const nome = posicao(titulos, "Nome");
  aba.insertColumnAfter(nome);
  aba.getRange(1, nome + 1).setValue("CPF/CNPJ").setFontWeight("bold");
}

/* A aba criada antes desta versão tinha uma coluna "Curso", que vira Modalidade e Nível,
   com os mesmos textos da aba de respostas do formulário */
function separarCurso() {
  const aba = abaInscricoes();
  const coluna = lerTitulos(aba).indexOf("Curso") + 1;
  if (!coluna) return;
  const registros = lerInscricoes();
  const nivelDaFicha = leitorDeFichas(["Nível"]);
  const novos = registros.map((r) => {
    const codigo = String(r["Curso (código)"]);
    const nucleo = /Núcleo ([^(]+)/.exec(r.Curso);
    const ficha = r["Matrícula enviada em"] ? nivelDaFicha(r.ID) : null;
    return [
      nucleo ? "Semipresencial (Núcleo " + nucleo[1].trim() + ")"
        : codigo.startsWith("ead") ? "Educação a Distância - EAD" : "Presencial",
      (ficha && ficha["Nível"]) || (codigo.endsWith("medio") ? "Médio"
        : codigo.startsWith("semipresencial") ? "Bacharelado Subsequente" : "Bacharelado"),
    ];
  });
  aba.insertColumnAfter(coluna);
  aba.getRange(1, coluna, novos.length + 1, 2).setValues([["Modalidade", "Nível"]].concat(novos));
  registros.forEach((r) => {
    const requisito = /\((.+)\)$/.exec(r.Curso);
    if (requisito) anotarRequisito(aba, r.linha, coluna + 1, requisito[1]);
  });
}

/* A situação que o aluno declarou no Médio fica no comentário da célula do Nível */
function anotarRequisito(aba, linha, coluna, requisito) {
  aba.getRange(linha, coluna).setNote("Pré-requisito declarado pelo aluno: " + requisito);
}

/* Nome do curso nos emails e em Minhas inscrições */
function nomeDoCurso(r) {
  return r.Curso || r["Nível"] + " em Teologia, " + r.Modalidade;
}

function lerInscricoes() {
  const aba = abaInscricoes();
  const total = aba.getLastRow() - 1;
  if (total < 1) return [];
  const titulos = lerTitulos(aba);
  return aba.getRange(2, 1, total, titulos.length).getValues().map((valores, i) => {
    const registro = { linha: i + 2 };
    titulos.forEach((titulo, c) => { if (titulo) registro[titulo] = valores[c]; });
    return registro;
  });
}

function buscar(id) {
  return lerInscricoes().find((r) => r.ID === id);
}

function gravar(registro, mudancas) {
  const aba = abaInscricoes();
  const titulos = lerTitulos(aba);
  Object.keys(mudancas).forEach((coluna) => {
    aba.getRange(registro.linha, posicao(titulos, coluna)).setValue(textoSeguro(mudancas[coluna]));
    registro[coluna] = mudancas[coluna];
  });
}

/* Impede que uma resposta começada em "=" vire fórmula na planilha */
function textoSeguro(valor) {
  return typeof valor === "string" && /^[=+\-@']/.test(valor) ? "'" + valor : valor;
}

function criar(p) {
  // Quem recomeça a inscrição não recebe dois avisos de pendência
  let assinatura = "";
  lerInscricoes()
    .filter((r) => r["E-mail"] === p.email && r["Curso (código)"] === p.curso && [PENDENTE, RECUSADO].includes(r.Status))
    .forEach((r) => {
      if (r.Assinatura) assinatura = r.Assinatura;
      gravar(r, { Status: SUBSTITUIDA });
    });

  const nova = {
    "Criada em": new Date(), ID: p.id, Nome: p.nome, "CPF/CNPJ": p.documento, "E-mail": p.email, WhatsApp: p.whatsapp,
    Modalidade: p.modalidade, "Nível": p.nivel, "Curso (código)": p.curso, Valor: p.valor, Status: PENDENTE,
    Tentativas: 0, Assinatura: assinatura, Site: p.site,
  };
  const aba = abaInscricoes();
  garantirColunaDocumento(aba);
  const titulos = lerTitulos(aba);
  const linha = aba.getLastRow() + 1;
  // Formato de texto preserva o zero à esquerda
  aba.getRange(linha, posicao(titulos, "CPF/CNPJ")).setNumberFormat("@");
  aba.getRange(linha, 1, 1, titulos.length).setValues([titulos.map((t) => textoSeguro(nova[t] ?? ""))]);
  aba.getRange(linha, posicao(titulos, "Criada em")).setNumberFormat("dd/MM/yyyy HH:mm:ss");
  if (p.requisito) anotarRequisito(aba, linha, posicao(titulos, "Nível"), p.requisito);
  return { ok: true };
}

function consultar(p) {
  const r = buscar(p.id);
  if (!r) return { naoEncontrada: true };
  return {
    id: r.ID, nome: r.Nome, email: r["E-mail"], whatsapp: String(r.WhatsApp), curso: r["Curso (código)"],
    status: r.Status, tentativas: Number(r.Tentativas) || 0, assinatura: r.Assinatura,
    matriculada: Boolean(r["Matrícula enviada em"]),
    ficha: p.colunas && r["Matrícula enviada em"] ? leitorDeFichas(p.colunas)(r.ID) : null,
  };
}

function pagar(p) {
  const r = buscar(p.id);
  if (!r) return { naoEncontrada: true };
  if (![PAGO, AUTORIZADO].includes(r.Status)) {
    gravar(r, {
      Tentativas: (Number(r.Tentativas) || 0) + 1,
      "Termo aceito em": r["Termo aceito em"] || new Date(),
    });
  }
  return consultar(p);
}

/* O Mercado Pago repete avisos e pode mandá-los fora de ordem */
function atualizar(p) {
  const r = buscar(p.id);
  if (!r) return { naoEncontrada: true };
  const mesma = p.assinatura && p.assinatura === r.Assinatura;

  if (r.Status === PAGO) return { ok: true };
  if (p.status === AUTORIZADO && r.Status === AUTORIZADO) return { ok: true };
  // Aviso antigo da assinatura que já foi recusada
  if (p.status === AUTORIZADO && r.Status === RECUSADO && mesma) return { ok: true };
  // Recusa de uma assinatura que já foi trocada por outra
  if (p.status === RECUSADO && r.Assinatura && !mesma) return { ok: true };

  const mudancas = { Status: p.status };
  if (p.assinatura) mudancas.Assinatura = p.assinatura;
  if (p.status === RECUSADO) mudancas["E-mail de pendência"] = "";
  // O pagamento passou depois de uma recusa: a confirmação vai de novo
  if (p.status !== RECUSADO && r.Status === RECUSADO) mudancas["E-mail de confirmação"] = "";
  gravar(r, mudancas);
  enviarDevidos(r);
  return { ok: true };
}

/* ---------- Ficha de matrícula ---------- */

function abaMatriculas() {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_MATRICULAS);
  if (!aba) throw new Error("aba de matrículas não encontrada");
  return aba;
}

function padrao(titulo) {
  return String(titulo).replace(/\s+/g, " ").trim().toLowerCase();
}

/* A coluna "link whatsapp" tem uma fórmula que vai até o fim da folha, então
   a próxima linha livre é medida pela coluna A. */
function proximaLinha(aba) {
  const carimbos = aba.getRange(1, 1, aba.getMaxRows(), 1).getValues();
  let ultima = carimbos.length;
  while (ultima > 1 && carimbos[ultima - 1][0] === "") ultima--;
  if (ultima === aba.getMaxRows()) aba.insertRowAfter(ultima);
  return ultima + 1;
}

function lerNotas(aba) {
  return aba.getRange(1, 1, aba.getMaxRows(), 1).getNotes();
}

/* 0 quando não acha */
function linhaDaFicha(notas, id) {
  return notas.findIndex(([nota]) => nota.includes("Inscrição: " + id)) + 1;
}

/* Lê a planilha uma vez e devolve uma função que busca cada ficha pelo código da inscrição */
function leitorDeFichas(colunas) {
  const aba = abaMatriculas();
  const titulos = lerTitulos(aba).map(padrao);
  const notas = lerNotas(aba);
  const dois = (n) => String(n).padStart(2, "0");
  return (id) => {
    const linha = linhaDaFicha(notas, id);
    if (!linha) return null;
    const valores = aba.getRange(linha, 1, 1, titulos.length).getValues()[0];
    const ficha = {};
    colunas.forEach((coluna) => {
      const c = titulos.indexOf(padrao(coluna));
      const valor = c < 0 ? "" : valores[c];
      ficha[coluna] = valor instanceof Date
        ? [valor.getFullYear(), dois(valor.getMonth() + 1), dois(valor.getDate())].join("-")
        : String(valor);
    });
    return ficha;
  };
}

/* Minhas inscrições: exige o CPF/CNPJ e o e-mail da mesma inscrição */
function minhas(p) {
  const cache = CacheService.getScriptCache();
  const chave = "busca:" + p.documento;
  const erros = Number(cache.get(chave)) || 0;
  if (erros >= 5) return { bloqueada: true };

  const achadas = lerInscricoes().filter((r) =>
    r["CPF/CNPJ"] === p.documento && r["E-mail"] === p.email && [PAGO, AUTORIZADO].includes(r.Status));
  if (!achadas.length) {
    cache.put(chave, String(erros + 1), 15 * 60);
    return { inscricoes: [] };
  }
  const ler = achadas.some((r) => r["Matrícula enviada em"]) ? leitorDeFichas(p.colunas) : () => null;
  return {
    inscricoes: achadas.reverse().map((r) => ({
      curso: r["Curso (código)"], cursoNome: nomeDoCurso(r), data: new Date(r["Criada em"]).toISOString(),
      ficha: r["Matrícula enviada em"] ? ler(r.ID) : null,
    })),
  };
}

function matricula(p) {
  const r = buscar(p.id);
  if (!r) return { naoEncontrada: true };
  if (r["Matrícula enviada em"] && !p.editar) return { ok: true };

  const aba = abaMatriculas();
  const titulos = lerTitulos(aba).map(padrao);
  const valores = Object.assign({
    "Declaro que li e que vou seguir as orientações do Termo de Matrícula?": "Sim, de acordo.",
  }, p.linha);

  const linha = p.editar ? linhaDaFicha(lerNotas(aba), r.ID) : proximaLinha(aba);
  if (!linha) return { semFicha: true };

  const sobras = [];
  Object.keys(valores).forEach((coluna) => {
    const c = titulos.indexOf(padrao(coluna));
    if (valores[coluna] === "") {
      // Na edição, o campo que a pessoa apagou também sai da planilha
      if (p.editar && c >= 0) aba.getRange(linha, c + 1).setValue("");
      return;
    }
    if (c < 0) { sobras.push(coluna + ": " + valores[coluna]); return; }
    const celula = aba.getRange(linha, c + 1);
    if (p.datas.includes(coluna)) {
      const [ano, mes, dia] = valores[coluna].split("-").map(Number);
      celula.setValue(new Date(ano, mes - 1, dia)).setNumberFormat("dd/MM/yyyy");
    } else {
      // Formato de texto preserva o zero à esquerda do CPF e do CEP
      celula.setNumberFormat("@").setValue(textoSeguro(valores[coluna]));
    }
  });
  const carimbo = aba.getRange(linha, 1);
  // O código no comentário liga a linha à inscrição, mesmo se a planilha for reordenada.
  // Se alguém renomear uma coluna, a resposta também fica guardada ali.
  carimbo.setNote("Matrícula feita pelo site.\nInscrição: " + r.ID +
    (p.editar ? "\nAlterada pelo aluno em " + new Date().toLocaleString("pt-BR", { timeZone: "America/Fortaleza" }) : "") +
    (sobras.length ? "\nSem coluna na planilha:\n" + sobras.join("\n") : ""));
  // O aluno diz na ficha se o Bacharelado é Integrado ou Subsequente
  gravar(r, { "Nível": p.linha["Nível"] });
  if (p.editar) return { ok: true };

  carimbo.setValue(new Date()).setNumberFormat("dd/MM/yyyy HH:mm:ss");
  gravar(r, { "Matrícula enviada em": new Date() });
  return { ok: true };
}

/* ---------- Emails ---------- */

/* Roda a cada 10 minutos */
function enviarEmailsPendentes() {
  comTrava(() => lerInscricoes().forEach(enviarDevidos));
}

function enviarDevidos(r) {
  const paga = [PAGO, AUTORIZADO].includes(r.Status);
  const minutos = (Date.now() - new Date(r["Criada em"]).getTime()) / 60000;
  const pendente = r.Status === RECUSADO || (r.Status === PENDENTE && minutos >= ESPERA_PENDENTE);

  let coluna, mensagem;
  if (paga && !r["E-mail de confirmação"]) {
    coluna = "E-mail de confirmação";
    mensagem = emailConfirmacao(r);
  } else if (pendente && !r["E-mail de pendência"]) {
    coluna = "E-mail de pendência";
    mensagem = emailPendente(r);
  } else {
    return;
  }

  try {
    // Guarda parte do limite diário do Gmail para as confirmações
    if (!paga && MailApp.getRemainingDailyQuota() < 20) return;
    MailApp.sendEmail({
      to: r["E-mail"], name: "Esteadeb", replyTo: EMAIL_ESCOLA,
      subject: mensagem.assunto, body: mensagem.texto, htmlBody: mensagem.html,
    });
    gravar(r, { [coluna]: new Date() });
  } catch (erro) {
    // Continua sem data na planilha, então a próxima rodada tenta de novo
    console.error(coluna + ": " + erro.message);
  }
}

function emailConfirmacao(r) {
  const cartao = r.Status === AUTORIZADO;
  return montarEmail({
    assunto: "Compra confirmada: " + nomeDoCurso(r),
    titulo: "Sua inscrição está confirmada!",
    abertura: cartao
      ? "Paz do Senhor! Seu cartão foi autorizado e a mensalidade automática está ativa. Se o banco recusar a primeira cobrança, avisamos por aqui."
      : "Paz do Senhor! Recebemos o seu pagamento.",
    registro: r,
    situacao: cartao ? "Cartão autorizado, cobrança mensal" : "Pago",
    botao: r["Matrícula enviada em"] ? null : ["Preencher ficha de matrícula", r.Site + "/matricula.html?inscricao=" + r.ID],
    fim: "Para concluir a matrícula, preencha a ficha e envie para " + EMAIL_ESCOLA +
      ": CNH ou RG e CPF, certidão de nascimento ou casamento, comprovante de escolaridade e comprovante de residência.",
  });
}

function emailPendente(r) {
  const recusado = r.Status === RECUSADO;
  return montarEmail({
    assunto: "Inscrição realizada com pagamento pendente: " + nomeDoCurso(r),
    titulo: "Falta só o pagamento",
    abertura: recusado
      ? "Paz do Senhor! Sua inscrição foi realizada, mas o banco não aprovou a cobrança no cartão. Você pode tentar de novo com outro cartão."
      : "Paz do Senhor! Sua inscrição foi realizada, mas ainda não recebemos o pagamento. Se você já pagou, desconsidere este aviso.",
    registro: r,
    situacao: "Pagamento pendente",
    botao: ["Concluir pagamento", r.Site + "/index.html?curso=" + r["Curso (código)"]],
    fim: "Precisa de ajuda? Responda este e-mail ou chame no WhatsApp (84) 2030-4038.",
  });
}

function montarEmail(m) {
  const r = m.registro;
  const dados = [
    ["Curso", nomeDoCurso(r)], ["Valor", r.Valor + " por mês"], ["Situação", m.situacao],
    ["Nome", r.Nome], ["E-mail", r["E-mail"]], ["WhatsApp", telefone(r.WhatsApp)],
  ];
  const linhas = dados.map(([rotulo, valor]) =>
    `<tr><td style="padding:8px 12px 8px 0;color:#5a648c;vertical-align:top">${rotulo}</td>` +
    `<td style="padding:8px 0;font-weight:600">${escapar(valor)}</td></tr>`).join("");
  const botao = m.botao
    ? `<p style="margin:24px 0"><a href="${escapar(m.botao[1])}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#ffc400;color:#030b52;font-weight:700;text-decoration:none">${m.botao[0]}</a></p>`
    : "";
  return {
    assunto: m.assunto,
    texto: [
      m.titulo, "", m.abertura, "", ...dados.map(([a, b]) => a + ": " + b), "",
      ...(m.botao ? [m.botao[0] + ": " + m.botao[1], ""] : []), m.fim, "", "Esteadeb", WHATSAPP,
    ].join("\n"),
    html:
      `<div style="background:#eef2ff;padding:24px 12px;font-family:Poppins,Arial,sans-serif;color:#030b52;line-height:1.55">` +
      `<div style="max-width:560px;margin:auto;background:#fff;border-radius:18px;overflow:hidden">` +
      `<div style="background:#0b2bd8;color:#fff;padding:22px 26px;font-size:22px;font-weight:700">Esteadeb</div>` +
      `<div style="padding:26px"><h1 style="margin:0 0 12px;font-size:24px;line-height:1.2">${m.titulo}</h1>` +
      `<p style="margin:0 0 16px">${m.abertura}</p>` +
      `<table style="border-collapse:collapse;width:100%">${linhas}</table>${botao}` +
      `<p style="margin:16px 0 0">${m.fim}</p></div>` +
      `<div style="padding:16px 26px;background:#f5f7ff;font-size:12px;color:#5a648c">Rua Dr. Celso Ramalho, 70, Lagoa Seca, Natal/RN. ` +
      `<a href="${escapar(WHATSAPP)}" style="color:#0b2bd8">WhatsApp (84) 2030-4038</a></div></div></div>`,
  };
}

function telefone(n) {
  return String(n).replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
}

function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
