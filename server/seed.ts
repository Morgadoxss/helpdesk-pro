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
