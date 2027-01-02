# Como ajudar com o português

*[In English: how to help with everything else](CONTRIBUTING.md)*

Obrigado por ajudar. O site em português fica em [wordforthat.dev/pt-br](https://wordforthat.dev/pt-br), e você não precisa saber programar para melhorar os textos. Há três jeitos, do mais fácil ao mais difícil:

1. [Avisar de um erro](#1-avisar-de-um-erro): um formulário curto.
2. [Corrigir um texto](#2-corrigir-um-texto): alguns cliques no GitHub.
3. [Traduzir uma palavra](#3-traduzir-uma-palavra): um arquivo de texto.

Você precisa de uma [conta gratuita no GitHub](https://github.com/signup). O GitHub usa três palavras que podem ser novas para você:

- **Issue**: uma mensagem que todos podem ler e responder, sobre uma ideia ou um erro.
- **Fork**: a sua cópia do projeto. Nela você pode mudar tudo sem estragar nada.
- **Pull request**: o pedido para levar as mudanças da sua cópia para o site. Alguém lê antes.

Pode escrever em português nas issues e nos pull requests. Nos passos abaixo, o botão "Create pull request" pode aparecer duas vezes: o primeiro abre o formulário, e o segundo envia.

## 1. Avisar de um erro

[Abra o formulário](https://github.com/thawancavalcante/word-for-that/issues/new?template=mistake.yml). As perguntas estão em inglês: a página onde está o erro, o que está errado e, se algo não funciona, o seu navegador e aparelho.

"Ninguém fala assim" também é um erro que vale avisar. Diga como você falaria.

## 2. Corrigir um texto

1. Abra a página da palavra em [wordforthat.dev/pt-br](https://wordforthat.dev/pt-br) e clique em "Editar esta página no GitHub", no fim dela.
2. O GitHub pede para criar um fork. Aceite.
3. Mude o texto. [Cada campo](#cada-campo) está explicado abaixo. Não mexa na linha `from`.
4. Clique em "Commit changes", depois em "Propose changes" e em "Create pull request".

O texto está dentro da figura, ou logo abaixo dela? Ele fica em outro arquivo: veja [Os textos da figura](#os-textos-da-figura).

O erro também está no texto em inglês? Avise pelo formulário ou corrija primeiro o inglês.

## 3. Traduzir uma palavra

Uma palavra nova entra no site primeiro em inglês. Enquanto ela não tem tradução, o site em português leva para a página em inglês e avisa que ela está "em inglês". É essa que você pode traduzir.

Antes de começar, procure nos [pull requests abertos](https://github.com/thawancavalcante/word-for-that/pulls), para duas pessoas não traduzirem a mesma.

### Onde fica o arquivo

O arquivo em português tem o mesmo nome e a mesma pasta de tema do arquivo em inglês:

| | |
|---|---|
| Inglês | `src/content/terms/game-design/fast-travel.yaml` |
| Português | `src/content/pt-br/terms/game-design/fast-travel.yaml` |

Para ler o texto em inglês, abra a [pasta das palavras em inglês](https://github.com/thawancavalcante/word-for-that/tree/main/src/content/terms), depois a pasta do tema e o arquivo da palavra.

### Um exemplo para copiar

Este é o arquivo em português do [exemplo em inglês](CONTRIBUTING.md#an-example-to-copy), completo:

```yaml
aliases: [viagem rápida]
definition: Um jeito de ir direto a um lugar que você já descobriu.
says:
  - Voltar andando demora demais.
  - O jogador passa dez vezes pela mesma estrada vazia.
  - Quero pular o caminho até a cidade.
search: [teletransporte no mapa, voltar rápido para uma área antiga, escolher um lugar no mapa e aparecer lá]
prompt: >-
  Coloque **fast travel** no mapa: o jogador escolhe um lugar que já descobriu e
  aparece lá. Não permita isso durante uma luta. Mostre em cinza os lugares que
  ele ainda não descobriu.
adjust:
  - O mundo parece pequeno? Peça menos lugares para onde viajar.
  - Ainda anda demais? Peça mais lugares, mais perto uns dos outros.
watch:
  - { title: Estradas sem ninguém, text: "Se dá para pular todas as estradas, o jogador perde o que você colocou nelas." }
  - { title: Fuga fácil demais, text: "Se funciona durante uma luta, o jogador vai embora assim que começa a perder." }
```

Três cuidados com a forma do arquivo:

- Os espaços no começo da linha importam: deixe como estão aqui.
- Ponha o texto entre "aspas" quando ele tem dois-pontos, ou quando está dentro de `{ }` e tem vírgula.
- O pedido não precisa de aspas. O sinal `>-` depois de `prompt:` diz que o texto vem nas linhas de baixo, e pode ter de tudo.

### Cada campo

Só os textos vão no arquivo em português. O resto (nome, fontes, palavras relacionadas, figura) vem do arquivo em inglês.

| Campo | O que escrever | Precisa? |
|---|---|---|
| `aliases` | Outros nomes: os que o arquivo em inglês já tem e um nome em português, só se as pessoas da área usam mesmo | não |
| `definition` | O que é, em uma frase simples | sim |
| `says` | De 2 a 5 coisas que alguém diz quando precisa da palavra e não a conhece. Na página, é "Você diria" | sim |
| `search` | Mais jeitos de dizer, como a pessoa digitaria. A busca encontra, e a página não mostra | não |
| `prompt` | O pedido para a IA, com a palavra em inglês entre dois asteriscos de cada lado: `**fast travel**`. Se o texto em inglês tem `{value}`, o seu também precisa ter | sim |
| `adjust` | O que a pessoa percebe e o que pedir. Na página, é "Para ajustar depois" | se o inglês tem |
| `watch` | O que pode dar errado, com a mesma quantidade de itens do inglês | sim |
| `origin` | De onde vem o nome | se o inglês tem |
| `control` | O nome do controle que fica embaixo da figura | se o inglês tem |
| `code` | O mesmo código do inglês: só os comentários, depois de `//`, mudam | se o inglês tem |
| `related` | Uma explicação para cada palavra de `related` do inglês que não tem página em português. As outras, o site preenche | só nesse caso |
| `from` | Um código que diz de qual versão do inglês veio a tradução. Não escreva à mão: [uma ferramenta](#conferir-no-seu-computador) faz isso, ou nós fazemos | não |

O campo `related` tem uma linha para cada palavra, com o nome em inglês e a explicação:

```yaml
related:
  Screen reader: Programa que lê a página em voz alta para quem não enxerga.
```

Não sabe se a palavra já tem página em português? Procure por ela no site. Se você esquecer uma, a conferência do pull request diz qual falta.

### Como escrever

- **Não traduza frase por frase.** Leia em inglês, entenda e conte em português como você explicaria a um amigo. Os fatos e os números ficam iguais.
- **O nome da palavra fica em inglês**, no pedido e no meio das frases, porque é ele que a pessoa vai aprender e usar: "Peça um coyote time mais curto".
- **Nunca use a palavra em `says`**, nem um dos `aliases`, em nenhuma das línguas. Quem lê ainda não a conhece.
- **Uma coisa tem um nome só** na página inteira: no texto, no pedido e na figura.
- **Use o termo certo da área.** Em vídeo, por exemplo, *shot* é "plano", e *scene* é "cena".
- **Escreva curto.** No computador, o botão que copia o pedido precisa aparecer sem rolar a página. Tamanhos seguros: 70 letras na definição, 3 frases de 55 em `says` e 250 no pedido.
- **Use "você"** e palavras do dia a dia. Explique um termo técnico na primeira vez que ele aparece.
- **Escreva os números como no Brasil:** 1.200 ms e 0,3 s.
- **Não prometa que o pedido dá uma resposta melhor.** O site ensina palavras.

### Os textos da figura

Muitas palavras têm uma figura, e os textos dela ficam em um arquivo só para eles. Para corrigir um:

1. Abra a [pasta das figuras em português](https://github.com/thawancavalcante/word-for-that/tree/main/src/content/pt-br/figures).
2. Clique no arquivo da figura, que tem o nome da palavra, como `toast.yaml`.
3. Clique no lápis, no alto do arquivo. O GitHub pede para criar um fork. Aceite e mude o texto.
4. Clique em "Commit changes", depois em "Propose changes" e em "Create pull request".

Cada linha tem o texto em inglês, dois-pontos e o texto em português. Mude só o lado direito:

```yaml
"The message stays for # s and leaves by itself.": "A mensagem fica # s e some sozinha."
```

O `#` é um número que a figura preenche: ele precisa ficar. Um texto que aparece dentro do desenho deve ter mais ou menos o tamanho do inglês, ou as letras ficam pequenas. Não achou o texto? Os que servem para muitas figuras estão em `shared.yaml`, na mesma pasta.

A palavra que você vai traduzir tem uma figura ainda em inglês? Mande só os textos da palavra e diga isso no pull request. Uma das conferências vai falhar por causa da figura, e nós fazemos essa parte.

### Enviar pelo navegador

1. Abra a [pasta das palavras em português](https://github.com/thawancavalcante/word-for-that/tree/main/src/content/pt-br/terms) e clique na pasta do tema.
2. Clique em "Add file" e em "Create new file". O GitHub pede para criar um fork. Aceite.
3. Digite o nome do arquivo, como `fast-travel.yaml`, e cole o seu texto.
4. Clique em "Commit changes", depois em "Propose changes" e em "Create pull request".

## Conferir no seu computador

Você não precisa fazer isso: o GitHub faz as mesmas conferências no seu pull request. Mas assim você vê a página antes de enviar. Esta parte é para quem já usou um terminal, a janela onde se digitam comandos. No Windows, ele se chama "Terminal" ou "PowerShell".

Instale dois programas: o [Git](https://git-scm.com/downloads), que copia o projeto e guarda as suas mudanças, e o [Node.js](https://nodejs.org) 22.23.4 ou mais novo, que faz o site rodar no seu computador. No GitHub, clique em "Fork", no alto do projeto. Depois digite isto no terminal, com o seu nome do GitHub no lugar de `YOUR-NAME`:

```
git clone https://github.com/YOUR-NAME/word-for-that
cd word-for-that
npm install
npm run dev
```

Crie ou mude o seu arquivo dentro da pasta `word-for-that`, no caminho explicado em [Onde fica o arquivo](#onde-fica-o-arquivo). Depois abra http://localhost:4321/pt-br e vá até a página da palavra. Para parar, aperte Ctrl+C.

Para saber o que falta, rode:

```
npm run translations
```

O comando mostra as traduções que ficaram velhas (`old`), porque o texto em inglês mudou depois, e as palavras sem tradução (`missing`). Quando você cria uma tradução, ou confere uma velha com o inglês de agora, marque o arquivo:

```
npm run translations -- --stamp src/content/pt-br/terms/game-design/fast-travel.yaml
```

Isso escreve a linha `from`. Antes de enviar, rode estes dois. Se está tudo certo, cada um termina sem erro:

```
npm test
npm run build
```

Um erro diz o arquivo, o campo e o motivo, em inglês. Por exemplo: `prompt: must have the English word in bold: **fast travel**`. As listas contam a partir de 0: `says.0` é a primeira frase.

Dois testes são sobre a busca:

- **"every phrase in the Portuguese files finds its own word first"**: uma das suas frases leva a outra palavra, ou atrapalha a frase de outra palavra. A mensagem mostra qual. Diga a sua de outro jeito em `says` ou em `search`.
- **"phrases of people who did not see the texts find the word among the first four"**: não mude nada por causa dele. Diga no pull request que ele falhou, e nós olhamos a busca.

Para enviar, guarde as mudanças em um branch (uma linha de trabalho com nome próprio) e mande para o seu fork:

```
git switch -c fast-travel-pt
git add src/content
git commit -m "feat(pt-br): translate fast travel"
git push -u origin fast-travel-pt
```

Depois abra o seu fork no GitHub e clique em "Compare & pull request" e em "Create pull request".

## Depois de enviar

- As conferências rodam sozinhas. No seu primeiro pull request, elas só começam depois que nós liberamos. Um X vermelho quer dizer que algo precisa de conserto: clique em "Details" para ver o motivo, que vem em inglês. Não entendeu? Pergunte no próprio pull request.
- Para consertar, não abra outro pull request. No seu, clique em "Files changed", nos três pontos do arquivo e em "Edit file". Quando você salva, as conferências rodam de novo.
- [Thawan Cavalcante](https://github.com/thawancavalcante) lê cada pull request e decide o que entra. Pode pedir uma mudança, editar um texto ou dizer não, e nesse caso explica por quê.
- Depois de aceita, a sua mudança vai para o site.

As regras de [respeito](CONTRIBUTING.md#be-kind) e de [licença](CONTRIBUTING.md#licenses) são as mesmas do guia em inglês. Em resumo: fale do trabalho, não da pessoa. E, ao enviar, você diz que o texto é seu e que todos podem usá-lo pela licença [CC BY 4.0](LICENSE-content.md), desde que deem o crédito.
