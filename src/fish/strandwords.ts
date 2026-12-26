/** The Long Jetty: everything that is said or written there. Merrin lives in half a boat and believes that the whole thing was Merrin's own doing, as one does here.
 *  Voice: short, exact, a little ashamed of being so exact. Counts things. Never sounds like Marlow (who leaves words out) nor like Pell (who confirms them). */
export type Bit = [string[], [string, string[]][]?]
export const FIRST = 'To whoever has the lamp on the long jetty.\nI rowed for it one Thursday, and it went out. I had come a good way by then, so I turned round. I have thought since that perhaps I was expected to knock.\nIs anybody there? A light would do.'
export const MEET: Bit[] = [
  [['Mind the third plank. It is the only one I have not counted yet.', 'Merrin. I live in the half of the boat that floats least.'], [
    ['Is that your jetty?', ['I built it. Two hundred and six planks. It was to be shorter, but one keeps thinking that the next plank might be the one that gets somewhere.']],
    ['Is that your boat?', ['The top of it is my roof. The bottom of it was no good for anything else.']]]],
  [['There is a rake by every patch of bright sand. There is a boat, called *Not Far*. Take whichever you like. I have had them to myself for seven years, and that is long enough for a rake.']],
]
export const SHOWN: Bit[] = [
  [['surprised|Where did you... on the tide line. Of course. I never look at the tide line. I look at the end of the jetty.', 'There was a lamp there. One Thursday I was tired, and I thought, nobody is coming tonight, and I put it out at nine instead of ten.', 'sad|Somebody was *rowing*.'], [
    ['You could not have known.', ['No. I have told myself so, every night at nine, for seven years. It is a good argument. It has not helped once.']],
    ['Then let us light it.', ['surprised|Just... light it. I had got as far as being sorry. I had not got as far as that.']]]],
  [['The three panes went in a storm: green, blue and amber. They will be in the bright sand, where the rakes are. One to a patch, if the sea is as tidy as I think it is.']],
]
export const PANES = (n: number) => n >= 3 ? 'All three. They go into the lamp, at the very end. I would come with you, but I should only count.' : `${['Three panes', 'Two panes', 'One pane'][n]} to go. The bright sand, where the rakes stand. Rake where it glints.`
export const DUSK = 'It is in. It wants the dark now. Any time after seven will do. I used to stop at ten. I will not stop at ten.'
export const ROW = 'Something *answered*. Did you see? Out beyond the end of the jetty. The boat is where it always is. I would row, but I am holding on to this post.'
export const REPLY = 'To the lamp on the long jetty.\nThere you are.\nI was ashamed of having turned round, so I left a light of my own out here, in case you should ever look. Then I thought that you might think it was a star, and I have worried about that as well.\nPlease keep this one. I have another. I shall look for yours at nine, and also at ten.'
export const AFTER: Bit[] = [
  [['happy|"Also at ten." Read me that again. No. I have it.', 'So they thought that *they* had been rude, and I thought that I had. That is seven years of two people being polite in the dark.'], [
    ['Will you row over?', ['One of these evenings. I should like to get used to being expected first.']],
    ['You could write back.', ['happy|I have. Eleven times since you sat down. One of them is quite short.']]]],
]
export const DAYS = [
  'I left it burning until half past ten. Nobody told me to. I felt like a pirate.',
  'Two hundred and seven. I found one under the hut. I have put it on the end, so we are a plank nearer.',
  'There are mackerel off the end by day. After dark there is something round and very large, and we nod to each other.',
  'The other light went up and down twice last night. I think that is a laugh. I did it back, in case.',
  'I have stopped going to the window at nine. I sit outside now. It is the same thing with better air.',
]
/** One every other morning, once both lamps burn. */
export const POST = [
  'To the lamp. It was foggy, and I could only see you as a sort of warm place. It was enough to steer by.',
  'To the lamp. I baked. It did not float. I will think of something else.',
  'To the lamp. A seal has been asleep on my step since Tuesday. I have been going out by the window.',
  'To the lamp. You were lit until eleven. I noticed, and I was very pleased, and I went to bed later than I should have.',
  'To the lamp. I have a chair here that nobody sits in. I only mention it as a fact about the chair.',
  'To the lamp. I have looked up how far it is. It is not far.',
]
