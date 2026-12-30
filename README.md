[![Tela inicial do site: Matrículas abertas, com as modalidades Presencial, EAD e Semipresencial](docs/banner.jpg)](https://matriculas.esteadeb.org.br)

# Landing Page Esteadeb 2027

Site das promoções de 2027 dos cursos de Teologia da [Esteadeb](https://esteadeb.org.br), a Escola Teológica das Assembleias de Deus no Brasil. O aluno escolhe o curso, paga a mensalidade no cartão e preenche a ficha de matrícula sem sair do site.

**No ar:** https://matriculas.esteadeb.org.br

## O que o site faz

- Mostra os cursos Médio e Bacharelado Livre nas modalidades Presencial, EAD e Semipresencial, com contagem regressiva até o fim da promoção.
- Registra a inscrição e, no Semipresencial, o núcleo escolhido.
- Bloqueia a inscrição no Bacharelado Semipresencial para quem declara que não cumpre o pré-requisito.
- Cobra a mensalidade no cartão, todo mês, por assinatura do Mercado Pago.
- Abre a ficha de matrícula depois do pagamento e permite que o aluno a corrija pelo link recebido por e-mail.
- Permite consultar inscrições pagas em **Minhas inscrições**, com CPF/CNPJ e e-mail.
- Envia e-mails de compra confirmada e de pagamento pendente.

## Como funciona

```mermaid
flowchart LR
  A[Navegador] -->|inscrição, pagamento e ficha| B[Funções na Vercel]
  A -->|dados do cartão| C[Mercado Pago]
  B -->|assinatura| C
  C -->|avisos de cobrança| B
  B -->|grava e consulta| D[Apps Script]
  D --> E[Google Planilhas]
  D --> F[E-mails]
```

| Parte | Tecnologia |
|---|---|
| Páginas | HTML, CSS e JavaScript puros, sem etapa de build |
| Servidor | Funções Node.js na Vercel, sem dependências do npm |
| Pagamento | Assinaturas do Mercado Pago, com um plano por curso |
| Dados e e-mails | Google Planilhas com Apps Script |

## Pastas

```
├── index.html                Página principal, identificação e pagamento
├── presencial.html, ead.html, semipresencial.html
├── matricula.html            Ficha de matrícula
├── minhas-inscricoes.html    Consulta de inscrições pagas
├── css/                      Estilos
├── js/
│   ├── dados.js              Cursos, preços, planos, núcleos e prazo
│   ├── campos-matricula.js   Campos da ficha
│   └── ...                   Comportamento das páginas
├── api/                      Funções do servidor
│   └── _lib/                 Código usado por mais de uma função
├── planilha/Codigo.gs        Script instalado na planilha
├── docs/                     Imagem deste README
└── LEIA-ME.md                Guia de instalação e de uso no dia a dia
```

### Rotas do servidor

| Rota | Método | Função |
|---|---|---|
| `/api/config` | GET | Entrega a chave pública do Mercado Pago |
| `/api/inscricao` | POST | Registra a inscrição |
| `/api/pagamento` | POST | Cria a assinatura no cartão |
| `/api/webhook` | POST | Recebe os avisos do Mercado Pago |
| `/api/matricula` | GET, POST | Abre, grava e edita a ficha |
| `/api/minhas-inscricoes` | POST | Busca inscrições pagas |

## Rodar no computador

Para ver só o visual, com Python instalado:

```bash
python -m http.server 5500
```

Abra http://localhost:5500. A inscrição e o pagamento não funcionam nesse modo.

Para rodar também o servidor, use a [CLI da Vercel](https://vercel.com/docs/cli):

```bash
cp .env.example .env.local
npx vercel dev
```

Preencha o `.env.local` antes do segundo comando.

> **Atenção:** com as chaves de produção, uma inscrição feita no computador cobra o cartão de verdade e grava na planilha real. Use contas de teste do Mercado Pago e uma cópia da planilha.

## Variáveis de ambiente

| Variável | De onde vem |
|---|---|
| `MP_PUBLIC_KEY` | Credenciais da aplicação no Mercado Pago |
| `MP_ACCESS_TOKEN` | Credenciais da aplicação no Mercado Pago |
| `MP_WEBHOOK_SECRET` | Assinatura secreta do webhook no Mercado Pago |
| `PLANILHA_URL` | Endereço da implantação do Apps Script |
| `PLANILHA_CHAVE` | Chave mostrada pela função `configurar` do Apps Script |

Em produção, elas ficam em **Settings > Environment Variables**, na Vercel. Nunca envie os valores para o GitHub.

## Mudanças comuns

- **Preço:** altere `por` em `js/dados.js` e o valor do plano no Mercado Pago. Se forem diferentes, o site recusa o pagamento. Mudar o plano também muda as próximas cobranças de quem já assinou.
- **Prazo da promoção:** altere `fim` em `js/dados.js`. A data também aparece escrita nas páginas HTML.
- **Núcleo novo:** acrescente no fim de `NUCLEOS`, em `js/dados.js`. Não mude a ordem nem remova itens, porque a posição faz parte do código das inscrições. O limite é de 16 núcleos.
- **Campos da ficha:** altere `js/campos-matricula.js`. O valor de `coluna` precisa ser o título exato da coluna na planilha.
- **Script da planilha:** o GitHub não atualiza o Apps Script. Cole o novo `planilha/Codigo.gs` e publique em **Gerenciar implantações > Editar > Nova versão**.

## Segurança e privacidade

- Número, validade e código do cartão são digitados em campos do Mercado Pago e não passam pelo servidor do site.
- O valor cobrado vem do plano no Mercado Pago, nunca do navegador.
- Os avisos do Mercado Pago só são aceitos com assinatura válida.
- O CPF/CNPJ não fica salvo no navegador. Em Minhas inscrições, CPF e RG aparecem parcialmente ocultos.
- Os dados dos alunos ficam na planilha da escola. Não inclua exportações dela neste repositório.

## Mais informações

O [LEIA-ME.md](LEIA-ME.md) traz a instalação completa, passo a passo, e os cuidados do dia a dia.

## Contribuidores

- [Samuel Lins](https://github.com/samuellins-s)
- [Claude](https://github.com/claude), da Anthropic: código, testes e documentação
