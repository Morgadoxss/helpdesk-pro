import {
  Category,
  Priority,
  StoreData,
  Ticket,
  TicketEvent,
  TicketStatus
} from '../shared/types'

// Chamados de exemplo realistas de suporte de TI (service desk).
// Todos os nomes, departamentos e situações são fictícios.
// Os horários são relativos ao momento em que o servidor sobe pela
// primeira vez, para o dashboard e os SLAs nascerem realistas.

let seq = 0
function uid(): string {
  seq += 1
  return `seed-${seq}`
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600_000).toISOString()
}

interface SeedDef {
  title: string
  description: string
  requester: string
  department: string
  category: Category
  priority: Priority
  status: TicketStatus
  assignee: string | null
  createdHoursAgo: number
  resolvedHoursAgo?: number
  solution?: string
  comments?: { author: string; message: string; hoursAgo: number }[]
}

const SEEDS: SeedDef[] = [
  {
    title: 'Impressora do Financeiro não imprime',
    description:
      'A impressora multifuncional do Financeiro parou de imprimir desde cedo. O painel mostra erro de atolamento, mas não há papel preso. Já desliguei e liguei duas vezes.',
    requester: 'Mariana Costa',
    department: 'Financeiro',
    category: 'impressora',
    priority: 'alta',
    status: 'em_atendimento',
    assignee: 'Ana Beatriz',
    createdHoursAgo: 2.5,
    comments: [
      {
        author: 'Ana Beatriz',
        message:
          'Verifiquei remotamente: a fila de impressão estava travada com um documento corrompido. Limpei a fila, mas o erro de atolamento continua — vou até o setor verificar o sensor da bandeja.',
        hoursAgo: 1.8
      }
    ]
  },
  {
    title: 'Sem acesso à rede no setor de Vendas',
    description:
      'Três computadores do setor de Vendas perderam a conexão com a rede e com a internet ao mesmo tempo. Os demais setores estão normais.',
    requester: 'Paulo Henrique',
    department: 'Vendas',
    category: 'rede',
    priority: 'critica',
    status: 'em_atendimento',
    assignee: 'Rafael Santos',
    createdHoursAgo: 1.2,
    comments: [
      {
        author: 'Rafael Santos',
        message:
          'Provável falha no switch do andar. Estou indo ao rack verificar as portas e, se necessário, trocar o equipamento.',
        hoursAgo: 0.9
      }
    ]
  },
  {
    title: 'Esqueci minha senha do sistema financeiro',
    description:
      'Troquei a senha na semana passada e não consigo mais entrar no sistema financeiro. Aparece mensagem de senha inválida.',
    requester: 'Juliana Almeida',
    department: 'Financeiro',
    category: 'acesso',
    priority: 'media',
    status: 'aberto',
    assignee: null,
    createdHoursAgo: 0.7
  },
  {
    title: 'Computador muito lento ao abrir planilhas',
    description:
      'Meu computador demora vários minutos para abrir planilhas grandes e trava ao alternar entre programas. Começou depois da última atualização.',
    requester: 'Roberto Silva',
    department: 'Operações',
    category: 'hardware',
    priority: 'media',
    status: 'aguardando',
    assignee: 'Carlos Eduardo',
    createdHoursAgo: 20,
    comments: [
      {
        author: 'Carlos Eduardo',
        message:
          'Identifiquei o disco rígido com uso em 100% constante. Recomendo a troca por SSD. Aguardando aprovação da compra para agendar a troca.',
        hoursAgo: 15
      }
    ]
  },
  {
    title: 'Outlook não sincroniza e-mails novos',
    description:
      'Desde ontem o Outlook mostra os e-mails antigos, mas não recebe mensagens novas. Pelo celular os e-mails chegam normalmente.',
    requester: 'Camila Ferreira',
    department: 'Recursos Humanos',
    category: 'software',
    priority: 'alta',
    status: 'aberto',
    assignee: null,
    createdHoursAgo: 6.5
  },
  {
    title: 'Monitor com tela piscando',
    description:
      'O monitor da minha mesa fica piscando a cada poucos segundos, principalmente quando abro vídeos ou apresentações.',
    requester: 'Diego Martins',
    department: 'Administrativo',
    category: 'hardware',
    priority: 'baixa',
    status: 'aberto',
    assignee: null,
    createdHoursAgo: 30
  },
  {
    title: 'Solicitação de acesso à pasta compartilhada',
    description:
      'Preciso de acesso de leitura e escrita à pasta compartilhada do setor de Operações para a nova rotina de relatórios.',
    requester: 'Larissa Gomes',
    department: 'Operações',
    category: 'acesso',
    priority: 'baixa',
    status: 'em_atendimento',
    assignee: 'Fernanda Lima',
    createdHoursAgo: 50,
    comments: [
      {
        author: 'Fernanda Lima',
        message:
          'Aguardando apenas a confirmação do gestor do setor para liberar a permissão no servidor de arquivos.',
        hoursAgo: 40
      }
    ]
  },
  {
    title: 'Wi-Fi caindo na sala de reuniões',
    description:
      'Durante reuniões por vídeo a conexão Wi-Fi da sala 2 cai várias vezes. O sinal aparece fraco mesmo com o roteador no corredor.',
    requester: 'Thiago Rocha',
    department: 'Diretoria',
    category: 'rede',
    priority: 'media',
    status: 'aguardando',
    assignee: 'Rafael Santos',
    createdHoursAgo: 26,
    comments: [
      {
        author: 'Rafael Santos',
        message:
          'Medi o sinal no local: realmente fraco no fundo da sala. Vou reposicionar o ponto de acesso e testar novamente com o solicitante.',
        hoursAgo: 20
      }
    ]
  },
  {
    title: 'Teclado com teclas falhando',
    description:
      'As teclas A, S e espaço do meu teclado falham com frequência. Já testei em outro computador e o problema acompanha o teclado.',
    requester: 'Beatriz Nogueira',
    department: 'Recursos Humanos',
    category: 'hardware',
    priority: 'baixa',
    status: 'resolvido',
    assignee: 'Ana Beatriz',
    createdHoursAgo: 8,
    resolvedHoursAgo: 3,
    solution:
      'Teclado substituído por um novo do estoque. O antigo foi encaminhado para descarte de eletrônicos.',
    comments: [
      {
        author: 'Ana Beatriz',
        message: 'Confirmado o defeito no teclado. Realizando a troca.',
        hoursAgo: 4
      }
    ]
  },
  {
    title: 'Sistema de ponto fora do ar',
    description:
      'O relógio de ponto da entrada não está registrando as marcações e mostra erro de comunicação com o servidor.',
    requester: 'Marcos Vinícius',
    department: 'Recursos Humanos',
    category: 'software',
    priority: 'critica',
    status: 'resolvido',
    assignee: 'Carlos Eduardo',
    createdHoursAgo: 5,
    resolvedHoursAgo: 2.5,
    solution:
      'Serviço de sincronização do servidor de ponto estava parado. Serviço reiniciado e marcações pendentes sincronizadas automaticamente.',
    comments: [
      {
        author: 'Carlos Eduardo',
        message:
          'Verificando o servidor do ponto — o serviço de sincronização não responde.',
        hoursAgo: 4.5
      }
    ]
  },
  {
    title: 'Instalação do pacote Office no notebook novo',
    description:
      'Recebi um notebook novo e preciso da instalação do pacote Office e do antivírus corporativo para começar a trabalhar.',
    requester: 'Aline Cardoso',
    department: 'Vendas',
    category: 'software',
    priority: 'media',
    status: 'fechado',
    assignee: 'Fernanda Lima',
    createdHoursAgo: 96,
    resolvedHoursAgo: 80,
    solution:
      'Office e antivírus instalados e ativados com a licença corporativa. Notebook entregue e testado com a usuária.'
  },
  {
    title: 'Impressora imprimindo com manchas',
    description:
      'As impressões da impressora do Administrativo estão saindo com manchas e faixas escuras em toda a página.',
    requester: 'Felipe Duarte',
    department: 'Administrativo',
    category: 'impressora',
    priority: 'media',
    status: 'aberto',
    assignee: null,
    createdHoursAgo: 3
  },
  // --- Histórico dos últimos 14 dias (alimenta os gráficos do dashboard) ---
  {
    title: 'Erro ao emitir nota fiscal no sistema de vendas',
    description:
      'Ao finalizar a venda, o sistema mostra erro de comunicação com a SEFAZ e não emite a nota. Acontece em todos os caixas.',
    requester: 'Renata Vieira',
    department: 'Vendas',
    category: 'software',
    priority: 'alta',
    status: 'resolvido',
    assignee: 'Fernanda Lima',
    createdHoursAgo: 115,
    resolvedHoursAgo: 109,
    solution:
      'Certificado digital estava vencido. Certificado renovado e emissão normalizada em todos os caixas.'
  },
  {
    title: 'Internet lenta no setor Administrativo',
    description:
      'A navegação e o sistema interno estão muito lentos desde a manhã, só no Administrativo.',
    requester: 'Bruno Carvalho',
    department: 'Administrativo',
    category: 'rede',
    priority: 'media',
    status: 'fechado',
    assignee: 'Rafael Santos',
    createdHoursAgo: 128,
    resolvedHoursAgo: 118,
    solution:
      'Um computador com backup em nuvem saturava o link. Backup reagendado para o período noturno e velocidade normalizada.'
  },
  {
    title: 'Troca de mouse e teclado do posto de atendimento',
    description:
      'Mouse com clique falhando e teclado com várias teclas duras no posto de atendimento ao cliente.',
    requester: 'Patrícia Mendes',
    department: 'Operações',
    category: 'hardware',
    priority: 'baixa',
    status: 'fechado',
    assignee: 'Ana Beatriz',
    createdHoursAgo: 142,
    resolvedHoursAgo: 100,
    solution: 'Kit de mouse e teclado substituído por um novo do estoque.'
  },
  {
    title: 'Servidor de arquivos inacessível',
    description:
      'Ninguém consegue acessar as pastas compartilhadas. O servidor não responde ao ping.',
    requester: 'Carlos Menezes',
    department: 'Diretoria',
    category: 'rede',
    priority: 'critica',
    status: 'resolvido',
    assignee: 'Rafael Santos',
    createdHoursAgo: 155,
    resolvedHoursAgo: 152.5,
    solution:
      'Fonte do servidor queimada. Fonte redundante assumiu após a troca e os compartilhamentos voltaram.'
  },
  {
    title: 'Impressora de etiquetas desalinhada',
    description:
      'As etiquetas de expedição estão saindo cortadas e desalinhadas, desperdiçando material.',
    requester: 'Vanessa Ribeiro',
    department: 'Operações',
    category: 'impressora',
    priority: 'media',
    status: 'resolvido',
    assignee: 'Carlos Eduardo',
    createdHoursAgo: 170,
    resolvedHoursAgo: 140,
    solution:
      'Sensor de etiqueta sujo e rolo gasto. Limpeza feita, rolo trocado e calibração refeita com a equipe de expedição.'
  },
  {
    title: 'Conta bloqueada após tentativas de login',
    description:
      'Minha conta do Windows bloqueou depois de errar a senha algumas vezes e não consigo trabalhar.',
    requester: 'Fábio Santos',
    department: 'Financeiro',
    category: 'acesso',
    priority: 'alta',
    status: 'resolvido',
    assignee: 'Ana Beatriz',
    createdHoursAgo: 185,
    resolvedHoursAgo: 179,
    solution:
      'Conta desbloqueada no servidor e senha redefinida com o usuário. Orientado sobre o bloqueio automático.'
  },
  {
    title: 'Atualização do antivírus em massa',
    description:
      'Solicito a atualização do antivírus corporativo nos computadores do RH, que estão com a versão antiga.',
    requester: 'Camila Ferreira',
    department: 'Recursos Humanos',
    category: 'software',
    priority: 'media',
    status: 'fechado',
    assignee: 'Fernanda Lima',
    createdHoursAgo: 198,
    resolvedHoursAgo: 186,
    solution:
      'Atualização aplicada remotamente nos 8 computadores do setor e conferida máquina a máquina.'
  },
  {
    title: 'Remanejamento de ponto de rede da sala 3',
    description:
      'Precisamos mudar o ponto de rede da sala 3 para a parede oposta por causa da nova disposição das mesas.',
    requester: 'Thiago Rocha',
    department: 'Diretoria',
    category: 'outro',
    priority: 'baixa',
    status: 'resolvido',
    assignee: 'Rafael Santos',
    createdHoursAgo: 215,
    resolvedHoursAgo: 167,
    solution:
      'Novo cabeamento passado e ponto testado e certificado na nova posição.'
  },
  {
    title: 'Notebook não liga após queda de energia',
    description:
      'Depois da queda de energia, o notebook do gerente não liga mais, nem com a fonte conectada.',
    requester: 'Larissa Gomes',
    department: 'Operações',
    category: 'hardware',
    priority: 'alta',
    status: 'resolvido',
    assignee: 'Carlos Eduardo',
    createdHoursAgo: 232,
    resolvedHoursAgo: 220,
    solution:
      'Fonte externa queimada na queda de energia. Fonte substituída e notebook testado com o usuário.'
  },
  {
    title: 'Permissão de acesso ao sistema de folha',
    description:
      'Nova analista do RH precisa de acesso ao sistema de folha de pagamento com perfil de consulta.',
    requester: 'Juliana Almeida',
    department: 'Recursos Humanos',
    category: 'acesso',
    priority: 'media',
    status: 'resolvido',
    assignee: 'Fernanda Lima',
    createdHoursAgo: 248,
    resolvedHoursAgo: 240,
    solution:
      'Acesso criado com perfil de consulta, conforme aprovação da gestão do RH.'
  },
  {
    title: 'Toner da impressora do RH acabando',
    description:
      'As impressões estão claras e o painel pede a troca do toner da impressora do RH.',
    requester: 'Beatriz Nogueira',
    department: 'Recursos Humanos',
    category: 'impressora',
    priority: 'baixa',
    status: 'fechado',
    assignee: 'Ana Beatriz',
    createdHoursAgo: 262,
    resolvedHoursAgo: 226,
    solution: 'Toner substituído e página de teste impressa com qualidade normal.'
  },
  {
    title: 'Sistema financeiro fora do ar',
    description:
      'O sistema financeiro não abre para ninguém e mostra erro de banco de dados.',
    requester: 'Mariana Costa',
    department: 'Financeiro',
    category: 'software',
    priority: 'critica',
    status: 'resolvido',
    assignee: 'Carlos Eduardo',
    createdHoursAgo: 278,
    resolvedHoursAgo: 275,
    solution:
      'Serviço do banco de dados parado após atualização. Serviço reiniciado e integridade conferida.'
  },
  {
    title: 'Quedas de VPN no trabalho remoto',
    description:
      'A VPN cai a cada poucos minutos para quem está em home office, derrubando o acesso ao sistema interno.',
    requester: 'Diego Martins',
    department: 'Administrativo',
    category: 'rede',
    priority: 'media',
    status: 'resolvido',
    assignee: 'Rafael Santos',
    createdHoursAgo: 295,
    resolvedHoursAgo: 280,
    solution:
      'Tempo de sessão da VPN estava muito curto no firewall. Ajustado e monitorado por um dia sem novas quedas.'
  },
  {
    title: 'Inventário de equipamentos do almoxarifado',
    description:
      'Solicito a conferência e etiquetagem dos equipamentos de TI guardados no almoxarifado.',
    requester: 'Roberto Silva',
    department: 'Operações',
    category: 'outro',
    priority: 'baixa',
    status: 'fechado',
    assignee: 'Fernanda Lima',
    createdHoursAgo: 310,
    resolvedHoursAgo: 262,
    solution:
      'Inventário conferido, equipamentos etiquetados e planilha de controle atualizada.'
  }
]

export function seedStore(): StoreData {
  const tickets: Ticket[] = SEEDS.map((d, i) => {
    const createdAt = hoursAgo(d.createdHoursAgo)
    const events: TicketEvent[] = [
      {
        id: uid(),
        type: 'criado',
        author: d.requester,
        message: 'Chamado aberto.',
        createdAt
      }
    ]
    if (d.assignee) {
      events.push({
        id: uid(),
        type: 'atribuicao',
        author: 'Sistema',
        message: `Chamado atribuído a ${d.assignee}.`,
        createdAt: hoursAgo(Math.max(d.createdHoursAgo - 0.2, 0))
      })
    }
    for (const c of d.comments ?? []) {
      events.push({
        id: uid(),
        type: 'comentario',
        author: c.author,
        message: c.message,
        createdAt: hoursAgo(c.hoursAgo)
      })
    }
    if (d.solution && d.resolvedHoursAgo !== undefined) {
      events.push({
        id: uid(),
        type: 'solucao',
        author: d.assignee ?? 'Sistema',
        message: d.solution,
        createdAt: hoursAgo(d.resolvedHoursAgo)
      })
    }
    events.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return {
      id: uid(),
      number: 1001 + i,
      title: d.title,
      description: d.description,
      requester: d.requester,
      department: d.department,
      category: d.category,
      priority: d.priority,
      status: d.status,
      assignee: d.assignee,
      solution: d.solution ?? null,
      createdAt,
      updatedAt: events[events.length - 1].createdAt,
      resolvedAt:
        d.resolvedHoursAgo !== undefined ? hoursAgo(d.resolvedHoursAgo) : null,
      events
    }
  })
  return { tickets, nextNumber: 1001 + tickets.length }
}
