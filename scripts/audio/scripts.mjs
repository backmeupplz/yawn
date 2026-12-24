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

  // ---------------------------------------------------------------- Meditation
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
];
