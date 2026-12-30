# Contos Marcantes — Projeto de Dificuldade, Estratégia & IA dos Obstáculos

**Status:** Base implementada em `main` (`src/core/difficulty.ts` + seletor de 4 níveis + IA tática + obstáculos inteligentes)  
**Padrão ao abrir o jogo:** **⭐ Normal** (equilibrado para crianças de 5 a 8 anos)  
**Arquitetura:** 100% em `src/core/` (TypeScript puro, sem imports de `three`), transformando qualquer `LevelDef` de forma imutável sem duplicar as 11 fases.

---

## 1. Os 4 Níveis de Dificuldade

| Parâmetro | 🌱 Fácil *(Explorador)* | ⭐ Normal *(Padrão)* | 🔥 Desafiador *(Estrategista)* | 👑 Mestre *(Sombra)* |
|---|---|---|---|---|
| **ID interno** | `easy` | `normal` | `hard` | `master` |
| **Medalha no Diário** | 🥉 Bronze | 🥈 Prata | 🥇 Ouro | 💎 Diamante |
| **Velocidade inimigos** | `0.80×` | `1.00×` | `1.16×` | `1.28×` |
| **Alcance de visão** | `0.82×` | `1.00×` | `1.14×` | `1.25×` |
| **Abertura do cone** | `0.88×` | `1.00×` | `1.08×` | `1.16×` |
| **Velocidade de alerta (`alertRate`)** | `0.70×` | `1.00×` | `1.35×` | `1.65×` |
| **Audição inimiga** | `0.82×` | `1.00×` | `1.18×` | `1.32×` |
| **Ruído de passos / armadilhas** | `0.75×` | `1.00×` | `1.20×` | `1.38×` |
| **Gasto de fôlego ao correr** | `0.75×` | `1.00×` | `1.18×` | `1.35×` |
| **Tempo de espera na investigação** | `0.80×` | `1.00×` | `1.25×` | `1.50×` |
| **Memória de perseguição** | `0.70×` | `1.00×` | `1.35×` | `1.70×` |
| **Itens de distração (pedras/ossos/latas)** | 100% | 100% | ~80% *(mín. 2)* | ~60% *(mín. 2)* |
| **Eco metálico em latões/caçambas** | `19,5m` | `19,5m` | `23,0m` | `26,0m` |
| **Bônus de visão sob poste aceso** | `0%` | `0%` | `+20%` | `+35%` |
| **Alarme de carro ao correr perto** | Desligado | Desligado | Ligado (`14m`) | Ligado (`18m`) |
| **Comunicação entre patrulhas (`rádio`)** | Desligada | Desligada | Ligada (`12m`) | Ligada (`17m`) |
| **Olhar por cima do ombro na ronda** | Não | Não | Ocasional | Frequente |
| **Contorno de cobertura na investigação** | Não | Não | Não | Sim *(flanqueia!)* |

> **Princípio educativo:** Mesmo no modo **👑 Mestre**, o jogo continua 100% lúdico, sem violência e vencível com estratégia — nunca exige reflexos injustos.

---

## 2. Inteligência dos Obstáculos (Cenário Vivo)

1. **Carros e furgões com alarme de proximidade (`hard` / `master`):**
   - Passar **correndo** perto demais de um `car` ou `van` dispara o alarme (`BI-BI!`), mostrando a palavra educativa **`ALARME`** e atraindo inimigos próximos.
   - Passar em **`SI-LÊN-CIO`** ou **agachado** evita totalmente o alarme.
   - *Estratégia avançada:* no modo Mestre, você pode acionar um alarme longe da saída de propósito para esvaziar o corredor principal!
2. **Postes iluminados vs. sombra (`hard` / `master`):**
   - Ficar exposto embaixo de um poste aceso (sem estar agachado atrás de cobertura) aumenta o alcance em que os inimigos te enxergam (`+20%` no Desafiador, `+35%` no Mestre).
   - Postes que piscam viram janelas de oportunidade: espere a luz enfraquecer para atravessar.
3. **Latões e caçambas metálicas (eco encadeado):**
   - Arremessar pedra perto de metal gera `BLAM!` amplificado (`23m` / `26m`), puxando mais de um inimigo para fora do caminho ao mesmo tempo.
4. **Armadilhas de chão (folhas, poças, latas, gosma):**
   - O raio sonoro escala com a dificuldade; pular continua evitando todas, e `SI-LÊN-CIO` evita as silenciosas.
5. **Esconderijos e contorno de cobertura (`master`):**
   - Quando um inimigo chega ao local investigado perto de carros/muros e ainda está desconfiado, ele faz um pequeno deslocamento lateral (`±2.1m`) para espiar atrás da cobertura — incentivando a criança a **girar ao redor do obstáculo**.

---

## 3. Inteligência Tática dos Inimigos

1. **Comunicação em grupo (alerta em cadeia):**
   - Quando um inimigo entra em perseguição ou alerta alto (`>= 0.78`), ele avisa o colega mais próximo dentro de `radioAlertRadius` (`12m` no Desafiador, `17m` no Mestre), que vai investigar sua última posição vista.
2. **Olhar por cima do ombro (`lookBackChance`):**
   - Em pontos de parada da ronda, o inimigo pode girar ~180° rapidamente para checar suas costas — quebrando o hábito de só correr colado atrás dele.
3. **Memória estendida:**
   - No *Desafiador* e *Mestre*, perder linha de visão exige manter a calma por mais tempo atrás da cobertura antes que o inimigo desista e volte à ronda.

---

## 4. Plano Estratégico por Fase (Fases 1 a 11)

| Fase | Antagonista | Estratégia Base (Normal) | Evolução em Desafiador / Mestre |
|---|---|---|---|
| **1** | Os Ladrões da Rua | Esconder atrás de carros/muros e jogar pedra | Alarme de carro ao correr, eco metálico maior, ladrões se chamam por rádio e checam atrás do carro no Mestre |
| **2** | O Cachorro Louco | Andar em silêncio, pular folhas/poças e jogar osso/graveto | Menos ossos disponíveis, faro/audição maiores, perseguição mais persistente |
| **3** | Os Sequestradores | Calçada + van com faróis + imitar sirene no eco | Carros com alarme perto da rua, comunicação entre sequestradores a pé e olhar para trás |
| **4** | O Lobo Mau | Despistar na ponte com assobio/sino | Lobo ouve passos de mais longe e persegue por mais tempo fora da ponte |
| **5** | O Rato Gigante | Túnel escuro + imitar gato (`MIAU!`) | Eco mais sensível nas latas e ronda mais rápida nos desvios |
| **6** | O Monstro do Saco | Virar estátua quando a orelha acender | Escuta mais ampla e contorno de caixas no Mestre se houver movimento |
| **7** | O Chupa-Cabra | Atrair longe do poste e acender luz forte | Exposição ampliada sob postes acesos; coordenação exata de distração + interruptor |
| **8** | O Aliciador do Galpão | Dizer NÃO aos doces e passar por baixo das lonas | Vigília mais rápida ao redor das lonas e menos margem para correr perto |
| **9** | A Bolha Devoradora | Atrair a bolha com som até a água gelada | Gosma desacelera com maior impacto se errar o pulo; bolha mais alerta a ruídos |
| **10** | O Feiticeiro das Sombras | Apagar as 3 velas distraindo os corvos | Corvos chamam o Feiticeiro mais rápido; investigação lateral atrás das estátuas no Mestre |
| **11** | O ET do Disco Voador | Combinar abrigos + todas as 8 habilidades + sirene | Sonda/OVNI com varredura ampliada, alarme/luzes mais exigentes e ritmo final emocionante |

---

## 5. Evolução Futura (Roadmap Opcional)
- Desafios extras de estrela (ex.: *"Passar sem ser visto nenhuma vez"* ou *"Usar só 1 pedra"*).
- Obstáculos móveis programados (ex.: cancela que abre/fecha, carro estacionado piscando o farol).
- Vozes neurais 100% unificadas no **Gemini 3.8 TTS** (109/109 clipes na branch do PR 3) — ou avaliação futura de TTS local em GPU (`Kokoro-82M` / `Qwen3-TTS` na RTX 3060).
- Substituição progressiva dos blocos greyboxing por modelos `.glb` feitos no Blender em `src/render/modelFactory.ts`.

---

## 6. Nota sobre Vozes Locais (RTX 3060 Laptop — 6 GB VRAM)
| Modelo Local | VRAM | `pt-BR` | Qualidade vs. Gemini 3.8 | Uso Comercial |
|---|---|---|---|---|
| **Kokoro-82M** | ~0,5 GB | Nativo (`pf_dora`, `pm_alex`, `pm_santa`) | Muito limpo e rápido, porém menos expressivo que Gemini 3.8 | Apache 2.0 (livre) |
| **Qwen3-TTS (0.6B / 1.7B)** | ~3–6 GB | Suporta português *(melhor testar sotaque BR)* | Ótima expressividade e direção por texto | Apache 2.0 (livre) |
| **Chatterbox Multilingual** | ~3–4 GB | Suporta `pt-BR` + clonagem 5s | Boa emoção, mais pesado | MIT (livre) |
| **Coqui XTTS-v2** | ~2 GB | Muito bom em `pt-BR` + clonagem | Bom, mas sotaque varia | **Não comercial** (CPML) |

**Recomendação:** Para manter o padrão de dublagem infantil emocional já alcançado nas 68 falas prontas do **Gemini 3.8**, vale fechar os **41 faltantes + 27 regravações** amanhã após as **05:00 BRT** (~8 chamadas gratuitas). Se quiser gerar vozes ilimitadas no notebook depois (ex.: para novas histórias ou falas dinâmicas), **Kokoro-82M** (ultra-rápido e Apache 2.0) e **Qwen3-TTS 1.7B** são as melhores opções para a sua RTX 3060.
