/** What the neighbours and Pell say, once, about something you have done elsewhere: the Saltings' boat, its salt, the beacon; the birds of Hushwood and the kite at night. The words only; when is in src/shop/asides.ts. Plan: docs/refs/almanac.md. */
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
  // the thread of the birds (activities: play/hush.ts, play/kite.ts)
  still: { say: ['You have been sitting in Hushwood. One can always tell. You came along the pier just now as if it were asleep.', 'I go there myself, to sit. I am told that I am very good at it, though of course it was only the wagtail who said so.'], ask: [
    ['They come right up to one.', ['They do, do they not. One begs their pardon for being so large, and then one does not even do that.', 'happy|I have never told anybody what it is like. How very nice that I need not.'], 6],
    ['There is one that comes at night.', ['Ah. A person with a flat face, who looks at one as if one had left a lamp on.', 'We have an understanding. I do not ask where it goes, and it does not ask how I sleep.'], 6]] },
  jay: { say: ['One moment, my dear. The blue one, with the bars. In your bag, there, *no*, don\'t show me.', 'That has never in its life belonged to anybody respectable.'], ask: [
    ['It was a present from a jay.', ['A jay does not give presents. A jay makes *investments*.', 'smug|I should be very civil to it from now on, if I were you. I always am.'], 5],
    ['Would you like it for your hat?', ['My dear, on me it would look as if I had something to hide.', 'happy|On you it looks like luck. Do keep it. One of us ought to.'], 6]] },
  brush: { say: ['That\'s a goldcrest\'s. The little one, there. I\'ve got eyes.', 'One of those makes the finest brush there is. One hair. For the pence on the price tickets.'], ask: [
    ['You may borrow it.', ['*Borrow.* And what\'s the interest on a feather?', 'No. Keep it. I\'d only sit there making sevens.'], 6],
    ['How many does a brush take?', ['One. You weren\'t listening. *One.* They\'ve hardly got one to spare, the size of them.', 'Weigh the same as a five petal piece. I had one on the scales once. It got on by itself.'], 5]] },
  moves: { say: ['Forgive me, I must ask you something, and I should be so glad if you would not laugh. Last night I counted the lights, as I do, and there were *twenty-three*.', 'There are twenty-two. I counted again. And then one of them went up.'], ask: [
    ['That was my kite.', ['surprised|A *kite*. In the dark. With no sound at all.', 'Then I need not write to the almanac. I had got as far as "Dear Sirs".', 'happy|Twenty-two, and one that moves. I shall put it down like that. I think it is the nicest entry I have.'], 9],
    ['What did you think that it was?', ['One hopes, you know. One gets to a certain age, and one still rather hopes.', 'A kite? Oh, but that is *much* better. One can ask a kite to come again.'], 9]] },
  pending: { say: ['You have been up there with it. You have seen the others, then. The six, a very long way out.', 'I have had them on a chart since my first winter here. They are under *Pending*.'], ask: [
    ['Who lights them?', ['I do not know. I used to think that it was my eyes. Then I cleaned the telescope, and it was not.', 'Every night, all the same. Somebody goes round out there and does it. I find that I put my own lamps out a little later than I need to. In case they are counting, too.'], 10],
    ['Why did you never say anything?', ['One waits to be sure. And after a few years, you see, one is asked why one has not mentioned it before.', 'happy|But now there are two of us. I believe that is what is called a *finding*.'], 10]] },
}

/** What comes with it, for the bench: a design (jewelry/designs.ts) and the words it is handed over with. Said only to somebody who does not know the design yet. */
export const GIFT: Record<string, { design: string; say: Say[] }> = {
  wet: { design: 'lock.fish', say: ['Here. Drew you a fish. For the bench.', 'It\'s the one I didn\'t catch. So I had a good look at it.'] },
  oven: { design: 'brooch.spray', say: ['Oh, and pet, this is what I put on the top of the pie. Three flowers and a leaf. You could do that in silver, couldn\'t you? Mine always get eaten.'] },
  jay: { design: 'brooch.fibula', say: ['And since we are being respectable: a drawing, my dear. The oldest pin there is. It has held up the trousers of three empires.', 'You may have it. I have had to rely on it once myself, and I should like somebody to know how it is done.'] },
  pending: { design: 'brooch.moth', say: ['There is always one moth, at my lamp, while I count. I have drawn it so often that I believe I could do it with my eyes shut.', 'Would you care to have this one? It is from a very clear night.'] },
  bow: { design: 'brooch.bow', say: ['And here. That\'s how I tie the string on the round, twice about and a bow, I\'ve drawn it on the back of a card.', 'You could make that. In silver. Then there\'d be *one* that never came undone.'] },
}
