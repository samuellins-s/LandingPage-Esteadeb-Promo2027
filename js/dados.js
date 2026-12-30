/* ==========================================================================
   DADOS DA CAMPANHA
   Preços e prazo ficam só aqui. Altere neste arquivo e as páginas, o
   pagamento e os emails são atualizados juntos (o servidor lê este arquivo).
   ========================================================================== */

// Os mesmos nomes do Google Forms, porque a secretaria filtra a planilha por eles.
// Núcleo novo entra no fim da lista: a ordem não pode mudar (veja api/_lib/nucleo.js)
const NUCLEOS = [
  "Eucaliptos", "Extremoz/RN", "Soledade 2", "Amarante 2", "Campo Redondo/RN", "Zona Oeste", "São Pedro/RN", "Lagoa Salgada/RN",
];

const CAMPANHA = {
  // Último instante da promoção, no horário de Natal/RN (UTC-3)
  fim: "2027-01-31T23:59:59-03:00",

  // Texto ao lado dos preços. Deixe "" para não mostrar nada
  periodo: "/mês",

  whatsapp:
    "https://api.whatsapp.com/send/?phone=558420304038&text&type=phone_number&app_absent=0",

  // A ordem abaixo é a ordem dos cards no carrossel.
  // "id" identifica o curso no pagamento e na planilha: não altere depois de publicar.
  // "plano" é o plano de assinatura do curso no Mercado Pago. É ele que define a cobrança.
  // "por" precisa ser igual ao valor do plano: se forem diferentes, o pagamento não abre.
  // Sem "plano", o pagamento online do curso fica fechado e o botão leva ao WhatsApp.
  // "aulas" (dias da semana), "detalhes" e "requisito" são opcionais: sem eles, a linha não aparece.
  // Curso com "requisito" só aceita a inscrição de quem declara que cumpre o pré-requisito.
  // "nucleos" são os núcleos com turma aberta: aparecem no card e o aluno escolhe um deles
  // na inscrição. Na ficha, o núcleo escolhido não pode mais ser trocado.
  // "nivelFicha" é o nível que a ficha grava na planilha. Sem ele, a ficha pergunta ao aluno.
  ofertas: [
    {
      id: "presencial-bacharelado",
      plano: "c92ae4c915504d55a1bc06c6f43d5f10",
      modalidade: "presencial",
      nivel: "Bacharelado Livre",
      frase: "Para ir mais fundo na Palavra.",
      aulas: "Segunda a quinta",
      de: 278.0,
      por: 209.99,
    },
    {
      id: "ead-bacharelado",
      plano: "2f71354445bc40749ba5db07f32712e9",
      modalidade: "ead",
      nivel: "Bacharelado Livre",
      frase: "Formação completa, sem sair de casa.",
      aulas: "Quatro sábados por mês",
      de: 161.0,
      por: 129.9,
    },
    {
      id: "semipresencial-bacharelado",
      plano: "96fd86f417ef442ea2c83963f7092ec5",
      modalidade: "semipresencial",
      nivel: "Bacharelado Livre Subsequente",
      frase: "Aprofunde-se na Palavra com a flexibilidade que você precisa.",
      detalhes: [["Duração", "14 meses | 2160h"]],
      requisito: "ter concluído ou estar cursando o Médio em Teologia na ESTEADEB",
      nucleos: ["Amarante 2"],
      nivelFicha: "Bacharelado Subsequente",
      de: 210.0,
      por: 135.0,
    },
    {
      id: "presencial-medio",
      plano: "1d995412b6494252890d6ce669d90371",
      modalidade: "presencial",
      nivel: "Médio",
      frase: "A base firme para quem quer servir.",
      aulas: "Segunda e quarta",
      de: 218.0,
      por: 179.99,
    },
    {
      id: "ead-medio",
      plano: "d8abbafa51a140389d352f05cb3ca5b8",
      modalidade: "ead",
      nivel: "Médio",
      frase: "O primeiro passo, no seu espaço.",
      aulas: "Dois sábados por mês",
      de: 92.0,
      por: 88.0,
    },
    {
      id: "semipresencial-medio",
      plano: "21461b4ab83c45679567c1e02494c58e",
      modalidade: "semipresencial",
      nivel: "Médio",
      frase: "A base firme com a flexibilidade que você precisa.",
      detalhes: [["Duração", "22 meses | 1.320h"]],
      nucleos: NUCLEOS,
      de: 152.0,
      por: 135.0,
    },
  ],
};

const promocaoEncerrada = () => Date.now() > new Date(CAMPANHA.fim).getTime();

const NOMES_MODALIDADE = { presencial: "Presencial", ead: "EAD", semipresencial: "Semipresencial" };
const nomeDoNucleo = (nucleo) => nucleo.replace("/RN", "");
const nomeDoCurso = (o) => `${o.nivel} em Teologia, ${NOMES_MODALIDADE[o.modalidade]}`;
const modalidadeNaFicha = (nucleo) => `Semipresencial (Núcleo ${nucleo})`;

// Respostas aceitas para o pré-requisito e como aparecem na planilha
const REQUISITO_CUMPRIDO = {
  concluido: "Médio concluído na ESTEADEB",
  cursando: "cursando o Médio na ESTEADEB",
};

const inscricaoAberta = (o) => Boolean(o.plano) && !promocaoEncerrada();
const emReais = (valor) =>
  valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// O servidor de pagamento usa este mesmo arquivo
if (typeof module !== "undefined") {
  module.exports = {
    CAMPANHA, NUCLEOS, REQUISITO_CUMPRIDO, promocaoEncerrada, inscricaoAberta, nomeDoCurso, modalidadeNaFicha, emReais,
  };
}
