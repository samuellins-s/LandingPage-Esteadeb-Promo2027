/* Validação e máscaras dos formulários. O servidor usa este mesmo arquivo. */

const Validacao = (() => {
  const digitos = (texto) => String(texto ?? "").replace(/\D/g, "");

  /* CPF: 11 números. CNPJ: 14 caracteres, que desde 2026 podem incluir letras. */
  const limparDocumento = (texto) => String(texto ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");

  const digitoVerificador = (base, pesos) => {
    const soma = pesos.reduce((total, peso, i) => total + (base.charCodeAt(i) - 48) * peso, 0);
    const resto = soma % 11;
    return resto < 2 ? "0" : String(11 - resto);
  };

  const cpfValido = (cpf) => {
    if (!/^\d{11}$/.test(cpf) || /^(\d)\1+$/.test(cpf)) return false;
    const d1 = digitoVerificador(cpf, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = digitoVerificador(cpf, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
    return cpf.slice(9) === d1 + d2;
  };

  const cnpjValido = (cnpj) => {
    if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(\d)\1+$/.test(cnpj)) return false;
    const pesos = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const d1 = digitoVerificador(cnpj, pesos);
    const d2 = digitoVerificador(cnpj, [6, ...pesos]);
    return cnpj.slice(12) === d1 + d2;
  };

  const documentoValido = (texto) => {
    const doc = limparDocumento(texto);
    return cpfValido(doc) || cnpjValido(doc);
  };

  const mascararDocumento = (texto) => {
    const doc = limparDocumento(texto).slice(0, 14);
    if (/^\d{0,11}$/.test(doc)) {
      return doc
        .replace(/^(\d{3})(\d)/, "$1.$2")
        .replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2")
        .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
    }
    return doc
      .replace(/^(.{2})(.)/, "$1.$2")
      .replace(/^(.{6})(.)/, "$1.$2")
      .replace(/^(.{10})(.)/, "$1/$2")
      .replace(/^(.{15})(.)/, "$1-$2");
  };

  /* Aceita número colado com o código do país: +55 (84) 9... */
  const limparTelefone = (texto) => {
    const n = digitos(texto);
    return n.length > 11 && n.startsWith("55") ? n.slice(2) : n;
  };
  const telefoneValido = (texto) => /^[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(limparTelefone(texto));
  const celularValido = (texto) => /^[1-9]\d9\d{8}$/.test(limparTelefone(texto));

  const mascararTelefone = (texto) => {
    const n = limparTelefone(texto).slice(0, 11);
    if (n.length < 3) return n;
    const corte = n.length > 10 ? 7 : 6;
    const fim = n.slice(corte);
    return `(${n.slice(0, 2)}) ${n.slice(2, corte)}${fim ? `-${fim}` : ""}`;
  };

  const mascararCep = (texto) => digitos(texto).slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2");

  const emailValido = (texto) =>
    String(texto ?? "").length <= 255 && /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}$/.test(texto);

  const nomeCompleto = (texto) => /^\S{2,}(\s+\S+)+$/.test(String(texto ?? "").trim());

  /* Máscara que não joga o cursor para o fim quando a pessoa corrige no meio */
  const aplicarMascara = (campo, mascara) => {
    campo.addEventListener("input", () => {
      const uteis = campo.value.slice(0, campo.selectionStart).replace(/[^0-9A-Za-z]/g, "").length;
      const noFim = campo.selectionStart === campo.value.length;
      campo.value = mascara(campo.value);
      if (noFim) return;
      let pos = 0;
      for (let vistos = 0; pos < campo.value.length && vistos < uteis; pos++) {
        if (/[0-9A-Za-z]/.test(campo.value[pos])) vistos++;
      }
      campo.setSelectionRange(pos, pos);
    });
  };

  return {
    digitos, limparDocumento, cpfValido, documentoValido, mascararDocumento,
    limparTelefone, telefoneValido, celularValido, mascararTelefone,
    mascararCep, emailValido, nomeCompleto, aplicarMascara,
  };
})();

if (typeof module !== "undefined") module.exports = Validacao;
