# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [2.0.8] - 2025-08-04

### Corrigido
- **Changelog em Dispositivos Móveis:** Corrigido um problema de renderização que exibia código HTML em vez de conteúdo formatado ao visualizar o changelog no Safari do iPhone.

## [2.0.7] - 2025-08-04

### Adicionado
- **Doação via Pix:** Adicionado um modal de doação com QR Code dinâmico, acessível através do link "SysPex" no rodapé.
- **Limpeza de Dados:** Adicionada uma ferramenta para administradores na página de configurações para limpar todos os dados de Ordens de Serviço and Mecânicos, com um sistema de confirmação para evitar exclusões acidentais.

### Corrigido
- **Importação de OS:** Corrigido um bug que impedia a exibição dos nomes dos mecânicos na lista de ordens de serviço após a importação de um arquivo Excel.
- **Erro de Build:** Corrigidos múltiplos erros de importação de módulos que impediam a aplicação de iniciar corretamente.

## [2.0.6] - 2025-08-04

### Corrigido
- **Inconsistência de Datas (UTC):** Corrigido o problema de fuso horário que fazia com que Ordens de Serviço desaparecessem dos relatórios. Todas as datas agora são salvas, filtradas e exibidas em UTC para garantir consistência em todo o sistema.

## [2.0.5] - 2025-08-02

### Adicionado
- **Changelog no Rodapé:** O número da versão no rodapé agora é um link que abre um modal exibindo o histórico de versões (CHANGELOG.md) do sistema.

## [2.0.4] - 2025-08-02

### Corrigido
- **Relatórios:** Padronizada a exibição de datas para evitar inconsistências de fuso horário nos relatórios de Peças e Comissão.
- **Filtros de Data:** Corrigido o comportamento dos filtros de data nos relatórios para incluir o último dia do período selecionado.

## [2.0.3] - 2025-07-30

### Corrigido
- **Dashboard:** Corrigido um bug no filtro por mês que não exibia resultados devido a um problema de conversão de fuso horário.
- **Relatório de Comissão:** Corrigido um bug na seleção de datas que causava a exclusão de ordens de serviço do último dia do período selecionado.

## [2.0.2] - 2025-07-30

### Adicionado
- **Dashboard para Funcionários:**
  - Funcionários agora podem ver o Dashboard, mas com valores monetários ocultos por padrão.
  - Um botão de "olho" permite que um administrador autorize a visualização dos valores inserindo suas credenciais em um modal seguro.
- **Gerenciamento de Usuários:**
  - A funcionalidade de "Excluir" foi substituída por "Ativar/Desativar" para manter o histórico e permitir a reativação de usuários.

### Alterado
- **Segurança de Acesso:**
  - O sistema agora verifica se um usuário está "ativo" no momento do login. Se um usuário for desativado, ele será automaticamente desconectado e não poderá mais acessar o sistema.

### Corrigido
- **Criação de Usuário:** Corrigido um bug crítico onde o ID de autenticação do usuário não era corretamente vinculado ao seu perfil no banco de dados, o que impedia a correta aplicação das permissões.
- **Navegação:** O link do Dashboard agora aparece corretamente no menu de navegação para todos os usuários autorizados (Gestores e Funcionários).

## [2.0.1] - 2025-07-30

### Adicionado
- Botão para editar usuários na página de gerenciamento.

### Alterado
- Melhoria na mensagem de erro para senhas fracas no formulário de criação de usuário.

## [2.0.0] - 2025-07-29

### Adicionado
- Sistema de permissões com dois níveis: **Gestor** e **Funcionário**.
- Rota de redirecionamento inteligente: Gestores vão para o Dashboard, Funcionários para a página de Ordens de Serviço após o login.
- Página de Gerenciamento de Usuários (`/configuracoes/usuarios`) para Gestores, permitindo criar novos usuários com diferentes níveis de acesso.
- Link para "Usuários" no menu de navegação, visível apenas para Gestores.

### Alterado
- **BREAKING CHANGE**: Acesso a rotas e componentes agora é restrito por nível de acesso. Usuários antigos (agora funcionários) não têm mais acesso a relatórios, dashboard e configurações.
- A barra de navegação agora exibe links diferentes com base no perfil do usuário.
- A versão do projeto foi atualizada de 1.0.0 para 2.0.0 devido às mudanças que quebram a compatibilidade anterior (breaking changes).