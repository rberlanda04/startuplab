# Estufa

Sistema de gestão de turmas de Laboratório de Ideias na metodologia Startup Thinking Lab,
com uma camada de RPG por cima do progresso real (guilda, nível, XP, conquistas, mapa da jornada).

## Rodando localmente

```bash
npm install
npm run dev
```

## Passos manuais no console do Firebase (projeto `estufa-184ab`)

Estes dois passos só existem no [console do Firebase](https://console.firebase.google.com/project/estufa-184ab) e precisam ser feitos uma vez, por quem tem acesso ao projeto:

1. **Authentication → Sign-in method** — ative os provedores:
   - **E-mail/senha** (login do professor)
   - **Anônimo** (entrada do aluno sem senha)
2. **Firestore Database** — crie o banco (modo produção) se ainda não existir, na região mais próxima da turma.

O projeto não usa Firebase Storage — arquivos pequenos (como o retrato PNG da guilda) vivem
direto no Firestore, então não há um terceiro passo de ativação.

## Publicando as regras de segurança

As regras já estão escritas em `firestore.rules`. Para publicá-las (via [Firebase CLI](https://firebase.google.com/docs/cli)):

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules,firestore:indexes
```

Sem esse `deploy`, o Firestore roda no modo padrão (nega tudo) e o app não consegue ler nem escrever nada.

## Estrutura

- `src/data/` — as 12 etapas e os 18 ODS (conteúdo fixo, não vive no banco).
- `src/lib/gamification.js` — cálculo de XP, nível e conquistas a partir do progresso real.
- `src/lib/timeline.js` — datas reais de calendário para a linha do tempo do semestre.
- `src/context/AuthContext.jsx` — sessão atual e papel (professor/aluno).
- `src/hooks/useFirestore.js` — assinatura em tempo real de documentos e queries.
- `src/pages/` — uma tela por rota (ver `src/App.jsx` para o mapa completo).

## O que já está implementado (MVP + parte do V2)

Login do professor, criação de turma com código aleatório e link de convite, entrada do aluno
por código, formação de equipe, quadro das 12 etapas com checklist e feedback em thread,
matriz do professor (equipes × etapas) com KPIs e navegação direta, linha do tempo do semestre
com datas reais e alerta de atraso, diário de bordo semanal, edição de turma, e a camada de
RPG (guilda, nível, XP, conquistas, mapa da jornada em pixel art, retrato customizável).

## O que ainda não está implementado

Central de ODS com indicadores oficiais (IBGE/ODS Brasil), construtor de banner e de pitch
deck, quadro colaborativo, mentor de IA por equipe, rubrica de avaliação por critério,
automações leves de prazo, e qualquer geração de imagem por IA (exigiria configurar uma
chave de API com segurança num backend, o que não existe neste projeto ainda).
