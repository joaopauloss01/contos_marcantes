# Contos Marcantes — O Caminho de Volta

Jogo visual de **suspense furtivo e educativo** feito para crianças que estão aprendendo a ler.

Ao se perder dos pais durante uma brincadeira de esconde-esconde no fim da tarde, **Léo** ou **Lia** precisa atravessar a noite usando apenas inteligência, criatividade e habilidades reais de criança (sem superpoderes) até alcançar a **luz azul giratória da Delegacia de Polícia**.

---

## Documentação do Projeto (Etapa 1 — Enredo e GDD)

- [01_visao_geral_e_enredo.md](docs/01_visao_geral_e_enredo.md) — Conceito, sinopse, adaptações cuidadosas para o público infantil, sistema educativo de alfabetização visual, câmera aérea estilo *Resident Evil* e interface.
- [02_personagens_e_habilidades.md](docs/02_personagens_e_habilidades.md) — Protagonistas (Léo/Lia), personagens de apoio, as **8 habilidades da criança** e as fichas dos **11 antagonistas**.
- [03_fases_e_roteiro.md](docs/03_fases_e_roteiro.md) — Mapa da jornada, Prólogo (tutorial), roteiro detalhado das **11 fases**, Epílogo na Delegacia e matriz de cobertura de habilidades.

## Pasta de Referência no Google Drive

Os arquivos principais de enredo e planejamento também são mantidos na pasta do projeto no Google Drive:
- [Pasta contos_marcantes/ no Google Drive](https://drive.google.com/drive/folders/1nntqnWQU-wJQvUG7lk3IhlWlhC2Vz9ln)

---

## Como Executar (Desenvolvimento Local)

```bash
npm install
npm run dev
```

Arquitetura em duas camadas:
- `src/core/` — lógica pura em TypeScript (sem `three`): tipos, alfabetização silábica + voz `pt-BR`, colisões/visão 2D no plano `(x, z)` e mapas das fases.
- `src/render/` — Three.js com *greyboxing* estilizado (modelos modulares em `modelFactory.ts` prontos para receber `.glb` do Blender no futuro).
- `src/game/` — motor de jogo (`GameEngine`), controles acessíveis, IA dos ladrões e salvamento local (`localStorage`).
- `src/ui/` — HUD educativo, tela inicial e *Diário de Coragem*.

## Deploy (Cloudflare Workers)

Publicado como **Workers Static Assets** com CI/CD automático via **Cloudflare Workers Builds** conectado à branch `main` do GitHub:
- **URL de produção:** https://contos-marcantes.unpbahia.workers.dev
- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`
- A cada `git push` em `main`, a nova versão do jogo é compilada e publicada automaticamente.

## Roadmap de Desenvolvimento

- [x] **Etapa 1:** Definição completa do enredo, personagens, sistema educativo, câmera e roteiro das 11 fases *(aprovada)*.
- [x] **Etapa 2:** Base em **Three.js + TypeScript + Vite** (*greyboxing*), câmera aérea estilo *Resident Evil*, HUD silábico com áudio `pt-BR`, **Prólogo (Praça do Esconde-Esconde)** e **Fase 1 (Os Ladrões do Beco)** + primeira página do *Diário de Coragem*.
- [ ] **Etapa 3:** Implementação fase a fase (**Fases 2 a 11** + Epílogo).
  - [x] **Fase 3 (Os Sequestradores)** e **Fase 4 (O Lobo Mau)**, com as habilidades *Assobiar* (`V`), *Imitar* (`G`) e *Bater* (`X`).
  - Para incluir uma fase nova, acrescente o id em `LevelId` (`src/core/types.ts`) e uma linha em `src/core/levels/index.ts`.
- [ ] **Etapa 4:** Modelos 3D opcionais no Blender (`.glb`), efeitos sonoros avançados e polimento visual.
