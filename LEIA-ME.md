# Landing page Esteadeb 2027

## Como funciona

1. O aluno escolhe o curso e preenche a identificação no `index.html`.
2. Na mesma página, aceita o termo e paga com cartão de crédito. A mensalidade é cobrada todo mês, sozinha.
3. Depois do pagamento, vai para `matricula.html` e preenche a ficha.

A aba **Inscrições do site** da planilha guarda quem se inscreveu, com o CPF/CNPJ, e a situação do pagamento.
As colunas dessa aba podem mudar de lugar, mas não mude os títulos: o site acha cada coluna pelo nome.
A ficha de matrícula entra na aba **Respostas ao formulário 1**, junto com as do Google Forms.

| Email | Quando sai |
|---|---|
| Compra confirmada | Assim que o cartão é autorizado |
| Pagamento pendente | De 60 a 70 minutos depois da inscrição sem pagamento, ou se o banco recusar a 1ª cobrança do cartão |

Para mudar preço ou prazo, edite só `js/dados.js`. O valor de `por` é o que será cobrado de novas inscrições.
Cada curso também tem o `plano`, que é o código do plano no Mercado Pago (aparece no link do plano, depois de `preapproval_plan_id=`).
Curso com `plano` vazio aparece no site, mas o botão leva ao WhatsApp e a inscrição online fica fechada.
O valor do plano no Mercado Pago precisa ser igual ao `por`, senão o site recusa o pagamento.
Os núcleos do Semipresencial ficam no começo de `js/dados.js`. Núcleo novo entra no fim da lista. Em cada curso, `nucleos` diz quais têm turma aberta.
O aluno marca o núcleo na inscrição. Na aba Inscrições do site, as colunas **Modalidade** e **Nível** usam os mesmos textos da aba de respostas, e a Modalidade mostra o núcleo. No Bacharelado Presencial e EAD, o Nível fica "Bacharelado" até o aluno escolher Integrado ou Subsequente na ficha. No Bacharelado Semipresencial, a situação declarada no Médio fica no comentário da célula do Nível. Na ficha, o núcleo aparece como foi escolhido e não pode ser trocado. Se a secretaria transferir o aluno, muda a coluna Modalidade na planilha.
O pré-requisito é uma declaração do aluno: o site trava o formulário até ele marcar que concluiu ou está cursando o Médio, mas não consulta o histórico escolar.
Quem já assinou continua com o valor antigo até alguém alterar a assinatura no Mercado Pago.

O aluno pode ver e corrigir a ficha pelo link que recebe no email de confirmação. Em **Minhas inscrições**
(`minhas-inscricoes.html`), ele busca com CPF/CNPJ e e-mail e só visualiza. O comentário na coluna A da ficha guarda
o código da inscrição: não apague esse comentário, porque é por ele que o site acha a linha.

## Colocar no ar

Não envie chaves por mensagem e não as escreva nos arquivos. Elas vão só no painel da Vercel.

### 1. Planilha e emails

Entre com a conta **esteadeb.ieadern@gmail.com**, porque os emails saem da conta que fizer estes passos.

1. Abra a planilha de matrículas e vá em **Extensões > Apps Script**. Se já houver código lá, não apague: crie um arquivo novo.
2. Cole o conteúdo de `planilha/Codigo.gs`.
3. Em **Configurações do projeto**, marque "Mostrar arquivo de manifesto appsscript.json". Nesse arquivo, confira se o fuso é `America/Fortaleza`.
4. Escolha a função `configurar`, clique em **Executar** e autorize. No registro de execução aparece a chave: ela é a `PLANILHA_CHAVE`.
5. **Implantar > Nova implantação > App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. O endereço que termina em `/exec` é a `PLANILHA_URL`.

"Qualquer pessoa" é necessário para o servidor chegar até a planilha. Sem a chave, o endereço não faz nada.
Se mudar o código depois, use **Gerenciar implantações > Editar > Nova versão**, para manter o mesmo endereço.

### 2. Mercado Pago

1. Em **Suas integrações**, crie uma aplicação para **Assinaturas**.
2. Em **Credenciais de teste**, copie a Public Key (`MP_PUBLIC_KEY`) e o Access Token (`MP_ACCESS_TOKEN`).

### 3. Vercel

1. Crie o projeto com esta pasta. Não há comando de build.
2. Em **Settings > Environment Variables**, cadastre as cinco variáveis de `.env.example`.
3. Publique de novo depois de cadastrar ou mudar variáveis.

### 4. Avisos do Mercado Pago

1. Na aplicação, abra **Webhooks** e informe `https://SEU-SITE/api/webhook`.
2. Marque **Planos e assinaturas**.
3. Copie a assinatura secreta para a variável `MP_WEBHOOK_SECRET` e publique de novo.

### 5. Teste antes de divulgar

1. Assinaturas são testadas com contas de teste do Mercado Pago: use as credenciais da conta vendedora e o email da conta compradora, com um cartão de teste.
2. Confira os emails, a aba **Inscrições do site** e a ficha na planilha. Apague as linhas de teste.
3. Troque pelas credenciais de produção, com a assinatura secreta do modo produção, e publique de novo.
4. Faça uma assinatura real. Depois cancele a assinatura e devolva a cobrança no Mercado Pago.

## Para saber

- A mensalidade do cartão continua até alguém cancelar a assinatura no Mercado Pago. Ela não para sozinha no fim do curso.
- O Gmail comum tem um limite diário de emails por script. Os de confirmação têm prioridade, e o que não couber sai no dia seguinte.
- Abrir o `index.html` direto do computador mostra o visual, mas o pagamento só funciona no site publicado.
