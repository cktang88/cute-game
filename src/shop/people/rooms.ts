/** Two rooms you may walk into (built in src/house): being asked in, and what they say about what you did there. Each once, told by asides.ts. */
import type { Ask, Say } from './types.ts'
/** Keepers whose door stands in the village by now. House adds them; nobody is asked into a room that is not there. */
export const doors = new Set<'wick' | 'sable'>()
/** Wick, when somebody takes the other grip of the big clock's handle; one after the other, and then the last again. Built in src/house/clockroom.ts. */
export const GRIP: Say[] = ['Oh. That\'s, yes. That one\'s for you. It\'s got two, it was always, sorry. Round we go.', 'I\'ve been doing it from the middle. You can do it from the middle.', 'It\'s a lot quicker, isn\'t it. I\'d stopped noticing that it was slow.']
export const ROOMS: Record<string, { say: Say[]; ask: Ask[] }> = {
  // sets `room-wick`
  up: { say: ['You could come up, if you like. Behind the clock. It\'s the door of the Post Office, and then the ladder. I\'ve left it open a, I haven\'t forgotten it. It\'s on purpose.', 'There\'s two benches. One\'s got a sheet on. You needn\'t mind the sheet.'], ask: [
    ['I\'d like to see the clocks.', ['There\'s a few. They\'re all, well. You know what they are. Seven minutes.', 'One of them\'s stopped. I can hear it. You\'d think you couldn\'t, with a stopped one, but it leaves a gap.'], 7],
    ['What is under the sheet?', ['His. The cases. I dust round it.', 'I did go under once, for a screw. I said sorry to it.'], 7]] },
  // `rw-right`, before Ivo is home
  truth: { say: ['I went up to dust, and there\'s a clock on Ivo\'s bench that\'s telling the *truth*.', 'It gave me quite a, I stood there, and it was seven minutes later than I was.'], ask: [
    ['Shall I set it back?', ['No. No, leave it. I\'ve moved it to where I can see it from my supper.', 'It\'s only the one. I thought I\'d find out what one feels like.'], 8],
    ['Somebody had to go first.', ['That\'s what I, yes. And if it\'s got to be one of us, let it be the clock.', 'happy|I\'ve told it that it\'s doing very well.'], 8]] },
  // `rw-slow`, before Ivo is home
  slow7: { say: ['You wound his clock. And you did it *slow*. You didn\'t ask, you just set it with the others.', 'So if he walks in, they\'ll all tell him the same thing. I hadn\'t thought of that one. It would have given us away.'], ask: [
    ['He might walk in.', ['happy|He might, mightn\'t he. I think that about eleven times a day.', 'I\'ll oil the stairs. No. I\'ll leave the stairs. I\'d want to hear them.'], 8],
    ['Was it the right thing to do?', ['No, it\'s wrong. It\'s wrong by exactly seven minutes.', 'happy|That\'s very hard to do. Thank you.'], 8]] },
  // sets `room-sable`
  file: { say: ['There is a door with my name on it. You may go through it. I am told that this is usual between neighbours.', 'You will find two chairs. The second one is for the file.'], ask: [
    ['I will come by.', ['You need not knock. I shall have heard you on the step, and after that a knock is only repetition.', 'The window does not open. Do not concern yourself with it. I have not.'], 7],
    ['What is in the file?', ['One ruling. It is not thick. I gave it a chair so that I should always know where it was.', 'You may move it, if you wish to sit. Nobody has yet asked.'], 7]] },
  // `rs-window`
  window: { say: ['Somebody has opened my window.', 'I had understood that the frame was swollen. I had understood it ever since the night of the complaint.'], ask: [
    ['Does it let the cold in?', ['It does. It also lets in the frogs, and Osric clearing his throat, and a cart that wants grease.', 'I lay and put them in order. I was asleep before I had finished.'], 9],
    ['Shall I shut it again?', ['You will do no such thing.', 'I have only now worked out which of those noises are missing.'], 9]] },
}
