# Brag Document Inteligente

Sistema completo para documentação de conquistas profissionais com processamento inteligente por IA.

## 🎯 O que é?

O Brag Document Inteligente é uma ferramenta que ajuda profissionais a registrarem suas atividades diárias de trabalho ao longo de um período (ex: avaliação de performance anual), com:

- **Processamento automático por IA** que classifica e extrai insights das suas atividades
- **Métricas automáticas** sobre seu trabalho
- **Relatório final profissional** gerado pela IA
- **Interface moderna** inspirada em Notion/Linear

## 🏗️ Arquitetura

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│   Backend API   │────▶│   PostgreSQL    │
│   React + Vite  │◄────│   Flask + SQL   │◄────│   (Supabase)    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                       │
        ▼                       ▼
┌─────────────────┐     ┌─────────────────┐
│   Clerk Auth    │     │   OpenAI/       │
│                 │     │   Anthropic     │
└─────────────────┘     └─────────────────┘
```

## 📁 Estrutura do Projeto

```
brag-document/
├── backend/                 # API Flask
│   ├── app/
│   │   ├── models/         # Modelos SQLAlchemy
│   │   ├── routes/         # Blueprints da API
│   │   ├── services/       # Lógica de negócio
│   │   └── utils/          # Utilitários
│   ├── config.py           # Configurações
│   ├── app.py              # Entry point
│   └── requirements.txt
│
├── frontend/               # React + Vite
│   ├── src/
│   │   ├── components/     # Componentes React
│   │   ├── pages/          # Páginas
│   │   ├── hooks/          # React Query hooks
│   │   ├── services/       # API client
│   │   └── styles/         # CSS/Tailwind
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## 🚀 Como Executar

### Pré-requisitos

- Python 3.10+
- Node.js 18+
- Conta no Clerk (https://clerk.dev)
- (Opcional) Conta OpenAI ou Anthropic para IA real

### 1. Backend

```bash
cd backend

# Criar ambiente virtual
python -m venv venv

# Ativar (Windows)
venv\Scripts\activate
# Ativar (Linux/Mac)
source venv/bin/activate

# Instalar dependências
pip install -r requirements.txt

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas configurações

# Executar
python app.py
```

O backend estará disponível em `http://localhost:5000`

### 2. Frontend

```bash
cd frontend

# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas configurações

# Executar
npm run dev
```

O frontend estará disponível em `http://localhost:5173`

## ⚙️ Configuração

### Backend (.env)

```env
# Ambiente
FLASK_ENV=development

# Banco de dados (SQLite para dev)
DATABASE_URL=sqlite:///brag_document.db

# Clerk (obrigatório)
CLERK_ISSUER_URL=https://seu-dominio.clerk.accounts.dev
CLERK_JWKS_URL=https://seu-dominio.clerk.accounts.dev/.well-known/jwks.json

# IA (opcional - usa mock se não configurado)
AI_PROVIDER=mock  # ou 'openai', 'anthropic'
AI_API_KEY=sua-chave-aqui
```

### Frontend (.env)

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_URL=http://localhost:5000/api
```

## 🤖 Processamento Incremental

O sistema foi projetado para **nunca reprocessar tudo**:

1. Cada entrada é processada uma única vez pela IA
2. Resultados são armazenados em `AIProcessedEntry`
3. Métricas são calculadas incrementalmente
4. Caches (`MetricsSnapshot`) evitam recálculos pesados

Isso torna o sistema escalável mesmo com milhares de entradas.

## 📊 Modelos de Dados

### User
- `id` (string) - ID do Clerk
- `email` (string)

### Period
- `id`, `user_id`, `name`, `start_date`, `end_date`

### DailyEntry
- `id`, `user_id`, `period_id`, `date`, `content`

### AIProcessedEntry
- `id`, `entry_id`, `classification` (JSON), `extracted_data` (JSON), `summary`

### AIAnalysis
- `id`, `period_id`, `type` (daily/monthly/final), `summary`, `structured_data`

### MetricsSnapshot
- `id`, `period_id`, `reference_date`, `data` (JSON)

## 🔌 API Endpoints

### Auth
- `POST /api/auth/sync` - Sincroniza usuário
- `GET /api/auth/me` - Dados do usuário

### Periods
- `GET /api/periods` - Lista períodos
- `POST /api/periods` - Cria período
- `GET /api/periods/:id` - Detalhes do período
- `DELETE /api/periods/:id` - Remove período

### Entries
- `GET /api/entries` - Lista entradas
- `POST /api/entries` - Cria entrada
- `GET /api/entries/today` - Entrada de hoje

### AI
- `POST /api/ai/process-entry/:id` - Processa entrada
- `POST /api/ai/process-pending` - Processa pendentes
- `POST /api/ai/preview` - Pré-visualização

### Metrics
- `GET /api/metrics/dashboard` - Dashboard
- `GET /api/metrics/period/:id` - Métricas do período

### Analysis
- `GET /api/analysis/period/:id` - Análises
- `POST /api/analysis/period/:id/final` - Gera relatório final

## 🎨 Telas do Frontend

1. **Login** - Autenticação com Clerk
2. **Dashboard** - Visão geral com métricas
3. **Novo Registro** - Entrada rápida de atividades
4. **Timeline** - Visualização cronológica
5. **Análises** - Insights e métricas detalhadas
6. **Relatório Final** - Documento completo gerado pela IA

## 🧪 Testes

```bash
# Backend
cd backend
pytest

# Frontend
cd frontend
npm test
```

## 🚢 Deploy

### Backend (Railway/Render/Heroku)

1. Configure as variáveis de ambiente
2. Use `gunicorn app:app` como comando de start
3. Configure PostgreSQL como banco de dados

### Frontend (Vercel/Netlify)

1. Configure `VITE_API_URL` apontando para o backend
2. Build: `npm run build`
3. Deploy da pasta `dist/`

## 📝 Roadmap

- [x] Backend Flask com SQLAlchemy
- [x] Frontend React com Tailwind
- [x] Integração Clerk
- [x] Processamento de IA (mock + real)
- [x] Métricas e análises
- [x] Relatório final
- [ ] Exportação PDF
- [ ] Filtros avançados
- [ ] Busca full-text
- [ ] Notificações

## 📄 Licença

MIT

---

Desenvolvido com ❤️ para ajudar profissionais a documentarem suas conquistas.
