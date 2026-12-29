# Contos Marcantes — Lista de Áudios e Prompt para Gerar Vozes Reais (GPT / TTS)

Para substituir a voz robótica do navegador por **vozes naturais e carinhosas em Português do Brasil**, você pode gerar os arquivos `.mp3` listados abaixo (por exemplo, no ChatGPT / ElevenLabs / OpenAI TTS) e colocá-los na pasta **`public/audio/pt-br/`** do repositório (ou enviar para a pasta `contos_marcantes/` no Google Drive que eu organizo aqui!).

> **Como funciona no jogo:** Enquanto os `.mp3` não forem adicionados, o jogo fica silencioso na narração automática (mantendo apenas os textos visuais e os efeitos sonoros agradáveis). Assim que você adicionar os arquivos em `public/audio/pt-br/` e atualizarmos o `manifest.json`, o jogo toca as vozes reais automaticamente!

---

## 1. Prompt Pronto para Copiar e Colar no GPT

```text
Você é um diretor de dublagem infantil brasileira. Gere arquivos de áudio .mp3 (ou um .zip com todos eles nomeados exatamente como na lista abaixo) em Português do Brasil (pt-BR), com voz calorosa, expressiva e natural — zero tom robótico — adequada para crianças de 5 a 8 anos em fase de alfabetização.

Regras:
- Ritmo calmo e dicção bem clara.
- Para as falas de "Palavra", pronuncie a palavra isolada com clareza, como uma professora carinhosa ensinando a ler.
- Para as falas de "Narrador", use tom de contador de histórias gentil e encorajador.
- Para "Léo/Lia", use tom infantil curioso/corajoso (pode sussurrar levemente na frase da Fase 1).
- Para "Pais", use tom alegre e carinhoso de fim de tarde em família.
- Nomeie cada arquivo exatamente com o campo "Arquivo" abaixo e salve em uma pasta chamada `pt-br`.

Lista de áudios:
1. prologue_intro.mp3 | Pais | "Vamos brincar de esconde-esconde! Dê a volta e entre atrás dos arbustos!"
2. prologue_hide.mp3 | Léo/Lia | "Achou!... Ué? Mamãe? Papai? Cadê todo mundo? Já ficou de noite!"
3. prologue_beacon.mp3 | Narrador | "Não tenha medo! Lembre do que seus pais falaram: siga a luz azul girando da Delegacia de Polícia!"
4. phase01_intro.mp3 | Léo/Lia | "Ih, são ladrões na rua! Preciso ficar atrás dos carros e jogar uma pedra bem longe para despistar as lanternas!"
5. phase01_pickup_stone.mp3 | Narrador | "Boa! Você pegou uma pedra! Clique onde quer jogar para fazer barulho longe dos ladrões."
6. phase01_caught.mp3 | Narrador | "Opa! A lanterna te viu! Lembre de ficar atrás de um carro, muro ou arbusto. Vamos tentar de novo com calma!"
7. phase01_victory.mp3 | Narrador | "Muito bem! Você despistou os ladrões da rua e ganhou uma figurinha no Diário de Coragem!"
8. word_pai.mp3 | Palavra | "Pai."
9. word_mae.mp3 | Palavra | "Mãe."
10. word_aqui.mp3 | Palavra | "Aqui."
11. word_medo.mp3 | Palavra | "Medo."
12. word_pedra.mp3 | Palavra | "Pedra."
13. word_luz.mp3 | Palavra | "Luz."
14. word_carro.mp3 | Palavra | "Carro."
15. word_caixa.mp3 | Palavra | "Caixa."
16. word_pare.mp3 | Palavra | "Pare."
17. word_saida.mp3 | Palavra | "Saída."
18. word_policia.mp3 | Palavra | "Polícia."
19. word_abaixar.mp3 | Palavra | "Abaixar."
20. word_jogar.mp3 | Palavra | "Jogar."
21. word_correr.mp3 | Palavra | "Correr."
22. word_pular.mp3 | Palavra | "Pular."
23. word_silencio.mp3 | Palavra | "Silêncio."
24. word_latao.mp3 | Palavra | "Latão."
25. word_lixeira.mp3 | Palavra | "Lixeira."
26. word_muro.mp3 | Palavra | "Muro."
27. word_arvore.mp3 | Palavra | "Árvore."
28. word_arbusto.mp3 | Palavra | "Arbusto."
29. word_escondido.mp3 | Palavra | "Escondido!"
```

---

## 2. Tabela Completa (Referência Rápida)

| # | Arquivo | Personagem / Tipo | Tom sugerido | Texto exato |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `prologue_intro.mp3` | Pais | Alegre e carinhoso | Vamos brincar de esconde-esconde! Dê a volta e entre atrás dos arbustos! |
| 2 | `prologue_hide.mp3` | Léo/Lia | Surpresa e leve medinho | Achou!... Ué? Mamãe? Papai? Cadê todo mundo? Já ficou de noite! |
| 3 | `prologue_beacon.mp3` | Narrador | Calmo e encorajador | Não tenha medo! Lembre do que seus pais falaram: siga a luz azul girando da Delegacia de Polícia! |
| 4 | `phase01_intro.mp3` | Léo/Lia | Baixinho, alerta | Ih, são ladrões na rua! Preciso ficar atrás dos carros e jogar uma pedra bem longe para despistar as lanternas! |
| 5 | `phase01_pickup_stone.mp3` | Narrador | Simpático e claro | Boa! Você pegou uma pedra! Clique onde quer jogar para fazer barulho longe dos ladrões. |
| 6 | `phase01_caught.mp3` | Narrador | Leve e gentil | Opa! A lanterna te viu! Lembre de ficar atrás de um carro, muro ou arbusto. Vamos tentar de novo com calma! |
| 7 | `phase01_victory.mp3` | Narrador | Vibrante e orgulhoso | Muito bem! Você despistou os ladrões da rua e ganhou uma figurinha no Diário de Coragem! |
| 8–29 | `word_*.mp3` | Palavra | Clara e pausada | `Pai`, `Mãe`, `Aqui`, `Medo`, `Pedra`, `Luz`, `Carro`, `Caixa`, `Pare`, `Saída`, `Polícia`, `Abaixar`, `Jogar`, `Correr`, `Pular`, `Silêncio`, `Latão`, `Lixeira`, `Muro`, `Árvore`, `Arbusto`, `Escondido!` |

---

## 3. Onde Colocar os Arquivos
1. **No repositório:** copie os `.mp3` para `public/audio/pt-br/` e adicione os nomes em `public/audio/pt-br/manifest.json`:
   ```json
   {
     "available": ["prologue_intro.mp3", "phase01_intro.mp3", "word_pedra.mp3"]
   }
   ```
2. **Ou no Google Drive:** suba uma pasta `audio_pt_br` dentro de `contos_marcantes/` e me avise aqui no chat que eu baixo, coloco no repositório, atualizo o `manifest.json` e publico no Cloudflare!

---

## 4. Áudios Novos das Fases 3 e 4

Use o mesmo prompt da seção 1, trocando a lista por esta:

```text
30. phase03_intro.mp3 | Léo/Lia | "Melhor não ficar no meio da rua! Esses estranhos não parecem confiáveis!"
31. phase03_caught.mp3 | Narrador | "Opa! Os estranhos te viram! Fique na calçada e abaixe atrás de um carro. Vamos tentar de novo com calma!"
32. phase03_victory.mp3 | Narrador | "Muito bem! Você ficou longe dos estranhos e ganhou uma figurinha no Diário de Coragem!"
33. phase04_intro.mp3 | Léo/Lia | "Auuu! É o Lobo Mau, bem em frente à ponte! Preciso pensar no caminho mais esperto!"
34. phase04_caught.mp3 | Narrador | "Opa! O Lobo te achou! Primeiro chame o Lobo para longe da ponte. Vamos tentar de novo com calma!"
35. phase04_victory.mp3 | Narrador | "Muito bem! Você enganou o Lobo Mau e ganhou uma figurinha no Diário de Coragem!"
36. word_rua.mp3 | Palavra | "Rua."
37. word_ajuda.mp3 | Palavra | "Ajuda."
38. word_eco.mp3 | Palavra | "Eco."
39. word_sirene.mp3 | Palavra | "Sirene."
40. word_alarme.mp3 | Palavra | "Alarme."
41. word_imitar.mp3 | Palavra | "Imitar."
42. word_bater.mp3 | Palavra | "Bater."
43. word_assobiar.mp3 | Palavra | "Assobiar."
44. word_lobo.mp3 | Palavra | "Lobo."
45. word_mato.mp3 | Palavra | "Mato."
46. word_ponte.mp3 | Palavra | "Ponte."
47. word_sino.mp3 | Palavra | "Sino."
48. word_tronco.mp3 | Palavra | "Tronco."
```
