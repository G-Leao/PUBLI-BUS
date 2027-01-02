import { Link } from "react-router-dom";

const UPDATED = "2 de janeiro de 2027";

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function PrivacyPolicy() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Política de Privacidade</h1>
        <p className="text-sm text-muted-foreground">Atualizada em {UPDATED}.</p>
      </header>
      <Section title="Quais dados são tratados">
        <p>Conta de acesso (nome, e-mail e senha guardada só como hash), dados da empresa anunciante quando informados (nome, CNPJ, telefone, endereço e contato), campanhas, artes enviadas, tablets, ônibus, espaços e registros de exibição (campanha, tablet, horário e duração).</p>
        <p>O cadastro pede apenas o necessário para operar a conta e as campanhas. Não há publicidade de terceiros, venda de dados nem rastreamento para marketing nesta aplicação.</p>
      </Section>
      <Section title="Finalidades e bases legais">
        <p>Os dados são usados para criar e proteger a conta, operar campanhas e playlists, aprovar artes, registrar prova de exibição, gerar relatórios e cumprir obrigações legais. As bases são a execução do contrato ou de procedimentos preliminares, o legítimo interesse na segurança e na operação, e o cumprimento de obrigação legal quando aplicável. Consentimento só é pedido para finalidade opcional específica, se um dia existir.</p>
      </Section>
      <Section title="Cookies e armazenamento local">
        <p>A sessão fica no armazenamento local do navegador, sem cookie de publicidade ou analytics. Um cookie técnico guarda apenas a preferência da barra lateral. Como o token fica no navegador, use aparelho e navegador confiáveis e saia da conta ao terminar.</p>
      </Section>
      <Section title="Compartilhamento e operadores">
        <p>Os dados ficam nos provedores de hospedagem, banco de dados e armazenamento de arquivos contratados pelo operador da plataforma, apenas para viabilizar o serviço. O provedor de e-mail transacional, quando configurado, recebe o endereço e o conteúdo da mensagem de verificação ou recuperação de senha. Não há compartilhamento para publicidade.</p>
      </Section>
      <Section title="Retenção e exclusão">
        <p>Dados da conta e das campanhas são mantidos enquanto a conta existir, para operação e prova de exibição. Códigos de verificação e de recuperação expiram em minutos e são limpos após o vencimento. Ao excluir a conta no perfil, os dados ligados a ela são apagados em cascata, ressalvadas retenções exigidas por lei ou cópias de segurança do provedor pelo prazo do plano contratado.</p>
      </Section>
      <Section title="Seus direitos">
        <p>Você pode exportar os próprios dados e excluir a conta na tela de perfil. Para confirmação de tratamento, acesso, correção, anonimização, portabilidade, informação sobre compartilhamento ou revogação de consentimento, use o canal de contato informado pelo operador da plataforma. Também é possível peticionar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
      </Section>
      <Section title="Segurança">
        <p>Senhas usam hash com sal, o acesso exige token assinado e papéis de permissão, e a comunicação de produção deve ocorrer por HTTPS. Nenhum sistema é invulnerável: em caso de incidente relevante, o operador avaliará a comunicação aos titulares e à ANPD conforme a LGPD.</p>
      </Section>
      <p className="text-sm"><Link className="underline" to="/termos">Termos de Uso</Link></p>
    </main>
  );
}

export function TermsOfUse() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Termos de Uso</h1>
        <p className="text-sm text-muted-foreground">Atualizados em {UPDATED}.</p>
      </header>
      <Section title="O serviço">
        <p>O PUBLI-BUS organiza mídia embarcada: anunciantes, campanhas, espaços, tablets, playlist, aprovação de arte e prova de exibição. Arte só entra no ar depois de aprovada pelo operador.</p>
      </Section>
      <Section title="Conta e responsabilidades">
        <p>Cada usuário responde pela guarda da própria senha e pelo conteúdo das artes e informações que envia, incluindo direitos de uso de imagem, marca e texto. É proibido tentar acessar dados de outra conta, forjar prova de exibição ou contornar limites do plano.</p>
      </Section>
      <Section title="Planos, preços e cobrança">
        <p>Os valores exibidos na tela de planos são referência comercial do operador. Hoje não há checkout nem cobrança automática nesta aplicação: nenhum pagamento é processado aqui e nenhum plano é ativado por alteração no navegador. Se a cobrança online for integrada, preço, periodicidade, cancelamento e reembolso serão apresentados antes da contratação e estes termos serão atualizados.</p>
      </Section>
      <Section title="Cancelamento e encerramento">
        <p>Sem assinatura ativa cobrada pela aplicação, não há cancelamento de cobrança a processar. O usuário pode encerrar a conta a qualquer momento na tela de perfil, com confirmação de senha. Contratos comerciais firmados fora da aplicação seguem o instrumento próprio entre as partes.</p>
      </Section>
      <Section title="Disponibilidade e limites">
        <p>O serviço é oferecido conforme a infraestrutura contratada, sem garantia de exibição ininterrupta em caso de falha de rede, tablet ou veículo. A prova de exibição registra as impressões recebidas pela API e pode ser exportada pelo anunciante das próprias campanhas.</p>
      </Section>
      <Section title="Fornecedor e contato">
        <p>A identificação completa do fornecedor e o canal oficial de contato devem ser informados pelo operador da plataforma nos canais comerciais e no contrato. Esta página não substitui contrato, nota fiscal ou atendimento ao consumidor.</p>
      </Section>
      <p className="text-sm"><Link className="underline" to="/privacidade">Política de Privacidade</Link></p>
    </main>
  );
}
