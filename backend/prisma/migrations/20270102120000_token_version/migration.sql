-- Revogação de sessão: trocar a senha incrementa tokenVersion e os JWT
-- antigos (com tv menor) deixam de ser aceitos. Coluna nova com padrão 0,
-- sem apagar nem alterar dados existentes.
ALTER TABLE "User" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;
