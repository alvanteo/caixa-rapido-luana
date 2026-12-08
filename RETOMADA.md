# Ponto de retomada — caixa-rapido-luana-claude (v0.1.0-demo + correções de 11/11/2026)

## Diferença para a arquitetura-alvo
Alvo: React + TypeScript + Vite, domínio puro, repositório mock substituível por adaptador Google.
Entregue: HTML/JS puro. O domínio já está separado (`src/domain.js`, sem DOM), mas **não há** TypeScript, React, Vite, repositório/adaptador formal nem fila de sincronização. Nada foi convertido.

## Funciona de verdade (testado pelo autor do pacote; NÃO reexecutado nesta sessão)
- Domínio: parser, categorias, totais, previsões, dia 31, orçamentos 80%/100%, CSV protegido, períodos vazios sem NaN (30 verificações em Node: `npm test`).
- Navegador (Chromium headless, uma execução local): 7 telas abriram sem erro de console; lançar, confirmar valor > R$ 5.000, erro de valor ausente e geração de CSV; sem rolagem horizontal em 390 px.

## Simulado
- Todos os dados (fixture fictício); persistência em `localStorage` do navegador (não é backup).
- Botão "Entrar com Google": só abre aviso de "não configurado".
- Estados "pendente/confirmado no Google": exibidos como 0, sem mecanismo por trás.

## Não testado (nesta sessão nem na anterior)
- Teclado e leitor de tela; contraste medido; modo escuro; download do CSV dentro do Artifact publicado; Safari/Firefox; telas além do Painel em captura; edição e troca de categoria por interação automatizada.
- O script de verificação no navegador não está incluído no pacote.
- **As correções descritas abaixo (v0.1.1) foram feitas por análise estática; `npm test` e `npm run build` não foram reexecutados nesta sessão.**

## Correções aplicadas nesta rodada (v0.1.1)
1. **Assinatura duplicada** — removido o `Rudeboybrdev` do rodapé da barra lateral em `app()`. Permanece uma única assinatura por tela, no rodapé do conteúdo principal (visível em desktop e mobile). A landing continua com uma assinatura no `footer` próprio.
2. **Ações cortadas no planejamento** — a célula de ações de `tx(t,true)` não usa mais `white-space:nowrap`; virou `display:flex; flex-wrap:wrap; justify-content:flex-end`. "Confirmar pagamento" encurtou para "Confirmar" (com `title`). A lista de recorrências também passou a usar `flex-wrap` + `min-width:0` no rótulo. As três ações agora quebram linha em vez de forçar largura excessiva na tabela.
3. **Espaços vazios dos gráficos + mobile** — `chart(w)` retorna mensagem de estado vazio quando `inc+out===0`; `short()` mostra decimais para valores abaixo de R$ 10 em vez de arredondar dois rótulos para o mesmo inteiro; o total no centro da `donut` reduz a fonte quando passa de ~9 caracteres; KPI cai para 18 px em viewports ≤ 420 px.

## Pendências que continuam registradas (não aplicadas)
- Nada foi alterado em `src/domain.js`, `test.cjs`, `build.cjs`, `package.json`.
- Migração para React + TS + Vite: **não iniciada**.
- Integração Google (Client ID, origens autorizadas, escopo `drive.file`, token só em memória, adaptador de planilha com IDs estáveis, reenvio idempotente): **não iniciada**.
- Publicação em domínio próprio: **não iniciada**.
- Verificação de teclado, leitor de tela, contraste medido, modo escuro, Safari/Firefox, download de CSV no Artifact publicado: **não realizada**.
