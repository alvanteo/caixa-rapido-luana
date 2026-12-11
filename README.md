# Meu Ritmo — Luana

Controle financeiro e de treinos da Luana, com o visual aprovado (lavanda e vinho). Feito por ALVANTEO.

- **Dinheiro:** lançamento em uma linha (“açaí 22 pix”, “+ cerveja 300”) com os grupos e itens da planilha dela. O app aprende com as correções; o que ele não reconhece vai para “Para organizar”.
- **Planilha antiga:** a tela “Importar planilha” lê .xlsx ou .csv no próprio aparelho, acha as colunas sozinha e mostra uma prévia antes de importar. Cada importação pode ser desfeita.
- **Treinos:** biblioteca (já com os treinos das notas dela), Minha semana, treino de hoje com checklist e descanso, e dias treinados.
- **Backup:** ao entrar com Google, o app cria uma planilha **no Google Drive da Luana** (escopo `drive.file`: só enxerga o que ele mesmo criou). A versão atual fica na aba oculta `_dados`; as abas `Lançamentos` e `Treinos` são para leitura. Só a conta cujo SHA-256 está em `shared/google-config.js` consegue entrar (o e-mail não fica no código público).
- **Hospedagem:** GitHub Pages da organização ALVANTEO, pelo workflow `.github/workflows/pages.yml`. Cada push na `main` roda os testes, gera `dist/` e publica em cerca de 1 minuto.

## Comandos

```bash
npm test        # regras, valores, importação, armazenamento e fluxos Google simulados
npm run build   # gera dist/
npm start       # http://localhost:5199
```

## Google Cloud (uma vez)

No projeto do Client ID usado em `shared/google-config.js`:
1. Gmail da Luana como **usuária de teste** (app em modo “Em teste”).
2. **Origens JavaScript autorizadas:** `https://alvanteo.github.io`
3. APIs **Google Drive** e **Google Sheets** ativadas.

Não coloque client secret nem tokens no código.
