/* Campos da ficha de matrícula: monta, preenche e alterna entre edição e visualização.
   Usado em matricula.html e minhas-inscricoes.html. */
const Ficha = (() => {
  const criar = (tag, props = {}, ...filhos) => {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...filhos);
    return el;
  };

  const MASCARAS = {
    cpf: (v) => Validacao.mascararDocumento(Validacao.digitos(v).slice(0, 11)),
    celular: Validacao.mascararTelefone,
    telefone: Validacao.mascararTelefone,
    cep: Validacao.mascararCep,
    ano: (v) => Validacao.digitos(v).slice(0, 4),
  };

  const montarCampo = (campo, entradas) => {
    const id = `campo-${campo.id}`;
    let entrada;
    if (campo.opcoes) {
      entrada = criar("select", { id },
        criar("option", { value: "", textContent: "Escolha" }),
        ...campo.opcoes.map((o, i) => criar("option", { value: o, textContent: campo.nomes?.[i] ?? o })));
    } else {
      entrada = criar("input", { id, maxLength: 255 });
      entrada.type = { date: "date", email: "email", celular: "tel", telefone: "tel" }[campo.tipo] ?? "text";
      if (["cpf", "cep", "ano"].includes(campo.tipo)) entrada.inputMode = "numeric";
      if (campo.tipo === "date") {
        entrada.min = "1900-01-01";
        entrada.max = new Date().toISOString().slice(0, 10);
      }
      if (MASCARAS[campo.tipo]) Validacao.aplicarMascara(entrada, MASCARAS[campo.tipo]);
    }
    // CPF e RG ficam sem "name" e sem preenchimento automático
    if (campo.tipo !== "cpf" && !campo.sigiloso) entrada.name = campo.id;
    entrada.autocomplete = campo.auto ?? "off";
    if (campo.obrigatorio) entrada.setAttribute("aria-required", "true");
    entrada.setAttribute("aria-describedby", `${id}-erro${campo.ajuda ? ` ${id}-ajuda` : ""}`);

    entrada.addEventListener("change", () => { if (entrada.value) marcarErro(entrada, erroDoCampo(campo, entrada.value, Validacao)); });
    entrada.addEventListener("input", () => {
      if (entrada.hasAttribute("aria-invalid")) marcarErro(entrada, erroDoCampo(campo, entrada.value, Validacao));
    });
    entradas.set(campo.id, { campo, entrada });

    const caixa = criar("div", { className: `campo${campo.largo ? " campo--largo" : ""}${campo.fixo ? " campo--fixo" : ""}` },
      criar("div", { className: "campo__caixa" },
        criar("label", {
          className: "campo__rotulo", htmlFor: id,
          textContent: campo.rotulo + (campo.obrigatorio || campo.fixo ? "" : " (opcional)"),
        }),
        entrada));
    if (campo.ajuda) caixa.append(criar("span", { className: "campo__ajuda", id: `${id}-ajuda`, textContent: campo.ajuda }));
    caixa.append(criar("span", { className: "campo__erro", id: `${id}-erro` }));
    return caixa;
  };

  /* ---------- Endereço pelo CEP ---------- */
  const consultar = async (url) => {
    const resposta = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!resposta.ok && resposta.status !== 404) throw new Error("fora do ar");
    return resposta.json();
  };

  /* Devolve null quando o CEP não existe. O segundo serviço só entra se o primeiro falhar. */
  const buscarCep = async (cep) => {
    try {
      const d = await consultar(`https://viacep.com.br/ws/${cep}/json/`);
      return d.erro ? null : { rua: d.logradouro, bairro: d.bairro, cidade: d.localidade, uf: d.uf };
    } catch {
      const d = await consultar(`https://brasilapi.com.br/api/cep/v1/${cep}`);
      return d.state ? { rua: d.street, bairro: d.neighborhood, cidade: d.city, uf: d.state } : null;
    }
  };

  /* "carregada": a ficha já tem endereço, que é trocado se o CEP mudar */
  const ligarCep = (entradas, carregada) => {
    const cep = entradas.get("cep").entrada;
    const ajuda = document.querySelector("#campo-cep-ajuda");
    ajuda.setAttribute("role", "status");
    const automaticos = {};
    let ultimo = "";
    if (carregada) {
      ultimo = Validacao.digitos(cep.value);
      ["endereco", "bairro", "cidade", "uf"].forEach((id) => { automaticos[id] = entradas.get(id).entrada.value; });
    }

    // Só troca o que está vazio ou veio de um CEP anterior: o que a pessoa escreveu fica
    const preencher = (id, valor) => {
      const { entrada } = entradas.get(id);
      const anterior = automaticos[id];
      if (entrada.value.trim() && !(anterior && entrada.value.startsWith(anterior))) return;
      entrada.value = automaticos[id] = valor || "";
      marcarErro(entrada, "");
    };

    cep.addEventListener("input", async () => {
      const numero = Validacao.digitos(cep.value);
      if (numero === ultimo) return;
      ultimo = numero;
      if (numero.length !== 8) { ajuda.textContent = entradas.get("cep").campo.ajuda; return; }
      ajuda.textContent = "Buscando o endereço...";
      let achado, texto;
      try {
        achado = await buscarCep(numero);
        texto = achado ? "" : "Não encontramos esse CEP. Confira ou preencha o endereço.";
      } catch {
        texto = "Não deu para buscar agora. Preencha o endereço.";
      }
      // A pessoa já mudou o CEP enquanto a resposta vinha
      if (numero !== ultimo) return;
      if (achado) {
        preencher("endereco", achado.rua);
        preencher("bairro", achado.bairro);
        preencher("cidade", achado.cidade);
        preencher("uf", achado.uf);
        texto = achado.rua ? "Endereço encontrado. Informe o número." : "Esse CEP vale para a cidade toda. Complete o endereço.";
        if (document.activeElement === cep) {
          const proximo = entradas.get(achado.rua ? "numero" : "endereco").entrada;
          proximo.focus();
          proximo.select();
        }
      }
      ajuda.textContent = texto;
    });
  };

  const montar = (secoes, perguntas) => {
    const entradas = new Map();
    secoes.replaceChildren(...secoesDaFicha(perguntas).map((secao) =>
      criar("section", { className: "painel vidro" },
        criar("h2", { className: "painel__titulo", textContent: secao.titulo }),
        criar("div", { className: "campos" }, ...secao.campos.map((c) => montarCampo(c, entradas))))));
    return entradas;
  };

  const preencher = (entradas, respostas) => entradas.forEach(({ campo, entrada }) => {
    const valor = respostas[campo.id] ?? "";
    // A secretaria pode ter escrito na planilha algo fora da lista
    if (campo.opcoes && valor && !campo.opcoes.includes(valor)) entrada.append(criar("option", { value: valor, textContent: valor }));
    // Dado parcialmente oculto (•) não passa pela máscara
    entrada.value = valor && !valor.includes("•") && MASCARAS[campo.tipo] ? MASCARAS[campo.tipo](valor) : valor;
    marcarErro(entrada, "");
  });

  const visualizar = (secoes, entradas, sim) => {
    secoes.classList.toggle("so-leitura", sim);
    entradas.forEach(({ campo, entrada }) => {
      if (campo.opcoes) {
        entrada.disabled = sim || Boolean(campo.fixo);
        entrada.options[0].textContent = sim ? "Não informado" : "Escolha";
        return;
      }
      entrada.readOnly = sim;
      entrada.placeholder = sim ? "Não informado" : "";
      // Data vazia mostraria "dd/mm/aaaa"
      if (campo.tipo === "date") entrada.type = sim && !entrada.value ? "text" : "date";
    });
  };

  return { montar, preencher, visualizar, ligarCep };
})();
