/* Chave pública do Mercado Pago, que o navegador precisa para o campo do cartão. */
const { rota, variavel } = require("./_lib/http");

module.exports = rota("GET", async () => ({ chavePublica: variavel("MP_PUBLIC_KEY") }));
