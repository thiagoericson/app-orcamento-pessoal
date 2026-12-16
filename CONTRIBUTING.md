# Guia de Contribuição

## Fluxo de Desenvolvimento

1. Crie ou atualize suas variáveis locais a partir de `.env.example` (nunca versione arquivos `.env*`).
2. Antes de abrir PR ou enviar commits para `main`, valide o projeto localmente:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Padrão de Commits

Utilize mensagens no padrão Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`) e inclua o trailer de coautoria ao final da mensagem:

```text
Co-Authored-By: Google Antigravity <noreply@google.com>
```
