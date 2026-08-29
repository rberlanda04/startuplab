# Estufa

Sistema de gestão de turmas de Laboratório de Ideias na metodologia Startup Thinking Lab.

## Rodando localmente

```bash
npm install
npm run dev
```

## Passos manuais no console do Firebase (projeto `estufa-184ab`)

Estes três passos só existem no [console do Firebase](https://console.firebase.google.com/project/estufa-184ab) e precisam ser feitos uma vez, por quem tem acesso ao projeto:

1. **Authentication → Sign-in method** — ative os provedores:
   - **E-mail/senha** (login do professor)
   - **Anônimo** (entrada do aluno sem senha)
2. **Firestore Database** — crie o banco (modo produção) se ainda não existir, na região mais próxima da turma.
3. **Storage** — crie o bucket padrão (usado nas próximas fases, para upload de arquivos das entregas).

## Publicando as regras de segurança

As regras já estão escritas em `firestore.rules` e `storage.rules`. Para publicá-las (via [Firebase CLI](https://firebase.google.com/docs/cli)):

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules,firestore:indexes,storage
```

Sem esse `deploy`, o Firestore roda no modo padrão (nega tudo) e o app não consegue ler nem escrever nada.

## Estrutura

- `src/data/` — as 12 etapas e os 18 ODS (conteúdo fixo, não vive no banco).
- `src/context/AuthContext.jsx` — sessão atual e papel (professor/aluno).
- `src/hooks/useFirestore.js` — assinatura em tempo real de documentos e queries.
- `src/pages/` — uma tela por rota (ver `src/App.jsx` para o mapa completo).

## O que já está implementado (MVP)

Login do professor, criação de turma com código aleatório, entrada do aluno por código,
formação de equipe, quadro das 12 etapas, entrega com checklist e link, matriz do professor
(equipes × etapas), feedback em thread, nota por entrega e diário de bordo semanal.

## O que ainda não está implementado (V2/V3 do plano)

Central de ODS com indicadores oficiais (IBGE/ODS Brasil), construtor de banner e de pitch
deck, quadro colaborativo, mentor de IA por equipe, upload de arquivo para o Storage (hoje
a entrega aceita link), linha do tempo do semestre e automações de prazo.
