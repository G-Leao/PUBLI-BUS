# Segurança

## Como reportar

Se você encontrou uma vulnerabilidade, não abra issue pública com detalhes
exploráveis. Avise o mantenedor pelo canal privado informado no perfil do
repositório, com passos de reprodução e impacto. Não acesse dados de terceiros
além do mínimo necessário para demonstrar o problema.

## Práticas adotadas

- Senhas com hash bcrypt e sal; códigos de verificação e recuperação guardados
  como hash, com validade curta e uso único.
- JWT assinado no servidor, com revogação de sessões ao trocar a senha.
- Papéis ADMIN, OPERATOR e ADVERTISER conferidos no backend; anunciante só
  acessa as próprias campanhas, relatórios e prova de exibição.
- Validação de entrada, limite de requisições, cabeçalhos de segurança e
  conferência da assinatura real dos arquivos enviados.
- Segredos apenas em variáveis de ambiente; `.env` real fora do Git.

## Limites conhecidos

- O token de sessão fica no armazenamento local do navegador.
- Não há provedor de e-mail nem gateway de pagamento integrados nesta versão:
  em produção, o envio de e-mail falha explicitamente até a configuração, e
  nenhuma cobrança é processada pela aplicação.
- Backups, monitoramento e retenção de cópias dependem dos provedores
  contratados pelo operador.
