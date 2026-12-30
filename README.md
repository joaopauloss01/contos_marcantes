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

## Aplicativo no Celular (PWA)

O jogo pode ser instalado pelo navegador, sem loja, e funciona sem internet depois da primeira abertura. O botão **Instalar no celular** da tela inicial instala ou mostra os passos para Android e iPhone.

- `public/manifest.webmanifest` e `public/icons/` definem nome, ícone e tela cheia.
- O build gera `dist/sw.js` (`scripts/pwa-plugin.mjs` + `scripts/sw-template.js`) com um hash por arquivo. Trocar um MP3 mantendo o nome já basta para o celular baixar a versão nova.
- Uma versão nova é baixada em segundo plano e aparece na abertura seguinte do aplicativo.

## Roadmap de Desenvolvimento

- [x] **Etapa 1:** Definição completa do enredo, personagens, sistema educativo, câmera e roteiro das 11 fases *(aprovada)*.
- [x] **Etapa 2:** Base em **Three.js + TypeScript + Vite** (*greyboxing*), câmera aérea estilo *Resident Evil*, HUD silábico, suporte a MP3s reais, **Prólogo** e **Fase 1 (Os Ladrões da Rua)** com pathfinding A* e stealth honesto.
- [x] **Etapa 3 (em andamento):** **Fase 2 (O Cachorro Louco)** com armadilhas sonoras (folhas secas e poças), cercas baixas/tronco puláveis, ossos/gravetos, IA caçadora, **Diário multi-página** e **Joystick Analógico 360° multitouch para celular**.
- [x] **Fase 3 (Os Sequestradores)** e **Fase 4 (O Lobo Mau)**, com as habilidades *Assobiar* (`V`), *Imitar* (`G`) e *Bater* (`X`).
- [x] **Fases 5 a 11** e **Epílogo na Delegacia** (`src/ui/epilogue.ts`). O efeito de *Assobiar*, *Imitar* e *Bater* fica nos dados de cada fase (`SkillEffect` em `src/core/types.ts`).
- [x] **68 de 109 áudios**, com o Prólogo, as Fases 1 e 2 e o Epílogo completos.
- [ ] **Falta:** gravar 6 falas das Fases 6 a 9 e 35 palavras ([lista](docs/04_lista_audios_e_prompt_tts.md)) e testar a dificuldade com crianças.
- [ ] **Etapa 4:** Modelos 3D opcionais no Blender (`.glb`), vozes MP3 naturais e polimento visual.
