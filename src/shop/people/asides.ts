/** What the neighbours and Pell say, once, about something you have done elsewhere: the Saltings' boat, its salt, the beacon; the birds of Hushwood and the kite at night. The words only; when is in src/shop/asides.ts. Plan: docs/refs/almanac.md. */
import { ROOMS } from './rooms.ts'
import type { Ask, Say } from './types.ts'

export const BIT: Record<string, { say: Say[]; ask: Ask[] }> = {
  ...ROOMS,
  standing: { say: ['There\'s, um. There\'s somebody standing up in the snow at Snow Cross. I said good morning.', 'He looked cold. Then I thought, no, he\'s, that\'s how he\'s meant to be.'], ask: [
    ['I made him.', ['happy|Did you? You\'ve got him just right. He looked as if he was about to remember something.'], 7],
    ['Did he answer?', ['No. But he let me finish.'], 6]] },
  race: { say: ['Ten gates. I heard. What did you do it in? Don\'t tell me.', 'There\'s a time up there on the post. Seventeen. In big figures, so that people can see it.'], ask: [
    ['Who timed it?', ['I did.', '...', 'I counted. I\'m *good* at counting.'], 7],
    ['I shall try again.', ['You do that. I might be up there. I might be standing by the last gate, with my eyes shut, counting.'], 6]] },
  downhill: { say: ['Somebody tells me that there are fourteen lanterns up there, down the whole length of a hill, and that you lit every one of them without stopping.', 'I have never lit a lantern at more than a walk.'], ask: [
    ['You would like it.', ['I believe that I should. I should only be very worried about the ninth.'], 7],
    ['They light as one goes past.', ['surprised|Do they? One does not have to ask them?', 'I shall not mention it to mine.'], 7]] },
  parasols: { say: ['You\'ve got the parasols up. I saw stripes, over the fountain, and I thought, that\'s never the *tearoom*.', 'happy|I came out without my apron to look. I\'ve never been out without my apron.'], ask: [
    ['I have not poured anything yet.', ['No, pet, and you\'ll spill the first one. Everybody\'ll say how nice it was.'], 6],
    ['Who had it before?', ['A Mrs Plumb, for a bit. She could make anything but change.', 'I\'ve still got a spoon of hers. I\'ll bring it back. I\'ll bring it back *full*.'], 6]] },
  menu: { say: ['The tearoom is open. I have been past it four times to be certain.', 'There used to be a table there which nobody else sat at. It was not reserved. It was understood.'], ask: [
    ['It is still yours.', ['I have not asked for it.', 'smug|The one on the left. It has the sun until four.'], 8],
    ['What did you use to have?', ['Tea. She would put the jug beside the cup and say nothing about it.', 'I should not like that to be lost.'], 7]] },
  spoons: { say: ['I hear you\'ve got the tearoom. How many spoons?', 'Count them tonight. Then count them again when Fennimore\'s been.'], ask: [
    ['Will you come?', ['I\'ll come when it\'s busy. I like to see what people leave.', 'And I\'ll *pay*. You can tell people that I paid.'], 6],
    ['You could sell me some.', ['I could, couldn\'t I?', 'happy|They might look a bit familiar.'], 6]] },
  table: { say: ['One does not wish to presume, but I walked past this morning and there was somebody *in* there, drinking something, and looking out.', 'I had grown used to seeing it with the chairs up.'], ask: [
    ['Come and look out of it yourself.', ['I believe that I shall. I might even sit where somebody could see me.'], 7],
    ['Was it Bettony?', ['It was. She waved. I looked behind me, and it was *me*.'], 6]] },
  boat: { say: ['You\'ve been out to her. There\'s sand on you.', 'Presently. That\'s her name.', 'She\'s not a wreck. She was waiting on the tide.'], ask: [
    ['And you?', ['Set her down at low water. Went home for my supper. Said I\'d be back with the tide.', 'Then there wasn\'t one. Didn\'t know how to put it to her.'], 6],
    ['Somebody is still aboard, with a lamp.', ['Is there.', '...', 'I\'ll take a cloth down. Sunday.'], 6]] },
  wet: { say: ['Water\'s round her again. Twice a day.', 'Boards take up, once they\'re wet. Hole\'s a hole. Rest of her\'s closing. Give it time.'], ask: [
    ['Will she float?', ['No.', 'happy|She\'s not asking to. She\'s got her feet wet.'], 5],
    ['You went down to her.', ['Sunday. Took a cloth.', 'happy|Sat in her a bit. Didn\'t go anywhere. Nobody minded.'], 6]] },
  flat: { say: ['You have been out on the flats. My salt used to come from there, off the marsh.', 'I have not had any for years. The bread stands up, and it tastes of nothing at all.'], ask: [
    ['I could look at the salt pans.', ['Could you?', 'I should not know what to do with my face.'], 5],
    ['Is it as bad as that?', ['Bettony says that it is very *quiet* bread.'], 3]] },
  bread: { say: ['What is that on your paws?', 'Salt.', 'There is no salt in my bread. There has not been, since the marsh stopped. I thought that it was my hands.'], ask: [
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
    ['I only wanted to see it burn.', ['Then it was lit for its own sake. I should think that it is not used to that.', 'happy|Everybody was in, all the same. It is a very truthful fire.'], 0]] },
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
  // a line on a sail (boats.ts)
  right: { say: ['There you are. Sit down. No, don\'t get up.', 'I had it out of the fountain with a ladle. "Nothing is the matter." Well, nobody *writes* that, pet, do they?'], ask: [
    ['Nothing was the matter.', ['And you put it on a *boat*.', 'happy|I know. I know, pet. I just think that if you say it to a boat, you can say it to me, and I\'ve got a kettle.'], 8],
    ['It had been a long day.', ['There. That\'s all it wanted. You could have put *that*.', 'It would\'ve gone on the sail. I\'d have come just the same.'], 9]] },
  morning: { say: ['A boat was found in the fountain. It said good morning.', 'I replied. It seemed to be addressed to whoever was responsible.'], ask: [
    ['You wrote that it had been checked.', ['I went outside and looked at it. It took some time.', 'happy|I had not looked at one all the way round before. I shall do another.'], 7],
    ['Is it allowed?', ['There is nothing about boats. I read the whole of it, twice, and there was nothing about boats.', 'I have decided to leave it like that.'], 6]] },
  anybody: { say: ['Did you, was that you? The boat. "Is anybody there."', 'I stood there with the pencil for the whole of my lunch. Sorry. It\'s such a big question, on such a little sail.'], ask: [
    ['You said yes.', ['I did, didn\'t I? I put yes, and then I put sorry, and then I thought, no, leave the yes.', 'happy|It was true, was the thing. I looked round, and I was.'], 8],
    ['You could send one yourself.', ['What would I put?', '... Oh. I could just put what time it is. No. No, I couldn\'t.'], 6]] },
  aloud: { say: ['Sorry, can I, it\'s quick. It\'s Barnaby. I\'d like to say good morning to Barnaby.', 'Only that. He starts, and I start, and I say sorry, and he says no, um, you, and then it\'s the afternoon. It\'s been like that since the spring.', 'You know the little boats, at the Aqueduct? They come down to the fountain, in the end. A boat wouldn\'t start again.'], ask: [
    ['Then write it on a sail.', ['What if nobody looks at them? What if it only goes round?', 'Would you send one first? Put anything. If somebody answers yours, then I\'ll, sorry. Then I\'ll do mine.'], 6],
    ['I could tell him for you.', ['No. Thank you. It\'s got to be me that says it. I\'ve practised.', 'But would you send a boat first? Put anything. If somebody answers yours, then I\'ll know that they get there.'], 6]] },
  sent: { say: ['Yours got there. Somebody had turned it over and *written* on it. I was only passing. I passed four times.', 'So I\'ve done it. I\'ve sent mine. "Good morning, Barnaby." It\'s got his name on it and everything.'], ask: [
    ['Has he found it?', ['He came by just now, and he said, "Good morning, Wick." All of it. Straight off.', 'happy|I said it back. And then we both just stood there, because we\'d never got as far as what comes next.'], 10],
    ['You didn\'t put sorry?', ['Only small. On the underneath.', 'happy|He said good morning to me just now, all of it, straight off. And then we both just stood there. We\'d never got as far as what comes next.'], 10]] },
  got: { say: ['I had a boat. It said good morning. It had the, um, the whole of my name on it.', 'I read it standing in the fountain. I hadn\'t meant to be in the fountain.'], ask: [
    ['Did you write back?', ['I got as far as "The boat, being mostly", and then it, um. It went.', 'happy|He came all the way up to ask me how it finished.'], 9],
    ['It was from Wick.', ['I know. There was a sorry on the underneath.', 'happy|I\'ve put it by the towels. I say it back to him in the mornings, when I do them. And then I go down and say it again.'], 9]] },
  lamps: { say: ['Were you on the pier? Then you will have seen them come out. I do hope that I did not take a liberty.', 'They were arriving *without lamps*. Six small boats, in the dark, and nobody expecting them.'], ask: [
    ['It was you with the night-lights.', ['One had a box of them. One had been keeping them for, well, one had been keeping them.', 'happy|I wade in at dusk, and I begin with the smallest. It takes no time at all. I have started to look forward to my wet feet.'], 9],
    ['Who sends all of them?', ['I have never looked at the sails. It seemed to me to be rather like reading a postcard.', 'Though there is one with a good deal of flour on it.'], 7]] },
  // the steam room (play/steam.ts)
  room: { say: ['There\'s a room up at mine, the one with the, um. With the door. I hang two towels out by it, every evening.', 'They\'ve been dry a long while. I still fold them.'], ask: [
    ['Why is it locked?', ['Isolde has the key. She said that they were slouching.', 'I was. I was slouching. I didn\'t know that it showed.'], 3],
    ['Who are the towels for?', ['Whoever, um. Nobody, so far.', 'But I put out two, so that it wouldn\'t have to be one person on their own.'], 4]] },
  grate: { say: ['I wasn\'t in any steam room.', 'If I was, I was warming my paws. She can keep her ruling. It\'s a good bench.'], ask: [
    ['You sat next to Sable.', ['It\'s a narrow bench.', 'She takes the cold end. I noticed. I\'m not saying anything, I only noticed.'], 4],
    ['What about the cart?', ['We didn\'t get any further with the cart.', 'I\'m not *getting* any further with it. I\'d have to stop going.'], 4]] },
  nineteen: { say: ['I sat down. In the steam room, next to Marlow, I had two minutes, and then I looked and I\'d had *seventeen*.', 'I\'ve never had seventeen of anything.'], ask: [
    ['What did you talk about?', ['Nothing. He says *mm*. It\'s ever so restful, you don\'t have to hold the other end up.'], 4],
    ['Was nobody waiting?', ['Everybody was waiting. They\'d gone out to see why I was late, and then they\'d met each other, and nobody had even looked at the time.'], 5]] },
  nail: { say: ['The steam room is not locked any more. I have taken the nail out of my wall.', 'I had been looking at that nail.'], ask: [
    ['Are they still slouching?', ['All of them. Like washing.', 'happy|I have decided that it is a stretch.'], 5],
    ['You made room for Barnaby.', ['He had stood in that doorway for five evenings, with his shoulders up about his ears.', 'One cannot watch that. I showed him where to put them down.'], 6]] },
  towels: { say: ['I\'ve had to buy towels.', 'happy|I went into Nettle\'s, and I said, um, I said, *several*.'], ask: [
    ['They moved up for you.', ['I had something ready, for if they didn\'t. I was going to say that I\'d only come about the grate.', 'I didn\'t need it. I\'ve still got it, if you\'d like it.'], 7],
    ['What does it smell of now?', ['Lavender. And wet fur. And somebody\'s supper.', 'I thought that I\'d only like the lavender.'], 6]] },
  // the other side of the record (play/tune.ts): one waltz, and then yours, and who has it how
  waltz: { say: ['I own one record, and there is one waltz on it. I have danced this whole valley through that waltz, and by now it goes on without us.', 'It has another side. The other side has the same waltz.'], ask: [
    ['I could make up a tune.', ['Then make it at the Listening Stones, where it must stand up on its own. And hum it to the Grotto afterwards. The Grotto is an honest teacher.', 'happy|I will leave the lid open.'], 6],
    ['I like that waltz.', ['I love it. I have worn the middle out of it.', 'But if you should ever find yourself at the Listening Stones with three notes to spare, do not waste them.'], 5]] },
  pan: { say: ['I\'ve put words to that tune of yours, pet, I hope you don\'t mind. It got into the kitchen, and it wasn\'t doing anything.', 'It\'s about a saucepan. It was going to be about love, only I was holding the saucepan.'], ask: [
    ['How does it go?', ['"Oh, who\'s had the lid of my second-best pan." And then there\'s a verse where she finds it, and I can\'t get through that one, pet, I have to stop stirring.', 'happy|The whole of Friday\'s caught on the bottom. I ate it anyway. I was still singing.'], 7],
    ['It was about something else.', ['Was it, pet? What was it about?', 'No, don\'t say. You\'ve gone pink. I\'ll have the pan, and you have the other thing, and we\'ll both sing it.'], 8]] },
  echo: { say: ['May one ask you something rather delicate? You have not, by any chance, heard anybody out here of an evening? Singing, if one could call it that.', 'There is a good deal of echo under the pier. One would not like it to be put down to a person.'], ask: [
    ['It was very good.', ['surprised|Was it? Oh. One had thought that the second half was perhaps a little ...', 'happy|I do it low, for the water. I had not supposed that there was anybody else in.'], 9],
    ['I heard nobody.', ['That is extremely kind of you. I do not think that it is true.', 'happy|I shall go on, then, and I shall stand a little nearer to the shore.'], 9]] },
  note: { say: ['That tune. I\'ve got the one note.', 'It\'s the last one. Rest of them go all round the houses. I\'m there already.'], ask: [
    ['How do you know when to start?', ['Don\'t. I just start.', 'happy|They come round to it. You can see them hear me, and slow down.'], 7],
    ['You could learn the others.', ['Could do.', 'Wouldn\'t want to leave that one on its own, though.'], 7]] },
  sixth: { say: ['It\'s the sixth note. In your tune. I can hear it coming, and I think, what if I get it, and then it\'s, it\'s gone past.', 'So I go back. I know where everything is, in the first five.'], ask: [
    ['Let\'s do the sixth together.', ['Now? Sorry. All right. One, two, three, four, five,', 'surprised|...', 'happy|That was it. That was *six*. It isn\'t even, it\'s only the next one.'], 10],
    ['Five is plenty.', ['Is it? Because I\'ve, there\'s a hinge I do that\'s exactly five long. It swings on the last one.', 'happy|I\'ll stop saying sorry to the sixth, then. I\'ll just wave.'], 8]] },
  jars: { say: ['Somebody has told Dorrit that I hum. I want to know who.', 'I was counting. That tune comes out even with a shelf of jars.'], ask: [
    ['It was me.', ['I thought so. You looked at me on the road.', 'Well, you can tell Dorrit it\'s counting. And if she wants to know what I\'m counting, she can come in and hold the lid.'], 7],
    ['How do the jars come out?', ['One over.', 'happy|So I do it again. I\'ve done that shelf every night this week. They\'re very clean.'], 8]] },
  slow: { say: ['I\'ve been trying to write the, um. The words for your tune. The first part\'s full, Bettony has a saucepan in it.', 'But there\'s the bit at the end, where it goes slowly. Nobody\'s put anything there.'], ask: [
    ['What would you put there?', ['"And so to", um. I had "and so to bed", and I had "and so to bread".', 'happy|And then I left it empty, and Tilly breathed in just there, and Marlow did. I think that\'s what it\'s for.'], 9],
    ['The Grotto made that part.', ['surprised|By itself?', 'Then it may have words already. I\'ll go and, um. I\'ll go and be quiet at it.'], 8]] },
  heard: { say: ['I have received a complaint. The whole valley is humming, and no two of them agree.', 'I walked every lane, in order to hear the evidence. It took the better part of an afternoon. I did not hurry.'], ask: [
    ['Who complained?', ['I did. I had the tune as far as the turn, at two in the morning, and it would not turn.', 'happy|The complainant has been advised to go to Isolde\'s, and hear it through to the end. She has been twice.'], 8],
    ['Will you forbid it?', ['Which one? There are eight. I should have to forbid them one at a time, and I should have to hear each of them first.', 'smug|I am beginning with Osric. He has not been told. I sit behind the third lantern.'], 8]] },
  // the cheese behind the red door (world/wide/reddoor.ts)
  cheese: { say: ['That is cheese.', 'It is older than my yeast.'], ask: [
    ['It would go with the bread.', ['Cut it thick. I will get the bread.', 'happy|...', 'happy|I will be some time.'], 7],
    ['There are nine of them.', ['Nine wheels.', 'Who is turning them? Somebody has to turn them.'], 4]] },
  ledger: { say: ['You have had the cellar open. Then you will have read the ledger. That is my hand. I had hoped that it might pass for somebody else\'s.', 'The sheep had taken to standing by the door in a way that I did not like. So I hung the key where no sheep could reach it, and I went home very pleased, and then I wanted some cheese.'], ask: [
    ['You could have flown a kite.', ['surprised|One can fetch a thing down with a *kite*?', 'I own a kite. I have been keeping the rain off the oil with it.']],
    ['I have turned them for you.', ['happy|All nine? Then they have been *received*.', 'I have thought of them on a good many evenings. I thought, they will all be lying on the one side.']]] },
  // the row of lamps (explore/places/crabcave.ts)
  lent: { say: ['Had six floats on the net, once. Green glass. They show up a long way, of a night.', 'I\'d come in late, and there\'d be somebody on the bank, counting. "Six. That\'s Marlow in."', 'Sea went out, and they went with it. Nobody\'s counted me in since.'], ask: [
    ['Who did the counting?', ['Whoever was up. Bettony, mostly. Kettle\'d be on by the fourth.', 'I still come in. It\'s only quiet.', 'Pell might have seen them go. Pell sees everything go.'], 6],
    ['Which way did they go?', ['Out past the light. I didn\'t look.', 'Ask Pell. Pell\'ll have looked.'], 6]] },
  five: { say: ['That\'s five.', '...', 'Not in my hands. They\'re wet. There\'s a line on the bank. Hooks on it.'], ask: [
    ['Crabs had them. They dusted them.', ['Dusted, were they.', 'All that time, I thought it was the sea.'], 7],
    ['Weren\'t there six?', ['There\'s six hooks.', 'Go on. You\'ll see.'], 5]] },
  six: { say: ['Six.', '...', 'Saw you hang them. Didn\'t like to come out while you were counting.'], ask: [
    ['You kept the sixth.', ['Somebody had to stay in.'], 8],
    ['They look well there.', ['happy|They do.', 'Look back from the bridge, after dark. That\'s where you see them from.'], 8]] },
  order: { say: ['Hung them up. Sat down to my supper.', 'Heard somebody, on the bank. "One, two," all the way along. "Six. That\'s Marlow in."', 'Didn\'t look out. Let her think I hadn\'t heard.'], ask: [
    ['Bettony?', ['Kettle was on before I\'d got my boots off.', 'happy|That\'s all they were ever for.'], 9],
    ['Who puts them in order?', ['Not me. I hang them how I like them.', 'Got a small claw, whoever it is. I\'ve left a board down, for its feet.'], 8]] },
  counted: { say: ['I looked out of an evening, pet, and there were six green lights by the river, and I\'d said it out loud before I knew. "That\'s Marlow in."', 'I hadn\'t said that in, well. I went straight in and put the kettle on.'], ask: [
    ['He heard you.', ['He never. Did he say?', 'happy|Don\'t let on that you told me, pet. I\'d only go shy, and then I\'d stop.'], 9],
    ['He never said that he missed it.', ['Well, he wouldn\'t. He\'d say that the river was quiet.', 'And I\'d say, is it, and I\'d give him a second cup. That\'s a whole conversation, that is, with him.'], 8]] },
  dim: { say: ['May one ask, did you go right to the *back* of the Grotto? There is a passage there. It is the only part of the place that does not glitter.', 'Somebody used to go in, of an evening, with a small box of tools. I stood at the mouth of it once and asked whether they were quite all right in there, and a voice said that it was not so bad.', 'sad|I did not go in after them. I had not brought a lantern, you see. I have thought about it a good deal since.'], ask: [
    ['Who was it?', ['I am ashamed to say that I did not ask. One could hear that they were busy.', 'If you should ever go in, I would be so glad to hear that there was something to sit on.'], 5],
    ['I could go and look.', ['happy|Would you? It is very dark. It would want a light that does not mind going *first*.', 'And if there is anything in there to sit on, do tell me. I have worried about that most of all.'], 7]] },
  wall: { say: ['Forgive me. Somebody has mentioned a bench, at the dark end of the Grotto, and a moth.', 'I had made up my mind that they must like it dark. It is a convenient thing to believe, when one has not brought a lantern.'], ask: [
    ['It wasn\'t so bad, in the end.', ['They did *not* mind the dark, then.', 'happy|I am so relieved. I had been minding it for them.'], 8],
    ['Ansel says sorry on the wall.', ['Does he. I do beg everybody\'s pardon as a matter of course, but I have never thought to do it in *stone*.', 'How very lasting. I shall have to be careful what I am sorry for.'], 7]] },
  flag: { say: ['Below my door there is a red flag, on a mast. Under the flag there is a glass on a stand.', 'The glass is not for ships. I have it turned on the sand, on one boat. She has been out there since the last evening, and I look in on her at nine.'], ask: [
    ['Can I walk out to her?', ['You can. At present it is all sand. Look through the glass, and then walk where it looks.', 'If anybody should be aboard, please say that I asked.']],
    ['Whose boat is it?', ['I know who left her. I have him down as expected.', 'I would sooner that you met her first. One should not hear about a boat from a lighthouse.']]] },
  row: { say: ['Five green lamps. I can tell you about those. It was the last evening, and they were going out with the water, quite close together, towards the white cliff.', 'I wished them a good evening. I had nobody down as expected, so I did not ask.'], ask: [
    ['Lamps, all by themselves?', ['I did wonder. They bobbed. A lamp does not, as a rule.', 'There is a row of small lights by that cliff now, after dark, in order of size. It is *very* tidy. I believe that somebody is looking after something.']],
    ['What is there, at the white cliff?', ['After dark there is a row of small lights, in order of size. I have watched it a good deal.', 'It is *very* tidy. I believe that somebody is looking after something.']]] },
}

/** What comes with it, for the bench: a design (jewelry/designs.ts) and the words it is handed over with. Said only to somebody who does not know the design yet. */
export const GIFT: Record<string, { design: string; say: Say[] }> = {
  wet: { design: 'lock.fish', say: ['Here. Drew you a fish. For the bench.', 'It\'s the one I didn\'t catch. So I had a good look at it.'] },
  oven: { design: 'brooch.spray', say: ['Oh, and pet, this is what I put on the top of the pie. Three flowers and a leaf. You could do that in silver, couldn\'t you? Mine always get eaten.'] },
  jay: { design: 'brooch.fibula', say: ['And since we are being respectable: a drawing, my dear. The oldest pin there is. It has held up the trousers of three empires.', 'You may have it. I have had to rely on it once myself, and I should like somebody to know how it is done.'] },
  pending: { design: 'brooch.moth', say: ['There is always one moth, at my lamp, while I count. I have drawn it so often that I believe I could do it with my eyes shut.', 'Would you care to have this one? It is from a very clear night.'] },
  bow: { design: 'brooch.bow', say: ['And here. That\'s how I tie the string on the round, twice about and a bow, I\'ve drawn it on the back of a card.', 'You could make that. In silver. Then there\'d be *one* that never came undone.'] },
}
