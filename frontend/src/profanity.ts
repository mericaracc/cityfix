// Offensive English, Bosnian and Turkish words. This file is the same in backend/src and frontend/src
// (a server test compares them), so the form and the API give the same answer.
// Entries are lowercase and without Bosnian accents: č, ć → c, š → s, ž → z, đ → dj.

// Blocked only as a whole word, so "class", "Dickens", "picket", "kurvatura" (curvature)
// and the surname Balijagić stay allowed.
const words = [
  // Turkish short forms must match a whole word, so "sık", "sıkışık" and "picnic" stay valid.
  'amk', 'aq', 'sikik', 'boku', 'boktan', 'boklu', 'boktur', 'pic', 'pici', 'picler', 'yavsak', 'ibne',
  // English
  'ass', 'arse', 'dick', 'dicks', 'prick', 'pricks', 'pussy', 'pussies', 'twat', 'twats',
  'wank', 'wanker', 'wankers', 'wanking', 'tosser', 'bollocks', 'whore', 'whores', 'slut', 'sluts',
  'slutty', 'fag', 'fags', 'nigga', 'niggas', 'nigger', 'niggers', 'retard', 'retards', 'retarded',
  // Bosnian
  'kurac', 'picka', 'picke', 'picki', 'picku', 'picko', 'pickom', 'pickama', 'pickica', 'pickice',
  'picketina', 'supak', 'supci', 'supcina', 'sranje', 'sranja', 'kurva', 'kurve', 'kurvi', 'kurvo',
  'kurvu', 'kurvom', 'kurvama', 'peder', 'pedera', 'pederi', 'pederu', 'pederom', 'pederima',
  'pedercina', 'balija', 'balije', 'balijo', 'balijama',
]

// Blocked at the start of a word, which also catches the endings: "jeb" blocks jebem, jebote, jebeni.
const stems = [
  // Turkish
  'orospu', 'yarrak', 'amcik', 'siktir', 'sikeyim', 'sikerim', 'siktig', 'gotveren',
  // English
  'fuck', 'motherfuck', 'shit', 'bullshit', 'horseshit', 'dipshit', 'cunt', 'bitch', 'bastard',
  'asshole', 'arsehole', 'dumbass', 'jackass', 'smartass', 'dickhead', 'cocksuck', 'faggot',
  // Bosnian
  'jeb', 'zajeb', 'odjeb', 'najeb', 'pojeb', 'podjeb', 'razjeb', 'sjeb', 'kurc', 'kurvin', 'kurvet',
  'pizd', 'pickurin', 'govn', 'seronj', 'drkadz', 'drolj',
]

// Real words that would match only because a letter is written twice ("shiite" looks like "shiit").
const allowed = ['shiite', 'shiites', 'shiitake', 'shiitakes']

// Each letter may be repeated, so "fuuuck" matches "fuck" but "as" does not match "ass".
function pattern(word: string) {
  return [...word].map(letter => letter + '+').join('')
}

const wholeWord = new RegExp('^(' + words.map(pattern).join('|') + ')$')
const wordStart = new RegExp('^(' + stems.map(pattern).join('|') + ')')

const lookalikes: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' }

function plainWords(text: string) {
  const plain = text.toLowerCase().replaceAll('đ', 'dj').replaceAll('ı', 'i').normalize('NFD').replace(/\p{M}/gu, '')
  const tokens = plain.match(/[\p{L}\p{N}@$]+/gu) ?? []
  // Only words with a letter: "sh1t" hides a word, but a bus number such as "455" does not.
  return tokens
    .filter(token => /\p{L}/u.test(token))
    .map(token => token.replace(/[013457@$]/g, character => lookalikes[character] ?? character))
}

export function hasOffensiveWords(text: string) {
  const tokens = plainWords(text)
  // "Bok" alone is also a Croatian greeting. Check the Turkish phrase instead.
  if (/\bb+o+k+ gibi\b/.test(tokens.join(' '))) return true
  // Match common dotted abbreviations without merging unrelated words.
  if (/\ba[.-]+m[.-]+k\b/i.test(text) || /\bamina koy(arim|ayim|dugum)\b/.test(tokens.join(' '))) return true
  return tokens.some(word =>
    !allowed.includes(word) && (wholeWord.test(word) || wordStart.test(word)))
}
