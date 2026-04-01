# Configuração do Clerk - Guia Simplificado

## O que você precisa

O Clerk fornece **apenas uma chave para o frontend**:
- `VITE_CLERK_PUBLISHABLE_KEY` (começa com `pk_test_` ou `pk_live_`)

## Configuração por Ambiente

### 1. Desenvolvimento Local (Recomendado para começar)

**Backend `.env`:**
```env
FLASK_ENV=development
DATABASE_URL=sqlite:///brag_document.db

# Apenas isso! O resto é opcional em dev
CLERK_BYPASS_AUTH=true

AI_PROVIDER=mock
```

**Frontend `.env`:**
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_URL=http://localhost:5000/api
```

> **Nota:** Com `CLERK_BYPASS_AUTH=true`, o backend aceita qualquer token do Clerk sem validação rigorosa. Perfeito para desenvolvimento!

---

### 2. Produção (Quando for deployar)

Para produção, você precisa das URLs do Clerk no backend:

**Backend `.env`:**
```env
FLASK_ENV=production
DATABASE_URL=postgresql://...

# Clerk - DESATIVE o bypass
CLERK_BYPASS_AUTH=false

# Pegue essas URLs no Dashboard do Clerk:
# Configure > API Keys > Advanced
CLERK_ISSUER_URL=https://seu-dominio.clerk.accounts.dev
CLERK_JWKS_URL=https://seu-dominio.clerk.accounts.dev/.well-known/jwks.json

AI_PROVIDER=openai
AI_API_KEY=sk-...
```

**Frontend `.env`:**
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
VITE_API_URL=https://sua-api.com/api
```

---

## Onde encontrar as URLs do Clerk

1. Acesse https://dashboard.clerk.com
2. Selecione sua aplicação
3. Vá em **Configure** (lateral esquerda)
4. Clique em **API Keys**
5. Role até **Advanced**
6. Você verá:
   - **Issuer URL**: `https://[seu-dominio].clerk.accounts.dev`
   - **JWKS URL**: `https://[seu-dominio].clerk.accounts.dev/.well-known/jwks.json`

---

## Resumo das Variáveis

| Variável | Onde | Obrigatório | Quando |
|----------|------|-------------|--------|
| `VITE_CLERK_PUBLISHABLE_KEY` | Frontend | ✅ Sempre | Sempre |
| `CLERK_BYPASS_AUTH` | Backend | ✅ Sim | Dev: `true`, Prod: `false` |
| `CLERK_ISSUER_URL` | Backend | ❌ Não | Apenas produção |
| `CLERK_JWKS_URL` | Backend | ❌ Não | Apenas produção |

---

## Teste Rápido

1. Configure apenas o `VITE_CLERK_PUBLISHABLE_KEY` no frontend
2. Configure `CLERK_BYPASS_AUTH=true` no backend
3. Rode ambos
4. Faça login no Clerk pelo frontend
5. O backend vai aceitar o token automaticamente

Se tiver problemas, verifique o console do navegador e do backend para ver se o token está sendo enviado corretamente.
