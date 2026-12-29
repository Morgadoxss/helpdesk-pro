# ✅ HelpDesk Pro — Sistema de Chamados de Suporte de TI

> **No ar, testável agora (GitHub Pages):** https://morgadoxss.github.io/helpdesk-pro/ · **Portfólio:** https://morgadoxss.github.io/portfolio/ · **Autor:** Guilherme Broggio Sousa ([@Morgadoxss](https://github.com/Morgadoxss))

![Tela real do HelpDesk Pro](docs/preview.jpg)

Sistema completo de **service desk** para registrar, acompanhar e resolver
chamados de suporte técnico, com dashboard de indicadores, SLA por
prioridade e histórico de atendimento de cada chamado.

## Estudo de caso

- **Problema:** na minha rotina como assistente técnico na Sniper, chamados sem prioridade e sem prazo viravam fila desorganizada: demandas urgentes esperavam atrás de pedidos simples e ninguém via o que estava atrasado.
- **O que eu fiz:** modelei um service desk completo (React, TypeScript e Node) com abertura numerada de chamados, SLA automático por prioridade (4h, 8h, 24h e 72h), atribuição de técnicos, timeline com soluções e dashboard estilo Power BI com gauge de meta de 90% de SLA.
- **Resultado:** central de suporte no ar no GitHub Pages, pronta para testar abertura, triagem, resolução e métricas de SLA/backlog em tempo real, demonstrando organização de atendimento N1/N2.

## Funcionalidades

- **Dashboard estilo Power BI** — KPI cards com variação vs. período
  anterior (▲▼ %) e mini sparkline, gráfico de área abertos x resolvidos
  dos últimos 14 dias, rosca por status, colunas por prioridade, barras
  ranqueadas por categoria e gauge de SLA cumprido com meta de 90%.
  Gráficos próprios em SVG (sem biblioteca), com tooltip no hover/toque.
- **Abertura de chamados** — solicitante, departamento, categoria
  (Hardware, Software, Rede, Acesso/Senha, Impressora, Outro), prioridade,
  título e descrição, com numeração automática (`#1001`, `#1002`, …).
- **Busca e filtros combináveis** — por texto livre, status, prioridade,
  categoria e técnico responsável (incluindo "sem técnico").
- **Detalhe do chamado com timeline** — histórico completo de comentários,
  mudanças de status, atribuições e da solução registrada.
- **Atendimento pelo técnico** — atribuir responsável, mudar o status,
  comentar o andamento e registrar a solução ao resolver.
- **SLA por prioridade** — Crítica 4h, Alta 8h, Média 24h e Baixa 72h, com
  indicador visual de prazo restante, alerta quando está vencendo e destaque
  quando vence.
- **Visual moderno e responsivo** — mobile-first, tema claro/escuro e azul
  como cor principal.
- **Dados de exemplo realistas** — o sistema já nasce com chamados típicos de
  suporte (impressora, rede, senha, hardware e software), técnicos e
  departamentos fictícios, para explorar sem precisar cadastrar nada.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Front-end | React 18 + Vite + TypeScript + Tailwind CSS |
| Back-end | Node.js + Express + TypeScript |
| Persistência | Arquivo JSON no servidor (com seed automático) |
| Tipos | Compartilhados entre front e servidor (`shared/types.ts`) |

## Como rodar

Pré-requisito: Node.js 18 ou superior.

```bash
# instalar as dependências
npm install

# compilar front + servidor
npm run build

# subir o servidor (front e API na mesma porta)
npm start
```

Depois é só abrir **http://localhost:3000**.

Para desenvolvimento com recarga automática do front:

```bash
npm run build:server   # compila o servidor uma vez
npm start              # terminal 1: API na porta 3000
npm run dev            # terminal 2: front na porta 5173 (com proxy /api)
```

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Saúde do serviço e total de chamados |
| `GET` | `/api/stats` | Indicadores do dashboard |
| `GET` | `/api/meta` | Técnicos e departamentos |
| `GET` | `/api/tickets?q=&status=&priority=&category=&assignee=` | Lista com busca e filtros |
| `GET` | `/api/tickets/:id` | Detalhe de um chamado |
| `POST` | `/api/tickets` | Abrir um chamado |
| `POST` | `/api/tickets/:id/comments` | Adicionar comentário |
| `PATCH` | `/api/tickets/:id` | Mudar status, técnico, prioridade ou registrar solução |

## Estrutura do projeto

```
helpdesk-pro/
├── shared/
│   └── types.ts        # tipos, rótulos e regras de SLA (front + servidor)
├── server/
│   ├── index.ts        # API Express e regras de negócio
│   └── seed.ts         # chamados/técnicos/departamentos de exemplo
├── src/
│   ├── App.tsx         # dashboard, lista, filtros, detalhe e abertura
│   ├── charts.tsx      # gráficos SVG estilo Power BI (KPI, rosca, gauge…)
│   ├── api.ts          # cliente da API
│   ├── index.css       # tokens de cor (claro/escuro)
│   └── main.tsx
└── index.html
```

## Regras de negócio

- Ao atribuir um técnico a um chamado **Aberto**, ele passa automaticamente
  para **Em atendimento**.
- Ao **resolver**, a solução fica registrada no histórico e o tempo de
  resolução entra no cálculo do tempo médio.
- Reabrir um chamado limpa a resolução anterior.
- O SLA conta a partir da abertura e considera apenas chamados ainda abertos
  para os alertas de "vencendo" e "vencido".

---

## Autor

Desenvolvido por **Guilherme Broggio Sousa** ([@Morgadoxss](https://github.com/Morgadoxss)),
estudante de Análise e Desenvolvimento de Sistemas (ADS) na UMC.
