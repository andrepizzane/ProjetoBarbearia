# Barbearia Exclusiva

## Rodar
1. Instale o Node.js 20 ou mais novo.
2. Nesta pasta: `node server.js`
3. Abra http://localhost:3000

Na primeira vez o terminal mostra o e-mail e a senha do barbeiro. Anote.
Trocar senha ou criar outro login de barbeiro (com o servidor parado): `node server.js senha email@exemplo.com novaSenha`

## Pastas
```
ProjetoBarbearia/
├── server.js          inicia tudo
├── src/               servidor: login, regras, WhatsApp
├── public/
│   ├── index.html
│   ├── css/estilo.css
│   ├── js/            telas do cliente, painel, ações
│   └── img/
└── dados/             contas e agendamentos (criado ao rodar)
```

## WhatsApp automático
1. Crie um app em developers.facebook.com com o produto WhatsApp.
2. Crie e aprove o modelo `lembrete_horario` (categoria Utilidade, idioma pt_BR):
   `Olá, {{1}}! Seu horário na Barbearia Exclusiva é em {{2}} às {{3}} com {{4}}.`
3. Copie `.env.exemplo` para `.env` e preencha WHATSAPP_TOKEN e WHATSAPP_PHONE_ID.
O servidor confere a cada 5 minutos e avisa quem tem horário nas próximas 24h. A Meta pode cobrar por mensagem.

## Publicar na internet
Use uma hospedagem de Node com disco permanente e HTTPS, e defina HTTPS=1.
Os dados ficam em `dados/dados.json`: faça cópia de segurança e não publique esse arquivo.
