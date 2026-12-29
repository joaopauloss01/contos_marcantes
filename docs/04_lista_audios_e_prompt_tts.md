# Contos Marcantes — Lista de Áudios e Prompt para Gerar Vozes Reais (GPT / TTS)

Para substituir a voz robótica do navegador por **vozes naturais e carinhosas em Português do Brasil**, gere os arquivos `.mp3` listados abaixo e coloque-os em **`public/audio/pt-br/`** (ou envie para a pasta `contos_marcantes/` no Google Drive que eu integro e publico no Cloudflare!).

> **Como funciona no jogo:** Enquanto os `.mp3` não forem adicionados, a narração automática fica silenciosa (sem voz robótica e sem erros `404`). Assim que você adicionar os arquivos em `public/audio/pt-br/` e atualizarmos o `manifest.json`, o jogo toca as vozes reais automaticamente!

---

## 1. Prompt Pronto para Copiar e Colar no GPT (Prólogo + Fase 1 + Fase 2)

```text
Você é um diretor de dublagem infantil brasileira. Gere arquivos de áudio .mp3 (ou um .zip com todos eles nomeados exatamente como na lista abaixo) em Português do Brasil (pt-BR), com voz calorosa, expressiva e natural — zero tom robótico — adequada para crianças de 5 a 8 anos em fase de alfabetização.

Regras:
- Ritmo calmo e dicção bem clara.
- Para as falas de "Palavra", pronuncie a palavra isolada com clareza, como uma professora carinhosa ensinando a ler.
- Para "Narrador", use tom de contador de histórias gentil e encorajador.
- Para "Léo/Lia", use tom infantil curioso/corajoso.
- Para "Pais", use tom alegre e carinhoso de fim de tarde em família.
- Nomeie cada arquivo exatamente como na lista e salve na pasta `pt-br`.

Lista completa (42 áudios — Prólogo, Fase 1 e Fase 2):
1. prologue_intro.mp3 | Pais | "Vamos brincar de esconde-esconde! Dê a volta e entre atrás dos arbustos!"
2. prologue_hide.mp3 | Léo/Lia | "Achou!... Ué? Mamãe? Papai? Cadê todo mundo? Já ficou de noite!"
3. prologue_beacon.mp3 | Narrador | "Não tenha medo! Lembre do que seus pais falaram: siga a luz azul girando da Delegacia de Polícia!"
4. phase01_intro.mp3 | Léo/Lia | "Ih, são ladrões na rua! Preciso ficar atrás dos carros e jogar uma pedra bem longe para despistar as lanternas!"
5. phase01_pickup_stone.mp3 | Narrador | "Boa! Você pegou uma pedra! Clique onde quer jogar para fazer barulho longe dos ladrões."
6. phase01_caught.mp3 | Narrador | "Opa! A lanterna te viu! Lembre de ficar atrás de um carro, muro ou arbusto. Vamos tentar de novo com calma!"
7. phase01_victory.mp3 | Narrador | "Muito bem! Você despistou os ladrões da rua e ganhou uma figurinha no Diário de Coragem!"
8. phase02_intro.mp3 | Léo/Lia | "Um cachorro bravo! Melhor andar em silêncio, pular as folhas secas e jogar um osso para longe!"
9. phase02_pickup_bone.mp3 | Narrador | "Isso! Você pegou um osso! Jogue longe da saída para distrair o cachorro."
10. phase02_pickup_stick.mp3 | Narrador | "Boa! Um graveto! Jogue para o outro lado para o cachorro ir buscar."
11. phase02_caught.mp3 | Narrador | "Opa! O cachorro te ouviu! Mantenha a calma, ande em silêncio e pule as folhas secas e a cerca!"
12. phase02_victory.mp3 | Narrador | "Mandou muito bem! Você manteve a calma, despistou o cachorro bravo e ganhou a página dois do Diário de Coragem!"
13. word_pai.mp3 | Palavra | "Pai."
14. word_mae.mp3 | Palavra | "Mãe."
15. word_aqui.mp3 | Palavra | "Aqui."
16. word_medo.mp3 | Palavra | "Medo."
17. word_pedra.mp3 | Palavra | "Pedra."
18. word_luz.mp3 | Palavra | "Luz."
19. word_carro.mp3 | Palavra | "Carro."
20. word_caixa.mp3 | Palavra | "Caixa."
21. word_pare.mp3 | Palavra | "Pare."
22. word_saida.mp3 | Palavra | "Saída."
23. word_policia.mp3 | Palavra | "Polícia."
24. word_abaixar.mp3 | Palavra | "Abaixar."
25. word_jogar.mp3 | Palavra | "Jogar."
26. word_correr.mp3 | Palavra | "Correr."
27. word_pular.mp3 | Palavra | "Pular."
28. word_silencio.mp3 | Palavra | "Silêncio."
29. word_latao.mp3 | Palavra | "Latão."
30. word_lixeira.mp3 | Palavra | "Lixeira."
31. word_muro.mp3 | Palavra | "Muro."
32. word_arvore.mp3 | Palavra | "Árvore."
33. word_arbusto.mp3 | Palavra | "Arbusto."
34. word_escondido.mp3 | Palavra | "Escondido!"
35. word_cao.mp3 | Palavra | "Cão."
36. word_chao.mp3 | Palavra | "Chão."
37. word_calma.mp3 | Palavra | "Calma."
38. word_osso.mp3 | Palavra | "Osso."
39. word_graveto.mp3 | Palavra | "Graveto."
40. word_folhas.mp3 | Palavra | "Folhas."
41. word_poca.mp3 | Palavra | "Poça."
42. word_cerca.mp3 | Palavra | "Cerca."
```

---

## 2. Onde Colocar os Arquivos
1. **No repositório:** copie os `.mp3` para `public/audio/pt-br/` e adicione os nomes em `public/audio/pt-br/manifest.json`.
2. **Ou no Google Drive:** suba uma pasta `audio_pt_br` dentro de `contos_marcantes/` e me avise aqui no chat que eu baixo, integro no repositório, atualizo o `manifest.json` e publico no Cloudflare!

---

## 3. Áudios Novos das Fases 3 e 4

Use o mesmo prompt da seção 1, trocando a lista por esta:

```text
43. phase03_intro.mp3 | Léo/Lia | "Melhor não ficar no meio da rua! Esses estranhos não parecem confiáveis!"
44. phase03_caught.mp3 | Narrador | "Opa! Os estranhos te viram! Fique na calçada e abaixe atrás de um carro. Vamos tentar de novo com calma!"
45. phase03_victory.mp3 | Narrador | "Muito bem! Você ficou longe dos estranhos e ganhou uma figurinha no Diário de Coragem!"
46. phase04_intro.mp3 | Léo/Lia | "Auuu! É o Lobo Mau, bem em frente à ponte! Preciso pensar no caminho mais esperto!"
47. phase04_caught.mp3 | Narrador | "Opa! O Lobo te achou! Primeiro chame o Lobo para longe da ponte. Vamos tentar de novo com calma!"
48. phase04_victory.mp3 | Narrador | "Muito bem! Você enganou o Lobo Mau e ganhou uma figurinha no Diário de Coragem!"
49. word_rua.mp3 | Palavra | "Rua."
50. word_ajuda.mp3 | Palavra | "Ajuda."
51. word_eco.mp3 | Palavra | "Eco."
52. word_sirene.mp3 | Palavra | "Sirene."
53. word_alarme.mp3 | Palavra | "Alarme."
54. word_imitar.mp3 | Palavra | "Imitar."
55. word_bater.mp3 | Palavra | "Bater."
56. word_assobiar.mp3 | Palavra | "Assobiar."
57. word_lobo.mp3 | Palavra | "Lobo."
58. word_mato.mp3 | Palavra | "Mato."
59. word_ponte.mp3 | Palavra | "Ponte."
60. word_sino.mp3 | Palavra | "Sino."
61. word_tronco.mp3 | Palavra | "Tronco."
```
