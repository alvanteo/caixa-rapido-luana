# Caixa Rápido — Luana

Controle financeiro pessoal da Luana, com o visual aprovado (claro, roxo) e backup na conta Google dela.

- **Backup:** ao clicar em “Entrar com Google” (Ajustes e ajuda), o app cria e atualiza uma planilha **no Google Drive da Luana** (escopo `drive.file`: o app só enxerga os arquivos que ele mesmo criou). Só o Gmail configurado em `shared/google-config.js` consegue entrar.
- **Hospedagem:** Vercel, publicando a pasta `dist/` (ver `vercel.json`). Cada push na branch principal publica de novo.

## Comandos

```bash
npm test        # regras, valores, armazenamento e fluxos Google simulados
npm run build   # gera dist/
npm start       # http://localhost:5199
```

## Configurar o Google (uma vez)

No Google Cloud (tela de consentimento OAuth e credenciais do Client ID usado em `shared/google-config.js`):
1. Adicionar o Gmail da Luana como **usuária de teste**.
2. Em **Origens JavaScript autorizadas**, adicionar o endereço da Vercel (ex.: `https://caixa-rapido-luana.vercel.app`).
3. APIs Google Drive e Google Sheets ativadas.

Não coloque client secret nem tokens no código.
