// Offensive English and Bosnian words. This file is the same in server/src and client/src
// (a server test compares them), so the form and the API give the same answer.
// Entries are lowercase and without Bosnian accents: č, ć → c, š → s, ž → z, đ → dj.

// Blocked only as a whole word, so "class", "Dickens", "picket", "kurvatura" (curvature)
// and the surname Balijagić stay allowed.
const words = [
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
  const plain = text.toLowerCase().replaceAll('đ', 'dj').normalize('NFD').replace(/\p{M}/gu, '')
  const tokens = plain.match(/[\p{L}\p{N}@$]+/gu) ?? []
  // Only words with a letter: "sh1t" hides a word, but a bus number such as "455" does not.
  return tokens
    .filter(token => /\p{L}/u.test(token))
    .map(token => token.replace(/[013457@$]/g, character => lookalikes[character] ?? character))
}

export function hasOffensiveWords(text: string) {
  return plainWords(text).some(word =>
    !allowed.includes(word) && (wholeWord.test(word) || wordStart.test(word)))
}
