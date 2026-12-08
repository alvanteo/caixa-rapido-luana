# Caixa Rápido — Luana — uso local

## Abrir
A versão pronta fica em `dist/`. Execute `INICIAR.sh` em um terminal e abra http://localhost:5199/ . Mantenha o terminal aberto; Ctrl+C encerra somente este servidor. É necessário Node.js (já presente neste computador); não é necessário instalar pacotes.

## Seus dados
A base pessoal começa vazia. Use o botão “Dados pessoais · local” para abrir a demonstração separada ou baixar/restaurar backup completo JSON. O CSV dos relatórios é uma exportação dos lançamentos, não substitui o backup completo.

Use sempre o mesmo navegador e endereço (inclusive a porta). Outro navegador ou porta terá uma base diferente. Baixe backup ao terminar o dia e antes de limpar o navegador, trocar de aparelho ou atualizar a instalação. Os registros não ficam dentro da pasta do programa: ficam no armazenamento do navegador. Não são criptografados nem protegidos por login nesta versão local; use sua sessão pessoal do computador.

## O que está disponível
Captura por texto com conferência, formulário, histórico com edição e desfazer, categorias e palavras-chave, orçamentos mensais com avisos de 80%/100%, previsões recorrentes separadas dos realizados, relatórios, CSV e backup/restauração. As previsões só afetam o realizado após confirmação. Valores são calculados em centavos.

## Limites desta entrega
Google não está configurado por sua escolha. Não há sincronização entre aparelhos, hospedagem pública, autenticação real, PWA ou garantia de recuperação sem backup. Luana deve usar esta instalação no aparelho dela ou aguardar publicação; o endereço localhost deste computador não abre no celular dela. Fontes visuais usam Google Fonts quando há internet, com fontes de sistema como alternativa; os lançamentos não são enviados por isso.

## Verificações
`npm test` verifica regras, valores, recorrências, isolamento de bases e persistência/conflito. `npm run build` gera a pasta pronta. Os testes de navegador foram feitos em demonstração, sem dados pessoais.

Assinatura autoral: Rudeboybrdev, discreta em verde Matrix. Visual aprovado mantido.
