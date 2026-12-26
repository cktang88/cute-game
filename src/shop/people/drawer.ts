/** Dorrit's drawer: six letters that rain, a thumb or a jar have had the address off, for six people who live here. The words only; how it goes is in src/shop/drawer.ts.
 *  Nobody is told whom a letter is for. It is on the outside, for somebody who has listened: what is written, what is on the back, what it smells of. A wrong door says something worth hearing, and some of them know. */
import type { Ask, Say } from './types.ts'

export interface Stray {
  id: string; to: string
  /** what can still be read, line by line; ~ is where the rain was */ front: string[]; ink: string; paper: string
  /** in place of a stamp */ stamp: 'sheep' | 'wall' | 'hinge' | 'plate' | 'ticket' | 'hat'
  back: string; close: string
  /** Dorrit, handing it over; and if you bring it back to her */ out: Say[]; again: Say[]
  wrong: Record<string, Say[]>
  /** the right door */ ah: Say[]; letter: string; ask: Ask[]; end: Say
  /** the next time you talk, a day or more after */ later: Say[]
  /** Dorrit, when she hears where it went */ told: Say[]
}

export const STRAYS: Stray[] = [
  { id: 'light', to: 'osric', ink: '#3a4f73', paper: '#efe8d4', stamp: 'sheep', front: ['The Lighthouse', 'Mosswick Lake'],
    back: 'Along the flap, very large: "If nobody is in, leave it by the light."', close: 'Sheep, and woodsmoke. The writing is big, as if somebody were shouting it.',
    out: ['This one\'s quite clear, that\'s what\'s so annoying about it. "The Lighthouse, Mosswick Lake." We haven\'t *got* a lighthouse.', 'There\'s one at the sea, so I sent it there, and it came back with "Not mine" on it, ever so polite.'],
    again: ['It says the lake. I go past that lake twice a day and I\'ve never seen a lighthouse.', 'I\'ve only ever seen it in the mornings, mind. I\'m in bed by nine.'],
    wrong: {
      tilly: ['I have one lamp. I put it out at nine.', 'I can see quite well by what comes in from the pier.'],
      bettony: ['A lighthouse, pet? On our lake? I\'ve a light in the kitchen, but you couldn\'t steer by it.', 'Now, who do we know that\'s up all night?'],
      nettle: ['I don\'t do lighthouses.', 'I do candles. Twenty-two at a time, there\'s one customer. He says sorry to the box.'],
      fennimore: ['I have never sold a lighthouse, my dear, though I have been asked.', 'You want somebody who can be seen from the far shore. I have always taken great care not to be.'],
      marlow: ['From over the water, that. See the size of the writing. Somebody used to shouting.', 'What do they see, from over there? Night, say. Think about it.'],
      barnaby: ['Is it for, um. No. I only steam.', 'From over there I\'d be a cloud. You wouldn\'t write to a cloud. Well. I would.'],
      isolde: ['I was lit from below for twenty-two years. I was never the light.', 'Stand straight when you carry a letter. It is not a tray.'],
      sable: ['There is no lighthouse on the lake. There are twenty-two unlicensed lanterns.', 'I have not looked into the matter. I look *at* it, most evenings.'],
      wick: ['It isn\'t me. I\'ve only the one candle, and that\'s for, sorry, that\'s so that somebody else has something to look at.'] },
    ah: ['I am afraid that there has been some mistake. One keeps a few lanterns, on a pier.', 'From the far side? At night? Do you know, I have never once stood on the far side at night. I have always been over here, seeing to them.', 'Might I trouble you to read it to me? I seem to have the other glasses on.'],
    letter: 'Dear Lighthouse,\nWe are the high farm, across the water. We go in when the last of you is lit.\nMy father says that you are a row of stars. I say that stars do not start on the left.\nOne of you is always late and flickers. We call that one Uncle.\nIs there anybody there? If there is, we will put a lamp in the top window.\nThe Ollerbys',
    ask: [['The one that flickers is the ninth.', ['I have apologised to it every evening for fourteen years.', 'happy|And all that time, over there, it was *Uncle*.'], 7], ['Is there anybody there?', ['Nobody has ever asked me so directly.', 'happy|Yes. Do you know, I believe that there is.'], 8]],
    end: 'You will excuse me if I look at the hills a good deal tonight. I shall try not to wave.',
    later: ['They have lit it. High up on the far side, a little to the right of where I should have put it myself.', 'I raised the ninth, and theirs went out, and then it came on again. I had to go and sit at the end of the pier.'],
    told: ['*Osric.* I told him it was lovely, fourteen years ago, I was only being polite, and it never crossed my mind to tell him it was a lighthouse.'] },

  { id: 'wall', to: 'sable', ink: '#4a4136', paper: '#e6dfcf', stamp: 'wall', front: ['To the Authorities', 'Mosswick', 'Concerning ~~~~~'],
    back: 'A drawing in pencil, neat, by somebody who has built things: a low wall. Something is sitting on it. The rain has been at that.', close: 'Lime and dust. It is heavy for a letter, and a small hard thing slides about inside.',
    out: ['"To the *Authorities*." Well, that\'s about four people round here, if you ask them.', 'It weighs. I had it in the left side of the bag for a week, and I kept going round to the left.'],
    again: ['I tried it on Fennimore first, because it looked like trouble. He was out. I could see his feet.'],
    wrong: {
      tilly: ['I have a wall. It keeps the mill up.', 'Nobody sits on it.'],
      osric: ['I did once work for the authorities. There were a great many stairs, and I do not recall that anybody ever wrote to us about a wall.', 'It is a low one, in the drawing. One could sit on a wall like that for an hour, beside somebody, and not say anything. One does, on occasion.'],
      bettony: ['Oh, I had bother over a wall once, pet. My jars were over the line by a lid.', 'smug|You want the one I paid.'],
      nettle: ['Authorities. That\'s not me. I\'m who they write *about*.'],
      fennimore: ['I never open anything that begins like that, my dear. One learns to be out.', 'There is a person here who would answer to it. She would also correct the envelope.'],
      marlow: ['Wall, is it. Thought it\'d be the bridge.', 'No. Nobody writes about the bridge.'],
      barnaby: ['Is somebody cross? It looks cross. Is it about the, um, the flannel?', 'There\'s something sitting on the wall, look. That doesn\'t look cross. It just looks as if it\'s always there.'],
      isolde: ['I have had one authority in my life, and it was a metronome.', 'Look at the drawing. Whatever that is, it has a very good back. There is only one back like it in the village.'],
      wick: ['It\'s not the clock? It doesn\'t say clock. Sorry. I always think that it\'s going to be the clock.', 'That\'s a nice wall. It\'s dry stone, there\'s nothing holding it. I\'d know it anywhere, I walk round it.'] },
    ah: ['I am the authorities.', 'It has been opened by damp, which is not an offence. You may read it into the record.'],
    letter: 'Sirs,\nThirty years ago I built a wall in your village. I have had news of it since from a man who sells brushes.\nHe tells me that there is a cat on it. He says that she is there in all weathers, and looks at people.\nThat wall was to keep sheep out. It is two feet too low and has never stopped a sheep. I have always thought of it as my one mistake.\nI ask that the cat be allowed to stay. I enclose the last stone, which I had kept.\nJ. Harkaway, waller, retired',
    ask: [['What do you rule?', ['The application is granted.', '...', 'It is granted with costs. I do not know what the costs are. I shall think of something.'], 7], ['He thought that it was a mistake.', ['It gets the sun at ten and it keeps it until four. I built my practice on it.', 'sad|Thirty years. Somebody ought to have told the man.'], 8]],
    end: 'The stone belongs at the left-hand end. I have always thought that there was one missing. I had not liked to raise it.',
    later: ['I have written to the waller, to say that the cat is staying.', 'I signed it "The cat". I have never signed anything so short.'],
    told: ['So it *was* her. She\'ll be pleased. She won\'t say so, but she\'ll sit a bit further along.'] },

  { id: 'goose', to: 'wick', ink: '#2c2c33', paper: '#f1eddf', stamp: 'hinge', front: ['The Inventor of the GOOSE~~~~~', 'Mosswick'],
    back: 'Printed, small and grey: "The Quarterly of Hinges and Latches. Please reply to the side door."', close: 'Sharp and green, like a hedge in June. There is one clear greasy thumbprint, and the flap opens and shuts without any sound at all.',
    out: ['"The Inventor of the *Goose*." I\'ve been looking at people for months, wondering which of them would own up to that.', 'And it doesn\'t rustle. You try it. All my others rustle.'],
    again: ['I held it by the flap and ran the whole of the top lane, and not a sound. I thought I\'d dropped it. Twice.'],
    wrong: {
      tilly: ['I did not invent the goose.', 'It was here when I came.'],
      osric: ['I should be very proud to have invented the goose, but I am afraid that somebody has been before me.', 'It makes no noise, that flap, does it? Everything on the green used to squeak at night. It has been growing quieter for years, one door at a time.'],
      bettony: ['There\'s a bit gone off the end there, pet. It\'ll be goose*berry*. Well, that\'s mine, I make that.', 'smug|Only I never wrote to anybody about hinges. Somebody did, though, didn\'t he? You take it round to him, and don\'t you say I know.'],
      nettle: ['I\'ve three geese. Tin. They don\'t want post.', 'That\'s a trade paper, that. That\'s for somebody with very small screwdrivers.'],
      fennimore: ['I have sold a golden goose, my dear. Twice. I never claimed to have *invented* it. One must leave something for the buyer to work out.'],
      marlow: ['Geese just turn up.', 'Smells of that jam. Not the dark one. The green. I know a fellow who won\'t have it on bread, and he\'s always got a jar.'],
      barnaby: ['Did somebody invent them? I thought that they were, um. I thought it was more of an accident.'],
      isolde: ['I have danced a goose. It is all in the neck, and it is not worth it.', 'Go and open some doors. Ask at the one that does not complain.'],
      sable: ['No patent for a goose has come before me.', 'Somebody has oiled my gate. It used to announce people. I have never established who, and I have not wished to thank them, in case it was illegal.'] },
    ah: ['Is that the *Quarterly*? It\'s come? I\'d stopped, sorry, I\'d stopped looking. I sent them a sample the spring before last.', 'You read it. I\'ll just hold on to the, I\'ll hold on to this.'],
    letter: 'Sir,\nWe thank you for the sample, and beg your pardon for the delay. We tried it on the hinge of the cupboard in which we keep the post to be answered.\nNobody has heard that cupboard since. It was found open in March. Your letter was inside, with forty others.\nWe have tested whale, goose and lard, and something from over the mountains that we do not discuss. Nothing has come near it.\nIs it true that people eat it?\nThe Editors',
    ask: [['It is Bettony\'s, you know.', ['I know. I know that it is. I put "a local preparation". It\'s been on the list ever since, in the first column.', 'I\'ll have to tell her. I\'ll, yes. I\'ll go round to the front, and knock.'], 7], ['Do people eat it?', ['They have it on their plate. And then they all start talking about something else.', 'happy|But it\'s the best thing that anybody\'s made here. It\'s only that nobody had told it what it was *for*.'], 8]],
    end: 'Would you, sorry, would you open that door again? No, there\'s nothing the matter with it. I only want to listen.',
    later: ['I told her. I said, it\'s the hinges, Bettony, it\'s always been the hinges. And she said, "I know, pet. I do mine."', 'happy|So we did her pantry door, the two of us, and then we stood there and opened it about nine times.'],
    told: ['Goose*berry*. It was the *berry* that came off. Oh, I am glad. I\'d got as far as suspecting Tilly.'] },

  { id: 'dish', to: 'bettony', ink: '#5b3d56', paper: '#f3e6dc', stamp: 'plate', front: ['To the one who has my ~~~~', 'by the green', 'Mosswick'],
    back: 'A ring, wine-red, as if something had stood on it for a good while. Inside the ring, in pencil: "washed, thank you"', close: 'Washing soda and plums.',
    out: ['"To the one who has my." And then there\'s a plum on it. My *what?*', 'I knocked at four doors with this, and every one of them looked at the shelf before they looked at me.'],
    again: ['I went home and looked at my own shelf. There\'s two on it that I didn\'t buy.'],
    wrong: {
      tilly: ['I have two bowls. I know where I got them.', 'There was a third. It had jam in it. I took it back, and it came home with jam in it.'],
      osric: ['It will be a dish, I think. I have been returning one since the spring. It is on the hall table with a note on it, and every morning I find that I have gone out by the kitchen.', 'It came with something very dark in it. I ought not to say that I was glad.'],
      nettle: ['Which dish? What colour? Who\'s asking?', 'I\'ve a blue one. It\'s got a chip in. It came round with jam in it, and nobody\'s been for it, so it\'s mine.'],
      fennimore: ['I dine out, my dear. That is to say, I dine at whoever has the door open.', 'One carries back the plate, and it is filled again before one can put it down. I have been trying to return the same one since I arrived.'],
      marlow: ['Eat out of the pan, me.', 'Took her a fish in a dish, once. When he\'d gone, that week. Everybody took something. Got it back full of plum. Haven\'t dared since.'],
      barnaby: ['I\'ve got a, um. It\'s a soap dish. Is it that?', 'Only it\'s got soap in.'],
      isolde: ['I own a cup and a colander, and the colander is only staying with me.', 'Everybody in this village has one dish too many. Nobody will say whose. It is like the end of a tour.'],
      sable: ['The dish on which my jar arrived was returned the same day. I washed it twice.', 'She looked inside, to see whether I had put anything in it. I had not. I have thought about that.'],
      wick: ['I\'ve got nine of hers. You can\'t take back a dish empty, and I can\'t cook, so they\'re, sorry, they\'re on the top shelf. I hear them when the clock strikes.'] },
    ah: ['Give it here, pet. No, you read it, my hands are all over plum.'],
    letter: 'My dear,\nWe brought you a dish, that week when everybody did. It was a pie, I think. You sent it back so quick, and washed, and full of jam.\nI have been meaning to say for four years that it was not our dish. Ours was blue, with a chip in it. This one is better.\nWe have moved down the valley, and I use it every Sunday. I did not like to have it and you not know.\nDoes somebody up there have the blue?\nThe plum was very dark.\nHetty Marsh',
    ask: [['Nettle has a blue one, with a chip.', ['With a, *of course* she has. I took it round to her with my own two hands.', 'happy|Thirteen dishes there were, pet, and I was in no state. I don\'t believe that one single person got their own.'], 8], ['She was polite about the plum.', ['smug|"Very dark." They all say that. You\'d think they\'d had a meeting.', 'Four years, though, and forty miles, and she\'s still being nice about it.'], 7]],
    end: 'I\'ll not go swapping them all back now. They\'ll have settled.',
    later: ['Did you see I\'ve a dish out, pet, by the stall? That\'s the blue. Nettle\'s lent it me. She comes by twice a day to see how it\'s doing.', 'There\'s always something in it, and you just take one. And nobody brings anything back. I\'ve had to write that on, because they will.'],
    told: ['*Bettony.* I\'ve got one of hers on the shelf at home, I\'ve got *two*, I looked straight at them, and I still thought, whose can it be.'] },

  { id: 'seat', to: 'nettle', ink: '#33302a', paper: '#ddcfae', stamp: 'ticket', front: ['The one who kept her seat', 'near Mossw~~~'],
    back: 'Five chairs, drawn with a carpenter\'s pencil. Nine short strokes underneath, in a row. One chair has a cross on it.', close: 'Boot polish and salt. Where the stamp should be there is a ticket from a sale: Lot 14.',
    out: ['He\'s stuck a *ticket* on it, where the stamp goes. "Lot 14." That\'s not postage. I paid it. It was two petals.', '"The one who kept her seat." On what? A *horse?*'],
    again: ['Nine little strokes. That\'s children, that is. There were eight of us and one hairbrush, so I don\'t know who it is, but I know what it was like.'],
    wrong: {
      tilly: ['I sit at the mill. Nobody has ever tried to have it off me.', 'There is a person here who never sits down. I have wondered about it.'],
      osric: ['I had a seat in a department. It was given to a younger man, and I found that I did not mind.', 'That is a ticket from a sale, is it not? Everything out on the grass, and people walking round it. I do not think that one would forget the number, if it was one\'s own grass.'],
      bettony: ['Oh, that\'s a house sale, pet. They put a ticket on everything, bless them. They put one on the cat.', 'Nine in one house, she told me once. She\'d only come in to sell me a spoon. And then she counted my chairs.'],
      fennimore: ['I have tied that ticket to a great many table legs, my dear. In another, never mind.', 'There is always somebody who sits down on something and will not get up. One writes "withdrawn", and one goes and takes an interest in the curtains.'],
      marlow: ['Kept her seat. Not in a boat, then.', 'That one with the cart. Ever seen her sit? She\'ll look at a chair, though. She looks at a chair the way I look at weather.'],
      barnaby: ['I lost mine, at school. I\'d got up to, um. I\'d got up to say something.', 'I never said it, either.'],
      isolde: ['Whoever drew these has sat on every one of them. See how he has done the legs. That one is short.', 'Nine people and five chairs. That is not a family, it is a company on tour. Somebody will have learned to count.'],
      sable: ['Possession. It is the oldest matter there is.', 'I know of one person who would sit on a thing until the law went home. She has been before me with a wheelbarrow.'],
      wick: ['There\'s five chairs. And there\'s nine, look, he\'s made nine marks. That doesn\'t, sorry, that doesn\'t *go*. I\'ll be thinking about that tonight.'] },
    ah: ['Lot fourteen.', 'That was the kettle. Who\'s had our kettle?', 'Read it. Don\'t do a voice.'],
    letter: 'Nettle,\nI got up to fetch the salt. That was all I did. I came back and you were in it, and you never said a word.\nI was cross for about twenty years. Then I had five of my own, and four chairs, and I saw how it is done.\nYou will want to know who got the kettle. I did. It still does not whistle. It goes fff.\nYou owe me nothing. I have been through it.\nPerce',
    ask: [['He says that you owe him nothing.', ['He\'s been *through* it. He\'s kept a book. All this time.', '...', 'So have I. I had it at four petals.'], 8], ['Does it really go fff?', ['It never whistled. Mother said that it was saving itself.', 'I\'ve eleven kettles on this cart. I blow in every one before I buy it. I never knew what I was listening for.'], 9]],
    end: 'Well, go on. You\'ll have things to do. I\'ve got things to do.',
    later: ['There\'s a box going to Perce. By the wheel. Don\'t look in it, it\'s only things that he\'d like.', 'It was a small box. That\'s the third one.'],
    told: ['She\'s got a *brother*. I go past that cart eleven times a day, I say any post, Nettle, and she says who from, and I thought that was a joke.'] },

  { id: 'hat', to: 'fennimore', ink: '#38424f', paper: '#ece6da', stamp: 'hat', front: ['Mr N~~~~~~', 'Valuer of Furniture', 'Last seen going north'],
    back: 'Pressed into the flap, without ink: "Aldous and Daughter, Hatters."', close: 'Felt, and steam. There is money in it, not much. It has been folded into a paper so that it will not clink.',
    out: ['It\'s a Mr N. I\'ve got a Nettle, and she isn\'t a Mister. I\'ve been right through the village for an N.', '"Last seen going north." That isn\'t an address, is it. That\'s somebody standing in a doorway.'],
    again: ['I can tell you who it isn\'t. It isn\'t Fennimore. He never gets anything, I look every morning.'],
    wrong: {
      tilly: ['No. I have one hat. It came with the mill.', 'I do not know any Mister N. I do know somebody who looks round when no one has called him.'],
      osric: ['I did meet somebody who might have valued things. It was on the pier, the night that he arrived. He told me what the lanterns would fetch, each, and then he begged my pardon and said that he had never been in furniture.', 'I had not asked whether he had.'],
      bettony: ['Furniture? There\'s nobody here would have the heart for it, pet.', 'Although. There\'s one who looks *underneath* a chair before he\'ll sit in it. I thought it was manners.'],
      nettle: ['N. That\'s me.', 'Mister. That\'s not me. And I don\'t value things, I price them. Valuing\'s when you turn it over first. You\'ve seen him do it.'],
      marlow: ['We\'re north, if you\'re from the coast.', 'Fellow came up that road six years back, with four cases. Carried them as if they were heavy. I\'ve carried cases.'],
      barnaby: ['Somebody valued my bench once. He just looked at it, and he said, "Elm. Forty years. One careful owner." And then he went, um, he went quite pale.', 'It wasn\'t a Mr N, though. He\'s got a much longer name than that.'],
      isolde: ['A man in a new hat holds his neck differently for a week. After that it is the hat\'s neck.', 'There is one here who never got to the end of the week.'],
      sable: ['There is no Mr N in the register. There is one name in it that has always seemed to me to be in very new ink.', 'I did not enquire. He had such a nice hat.'],
      wick: ['It\'s come all that way to be for nobody. That\'s, sorry, I find that very hard. Could you try everybody? Could you try them twice?'] },
    ah: ['I am not acquainted with the gentleman.', '...', 'You had better put it down here, my dear. No, under the cloth. One has customers.', 'Or read it to me. Quietly. I should like to be looking at something else.'],
    letter: 'Dear Sir,\nSix years ago, on a wet Monday, you bought a hat out of our window, and you left without your change. Four petals are enclosed.\nWe ought to tell you that it was not for sale. It was there to keep the sun off the gloves.\nMy daughter was going to run after you. But you had stopped across the street to look at yourself in the glass, and she came back in. She said, let him have it.\nWe hope that it has held its shape.\nAldous, Hatter',
    ask: [['It has held its shape.', ['It has, has it not? I have it steamed.', 'One walks out of a shop as somebody else, and one thinks, thank heaven, nobody has *noticed*. And there was a girl at the door.', 'happy|She noticed. And she let me have it.'], 9], ['What shall I tell Dorrit?', ['Tell her that it was for a gentleman who has gone north.', '...', 'And you might tell her that he was extraordinarily glad to have it.'], 8]],
    end: 'Four petals. I shall never spend them. I should not know how to begin to value them.',
    later: ['You will have seen that I have put up a hook, my dear. By the table. One ought to have somewhere to hang a thing, if one is, for the moment, stopping.', 'There is a letter on it, yes. It stands for "Nice hat".'],
    told: ['"A gentleman who\'s gone north."', '...', 'Was he glad, though? No. Don\'t say who. I\'m not asking.', 'It\'s only, there\'s a card I send to somebody, at midwinter, and I think I\'ll do him a better one this year.'] },
]

/** The first time you ask to try one. */
export const OPEN: Say[] = ['You? Well, *I* can\'t, it\'s against about four regulations. But you don\'t work for us. You\'re not against anything.', 'There\'s six where I think it might be somebody here. I\'m not allowed to think. So you\'ll have to.', 'One at a time. And don\'t go knocking at every door with it, I\'ve done that, they only get hopeful. You *look* at it. It\'s all on the outside, if you know people.']
export const ASKS = { first: 'Could I try to deliver one?', next: 'What else is in the drawer?', back: 'I cannot find who it is for.', show: 'Could this letter be yours?' }
/** When the six have gone, before and after she has had her own idea about the others. */
export const LAST: Record<'before' | 'after', Say[]> = {
  before: ['That\'s the six. There\'s nobody here that the rest of them could be for. I\'ve looked and I\'ve looked.', 'I don\'t like shutting it now. It never used to bother me, shutting it.'],
  after: ['That\'s the six. The others are my department, I\'ve got my own way with those.', 'You\'ve ever such a good eye for an outside. If I ever have a day off, I\'m not saying I will, but if I do.'] }
