// ============================================================================
//  PATRICK'S NUMBERS
//  This file is yours, Patrick. The game reads these numbers every time it starts.
//  Change a number, save the file, and the game changes. That is coding!
// ============================================================================

// MOON KAIJU: the kaiju that the Moon corrupted.
// 1 means "the same as a normal kaiju". 2 means "twice as much". 0.5 means "half".
// Patrick picked 6, 4, 8, 3 first, played it, said "too strong", and balanced it to 2, 2, 2, 2 (2026-11-28).
export const MOON_KAIJU = {
  health: 2,        // how much damage it can take before it falls
  damage: 2,        // how hard it hits
  speed: 2,         // how fast it walks
  size: 2,          // how big it is
  glow: '#ffb04a',  // its glow colour. '#ffb04a' is orange. Try '#ff0000' (red) or '#00ff00' (green)
};

// THE MOON SHOT: the last mission of this part. The tripods charge up, then all shoot the Moon at once.
// These are plain starter values. Make them yours!
export const MOON_SHOT = {
  tripods: 4,             // how many tripods shoot the Moon (1 to 8)
  chargeSeconds: 60,      // how many seconds they need to charge up before they fire
  laserColor: '#ffffff',  // the colour of their lasers. '#ffffff' is white. '#ff0000' is red, '#00ff00' is green, '#00aaff' is blue
  moonPieces: 40,         // how many pieces the Moon breaks into (10 to 80)
  planetEyeColor: '#ffffff', // the colour of the planets' eyes when they wake up at the end
};

// PLANET TITANS: the giants that come when a rocky planet gets nuked.
// 1 means "the same as the biggest normal kaiju". All 1 right now. You decide!
export const PLANET_TITAN = {
  health: 3,   // how much damage it can take
  damage: 1,   // how hard it hits
  speed: 1,    // how fast it walks
  size: 3,     // how big it is
  // Patrick picked 10, 5, 1, 3 first, played it, said "too strong", and balanced it to 3, 1, 1, 3 (2026-11-28).
};

// THE HUNGRY PLANETS
export const HUNGRY = {
  moonsPerGiant: 5,       // how many moons hit the Earth after each gas giant is crushed (1 to 12)
  handColor: '#2f8f5a',   // the colour of the giant hand
};

// THE GALAXY WAKES UP, and THE BLACK HOLE. Plain starter values. Make them yours!
export const GALAXY = {
  stars: 30,                   // how many stars open an eye in the sky (5 to 60)
  starColor: '#ffe14a',        // the colour of the living stars (Patrick picked yellow)
  starKaiju: 4,                // how many Star Kaiju you have to beat (1 to 8)
  blackHoleColor: '#ffe14a',   // the colour of the glowing ring around the black hole (Patrick picked yellow)
  pandoraColor: '#5ab4ff',     // the colour of the air and sky on Pandora (Patrick picked sky blue)
};

// THE KREE-LIN: Patrick invented them (2026-11-28). The people of Pandora, who have tamed its titans.
export const KREE_LIN = {
  color: '#2a7aff',   // Patrick picked BLUE
  titans: 3,          // how many tamed titans attack the base in "The Kree-Lin" (1 to 6)
};

// THE SPACE BASE: the space buildings the humans put up on Pandora. Plain starter values.
export const SPACE_BASE = {
  domes: 2,               // how many glass domes (1 to 6). Patrick said: not too many buildings
  towers: 1,              // how many radio towers (1 to 4)
  domeColor: '#8ad8ff',   // the colour of the glass
  lightColor: '#ff3a3a',  // the colour of the blinking lights
};

// THE PANDORA MAP: a whole new map (Patrick asked for it, and for the blue lake). Plain starter values.
export const PANDORA_MAP = {
  lakeColor: '#1a6aff',   // Patrick picked a BLUE lake
  lakeSize: 1,            // 1 is normal. 2 is twice as wide. 0.5 is half
  villageHuts: 7,         // how many huts in the Kree-Lin village (2 to 12)
  bigTrees: 40,           // how many BIG trees (Patrick asked for big trees). 0 to 120
  bigTreeSize: 1,         // 1 is about four Jaegers tall. 2 is twice that
  smallTreesPerBig: 3,    // "not all big": how many middle and small trees for every big one (0 to 6)
  bigTreeColor: '#3ad8a0', // the colour of their leaves
};

// THE BLACK HOLE COMES BACK (chapter 6). Plain starter values.
export const BLACK_HOLE = {
  growEachMission: 1,     // how much bigger it gets every mission. 1 is normal, 2 grows twice as fast
  kreeFriends: 2,         // how many Kree-Lin riders fight on your side once they team up (1 to 4)
  voidColor: '#7a2aff',   // the colour of the Void Kaiju that fall out of the black hole
};

// HUNDUN: the new home planet. Patrick named it (2026-11-28). Plain starter values for how it looks.
export const HUNDUN = {
  color: '#3ac85a',       // the colour of the planet (Patrick picked green)
  stripeColor: '#fff2c8', // the colour of its stripes
  moons: 2,               // how many moons it has (0 to 6)
};

// HUNDUN, ON THE GROUND (chapter 7). Plain starter values.
export const HUNDUN_MAP = {
  skyColor: '#bfe8a0',     // the colour of Hundun's sky and air
  sandColor: '#e2c890',    // Hundun is a SAND planet (Patrick: "it's in the sand")
  lakeColor: '#ffb03a',    // the colour of Hundun's lake
};

// THE ANTI BLACK HOLE RING: "humans took one year to make" it (Patrick), and they made antimatter to shoot with.
export const ANTI_RING = {
  ringColor: '#5ac8ff',     // the colour of the ring's glow
  beamColor: '#ff5af0',     // the colour of the antimatter beam
  chargeSeconds: 60,        // how long the ring takes to charge before it fires (20 to 180)
};

// SAND WORMS: Patrick, 2026-11-28: "It's in the sand, so sand worms." They burst up out of Hundun's sand.
// 1 means "the same as a normal kaiju that size". All 1 right now. You decide!
export const SAND_WORM = {
  health: 3,          // how much damage it can take
  damage: 2,          // how hard it bites
  speed: 3,           // how fast it slides through the sand
  size: 3,            // how big it is
  color: '#c89a5a',   // its colour
  // Patrick picked 3, 2, 3, 3 on 2026-11-28.
};

// THE GIANT: "the person with the hand" (Patrick). The same hand that crushed the gas giants. Now it has come
// to eat Hundun. It does not have a name yet. That is yours to choose!
export const GIANT = {
  name: 'UNKHON',         // its name, in capital letters (Patrick named it Unkhon)
  eyeColor: '#ffffff',    // the colour of its eyes
  teeth: 8,               // how many teeth it has (2 to 16)
};

// REALITY'S CALLING (chapter 8). Patrick, 2026-12-05: "A desperate call to other realities to help defeat the
// titan, so titanfall and capital ships with other ships will transport the other realities." "Custom mechs and
// smaller mechs." Plain starter values. You decide!
export const REALITY = {
  helpers: 4,               // how many reality mechs fight with you (1 to 8)
  smallMechs: 2,            // how many of them are SMALL fast mechs (0 to 8)
  unkhonHealth: 3,          // how tough Unkhon is. 1 = a normal giant kaiju, 3 = three times as tough (1 to 10)
  monsterColor: '#ff3a8a',  // the colour of Unkhon's surprise monsters
  portalColor: '#7dffea',   // the colour of the portal the capital ships fly through
};

// STARZILLA: Patrick's own giant lizard (2026-12-05). He sneaks in from his own reality at the end of part 1.
export const STARZILLA = {
  name: 'STARZILLA',        // his name (Patrick named him)
  color: '#ffe14a',         // the colour of the starlight in his spikes and mouth
  size: 2,                  // how big he is. 1 = a normal giant kaiju, 2 = twice as big (1 to 3)
  health: 3,                // how tough he is (1 to 10). Patrick picked 9999 first ("unstoppable"), then 3. Over 10 = unstoppable: you survive until the portal pulls him back
  plateColor: '#b07dff',    // the colour of the jagged crystal plates on his back (Patrick: "custom, not normal")
  breath: 'COSMIC BREATH',  // the name of his breath attack (Patrick: "catonic breath")
};

// KING STORM, the lightning dragon: Unkhon's three-headed dragon (Reality's Calling part 2). Patrick, 2026-12-05: it works for
// Unkhon, all three heads shoot lightning, and in mission 5 King Storm takes Starzilla's DNA and becomes the GOD DRAGON (Patrick changed it: "they don't mix").
// In the last mission "his head gets ripped off". Plain starter values. You decide!
export const DRAGON = {
  name: 'KING STORM',         // the three-headed dragon's name. Patrick named it KING STORM (2026-12-05)
  godName: 'GOD DRAGON',      // the name of King Storm once it has Starzilla's DNA
  lightning: '#8ad8ff',       // the colour of the lightning they shoot
  health: 3,                  // how tough King Storm is (1 to 10)
  godHealth: 5,               // how tough the God Dragon is in the last mission (1 to 10)
  size: 2,                    // how big King Storm is (1 to 3). The God Dragon is always 1.5 times bigger
};

// YOUR LIGHTNING POWER (Patrick, 2026-12-05): press 5 (or tap the Lightning button) and a bolt falls where you aim.
// Patrick: "King Storm starts with one head, then it grows three" and "it grows the head when we strike it with lightning".
export const LIGHTNING = {
  cooldown: 12,   // how many seconds before you can use it again (3 to 60)
  damage: 300,    // how much it hurts a kaiju (50 to 2000). Your cannon does about 120 a shot
  size: 70,       // how wide the zap is around the bolt (30 to 200)
};

// THE GIANT ALIEN SPIDER (Patrick, 2026-12-05): "A giant alien spider comes to attack." Mission 94.
export const SPIDER = {
  name: 'ALIEN SPIDER',  // its name
  legs: 6,               // how many legs it has (2 to 16). Real spiders have 8. Patrick picked 6 for his alien spider
  color: '#3a1a4a',      // the colour of its body
  eyeColor: '#ff2a2a',   // the colour of its glowing eyes
  eyes: 6,               // how many eyes (1 to 12)
  // Patrick, 2026-12-05: "2225 for all the stats"! The game has safety limits (see below), so huge numbers can't break it.
  size: 2225,            // how big it is. The game's limit is 3 (bigger than that and it would not fit on the map)
  speed: 2225,           // how fast it runs. 1 = a normal kaiju. The game's limit is 3
  damage: 2225,          // how hard it bites. 1 = a normal kaiju. The game's limit is 5
  health: 2225,          // how tough it is (1 to 10). OVER 10 = UNSTOPPABLE: you can't beat it, you have to survive
                         // until it digs back down into the sand
};

// THE NEW PLANET (Patrick, 2026-12-05): "A new planet forms in the sky." Mission 95. Plain starter values. You decide!
export const NEW_PLANET = {
  name: 'THE NEW PLANET',  // give it a name!
  color: '#5ac8ff',        // the colour of the planet
  rockColor: '#c8a070',    // the colour of the rocks that come together to make it
  size: 1,                 // how big it is in the sky (0.5 to 3)
  seconds: 20,             // how many seconds it takes to form (20 to 180). Patrick picked 20, the fastest!
};

// STARZILLA BREAKS OUT (Patrick, 2026-12-05): "97 Starzilla breaks out." Mission 97. Plain starter values. You decide!
export const BREAKOUT = {
  fightSeconds: 60,  // how long you fight Starzilla before he runs away (20 to 180)
  runAt: 50,         // or he runs away when his health gets down to this many percent (10 to 90)
};

// OUT OF THE MECH (Patrick, 2026-12-05): mission 98. The mech is damaged, so you stop the neural link for the first time
// and go exploring on foot. Plain starter values. You decide!
export const EXPLORE = {
  spots: 3,            // how many places to explore (1 to 8)
  color: '#5affc8',    // the colour of the glowing spots
};

// THE STAR MAP (Patrick, 2026-12-05): "at the end of the campaign it shows a lot of dots connecting stars that have been colonized".
// Plain starter values. You decide!
export const STAR_MAP = {
  stars: 40,             // how many colonized stars (5 to 150)
  dotColor: '#ffe14a',   // the colour of the colonized stars
  lineColor: '#5ac8ff',  // the colour of the lines that connect them
};

// THE RING MOON (Patrick, 2026-12-06): Part 4 "SURVIVAL RISING". Earth became a TYPE 100 civilization, flew out to the
// Ring Moon, and the capital ship crashed. Your escape pod lands on the beach; your mech is smashed. 20 missions.
// Plain starter values. You decide!
export const RING_MOON = {
  name: 'THE RING MOON',   // the moon's name
  groundColor: '#9aa8b8',  // the colour of the ground
  seaColor: '#2ad8c8',     // the colour of the sea
  ringColor: '#f0d8a8',    // the colour of the giant ring in the sky
  skyColor: '#2a3a5a',     // the colour of the sky
  aliens: 6,               // how many aliens attack in the first mission (0 to 20)
  tripods: 1,              // how many evil tripods search for you when you are on foot (0 to 5). Patrick: "evil tripods are searching for you"
  giants: 1,               // how many GIANT tripods (bigger than a mech!) search for you on foot (0 to 3). Patrick: "some tripods are giant"
  giantSize: 3,            // how big the giants are. A normal tripod is 1, your mech is about 1 (1.5 to 5)
  buildSeconds: 60,        // how long your new mech takes to build in mission 133 (20 to 180)
};

// PART 5 (Patrick, 2026-12-06): "A fleet crashes. The Outcast. Now you are a soldier on the SS Manila." Another Outcast
// ship crashes into the SS Manila and you come down on PLANET 4547B: "an Earth-like planet with a lot of lava".
// "Other survivors: some are dead, others are hurt, and others are alive."
export const PLANET_4547B = {
  name: 'PLANET 4547B',    // the planet's name
  shipName: 'SS MANILA',   // your ship
  navigator: 'Atles',      // the new navigator you can talk to (Patrick named it)
  oldPilot: 'Patrick',     // the old pilot, the hero who comes back to life in the Lifebridge 3000
  powerCells: 3,           // how many power cells the Lifebridge 3000 needs (1 to 6)
  soldier: 'Cooper',       // your soldier's name (Patrick: "the soldier is Cooper")
  grassColor: '#4a9a3a',   // the colour of the grass
  seaColor: '#2a6ad8',     // the colour of the sea
  lavaColor: '#ff5a1a',    // the colour of the lava
  skyColor: '#6aa8e8',     // the colour of the sky
  jumpKitBoosts: 2,        // Cooper's JUMP KIT: how many rocket boosts in the air, after a jump (0 to 5)
  jumpKitPower: 24,        // how strong each boost is (6 to 60)
  lavaPools: 14,           // how many lava pools there are (0 to 40). Do not walk in them!
  lavaHurt: 20,            // how much lava hurts you every second (5 to 100)
  fleetShips: 6,           // how many other Team Manila ships crash in mission 138 (1 to 8)
  survivors: 8,            // how many survivors from the crash you find (2 to 20)
  hurt: 4,                 // how many of them are hurt and need your help (1 to 20)
  mechFixSeconds: 45,      // mission 147: how many seconds it takes to fix the hurt mech (10 to 180)
};

// PART 6: GROUND ZERO (Patrick, 2026-12-06). "It starts as Cooper in his base when he hears an unknown roar, and he sees
// a new kaiju and the wreck of the Mark 3 Gipsy Orion."
export const KNIFE_HEAD = {
  name: 'KNIFE HEAD',      // Patrick named it
  category: 4,             // how big and strong it is (1 to 5)
  size: 1.3,               // extra size on top of its category (1 to 3)
  health: 2,               // how tough it is (1 to 10)
  color: '#4a3a5a',        // its skin color
  eyeColor: '#ffd23a',     // the color of its 4 eyes
  claws: 4,                // claws on each hand (2 to 6)
};
export const GIPSY_ORION = {
  name: 'MARK 3 GIPSY ORION', // Patrick named it: an old mech, wrecked
  color: '#1a2a5a',        // dark blue
  trim: '#c0c8d4',         // silver
  glow: '#38d8ff',         // the glow of its spinning reactor
};

// HARDIN WALKER (Patrick, 2026-12-06): "Hardin Walker, pilot, a soldier to pilot, in training. First 5 missions are
// training, 20 missions." Training 1 is "to handle the neural link": your brain is linked to the mech.
export const HARDIN = {
  name: 'HARDIN WALKER',
  linkDrain: 5,      // how fast the link fades each second (1 to 20)
  ringRefill: 45,    // how much a sync ring fills the link back up (10 to 100)
  calmSpeed: 20,     // how fast the link fills while you stay calm at the start (5 to 50)
  stallSeconds: 3,   // how long the mech freezes if the link drops to zero (1 to 10)
  rings: 5,          // how many sync rings to walk through (2 to 10)
  // Training 2, "running on walls" (Patrick)
  wallRunHeight: 40, // how high up the wall you run (10 to 80)
  wallRunSpeed: 12,  // how fast you must be going to stick to a wall (5 to 30)
  targets: 8,        // Training 3, weapons: how many hologram targets (3 to 20)
  gates: 8,          // Training 4, movement: how many gates to run through (3 to 15)
  holoKaiju: 4,      // Training 5, battling kaiju: how many hologram kaiju (1 to 10)
};

// MISSION 158, THE PELICAN (Patrick, 2026-12-06): "rider is on a pelican, he drops and he runs to the
// escape pod to get away." "Hardin is actually Cooper." "He landed the escape pod on another ship."
export const PELICAN = {
  name: 'PELICAN 7',      // the dropship's name
  color: '#56604a',       // the dropship's paint (army green)
  stripeColor: '#ffb43a', // the glowing stripe down its side
  podDistance: 400,       // how far you have to run to the escape pod (150 to 800)
  kaijuSpeed: 15,         // how fast the kaiju chasing you runs. YOU sprint at 22! (5 to 40)
  fallingPieces: 3,       // burning pieces of the Pelican that fall near you (0 to 8)
  bigShipName: 'THE PLANET SHIP', // the ship as big as a planet, built to fight Unkhon
  bigShipColor: '#7a8494', // the planet ship's paint
};

// MISSION 159, TARGET PRACTICE (Patrick, 2026-12-06): "Cooper preps for Knife Head." "Target practice."
export const PRACTICE = {
  targets: 10,          // how many targets to hit (3 to 25)
  moveEvery: 3,         // every 3rd target slides side to side (1 = all of them move, 0 = none move)
  targetSpeed: 25,      // how fast the sliding targets go (5 to 60)
  dummyHealth: 2500,    // how tough the Knife Head practice dummy is at the end (500 to 10000)
  dummyColor: '#e0b43a', // the dummy's paint: crash-test-dummy yellow (it is not the real Knife Head!)
};

// THE FINAL PART: UNKHON'S DEATH (Patrick, 2026-12-06): "Part 7, 8, 9 all together. It's Unkhon's death.
// The planet ships go to Unkhon and we fight in mechs."
export const FINAL = {
  pilot: 'PATRICK',       // who pilots the mech now that Cooper is gone (Patrick: "Patrick is back to save KBS Infinite")
  planetShips: 2,          // how many Planet Ships fly to Unkhon (1 to 4)
  unkhonHealth: 4,         // how tough Unkhon is in the last battle (1 to 10)
  shipBeamColor: '#7dffea',// the colour of the Planet Ships' giant guns
  ultraMechName: 'ULTRA MECH', // Patrick: "the ultra mech, as big as Unkhon. They destroyed a planet for the ultra mech"
  buildSeconds: 40,       // how long it takes to build the Ultra Mech (10 to 120)
  coPilot: 'COOPER 2.0',   // Patrick: "Cooper 2.0 is here. It's a duplicate of Cooper. And he is the co-pilot."
  coPilotTalkEvery: 10,    // seconds between Cooper 2.0's call-outs in the last battle (3 to 60)
  // Cooper 2.0's call-outs. The game says them in order, then starts again from the top. Add your own lines!
  coPilotLines: [
    'Cooper 2.0 here! Left arm is ready. Hit him, Patrick!',
    'Watch the scanner. It shows his weak spot. I remember that trick from... before.',
    'Shields are holding. We are as big as he is now!',
    'The Planet Ships are lining up their guns. Keep him busy!',
    'Two pilots, one Ultra Mech. He cannot beat both of us!',
  ],
};

// MISSIONS 160 TO 171 (Patrick, 2026-12-06): "the rest is random", and at the end of the part
// "Cooper gets killed by an energy sword", swung by "an Outcast mech".
export const ENERGY_SWORD = {
  swordColor: '#ff2a4a',   // the energy sword's glow
  swordLength: 34,         // how long the blade is (10 to 60)
  bladeMechName: 'THE OUTCAST BLADE', // the Outcast mech that carries it
  bladeMechColor: '#2a0a12',
  captainHealth: 2500,     // mission 169's Outcast Captain (500 to 10000)
  knifeHeadHealth: 1,      // mission 170: the real Knife Head is this many times tougher (1 to 5)
};

// KBS INFINITE, WORLD 1 (Patrick, 2026-12-06): "Very great graphics, and a giant wall that keeps the kaiju out.
// But in the cut scene it shows Knife Head break the wall."
export const INFINITE_WALL = {
  name: 'THE GIANT WALL',
  height: 230,           // how tall the wall is (100 to 400)
  color: '#8d939e',      // the wall's concrete
  lightColor: '#ffd27a', // the lights along the top
  searchlights: 6,       // sweeping lights on the towers (0 to 12)
  kaijuThrough: 4,       // how many more kaiju come through the hole after Knife Head (0 to 10)
};

// THE LIVE EVENT (Patrick, 2026-12-06): "A portal opens and the Earth was scattered across different realities."
// "We get sucked in and Titan X fights us, and at the end all the friendly aliens go into the Zero Point, a particle
// that is an infinite, and then KBS INFINITE."
export const LIVE_EVENT = {
  titanName: 'TITAN X',    // the boss inside the portal
  titanColor: '#1a1a24',   // Titan X's armor (it is an evil GIANT mech!)
  xColor: '#ff2a5a',       // the glowing X on its chest
  titanSize: 2.5,          // how many times bigger than an Outcast mech (1 to 4)
  titanHealth: 3,          // how tough Titan X is (1 to 10)
  portalColor: '#b07dff',  // the portal's color
  friends: 3,              // how many friendly aliens walk into the Zero Point (1 to 6)
};

// THE OUTCAST (Patrick, 2026-12-06): the enemy of Team Manila. "Mechs, ships, and the last of the Tri League."
export const OUTCAST = {
  mechs: 3,                // how many Outcast mechs drop in to fight you in mission 148 (1 to 10)
  mechHp: 900,             // how tough each Outcast mech is (200 to 5000)
  mechColor: '#b8202a',    // the color of the Outcast mechs
  ships: 1,                // how many Outcast ships come (0 to 3)
  tripodsPerShip: 2,       // how many of the last Tri Legion tripods each ship drops (0 to 4)
};

// CHAPTER 9 (Patrick, 2026-12-06): "A vision. They find that Cooper is on 4547B, and the Planet Ships head there."
export const CHAPTER9 = {
  visionSeconds: 12,       // how long Cooper 2.0's vision lasts (5 to 30)
  visionColor: '#b07dff',  // the colour of the vision
  craterDistance: 500,     // how far you walk to the spot where Unkhon fell
  scanSpots: 3,            // mission 182: how many places you scan for Cooper's signal (1 to 6)
  cooperDistance: 1400,    // mission 183: how far away Cooper's signal is (500 to 2500)
  outcastEvery: 12,        // mission 183: seconds between Outcast mechs dropping in on the way (4 to 60)
  signalColor: '#3aff7a',  // the colour of Cooper's signal
};

// THE KAIJU MECH (Patrick, 2026-12-06): "A kaiju mech. A mech bigger than you, and it can open its mouth to eat Cooper.
// At the end there is a cut scene where Cooper's mech gets ripped open and he can't eject, so he gets eaten,
// and then you eject to the bunker."
export const KAIJU_MECH = {
  name: 'KAIJU MECH',      // its name on the screen
  size: 1.8,               // how big it is (your mech is about 1)
  health: 6000,            // how tough it is
  color: '#2f5a2a',        // body colour
  jawColor: '#1a2a18',     // head and jaw colour
  eyeColor: '#ff3a1a',     // glowing eyes
  cooperMechColor: '#4a7ab8', // Cooper's mech
  bunkerDistance: 320,     // how far you fly when you eject to the bunker
};

// CRYO (Patrick, 2026-12-06): "Another cut scene where he is in cryo on the Planet Ship."
export const CRYO = {
  who: 'PATRICK',          // who is asleep in the middle cryo pod (Patrick: "Patrick and all the other pilots")
  pods: 5,                 // how many cryo pods are in the room, one pilot in each (1 to 9)
  iceColor: '#8ae8ff',     // the cold glow
  helmetColor: '#3a8aff',  // the sleeper's helmet
};

// WAKE UP (Patrick, 2026-12-06): "They wake up one by one, and they are at the new galaxy."
export const NEW_GALAXY = {
  name: 'GALAXY ZERO',     // Patrick named it: "Galaxy Zero"
  wakeEvery: 1.5,          // seconds between each pilot waking up (0.5 to 5)
  armColors: ['#c07dff', '#7dd8ff', '#ffb0e0'], // the colours of the galaxy's spiral arms
  stars: 4000,             // how many stars it has (500 to 12000)
  // GALAXY ZERO PART 2 (Patrick: "a new map, a new threat"): the colours of the new planet
  groundColor: '#2a2458',  // the ground
  seaColor: '#c03aff',     // the glowing sea
  skyColor: '#140a30',     // the sky
};

// SKULL STALKERS (Patrick, 2026-12-06, chapter 10): "A tail with 2 legs and no arms. It stands short. Its mouth opens wide
// to eat mech pilots. Not all will make it home."
export const SKULL_STALKERS = {
  name: 'SKULL STALKER',   // what they are called
  howMany: 6,              // how many come in mission 192 (1 to 20)
  health: 700,             // how tough each one is
  size: 1,                 // how big (your mech is about 1.3)
  speed: 34,               // how fast they run
  pilots: 8,               // how many pilots have to run to the Planet Ship (2 to 20)
  bodyColor: '#4a2a7a',    // body
  boneColor: '#e8e2d0',    // the skull
  eyeColor: '#3affff',     // glowing eyes and crystal spikes
  scanSeconds: 45,         // mission 194: how long the galaxy scan takes (10 to 120)
  nests: 60,               // mission 194: how many red Skull Stalker nests show up on the galaxy map (5 to 300)
};

// THE STALKER QUEEN: the boss at the end of chapter 10 (mission 200). Missions 195 to 200 are surprise missions
// (Patrick said "the rest is random"), but these numbers are yours. Try making her HUGE.
// CHAPTER 11, GALAXY ZERO PART 3 (Patrick, 2026-12-06): "The pilots now have mechs. Skull Stalkers eat the mechs and
// get you too. Then the Planet Ship crashes, and a soldier runs to an escape pod." Mission 201 is that cut scene.
export const PART3 = {
  pilotMechs: 4,           // how many pilot mechs stand with you at the start (1 to 8)
  stalkers: 6,             // how many Skull Stalkers attack in the cut scene (1 to 12)
  stalkerSize: 1.4,        // how big those Stalkers are
  mechColor: '#4a7ab8',    // the pilots' mechs
  soldier: 'JACK',         // the soldier in the escape pod: Jack, Cooper's brother (Patrick)
  soldierHelmet: '#3aff7a',// the soldier who runs to the escape pod
  podColor: '#ff8a2a',     // the escape pod's lights
};

// GALAXY 186465P (Patrick): "It lands at the galaxy 186465P. It used all the fuel, so it didn't slow down, and it crash
// landed on a new map." Jack's new planet: orange sand, golden grass trees, blue crystals and a teal lake.
export const GALAXY_186 = {
  name: '186465P',         // the galaxy's name
  groundColor: '#c8642a',  // the sand
  seaColor: '#2ad8b0',     // the lake
  skyColor: '#4a1a3a',     // the sky
  crashSeconds: 4,         // how long the pod falls before it hits the ground (2 to 10)
};

// SWORD MONSTERS (Patrick): "The other Planet Ship crashes there too, but it's filled with monsters with energy swords."
// Mission 203. Jack only has his little blaster, so keep their health low or he will be shooting all day!
export const SWORD_MONSTERS = {
  name: 'SWORD MONSTER',   // what they are called (give them a better name!)
  howMany: 8,              // how many come out of the crashed ship (1 to 30)
  atOnce: 3,               // how many can chase Jack at the same time (1 to 10)
  health: 12,              // how tough each one is (Jack's blaster does about 0.4 a shot, 3 times more on the head)
  damage: 12,              // how much one sword swing hurts Jack (Jack has 100)
  speed: 16,               // how fast they run (Jack runs about 14)
  size: 0.14,              // Patrick: "same size as Jack" (0.14 is Jack's height; 1 is a giant)
  bodyColor: '#3a4a2a',    // their scaly skin
  hornColor: '#d8c8a0',    // horns and claws
  eyeColor: '#ffd23a',     // their three eyes
};

// THREE SURVIVORS (Patrick): "3 others survived and they will be killed like Cooper." Mission 204.
export const SURVIVORS = {
  names: ['SAM', 'RIO', 'DEX'],  // the three people who got out of the other ship (change them!)
  helmets: ['#ff5a3a', '#ffd23a', '#c07dff'], // their helmet colors
  ambushEvery: 9,                // seconds between each sword monster ambush (4 to 30)
};

// THE SATELLITE (Patrick, mission 205): "He finds a satellite and sends a message to the fleet of Planet Ships. A cut scene
// shows Pelicans coming down, and Jack gets on. The Planet Ships crash, the Pelican lands, monsters kill all the survivors,
// and Jack gets a sword through the chest." (Gentle, like Cooper: a red flash, he falls, he lies still.)
export const SATELLITE = {
  sendSeconds: 30,         // how long the message takes to send while the monsters attack (5 to 120)
  pelicans: 3,             // how many Pelicans come down to get Jack (1 to 6)
  survivors: 4,            // how many people are on Jack's Pelican (1 to 8)
  dishColor: '#d8dce2',    // the satellite dish
};

// THE LIFE PORTAL (Patrick, mission 206): "A rift in time, and everybody who died returns from a life portal, and then
// they get revenge."
export const LIFE_PORTAL = {
  color: '#7dffb0',        // the portal's glow
  returners: ['COOPER', 'JACK', 'SAM', 'RIO', 'DEX', 'PATRICK'], // who comes back through it (Jack is you)
  revenge: 12,             // how many sword monsters you beat for revenge (1 to 40)
};

export const STALKER_QUEEN = {
  name: 'STALKER QUEEN',   // her name
  size: 3,                 // how big (a normal Skull Stalker is 1, your mech is about 1.3) (1 to 6)
  health: 8000,            // how tough she is
  speed: 24,               // how fast she runs (5 to 80)
  bite: 80,                // how much one bite hurts your mech (a normal Stalker bites for 30)
  color: '#7a1a4a',        // her body
  eyeColor: '#ff3aff',     // her eyes and crystal spikes
};

// ALIVE ALL ALONG (Patrick, mission 207): "Nobody really came back through the Life Portal. They were alive all along.
// Cooper was stuck in the Kaiju Mech's belly, and Henry had a parachute."
export const ALIVE = {
  henry: 'HENRY',          // the pilot with the parachute
  chuteColor: '#ff8a2a',   // his parachute
  henryHelmet: '#ffd23a',  // his helmet
  fallSeconds: 7,          // how long he floats down (3 to 15)
};

// THE ENEMY WAR (Patrick, mission 208): "Two new people, Roses and Commander Condor, on Team Manila. The tripods are
// evil again, and Starzilla is acting weird, because he found out the humans killed his kaiju friend, Cuti."
export const WAR = {
  roses: 'ROSES',               // the new pilot who fights next to you
  rosesColor: '#ff5a8a',        // her mech's glow
  commander: 'COMMANDER CONDOR', // the boss of Team Manila, on the radio
  tripods: 6,                   // how many evil tripods attack (1 to 20)
  atOnce: 2,                    // how many at the same time (1 to 5)
  friend: 'CUTI',               // Starzilla's kaiju friend
  angryColor: '',               // Starzilla's plates when he is angry. '' means his NORMAL colours (Patrick). Try '#ff2a2a' for red
  runAt: 0.5,                   // Starzilla runs away when his health gets this low (0.1 to 0.9)
  // Patrick: "Starzilla was normal, but when they fight him his spikes light up one by one, until a beam shoots out,
  // made from blue stardust that is radioactive."
  spikeSeconds: 0.2,            // how fast the spikes light up, one by one (0.05 to 3)
  stardustColor: '#3aa8ff',     // the beam
  beamDamage: 50,               // how much the beam hurts your mech
  radiation: 4,                 // seconds of radiation after a hit (0 to 10)
};

// SCOUT TRIPODS (Patrick, mission 209): "The tripods don't want to, but they are being forced. Scouts: a new tripod.
// They shoot fire and scout with no light."
export const SCOUT_TRIPODS = {
  name: 'Scout',           // their name on the screen
  howMany: 4,              // how many come (1 to 12)
  atOnce: 2,               // how many at the same time (1 to 4)
  collarColor: '#c07dff',  // the glowing ring that is FORCING them to fight
};

// THE UNKHON EGG (Patrick, mission 210): "The kaiju are trying to make an Unkhon egg. Skull Stalkers now have sharp
// tails, so if a human gets too close too fast, they get knocked out."
export const UNKHON_EGG = {
  eggColor: '#5a1a7a',     // the egg
  guards: 3,               // kaiju guarding it (1 to 6)
  stalkers: 4,             // sharp-tail Skull Stalkers around it (1 to 8)
  tooFast: 15,             // faster than this is TOO FAST (walking is 13, running is 22)
  tailReach: 22,           // how close is TOO CLOSE (5 to 60)
  knockout: 45,            // how much one tail hit hurts you (you have 100)
  bombSeconds: 3,          // how long it takes to put the bomb on the egg (1 to 10)
};

// THE INFINITY (Patrick, mission 211): "Commander Condor gets killed, then uses the Infinity to respawn as a ghost."
// "The Infinity is a zero point that defends life."
export const INFINITY = {
  color: '#ffffff',        // the Infinity's glow
  ringColor: '#7dd8ff',    // the ring around it
  ghostColor: '#bff4ff',   // Ghost Condor
  seeThrough: 0.45,        // how see-through the ghost is (0.1 = almost invisible, 1 = solid)
  stalkers: 5,             // Skull Stalkers you fight to save the other pilots (1 to 12)
};

// INFINITY WAR (Patrick, mission 212): "Infinity War mode: it's a battle with no end."
export const INFINITY_WAR = {
  firstWave: 2,            // how many enemies in wave 1
  moreEachWave: 1,         // how many MORE come every new wave
  maxAtOnce: 6,            // most enemies at the same time (1 to 12)
  restSeconds: 6,          // a little rest between waves (0 to 30)
};

// MECHA STARZILLA (Patrick, mission 212): "make Mecha Starzilla". A robot Starzilla made of metal. Good at first,
// then he turns, because he is made out of Starzilla's family's bones. "This time he shoots a laser."
export const MECHA_STARZILLA = {
  name: 'MECHA STARZILLA', // its name on the screen
  metalColor: '#9aa4b0',   // the metal body
  glowColor: '#ff3a3a',    // its glowing plates and eyes
  tough: 1.5,              // how much tougher than normal Starzilla (1 to 5)
  blaster: 'MECHA BLASTER', // the name of its breath attack
  laserEvery: 4,           // seconds between LASER shots (1 to 20)
  laserDamage: 25,         // how much one laser hurts your mech
};

// BEAM CLASH (Patrick, mission 213): "Starzilla vs Mecha Starzilla. They both fire their beams at the same time,
// the beams hit each other, and there is a GIANT explosion."
export const BEAM_CLASH = {
  clashSeconds: 4,         // how long the two beams push against each other (1 to 15)
  boomSize: 3,             // how big the giant explosion is (1 to 6)
  mechaHealthLeft: 0.4,    // how much health Mecha Starzilla has left after the boom (0.05 = almost none, 1 = all of it)
};

// THE CORE BASE (Patrick, mission 214): "Earth is too old and cracks in half. The Core Base has giant pistons that try
// to hold it together, but gravity is too strong, like two planets colliding, and it destroys them."
export const CORE_BASE = {
  pistons: 6,              // how many giant pistons (1 to 12). The code uses a LOOP: it builds ONE piston for every number
  holdSeconds: 60,         // how long you protect the Core Base before gravity wins (10 to 300)
  pistonColor: '#c8c8d0',  // the metal of the pistons
  crackColor: '#ff5a1a',   // the hot glow coming out of the crack
};

// PANDER (Patrick, missions 215 to 217): Earth's core was a black hole. It pulled pieces of other realities together
// into a brand new planet called PANDER.
export const PANDER = {
  name: 'PANDER',          // the planet's name on the screen
  groundColor: '#3a7a6a',  // the ground
  seaColor: '#ff8a3a',     // the sea
  skyColor: '#5a3a7a',     // the sky
  holeColor: '#ff8a1a',    // the glowing ring around the black hole
};

// THE SEVEN (Patrick, mission 216): a team of pilots who live on Pander.
export const THE_SEVEN = {
  names: ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN'], // a LIST of 7 names, in order. Patrick, you can name them!
  color: '#2a8a5a',        // their mechs
  glow: '#3aff8a',         // their glow
};

// THE EMPIRE (Patrick, mission 217): "the Empire is a group of bad humans" (NOT Team Manila). Starzilla's memory shows
// that THEY took his family.
export const EMPIRE = {
  name: 'THE EMPIRE',      // their name on the screen
  color: '#8a1a1a',        // their tanks and flags
  tanks: 4,                // how many Empire tanks are in the memory (1 to 8)
  trapAt: 0.4,             // trap Starzilla when his health gets down to this much (0.1 to 0.9)
};
