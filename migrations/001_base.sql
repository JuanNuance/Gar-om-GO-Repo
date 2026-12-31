CREATE TABLE IF NOT EXISTS restaurante (
  id VARCHAR(255) PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  cnpj VARCHAR(20) NOT NULL,
  endereco TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS administrador (
  id VARCHAR(255) PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  restaurante_id VARCHAR(255) REFERENCES restaurante(id),
  role VARCHAR(50) NOT NULL DEFAULT 'ADMIN'
);

CREATE TABLE IF NOT EXISTS garcom (
  id VARCHAR(255) PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  restaurante_id VARCHAR(255) NOT NULL REFERENCES restaurante(id),
  role VARCHAR(50) NOT NULL DEFAULT 'GARCOM'
);

ALTER TABLE administrador ADD COLUMN IF NOT EXISTS garcom_id VARCHAR(255)
  REFERENCES garcom(id) ON DELETE CASCADE
  CHECK (garcom_id IS NULL OR (id = garcom_id AND role = 'GARCOM'));

CREATE UNIQUE INDEX IF NOT EXISTS administrador_email_normalizado
  ON administrador (lower(btrim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS restaurante_cnpj_unico ON restaurante (cnpj);

CREATE TABLE IF NOT EXISTS mesa (
  id VARCHAR(255) PRIMARY KEY,
  numero INTEGER NOT NULL,
  capacidade INTEGER NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'DISPONIVEL',
  restaurante_id VARCHAR(255) NOT NULL REFERENCES restaurante(id)
);

CREATE TABLE IF NOT EXISTS item (
  id VARCHAR(255) PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  preco DECIMAL(10, 2) NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  restaurante_id VARCHAR(255) NOT NULL REFERENCES restaurante(id)
);

CREATE TABLE IF NOT EXISTS pedido (
  id VARCHAR(255) PRIMARY KEY,
  mesa_id VARCHAR(255) NOT NULL REFERENCES mesa(id),
  garcom_id VARCHAR(255) NOT NULL REFERENCES garcom(id),
  status VARCHAR(50) NOT NULL DEFAULT 'PENDENTE',
  valor_total DECIMAL(10, 2) NOT NULL DEFAULT 0,
  tempo_preparo INTEGER,
  tempo_espera INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedido_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id VARCHAR(255) NOT NULL REFERENCES pedido(id),
  item_id VARCHAR(255) NOT NULL REFERENCES item(id),
  quantidade INTEGER NOT NULL,
  preco_unitario DECIMAL(10, 2) NOT NULL
);
ALTER TABLE pedido ADD COLUMN IF NOT EXISTS tempo_preparo INTEGER, ADD COLUMN IF NOT EXISTS tempo_espera INTEGER;
