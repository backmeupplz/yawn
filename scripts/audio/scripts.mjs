// What Yawn's own sessions say, and who says it. Every word is ours: the techniques (body rotation, long exhales,
// breath counting, the eye-roll induction, a divided screen, counting back) are public, no text of Dr. Spiegel,
// Reveri, the Huberman Lab or anyone else is used. The titles and descriptions are in i18n/sessions/en.json.
//
//   # Name      starts a chapter; `# Name @3` records it with seed 3 (another take)
//   ~12         about twelve seconds of silence; build.mjs stretches all of them alike until the length is exact
//   the rest    one thought per line, read in one go together with the others of its chapter

// Library voices on ElevenLabs: slow, low and soft ones only.
export const VOICES = {
  theo: { name: 'Theo', id: 'UmQN7jS1Ee8B1czsUtQh' }, // "Theo Silk", British, very low
  rowan: { name: 'Rowan', id: 'xzZRXG86mSM3naOyL9fa' }, // British, breathy, a little higher than Theo
  renee: { name: 'Renee', id: 'mgpcWiEXIWuENJCy8ADX' }, // American, low and level
  rainbird: { name: 'Rainbird', id: 'bgU7lBMo69PNEOWHFqxM' }, // British, velvety
  charlotte: { name: 'Charlotte', id: 'uhYnkYTBc711oAY590Ea' }, // Australian, soft and dark
};

export const SESSIONS = [
  // ---------------------------------------------------------------- NSDR
  {
    id: 'nsdr-2-warm-stone', pillar: 'nsdr', minutes: 2, voice: 'charlotte',
    text: `
# Down
Lie back, wherever you are. Pretend you've just climbed out of cold water, and this is a flat rock that's had the sun on it all day.
~3
Breathe in through your nose. Then a second, smaller sip of air on top. And a long breath out, through your mouth.
~5
Once more like that. In... a little extra... and a long, slow sigh.
~7
# Warmth
Feel where the warm stone meets you. Your heels. The backs of your legs.
~3
Your seat, your shoulder blades. The back of your head, which is heavier than you'd think.
~4
The heat comes up into your hands, and into your jaw.
~5
Nothing in you has to hold on. The rock has got you.
~12
# Up again
Wriggle your toes. Press your hands down, once, and feel how solid it is. When you open your eyes, take the warmth with you.
`,
  },
  {
    id: 'nsdr-2-the-floor', pillar: 'nsdr', minutes: 2, voice: 'rowan',
    text: `
# All the way down
Get down on the floor. The carpet, the boards, whatever you've got. Bend your knees if your back prefers it.
~4
It's odd to be down here, isn't it. The ceiling's further off. Nobody ever looks for you on the floor.
~5
# What touches
Where does it press? The back of the head. The shoulder blades. The hips.
~4
And where doesn't it? There's a small arch of air under your neck, and another behind your waist. Breathe out, for a long time, and see whether either of them gets smaller.
~8
Again. Let the breath leave through your mouth, and give the floor a little more to hold.
~8
It can't drop you. You're already at the bottom.
~9
# Up
Roll onto your side first, and wait there for a breath. Then get up in as many stages as you like.
`,
  },
  {
    id: 'nsdr-2-five-sighs', pillar: 'nsdr', minutes: 2, voice: 'renee',
    text: `
# The first two
This is five sighs, and then you're done. Real ones. The kind you'd let out if nobody else was in the house.
~2
Lie back. Breathe in through your nose, and let the first one go. That one's for your shoulders.
~6
In again. The second is for your jaw, and everything it didn't say today.
~6
# The next two
Third. Let it run all the way out, and wait for the next breath to come on its own. Your hands can have that one.
~7
Fourth. This one goes down the backs of your legs, and out through your heels.
~8
# The last one
And one more. Don't give it a job.
~10
Now breathe however you like. Move your fingers, look around, and get up slowly. If anyone heard you, say you were thinking.
`,
  },
  {
    id: 'yawn-four-minute-body-scan', pillar: 'nsdr', minutes: 4, voice: 'charlotte',
    text: `
# At your feet
You're lying down, and there's a cat in the room. It's pretending it hasn't seen you. Close your eyes and keep still, because that's the only thing that works on cats.
~6
A small weight lands at the end of the bed. It steps over one foot, and then the other. Feel exactly where.
~8
# On its way up
Along the shin. Each paw presses down, and when it lifts, that bit of you stays pressed. Calves. Knees.
~9
It takes its time over your thighs, and stops on one hip to look out of the window.
~9
Soft steps across the belly. You're breathing out, long and slow, so as not to shake it off.
~10
A paw on each side of the ribs. It turns round once. It turns round again.
~8
# Warm weight
And down it goes, right in the middle of your chest, like a loaf just out of the oven. Your shoulders give up. Your arms are too comfortable to move.
~14
It's purring. You can feel it more than hear it, in your throat, and your jaw, and behind your eyes.
~18
Everyone knows the rule. You can't get up now. There's a cat on you.
~28
# Off it goes
Then it hears something in the kitchen, and it's gone, and your chest is light. Take a big breath into the space it left.
~4
Wriggle your toes. Stretch as far as a cat would. And open your eyes.
`,
  },
  {
    id: 'nsdr-5-last-one-up', pillar: 'nsdr', minutes: 5, voice: 'theo',
    text: `
# The front door
You're the last one up tonight. The house is yours, and every lamp in it is still on. The house is your body, and we're going round to switch things off.
~5
Lie down, if you can. Eyes closed. One long breath out before we start, as if you'd just shut the front door.
~8
# Downstairs
Begin at the very bottom, with your feet. There's a light on in each of them. Find the left one... and click. Find the right... click.
~6
Up through the shins and the knees. These rooms have been busy. Let them go dark.
~8
Your thighs, your hips, the whole long hallway of your legs. Off. Notice how heavy a dark room is.
~10
# Upstairs
In the belly there's a stove, still warm. That can stay on, turned low. It glows a little as you breathe in, and settles as you breathe out.
~12
The hands are two small lamps on a landing. Left... and right.
~7
Shoulders. Somebody always forgets the shoulders. Off they go.
~8
Now the face. The light behind the eyes is the brightest in the house. You don't have to hunt for the switch. Just stop looking at anything.
~14
# Dark @2
So here's the house. All dark, and you inside it, awake, with nowhere to walk to. Listen to it settle.
~32
If a thought puts a light on somewhere, that's all right. Walk over. Click.
~28
# Morning
There's some grey at the window now. One curtain opens, and that's your fingers moving. Another, your toes.
~5
Breathe in, all the way up to the attic. Have a stretch. And let your eyes be the last blind to go up.
`,
  },
  {
    id: 'nsdr-5-muddy-water', pillar: 'nsdr', minutes: 5, voice: 'charlotte',
    text: `
# A jar from the river
Here's a jar of river water. It's been run all the way up from the bank, so it's brown, right through, and you can't see a thing.
~5
That's about how a day leaves you. Lie down, and put the jar somewhere flat. It can't clear while it's being carried.
~8
# Stones
The heavy bits go first. There, at the bottom. Your heels, your hips, the back of your head. They drop, and they stay dropped.
~12
Breathe in through your nose. And out through your mouth, as slowly as a stone going down through thick water.
~14
Twice more like that, and leave the jar alone.
~18
# Sand
Then the sand. It sinks out of your forehead, down past your eyes. Out of the shoulders, and along the arms, and into the hands.
~14
It slides down the inside of your chest. It lands without a sound, somewhere low in your belly.
~15
# Silt
The last of it is as fine as flour. That part takes as long as it takes. If you tried to push it down, you'd only set it all going again.
~26
There's a bit of light coming through now, near the top.
~26
# Clear
Same jar, same water. Nothing's been taken out. It's only been left alone for five minutes.
~6
Move your fingers, gently, so you don't shake it. Then your feet. Open your eyes, and see if the room looks any cleaner.
`,
  },
  {
    id: 'nsdr-5-the-hammock', pillar: 'nsdr', minutes: 5, voice: 'rowan',
    text: `
# Getting in
Getting into a hammock is the only difficult part, so let's say you've done it. You're in. It's swinging about rather wildly, and there are leaves overhead.
~6
Lie back, wherever you really are, and let the cloth come up round you on both sides.
~7
# Swinging
It swings out as you breathe in. It swings back as you breathe out. And the way back is always the longer one.
~16
It hasn't had a push, so each swing's a bit smaller than the one before.
~14
Let your legs hang heavy in it. Right leg. Left leg. They belong to the hammock now.
~14
Let your back be round, if it wants. The cloth goes wherever you go.
~14
Arms in, or one arm over the side, with the fingers just short of the grass.
~14
# Smaller
The swing's the width of a door. Then the width of a book.
~16
Your face can hang too. The cheeks, the lips. The eyes lying back in their sockets, like two people who've had lunch.
~18
# Still
And now you can't tell if it's moving. It might be. It might be your breath, or your heart, rocking the whole thing by a hair.
~36
# Feet on the grass
A breeze gets up, and the swing starts again, out and back. Stretch your legs down to the end of the cloth.
~5
Put one hand on the ground. It's still there. Now open your eyes, and climb out better than you got in.
`,
  },
  {
    id: 'nsdr-7-roll-call', pillar: 'nsdr', minutes: 7, voice: 'renee',
    text: `
# Ready
No pictures in this one, and nothing to imagine. I'll say the name of a part of you, and you'll go there with your attention, the way you'd glance at someone when you hear their name.
~4
Lie on your back, if that's comfortable, arms a little away from your sides. Close your eyes.
~6
Three long breaths first. In through the nose, and out as if through a straw, so slowly nobody would hear it.
~18
# Right side
We'll start on the right. Right thumb.
~2
First finger. Second. Third. And the little one.
~3
The palm of the hand... and the back of it.
~3
Wrist. Forearm. Elbow.
~3
Upper arm, and the shoulder.
~4
The ribs on the right side. The waist. The hip.
~4
Thigh... kneecap... calf.
~3
Ankle. Heel. The sole of the right foot.
~3
And the toes, one after another, big to small.
~8
# Left side
Now the other side. It's been waiting. Left thumb.
~2
The four fingers, in your own time.
~5
Palm, back of the hand, wrist.
~3
Forearm, elbow, upper arm, shoulder.
~4
Left ribs. Left waist. Left hip.
~4
The thigh, the knee, the shin.
~3
Ankle, heel, sole, toes.
~8
# Down the middle
And down the middle. The top of your head.
~3
Forehead. Right eyebrow, left eyebrow, and the small space between.
~4
Nose. Lips. Tongue. The hinge of the jaw.
~4
Throat... breastbone... belly.
~6
Everybody's here. Feel the whole of you at once, from the outside edge in.
~14
# Off duty
That's the job done. Nobody's calling names now, so your attention can go off duty. Stay about here, a little above sleep.
~45
Still here? Good. And if you weren't, welcome back. Have another minute.
~40
# Back
Right thumb again. Give it a small move. And the left.
~3
Let that spread out to your hands and your feet, and to a long stretch, if one turns up.
~5
Open your eyes when they're ready, and look at one thing in the room before you look at everything.
`,
  },
  {
    id: 'nsdr-7-set-down', pillar: 'nsdr', minutes: 7, voice: 'theo',
    text: `
# What you're carrying
You've been carrying some heavy things today, and I don't mean it as a figure of speech. I mean your head, for a start. Lie down, and we'll put them on the floor one at a time.
~6
Breathe in, and then out, slowly, until you can feel your belt drop.
~10
# The head
A head weighs about five kilos. That's a big bag of potatoes, and you've had it balanced on a stick since breakfast. Put it down. Properly. Let the neck find out that it's finished.
~18
Roll it a little to the left. Roll it to the right. And let it stop wherever it runs out of push.
~12
# The arms
An arm's about four kilos. You don't notice, because you've never been without it. Lift the right one, just an inch. Hold it there.
~4
And let it drop. That's what you've been holding up.
~12
Now the left. An inch. Hold it.
~4
And drop.
~14
# The legs
Each leg's as heavy as a small child, asleep. Don't lift them. Take my word for it. Let the right one roll outward from the hip.
~12
And the left.
~12
# Everything else
Then there's the trunk of you. Ribs, belly, spine. When you breathe out, all that comes down by a few millimetres. Feel it go.
~16
And what you had on your mind. I can't tell you what that weighs. Put it by the door.
~20
# Put down
So that's everything on the floor, and none of it's your job. The ground's been holding up mountains. It won't notice.
~45
Look for anything you've quietly picked up again. The jaw, often. Or one shoulder.
~38
# Up again
Right. We'll take it back a piece at a time. Fingers first, then feet. They're lighter than they were.
~6
Bend your knees, and roll over on your side. Let the head come up last. It's the heaviest, and it's had the best rest.
`,
  },
  {
    id: 'nsdr-7-the-long-bath', pillar: 'nsdr', minutes: 7, voice: 'rainbird',
    text: `
# Running it
Lie down somewhere dry. The bath's only in your head, so it's already clean. The taps are on, the window's steamed over, and the door is locked. Lie back in it while it's still filling.
~7
At the moment it only covers your heels. Take a long breath out, and feel how good that is already.
~12
# Filling
The water's warm, and it comes up slowly. Over the ankles. Along the backs of the calves.
~12
It slips in under your knees, and lifts them a little.
~12
Up round the thighs and the hips. The hands start to float, all by themselves.
~15
It reaches your waist. Your belly makes an island when you breathe in, and goes under when you breathe out.
~22
Over the ribs. Over the collarbones. And your shoulders go in, which is what they've been waiting for.
~18
# Ears under
Turn off the taps, with a toe. Now let your head go back until the water's over your ears.
~8
Everything's far away. The only things you can hear are your own breath, and the small knock of your heart.
~40
Your face is above the water, and there isn't a thing on it.
~42
# The plug
Now pull the plug, and stay where you are. That's the secret of a bath. The water goes, and you get your weight back, all of it, twice as heavy.
~14
Shoulders. Back. Hips. Legs. Set down on the bottom, like something that's been washed up.
~22
# Towel
There's a warm towel on the rail. Before you reach for it, stretch your fingers, and your toes, and take one good breath of steam.
~5
Open your eyes. You can leave the puddle.
`,
  },
  {
    id: 'yawn-nine-minute-reset', pillar: 'nsdr', minutes: 9, voice: 'rowan',
    text: `
# The last morning
It's the last morning of the holiday, and the tent has to come down. It's been standing there in all weathers, tight as a drum. You know the feeling.
~6
Lie down on the grass beside it, and breathe out through your nose, as long as you can without straining.
~10
And a few more of those.
~22
# Round the pegs
It's held up by ropes, and each rope has a peg. You go round and loosen them. There's one at each foot. Ease it out of the ground... and the foot falls open.
~14
The other one.
~12
One behind each knee. Those have been pulling since you last sat down properly.
~14
Two at the hips, big ones, hammered in deep. Rock them from side to side. There. And there.
~18
One at the bottom of the back. When that goes, the whole floor of you spreads out.
~18
Next, the shoulders. You'll find these are always tighter than anyone needed. Undo the right. Undo the left.
~18
Down the arms to the wrists, and a tiny one on each finger, as if you were camping in a doll's house.
~18
And there's a ring of them round your head. At the jaw. At the temples. Between the eyebrows.
~22
# Canvas
Nothing's holding it up any more. So it comes down slowly, with all the air still in it, and lies along the ground.
~30
With each breath out, a bit more air gets pushed to the edges.
~40
It's flat now, and warm, and it smells of grass. The shadow of a cloud goes across it, and off the other side.
~48
If some rope's gone tight again, you know where the peg is.
~40
# Packing up
Someone's starting a car. It isn't yours. But you can roll your ankles now, and your wrists.
~6
Bring your knees up, and hug them if you like. Breathe in, right to the corners.
~6
Open your eyes, and fold yourself up however you want. It never goes back in the bag the way it came out.
`,
  },
  {
    id: 'yawn-ten-minute-reset-10', pillar: 'nsdr', minutes: 10, voice: 'rainbird', bed: 'ocean',
    text: `
# The tide turns
Picture a wide, flat beach, about an hour after high water. The sea has started to go out, and it isn't in any hurry.
~4
You're lying on the sand, just above the waterline. Let whatever you're really lying on become that sand. It already has the shape of you.
~8
Breathe in as a small wave comes up. And breathe out, for longer, as it drags back over the pebbles.
~6
A few more of those. The wave in... and the long pull back out.
~24
# Going out
As the water goes down, it takes the effort out of you. It leaves the top of your head first. Your scalp, your forehead.
~9
It draws back from around the eyes. They've been working since you woke up.
~10
Past the jaw now, and down the sides of the neck. Your mouth can be a little open.
~11
Shoulders next. The water slides off them, and what's left is wet sand, smooth, and very heavy.
~12
Down the right arm, to the tip of every finger. Down the left arm... and gone.
~14
Your chest, your ribs. Here the sea never quite leaves. It comes in a little, and goes out a little, without being asked.
~22
The tide runs off your belly and your hips, and down through the long muscles of your thighs.
~12
Behind the knees. Round the ankles. And off the soles of your feet, out toward the line where the water's gone.
~18
# Low water
Now it's a long way out. You can hardly hear it. There's only a big, shining, empty beach, and you, left behind on it like something that belongs there.
~36
You may notice you're not quite awake, and not quite asleep. There's no need to pick one.
~45
The sand holds every part of you at the same height. Heels, hips, shoulders, head.
~40
If you find yourself thinking, look for the sound of the sea, very far off. That's your own breath.
~55
# Coming in
The tide always turns. Somewhere out there, a first small wave is heading this way.
~8
It reaches your feet, and your toes move. It reaches your hands, and they close and open.
~8
Take a fuller breath, the deepest for a while. Roll your head to one side, then the other.
~6
And open your eyes. Same beach, same day, with a fresh line drawn along the sand.
`,
  },
  {
    id: 'nsdr-10-snowed-in', pillar: 'nsdr', minutes: 10, voice: 'theo',
    text: `
# Called off
You wake up, and something's different. It's too quiet. Then you look out, and there's snow up to the window sill. The road's gone. Nothing's running. Everything you had to do today has been called off.
~8
So go back to bed. Pull up whatever you've got, and lie there with the plain good luck of it.
~10
Breathe out like somebody who's just read the words, closed until further notice.
~25
# Falling
It's still coming down. Big flakes, in no particular hurry. They land on the roof above you, and each one's a very small amount of quiet.
~12
Let it settle on your feet first. The right. The left. A soft, even weight, and warm under it, the way snow keeps a field warm.
~15
It drifts up against your legs, and fills in the space between them.
~15
It covers your hands. You can feel each finger, and then you can only feel a hand, and then only something white.
~18
Over the hips and the belly. It rises and falls there, and nothing slides off.
~18
It rounds your shoulders. Snow takes the corners off everything.
~16
On the eyelids, two flakes each. On the forehead, a whole night's worth.
~22
# No tracks
Listen to how thick the air is. You could shout, and it would only go as far as the gate.
~40
There are no tracks out there. The postman's gone back to bed as well.
~50
If a plan turns up in your mind, look at the road. No. Not today.
~50
Breathing in, it's white. Breathing out, it's white.
~55
# An engine
Far down in the valley there's an engine. They're clearing the road. It'll be a while yet, but they're coming.
~12
Curl your toes. Press your palms into the bed. Feel the warmth you've made.
~8
A long breath in, and a stretch that shakes it all off.
~6
Open your eyes. They'll want you back at some point. They haven't got to you yet.
`,
  },
  {
    id: 'nsdr-10-the-old-dog', pillar: 'nsdr', minutes: 10, voice: 'charlotte',
    text: `
# Round and round
Have you ever watched an old dog lie down? It goes round two or three times first, and treads the place flat. So do that. Shift about. Don't settle until it's right.
~12
Then comes the drop. All at once, with a thump, and a groan that comes up from the tail. Give it a go. Groan if you like.
~10
And the sigh, through the nose, so long it makes the dust move.
~22
# On the boards
She's on the boards by the back door, where the sun comes in. Everything she has is lying down. Start at the back end, and lie down the same way.
~10
The paws, first. They've stopped. No more running on them.
~12
The long bones of the legs, tipped over to one side, any old how.
~14
Her hips have had a lot of stairs in them. Yours too, maybe. Put them down.
~16
The ribs go up, and wait a second, and go down. She leaves them to it.
~22
The shoulders slide apart. The neck goes long on the floor.
~16
And the whole big silly head. The chin. The loose lips. The ears, folded over.
~20
# One ear
A dog never quite leaves. One ear stays up. It hears the fridge, a car, a gate. It knows which ones matter, and it's hardly ever any of them.
~40
So you can go a long way down. The ear will look after the house.
~55
Sometimes the feet twitch. That'll be the beach.
~50
She's got no idea what day it is.
~60
# Someone at the gate
There's a step on the path, someone you like. One thump of the tail. It's the least you can do.
~8
Paws out in front, and a big slow stretch, right to the end of the claws. Have a yawn while you're there.
~8
Open your eyes, and get up one end at a time.
`,
  },
  {
    id: 'nsdr-15-heavy-and-light', pillar: 'nsdr', minutes: 15, voice: 'rowan',
    text: `
# Open hands
Rest your hands beside you with the palms turned up, as though someone were about to put something in them.
~6
Before anything else, breathe out. All the way, until there's nothing left to push. And let the next breath come in when it likes.
~8
Do that again, a few times over. The out-breath is the long one. The in-breath looks after itself.
~28
We're going to work in pairs, you and I. A feeling, then its opposite. You don't have to make them happen. Say the word to yourself, and see what the body does with it.
~8
# Heavy, light
Heavy. Begin with the right hand, and imagine it filling with wet sand.
~6
The sand runs up the arm. It packs in around the elbow, and fills the shoulder.
~8
Then the left hand. The left arm. The shoulder.
~10
Both legs, from the heels up. Heavy calves. Heavy thighs. You'd need to be asked twice before you lifted one.
~12
Your hips, your back, and your head, heavy as a melon in its hollow.
~25
And now, light. There's a small hole in the sack, and the sand starts running out.
~8
Out of the arms... out of the legs... until there's more air than weight in you, and a draught could carry you off.
~28
# Warm, cool
Another pair. Warm. Think of a mug between your palms, on a morning when you could see your breath.
~10
Let that heat go up the insides of your arms, and gather in the middle of your chest.
~22
And cool. The air at the rim of your nostrils. The undersides of your feet. A clean pillow, the moment you turn it over.
~25
# Near, far
One more. Near. The closest thing to you in the world is the touch of your own eyelids. Rest your attention there.
~18
Far. Now let it go out past the walls, over the roofs, to the furthest sound you can hear. And past that one.
~25
Near and far together. The eyelids, and the whole sky. You're somewhere in the middle, and it's a very comfortable place to be.
~40
# Neither
We can put all of them down now. Not heavy, and not light. Not quite asleep, and not what you'd call awake.
~50
If you want something to hold, hold the out-breath. You only get it for a moment, and then it goes, and that's about right.
~70
I'll keep quiet for a good while. Nothing's being asked of you.
~100
Still lying here. Still breathing out.
~80
# Back
Let's find the edges again. Where do your heels touch? Where does the back of your head?
~8
Close your hands around whatever's been resting in them. Open them. Bend your knees, if that feels good.
~8
A deeper breath now, right down to the belt. And when you open your eyes, do it slowly, the way you'd open a door to a room with someone sleeping in it.
`,
  },
  {
    id: 'nsdr-15-drawn-around', pillar: 'nsdr', minutes: 15, voice: 'charlotte',
    text: `
# Big paper
When you were small, somebody may have done this. You lay down on a big sheet of paper, and they went all the way round you with a crayon, and you had to keep still.
~6
Lie down like that now. Arms a little out, palms down, feet apart. Get the wriggling done first.
~15
Breathe in through the nose, and sigh it out. Every time you sigh, you lie a bit flatter on the paper.
~28
# The crayon
They start at the top of your head. You can hear it, that waxy sound, close to your ear. Follow the tip of it.
~8
Down the left side of your head. Round the ear. Into the curve of the neck.
~14
Out along the top of the shoulder, and down the outside of the arm. It goes slowly. It's someone who likes you, and wants to get it right.
~16
Past the elbow. The wrist. Then up and down, round the little finger... the next one... the middle one... the first... and the long dip before the thumb.
~18
Up the inside of the arm, and into the armpit, where it nearly tickles.
~12
Down the ribs. In at the waist, and out over the hip.
~14
The long line down the outside of the leg. Round the heel. Each toe's a small hill.
~18
Back up the inside of the leg to the top, and down the other one. The knee. The ankle.
~16
Round the right foot, with all its toes. And up the outside, the calf, the thigh.
~18
Over the right hip. In at the waist. Up the side, rib by rib.
~14
Down the inside of the right arm, to the hand. Thumb. First finger. Middle. Next. Little one.
~16
Up, past the elbow, over the shoulder, along the neck, round the other ear. And the line meets itself, at the top of your head.
~25
# Inside the line
So that's you. That's as far as you go. Feel the whole shape at once, from the inside.
~45
It's all one colour in there. Nobody's drawn in the bones, or the jobs.
~55
# Rubbed out
Now here's the odd part. Keep still long enough, and you can't feel where you stop. Your hand, and the floor. Which is which?
~40
Let the line fade wherever it wants to. The edges go first where you're warmest.
~60
There's paper, and there's you, and there's not much between them.
~80
You might be asleep in some places, and awake in others. That's allowed.
~90
# Up off the paper
Somebody's asking if you're finished. Nearly. Move one finger, and there it is again, that finger, with its own edge.
~8
Move the rest of them. Your feet. Your mouth. Draw yourself back in, as thick as you like.
~8
Stretch right out past the lines. Then open your eyes, sit up, and have a look at where you've been.
`,
  },
  {
    id: 'nsdr-15-after-the-bell', pillar: 'nsdr', minutes: 15, voice: 'theo',
    text: `
# Struck once
Somebody rings a bell, once, and walks away. What do you listen to after that? Most people stop. We're going to stay for the rest of it.
~6
Lie down with enough room for your elbows. Shut your eyes, and let your mouth come slightly open.
~8
Breathe in. And let the breath out the way a bell goes out. It starts as something, and ends up as nothing, and you can't say where.
~30
# Down the tower
I'll name a place in you, and you imagine it's just been struck, softly. Then listen to it fade. The crown of your head.
~16
The forehead. Let it ring, and let it go quiet.
~15
The bones of the face. The cheeks, the jaw, the teeth.
~16
The throat.
~15
The right shoulder. It hums down the arm, and out at the fingertips.
~18
The left shoulder. All the way down.
~18
The breastbone. That's the big one. You may feel it in your back, as well.
~24
The belly. It's a lower note, and it goes on for longer.
~22
The two hips.
~16
The knees.
~16
The soles of the feet. Hardly a sound.
~24
# The hum
After a peal of bells, the air in the tower goes on trembling for a while, though nobody's touching anything. See if you can feel that. A fine sort of hum, all over.
~50
It's in the hands, if it isn't anywhere else.
~55
It gets fainter. Don't reach after it. Let it go off over the fields.
~70
# What's left
The ringers have gone home. The ropes are tied up.
~80
If you catch yourself thinking, that's another bell. Let it ring out. It always does.
~80
Stone walls. Cool air. A pigeon, asleep on a beam.
~85
# Another village
Now a small one, a long way off, in another village. It's only telling the time.
~10
Hear the room you're in. Feel what's under your heels, and under your head.
~8
Close your hands, and open them. Take a breath with some body to it.
~6
And when you open your eyes, keep listening, for a moment. There's still a little bit left.
`,
  },
  {
    id: 'yawn-deep-rest-20', pillar: 'nsdr', minutes: 20, voice: 'renee',
    text: `
# The sleeping car
There's a train that runs all night, and never goes very fast. You have a berth to yourself. A narrow bed, clean sheets, a window with the shade halfway down.
~5
Lie back in it. Feel how the mattress takes your weight, and under that, very faintly, the wheels.
~8
The train breathes, the way trains do. In, as the engine pulls. And out, for a long, long time, as it lets go and coasts.
~8
Breathe along with it for a while. A short pull... and then coast.
~35
# Stations
It makes a lot of stops tonight, little places with one lamp on the platform. When I name one, look out at it. Then let it slide away behind you. You never have to get off.
~6
Right foot. The big toe... the other four. The arch, the heel.
~9
Right ankle. The long bone of the shin. The knee, and behind the knee.
~9
The right thigh, all of it, from the inside to the outside. The hip, where the leg goes quiet.
~12
And a dark stretch, with only fields.
~18
Left foot. The big toe, and the four small ones. Arch. Heel.
~9
Ankle, shin, knee. The soft place behind it.
~9
Left thigh. Left hip. The lamp goes by.
~18
Now the line climbs a little. The low back. The middle of the back. The two shoulder blades, lying flat.
~14
Round to the front. The belly, moving. The ribs, moving. The notch at the base of the throat.
~16
Right shoulder, and down the arm to the wrist. The palm. The thumb, and each finger after it.
~12
Left shoulder. The arm, the wrist, the palm. The thumb, and each finger after it.
~18
Last few stops. Neck. Chin. The lips. The inside of the mouth.
~10
Right cheek, left cheek. Right eye, left eye. The forehead, wide and blank, like a field under snow.
~25
# Open country
No more stations for a long way. They've turned down the lights in the corridor. Somebody in uniform walks past, and doesn't need your ticket.
~45
You know that place where you can hear the train, and you're also dreaming a little? That's where we're headed. Lie there with your ears open, and let the rest of you go.
~90
Breathing out. The track runs on ahead in the dark.
~80
A tunnel. Everything goes close, and black, and then wide again. Your hands feel a long way off.
~80
If you've been thinking, let that be scenery too. A barn, a road, a car waiting at a crossing. Then it's behind you.
~80
Whoever's in the next compartment is asleep already, breathing slower than you are. See if you can fall in with them.
~80
Nothing to watch for. I'll wake you in good time.
~130
# Arriving
The wheels are slower now. There's a line of pale light along the bottom of the shade.
~12
Feel the bed under you again. The real one. Your back, your legs, the weight of your hands.
~10
Move your feet, as if you were looking for your shoes. Stretch your arms up past the pillow.
~8
One big breath in... and let the brakes sigh.
~6
Raise the shade whenever you like. You've come a long way, lying still.
`,
  },
  {
    id: 'nsdr-20-the-fallen-tree', pillar: 'nsdr', minutes: 20, voice: 'rowan',
    text: `
# Down
There's a beech in the middle of a wood that came down in a storm, years ago. It made a great deal of noise about it. It hasn't made any since.
~6
Lie down as it did, at full length. Let the ground come up and meet you wherever it can.
~12
A tree does its breathing very slowly. See how slow you can go, without it being any kind of effort. The out-breath is the trunk. The in-breath's only a twig.
~35
# Autumn
The leaves come down first, from everything that's still standing. They drop on you, and you let them. One on the forehead. One on each eyelid.
~14
They gather in the hollow of the throat, and along the collarbones.
~14
They fill up the crook of each arm. They lie in your open hands, and weigh nothing, and then, after a few hundred of them, they weigh something.
~18
On the belly. On the thighs. Along the shins. Over your feet, until nobody could say where your feet are.
~28
# Winter
Then it's cold out there, and nothing's asked of wood in winter. Everything you had running has gone quiet. The right leg, quiet. The left leg.
~16
The right arm. The left.
~14
The back, all down its length, sinking by the thickness of a leaf.
~18
The tongue. The small muscles that turn the eyes. The ones that hold up an expression. Let winter have the lot.
~40
# Moss
And one wet morning, there's some green on you. Moss always starts on the side the sun doesn't get to. Where's that, on you? The back of the neck, perhaps. The undersides of the knees.
~20
It's the softest thing in the wood, and it's never pushed anybody. It spreads an inch a year.
~45
A wren's built a nest in the shelter of you. It goes in, and it comes out. You hardly feel it.
~60
# Years
Rain, and then no rain.
~70
Someone sits on you for a while, and eats an apple, and goes on.
~85
You used to be a tall thing, and that was fine. This is fine as well.
~95
Light comes down through the gap you made. It moves across you. It takes all day.
~105
Nothing to hold up.
~120
# A green shoot
Then there's a spring when something in the old trunk turns over. One bud, no bigger than a grain of rice. It's at the end of a finger. Move it.
~10
And another, in a toe. The sap's going round again.
~10
Breathe in, higher than you have for a while, up into the branches.
~8
You're not a tree, as it turns out. You can sit up. But do it in your own season, and brush the leaves off first.
`,
  },
  {
    id: 'nsdr-20-sheets-on-the-line', pillar: 'nsdr', minutes: 20, voice: 'rainbird',
    text: `
# Washing day
It's a bright, windy morning, and there's a line of white sheets across a garden. You're going to be one of them. It's easy work.
~6
Lie down, and let your arms be wherever they fall.
~8
Here comes the breeze. Breathe in, and the sheet fills, and swings up. Breathe out, and it sinks, and hangs straight, and stays there for a bit before the next one.
~40
# The breeze
The breeze comes over the wall when it likes. You fill, and you empty.
~40
And each time you empty, there's a little less water in you. It's been a wet sort of week.
~45
# Taken down
Somebody comes out with a basket. They take you off the line one peg at a time. The first peg is at your right hand. Feel it come loose.
~10
The right elbow. The right shoulder.
~14
The left hand. The left elbow. The left shoulder.
~16
A peg at the back of the neck, and a peg behind each ear.
~16
All that cloth comes down into their arms, warm on one side, and smelling of outdoors.
~25
# Smoothed
They lay you out on a big table, and smooth you with the flat of a hand. It starts in the middle of your forehead, and goes out to the edges.
~16
Down over the eyes. Down over the cheeks. There was a crease by your mouth. There isn't now.
~18
From the throat, out to the tip of each shoulder.
~14
Along the right arm, as far as the fingers. And once more, slower.
~18
Along the left arm. And again.
~18
One long stroke, from the breastbone to the belly.
~18
Over the hips. Down the right leg, to the heel. Down the left.
~22
Not a wrinkle in it.
~35
# The cupboard
Then you're folded, once, and once again, and put on a shelf in the airing cupboard. It's dark, and the door's been left open an inch.
~25
It's warm in here all year round. There's a tank somewhere, ticking to itself. Other sheets above you, other sheets below.
~70
You're not needed. Every bed in the house has a sheet on it already.
~80
Soft, and flat, and in the dark.
~95
If a thought gets in, it'll be a small one. A moth. It won't stay.
~95
It's a long time since anyone needed anything from in here.
~110
# Shaken out
Now the door swings open. Someone takes you out, and gives you one good shake.
~6
So stretch, from corner to corner. Both arms up, both legs down.
~8
Breathe in, and fill right up. And let it go.
~6
Open your eyes. You're clean and dry, and the day can make whatever bed it likes.
`,
  },
  {
    id: 'yawn-twenty-five-minute-deep-rest', pillar: 'nsdr', minutes: 25, voice: 'charlotte', sleep: true, bed: 'rain',
    text: `
# In from the rain
It's raining, and you've found an old glasshouse at the bottom of a garden. You pull the door shut behind you, and the rain goes from being on you to being above you.
~6
It's warm in here. It smells of earth, and tomato leaves. Somebody has left a bed between the rows, made up with blankets, and it's plain that it's for you.
~8
Get in. Get your pillow right. You won't be needed again tonight, so there's no ending to wait for. I'll talk now and then, and less as we go.
~12
# Breath on glass
Breathe in through your nose. Then breathe out slowly, as though you wanted to fog a pane of glass without anyone hearing.
~8
Again. The glass mists over... and clears.
~8
Keep going like that, at your own speed. A little more mist with every breath, until you can't see out.
~45
# The warm pipe
There's a pipe that runs along the floor here, full of hot water. It goes all the way round, and it's about to go round you.
~8
It starts at your left foot. Warm toes. Warm sole. The heel sinks into the mattress.
~12
It climbs the calf and the thigh, slow as anything, and crosses over at the hips.
~14
Down the right leg. Thigh... calf... the top of the foot. And the toes, the last to thaw.
~20
Back up the middle. The small of the back lets go of something it's been carrying about all day.
~16
Each rib. The pipe ticks as it warms. Your breath goes up, your breath goes down.
~22
Into the left shoulder, the left arm, the hollow of the elbow. The left palm, and the fingers, uncurling.
~16
Across, and into the right shoulder. The arm. The palm. Five warm fingers.
~22
Up the back of the neck, and over the top of your head like a knitted hat.
~14
Then it comes down over your face, and everything there goes slack. The brow. The eyelids. The cheeks, the tongue.
~35
# Only the rain
So now it's only the rain. Listen to it land. You don't have to count the drops, or follow any of them down.
~50
The plants aren't doing anything either. They stand in the dark, and grow, and don't know it.
~60
It comes in waves, harder, and then softer. Let your breathing go soft when it does.
~70
If tomorrow comes into your head, let it stand outside in the wet. It'll keep. It has a coat.
~70
And if you've lost the thread, go back to the pipe. Feet first. They're still warm.
~80
Further off now. The rain's still going. You're warm, all the way through.
~100
Drifting is fine. Drifting is the whole idea.
~100
Every leaf in here has a small pocket of dark under it. You're lying in yours.
~100
# Further off
The glass has gone white. There's nothing to see, and nobody to see it.
~110
Somewhere a drip is falling into a watering can. The gaps are getting longer.
~120
Rain on the roof.
~140
Sleep, if you haven't already.
`,
  },
  {
    id: 'nsdr-25-slow-dive', pillar: 'nsdr', minutes: 25, voice: 'theo', bed: 'ocean',
    text: `
# The surface
You're floating on your back, a good way out, in a sea that's perfectly warm. In this sea you can breathe wherever you are, as easily as in bed. I'm telling you now, so you won't have to wonder.
~8
Look up at the sky while you've got it. And let the water have the back of your head. Your shoulders. Your heels.
~15
Breathe in, and you rise by an inch. Breathe out, for longer, and you go down by two.
~40
# Sunlight @2
So you sink, without really meaning to. The surface closes over your face, and it's like having a light switched off in the next room.
~12
It's all green and gold here. Bars of sun come down past you. Let them go over your feet, and light up each toe.
~15
Over the ankles, the shins, the knees.
~15
Over your thighs. Your hips. They're loose in the water, and they sway.
~18
The hands have come up a little, the way hands do. The fingers are open. Small fish go in and out between them.
~22
The light crosses your chest, and your throat, and stops for a moment on your face.
~40
# Twilight
Further down, the green goes out of it, and it's only blue. The noise has stopped. The waves are up there somewhere, hitting each other.
~20
It's heavier here, and the weight's the same on every side. It holds your head. It holds your ribs. You couldn't fall over if you tried.
~50
The blue gets darker by such small steps that you can't catch it at it.
~70
Up and down don't mean much any more. Let them both go.
~70
# Deep
Now there's no light left from above. It's very old down here, and very calm, and nothing has ever been late.
~80
A spark. Some little creature, making its own. And then the dark again.
~80
A whale goes by, slowly, a long way off. It sings one note, lower than I can, and waits a minute for the answer.
~95
Sinking. Or not sinking. It's hard to tell.
~110
# The bottom
And you touch the bottom so softly that a bit of dust comes up, and hangs there, and settles again.
~40
It's fine, pale sand. It takes the whole length of you. This is as far down as it goes.
~120
All that water over you, and none of it pressing.
~130
If your mind swims up to look at something, it'll come down again. Things do.
~130
# Up
Let a little air into your chest, and you start to lift off the sand.
~15
Black, and then the darkest blue. Your fingers move. Your feet give one slow kick.
~14
Blue, and then green. You can hear the waves. You can feel how big your lungs are.
~12
There's the sun, all in pieces. And there's the top.
~8
Breathe in as you come through it. Stretch your arms, roll your shoulders, and open your eyes. You've been a long way under, and you're hardly even wet.
`,
  },
  {
    id: 'nsdr-25-three-times-round', pillar: 'nsdr', minutes: 25, voice: 'renee',
    text: `
# Once, quickly
We're going around the body three times. Once fast, once slow, and the third time you'll do it without me. You won't need your imagination, only your attention.
~6
Lie on your back. Put something under your knees if you have it. Something over you, too, because you'll cool off.
~15
Five breaths before we start, each one longer on the way out than on the way in. I'll wait.
~45
Here's the quick one. Don't stay anywhere. Right hand, right arm, right side. Right leg, right foot.
~5
Left hand, left arm, left side. Left leg, left foot.
~5
Back, belly, chest. Neck, face, head. That's one.
~25
# Again, slowly
Now the slow one. Put your attention in your right thumb, as if you were about to use it, and then don't.
~8
Index finger. Middle finger. Ring finger. Little finger.
~10
The center of the palm. See if you can feel it without moving it.
~12
The wrist, where a watch would go. The soft side of the forearm. The point of the elbow.
~14
Upper arm. Shoulder. Armpit. And all the way down the right side, to the hip.
~14
The big muscle at the front of the thigh. The knee. The shin. The ankle bone, on the outside.
~14
Right heel. The arch. The ball of the foot. Big toe, second, third, fourth, and the little one, which never gets any attention.
~25
Left thumb. Index finger. Middle. Ring. Little finger.
~12
Left palm. Left wrist. Forearm. Elbow.
~12
Upper arm, shoulder, armpit. And down the side, to the hip.
~14
Left thigh. Left knee. Shin, ankle, heel.
~14
The arch of the left foot. The ball of it. And five toes.
~25
The tailbone. The low back. The middle, which is hard to find. Take your time.
~18
The shoulder blades. The back of the neck. The place where your skull meets the pillow.
~18
The top of the head. The forehead. The temples.
~14
Right eye. Left eye. Right nostril, left nostril. Upper lip, lower lip, and the line where they touch.
~18
Chin. Throat. The notch between the collarbones. The heart, or thereabouts. The navel.
~40
# Counting down
Now stay with the belly, and count your breaths backward from twenty. Breathing out, twenty. Breathing out, nineteen. If you lose your place, start from anywhere.
~110
If you're still counting, keep counting. If you aren't, good.
~70
# The third time
This round's yours. Start from the right thumb, and go wherever it leads. Skip things. Stop when you stop.
~120
Finishing is optional.
~120
# Nothing left to name
Just the whole body now, lying here, with nobody going through it.
~130
Awake underneath, and asleep on top. Or the other way around.
~140
# Getting up
Okay. Right thumb. That's where we came in. Bend it.
~6
Left thumb. Then all your fingers, and all your toes.
~8
Feel the floor, or the bed. Hear what's going on in the building.
~8
Take a deeper breath, and stretch whatever asks for it. Open your eyes when you want to. We went around three times, and you're right where you started.
`,
  },
  {
    id: 'yawn-thirty-minute-deep-rest', pillar: 'nsdr', minutes: 30, voice: 'theo',
    text: `
# The hillside
Find the top of a hill, somewhere you've been, or somewhere you haven't. The sun's just gone. There's grass under you, still warm from the day, and a whole valley below with nothing to do but get dark.
~6
Lie back. Take a minute over it. Smooth out whatever's bunched up underneath you, and find a better place for your arms.
~15
We're going to watch the light go. It takes about half an hour, and it can't be rushed, so you may as well breathe slowly.
~6
In for four. Out for six, or eight. After a while, stop counting, and keep the slowness.
~50
# The light goes
Darkness starts low down and comes up. It fills the valley floor first. And your feet. Toes, soles, heels, in shadow.
~15
It comes up past the ankles. The shins. It rounds the knees.
~15
The long slopes of your thighs. Let the dark have the weight of them.
~20
It pools in the bowl of the hips, and in the low back.
~18
Over the belly now, which goes on rising and falling like something asleep in the grass.
~25
The ribs, front and back. Both shoulders. And down the arms, like two streams in the dusk, out to the ends of the fingers.
~25
The throat. The mouth. The cheeks.
~12
And the last light is on the highest place, on your forehead. It's pink, then grey, and then it's gone.
~60
# Blue
This is the blue hour. Not day, and not night either. You can still make out the shapes of things, but they've stopped having names.
~70
You might feel like that yourself. The outline of a body, lying on a hill. Let the outline blur.
~80
There's a road down there, and now and then a pair of headlights. Too far away to hear.
~70
Down in the valley, someone lights a lamp. It's got nothing to do with you. It's just nice to see.
~60
# Lamps
Another lamp. I'll say where, and you look there, and then there's only the dark again. The right palm.
~10
The left palm.
~10
The sole of the right foot.
~10
The sole of the left.
~10
The hollow of the throat.
~10
The centre of the chest.
~12
The space behind the navel.
~15
And the whole lot at once, all the little lights, with the big dark body of the hill around them.
~80
# Night
I'm going to leave you with it now. You don't have to stay awake, and you don't have to sleep. If the mind gets up and walks about, call it back to the grass.
~130
Go down through the body once, on your own, from the forehead to the feet, as slowly as the dark came up.
~130
The hill under you. The air going out.
~130
An owl, or something like one. It isn't asking you.
~120
Stars, by now. You don't need to look.
~130
It's cool on your face, and warm everywhere else.
~120
# First light
There's a paler strip along the edge of things. It's early. No one's about.
~15
The light that went out last comes back first. Feel your forehead. Your eyelids. The air going in, cooler than it was.
~12
Then the hands. Make a loose fist of each, and let go.
~8
Then the feet, all the way down there. Point them. Let them drop.
~8
Stretch, properly, like someone with nowhere to be until ten.
~8
Roll onto one side for a moment before you sit up. There's the valley. There's the day. It can have you back when you're ready.
`,
  },
  {
    id: 'nsdr-30-winter-bees', pillar: 'nsdr', minutes: 30, voice: 'rainbird', sleep: true,
    text: `
# The hive
At the end of a garden there's a beehive, in the middle of winter. From outside, you'd think there was nobody home. Put your ear against the wood, and there's a hum.
~8
They won't go out until the spring. They hold on to each other in a ball, about as big as a football, and they keep it as warm as a summer's day. You're going to spend the night in the middle of that.
~10
So get into bed, if you aren't there already. Lights out. Find the side you like.
~18
# Humming
Let's borrow the hum for a minute. Breathe in through your nose. And on the way out, with your lips closed, hum. Any note. So low and so quiet that only your own bones can hear it.
~12
Again. Feel where it buzzes. The lips, the teeth, the bridge of the nose.
~15
And a few more, each one a bit lazier than the last.
~45
Now stop. The hum goes on without you. That's the others. They can manage without you.
~35
# The cold side
The bees on the outside of the ball get cold, and so they creep in. They take turns at it. Your feet are on the outside. Let them creep in.
~14
The warmth gets to your toes. The soles. The ankles.
~16
Your knees have been out in the weather. Let them come in too.
~18
Your hands. They've been to and fro all day, carrying things. In they come.
~20
Your shoulders, your ears, the tip of your nose.
~20
And everything's in the middle now, packed close, and getting warmer. The hum's in your back. It's in the mattress.
~50
# Honey
There's a whole summer put away in here, in small, neat rooms. Lime trees. Clover. That field with the white horse.
~25
You did that. You may not remember doing it. But something's been put by, out of every day you've had, and tonight you can live on it.
~45
One taste is plenty. It goes down slowly, and it's warm all the way.
~60
# Snow on the lid
It's snowing outside, onto the lid of the hive. You can't hear it land.
~70
The ball tightens a little as you breathe out. It loosens as you breathe in.
~80
Somebody's keeping warm on your left. Somebody's keeping warm on your right.
~85
The queen isn't giving any orders. She's asleep, or as near as she gets.
~95
# Until spring
The shortest days are for this. Nothing's in flower. There's nowhere you could usefully go.
~110
Humming.
~120
If you wake in the night, and you're on the cold side, come back in. There's always room.
~130
Warm, and brown, and dark.
~150
The garden's white, all over.
~170
Not till spring.
`,
  },
  {
    id: 'nsdr-30-the-ghost-light', pillar: 'nsdr', minutes: 30, voice: 'rowan',
    text: `
# Curtain
The show's over. It was a long one today, and you were in every scene. They've clapped, and they've found their coats, and the last of them is out on the pavement, looking for a taxi.
~8
You can stop acting now. Lie down in the middle of the stage, on the bare boards, and look up into the dark where the scenery goes.
~15
Let out the breath you've been holding in for the performance. And the one under that.
~35
# Out of costume
Somebody comes to take the costume. The boots, to begin with. Your feet spread out.
~15
Whatever was round your knees. Whatever was strapped on at the hips.
~18
The belt. You can have your belly back.
~18
The breastplate, the sash, the medals, and whatever else you've had on your chest. Breathe where it used to be.
~25
The shoulder pads. The gloves, one finger at a time.
~22
And the make-up. They take it off with something cool. The forehead, the eyelids, round the mouth. Underneath, it's just a face, and it isn't doing anything.
~40
# Clearing the stage
Now the stagehands clear the stage. They're good at this, and they'd rather you kept out of the way. The street goes. The palace goes, in two halves.
~25
The kitchen, where there was all that talking. Up it goes on a rope, into the dark.
~30
The weather's wheeled off. The moon's unplugged.
~35
And with each thing that goes, there's more floor. You're lying on a very big, very empty floor.
~60
# Lamps out
They turn off the lights, along the top. One. One more. You can feel them go, like warm patches leaving your skin. The right side.
~18
The left side.
~18
The back of the stage, where your spine is.
~18
The front, all along your ribs.
~18
And the big one overhead.
~60
# The ghost light
When a theatre's empty, they leave one bulb burning, on a stand, in the middle of the stage. It's there all night. They call it the ghost light.
~15
It isn't for seeing by. It's there so that the place is never quite dark. You've got one of those. Everything else in you can be off, and it stays on, and it looks after itself.
~80
See how little it does.
~105
A thought comes on from the wings, finds there's no scene, and wanders off again.
~115
Rows and rows of empty seats, and every one of them folded up.
~120
# The small hours
The building's cooling down. It creaks here and there. That's only wood, lying down.
~130
The boards under you. The bulb on its stand.
~140
Four o'clock, or five. You're not on until tonight.
~140
# The cleaner
A door opens at the back. It's the cleaner, with the radio on low. There's grey light coming down the corridor.
~15
Feel your hands, and find out what they're resting on. Move your feet from side to side.
~10
Breathe in, until the ribs remember how wide they go.
~8
Turn over on one side, and stay there a while. There's no costume to get into yet.
~10
Then open your eyes, and sit up. You can switch off the little light. Or leave it on. It uses hardly anything.
`,
  },

  // ---------------------------------------------------------------- Meditation
  {
    id: 'yawn-one-minute-pause', pillar: 'meditation', minutes: 1, voice: 'rowan',
    text: `
# In the doorway
Stop in the doorway, before you go through. Put one hand on the frame, if there is one.
~3
What were you just doing? You can leave it in the room behind you.
~5
Breathe out, and feel how tall you are.
~6
Nobody's expecting you for another breath. Have that one too.
~6
Now look at where you're going, and walk in.
`,
  },
  {
    id: 'meditation-2-while-you-wait', pillar: 'meditation', minutes: 2, voice: 'renee',
    text: `
# Waiting
So you're waiting for something. A bus, a download, somebody who's late. Good. These two minutes were going to go by anyway.
~3
Keep your eyes open. Nobody needs to know you're doing this. Feel both feet, and let the ground have some more of your weight.
~5
# Three breaths
Now one breath, followed all the way. The cool start of it... the top... and the long way down.
~5
And another. This time, notice the small gap at the bottom, before the next one comes.
~6
One more, and let your hands go loose.
~6
# Look
Look at something you'd normally look past. A door handle. A patch of light. Give it the whole of your attention, as if you'd have to draw it later.
~8
That's it. You're still waiting. You just aren't leaning forward any more.
`,
  },
  {
    id: 'meditation-2-until-the-kettle-boils', pillar: 'meditation', minutes: 2, voice: 'theo', bed: null,
    text: `
# Switched on
Fill the kettle, and switch it on. You've got about two minutes, and for once you aren't going to do anything else with them.
~3
Stand there, with your weight on both feet. Let your hands hang down, like a pair of gloves on a string.
~4
# Ticking
At first, nothing. Then a tick. Then a sort of whisper, as the bottom of the water starts to think about it.
~8
Feel your breath go in, and come out again. It's been warm this whole time. You never had to wait for it.
~8
# Boiling
There'll be a rumble, and it'll climb. When you notice you've gone off into this afternoon, come back for the noise. It's only on once.
~9
Listen for the click, or the whistle. Then wait for one more breath, before you reach for the cup.
`,
  },
  {
    id: 'meditation-2-a-bit-of-sky', pillar: 'meditation', minutes: 2, voice: 'charlotte',
    text: `
# Find some
Stand still, and find a bit of sky, well away from the sun. It needn't be much. The strip between two buildings will do, or the top of a window.
~5
Is it one colour all the way across? Have a proper look.
~8
# Looking up
Something's moving in it. A cloud, a bird, a plane, or only the light. Pick one, and let your eyes go along with it until it's gone.
~12
Unclench your teeth. People frown at the sky, as if it owed them something.
~8
Breathe in, and look as far up as it goes. Breathe out, and stay up there.
~11
# Down again
That's been going on over your head all day, and it'll be on all evening, for nothing. Come back down, and get on with things.
`,
  },
  {
    id: 'yawn-three-minute-breathing-space', pillar: 'meditation', minutes: 3, voice: 'rainbird',
    text: `
# The last note
You know the gap between two songs, when one's faded out and the next hasn't started? Three minutes of that. You can have your eyes open or shut.
~7
First, whatever was playing before this. The email, the errand, the thing you were humming. Let the last note of it go. It doesn't have to end nicely.
~12
# The gap
Now the quiet. It isn't empty. There's your breath in it, for one thing. In... and out.
~13
Stay for five of those. There's no need to count. They come in order anyway.
~30
If another song strikes up, and it will, you needn't sing. Back to the gap.
~15
# The next song
Open it up again. Your hands. Your back. The room, and what you can hear of it.
~10
In a moment you'll press play on the next thing. Before you do, decide how loud you want it.
`,
  },
  {
    id: 'yawn-five-minute-grounding', pillar: 'meditation', minutes: 5, voice: 'rainbird',
    text: `
# Pick it up
Take something small from nearby, and put it in your hand. A key, a spoon, a stone, the lid of a pen. It doesn't have to be special. Dull is good.
~8
Close your eyes, or let them rest on the floor. For the next few minutes, this is the only thing you own.
~5
# Weight
How much does it weigh? Let your arm go slack, so your lap holds your hand, and your hand only holds the thing.
~10
Feel which parts of your palm it touches, and which parts it misses.
~12
Is it still cold? Or has it started to borrow some heat from you?
~14
# Edges
Now turn it over, as slowly as you can bear. Let one fingertip find an edge, and follow it until it becomes something else.
~14
Your head will have things to say about this. What it's for, what it cost, what else you ought to be doing. Let it talk. Go back to the fingertip.
~16
There'll be one spot that's different from the rest. A scratch, a join, a rough place. Stay with that.
~16
# Hold still
Now hold it still. Feel your pulse, if it's there, against something that hasn't got one.
~14
And let the feeling of holding spread. The hand, and the arm behind it. The breath behind that. A whole person, sitting down, holding one small thing.
~20
# Put it down
Open your eyes and have a look at it, as though it had been handed to you a moment ago.
~6
Then put it down, and listen to the sound it makes. That's you, back. You can always pick it up again.
`,
  },
  {
    id: 'meditation-5-one-orange', pillar: 'meditation', minutes: 5, voice: 'rowan',
    text: `
# Before you peel it
You'll need an orange for this. A tangerine's fine, or anything else with a peel and pieces. Put everything else down, and sit somewhere you're allowed to make a mess.
~8
Look at it as if it were the first one. It's been up a tree, somewhere warm, for most of a year. Turn it round, and find the place where it hung on.
~12
# Peel
Put your thumbnail in. Slowly, now. There's a small spray of oil, and then the smell. Stop there for a moment. That's half of an orange, that smell.
~14
Go on peeling. Listen to it. It makes a noise like someone tearing very soft paper.
~18
# One piece
Take one piece, and hold it up to the light. See the veins, and the small bags of juice, all packed in the same direction.
~12
Put it in your mouth, and don't bite. What does your tongue do? It knows already.
~10
Now bite. Once.
~14
Cold, and sweet, and a bit sharp at the sides. Keep chewing until there's hardly anything left to chew. Notice how keen your hand is to get the next piece.
~16
# The next piece
Have the next one, then. Same again. One piece, all the way to the end, before you start another.
~34
# Sticky hands
Eat the rest however you like. Smell your fingers first. They'll be orange until this evening, whatever else happens to you.
`,
  },
  {
    id: 'meditation-5-between-stops', pillar: 'meditation', minutes: 5, voice: 'renee', bed: null,
    text: `
# Doors closing
This is for the bus, or the train, or the back seat of somebody else's car. If you're the one driving, turn me off, and have a good trip.
~5
Eyes open. Let them rest on something low, like the floor, or the back of a seat.
~10
# Sway
Feel what's moving you. The road comes up through the wheels, through the floor, and into your feet. You're being rocked, like a baby who won't go down.
~16
Quit bracing. Let your head wobble a little. Let your knees give on the turns.
~20
# Riding along
Now find your breath, in all that racket. It's small, but it's steady. In, and out, at about twenty miles an hour.
~24
The stops come and go, and there's no need to check each one. When your mind jumps off, get it back on at the next.
~28
# Everybody else
Look around, without staring. Each of these people got dressed this morning. Each of them is headed for someone, or away from someone.
~16
They're tired too. Breathe out, and wish them a seat.
~22
# Your stop
Yours is coming up. Feel your feet again, and the weight of your bag.
~6
Stand up when it's really time, and not before. You'll get off at the same speed as everybody else.
`,
  },
  {
    id: 'yawn-seven-minute-unwind', pillar: 'meditation', minutes: 7, voice: 'theo',
    text: `
# The table
The day's over, or near enough. Sit down somewhere, and don't tidy anything first.
~4
Imagine an old wooden table in front of you. We're going to turn out your pockets onto it, as you might when you've just come in.
~5
Breathe in. And as you breathe out, let your coat come off your shoulders. The real muscles, under the imaginary coat.
~9
# Turning out
What's the first thing in there? Most likely it's whatever you were doing an hour ago. Don't open it. Feel its size, and put it on the table.
~12
Reach in again. Something somebody said. It's got an edge to it. Out it comes.
~14
Now something unfinished. There's always one. Set it down near the front, where you'll find it in the morning.
~14
Keep going on your own for a while. One at a time, and a breath out for each.
~32
Right at the bottom there's usually something small and good that you'd forgotten. A joke. The light on a wall. Someone holding a door. Have a look at that before you put it with the others.
~18
# Empty hands
So there's your day. It's all there, and none of it's in your hands.
~10
Turn them over, and feel how empty they are. How light, at the ends of your arms.
~16
You'll want to pick something up again. Everybody does. When you notice you're holding it, put it back down, and breathe out.
~36
# Evening
Now let the table be, and come back to the chair. The weight of you in it. Whatever the evening smells like.
~12
The things will still be there tomorrow. They don't need you to sit up with them.
~8
Get up slowly. And leave the coat where it is.
`,
  },
  {
    id: 'meditation-7-dont-scratch', pillar: 'meditation', minutes: 7, voice: 'charlotte',
    text: `
# Keep still
Here's a game. Sit down, get comfortable, and then don't move for seven minutes. That's the whole of it. You can breathe, and you can swallow.
~6
Choose your position carefully, because you're going to be living in it. Hands on your legs. Back straight. Good. Starting now.
~15
# The itch
It won't take long. The side of your nose, usually, or somewhere on your scalp. An itch that wasn't there until I mentioned it.
~14
Don't scratch. But don't grit your teeth about it, either. Go and have a look at it. How big is it? Is it sharp? Has it got an edge?
~20
Watch it closely, and you'll see it isn't one thing. It prickles, it stops, it comes back a bit to the left.
~25
# The top of it
There'll come a point where it's the only thing in the world, and you've simply got to. That's the top. It's like a wave, and it can't stay up there.
~25
Breathe out slowly. See if you can be there when it goes.
~28
It's funny. You never do see it leave.
~22
# The next one
Something else will want you now. A knee. Your phone. A sudden need to fix your collar.
~27
Same again. You feel the pull, and your hands stay where they are. There's a space there, between the wanting and the doing. It's roomier than you'd think.
~34
# Free
All right. You can move. You can scratch anything you like.
~6
Does it still need it? Later on, something's going to itch, and it won't be your nose. Give that a minute, too.
`,
  },
  {
    id: 'meditation-7-the-washing-up', pillar: 'meditation', minutes: 7, voice: 'rowan', bed: null,
    text: `
# Taps
Go and stand at the sink. There's something in it, I expect. We're going to wash up, and that's all we're going to do.
~5
Run the water until it's hot enough. Put in the soap. Watch the bubbles come up, and don't hurry them.
~20
# The first cup
Now, your hands go in. Stop there. Feel where the heat begins, like a bracelet around each wrist.
~14
Pick up a cup. One cup. Go round the inside of it, and round the rim, where somebody's mouth was.
~16
Rinse it, and put it down to drain, as if it were worth a great deal of money.
~14
# The next thing
And now the next thing. Never mind the pile. You can only ever wash the one that's in your hands.
~32
Your head's probably somewhere else by now. It doesn't think much of washing up. Come back to your fingers. They're having quite a nice time.
~32
Stand up straight for a moment. Drop your shoulders. Plates don't need them.
~28
# The pan
There's always one that's worse than the others. Leave it till the end, by all means, or do it now. Small circles.
~28
When you catch yourself racing to be finished, slow down. What was it that you were going to do next, that's so much better?
~30
# Dry hands
Let the water out, and listen to it go. It always says the same rude thing.
~10
Dry your hands properly, one finger after another. There. The cups are clean, and your hands smell of lemons.
`,
  },
  {
    id: 'meditation-10-begin-again', pillar: 'meditation', minutes: 10, voice: 'charlotte',
    text: `
# Sitting down
Sit so that your back can hold itself up. Not like a soldier. More like a plant that's been watered.
~5
Let your eyes close, or leave them half open on a patch of floor.
~6
Where do you feel your breath most plainly? It might be the nose, or the chest. It might be low down, under your hands. Choose one place, and we'll stay there.
~12
# Counting
Here's the whole of the practice. Breathe in. Breathe out, and at the end of it say, one, to yourself. The next breath out is two. Up to ten, and then back to one.
~6
There's nothing more to learn. You'll lose count. Everyone who has ever done this has lost count. When it happens, you begin again, at one.
~45
If you're on seven, lovely. If you're on thirty-four, or planning supper, lovely. One.
~45
Some breaths are long, and some hardly bother. You're not marking them. You're only keeping count.
~45
# Noticing
Look at what happens when you catch yourself drifting. For a second, you're wide awake. That isn't the mistake. That's what you came here to practise.
~15
So no telling off. You wouldn't shout at a puppy for wandering off the path. You'd go and fetch it. Breathing out... one.
~60
Check your shoulders. They sometimes try to help with the counting.
~50
# No numbers
Now put the numbers down, and keep the breath. Only the feeling of it coming, and the feeling of it going.
~40
If you get restless here, look closer. Where does a breath start? See if you can catch the very first of it.
~45
You may find it breathes you. Nobody's steering, and still, here comes another one.
~50
# Getting up
Let it be an ordinary breath again. Hear the room. Feel your weight on the seat.
~8
Some time today you'll notice you've been miles away. You know what to do about it. One breath out, and begin again.
`,
  },
  {
    id: 'meditation-10-dont-feed-the-fire', pillar: 'meditation', minutes: 10, voice: 'theo',
    text: `
# Sit close
There's a fire going. You can have it in a grate, or on a beach, or in a ring of stones somewhere. Sit close enough to feel it on your shins.
~8
Straight back, loose arms. Let your eyelids come halfway down, as they would with the heat.
~14
You've never had to try to look at a fire. It does the work. Let your breath be like that. It goes up, and it dies down, and you look on.
~40
# Another log
Now, a thought. Every thought you have arrives with a log under its arm. And you're very kind, and you take the log, and put it on.
~14
So then there's a blaze. What he said, what you should've said, what you'll say on Thursday. You know how that goes.
~14
This time, leave the log where it is. There's no call to put the fire out, or to argue with it. Just don't feed it.
~45
Put on another one, did you? Sit back. It'll burn down like the rest.
~50
Have a look at what a thought does if it's given nothing. It flares up, it spits a bit. And then?
~55
# Embers
It's lower now. There's more red in it than yellow. You can see further into it, like that.
~50
Feel the warmth on the front of you, and the cool air on your back. Breathing in. Breathing out.
~60
A spark goes up. Let it go without you.
~55
# Burnt down
It's nearly out. Nobody put it out. It ran out of things to burn.
~10
Rub your hands together. Put them over your eyes for a moment, if you'd like to, while they're warm.
~8
And open your eyes behind them. There's plenty of wood left. You can decide about that later.
`,
  },
  {
    id: 'meditation-10-the-shirt-on-your-back', pillar: 'meditation', minutes: 10, voice: 'rainbird',
    text: `
# A sleeve
Take hold of your sleeve, or your collar. Anything you've got on will do. Rub it between your finger and your thumb, and shut your eyes.
~10
You put this on this morning without a thought. Let's have the thought now.
~8
Settle into your seat first, and breathe out a couple of times, until you've properly arrived in your clothes.
~22
# The field
Let's say it's cotton. Something on you probably is. So somebody planted it. It was a field once, a long way from here, with a low white crop, and weather. A man looked at the sky, and worried about rain.
~30
The rain came, in the end. It's in there as well.
~28
# The thread
Then it went off to be spun. There's a mile or two of thread in what you're holding. Picture the noise of that place, and the woman who walks up and down between the machines, with something in her ears.
~35
She'd have been thinking about her supper, or her daughter. She was there while your sleeve was being made, and she'll never know that it was yours.
~40
# The needle
Someone else sewed it. Find a seam, and run your nail along it. Every one of those stitches went under somebody's hands, and somebody's eyes.
~25
It might not have been a fair day's pay. That can be in here, too. You needn't look away, and you needn't solve it before lunch.
~42
# The road
A driver had it in the back of a lorry, at four in the morning, with the radio on. Someone carried the box. Someone folded it, and put it where you'd see it.
~42
How many's that? And you came here today thinking you'd got dressed by yourself.
~45
Breathe in, and feel it stretch across your back. Breathe out. All those hands, holding on quite lightly.
~45
# Your own hands
Now put your own hands in your lap. They've made things as well, that someone's leaning on at this minute, without a thought.
~14
Open your eyes. Straighten your collar. You're wearing quite a lot of people, and it suits you.
`,
  },
  {
    id: 'yawn-twelve-minute-open-awareness', pillar: 'meditation', minutes: 12, voice: 'rainbird',
    text: `
# The bench
There's a room at the aquarium that people walk through on the way to the sharks. It has one very big tank in it, and a bench. We're going to stay on the bench.
~8
Sit up, so you can see. Let your hands lie in your lap. The room's dark, and the light comes from the water.
~15
Take a breath or two, and let your eyes get used to it.
~25
# Fish
Things swim past. You don't know what'll come next, and it's not up to you. A silver one. That was a sound from outside.
~22
A small, quick one. Something you forgot to do.
~22
Here's a big, slow, grey one, with an old face. You know him. He comes round every day at about this time.
~28
No tapping on the glass. Let each one come in from the one side, and go out at the other.
~50
# Nose against the glass
You'll find you've followed one. You've walked the whole length of the tank beside it, with your nose on the glass, and you've no idea how long it's been. Everybody does it.
~12
Come back to the bench. It's still warm.
~55
An ache in the back is a fish. Being bored is a fish. Wondering if you're doing this right, that's one of those little stripy ones, and they come in shoals.
~60
# The water
We've been looking at the fish. Now look at what they're swimming in.
~25
It was there the whole time, and you looked straight through it. It doesn't grab at them. It closes up behind them when they've gone.
~52
Let your eyes go wide, and take in the whole tank, with or without anything in it.
~58
Clear, and lit from somewhere.
~62
# Closing time
There's a man with a bunch of keys, and he's quite nice about it. It's time to go.
~10
Feel the bench. Your feet. Your back. The weight of your own two hands.
~10
Open your eyes, if they've been shut. There are fish out here as well. Say hello to the big grey one.
`,
  },
  {
    id: 'meditation-15-open-window', pillar: 'meditation', minutes: 15, voice: 'rowan', bed: null,
    text: `
# The window
If there's a window near you, open it a little. If there isn't, leave the door ajar, or leave it all as it is. We only need whatever sounds are going.
~15
Sit, or lie down if you'd rather. Shut your eyes. The ears take over, as they do in the dark.
~10
Don't go out looking for sounds. Be more like a bowl left on a step, in the weather. Things will drop in.
~40
# Close by
Start close. The nearest sound is probably you. The breath in your nose. Cloth moving. A swallow.
~30
Then the room. A fridge, a clock, the pipes. The hum you stopped hearing a year ago.
~40
See if you can hear it before you know what it is. Not a car. Just something low that swells, and thins out, and goes.
~40
Your own blood makes a sound, if the room's quiet enough. A high thin one, and a low one under it.
~40
# Far off
Now let your hearing go further. Down the street. Past the end of it.
~35
What's the most distant thing you can hear? Rest out there, on the very edge, where you're not certain if it's a sound at all.
~45
Between one sound and the next, there's a gap. You can listen to that, too.
~45
Some of them you'll like and some you won't. The drill, the dog. Notice the little flinch, and then notice the sound's gone on without it.
~50
# All of it
Let near and far come at once. You're not choosing now. It's a piece of music nobody wrote, and it's never going to be played again.
~60
You'll find you're leaning toward one of them. Lean back. Let the sounds do the travelling.
~55
Thoughts make a kind of noise too. Let them be one more thing you can hear through the window. Somebody else's radio.
~75
# Underneath
Every sound you've heard has stopped. Listen for what it stopped into.
~60
There's a quiet that doesn't mind being interrupted. It was there under the traffic. It's here under my voice.
~80
# Coming in
Come back in from the edges. The street. The room. Your own breath, the nearest thing.
~12
Move a hand, and hear it move. Open your eyes, and let what you see join in with the rest.
~6
You can leave the window open.
`,
  },
  {
    id: 'meditation-15-the-porch', pillar: 'meditation', minutes: 15, voice: 'renee',
    text: `
# Next to it
Something's been bothering you. Maybe you know what it is, and maybe you just know it's there. We're not going to get rid of it. We're going to go sit next to it.
~8
Sit however you'd sit on a porch step. Elbows on your knees is fine. Let your breath find its own pace.
~25
# Where it is
So where is it? Don't tell the story yet. Look in the body. The throat, the chest, the stomach. Something's tight, or heavy, or hot.
~25
If there's more than one place, take the one that's easiest to sit near. If it's something that knocks you flat, keep it for a day when there's a friend around.
~22
And if it feels like nothing much, sit next to nothing much. That counts.
~30
# Moving over
Picture it out on the step, beside you. You know how it is when a friend's having a hard time. You don't give a speech. You move over.
~15
So move over. Leave it some room. You could put a hand where it hurts, if that helps.
~45
Ask it one thing. How long have you been out here?
~40
You might get words, and you might get a picture, or only a sort of ache. Leave it at that.
~55
# Good company
Your mind's going to want to fix it. It'll get up and start looking for tools. Call it back, and pat the step.
~45
Breathe in, and it's there. Breathe out, and it's there, and so are you.
~60
Is it the same as when we sat down? It might be bigger. It might have turned into something else. Sad, where it used to be mad.
~65
You're allowed to like this feeling, and you're allowed not to. You can be decent to it either way.
~70
# The street
Now look up. There's a street out there. There's a tree, and somebody's sprinkler. The evening's coming down on all of it.
~40
The feeling's still on the step. But look how much else there is.
~70
# Going in
Take your hand off, if you had one there. Give your shoulders a roll.
~8
Maybe you haven't figured anything out. It's had some company, and that's more than it had this morning.
~8
Open your eyes. You can go in now, and it can come with you, or it can sit out a little longer.
`,
  },
  {
    id: 'meditation-15-up-close', pillar: 'meditation', minutes: 15, voice: 'rainbird',
    text: `
# When nobody's looking
You've had about twenty thousand breaths since this time yesterday, and I doubt you could describe a single one. So let's look at a few of them from very close up.
~8
Sit comfortably, and close your mouth, if your nose is clear. Don't improve your breathing for me. I'd like to see it as it is when nobody's looking.
~30
# At the door
Begin at the nostrils. There are two of them, and they're hardly ever the same. Which one's doing more of the work today?
~30
Feel the air on the way in. It's cool, and it's a bit dry. Now the way out. What's changed?
~45
See if you can feel it on the upper lip. It's only just there. You have to get quiet to catch it.
~55
# On the way down
Follow one in. Past the back of the nose, and down the throat, until you can't feel it any more. Where did you lose it?
~35
And another. There's a place where the air stops being something you feel, and turns into something that moves you. Look for that.
~50
The ribs go up and out, like the handle on a bucket. The sides of you, too. Even your back has a go.
~50
# The turn
There's a moment when in becomes out. Is it a corner, or a curve?
~45
And at the bottom, when it's all gone, nothing happens for a bit. Don't fill it in. See who starts the next one.
~62
# One whole breath
Now put it all together. One breath, from the first touch at the nose, all the way round to the same place. And then the next one, which is a different breath.
~62
If you've wandered off, you'll have missed three or four. There's another one along directly.
~68
Some will be ragged, and some will be so fine that you'll wonder if you're breathing at all. You are. I've checked.
~75
# Further back
Let go of the magnifying glass. Feel the whole of you being breathed, from a little way off.
~40
That's all it is. It's the most ordinary thing you do, and you can visit it in any queue, in any meeting, without getting up.
~8
Open your eyes. Twenty thousand more by tomorrow. Try not to miss all of them.
`,
  },
  {
    id: 'meditation-20-a-place-at-the-table', pillar: 'meditation', minutes: 20, voice: 'renee',
    text: `
# Empty chairs
Tonight you're having people over. Not really. But I'd like you to picture the table, and the lamp, and a few empty chairs.
~6
Get comfortable yourself first. Put a hand on your chest, and breathe under it for a minute.
~30
There's no cooking to do. All that each guest gets from you is a kind wish, said quietly, in your head. You don't have to feel a thing. You're only setting places.
~10
# Someone easy
The first one through the door is easy to love. A friend, a grandmother, a dog. Somebody whose face makes yours go soft.
~12
See them sit down. And say to them... I hope you're well. I hope you're safe tonight. I hope somebody makes you laugh.
~30
Put it in your own words if mine don't fit. And mean it as much as you happen to mean it.
~40
Where are they, do you think, at this minute? Doing the dishes, maybe, or asleep in a chair. They've no idea you're doing this.
~40
Feel what your chest is doing. That warmth, if there is any, is what we'll be passing around.
~35
# You
The next chair is yours. This is the one where people tend to find something to do in the kitchen.
~8
Sit down. Look at yourself the way that first guest would. Tired, probably. Trying.
~15
I hope you're well. I hope you're safe tonight. I hope things get easier, and that you notice when they do.
~40
If it feels awkward, let it be awkward. Keep the chair pulled out.
~60
# A stranger
Now somebody you've seen, and never thought much about. The man at the pharmacy. A neighbor with a heavy door.
~12
They've got a whole life, as full as yours. Something's hurting them that they haven't mentioned. Give them the good chair.
~15
I hope you're well. I hope you're safe tonight. I hope there's someone waiting up for you.
~45
You'll probably never know what becomes of them. You can wish them luck all the same.
~45
# Someone difficult
And there's one more knock. Don't pick the worst person. Pick someone who gets under your skin a little.
~10
You don't have to like them, or let them off. They can sit at the far end. It's only that they get hungry too.
~20
I hope you're well. I hope, for everybody's sake, that things get easier for you.
~50
If that's too much today, turn back to the friend you started with. They saved you a seat.
~60
# Everyone
Now look down the whole table. It's longer than you thought. There are people at it you'll never meet, passing the bread.
~30
One wish, for the lot of you. May we all be all right.
~70
There's a child asleep under the table. There's a man who only came in to get warm. No one's asking them to leave.
~70
Sit there in the noise of it for a while. You don't need to say anything.
~110
# Coats
They get their coats. It takes forever, the way it always does.
~10
Come back to your own breathing. Your own hand, your own chair.
~10
When you next see one of them, the friend or the stranger or the other one, you don't have to do anything about it. You'll just know that they've been over.
`,
  },
  {
    id: 'meditation-20-the-bench', pillar: 'meditation', minutes: 20, voice: 'theo',
    text: `
# Someone's there already
An old man sits in the park every day, for an hour or so, always on the same bench. He hasn't got a paper. He isn't feeding the birds. If you asked him what he was doing, he'd have to think about it.
~10
We're going to learn it from him. Sit down beside him. He won't mind, and he won't talk.
~12
Sit as he does. Both feet on the ground, hands on the knees, the back straight enough that it doesn't complain. Eyes a bit open, looking at nothing.
~25
# No instructions
In other sittings, there's something to do. Follow the breath, count it, name things. There's none of that here. This one's only sitting.
~30
So what do you do with your mind? You don't do anything with it. It can sit too.
~55
It'll bring you things, like a dog with a stick. Leave the stick on the ground.
~65
# Leaving something out
You'll think, this can't be right. I must be leaving something out. He used to think so as well.
~55
You'll want to make it better. A deeper breath, a calmer face. Leave that too.
~65
If you've gone off somewhere, well, you've come back. Nobody rang a bell. You were away, and now you're sitting on a bench.
~75
# An hour or so
A woman goes by with a pram. The shadow of the lamp post is over there now. It used to be over here.
~80
You're alive, on a bench, and nothing's being made of it.
~95
He shifts his feet. So do you, if you like.
~95
It isn't for anything. You won't be sent a certificate.
~105
Sitting.
~115
# Getting up
After a while he gets up. He doesn't look at his watch. The sitting's finished, and that's how he knows.
~10
Rub your knees. Feel the air on your hands. Turn your head, and see what's on either side of you.
~10
He nods at you, once. That's quite a lot, from him. Same time tomorrow, he means. Or don't.
`,
  },
  {
    id: 'meditation-20-backwards-through-the-day', pillar: 'meditation', minutes: 20, voice: 'charlotte',
    text: `
# From here
Most evenings we run the day forwards, and get stuck somewhere around eleven. Tonight we'll do it the other way. We'll start from here, and walk backwards to this morning.
~8
Sit, or lie down. Feel this minute first, since it's the end of the story. Your back. The light in here. My voice.
~20
You aren't going to mark any of it. No should have, no next time. You're walking back through a house, and looking into each room from the doorway.
~15
# This evening
So, just before this. What were you doing? Where were your hands?
~40
And before that. The last thing you ate. Who was there, if anyone was.
~45
Back you go, to coming in. The door, the key, the bag put down. How did your shoulders feel, right then?
~50
# This afternoon
Now the journey, the other way about. The streets run back past the window, or you walk home with your heels first.
~40
The middle of the afternoon. It's probably a bit of a blur. Look for one thing in it. A face. A cup. Something on a screen.
~55
If you hit a bad bit, don't go in. Stand in the doorway, and breathe out. It's already over. You're only passing, on your way to lunch.
~55
Lunch, then. What did it taste of? If you've no idea, well, some of the day went by without you.
~50
# This morning
Keep going. The words go back into people's mouths. The emails unsend themselves. It's all getting lighter as you go, because less and less has happened yet.
~55
Was there anything, this morning, that you liked? It could be very small. Somebody's laugh. Warm water. A good parking spot.
~65
Stay in that room a little longer than the others.
~75
# Before anybody needed you
Back through breakfast. Back up the hall. You take off your clothes, and get into bed, and pull up the covers, and it's early.
~35
The alarm hasn't gone. There isn't a mark on the day. Lie there a minute.
~95
That person didn't know what was coming. They got up anyway. Be nice about them.
~85
# Forwards
Now let it go by once more, the right way round, and quickly. Bed, breakfast, lunch, the road, the door. And here you are.
~25
That was today. There won't be another one of it. You can put it away.
~60
Feel the end of it again. Your weight, your hands. One long breath out.
~12
Open your eyes, if you're staying up. And if you're off to bed, the covers are already down.
`,
  },
  {
    id: 'meditation-25-a-slower-walk', pillar: 'meditation', minutes: 25, voice: 'rainbird', bed: null,
    text: `
# Before you set off
This one's for your legs. You'll want shoes, and a way you know well. A path, a park, a quiet street. Up and down a hallway will do.
~6
Keep your eyes open the whole time, and keep me quiet enough that you can hear what's coming. If you need to stop at a kerb, stop. That's part of it.
~8
Stand still for a moment first. It's odd how rarely we do it. Feel how your ankles are always making tiny corrections, to keep you up.
~20
# Setting off
Now walk. Not in slow motion, only as if you'd left ten minutes early.
~25
Put your attention down in your feet. The heel lands. The weight rolls forward. The toes push off, and the other foot's already on its way.
~45
Left... right. You learned this before you learned to talk, and you've hardly looked at it since.
~50
See how little it takes to keep going. You tip forward a fraction, and a leg comes to meet you.
~50
# Hips and arms
Come up a little higher. The knees, bending and straightening. The hips, with their small sway from side to side.
~45
Your arms know how to do this, too. See if you can let them swing without helping.
~50
Drop your shoulders. Unclench whatever's clenched. People walk for miles with a tight jaw, and never notice.
~60
# Breath and steps
How many steps go by on one breath in? And how many on the way out? There's no right number. Count a few, to find out.
~45
If the breath out would like an extra step, give it one.
~55
When you get to the end of your path, turn round as though turning were worth doing too.
~50
Your mind will have got home already, or gone back to the office. That's fine. The next footstep is always happening here.
~70
# Looking
Now lift your eyes. Let the looking be as lazy as the walking.
~30
Find something green. Or failing that, something that was put there by hand, by someone, on some morning or other.
~50
Look up, as well. There's a good deal of sky most days, and hardly anyone's using it.
~50
Look at the light, and what it's landing on. It's different from the last time you came this way. You may be the only one who's noticed.
~75
# All at once
See if you can have it all at the same time. The feet, the breath, the air on your face, the sounds going past you.
~70
Things come toward you... they go by... and you don't need to keep any of them.
~70
Somebody may walk past you. They've got two feet and a breath, the same as you.
~65
I'll let you walk for a while without me.
~150
# Slower
Let your pace drop now. Slower than is sensible.
~40
Feel every part of a single step. The lifting. The carrying. The putting down.
~60
And slower still, until you've more or less stopped.
~20
# Standing
And stand. Something in you is still walking. Give it time to catch up.
~25
Feel the ground hold the soles of your feet. It's been doing that the whole way.
~12
That's the walk. You'll take a few thousand more steps before bed. See if you can be there for one or two of them.
`,
  },
  {
    id: 'meditation-25-old-light', pillar: 'meditation', minutes: 25, voice: 'rowan',
    text: `
# Outside
If you can, do this one out of doors, at night, on your back, with a blanket over you and another underneath. If you can't, turn off the lamp, and lie where you are. The stars are up there just the same. There's only a ceiling in the way.
~12
Give your eyes time. They need a good ten minutes to get used to the dark, and so does everything else.
~40
Feel the ground first. You'll want to know where it is.
~40
# The first few
To start with, there are only the bright ones. Or the thought of them. Look at one, and breathe in. Look at it, and breathe out.
~60
It seems to shake. That's not the star. That's the air, all the miles of it, and you're at the bottom, breathing it.
~60
# More of them
The longer you look, the more there are. They were there when you lay down.
~60
It's the same in here. Be still for a bit, and there's a small ache you hadn't noticed. The sound of your own blood. Some feeling, a faint one, that's been there since the morning.
~70
Let them all come out. You needn't join them up into animals.
~80
# Old
The light from some of them set off before you were born. It's been coming all this time, in a straight line, without stopping, and it's ended up in your eye.
~60
And some of it set off a thousand years ago, when somebody else was lying in the grass, looking up.
~80
Whatever you were worrying about this afternoon, put it out there for a moment, next to that.
~70
It still matters. It matters down here, under the blanket. It's a small, warm, important thing.
~90
# Turning
You can't feel it, but you're moving. The whole garden is, and the house, and the sea. Watch one star against the edge of a roof, and in a minute or two, it's shifted.
~80
Thoughts go over, too, as slowly as that, if you don't chase them.
~90
A plane goes by, blinking. Everyone in it's asleep, or watching a film.
~90
# Which way is up
Here's something to try. You think you're lying on your back, looking up. But there isn't any up, out there. You could just as well be looking down.
~25
So you're on the front of the world, held on by your whole back, looking out over the edge into all that. And you don't fall.
~100
It's got you. It's had you all along.
~110
# Back in the garden
Let your eyes come in closer. The dark shape of a tree, or the lampshade. The edge of the blanket.
~14
Rub your hands together. Move your feet. You'll be a bit stiff, and a bit cold, if you're out there.
~10
Some of that light's still on its way, and it'll get here on some other night. There's no need to wait up for it.
`,
  },
  {
    id: 'meditation-25-whos-asking', pillar: 'meditation', minutes: 25, voice: 'renee',
    text: `
# One question
I'm going to ask you one question today, and I'm going to ask it a few different ways. You don't have to come up with an answer. It works better if you don't.
~8
Sit up, and get your weight even on both sides. Close your eyes. Five slow breaths to start.
~45
# Who's hearing this
You can hear my voice. So somebody's listening. Where are they?
~32
You'll probably point to your head. A spot behind the eyes, kind of in the middle. Go take a look. What's actually there?
~55
Some pressure, maybe. Some dark. A feeling of being there. You can notice all that. So who's doing the noticing?
~70
If it makes you a little dizzy, come back to your feet for a while. They never worry about this.
~65
# Whose hands
Try it from the other end. You can feel your hands. They're yours, but you're not your hands. You're whoever knows that they're warm.
~60
There's a mood in here today. Ten years ago you had other ones. Somebody saw those come and go, too.
~70
And the thoughts. Wait for the next one. Stand at the door, and see it come in.
~65
There. You saw that. It said, I, probably. They nearly all do. Did the thought say it, or did you?
~80
# An open door
Don't try to solve it. It isn't a riddle, and I'm not holding out on you. Hold the question like an open door, and feel the draft.
~95
Who's asking?
~105
If your mind comes up with something smart, say thank you, and look at who's feeling smart.
~95
# Nobody home
Sometimes you look, and there's nobody there. There's just hearing, and a room, and breath. You've been here before. It's like this whenever you're lost in a good song.
~105
So quit looking. Let there be sounds. Let there be a body, sitting.
~125
Even with nobody running it, it all keeps going.
~125
# Your name
Now let's put you back together. What's your name? Say it, inside.
~10
It fits, doesn't it. It's like a coat you've had for years. Feel your face, your shoulders, your feet on the floor.
~10
Open your eyes, and look at something, and for a second don't say who's looking. Then go find out what's for dinner.
`,
  },
  {
    id: 'meditation-30-the-harbor', pillar: 'meditation', minutes: 30, voice: 'theo',
    text: `
# The wall
Think of a small harbour, early, before the cafes open. You've got a place on the wall, with your back against something solid. You're here for the morning, and you didn't bring a book.
~8
Sit in whatever way you can keep up for a good while. Let your spine be tall, and everything hung from it be loose.
~15
People imagine meditation is a kind of work on the mind. This is more like watching boats.
~12
# The water
First, the water. It lifts, and it settles. That's your breathing. Watch it do that against the harbour wall.
~60
Don't make it deeper. The sea's not trying to be deep.
~60
There's a moment at the top, when the water's finished rising and hasn't thought of falling. And another at the bottom.
~65
When you notice you've gone off somewhere, there's no harm done. Look back at the water. It's been lifting and settling all this time.
~80
# Boats
After a while, boats come in. A boat is anything that turns up. An itch. A sound. A worry with its engine running.
~10
You see it come round the point. You see what sort of a boat it is. It does whatever it does... and it goes out again.
~70
The only mistake you can make, and it isn't much of one, is to find you've climbed aboard. You're halfway to Tuesday before you know it. So, step off. You're back on the wall.
~90
You could give each one a name as it goes by. Planning. Remembering. Sore knee. And then let it go on past.
~80
Some have your name painted on the side. Those are hard to let go by. Watch them all the same.
~80
And there'll be stretches with no boats at all. You don't need to go and look for one.
~80
# Swell
Some mornings there's a swell. If something strong has come in today, sadness, or a temper, or plain restlessness, let it tie up for a while.
~20
Where does it sit in the body? Is it moving, or still? You're not fixing it. You're finding out how big it is.
~90
The harbour's bigger. It's had all kinds in here.
~90
# The whole harbor
Now here's a thing to try. Instead of watching from the wall, be the harbour.
~15
Wide, and open on one side. Boats in, boats out, gulls, bells. All of it happening in you, and none of it being you.
~110
Nothing to lean toward. Nothing to hold off.
~110
If you've climbed aboard something, you know how it goes. Step off. The stone's still warm where you were sitting.
~100
Rest as the whole place. The water, the wall, and the space over them.
~140
# Slack water
There's a time between the tides when the sea stands still. It doesn't last, and nobody can make it come.
~15
If it's quiet in you, let it be quiet. If it isn't, that's the harbour too.
~120
A gull stands on one leg. The ropes hang straight down.
~130
# Chairs on stone
The cafes are opening. You can hear a chair being dragged across stone.
~12
Feel the seat beneath you. Your hands, your face. The size of the breath you're taking now.
~12
Have a stretch, and open your eyes a crack, and then the rest of the way.
~10
Boats will be coming and going all day. You know where the wall is.
`,
  },
  {
    id: 'meditation-30-not-much', pillar: 'meditation', minutes: 30, voice: 'charlotte',
    text: `
# Half an hour
I'm not going to say much in this one. You've got half an hour, and it's mostly yours. I'll speak up now and then, so you know I haven't gone home.
~8
Build yourself a seat you can stay in. A cushion, so your knees are lower than your hips, or a chair that's hard enough. Sit tall, with your chin in a little.
~20
If something really hurts, move. If it only grumbles, see how long it grumbles for.
~15
Here's what you'll be doing. Feel the breath, low down in the belly. When you've lost it, find it again. You could do that for thirty years, and people have.
~130
# The noisy part
Still here. Belly.
~175
The first ten minutes are the noisy ones. It's like a classroom settling.
~185
# The middle
Check your hands. They'll have made some sort of plan. Undo them.
~195
You might be bored. Good. Have a look at it. What's it made of?
~205
Belly.
~215
# The far side
This is where people start to wonder if the thing's broken, and I've stopped. No. There's some way to go yet.
~195
Is there anything you're waiting for? Put that down too.
~185
# The last minute
We're coming up to the end. Don't lean. Do this last minute as if there were another hour after it.
~55
And that's it. Let yourself move. Do it slowly, and start with the small things.
~10
Your legs may have gone to sleep. One of you had to. Give them a rub.
~6
Open your eyes. That was half an hour of your life, and you were there for a fair bit of it.
`,
  },
  {
    id: 'meditation-30-one-stitch', pillar: 'meditation', minutes: 30, voice: 'renee',
    text: `
# Casting on
We're going to knit something, and it's fine if you never learned how. All you need is one long piece of yarn, and your breath will do. You've been spinning it since you were born.
~8
Settle into your chair like somebody who'll be there all evening. Feet flat. Elbows in. Let your head balance.
~25
One breath is one stitch. In through the loop... and out, and off the needle. That's all there is to it.
~45
# The first row
Let's do a row. Ten stitches. There's no point hurrying to the end of it, because at the end you turn around, and there's another row.
~80
Some of them are tight, and some are loose. When you're worried, you knit tight. Everyone does. Let the next one be a little roomier.
~80
Turn around. Another row.
~90
# Dropped stitches
At some point, you'll look down, and you've dropped one. You were off somewhere. You've been gone for half a row.
~15
There's no need to rip it all out, or to feel bad. You reach down, and pick up that one stitch, and you go on from there.
~75
You'll drop a lot of them. I'd worry about a person who said they hadn't.
~80
Picking it up is the skill. Anyone can knit when they're paying attention.
~90
# Other colors
Now, look at what else gets worked in. There's a gray stretch, where you were tired. There's a bright thread, and you don't know where it came from.
~60
Sounds go in. The heater, a door, somebody on the stairs. In, and through, and off.
~80
If something sad comes up, it goes in too. It's strong yarn. Leave it out, and there'll be a hole there.
~90
# Nobody's scarf
How long is it by now? Don't measure. It could be a scarf. It could be a very long sock.
~70
The needles click. The light's moved off the window.
~105
One stitch.
~115
You can't knit the next one yet, and you can't knit the last one over. That saves a lot of time.
~115
One stitch.
~125
# Unraveling
Now find the loose end, and pull. Gently. The whole thing starts to come undone, row after row, in little jumps.
~30
The tight part, the gray part, the bright part. It goes back to being yarn. It's all still there, in your lap, soft and a bit crinkled.
~60
No more stitches. Let the breath come and go, and don't make anything out of it.
~105
# Put away
Okay. Feel your chair. Feel your fingers, and stretch them, because they've been working.
~10
Roll your neck around. Take one breath just for the pleasure of it.
~10
Open your eyes. If somebody asks what you made, you can tell them. Half an hour of nothing at all, and you did it by hand.
`,
  },

  // ---------------------------------------------------------------- Hypnosis
  {
    id: 'yawn-two-minute-reset', pillar: 'hypnosis', minutes: 2, voice: 'theo',
    text: `
# Eyes up
Without moving your head, look up. Higher, as if you could see your own eyebrows. Keep looking up there, and slowly let the lids come down.
~2
Take a deep breath in, and hold it.
~2
Breathe out. Let the eyes go soft, and let the rest of you float.
~6
# Floating
You might be in a bath, or out on a calm lake. Somewhere that carries you. With every breath out, it carries a little more.
~7
And while the body floats, tell it one thing. I can take this a step at a time. Say it once, as though you'd already decided.
~8
# Three, two, one
Press a thumb and finger together. Next time you press them, you'll remember this.
~3
Now, three, get ready to come back. Two, with the lids still shut, look up again. One, let them open. Make a fist... open it. There you are, all the way back.
`,
  },
  {
    id: 'hypnosis-2-dont-send-it-yet', pillar: 'hypnosis', minutes: 2, voice: 'rainbird',
    text: `
# Eyes up
Take your thumb off the button. Whatever you've written, it'll still be true in two minutes. Put the phone face down.
~3
Eyes up, as though you were looking for rain through your own forehead. Hold them there. Close the lids. Breathe in...
~2
And breathe out. Eyes loose, hands loose. Let yourself float, an inch or two above how cross you are.
~9
# Two of you
From up here, you can see two people. One of them's right, and has sent it. How's that going, an hour from now?
~9
The other one's right as well. They've had a glass of water, and they've taken out one sentence. Be that one for a breath.
~9
# Three, two, one
Three, feel your feet. Two, lids shut, eyes up again. One, open them, and stretch your fingers. You're awake, and it's your move. Read it once more.
`,
  },
  {
    id: 'hypnosis-2-warm-hands', pillar: 'hypnosis', minutes: 2, voice: 'rowan',
    text: `
# Eyes up
Look up without lifting your chin, right up under your eyebrows, and shut your eyes on that. Fill your chest. Keep it.
~3
Let it out, and let everything hang from your shoulders, like a shirt on a hook.
~7
# Warm hands
Now, imagine you've been out in the cold, and you've got a baked potato in each coat pocket, just cool enough to hold. The heat goes into your palms.
~8
Into the fingers, right to the ends. Say it in your head. My hands are warm. They'll believe you sooner than you'd think.
~10
And your forehead's cool, as if you'd leaned it on a window.
~9
# Three, two, one
Three, keep the warmth. Two, eyes closed, and look up. One, open them, and clap your hands, once. You're wide awake. Whenever you want them warm, think of potatoes.
`,
  },
  {
    id: 'hypnosis-5-the-floating-hand', pillar: 'hypnosis', minutes: 5, voice: 'charlotte',
    text: `
# Eyes up
Rest one hand on your thigh, or on the arm of the chair. Whichever hand you like. It's going to do something interesting in a minute.
~4
Keep your head level, and roll your eyes up, toward the ceiling, toward the top of your own head. Hold them there, and let the lids slide shut.
~3
Deep breath in. Hold it. And a slow breath out, while the eyes relax and the chair takes all of you.
~9
# The balloon
Now, there's a ribbon round that wrist. It's tied in a loose knot, and at the other end there's a balloon, a big, silly, red one.
~6
Each time you breathe in, it tugs. The hand gets lighter. One finger first, perhaps. Don't lift it. Wait, and be curious about who goes first.
~15
Lighter again. It might come right up into the air. It might only feel as if it could. Both of those count.
~18
The higher it floats, the deeper the rest of you can sink. Light hand. Heavy everything else.
~22
# Another thought
You thought something, and your body listened. It does that all day long, mostly with worries. This time you picked the thought.
~12
So pick another. I'm allowed to be calm. Let those words go down the ribbon, and into the hand.
~22
# Letting go
Untie the ribbon now, and watch the balloon get small. The hand drifts down, and it takes this with it. Whenever you lay a hand on your leg and breathe out, some of this will come back.
~15
# Three, two, one
Time to come up. Three, the hand is yours again, its ordinary weight. Two, eyes closed, look up. One, let them open, and shake out your fingers. Wide awake.
`,
  },
  {
    id: 'hypnosis-5-not-right-now', pillar: 'hypnosis', minutes: 5, voice: 'theo',
    text: `
# Wanting
You want something. A cigarette, a biscuit, another coffee, another hour of looking at other people's kitchens. You needn't tell me which.
~4
I won't tell you not to have it. All I'd like is five minutes between you and it.
~5
# Eyes up
Sit back, with your head level. Send your eyes up to the ceiling, and keep them up while you close the lids. Breathe in, and stop there.
~3
And breathe out. The eyes go soft. The arms float. Let the chair do the sitting.
~12
# A knock at the door
Now, that wanting. Imagine it's someone at the front door. They're knocking very hard, and they sound as though they live here.
~8
You're in the back room. You can hear them perfectly well. No need to shout, or to go and argue through the letterbox. Stay where you are, and breathe out.
~16
They knock louder. They always do, just before they give up.
~18
Listen to it, as you'd listen to weather. Where is it in you? The mouth, the hands? It's strongest there. And it's moving.
~20
And then there are footsteps, going away down the path.
~12
# Not right now
You didn't have to win. You only had to stay in your chair. Tell yourself, not right now. It's a very good sentence, because there's always another now.
~13
When they come back, and they'll be back, put your tongue to the roof of your mouth, breathe out, and say it again.
~13
# Three, two, one
Three, get ready to come back. Two, with the lids down, eyes up. One, let them open. Shake out your hands. You're fully awake, and there's nobody at the door.
`,
  },
  {
    id: 'hypnosis-5-second-wind', pillar: 'hypnosis', minutes: 5, voice: 'renee',
    text: `
# Running low
It's that hour. You've read the same line three times, and you're thinking about the couch. This one's for waking up. If you're at the wheel, turn me off, pull over, and take a real nap.
~4
Sit up, right at the front edge of your chair. Feet under you.
~5
# Eyes up
Eyes up, like you're reading something written on the ceiling. Up higher. Now bring the lids down over them. Big breath in, and hold it.
~3
Let it go. Drop everything you don't need. Your jaw, your grip, that little fold between your eyebrows.
~12
# The spring
There's a tank in you that's about empty. That's the one you've been running on. But below that, there's a spring. It's cold, and clear, and it's never once been switched off.
~9
Go down there. With every breath out, another few feet. You'll hear it before you see it.
~17
Put your hands in. It's so cold that it makes you laugh. Splash some on the back of your neck.
~12
Now, breathe in, and it rises. Up through your legs. Up your spine, one bone at a time.
~13
Into your arms. Behind your eyes. It gets a little brighter with each breath in.
~18
# Your cue
Press your fingertips together, all ten, and breathe in through your nose. That's the pump handle. Once is enough.
~12
Think of the next hour. See yourself in it, a little cooler, a little faster, and kind of enjoying it.
~15
# Three, two, one
Three, you're coming up, and you're bringing it with you. Two, eyes closed, roll them up. One, open. Look around. Stand up if you can. You're wide awake.
~3
And if you keep running dry at this hour, go to bed earlier. The spring agrees with me.
`,
  },
  {
    id: 'yawn-six-minute-reset', pillar: 'hypnosis', minutes: 6, voice: 'renee',
    text: `
# Off the field
However the first half went, it's over. You're walking off the field, and down the tunnel, and you can hear the crowd get smaller behind you.
~4
Sit down on the bench. Loosen whatever's laced up. For the next few minutes, nobody can score on you.
~8
# Eyes up
Hold your head still, and look up, way up, to the top row of the bleachers. Keep your eyes there, and pull the lids down over them. Breathe in. Hold.
~3
And breathe out. Let your eyes come down. Your legs float. Your arms float. The bench has you.
~14
Down a little more with every breath out. It's cool in here, and it's quiet, and it smells like oranges.
~22
# The first half
There's a board on the wall, with a line down the middle. On the left side is this morning. Look it over from the bench. What went wrong, went wrong. The chalk's already dry.
~14
Find one thing you did all right. It doesn't have to be pretty. Circle it.
~17
# The second half
Now the right side. It's blank. You don't have to win the whole day from here. What's the first play?
~15
Draw it. One line, one arrow. See yourself run it, with fresh legs.
~22
And see yourself miss one, too, and jog back, and set up again.
~18
# Your cue
Put your hand on your knee, and pat it twice, like a coach would. That means, new half. Do that, and breathe out.
~14
You can use it at noon, or at four, or in the parking lot. A day can have as many halves as you need.
~12
# Three, two, one
Three, lace up. Two, eyelids closed, look up. One, open your eyes, and stand, or sit up tall. You're awake. It's nothing to nothing out there.
`,
  },
  {
    id: 'hypnosis-7-before-you-go-in', pillar: 'hypnosis', minutes: 7, voice: 'rowan',
    text: `
# Outside the door
There's something coming up, and part of you has gone in ahead and started without you. A talk, an exam, a phone call. Let's bring that part back out here for a minute.
~4
Sit down, with both feet on the floor. You're in charge all the way through this. You can open your eyes whenever you want to.
~5
# Eyes up
Look straight ahead. Now only the eyes, up, and up a little more. Leave them up there as the lids come down.
~3
Breathe in, and keep it for a moment. And let it out. Eyes easy. A float in the arms, a float in the legs.
~10
With each breath out, go down a step inside. No hurry about it. Five steps will do.
~22
# Where you're good
Go to a place where you know what you're doing. A kitchen, a football pitch, the driver's seat. Somewhere your hands don't need to ask.
~12
Feel how you stand there. What your breathing's like. How you don't think about your face at all.
~18
# The screen
Now put up a screen in front of you, out at arm's length. On the left half is how you've been imagining it. The wobble in the voice. The long silence. Let it play small, and with the sound off.
~14
On the right, the same room, and you walk in with that other feeling. You're not perfect. You're just steady. See where you look. Hear your first sentence.
~20
Something goes wrong, because something always does. Watch yourself take a breath, and carry on.
~20
Let the left side go dark. Step into the right one, and see it through your own eyes.
~20
# Your cue
Here's what to take with you. Press your feet into the floor, once, and breathe out. Do it now. That means, I've done this before.
~14
At the door, you'll do it again, and this will be there.
~8
# Three, two, one
Three. Get ready. Two. Lids closed, eyes up. One. Let them open, and look around you. Roll your shoulders. You're out here, you're awake, and you're ready to go in.
`,
  },
  {
    id: 'hypnosis-7-the-snow-glove', pillar: 'hypnosis', minutes: 7, voice: 'rainbird',
    text: `
# Something sore
This is for a body that's sore, or for an afternoon at the dentist. If it's a new pain, and you don't know what it's telling you, have someone look at it first. This can wait.
~5
Get as comfortable as you're going to get, and rest your hands where they won't be disturbed.
~8
# Eyes up
With your head quite still, look up, until you can feel it at the backs of your eyes. Let the lids sink. Take in a breath, and keep it a moment.
~3
And let it all go. The eyes rest. And the rest of you floats, every part of you that can.
~16
# Snow
Picture a bank of clean snow, about as high as a table. You put one hand into it, up to the wrist.
~8
It's sharp at first. Then it tingles. Let it.
~15
Then it goes thick and quiet, as if you had on a glove, and over that glove another one. If somebody touched it, you'd know, but you wouldn't much care.
~24
Leave it there, until the whole hand's like that. Dull, and cool, and a long way off.
~25
# The glove
Now take it out, and lay it on the sore place. You can really move your hand, or you can do it in your mind.
~10
Let the cold go across. It sinks in slowly, like water into sand. What was hot gets less hot. What was loud goes into the next room.
~28
It may still be there, the way a radio's there in somebody else's house.
~30
And the rest of your body's all right. Notice that. Your feet are all right. Your ears are fine.
~20
# Your cue
When you'd like this back, close that hand, think of snow, and breathe out. Do it once now, so that it knows the way.
~14
# Three, two, one
Let the hand thaw, and be warm, and quick, and your own. Three, get ready. Two, lids closed, eyes up. One, open them, and wriggle your fingers. You're wide awake.
`,
  },
  {
    id: 'hypnosis-7-the-coin', pillar: 'hypnosis', minutes: 7, voice: 'theo',
    text: `
# A coin
Find a coin. If you haven't got one, hold out an empty hand, and pretend. This is for something you can't make up your mind about.
~6
Give each side one of the answers. Heads, you go. Tails, you stay. Or whatever yours are.
~10
# Eyes up
Hold the coin out in front of you, a bit above your eyes, so that you have to look up to see it. Keep your head where it is, and look at the coin.
~8
Your arm's going to get tired. Your eyelids are, too. Let it become a race between them. And when the lids close, let the arm come down as slowly as it wants.
~14
Big breath in. Hold on to it... And out. And float. Nothing gets decided while you're floating.
~18
# Heads
Now it's been tossed. It's come down heads. That's that. It's a year from now, and you've been living with it. Where are you? What's in the room?
~24
What does your stomach say? We've heard from your head already.
~20
# Tails
Let that go, and breathe out. Toss it again. It's tails. It's another year, and another room. Have a look around this one.
~26
And how's the breathing, in here? Is it higher up, or lower down?
~22
# In the air
People say you never need to see how it lands. While it's up in the air, you know which way you're hoping.
~8
So here it goes. It's turning over, up there, in the light. And you're hoping.
~26
You needn't tell anyone yet. And if you found that you weren't hoping for either, that's worth knowing too.
~12
# Three, two, one
Close your hand round the coin. Three, start to come back. Two, eyes shut, look up. One, let them open. Stretch your arm, it's earned it. You're awake, and you can put the coin in your pocket.
`,
  },
  {
    id: 'yawn-clear-focus-8', pillar: 'hypnosis', minutes: 8, voice: 'theo',
    text: `
# Loose threads
You've got something to do that needs all of you, and at present you're in about nine pieces. Thread comes apart at the end like that. You only have to wet it, and twist.
~6
Sit with your feet on the floor, and your back off the chair. Have your hands empty.
~8
# Eyes up
Look at the wall ahead. Raise your eyes to the ceiling, and leave your chin behind. Now let the lids down, as slowly as a stage curtain. Breathe in, deep, and hold.
~3
Breathe out. The eyes let go. The hands float off your lap a little, or feel as if they'd like to.
~14
Go down with each breath. You're getting quieter, and you're not getting sleepier. There's a difference. Feel for it.
~25
# Twisting
Picture the end of a thread, all frayed. Each of those hairs is something that's pulling at you. The inbox. The shopping. That noise.
~14
Roll it between your finger and thumb. One by one they lie down, next to each other, and they're all going the same way.
~25
Now it's one thread, with a point on it.
~18
# The needle
Hold up the needle. There's one small hole in it, and there's light coming through. Everything else goes soft. The room, the wall, your own hands.
~16
Breathe out, and don't push. Nobody ever got a thread through by being angry with it.
~14
And it's through. Feel it slide.
~22
# One seam
On the other side of that hole is your work. See the first stitch. What is it, exactly? A sentence, a number, a phone call?
~18
Do it, in your mind, and then the one after it. Small and even. The whole coat can wait.
~30
When the thread slips out, and it does, you keep the coat. You wet the end, and thread it again.
~18
# Your cue
Touch your finger and thumb together now, and give them a little twist. That's the thread coming together. You can do that at your desk, in the middle of a meeting.
~16
# Three, two, one
Three, begin to come up. Two, with your eyes closed, turn them up. One, open, and let them settle on one thing. Make two fists, and let go. You're awake, and you're sharp. Make the first stitch.
`,
  },
  {
    id: 'yawn-softening-stress-10', pillar: 'hypnosis', minutes: 10, voice: 'renee',
    text: `
# The noise
Think about how loud today has been. I don't mean only the sounds. Everything that wanted something from you.
~5
Settle into a chair or a bed, and uncross your legs. If you'd like to stop at any point, open your eyes, and you've stopped. It's your hand on the controls from here on.
~6
# Eyes up
Chin level. Eyes up, to where the wall meets the ceiling, and then beyond that, back over your forehead. Slowly close your lids over them.
~4
Take in a good breath, and hold on to it... And let go. Your eyes drop, and your jaw along with them.
~8
Imagine the air's gotten thicker, and it's holding up your arms and your legs. You don't weigh what you weighed this morning.
~18
# The dial
There's a dial in front of you. An old one, with a good heavy click to it. It's set at ten.
~5
Breathe out, and turn it down to eight. Something in the shoulders goes down too.
~9
Six. The traffic in your head drops to a murmur.
~9
Four. Your hands feel slow and warm.
~10
Two. You can hear yourself breathe.
~12
You could go to zero. You could also leave it right here, where it's quiet, and you're still around to enjoy it.
~28
# The screen
Now picture a wide screen across the room. On the left side is what's been bothering you. Look at it from back here, with that heavy body and that slow breath.
~12
Try the dial on it. Take out the sound. Then let the color fade. Then make it smaller, about the size of a stamp.
~22
It's still true, and it's still yours. But it isn't in your stomach anymore. It's over there.
~18
On the right side, put one thing you could do about it. Something small enough to do in your socks.
~25
See yourself do that, and see what your face looks like afterward.
~28
# Your cue
Keep the dial. Rub your thumb across your fingertips, as if you were turning it one click down.
~10
Do that with a breath out, tonight in bed, or tomorrow with your phone ringing, and your body will know which way to go.
~14
Once more now. Thumb, fingertips, breath... click.
~28
# Three, two, one
Let's bring you back, and you can leave the volume where it is. Three, get ready. Two, eyelids closed, roll your eyes up. One, open them, and let them focus.
~3
Stretch your hands. Look around the room. You're fully awake now, and it's all a good deal quieter.
`,
  },
  {
    id: 'hypnosis-10-made-to-measure', pillar: 'hypnosis', minutes: 10, voice: 'theo',
    text: `
# The shop
Down a side street, past the bins, you'll find a tailor's with nothing in the window. You've got something coming up that you feel too small for. That's what he's there for.
~6
You can leave whenever you want. The door isn't locked, and neither are you. But sit down first, and let him find his glasses.
~8
# Eyes up
He asks you to stand up straight, in your mind, and look at the top of the mirror. Only your eyes. Higher than that. And while they're up there, close them.
~4
A breath in, and he waits. And a breath out, and you drop half an inch, everywhere.
~10
With every breath, you're further into the shop. It's quiet. Rolls of cloth, up to the ceiling. No clock.
~25
# Measuring
He measures you. He doesn't say anything about the numbers. Across the shoulders. They're wider than you've been making them.
~14
The length of the arm. Feel how far it reaches.
~14
And round the chest, and he'd like you to breathe in for that one. All the way. That's your size. It isn't the one you've been buying.
~20
# Cloth
Now he needs something to make it from. Think of a time you were good at something. It could be last week. It could be when you were eight, on a bicycle.
~22
There. What did you have in your legs? What was your face doing? That's the cloth. He cuts from that.
~28
He wants one more piece. A time when it went wrong, and you got through it anyway. That's the lining. It's what makes it last.
~30
# The fitting
He holds it up behind you, and you put your arms back, and in you go. Feel the weight settle across your shoulders.
~16
Nothing pinches. You can lift your arms.
~20
Walk about in it. Walk into that room, the one you've been dreading. See them look up. You haven't got to be bigger than anyone. You just fill your own coat.
~32
Say the first thing you're going to say.
~24
# Your cue
There's one button, in the middle, just under the breastbone. Put a finger on it, breathe in, and do it up.
~16
Nobody'll see it. But you'll stand differently, and they'll see that.
~16
# Three, two, one
He won't take any money. Three, turn back toward the door. Two, lids down, eyes up. One, open your eyes, and let the day in. Stretch. Shoulders where he left them. You're wide awake.
`,
  },
  {
    id: 'hypnosis-10-the-projection-booth', pillar: 'hypnosis', minutes: 10, voice: 'rowan',
    text: `
# That one scene
There's a scene your mind likes to show you, usually late at night. Something you said, something you did, with your whole face going hot. We'll go and have a word with whoever runs the films.
~5
Pick a small one. An embarrassing one. If it's something that really hurt you, don't take it in here with me. Take it to a person you trust.
~10
# Eyes up
Get comfortable, as you would in the cinema. Look up at the edge of the ceiling, and then past it, with your head quite still. Close your eyes up there. In with a breath.
~3
And out. Sink into the seat. Let it be one of those old velvet ones, that folds you up a bit.
~14
A few more breaths. The lights are going down.
~26
# The booth
But you aren't staying in the seats. There's a little door at the back, and some stairs. Up you go, to the projection booth. There's a lamp, and a machine, and a small square window.
~13
From up here, you can see the screen, and you can see the top of your own head, down there in row five. That's how far away you are. Nothing on that screen can reach up here.
~18
# The film
Start the film. Black and white. Let it flicker. There you are, about to do it.
~12
Let it run, through the worst bit, and on to where it was over, and you were safe at home with the kettle on. Stop it there.
~28
And now, rewind it. Fast. Everybody walks backwards. The words go back in your mouth. Somebody unspills a drink.
~18
Run it again. This time, put some music on it. A brass band. A bad one.
~28
Rewind. And once more, twice as fast, with the whole lot of them in false noses.
~32
How does it look? It's a short film, isn't it. It's an old print, and it's getting scratched.
~20
# The rest of the audience
Look at the other people, while you're up here. They aren't watching. They're each at their own film, with their hands over their faces.
~25
Give that person on the screen a nod. They were doing their best, with what they knew on the day.
~26
# Your cue
If it comes on again some night, you know where the stairs are. Breathe out, go up to the booth, and put on the brass band.
~18
# Three, two, one
Turn off the lamp. Three, come down the stairs. Two, eyes closed, and look up. One, let them open. Make a fist, and let go. You're awake, it's today, and that film's out of date.
`,
  },
  {
    id: 'yawn-nightfall-15', pillar: 'hypnosis', minutes: 15, voice: 'charlotte', sleep: true,
    text: `
# Into bed
Get into bed the way you did when you were small and it was cold out, all in one go, and then lie there while the sheets warm up.
~8
Everything's locked. Everything that's going to get done today is done. You can keep my voice on in the background, like someone pottering about downstairs.
~10
# Eyes up
Behind your closed lids, roll your eyes up, as though you were trying to see the headboard. Stay there for one long breath in.
~4
And as it goes out, let them roll down again. They won't want to do that many times. Once more... up... and down, and leave them there.
~15
# Ten blankets
There's a pile of blankets at the foot of the bed. I'm going to put them on you one by one, and count down as I go. You can lose count. I won't.
~6
Ten. A thin cotton one, straight off the washing line. It lands, and the air goes out of it.
~9
Nine. Wool, and scratchy, so it stays on top. It covers your feet, and they stop looking for somewhere to be.
~11
Eight. This one's soft from too many washes. It lies along your legs, and they get long, and slow.
~13
Seven. A heavy one. Your hips go down into the mattress. Your back goes down after them.
~15
Six. Each time you breathe out, it settles a little closer.
~16
Five. Halfway, and you couldn't get up quickly now. You'd have to think about it. So don't.
~18
Four. Patchwork. Somebody made this, a square at a time, in the evenings. It covers your hands.
~20
Three. Up round your shoulders, and tucked in at the neck.
~22
Two. This one weighs nothing. It's only the dark, laid over the rest of them.
~25
One. And that one's sleep. It's already on you. It's been there for a while.
~40
# Under them
It's warm, down under all of that. The day is a long way up.
~30
Your face is the only part of you that's out in the air, and even that's gone soft.
~35
Your body's known how to do this since before you were born. It doesn't need any help from you, or from me.
~45
Somewhere in the night you may wake and turn over. When you do, breathe out, and feel the blankets land again. Ten... nine... and you'll be gone before eight.
~50
# Quiet
Heavy, and warm.
~55
Nobody needs you until morning.
~65
Sleep now.
`,
  },
  {
    id: 'hypnosis-15-in-slow-motion', pillar: 'hypnosis', minutes: 15, voice: 'rowan',
    text: `
# Pick the thing
This is for something you do with your body, and want to do better. A serve, a scale on the piano, a dive, a dance step, the walk to the microphone. Choose one.
~10
Athletes do this on the night before. They lie down, shut their eyes, and do it perfectly, very slowly, a few times over.
~8
Lie down, then, or lean back. Let your muscles know that somebody else is doing the work.
~15
# Eyes up
Look for the top of your own head, from the inside. Eyes as far up as they'll go. Let the lids follow, in their own time. Now a deep breath, right in, and hold it.
~4
And out it goes. Everything floats. The arms, the legs, and the thing you're good at.
~14
Count four breaths out, going down. Four... and your weight spreads out. Three... and it spreads out further. I'll leave you the last two.
~30
# Half speed
Now stand at the beginning of it. What can you see from there? What's the light like? What are you holding?
~24
Feel it in the hands. The wood, or the keys, or the cold rail.
~22
Begin. But do it at half speed, as if the air had turned to honey. Feel each part hand over to the next one.
~48
And stop at the end, and be there. That was one.
~14
Once more, slower than that. There's time to look around. There's time to breathe in the middle of it. Where does it start from? It might be the feet.
~65
# From across the room
Step out, and watch yourself do it from across the room. You can walk all the way round. See how little effort there is in it when it goes well.
~48
Is there a hitch anywhere? A place where you hurry? Smooth it with your thumb, like a crease in a sheet. And let it run again.
~54
Now step back in.
~12
# Full speed
Let it come up to speed by itself. Don't add anything. It's the same movement, and the air's only air again.
~28
And again. You've hardly started, and it's done.
~32
And here's one where it goes wrong. A slip. You feel it, you breathe out, and you're already in the next one. Your hands knew before you did.
~44
Last one. Do it the way you'd do it if nobody had ever kept a score.
~54
# Your cue
At the beginning, before you move, there's one breath out. Let that be the start of it, every time. Breathe out, and it's already happening.
~26
Do that now, and feel your body lean in, like a dog that's heard the word walk.
~32
# Three, two, one
Sleep on it, if it's late. It goes on working without you. But let's wake up properly first. Three, get ready. Two, lids closed, eyes up. One, open them.
~3
Stretch your arms and legs, and shake them out. You're awake. And you've already done it a few times today.
`,
  },
  {
    id: 'hypnosis-15-getting-in', pillar: 'hypnosis', minutes: 15, voice: 'rainbird',
    text: `
# The edge
You know what it's like to stand on the edge of a cold swimming pool, with your arms wrapped round yourself, for twenty minutes. There's something you've been standing on the edge of like that. A form. A phone call. A first page.
~8
It's warm where we are now, and nobody's going to push you. That's a promise. Sit back, and uncross whatever's crossed.
~15
# Eyes up
Follow a bird up, with your eyes only. Over the trees, over your own forehead, as high as you can see. And let your lids close, while it's still up there. A big breath in.
~4
And down comes the breath. Down come the shoulders. And you float, on your back, on something that's exactly as warm as you are.
~18
Each breath out takes you a little lower in the water. Your ears go under. All the telling off you've been giving yourself goes quiet.
~45
# On the side
Now, let's see you on the side. You're over there, by the steps. Look at how much work it is, not getting in. The shivering. The reasons.
~20
What are you afraid will happen? Say it plainly. It'll be cold. It'll be hard. I'll do it badly. Good. That's usually all it is.
~35
Nobody's ever talked themselves warm on the side of a pool.
~25
# One foot
So put one foot in. What's the one foot, for this thing of yours? It ought to be so small that it's slightly silly. Find the form. Write the date on it.
~40
See yourself do that. The drawer, the pen, your hand moving.
~35
It's cold. There's that gasp. And then count with me... one... two... three... four... and it's only water.
~35
# Swimming
Now you're in up to your waist. You may as well. Let go of the rail, and push off.
~25
See yourself ten minutes into it. You've stopped thinking about whether to do it. You're doing it, and it's rather nice, and you've got a rhythm.
~60
Look back at the side. There's nobody there.
~50
And you can get out whenever you want to. Ten minutes is a swim. Do you know how few people ever get that far?
~52
# The towel
Afterwards. Sitting in the sun, with a towel round you, and your hair wet, and it's done. Feel that in your chest. Breathe it in.
~58
That feeling's waiting for you, on the other side of one foot.
~30
# Your cue
When you catch yourself on the edge again, press your big toe into the floor. One foot, in the water. Breathe out, and do the small silly thing.
~20
Once, now. The toe, the breath.
~20
# Three, two, one
Let's get you dry. Three, you're coming back, and you feel fresh all over. Two, eyes closed, roll them up. One, let them open, and give yourself a shake.
~3
You're wide awake. Don't sit there. What was the small silly thing?
`,
  },
  {
    id: 'hypnosis-20-one-lit-window', pillar: 'hypnosis', minutes: 20, voice: 'theo',
    text: `
# The desk
Have a think about what you'd like to give your mind to, after this. One piece of work. You don't need a plan for it. Put it on the desk, and sit back.
~8
We're going down into the sort of attention you had as a child, with a stick and a stream. You weren't trying then. You were just in it.
~6
Both feet down. Hands wherever they fall. And you're free to stop, or move, or scratch your nose. None of that will break anything.
~10
# Eyes up
Look at a point straight ahead. Take your eyes off it, upward, as high as they'll go, until you feel a slight pull. And slowly shut the lids while they're still up there.
~4
A big breath. Hold it at the top. And out, long, and let your eyes float back to the middle.
~10
And again, only the breathing part. In. Hold. And all the way out. You're dropping through a floor or two.
~25
# The city
It's night, and you're high above a city. Every window's lit. There are hundreds of them, and behind each one is something that would like a word with you.
~12
Watch them start to go out. A whole office block, floor by floor.
~18
The messages. That tower over there. Dark.
~18
What other people think of you. A long terrace of little yellow windows. One by one, they go to bed.
~30
The news. Next week. The thing you said. You don't have to fight any of them. It's only late, and they're tired.
~35
With every window that goes out, you're deeper, and the night's wider, and your breathing has more room in it.
~60
# One window
There's one left. One window, with one lamp, and a desk. Go down to it, and step inside.
~15
Notice how good it is in here. The circle of light on the wood. Outside that circle, you can't see a thing, and you don't want to.
~40
Your work's here. See yourself pick up the first piece of it. Not the whole, only the corner that's nearest.
~35
It resists, the way a cold engine does. And you stay in the chair. And then it catches.
~45
See what an hour of this looks like. Your hands moving. Time going soft. You look up, and the tea's gone cold, and you don't mind.
~70
# Across the street
Across the street, a window flicks on. Something wants you. You see it. You don't have to go over there.
~12
Turn back to the lamp, and the window goes out by itself.
~40
That's the whole of the skill. Not never being called. Just turning back to the lamp.
~70
# Under the lamp
Stay here for a while without working. Let it sink in how quiet you can be when you're only one thing.
~90
If the city wants to light up again, let it. It's on the other side of the glass.
~80
The lamp. The desk. You.
~110
# Your cue
Here's your switch. Lay one hand flat on the table, or on your leg if there isn't one. Feel the lamp come on.
~15
When you sit down to work, do that, and breathe out once, and begin with whatever's nearest.
~30
# Three, two, one
Let's go back up. Three, you're getting ready, and the room's coming back round you. Two, with your eyes shut, roll them up. One, let them open.
~4
Stretch. Look at something far away, and something close. You're wide awake, and there's one window lit.
`,
  },
  {
    id: 'hypnosis-20-the-committee', pillar: 'hypnosis', minutes: 20, voice: 'charlotte',
    text: `
# Through the door
There's a room in your head with a long table in it, and they've been in there all day without you. You can hear them through the door. They're all talking at once, and they're all talking about you.
~8
We'll go in, in a while. And you'll go in as the one who runs it. First, let's get you settled. Sit back. If you want to stop at any time, open your eyes, and the meeting's over.
~12
# Eyes up
Look up toward the top of your head, just with the eyes, as if you'd heard someone walking about on the roof. Keep looking. Let your eyelids come down. Breathe in, and hold.
~4
Let it out. Soft eyes. Soft hands. Float.
~12
There's a corridor with thick carpet. You walk down it, and every breath out is a few steps. It's quieter here than you'd expect.
~45
# Taking the chair
Here's the door. Go in. They stop talking. There's a chair at the head of the table, with your name on it, and somebody's been resting their feet on it. Sit down.
~15
Look round. You'll know them. There's the one who worries. There's the one who's always cross. There's one, looking out of the window, who wants to go to the beach.
~30
And there's the one with the red pen. You know that one. That one's been at it since school.
~25
# The worrier
Let's have them one at a time. Start with the one who worries. Ask what's the matter, and listen. You don't have to agree. Write it down.
~40
Thank you. That's noted. And see how those shoulders drop. Nobody had ever written it down before.
~35
# The red pen
Now the one with the red pen. You can ask them something. What are you trying to save me from?
~40
It's an odd thing, but they're nearly always trying to help. Somebody laughed at you, once, and they made up their mind that it would never happen again.
~40
Tell them you're grown up now. Tell them you'll ask, when you want something checked. And then send them out for a cup of tea. It's a long way to the kitchen.
~50
Listen to the room without them in it.
~60
# Someone quiet
There's somebody at the far end who hasn't said a word. They put their hand up ages ago. Who is it?
~35
It might be very young. It might be the part that knows what you'd really like. Ask them. And wait, because they aren't used to it.
~70
No promises. Say, I heard you. Move their chair up, next to yours.
~60
# A vote
Now look down the table. They're all yours. None of them's the boss. You are, and you've got a nice, low voice.
~30
Say what's going to happen next. One sentence, for tomorrow, or for this week. Say it to the whole table.
~45
All in favour?
~60
Sit there a while longer, in a quiet room, with all of them on the same side.
~90
# Your cue
If they start up again, put your palm flat on your chest, the way you'd lay it on a table. The chair's yours again.
~20
Breathe out, and they'll stop talking, and look round.
~25
# Three, two, one
Meeting's closed. Three, you're walking back up the corridor. Two, lids shut, eyes up. One, let your eyes open.
~3
Wriggle your shoulders, have a stretch, and look at what's in front of you. You're awake, and you're in charge. The one with the red pen's still waiting for the kettle.
`,
  },
  {
    id: 'hypnosis-20-the-longest-afternoon', pillar: 'hypnosis', minutes: 20, voice: 'renee',
    text: `
# When you were nine
When you were nine, an afternoon could go on for about a year. You'd lie in the grass, and nothing happened, and then more of it happened. You still know how to do that. We're going to go get it.
~8
Set aside your watch, and your phone. For twenty minutes, nobody can tell you what time it is.
~10
# Eyes up
Keep your face forward, and float your eyes up, like a couple of balloons against the ceiling. Let them bob there. Close your lids. Take a breath in, and hold it for a second that's longer than a second.
~4
And let it go. Your eyes drift back down, and your arms get light, and there's no rush about any of it.
~16
# The clock
There's a clock on the wall. One of those plain ones, like they have in schools. Watch the second hand. Tick.
~5
Tick.
~8
Breathe out, and it drags a little, like it's going through syrup. Tick.
~12
The space between them's getting wide. You could walk around in there.
~16
And before the next one, step in.
~35
# The grass
It's an afternoon. You pick which one. It's warm, and there isn't any school. You're lying in the grass, and the grass is taller than you are.
~25
Look at one blade. It has a line down the middle, and fine little hairs. There's an ant halfway up. He's been climbing since before lunch.
~40
A lawn mower, three houses over. It stops. It starts again.
~42
There's a cloud that looks like something, and by the time you figure out what, it looks like something else.
~55
You're not saving this for later. You're not even enjoying it on purpose. You're in it, and it's got no sides.
~80
# A quarter after two
Ask yourself what time it is, in here. It's still the same time. It's been a quarter after two for ages.
~70
And your body's catching on. Your heart's got time between beats. Your breath gets to the end, and sits down for a while.
~95
Nothing's about to start.
~105
Somebody calls from a porch, way off. It's not for you. You've got hours.
~105
# Your cue
You can take some of this with you. It doesn't run out. Pull one piece of grass, and put it between your palms.
~25
Next time you're rushing, and you will be, put your palms together, and breathe out slow. The clock will drag its feet for you. A minute can hold a lot more than you've been putting in it.
~40
Try it now. Palms. Breath. And look how wide it is.
~50
# Three, two, one
The light's gotten long. They're calling you now, and you've got grass all over your back. Three, you're getting up, and you're in no hurry. Two, eyes closed, look up. One, let them open, and look at something near you.
~3
Stretch. Shake out your legs. You're all the way awake. Take a guess at how long you were gone, before you look.
`,
  },
  {
    id: 'hypnosis-25-the-walled-garden', pillar: 'hypnosis', minutes: 25, voice: 'rainbird',
    text: `
# Somewhere of your own
I'd like to help you make a place. It'll be yours, and you can come back to it for years. It takes a little while to build, so get properly comfortable first.
~15
You'll hear everything I say, and you'll take only the parts that suit you. If you need to be up and about, you will be, in an instant.
~8
# Eyes up
Let your eyes travel up, past the top of whatever's in front of you, up under your own brow. Keep them there. Breathe in... and lower your lids like a blind.
~4
Breathe out. The eyes rest. The face rests. And a floating feeling, as if someone had slid their arms under you and was taking the weight.
~25
# The lane
There's a lane that goes downhill, between two hedges. I'll count you along it, and each number's a few steps further from the road. Five.
~10
Four. It's soft underfoot. You aren't carrying anything.
~12
Three. The road's gone quiet behind you.
~14
Two. Slower now. Even your thoughts have shorter legs.
~16
One. And here's a wall, old brick, higher than your head, with a door in it. You've got the key. You've always had it.
~20
# The garden
Go in, and shut the door. Listen to how the sound changes.
~20
Now make it however you want it. Is it morning in here, or evening? Which way does the light come in?
~35
What's growing? It could be a proper garden, or a meadow someone forgot to mow. Let it come, and don't correct it.
~45
Put your hand on something. Bark, or a leaf, or the warm side of the wall. Feel it until your hand believes you.
~45
There's somewhere to sit, and it fits you. Sit there. Nobody gets in here unless you open the door, and you don't have to open it.
~80
And notice your body in this place. How low the breath goes. How the back of the neck feels when there's nothing behind it.
~90
# The seed
In your pocket there's a seed. It's something you'd like more of. Patience, maybe. Courage. More room between a thing happening, and what you do next. Give it one word.
~35
Make a hole with your thumb. The earth's cool, and a little damp. Drop the word in, and cover it over.
~25
You don't dig it up to check. It gets on with things while you're asleep, and while you're at work, and while you've forgotten all about it.
~60
Now look up, and see it as it'll be in a year. How tall is it? What are you doing, that you don't do yet?
~60
Step closer, and be that one, for a few breaths. See with those eyes. Stand how they stand.
~90
# Staying
There's no more to do here. Sit in the light. I'll be by the door.
~110
There's a bird in here somewhere. You don't see it. You only hear where it was.
~90
Every time you come, the path gets easier to find.
~80
If thoughts come to the door, let them knock. It's a thick wall, and you like the quiet.
~90
# The key
Before you go, close one hand, as if it were round that key. Feel its teeth, and the cold of it.
~15
It's how you get back in. Close your hand, breathe out, and you'll hear the door shut behind you. Try it once, now.
~30
# Three, two, one
Walk back up the lane with me. You're getting lighter, and clearer, and your arms and legs are your own again. Three. Get ready to come back.
~4
Two. Lids down, eyes up. One. Open them, all the way, and let the room come to you.
~4
Stretch as much as you like. Say your name in your head, and what day it is. You're here, and you're awake, and the key's in your pocket.
`,
  },
  {
    id: 'hypnosis-25-the-mender', pillar: 'hypnosis', minutes: 25, voice: 'theo',
    text: `
# Something worn
At the end of a row of shops, there's a man who mends things. Radios, clocks, toasters, toys. There's a bell on the door. You've brought something in for him today, and it's you.
~8
You still go. You've had a lot of use, and it's a good long time since anyone opened you up and cleaned you.
~12
Sit, or lie, whichever's kinder. You'll hear all of it, and you can get up and walk out in the middle, if you care to. He wouldn't be offended.
~15
# Eyes up
There's a lamp over his bench. Look up toward it, without moving your head, up past your own eyebrows. And as you look, let the lids come down. Take a slow breath in. Hold it.
~4
Let it go. It's like being laid down on a soft cloth. Arms. Legs. Head. Floating there, in the lamplight.
~25
Five breaths, and with each one he turns the lamp down a little on the rest of the shop.
~50
# The back comes off
He undoes four small screws, and puts them in a saucer. He's never lost one. And he lifts off the back, and has a look. Well, well, he says. When did you last stop?
~20
He isn't shocked. He's seen it all before. He blows, once, and a lot of dust comes out. It's last year's, most of it.
~40
Breathe out, and let more of it come.
~60
# What was stuck
He takes out what's jammed. Here's a hurry that got stuck in the on position. Click. Feel that stop.
~40
Here's somebody else's job. It isn't even your size. He puts that to one side.
~45
Here's a spring that's been wound too tight. You don't let go of a thing like that all at once. He holds it with his thumb, and lets it out slowly. Slowly.
~70
And there's a little alarm that's been ringing for so long, you'd stopped hearing it. He turns it off.
~80
# Oil
He has a can of oil, with a long thin spout. One drop behind the neck.
~25
One in each shoulder.
~25
One at the bottom of the spine.
~25
One in the hinge of the jaw.
~25
One in each hip, and in each of the small bones of the hands.
~45
Then he turns something with his finger, a wheel no bigger than a coin. And it goes round. And it goes on going round, by itself, without a sound.
~80
# On the shelf
He doesn't give you back straight away. It's got to sit overnight, he says. He puts you up on a shelf, with the others. A clock. A music box. Somebody's bear.
~60
No telling the time up here, and no playing a tune.
~120
The shop's shut. The lamp's off. You can smell oil, and wood.
~120
# The ticket
He's written you a ticket, and tied it on with string. It's instructions. He's only put one thing. What does it say? Let it come. It's probably short.
~50
Read it again. You knew that already, I dare say. It's different when it's in writing.
~45
# Your cue
Rub one thumb slowly over the other, twice, like someone working in a drop of oil. That's for the middle of a bad day. Rub, and breathe out, and something will unstick.
~25
Try it now.
~25
# Three, two, one
The back goes on. Four screws. Three, you're being lifted down, and you can feel your weight. Two, lids closed, eyes up. One, open your eyes.
~4
Stretch, and hear how quietly it all moves. You're wide awake. He says to bring yourself in sooner next time.
`,
  },
  {
    id: 'hypnosis-25-one-good-day', pillar: 'hypnosis', minutes: 25, voice: 'renee',
    text: `
# Looking for one
Somewhere back there, you had a good day. Some plain day, with no cake, when the light was right, and you felt like yourself. We're going to go back and stand in it.
~8
Don't pick it yet. The first one you think of might have somebody in it who makes it sad. Let a few go by while you get settled.
~20
Lean back, and let your hands land where they land. If you want out, open your eyes. It's that easy.
~10
# Eyes up
Look straight ahead. Then let your eyes climb, up the wall, over the ceiling, and back, like you're trying to see behind you. Lids down, nice and slow. Breathe in. Hold it there.
~4
And breathe out. Everything you were holding up, let it settle. And under that, you're floating.
~25
# Down the photographs
There's a stairway with pictures all along the wall. You go down a step with each breath out. You can kind of feel, without looking, which ones are warm.
~58
They go back, and back. Different hair. Different kitchens. Keep going until one of them hums.
~55
There. Stop at that one. Put your hand on the frame.
~25
# Step in
Step through it, like it's a window that goes all the way to the floor. And now you're in there, behind your own eyes.
~25
Look down. What have you got on your feet?
~32
What's under them? Grass, or tile, or sand?
~32
What time of day is it? Where's the light coming from?
~38
Now listen. There's a sound that belongs to this day. Somebody talking. A screen door. A song from a car.
~48
And what does it smell like? Take your time. Smell's the slow one, and it knows the most.
~65
# In your body
Here's the part we came for. How does your body feel, in there? Find where it's best. The chest, maybe, or your face.
~42
It's got a temperature. It's got a size. If you breathe into it, it gets bigger.
~75
Let it go down your arms. Let it go down your legs, until you're filled in with it, right up to the edges.
~95
Now just have the day. I won't talk for a while.
~140
# You know how
The sun was luck. But the feeling was made right there, in your own body, out of your own stuff. And you made it again just now, out of nothing, in a chair.
~65
So you know how. It's in there like riding a bike.
~85
And there'll be more days like it. There's probably one coming that'll be on the wall someday, and you have no idea.
~85
# Your cue
Take one small thing from there. The song, the smell, the way that light looked. Hold it, and touch your wrist, where your pulse is.
~25
Wrist, and that one small thing. They're tied together now. Do it in a waiting room. Do it at night.
~38
One more time. And feel it come.
~42
# Three, two, one
Say so long to it. It's not going anywhere. You're climbing the stairs, and each step's a little brighter. Three, get ready. Two, eyelids closed, roll your eyes up. One, open them.
~4
Stretch your back. Look around. It's today, and you're awake in it. Keep an eye out.
`,
  },
  {
    id: 'hypnosis-30-the-night-library', pillar: 'hypnosis', minutes: 30, voice: 'rowan', sleep: true,
    text: `
# After closing
There's a library that only opens at night. It's a big old place, and it's very good at one thing, which is looking after whatever people can't put down.
~8
You can visit it from bed. You should, in fact. Lights off. One pillow or two. Pull the covers up, and let your head be somebody else's problem.
~15
You don't need to remember any of this. There won't be a way back at the end, because by then you won't want one.
~12
# Eyes up
Shut your eyes. Under the lids, look up, as if there were a painted ceiling up there, and you'd like to see the middle of it. Breathe in, slowly.
~4
And breathe out, and let your eyes come down, and stay down. They've read enough for one day.
~12
Twice more, with no help from me.
~25
# The stairs
Inside the door, there's a wide staircase going down. There's carpet on it. Each step takes some of your weight, and doesn't give it back.
~8
Ten... nine. One hand on the rail, worn smooth by everybody else who couldn't sleep.
~12
Eight... seven. It's warmer, the further down you go.
~14
Six... five. Your legs are getting slow. That's all right. Nobody's behind you.
~16
Four... three. The clock down here's got no hands.
~18
Two... and one. And your foot finds the floor.
~25
# Returns
There's a long desk with a green lamp, and a librarian in a very soft cardigan. You find you've got an armful of books.
~12
They're your thoughts, that's all. Put one on the desk. The title's something like, what I've got to do tomorrow.
~14
The librarian stamps it, and carries it away. It has its own shelf. It'll be exactly there in the morning.
~25
Another one. The conversation you keep going over. Slide it across. A stamp. Footsteps, going off into the dark.
~30
There's a heavy one at the bottom. You don't need to open it, or even read the spine. Both hands, and over it goes.
~40
And the rest, as they come. You don't have to sort them. Each one's stamped, and taken away.
~70
# The shelves
Your arms are empty. Feel how that is. How long they get, lying there on the covers.
~40
The shelves go on for miles. It smells of paper, and dust, and old wood. The lamps go off behind you as you pass.
~45
You pass a shelf of things people meant to say, and a shelf of lost umbrellas. None of it's yours to sort.
~50
Some way in, there's a couch. People have slept on it before. There's a dent, and it's more or less your shape.
~50
# A very dull book
The librarian's left you something to read. It's called, A Short History of Gravel, and it isn't short.
~10
Chapter one. Gravel is made of small stones. Some are grey. Others are a slightly different grey.
~25
In the north, the stones are somewhat rounder. This has been known for some time.
~30
It's best to keep gravel in a heap. A heap may be large... or it may be less large.
~35
Chapter two. Where gravel is kept.
~15
Mostly, it's kept outside.
~45
The words are swimming. You've read the same line twice. Let the book come down onto your chest.
~70
# Lamps out
The green lamp's off now. The librarian has gone home.
~90
All that paper, soaking up the sound.
~100
If you come to the surface for a minute, that's only you, turning a page. Back to the beginning. Gravel is made of small stones.
~110
Small, grey stones.
~150
You're asleep, or as good as.
~150
Good night.
`,
  },
  {
    id: 'hypnosis-30-the-weather-at-sea', pillar: 'hypnosis', minutes: 30, voice: 'theo', sleep: true, bed: 'rain',
    text: `
# Below deck
You're in the bottom bunk of a small boat, and she's tied up for the night. There's a blanket, and a lamp you can reach without sitting up. It's raining a bit on the deck, and none of it's coming in.
~8
In a minute somebody's going to read out the weather for all the ships at sea. You won't have to do anything about it. You aren't going anywhere. That's the best way there is to hear a forecast.
~10
Turn off the lamp. Get your shoulder where you want it.
~18
# Eyes up
With your eyes shut, look up, as if you could see through the deck to the top of the mast. Breathe in, and keep them up there.
~4
And out. Let them sink. They go down like a pair of anchors, and they find the mud, and they hold.
~15
The boat breathes too. Up a little, on the way in. Down, on the way out. Let her do it for you.
~45
# No warnings
Here's the forecast, for tonight and tomorrow. There are no warnings.
~12
There are no warnings in any area.
~25
# From the north
Far Ember. Southwest three or four. Rain later. Good.
~18
Ember. Southwest three. Showers, dying out. Good.
~20
North Tallow, South Tallow. Variable, two or three. Fair. Good.
~22
Let your feet go, somewhere round about Tallow. You won't need them.
~24
Candle Bank. Light winds. Mist. Moderate, becoming sleepy.
~26
Long Reach. Westerly, if anything. Smooth. Your knees, your hips, smooth.
~28
# The middle waters
The Marrows. West, backing southwest, and losing interest. Drizzle. Good.
~30
Hollow Sound. Calm. The belly goes up, and the belly goes down. Slight swell.
~34
Great Lull. No wind. No wind expected.
~40
Little Lull. The same, but less.
~44
Both arms, heavy. Both hands, open. Fog patches, drifting in from the fingers.
~50
# Further south
Saint Someone's Bay. Rain at times. Hardly a boat about.
~55
Blanket Ness. Warm. Very warm, and thick.
~60
Low Point. Falling slowly.
~65
Lower Point. Falling more slowly.
~70
# The lighthouses
And the reports from the lighthouses, at eleven o'clock. Old Tom. South by west, two. Twelve miles. Steady.
~62
The Widow's Candle. One. Six miles. Steady.
~68
Far End. Nothing. Nothing to report. The keeper's asleep.
~80
# Rain on the deck
That's the end of the forecast.
~85
The ropes let out a little, and take it in again.
~100
If you wake, and it's dark, it's only the tide, turning round. No warnings.
~115
Great Lull.
~125
Little Lull.
~135
Good.
`,
  },
  {
    id: 'hypnosis-30-moving-day', pillar: 'hypnosis', minutes: 30, voice: 'charlotte',
    text: `
# Boxes
Something's coming to an end. A job, a home, a version of you that you've lived in for years. Or it's ended already, and you keep going back to check the mail. Today we'll move you out properly.
~8
It'll take half an hour. You can stop whenever you like, by opening your eyes. And if you cry a bit, that's only dust. It happens with moving.
~12
Get comfy. Shoes off, if you can be bothered.
~15
# Eyes up
Look up at the corner of the ceiling, the way people do in an empty room. Keep the eyes up there, and shut the lids. Breathe in, all the way. Stop.
~4
And let it out. Feel your face smooth over. Feel your arms go light, as if you'd just put down your end of a couch.
~20
And the next few breaths, each one's a stair. Then you're walking down a street you know very well.
~50
# The house
There it is. It's whatever comes to you, a flat, or a house, or an office with a funny smell. It stands for that whole time. The key still works.
~20
Stand in the hall. What's on the walls? What does the air feel like in here? You lived here, whether you liked it or not.
~50
# Room by room
Go into the first room. It's the beginning. You'd only just moved in. You didn't know where anything was. Look at you, how hopeful you were.
~60
And the next one. If there was a good part, it's in here. It might be very small. Listen for somebody laughing.
~70
And there's the room where it went wrong. You can open the door, and stand there with one hand on the handle. That's near enough. The cleaning's not up to you.
~60
Breathe out. Open a window in there, if you can reach it.
~70
# What you're taking
You've got one box. It's about as big as a cat. What goes in?
~30
Something you learned there. You paid a lot for that one. Wrap it up.
~45
Somebody you met. They go in, too, as you'd like to remember them.
~45
And something silly, because you always need that. A mug. A joke only three people get.
~50
Close it up. Lift it. It isn't heavy.
~35
# What you're leaving
And the rest stays. The arguments. The clothes that never fitted. What they thought of you. There's a truck coming for that.
~50
Say it out loud, in your head. I don't live here any more.
~60
Once more, and see if it's any truer.
~80
# The last look
Walk back through. It's only rooms. The sun's on the floor, in those big squares, where the rugs used to be.
~105
You can stay for a minute. The truck isn't due yet.
~130
Thank it, if you want to. You needn't mean every bit of it.
~70
# The key
Now the door. Pull it shut. You know the sound it makes.
~20
Take the key off your ring. It's been on there so long that it's left a mark. Put it through the letterbox, and hear it land.
~45
And walk. The box is under your arm. You don't know the next street yet. Feel how much air there is in it.
~115
# Your cue
When you find yourself going back to check, open your hand, palm up. There's no key in it. Breathe out, and turn round.
~25
Open it now. Look. Nothing there, and nothing to lock.
~35
# Three, two, one
Three, you're coming back, and it's this room, and this year. Two, eyes closed, look up. One, let your eyes open.
~4
Move your hands and your feet. Have a big stretch. You're wide awake, and you've got everything you need, in one box. You can unpack it tonight.
`,
  },
];
