# 0004. Progresso no localStorage, sem backend

- **Status:** Aceito
- **Data:** 28/11/2026

## Contexto

O Request Cat é um ambiente de treino. Não há conta de usuário e o site é estático, sem servidor.

## Decisão

Salvar o progresso (desafios concluídos, XP, preferências) no `localStorage` do navegador, com `try/catch` em toda leitura e escrita.

## Alternativas consideradas

- **Firebase ou Supabase:** permitiriam login e ranking, mas trazem configuração, chaves e cuidados com dados de alunos. Ficam para uma versão futura.

## Consequências

- O progresso vale só para aquele navegador e pode ser perdido ao limpar os dados do site.
- Não há login nem ranking entre alunos.
- Se o `localStorage` estiver bloqueado, o site continua funcionando, sem salvar.
