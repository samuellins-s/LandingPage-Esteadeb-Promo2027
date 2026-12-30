/* O núcleo escolhido na inscrição vai no último dígito do código dela (a posição na lista
   NUCLEOS). Assim a ficha já abre com ele, mesmo pelo link do e-mail, sem mudar a planilha.
   Por isso, núcleo novo entra sempre no fim da lista, que comporta 16. */
const { NUCLEOS } = require("../../js/dados.js");

const marcarNucleo = (id, nucleo) => id.slice(0, -1) + NUCLEOS.indexOf(nucleo).toString(16);
const lerNucleo = (id) => NUCLEOS[parseInt(id.at(-1), 16)];

module.exports = { marcarNucleo, lerNucleo };
