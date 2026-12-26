/** Half a map in a bottle, and a letter that waited in a window. The words only; where and when is in src/shop/cottage.ts. Plan: docs/refs/almanac.md, `cottage`. */
import type { Ask, Say } from './types.ts'

/** You show Dorrit the half map: when you know about her drawer of letters, and when you do not. */
export const HALF: Record<'known' | 'new', { say: Say[]; ask: Ask[]; then: Say[] }> = {
  known: { say: ['Oh, you *didn\'t*. Where was it?', 'In the sand? By the *sea*? It got there?', '...', 'happy|It got there.'], ask: [
    ['It is only half.', ['It\'s supposed to be half, I tore it. I gave that half to the river, off the bridge, so that one of us would get there.', 'I was nineteen. It seemed fair.'], 5],
    ['You put the minutes on it.', ['I didn\'t know how far it was. I\'d never been. I just put how long I thought I could stand it.'], 5]],
  then: ['Here. That\'s the other half. It lives in the bag, under the string.', 'You take it. You go and see if I was right. I\'ve got the top lanes.'] },
  new: { say: ['Where did you get that?', 'It\'s nothing, it\'s a drawing, I was nineteen. Everybody draws a house when they\'re nineteen.'], ask: [
    ['It has a red door.', ['Well, it would have. If you\'re making one up you might as well have a red door.'], 4],
    ['Where does it begin?', ['On my half. I\'ve got my half. I don\'t know *why* I\'ve got my half, it\'s only for keeping the string flat.'], 4]],
  then: ['Here, look, they still fit. It starts at the crossing, and I\'ve put how long it takes, only I\'ve never been. I guessed.', 'You take it. I can\'t stop.'] } }

/** You bring her the envelope. */
export const LETTER = {
  say: ['Is that for the box? Give it here, I\'m going that way.', '"Miss Dorrit, who is going to live here."', '...', 'That\'s an answer. You write to a house, because you\'re nineteen, and nobody *answers*. It\'s a *house*.'] as Say[],
  ask: [['It has been in the window a long time.', ['Then it\'s late.', 'It\'s *years* late. *I\'m* never years late.'], 4], ['Aren\'t you going to open it?', ['I don\'t read letters. I read the outside.', 'I suppose this one, though. I suppose I\'m allowed the inside.'], 6]] as Ask[],
  read: ['This is the house. Your bottle came in on a Thursday, with half a map in it, and I had the kettle ready.', 'I have put it back where it landed, in case you should come looking for it. The room is free.', 'You hoped for a red door. It was green, and it seemed a small thing to ask.', 'The window sticks a little, and then it does not. I air the room on Fridays.', 'You wrote down how many minutes it would be. I have walked it, and it was so.', 'Please reply, or come. Either will be received.'],
  after: ['Somebody *painted* it? For a letter?', 'And the minutes. I made up the minutes. I\'d never been past the bridge.'] as Say[],
  then: [['Somebody put stones there, so that they were right.', ['surprised|There are *stones*?', '...', 'I\'ve gone all still. Look at that. That\'s never happened.'], 9], ['It says that it was so.', ['Somebody *walked* it. All that way with a watch, for a number I\'d made up.', '...', 'I\'ve gone all still. Look at that. That\'s never happened.'], 9], ['The room is still free.', ['I\'ve got a round. I\'ve got eleven doors, I couldn\'t, not to *live*.', 'But you could sit in it. You could go and sit.'], 9]] as Ask[],
  last: 'happy|Fridays I\'m done by four.' as Say }

/** Friday, a little after four, on the bench at the red door. */
export const SITTING: { say: Say[]; ask: Ask[] }[] = [
  { say: ['Sit down, there\'s two cups. I\'m sitting down. Did you see?', 'It comes in, and it goes out, and it doesn\'t deliver *anything*.'], ask: [['Is it as big as you thought?', ['No. I\'d thought it would be about up to that rock.', 'happy|It\'s much too big. I\'m so glad.'], 6], ['Did you run here?', ['Five, five, four, six, four. And then I walked the last bit, so that I\'d have it for longer.'], 6]] },
  { say: ['Pell waved. I waved. Then I didn\'t know what you do after that, so I waved again.', 'We\'ve got as far as Thursday\'s weather. I like it. It\'s like getting a card.'], ask: [['You could write.', ['I *did* write. I put it through the red door myself, and then I went round and I read it.', 'It said, "I\'m here."'], 7], ['What do you do here, for an hour?', ['Nothing. I\'m getting quicker at it.'], 5]] },
  { say: ['I was going to live here. When I was nineteen. I had it all worked out, there was a cat.', 'And I look at it now, and I think, she\'d have been all right here. She\'d have been *fine*.'], ask: [['And you?', ['I\'ve got eleven doors and a red one.', 'happy|She only had the red one.'], 9], ['You could still get a cat.', ['I could. It would have to be a quick one.'], 6]] }]

/** After that, on the same afternoon or a later one. */
export const STILL: Say[] = ['Still sitting. I\'ve not got up *once*.', 'That\'s eleven waves since you last asked. I\'m not timing them. That\'s just how many there were.', 'Shh. I\'m being late for something, and I\'m not finding out what.']

/** Pell, once the envelope has gone from the window. */
export const STONES: { say: Say[]; ask: [string, Say[]][] } = { say: ['The envelope in the window has gone, and the window is shut again, and it was not the wind. I have written, *Collected.*', 'She had put down how many minutes it would be from the crossing. She had never been here. I thought that she had better be right.'], ask: [
  ['So you moved the road?', ['The road is heavy. I walked it, at ten in the morning, and where her minutes were up I put down a stone.', 'Then there were the second numbers. I had to run those. I am not made for it. I did it on a Sunday, when there is nobody.']],
  ['I am taking it to her.', ['Then I shall not write anything yet. I shall sharpen the pencil.', 'I would put on a hat for it, but I would be the only one who knew.']],
  ['She has it now.', ['Then it has been *delivered*. I had only got as far as writing it.', 'happy|I shall air the room on Friday. I would have aired it anyway. But I shall do it on purpose.']]] }

/** At a stone, by how long it was since the last. */
export const AT_STONE = { ran: (n: number) => `${n}, and you ran. She was right.`, walked: (n: number) => `${n} minutes, walking, and the stone says the same.`, slow: (n: number) => `${n} minutes. It does not say what you stopped for.`, first: 'A small white stone, and two numbers in red. It has been painted more than once.' }
