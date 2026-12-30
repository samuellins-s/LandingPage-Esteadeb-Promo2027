/* Contagem regressiva até o fim da promoção. */
{
  const fim = new Date(CAMPANHA.fim).getTime();
  const relogios = document.querySelectorAll("[data-contagem]");
  const doisDigitos = (n) => String(n).padStart(2, "0");
  let intervalo;

  const escrever = (raiz, seletor, valor) => {
    const alvo = raiz.querySelector(seletor);
    if (alvo.textContent !== valor) alvo.textContent = valor;
  };

  const atualizar = () => {
    const resta = Math.floor((fim - Date.now()) / 1000);

    if (resta <= 0) {
      clearInterval(intervalo);
      relogios.forEach((r) => {
        r.innerHTML =
          '<p class="contagem__titulo">Promoção encerrada em 31/01/2027. Consulte os valores atuais no WhatsApp.</p>';
      });
      return;
    }

    relogios.forEach((r) => {
      escrever(r, "[data-dias]", doisDigitos(Math.floor(resta / 86400)));
      escrever(r, "[data-horas]", doisDigitos(Math.floor(resta / 3600) % 24));
      escrever(r, "[data-minutos]", doisDigitos(Math.floor(resta / 60) % 60));
      escrever(r, "[data-segundos]", doisDigitos(resta % 60));
    });
  };

  intervalo = setInterval(atualizar, 1000);
  atualizar();
}
