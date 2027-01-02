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

Lista completa (43 áudios — Prólogo, Fase 1 e Fase 2; substitui os antigos prologue_intro/prologue_hide pelos 3 novos abaixo):
1. prologue_stay_close.mp3 | Pais | "Fique sempre bem pertinho da gente, tá? Nada de se esconder nem se afastar aqui na praça!"
2. prologue_warn.mp3 | Pais | "Ei! Eu falei nada de esconde-esconde! Venha logo e fique bem atrás de mim!"
3. prologue_lost.mp3 | Léo/Lia | "Hihi, não me acharam... Ué? Mamãe? Papai? Eles foram embora! Eu não devia ter desobedecido... já ficou de noite!"
4. prologue_beacon.mp3 | Narrador | "Não tenha medo! Lembre do que seus pais falaram: siga a luz azul girando da Delegacia de Polícia!"
5. phase01_intro.mp3 | Léo/Lia | "Ih, são ladrões na rua! Preciso ficar atrás dos carros e jogar uma pedra bem longe para despistar as lanternas!"
6. phase01_pickup_stone.mp3 | Narrador | "Boa! Você pegou uma pedra! Clique onde quer jogar para fazer barulho longe dos ladrões."
7. phase01_caught.mp3 | Narrador | "Opa! A lanterna te viu! Lembre de ficar atrás de um carro, muro ou arbusto. Vamos tentar de novo com calma!"
8. phase01_victory.mp3 | Narrador | "Muito bem! Você despistou os ladrões da rua e ganhou uma figurinha no Diário de Coragem!"
9. phase02_intro.mp3 | Léo/Lia | "Um cachorro bravo! Melhor andar em silêncio, pular as folhas secas e jogar um osso para longe!"
10. phase02_pickup_bone.mp3 | Narrador | "Isso! Você pegou um osso! Jogue longe da saída para distrair o cachorro."
11. phase02_pickup_stick.mp3 | Narrador | "Boa! Um graveto! Jogue para o outro lado para o cachorro ir buscar."
12. phase02_caught.mp3 | Narrador | "Opa! O cachorro te ouviu! Mantenha a calma, ande em silêncio e pule as folhas secas e a cerca!"
13. phase02_victory.mp3 | Narrador | "Mandou muito bem! Você manteve a calma, despistou o cachorro bravo e ganhou a página dois do Diário de Coragem!"
14. word_pai.mp3 | Palavra | "Pai."
15. word_mae.mp3 | Palavra | "Mãe."
16. word_aqui.mp3 | Palavra | "Aqui."
17. word_medo.mp3 | Palavra | "Medo."
18. word_pedra.mp3 | Palavra | "Pedra."
19. word_luz.mp3 | Palavra | "Luz."
20. word_carro.mp3 | Palavra | "Carro."
21. word_caixa.mp3 | Palavra | "Caixa."
22. word_pare.mp3 | Palavra | "Pare."
23. word_saida.mp3 | Palavra | "Saída."
24. word_policia.mp3 | Palavra | "Polícia."
25. word_abaixar.mp3 | Palavra | "Abaixar."
26. word_jogar.mp3 | Palavra | "Jogar."
27. word_correr.mp3 | Palavra | "Correr."
28. word_pular.mp3 | Palavra | "Pular."
29. word_silencio.mp3 | Palavra | "Silêncio."
30. word_latao.mp3 | Palavra | "Latão."
31. word_lixeira.mp3 | Palavra | "Lixeira."
32. word_muro.mp3 | Palavra | "Muro."
33. word_arvore.mp3 | Palavra | "Árvore."
34. word_arbusto.mp3 | Palavra | "Arbusto."
35. word_escondido.mp3 | Palavra | "Escondido!"
36. word_cao.mp3 | Palavra | "Cão."
37. word_chao.mp3 | Palavra | "Chão."
38. word_calma.mp3 | Palavra | "Calma."
39. word_osso.mp3 | Palavra | "Osso."
40. word_graveto.mp3 | Palavra | "Graveto."
41. word_folhas.mp3 | Palavra | "Folhas."
42. word_poca.mp3 | Palavra | "Poça."
43. word_cerca.mp3 | Palavra | "Cerca."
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

---

## 4. Áudios Novos das Fases 5 a 11 e do Epílogo

Use o mesmo prompt da seção 1, trocando a lista por esta. A Policial Helena é uma voz nova.

```text
62. phase05_intro.mp3 | Léo/Lia | "Que túnel escuro! Tem um Rato Gigante lá na frente. Do que será que os ratos têm medo?"
63. phase05_caught.mp3 | Narrador | "Opa! O Rato Gigante te achou! Quando ele chegar perto, imite um gato. Vamos tentar de novo com calma!"
64. phase05_victory.mp3 | Narrador | "Muito bem! Você miou com coragem, o Rato Gigante fugiu e você ganhou uma figurinha no Diário de Coragem!"
65. phase06_intro.mp3 | Léo/Lia | "É o Monstro do Saco! Quando a orelha acender, eu viro estátua!"
66. phase06_caught.mp3 | Narrador | "Opa! O Monstro do Saco te ouviu! Quando a orelha acender, fique bem quietinho. Vamos tentar de novo com calma!"
67. phase06_victory.mp3 | Narrador | "Muito bem! Você esperou a hora certa e ganhou uma figurinha no Diário de Coragem!"
68. phase07_intro.mp3 | Léo/Lia | "É o Chupa-Cabra da história do vovô! Dizem que ele odeia luz forte..."
69. phase07_caught.mp3 | Narrador | "Opa! O Chupa-Cabra te achou! Faça um som longe do poste e depois acenda a luz. Vamos tentar de novo com calma!"
70. phase07_victory.mp3 | Narrador | "Muito bem! Você escapou do Chupa-Cabra e ganhou uma figurinha no Diário de Coragem!"
71. phase08_intro.mp3 | Léo/Lia | "Um estranho está oferecendo doces. Eu digo não! Vou passar abaixado, sem tocar em nada!"
72. phase08_caught.mp3 | Narrador | "Opa! O estranho te viu! Não toque nos doces e passe por baixo das lonas. Vamos tentar de novo com calma!"
73. phase08_victory.mp3 | Narrador | "Muito bem! Você disse não ao estranho e ganhou uma figurinha no Diário de Coragem!"
74. phase09_intro.mp3 | Léo/Lia | "Uma Bolha gigante está tapando o portão! Ela é lenta e segue todo barulho. E se eu usar a água gelada?"
75. phase09_caught.mp3 | Narrador | "Opa! A Bolha te lambuzou! Leve a Bolha até a água gelada. Vamos tentar de novo com calma!"
76. phase09_victory.mp3 | Narrador | "Muito bem! Você congelou a Bolha e ganhou uma figurinha no Diário de Coragem!"
77. phase10_intro.mp3 | Léo/Lia | "A luz da Delegacia está pertinho! Se eu apagar as três velas, a magia do Feiticeiro acaba!"
78. phase10_caught.mp3 | Narrador | "Opa! O Feiticeiro te viu! Abaixe atrás das estátuas e distraia os corvos. Vamos tentar de novo com calma!"
79. phase10_victory.mp3 | Narrador | "Muito bem! Você apagou as velas e ganhou uma figurinha no Diário de Coragem!"
80. phase11_intro.mp3 | Léo/Lia | "A Delegacia está logo ali! Mas tem um disco voador no céu! Vou usar tudo o que aprendi!"
81. phase11_caught.mp3 | Narrador | "Opa! O feixe verde te achou! Abaixe em um abrigo e use a sirene. Vamos tentar de novo com calma!"
82. phase11_victory.mp3 | Narrador | "Você conseguiu! Usou tudo o que aprendeu e chegou à Delegacia! Vamos entrar!"
83. epilogue_welcome.mp3 | Policial Helena | "Que bom que você chegou aqui! Você teve muita coragem! Tome um cobertor quentinho e um copo de água."
84. epilogue_call.mp3 | Policial Helena | "Vamos ligar para casa? Toque nos cartões da mamãe e do papai."
85. epilogue_dial.mp3 | Policial Helena | "Agora aperte os números do telefone, na ordem."
86. epilogue_reunion.mp3 | Pais | "Meu amor! Que bom te abraçar! Você foi incrível!"
87. epilogue_ending.mp3 | Narrador | "Quando temos calma, pensamos direito e pedimos ajuda, encontramos o caminho de volta para casa."
88. word_rato.mp3 | Palavra | "Rato."
89. word_gato.mp3 | Palavra | "Gato."
90. word_miau.mp3 | Palavra | "Miau."
91. word_agua.mp3 | Palavra | "Água."
92. word_lata.mp3 | Palavra | "Lata."
93. word_saco.mp3 | Palavra | "Saco."
94. word_ouvir.mp3 | Palavra | "Ouvir."
95. word_parar.mp3 | Palavra | "Parar."
96. word_porta.mp3 | Palavra | "Porta."
97. word_som.mp3 | Palavra | "Som."
98. word_nao.mp3 | Palavra | "Não."
99. word_fugir.mp3 | Palavra | "Fugir."
100. word_bolha.mp3 | Palavra | "Bolha."
101. word_frio.mp3 | Palavra | "Frio."
102. word_magia.mp3 | Palavra | "Magia."
103. word_vela.mp3 | Palavra | "Vela."
104. word_fogo.mp3 | Palavra | "Fogo."
105. word_abrir.mp3 | Palavra | "Abrir."
106. word_ceu.mp3 | Palavra | "Céu."
107. word_coragem.mp3 | Palavra | "Coragem."
108. word_casa.mp3 | Palavra | "Casa."
109. word_telefone.mp3 | Palavra | "Telefone."
```

---

## 5. Gravar os Áudios que Faltam com o Gemini

O jogo usa as vozes do **Gemini 3.8**: `pt-br-storyteller-9` (Narrador), `pt-br-concierge-4` (Léo/Lia), `pt-br-storyteller-6` (Pais e Vilão) e `pt-br-tutor-12` (Palavra e Policial Helena).

- A cota grátis é de poucas requisições por dia. Por isso, junte várias falas do mesmo personagem em uma requisição, com pausa longa entre elas, e corte nos silêncios.
- Não use `--fallback-only`: essa opção grava com outras vozes.
- Confira cada arquivo cortado: a fala tem de ser a da lista, inteira.
- No fim, atualize `public/audio/pt-br/manifest.json`.

---

## 6. Áudios de Imersão — Narradora Guia e Falas dos Vilões

Com os 3 novos áudios do Prólogo (`prologue_stay_close.mp3`, `prologue_warn.mp3`, `prologue_lost.mp3` substituindo os 2 antigos), o catálogo base somou **110** áudios. Os **18** áudios abaixo (`111` a `128`) completam o total atual de **128** arquivos `.mp3` em `public/audio/pt-br/` (todos gerados com Gemini 3.8 e incluídos em `public/audio/pt-br/manifest.json`).

```text
111. coach_stay_calm.mp3 | Narrador | "Calma, você consegue! Corra e se abaixe atrás de um abrigo!"
112. coach_throw_item.mp3 | Narrador | "Você está com um objeto na mão! Toque longe do perigo para jogar e distrair!"
113. coach_tap_hit.mp3 | Narrador | "Toque na tela ou aperte bater para acionar esse objeto!"
114. coach_distracted.mp3 | Narrador | "Isso! Deu certo! Aproveite agora que o caminho abriu!"
115. coach_good_hide.mp3 | Narrador | "Shhh... muito bem! Continue bem escondidinho até o perigo passar!"
116. coach_go_exit.mp3 | Narrador | "A saída já está aberta! Siga a luz azul para avançar!"
117. coach_camera_tip.mp3 | Narrador | "Dica: arraste o dedo na tela ou use os botões da câmera para olhar ao redor!"
118. coach_observe.mp3 | Narrador | "Respire fundo! Observe por onde o perigo passa e escolha o melhor esconderijo!"
119. coach_courage.mp3 | Narrador | "Você está indo muito bem! Use sua inteligência, você tem muita coragem!"
120. coach_retry_encourage.mp3 | Narrador | "Não desanime! Agora você já sabe o segredo. Respire fundo e tente de novo!"
121. villain_thief_patrol.mp3 | Vilão | "Psiu... ouvi um barulho! Quem tá aí?"
122. villain_thief_spot.mp3 | Vilão | "Ei! Para aí! Eu te vi!"
123. villain_kidnapper_lure.mp3 | Vilão | "Ei, criança... vem cá um pouquinho..."
124. villain_sackman_listen.mp3 | Vilão | "Huuuum... tô ouvindo passinhos por aqui..."
125. villain_lurer_bait.mp3 | Vilão | "Vem cá, pequeno... tem doce fresquinho aqui!"
126. villain_wizard_laugh.mp3 | Vilão | "Muahaha! Ninguém escapa das minhas sombras!"
127. villain_monster_growl.mp3 | Vilão | "Grrrrrr... sai de trás daí!"
128. villain_alert_found.mp3 | Vilão | "Achou! Peguei você!"
```

