// Modelo para uma nova instalação. Não coloque client secret, access token ou refresh token no frontend.
// allowedEmailHash = SHA-256 do Gmail em minúsculas:  node -e "console.log(require('crypto').createHash('sha256').update('conta@gmail.com').digest('hex'))"
window.CRGoogleConfig={clientId:"SEU_CLIENT_ID_OAUTH.apps.googleusercontent.com",allowedEmailHash:"HASH_DO_GMAIL",sheetTitle:"Caixa Rápido",appKey:"minha-instalacao-v1"};
