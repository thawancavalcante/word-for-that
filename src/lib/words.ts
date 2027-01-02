import type { Language } from './language';

/** What the search knows about a language. All of it is written as `plain` writes, without accents. */
export interface Grammar {
  fillers: Set<string>; // words of almost every sentence, which the search ignores
  root(word: string): string;
  equivalents(root: string): string[]; // the roots that mean the same as this one
  half: RegExp; // an ending that is only half typed, after a root of 3 letters
}

/** Words of almost every sentence, as `plain` writes them. The search ignores them. */
const FILLERS = new Set(
  ('a an and are arent as at be been but by can cant could couldnt did didnt do does doesnt dont for from had has have he her him his how i if im in into is isnt it its ' +
  'just me my not of on or she so some than that thats the their them then there they theyre this to too up us was wasnt we were what when while will with wont you your youre').split(' '),
);

/** Everyday words with the same meaning, one group per item. General English only: never a group for one term or one phrase. */
const EQUIVALENTS = [
  'fast quick rapid', 'slow sluggish', 'sudden abrupt', 'constant steady', 'often frequent',
  'start begin', 'end finish', 'happen occur', 'hide disappear vanish', 'die died dying dead death',
  'small little tiny', 'big large huge', 'whole entire', 'empty blank', 'bright shiny',
  'difficult tough', 'easy simple', 'wrong incorrect', 'strange weird odd', 'boring dull', 'annoying irritating', 'scared afraid',
  'loud noisy', 'picture image photo', 'film movie', 'phone mobile',
  'fix repair', 'choose pick select', 'talk speak', 'jump leap', 'hit strike',
];

/** A word without its ending, so "falls" and "falling", "quick" and "quicker" are the same. It does not have to be a real word: "easy" and "easily" give "easi". */
export function root(word: string) {
  if (word.length < 4) return word;
  const one = word.replace(/(..)ies$/, '$1y').replace(/(ss|x|ch|sh)es$/, '$1').replace(/([^su])s$/, '$1');
  const cut = one.endsWith('eed') ? one : one.replace(/(ing|ed|er|est|ly)$/, '');
  // What is left needs a vowel and 3 letters: "string" is not "str" with an ending, nor "used" "us". "stopped" gives "stop", "added" gives "add".
  const base = cut.length > 2 && /[aeiouy]/.test(cut) ? cut.replace(/(..)([^aeiouls])\2$/, '$1$2') : one;
  return base.length < 4 ? base : base.replace(/e$/, '').replace(/y$/, 'i');
}

function equivalentsIn(items: string[], root: (word: string) => string) {
  const groups = items.map((group) => group.split(' ').map(root));
  return (of: string) => groups.filter((g) => g.includes(of)).flat().filter((r) => r !== of);
}

export const english: Grammar = { fillers: FILLERS, root, equivalents: equivalentsIn(EQUIVALENTS, root), half: /^[^aeiou]?(i|in|e)$/ };

const FILLERS_PT = new Set(
  ('a o as os um uma uns umas e ou de do da dos das em no na nos nas num numa por pelo pela pelos pelas pra pras pro pros para com que se ao aos ' +
  'eu ele ela eles elas voce voces me te lhe meu minha meus minhas seu sua seus suas dele dela deles delas isso isto esse essa esses essas este esta estes estas aquele aquela aquilo ' +
  'eh ser sao foi era esta estao estou estava ta to tem tenho ter tinha vai vou vao quero queria quer faz fazer faco nao mas como quando onde qual ja so ate la ai entao tambem ' +
  'preciso precisa gostaria pode podia dever devia sem ninguem alguem cada coisa coisas jeito tipo q qdo qto dps pq vc vcs tb tbm dai aqui ali nele nela neles nelas').split(' '),
);

const EQUIVALENTS_PT = [
  'rapido veloz ligeiro depressa', 'lento devagar', 'brusco repentino subito', 'constante continuo',
  'comeca inicia', 'termina acaba', 'acontece ocorre', 'some desaparece', 'morre morto morte',
  'pequeno minusculo', 'grande enorme gigante', 'dificil complicado', 'facil simples', 'errado incorreto', 'estranho esquisito', 'chato entediante',
  'imagem foto figura', 'celular telefone', 'conserta arruma corrige', 'escolhe seleciona', 'fala conversa',
  'pula salta', 'cai queda', 'bate acerta', 'golpe pancada porrada soco', 'refaz repete', 'inteiro todo', 'treme balanca sacode', 'aperta pressiona clica', 'trava congela', 'parede muro', 'personagem boneco',
  'digita escreve', 'pesquisa busca', 'pedido requisicao', 'salva guarda', 'aparece surge', 'fase nivel', 'linha risco traco', 'junta soma', 'igual mesmo', 'sozinho automatico',
  'computador pc', 'briga luta', 'musica trilha', 'embacado borrado desfocado', 'apagado escuro', 'menu lista', 'compra pagamento', 'caminho rota', 'texto letra',
];

/** Words that end like a small form and are not one. */
const NOT_SMALL = /^(caminho|carinho|vizinh[oa]|sozinh[oa]|cozinha|rainha|farinha|galinha|campainha|adivinha|espinho|marinha)$/;

/** The same for Portuguese: "pula", "pular", "pulando", "pulou" and "pulei" give "pul", and so does "pulos". */
export function rootPt(word: string) {
  if (word.length < 4) return word;
  const one = word.replace(/oes$/, 'ao').replace(/(..)ais$/, '$1al').replace(/ns$/, 'm').replace(/([rz])es$/, '$1').replace(/([^s])s$/, '$1');
  // A small form is the word itself: "letrinha" is "letra", and "botaozinho" is "botao".
  const small = NOT_SMALL.test(one) ? one : one.replace(/^(.{3,})zinh[oa]$/, '$1').replace(/^(.{3,})inh([oa])$/, '$1$2');
  if (small !== one) return rootPt(small);
  // "cair", "caiu" and "caindo" are short: what is left is "cai".
  const fall = one.match(/^(.{1,2}ai)(?:r|u|ndo|ram|d[oa])$/)?.[1];
  if (fall) return fall;
  const base = one.replace(/amente$/, 'a').replace(/^(.{3,}?)(?:[aei](?:ndo|ram|va|vam|ria|riam|r|rem|mos|d[oa])|ou|[ei]u|ei|i?am|em|[aeio])$/, '$1');
  // The sound stays and the letters change: "ataca" and "ataquei", "joga" and "joguei".
  return base.replace(/(..)qu$/, '$1c').replace(/(..)gu$/, '$1g');
}

export const portuguese: Grammar = { fillers: FILLERS_PT, root: rootPt, equivalents: equivalentsIn(EQUIVALENTS_PT, rootPt), half: /^[aei](n|nd|d|v|ra|ri|mo)?$/ };

export const GRAMMARS: Record<Language, Grammar> = { en: english, 'pt-BR': portuguese };
