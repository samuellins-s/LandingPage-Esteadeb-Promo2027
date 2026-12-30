/* Conversa com o servidor do site. O erro traz sempre uma frase pronta para mostrar. */
const Api = (() => {
  const SEM_CONEXAO = "Não conseguimos falar com o servidor. Verifique sua internet e tente de novo.";

  const pedir = async (caminho, opcoes) => {
    let resposta, dados;
    try {
      resposta = await fetch(`/api/${caminho}`, opcoes);
      dados = await resposta.json();
    } catch {
      throw Object.assign(new Error(SEM_CONEXAO), { semResposta: true });
    }
    if (!resposta.ok) throw Object.assign(new Error(dados.erro || SEM_CONEXAO), dados, { status: resposta.status });
    return dados;
  };

  return {
    ler: (caminho) => pedir(caminho),
    enviar: (caminho, corpo) =>
      pedir(caminho, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      }),
  };
})();

/* Marca ou limpa o erro de um campo .campo ou de um grupo .escolha */
const marcarErro = (entrada, mensagem) => {
  const campo = entrada.closest(".campo, .escolha");
  campo.classList.toggle("com-erro", Boolean(mensagem));
  campo.querySelector(".campo__erro").textContent = mensagem;
  if (mensagem) entrada.setAttribute("aria-invalid", "true");
  else entrada.removeAttribute("aria-invalid");
};

/* Trava o botão enquanto o pedido está em andamento */
const comEspera = async (botao, texto, tarefa) => {
  const rotulo = botao.querySelector("[data-rotulo]");
  const original = rotulo.textContent;
  botao.disabled = true;
  rotulo.textContent = texto;
  try {
    return await tarefa();
  } finally {
    botao.disabled = false;
    rotulo.textContent = original;
  }
};
