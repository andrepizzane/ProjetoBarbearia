-- Barbearia Exclusiva: banco de dados MySQL 8 / MariaDB 10.5+
-- Criar:  mysql -u root -p < banco/schema.sql
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS barbearia CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE barbearia;

/* ---------- contas ---------- */
CREATE TABLE IF NOT EXISTS usuarios (
  id            VARCHAR(30)  PRIMARY KEY,
  email         VARCHAR(120) NOT NULL UNIQUE,
  senha_hash    VARCHAR(255) NOT NULL,
  papel         ENUM('admin','client') NOT NULL,
  doc_tipo      ENUM('cpf','cnpj'),
  doc_numero    VARCHAR(14),
  empresa       JSON,
  verificado    BOOLEAN NOT NULL DEFAULT FALSE,
  consentiu_em  BIGINT,
  criado_em     BIGINT NOT NULL,
  UNIQUE KEY uk_documento (doc_tipo, doc_numero)
);
CREATE TABLE IF NOT EXISTS sessoes (
  token       VARCHAR(64) PRIMARY KEY,
  usuario_id  VARCHAR(30) NOT NULL,
  expira      BIGINT NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS redefinicoes_senha (
  token_hash  VARCHAR(64) PRIMARY KEY,
  usuario_id  VARCHAR(30) NOT NULL,
  expira      BIGINT NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

/* ---------- cadastros do painel ---------- */
CREATE TABLE IF NOT EXISTS ajustes (
  id        TINYINT PRIMARY KEY,
  telefone  VARCHAR(40),
  endereco  VARCHAR(255)
);
CREATE TABLE IF NOT EXISTS horarios (
  dia_semana  TINYINT PRIMARY KEY,          -- 0 = domingo
  abre        SMALLINT,                     -- minutos desde 00:00 (NULL = fechado)
  fecha       SMALLINT
);
CREATE TABLE IF NOT EXISTS servicos (
  id       VARCHAR(30) PRIMARY KEY,
  nome     VARCHAR(100) NOT NULL,
  preco    DECIMAL(10,2) NOT NULL,
  duracao  SMALLINT NOT NULL,
  ordem    SMALLINT NOT NULL DEFAULT 0,
  ativo    BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS barbeiros (
  id        VARCHAR(30) PRIMARY KEY,
  nome      VARCHAR(100) NOT NULL,
  comissao  DECIMAL(5,2) NOT NULL DEFAULT 0,
  folgas    VARCHAR(20) NOT NULL DEFAULT '',  -- dias da semana: "0,1"
  ordem     SMALLINT NOT NULL DEFAULT 0,
  ativo     BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS cortes (
  id         VARCHAR(30) PRIMARY KEY,
  nome       VARCHAR(100) NOT NULL,
  descricao  VARCHAR(255),
  arte       VARCHAR(20),
  foto       MEDIUMTEXT,
  ordem      SMALLINT NOT NULL DEFAULT 0,
  ativo      BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS cupons (
  codigo    VARCHAR(40) PRIMARY KEY,
  desconto  DECIMAL(5,2) NOT NULL,
  ordem     SMALLINT NOT NULL DEFAULT 0,
  ativo     BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS planos (
  id            VARCHAR(30) PRIMARY KEY,
  nome          VARCHAR(100) NOT NULL,
  preco         DECIMAL(10,2) NOT NULL,
  cortes        SMALLINT NOT NULL,
  sobrancelhas  SMALLINT NOT NULL,
  ordem         SMALLINT NOT NULL DEFAULT 0,
  ativo         BOOLEAN NOT NULL DEFAULT TRUE
);

/* ---------- clientes, agenda, planos ---------- */
CREATE TABLE IF NOT EXISTS fichas (
  usuario_id          VARCHAR(30) PRIMARY KEY,
  nome                VARCHAR(100),
  telefone            VARCHAR(30),
  barbeiro_favorito   VARCHAR(30),
  plano_solicitado    VARCHAR(30),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS agendamentos (
  id              VARCHAR(30) PRIMARY KEY,
  usuario_id      VARCHAR(30) NOT NULL,
  barbeiro_id     VARCHAR(30) NOT NULL,
  data            DATE NOT NULL,
  hora            TIME NOT NULL,
  duracao         SMALLINT NOT NULL,
  descricao       VARCHAR(500),
  total           DECIMAL(10,4) NOT NULL DEFAULT 0,
  status          ENUM('confirmado','concluido','faltou','cancelado') NOT NULL,
  cupom           VARCHAR(40),
  assinatura_id   VARCHAR(30),
  valor_plano     DECIMAL(10,4),
  cliente_avulso  VARCHAR(100),
  telefone_avulso VARCHAR(30),
  encaixe         BOOLEAN NOT NULL DEFAULT FALSE,
  bloqueio        BOOLEAN NOT NULL DEFAULT FALSE,
  lembrete_enviado BOOLEAN NOT NULL DEFAULT FALSE,
  KEY ix_agenda (data, barbeiro_id, hora),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (barbeiro_id) REFERENCES barbeiros(id)
);
CREATE TABLE IF NOT EXISTS agendamento_servicos (
  agendamento_id  VARCHAR(30) NOT NULL,
  servico_id      VARCHAR(30) NOT NULL,
  ordem           SMALLINT NOT NULL DEFAULT 0,
  usado_plano     BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (agendamento_id, servico_id),
  FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
  FOREIGN KEY (servico_id) REFERENCES servicos(id)
);
CREATE TABLE IF NOT EXISTS assinaturas (
  usuario_id    VARCHAR(30) PRIMARY KEY,
  id            VARCHAR(30) NOT NULL,
  plano_id      VARCHAR(30) NOT NULL,
  preco         DECIMAL(10,2) NOT NULL,
  cortes        SMALLINT NOT NULL,
  sobrancelhas  SMALLINT NOT NULL,
  inicio        DATE NOT NULL,
  fim           DATE NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS pagamentos_plano (
  usuario_id  VARCHAR(30) NOT NULL,
  ordem       SMALLINT NOT NULL,
  data        DATE NOT NULL,
  valor       DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (usuario_id, ordem),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS avaliacoes (
  agendamento_id  VARCHAR(30) PRIMARY KEY,
  usuario_id      VARCHAR(30) NOT NULL,
  barbeiro_id     VARCHAR(30) NOT NULL,
  nota            TINYINT NOT NULL,
  texto           VARCHAR(200),
  data            DATE NOT NULL,
  FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS anotacoes (
  chave  VARCHAR(80) PRIMARY KEY,   -- id do cliente, ou "w..." para cliente sem conta
  texto  TEXT
);

/* ---------- relatório: o que entrou no caixa ---------- */
CREATE OR REPLACE VIEW vw_entradas AS
  SELECT data, total AS valor, 'atendimento' AS origem FROM agendamentos WHERE status = 'concluido' AND bloqueio = FALSE
  UNION ALL
  SELECT data, valor, 'plano' FROM pagamentos_plano;

/* ---------- dados iniciais (iguais aos do site) ---------- */
INSERT IGNORE INTO ajustes VALUES (1, '(11) 99999-9999', 'Rua das Estrelas, 123 - São Paulo/SP');
INSERT IGNORE INTO horarios VALUES (0,NULL,NULL),(1,540,1200),(2,540,1200),(3,540,1200),(4,540,1200),(5,540,1200),(6,540,1200);
INSERT IGNORE INTO servicos (id,nome,preco,duracao,ordem) VALUES
  ('corte','Corte de cabelo',50,30,0),('barba','Barba',40,30,1),('combo','Corte + barba',80,60,2),('sobr','Sobrancelha',20,15,3),('full','Corte + barba + sobrancelha',100,75,4);
INSERT IGNORE INTO barbeiros (id,nome,comissao,ordem) VALUES
  ('lucas','Lucas Ferreira',50,0),('gabriel','Gabriel Santos',50,1),('rafael','Rafael Lima',45,2),('matheus','Matheus Alves',45,3);
INSERT IGNORE INTO cortes (id,nome,descricao,arte,ordem) VALUES
  ('c1','Degradê','Laterais em fade e topo texturizado.','fade',0),('c2','Social','Clássico, alinhado e fácil de manter.','social',1),
  ('c3','Buzz cut','Máquina baixa em toda a cabeça.','buzz',2),('c4','Topete','Volume na frente, penteado para trás.','top',3),
  ('c5','Crespo com fade','Cachos definidos com laterais baixas.','curl',4),('c6','Mullet moderno','Curto na frente, comprimento na nuca.','mullet',5);
INSERT IGNORE INTO cupons (codigo,desconto) VALUES ('BEMVINDO10',10);
INSERT IGNORE INTO planos (id,nome,preco,cortes,sobrancelhas) VALUES ('mensal','Plano mensal',80,2,2);
