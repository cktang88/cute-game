/** What is said about the Saltings' boat, its salt and the beacon, at home and by Pell. The words only; when is in src/shop/coast.ts. Plan: docs/refs/almanac.md, `lowwater`. */
import type { Ask, Say } from './types.ts'

export const BIT: Record<string, { say: Say[]; ask: Ask[] }> = {
  boat: { say: ['You\'ve been aboard. There\'s sand on you.', 'Presently. That\'s her name.', 'She\'s not a wreck. She was waiting on the tide.'], ask: [
    ['And you?', ['Set her down at low water. Went home for my supper. Said I\'d be back with the tide.', 'Then there wasn\'t one. Didn\'t know how to put it to her.'], 6],
    ['Somebody is still aboard, with a lamp.', ['Is there.', '...', 'I\'ll take a cloth down. Sunday.'], 6]] },
  wet: { say: ['Water\'s round her again. Twice a day.', 'Boards take up, once they\'re wet. Hole\'s a hole. Rest of her\'s closing. Give it time.'], ask: [
    ['Will she float?', ['No.', 'happy|She\'s not asking to. She\'s got her feet wet.'], 5],
    ['You went down to her.', ['Sunday. Took a cloth.', 'happy|Sat in her a bit. Didn\'t go anywhere. Nobody minded.'], 6]] },
  bread: { say: ['What is that on your paws?', 'Salt.', 'There is no salt in my bread. There has not been, for seven years. I thought that it was my hands.'], ask: [
    ['Would you like some?', ['Put it there. By the yeast.', '...', 'happy|Tomorrow there will be *bread*.'], 8],
    ['It was never your hands.', ['No.', 'It was not my hands. I shall need to sit down with them for a minute.', 'If you have some to spare, leave it by the yeast. I will not look.'], 6]] },
  oven: { say: ['Have you had Tilly\'s bread, pet? This week? It\'s come *right*.', 'I\'d been telling everybody it was the oven. I bought a new *oven*.'], ask: [
    ['It was the salt.', ['It was the *salt*. And there\'s me with two ovens.', 'happy|You\'ll have to come round, pet. I\'ll have to use the both of them now, or one\'s going to notice.'], 5],
    ['Do you like the new oven?', ['It\'s a lovely oven. It does the one side beautifully.', 'I\'ve never said a word to it about why it\'s here.'], 5]] },
  name: { say: ['You have been aboard the boat on the sand. I say good morning to her.', 'Somebody set her down there on the last evening and walked home past my door, and I asked him when he would be back, and he said, *Presently.* I took it for a time of day.'], ask: [
    ['It is her name.', ['surprised|It is her *name*.', 'happy|Then I have been saying it to her for seven years. "Not yet," I said, "but presently." I hope that she thought me friendly.'], 0],
    ['He meant to come back.', ['He meant to. I have him down as *expected*. I have never crossed it out, and now I should like to underline it.'], 0]] },
  fire: { say: ['There was a fire on the knoll. I have written it down in red.', 'Whoever was last home used to light it. It meant that everybody was in. For seven years nobody has been last home, because nobody had gone out.', 'I saw it, and I counted, and it was true.'], ask: [
    ['I was the last one home.', ['happy|You were. Somebody has to be. I had wondered who it would be, and I had not dared to write a name.'], 0],
    ['I only wanted to see it burn.', ['That is allowed. It says so nowhere, but I have looked, and it does not say otherwise.', 'happy|Everybody was in, all the same. It is a very truthful fire.'], 0]] },
}
