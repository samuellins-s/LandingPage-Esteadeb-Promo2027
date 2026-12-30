/* Recolhe o botão flutuante do WhatsApp enquanto os botões de escolha
   (modalidade ou nível) estão visíveis, para ele não ficar por cima deles no celular. */
{
  const botao = document.querySelector(".whats-flutuante");
  const portais = document.querySelector(".portais, .nivel__opcoes");
  if (botao && portais) {
    new IntersectionObserver(([e]) => {
      botao.classList.toggle("recolhido", e.isIntersecting);
    }, { threshold: 0.15 }).observe(portais);
  }
}
