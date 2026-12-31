# Barbearia Exclusiva

## Rodar
1. Instale o Node.js 20 ou mais novo.
2. Nesta pasta: `node server.js`
3. Abra http://localhost:3000

Na primeira vez o terminal mostra o e-mail e a senha do barbeiro. Anote.
Trocar senha ou criar outro login de barbeiro (com o servidor parado): `node server.js senha email@exemplo.com novaSenha`

## Banco MySQL
1. Instale o MySQL 8 (ou MariaDB, que já vem no XAMPP).
2. Nesta pasta: `npm install`
3. Crie o banco: `mysql -u root -p < banco/schema.sql` (ou importe o arquivo no phpMyAdmin / Workbench).
4. Copie `.env.exemplo` para `.env` e preencha `DB_USER`, `DB_PASSWORD` e `DB_NAME=barbearia`.
5. Se já existem dados no `dados.json`, com o servidor parado: `npm run migrar`
6. `npm start`

Rode só uma instância do servidor: ele mantém os dados em memória e grava no MySQL. Alterações feitas direto no banco só aparecem depois de reiniciar. Faça cópia de segurança com `mysqldump barbearia > copia.sql`.

## Pastas
```
ProjetoBarbearia/
├── server.js          inicia tudo
├── banco/             schema.sql (tabelas) e migrar.js
├── src/               servidor: login, regras, WhatsApp
├── public/
│   ├── index.html
│   ├── css/estilo.css
│   ├── js/            telas do cliente, painel, ações
│   └── img/
└── dados/             contas e agendamentos (criado ao rodar)
```

## Login, CPF/CNPJ e recuperação de senha

- Cliente entra com **e-mail, CPF ou CNPJ** + senha. O cadastro pede CPF ou CNPJ (validados pelos dígitos verificadores; o CNPJ alfanumérico novo também é aceito).
- **CNPJ:** os dados (razão social, situação, endereço, telefone) são buscados na BrasilAPI (dados da Receita Federal), com ReceitaWS de reserva. Não existe API oficial gratuita da Receita. Só CNPJ com situação ATIVA se cadastra; se as APIs estiverem fora do ar, o cadastro segue como "não verificado".
- **CPF:** não existe API pública para consultar; só se valida o número.
- **Esqueci minha senha:** gera link de uso único, válido por 1 hora. Configure `SITE_URL`, `RESEND_API_KEY` e `EMAIL_FROM` no `.env`. Sem a chave, o link é impresso no terminal do servidor. Com o remetente padrão do Resend, o e-mail só chega para o dono da conta Resend até você verificar um domínio.
- Senhas com scrypt, CPF mascarado na tela, bloqueio por tentativas, sessões antigas encerradas ao trocar a senha.
- A página `#privacidade` é um modelo básico de LGPD: peça revisão a um advogado antes de publicar.
- Testes automáticos: `npm test` (Node 20+).

## WhatsApp automático
1. Crie um app em developers.facebook.com com o produto WhatsApp.
2. Crie e aprove o modelo `lembrete_horario` (categoria Utilidade, idioma Português BR):
   - **Cabeçalho:** texto `Barbearia Exclusiva`, ou imagem (nesse caso preencha `WHATSAPP_IMAGE_URL` no `.env` com o link https da foto)
   - **Corpo:**
     ```
     Olá, *{{1}}*! 💈
     Passando para lembrar do seu horário:

     📅 *Data:* {{2}}
     🕒 *Hora:* {{3}}
     ✂️ *Barbeiro:* {{4}}

     Te esperamos. Até já! 👊
     ```
   - **Rodapé:** `Para remarcar, acesse seu perfil no site.`
   - Exemplos pedidos pela Meta: `João`, `terça-feira, 05/01`, `14:30`, `Lucas Ferreira`.
3. Copie `.env.exemplo` para `.env` e preencha WHATSAPP_TOKEN e WHATSAPP_PHONE_ID.
O servidor confere a cada 5 minutos e avisa quem tem horário nas próximas 24h. A Meta pode cobrar por mensagem. O token de teste vence em 24h: para uso real, gere um token permanente (usuário do sistema no Gerenciador de Negócios). Com o número de teste, só chegam mensagens aos números cadastrados como destinatários.

## Publicar na internet
Use uma hospedagem de Node com disco permanente e HTTPS, e defina HTTPS=1.
Os dados ficam em `dados/dados.json`: faça cópia de segurança e não publique esse arquivo.
