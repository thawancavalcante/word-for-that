import { SITE_NAME } from '../config';
import type { Language } from './language';

/** What the scripts of a page say. Apart from the texts of the pages, so that a browser does not download those. */
const scriptEn = {
  copy: 'Copy prompt',
  copied: 'Copied',
  copyFailed: 'Select the text to copy',
  noFigure: 'The picture did not load. Reload the page to try again.',
  noMatch: 'No match yet. Try another way to say it.',
  searchFailed: 'The search did not load. Check your connection, then type again.',
  searchLoading: 'Loading the words…',
  results: (count: number) => `${count} result${count === 1 ? '' : 's'}`,
  inEnglish: 'In English.',
};
const scriptPt: typeof scriptEn = {
  copy: 'Copiar pedido',
  copied: 'Copiado',
  copyFailed: 'Selecione o texto para copiar',
  noFigure: 'A figura não carregou. Recarregue a página para tentar de novo.',
  noMatch: 'Nada por enquanto. Tente dizer de outro jeito.',
  searchFailed: 'A busca não carregou. Confira a conexão e digite de novo.',
  searchLoading: 'Carregando as palavras…',
  results: (count) => `${count} resultado${count === 1 ? '' : 's'}`,
  inEnglish: 'Em inglês.',
};
export const scriptTexts: Record<Language, typeof scriptEn> = { en: scriptEn, 'pt-BR': scriptPt };

const pageEn = {
  ownName: 'English', // the language, in itself
  inEnglish: 'in English', // beside a link that leaves the language of the page
  searchLabel: 'Describe what you want',
  searchHint: 'Describe it: jump feels unfair',
  searchHintHome: 'Or describe it: jump feels unfair',
  topics: 'Topics',
  allTopics: 'All topics',
  lost: 'There is no page here',
  lostHelp: 'The address may have changed. Describe what you want in the search, or pick a topic.',
  missing: 'Something missing?',
  edit: 'Edit this entry on GitHub',

  homeTitle: SITE_NAME,
  homeAbout: 'A visual dictionary for vibe coding. Learn what things are called in games, UI, animation, video, code and sound before you ask an AI to build them.',
  homePicture: `${SITE_NAME}: the drawing of each topic.`,
  question: 'What do you want to understand?',
  lead: 'Each word has a plain explanation and a way to ask for it, most with a picture.',
  allWords: (count: number) => `All ${count} words`,
  ofTopic: (topic: string) => ` in ${topic}`, // after allWords, for screen readers

  sections: 'Sections',
  more: 'More', // the section of the words that no section names
  notWritten: 'Not written yet',

  kinds: { noun: 'noun', verb: 'verb', adjective: 'adjective' },
  alsoCalled: (names: string) => ` Also called ${names}.`,
  says: 'You might say',
  ask: 'Ask for this instead',
  adjust: 'To change it later',
  watch: 'Watch out for',
  origin: 'Origin',
  seeAlso: 'See also',
  without: 'Without',
  with: 'With',
  controls: 'Figure controls',
  left: 'Left',
  right: 'Right',
  jump: 'Jump',
  runLeft: 'Run left',
  runRight: 'Run right',
  wordsOf: (topic: string) => `${topic} terms`,

  snippetSays: 'You might say:',
  snippetWords: (count: number) => `${count} words explained:`,
  snippetMore: 'and more',
};
const pagePt: typeof pageEn = {
  ownName: 'Português',
  inEnglish: 'em inglês',
  searchLabel: 'Descreva o que você quer',
  searchHint: 'Descreva: o pulo parece injusto',
  searchHintHome: 'Ou descreva: o pulo parece injusto',
  topics: 'Temas',
  allTopics: 'Todos os temas',
  lost: 'Não há página aqui',
  lostHelp: 'O endereço pode ter mudado. Descreva o que você quer na busca ou escolha um tema.',
  missing: 'Falta alguma coisa?',
  edit: 'Editar esta página no GitHub',

  homeTitle: `${SITE_NAME} em português`,
  homeAbout: 'Um dicionário visual para vibe coding. Descubra como se chamam as coisas em jogos, telas, animação, vídeo, código e som antes de pedir para uma IA fazer.',
  homePicture: `${SITE_NAME}: o desenho de cada tema.`,
  question: 'O que você quer entender?',
  lead: 'Cada palavra tem uma explicação simples e um jeito de pedir, quase todas com uma figura.',
  allWords: (count) => `Ver as ${count} palavras`,
  ofTopic: (topic) => ` de ${topic}`,

  sections: 'Seções',
  more: 'Mais',
  notWritten: 'Ainda sem texto',

  kinds: { noun: 'substantivo', verb: 'verbo', adjective: 'adjetivo' },
  alsoCalled: (names) => ` Também chamado de ${names}.`,
  says: 'Você diria',
  ask: 'Peça assim',
  adjust: 'Para ajustar depois',
  watch: 'Cuidado com',
  origin: 'Origem',
  seeAlso: 'Veja também',
  without: 'Sem',
  with: 'Com',
  controls: 'Controles da figura',
  left: 'Esquerda',
  right: 'Direita',
  jump: 'Pular',
  runLeft: 'Correr para a esquerda',
  runRight: 'Correr para a direita',
  wordsOf: (topic) => `Palavras de ${topic}`,

  snippetSays: 'Você diria:',
  snippetWords: (count) => `${count} palavras explicadas:`,
  snippetMore: 'e mais',
};
export const pageTexts: Record<Language, typeof pageEn> = { en: pageEn, 'pt-BR': pagePt };

/** The words inside the drawings of the topics, which are in English. They have to be as short. */
export const drawingTexts: Partial<Record<Language, Record<string, string>>> = { 'pt-BR': { 'too hard': 'difícil', 'too easy': 'fácil', Saved: 'Salvo' } };
