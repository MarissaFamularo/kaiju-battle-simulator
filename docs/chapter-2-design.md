# Chapter 2: The Tripod Invasion

Patrick's design, told to Claude on 2026-11-27. Loosely inspired by H. G. Wells's
*The War of the Worlds* (1898). This file is the rulebook for the chapter: what
Patrick asked for, in his words where possible. Things marked **(Claude's call)**
were left to "use your best judgement" and can be changed by Patrick any time.

## The big idea

You are still a Jaeger pilot, but now **kaiju AND tripods** come after you.
Kaiju and tripods also **fight each other**.

## Tripods

### How a tripod arrives
- No teleporting in. **Lightning hits the ground over and over in one spot ahead of you.**
- Eventually a tripod comes out of that spot: **all 3 legs first, then it pushes itself up.**
- Tripods have a real **walking animation**.

### The scanner
- The tripod's **head is a scanner with 5 lights** on it.
- It **does not attack until it spots you inside its light.**
- You can **hide behind buildings and the giant hill.**
- When it spots you: **the lights turn red and it makes a loud horn sound.**
- When it spots you it also **sends down a capsule that shoots out aliens** (see below).

- **(Patrick, 2026-11-27, after playing.)** Tripods **attack the scout Jaegers too**, and they **roam and
  search around the map** instead of always going after him. The scanner light **does not swing back and
  forth all the time**: it points ahead, and only sometimes turns to look around.

### Three types (more in the future)
1. **Attacker tripod** (the normal one). Shoots lasers at your mech. Same height as your Jaeger.
2. **Harvester** (campaign missions only). Harvests **survivors from camps and animals**,
   because the aliens are trying to destroy all life forms. A captured survivor
   **cannot be saved**, so the job is to stop it before it gets there. You are safe
   from capture inside your Jaeger. It fights back by **trying to step on you with its legs**.
3. **Uber Pod** (the war machine). **Laser mini guns and big lasers**, stacked on a
   **taller head**, with **longer legs**. **Advanced scanners**: detects you from farther
   away, and the moment it detects you it targets you and heads straight there.
   Normal weapons do **no damage**: they only leave a **red hot mark that the tripod
   cools down**. Only the special Jaeger weapons hurt it: **Energy Swords and Laser Blasters**.

4. **Emperor Pod** (added by Patrick 2026-11-27, after playing). **Very tall: taller than
   every other tripod.** It is **basically an Uber Pod and a Harvester combined.**
   **(Claude's calls:** twice the height of an Attacker, gold armor and a crown; it has the
   Uber Pod's lasers and immunity, harvests camps and animals while it hunts, and stomps a
   Jaeger that gets under its legs; it does not grab a pilot on foot; campaign mission 8,
   rare in Free Play, Y summons one in Free Smash. Patrick said it was too hard, so the same day its health
   went from 3800 to 2200, its lasers and stomp were weakened, and normal weapons now do a quarter
   damage to it (the Uber Pod is still fully immune).)

### Little black aliens
- Come out of the capsule. **Don't make them too scary.**
- They **climb up your Jaeger** and **drain your armor by throwing off pieces.**
- To get them off you **get out of your Jaeger and shoot them with your gun.**
  Your gun is very effective against them.
- When shot they **fall off and go splat on the ground.**

## The world

- A **huge map**: a **destroyed city next to a giant hill**, with lots of varied terrain.
- **Beaches**, and a **big storm off the coast** you can see in the distance.
- A **crater with the head of a destroyed tripod** in it. Get too close and **monsters come out**.
- "Use your imagination" for the rest. **(Claude's call:** a forest and a river.)
- Kaiju and tripods spawn **all over the map**.

### Survivor camps
- You can get out of the Jaeger and **collect resources** at small survivor camps.
- Resources are **random and different every visit**: **scrap metal and energy to
  repair armor**, and sometimes **new parts, missiles, food, anything**.
- Camps are a bad place to survive: **tripods can step on a camp, and then its
  resources are gone.**
- You can **save survivors**: carry them **to a bunker in your Jaeger**, or
  **call in vehicles** to take them.

### Bunkers
- Underground, with a bunch of survivors inside trying to survive.
- You can **protect** them.

## Modes

- **Campaign** with a bunch of missions. (Mission list: **Claude's call**, to be proposed.)
- **Free play**: kaiju and tripods randomly spawn around the huge map, with
  survivor camps and bunkers.
- The original city game stays as its own mode.

- **Spawn the bad guys on command** (Patrick, 2026-11-27). **(Claude's calls:** B key or the SPAWN
  button on iPad opens a menu of kaiju sizes and every tripod type; up to 8 enemies at once; not in
  Campaign or the classic Mission.) Code: `src/ui/spawnMenu.js`.

- **Bad guys spawn farther away** so you can hunt them down (Patrick, 2026-11-27). On the huge map
  kaiju come up 800 to 1400 away and tripods 650 to 1100 away; far ones are pinned to the radar rim.
- **Scout Jaegers** (Patrick, 2026-11-27): other Jaegers walking around trying to destroy the bad guys.
  **(Claude's calls:** 3 in Free Play, 2 in the other non-story modes, none in Campaign; small, colored,
  light lasers that can hurt every tripod type; they can be knocked out and a new one drops in after
  about 50 seconds.) Code: `src/entities/scouts.js`.

## The intro (instead of a loading screen)

1. You are looking at the Earth.
2. A ship hits a space station.
3. The Jaeger ejects right before the hit and heads down to the planet.
4. It is fighting a kaiju.
5. **Lightning strikes the ground 20 times** and then a tripod rises.
6. The game starts.

## Campaign part 2: the Boss Pods

Patrick, 2026-11-27, after finishing the campaign: **"new missions with new tripods like boss pods,
and the first mission shows mechs destroying tripods until the boss pods come, and five more new
tripods."** He did not say what the new tripods are, so every one below is **Claude's call** and
Patrick can rename or change any of them.

- **Sprinter Pod**: small, very fast, weak.
- **Shield Pod**: a blue bubble soaks up shots, pops, and grows back after 5 quiet seconds.
- **Mortar Pod**: stays far away and lobs slow fire bombs in a high arc.
- **Ghost Pod**: almost invisible and off the radar until it attacks; you find it by its scanner light.
- **Splitter Pod**: when destroyed, two Sprinter Pods climb out of the wreck.
- **Boss Pod: Storm King**: calls lightning down on you, with a blue warning ring first.
- **Boss Pod: Overlord**: the biggest; shield, stomp, big laser, and it calls Sprinter Pods.
- Patrick then asked for a boss pod "for each new pod": **Boss Sprinter, Boss Shield, Boss Mortar** (three
  bombs at once), **Boss Ghost, Boss Splitter** (splits into two Splitters, which split into Sprinters).
  Each one rises at the end of its pod's mission (10 to 14). Storm King and Overlord were kept as well.
- Missions 9 to 15: Scout Squadron (scouts destroy tripods until the Boss Pod comes), Catch the
  Sprinters, Break the Shield, Fire From the Sky, Ghost Hunt, Double Trouble, The Overlord.

### The ending, and wrecks (Patrick, 2026-11-27)

- **When tripods fall, they stay.** (Claude's call: the newest 14 wrecks stay; older ones are cleared.)
- **At the end of the last mission a laser gets shot at the enemy planet and destroys it, but then it
  shows hundreds of ships coming. And then part three begins.** Built as `src/scenes/outro.js`, about
  28 seconds: the Earth Cannon charges, fires, the planet blows apart, 420 ships fly past, and a
  "PART 3 BEGINS" card. Part 3 itself is not designed yet: that is Patrick's to describe.

## Part 3: The Fleet

Patrick, 2026-11-27, in his words: **"All the tripods used to be asleep but now they are awake, so the
ships are in orbit and are entering the atmosphere and are sending more and more ships. But it took years
for the ships to get to Earth, so humans are now a type three race, so more weapons. Now all weapons are
from the future, so all weapons can hurt tripods."** Plus (as best we could read it) more campaign.

Built the same day. **Claude's calls:**
- **Every weapon hurts every tripod** in Part 3 missions and in all the non-story modes. The Uber Pod's
  immunity still holds in the Part 1 and 2 story missions, where it is the point of the mission.
- **Three future weapons** in the hangar: Nova Cannon, Pulse Rifle, Storm Launcher.
- **Alien Dropships** come down out of orbit, hover, and drop tripods that are **already awake** (no
  lightning, no climbing out). Weak spot: the glowing core underneath. **The Mothership** is the big one.
- The sky in Part 3 is full of orange lights: the fleet in orbit.
- Patrick, later the same day: "I want the ships to come down, drop the tripods, then leave, and I want to
  see all the ships from Earth and the destroyed planet. And new tripods." Dropships now leave after their
  last drop (the Mothership stays: Claude's call, it is the boss). The Part 3 and Free Play sky shows the
  fleet as ship shapes and lights, and the broken enemy planet. Five new tripods, all Claude's calls:
  **Titan Pod** (huge, armored, stomps), **Sniper Pod** (sees far, one strong fast shot), **Repair Pod**
  (fixes other tripods), **Flame Pod** (runs up and breathes fire), **Thunder Pod** (calls lightning).
- Missions 16 to 19: Years Later, They Are All Awake, More and More Ships, The Mothership.
- Code: `src/entities/ship.js`, `WEAPONS` in `src/config.js`, `src/campaign.js`.

## Part 4: The War

Patrick, 2026-11-27, in his words: "The people link with the kaiju to make friends and save their home. But
ten new tripods, and now it's a war, so more campaign, more tripods spawn faster. Humans made their own
tripods, looks very different. And one of the missions has us sneak into the tripods' base under the earth
in its core. Could you make, when they sneak in, a funny animation?"

Built the same day. **Claude's calls:**
- **Linked kaiju**: a friendly kaiju with a blue halo (green on the radar). It only attacks alien machines, it
  cannot hurt the Jaeger, and the Jaeger cannot hurt it.
- **Guardian Walker**: the human-made tripod. White and yellow, square cabin with a windshield, antennas, a
  flag, blue lights. It fights alien tripods and wild kaiju.
- **Ten new tripods**: Tank, Gatling, Blink (teleports), Boom (runs up and explodes), Magnet (pulls you in),
  Leech (steals armor to repair itself), Commander (calls Attackers), Acid (lobs green blobs), Shadow
  (invisible sniper), Colossus (the biggest walker).
- **War pace**: in Free Play enemies arrive about every 24 to 42 seconds instead of 40 to 70, with up to 5 at once.
- **The funny sneak-in** (`src/scenes/sneak.js`): the Jaeger tiptoes past a guard tripod in a terrible tripod
  costume, says BEEP BOOP, the costume falls off with a clang, the guard is asleep, the Jaeger runs.
- **The Core**: the crater becomes a cave with the Core Reactor in it. Destroy it, then run back out in 80 seconds.
- **The ending of part 4** (Patrick): "Could the end of the last mission be a message from the aliens, and it
  says: we're still alive, our base is on another planet with a shield, we're coming." Built as
  `src/scenes/alienMessage.js`: the four lines type out in green over their shielded planet, and a new
  fleet lifts off.
- Missions 20 to 24: The Link, Our Own Walkers, All-Out War, Into the Core, The Colossus.

## Part 5: The Alien Planet

Patrick, 2026-11-27, in his words: "In part five the Venture Stars deliver hundreds of mechs like Titans,
Rangers and the walking Guardians, hundreds, and they are all on the planet. Then we plant a bomb and the
planet goes boom."

Built the same day. **Claude's calls:**
- **The Venture Stars** opening (`src/scenes/venture.js`): three white carrier ships arrive over the shielded
  planet, open their bays, and hundreds of mechs drop.
- **The alien planet**: the huge map with a purple sky, a green shield grid overhead, two moons, alien spires,
  and the Venture Stars in the sky.
- **The army**: up to 300 mechs in ranks behind you (Titans blue, Rangers silver, Guardian Walkers yellow).
  They are scenery. The mechs that fight are your allies: Titan, Ranger and Scout Jaegers plus Guardian Walkers.
- Missions 25 to 27: The Venture Stars (destroy 3 Shield Generators), Hold the Landing Zone, Plant the Bomb
  (carry it to the red beam, hold 6 seconds, run to the blue beam in 90 seconds).
- **The ending**: the bomb counts down and the planet goes boom ("THE PLANET WENT BOOM. BUT THE WAR IS NOT
  OVER... PART 6 IS COMING").
- **Patrick's plan for the whole story (2026-11-27): "At part ten is when the war ends, but a lot more
  stuff before part ten."** Parts 6 to 10 are not designed yet. Do not end the war before part 10.

## Part 6: The Corrupted Earth

Patrick, 2026-11-27, in his words: "After that I don't want the war to end. Some baby tripods, then they make
more tripods, and when the humans get back they see Earth was corrupted."

Built the same day. **Claude's calls:**
- The Part 5 ending now shows a few tiny pods escaping the explosion ("BUT SOME BABY TRIPODS ESCAPED...").
- **Baby Tripod**: tiny, pink, quick and weak. Left alone for 45 seconds it **grows up** into an Attacker.
- **Factory Pod**: a slow walking factory that keeps building Baby Tripods (how "they make more tripods").
- **The return** (`src/scenes/corrupted.js`): a Venture Star comes home, the camera comes around, and the Earth
  is covered in purple veins and glowing green nests.
- **The corrupted Earth**: green haze, purple growths with glowing bulbs, hive towers on the horizon.
- **Corruption Hearts**: glowing purple balls that feed the growths.
- Missions 28 to 30: Home?, The Factory Pods, Hearts of the Corruption. The war is NOT over at the end.

## Part 7: The New Dimension

Patrick, 2026-11-27, in his words: "This time the tripods got an advantage. They learn how to make ultra pods
that have the power of all of the tripods combined and is as tall as five mechs, and are trying to make a new
dimension with planets, and the mechs are trying to stop them."

Built the same day. **Claude's calls:**
- **ULTRA POD**: size 5 (five times an Attacker, which is Jaeger height). It has a shield, laser mini guns, a
  big laser, fire bombs, lightning, a magnet, a stomp, and it calls Attackers. 5200 health. Any weapon hurts it.
- **The rift**: a purple tear in the sky with five new planets inside. It grows as the dimension opens.
- **Gate Pylons** (blue) feed the rift; **the Dimension Gate** is a giant glowing ball with planets spinning
  inside, and cannot be hurt until its pylons are destroyed.
- Missions 31 to 33: The Ultra Pod, The Pylons (the only mission you can lose on a timer: about 5 minutes),
  Stop the New Dimension. It ends with one Ultra Pod escaping through the Gate. The war is not over.

## Parts 8 and 9: The Colliding Realities, and Part 10: The End of the War

Patrick, 2026-11-27, in his words: "Part 8, the colliding realities. The rift is not stable. More are here. And
part 9 and part 8 are in the same part. New campaign: the end of the war. The mega mech vs ultra pods. Mega mech
is as tall as an ultra pod."

Built the same day. **Claude's calls:**
- **Parts 8 and 9 are one block** of missions (34 to 36): three, four, then five unstable rifts that flicker,
  purple lightning near you, **Glitch Pods** from another reality (colors keep changing, they teleport), kaiju
  from another reality, two Ultra Pods at once, and three Rift Anchors to destroy.
- **The Mega Mech** (missions 37 and 38): your own Jaeger at 5 times the size, which is Ultra Pod height. Seven
  times the armor, five times the damage, faster, and its feet flatten ordinary tripods.
- **ULTRA POD PRIME**: the final boss, 7500 health.
- **The last ending**: the corruption fades off the Earth and the card says THE WAR IS OVER.

## Story Chapter 2: The Tri Legion

Patrick, 2026-11-27, in his words: "Now a new threat. Now is chapter 2. The tripods team up with the new
threat." "A new alien, and in this chapter the moon wakes up." "The Tri Legion. They make tripods and have star
destroyers."

Built the same day. **Claude's calls:**
- **The Tri Legion** look: black, red and gold, with a three-pointed crest. Legion Trooper (shielded, four
  lasers), Legion Forge (builds any kind of tripod), LEGION GENERAL (boss).
- **Star Destroyers** are our own design, not copied from anything: three long prongs around a burning core.
  They hover, fire a big beam with a red warning ring, and drop Troopers.
- **The Moon** is alive. In the opening a Star Destroyer fires on it, it cracks, and a giant yellow eye opens.
  In the sky its eye opens a little more each mission.
  **Patrick, asked directly: the Moon is an ENEMY.** In mission 41 it fires Moon Beams at YOU, with an orange
  warning ring first. (The first build wrongly had it helping; that was Claude's guess and was changed.)
- Missions 39 to 41: The Tri Legion, Star Destroyer, The Moon Wakes Up. It ends "To be continued".

## Build order

1. **(Built 2026-11-27.) Attacker tripod in the current city** (lightning arrival, legs-first rise, scanner,
   horn, lasers, hiding, capsule aliens, tripods vs kaiju). New INVASION mode.
2. The huge new map with free play. **(Built 2026-11-27: `src/world/wasteland.js`, FREE PLAY mode.)**
3. Survivor camps, resources, bunkers, carrying survivors. **(Built 2026-11-27: `src/entities/camps.js`. Claude's calls: R repairs with 1 scrap + 1 energy; survivors board when the Jaeger stands by a camp; 4 calls a truck; people at a stomped camp run away unhurt.)**
4. Harvester, Uber Pod, Laser Blaster weapon, campaign missions. **(Built 2026-11-27. Mission list is Claude's call, in `src/campaign.js`: First Contact, Supply Run, Rescue, The Harvester, Hold the Bunker, Monsters of the Crater, The Uber Pod.)**
   Mission 8, The Emperor Pod, added the same day.
5. The new space intro. **(Built 2026-11-27: `src/scenes/invasionIntro.js`, about 47 seconds, shown on the first chapter 2 launch each visit.)**

## Story chapter 2, part 2: The Truce (2026-11-28)

Patrick's words: "More campaign. This time moon loiter kaiju have been hurting the tripods so we team up with them to destroy the Tri Legion. Kaiju are corrupted so they are stronger." Asked who "them" is, he picked: **the tripods**.

- Tripods fight on our side in missions 42 to 44 (`allies: [...]` on a mission, `spawnAllyPod`, blue lights, green on radar).
- Moon Kaiju (`corrupt: true` on a Kaiju) and the Tri Legion are the enemies; they leave each other alone.
- **How much stronger a Moon Kaiju is belongs to Patrick**: `src/patrick.js` ("Patrick's Numbers"). All 1 until he changes them. Mom asked (same day) that he does some of the coding himself, so new features should leave him a piece there.
- Claude's calls: the three missions, the Legion Warlord boss, a Forge building only Troopers during the truce.
- Mission 45, Shoot the Moon (Patrick, 2026-11-28: "the tripods shoot all their lasers at the Moon and destroy it"). The tripods charge, fire together, the Moon breaks into pieces and the Moon Kaiju fall. His to set in `src/patrick.js` (`MOON_SHOT`): how many tripods, charge seconds, laser colour, Moon pieces. The charging and the Moon Beams/Kaiju during it are Claude's calls.
- End of mission 45 (Patrick, 2026-11-28: "make the sky show all of the planets. At the end the planets wake up, and the Earth"). After the Moon breaks, seven planets grow into the sky and each opens an eye; then the ground shakes and the Earth wakes up. Eye colour is his (`MOON_SHOT.planetEyeColor`). How the Earth "wakes" (shaking, green rings, the words) is Claude's call: there is no picture of the Earth with an eye.

## Story chapter 3: The Hungry Planets (2026-11-28)

Patrick's words: "Make the planets get closer to eat the Earth in the new campaign." "For the gas giants a hand comes and grabs it then destroys it and some moons hit the Earth. For the rocky planets they get destroyed by a nuke and planet titans come."

- Mission 46, The Rocky Planets: Mercury, Venus, Mars each come close (mouth opens), get nuked, and a Planet Titan (a Kaiju with `titan`) climbs out.
- Mission 47, The Gas Giants: Jupiter, Saturn, Uranus, Neptune each come close, a giant hand grabs and crushes it, then its moons fall (rings on the ground, dodge).
- His to set in `src/patrick.js`: `PLANET_TITAN` (all 1 for now), `HUNGRY.moonsPerGiant`, `HUNGRY.handColor`.
- Claude's calls: the order and timing, the nuke launching by itself on a countdown, the hand being a mystery ("whose hand was that?").

## Story chapter 4: The Galaxy Wakes Up (2026-11-28)

Patrick's words: "More campaign. This time the galaxy wakes up and everything in it. Last mission the black hole comes and everyone leaves Earth, then arrive at Pandora when they find they can't stop the black hole."

- Mission 48, The Galaxy Wakes Up: every star opens an eye, the spiral galaxy opens one too; comets fall (rings) and Star Kaiju (`star` on a Kaiju) drop in.
- Mission 49, The Black Hole: it grows in the sky; tripod lasers fail, the nuke fails, "everyone to the ships" (walk to the blue light), leave Earth, arrive at Pandora.
- Pandora is an ORIGINAL planet (teal air, two suns, a ringed purple giant, crystal trees), not a copy of any film's world. Known gap: the city buildings are still standing there after the arrival.
- His to set in `src/patrick.js` (`GALAXY`): number of stars, star colour, number of Star Kaiju, black hole ring colour, Pandora's air colour.
- Claude's calls: Star Kaiju, comets, trying lasers then a nuke, what Pandora looks like.
- Arrival changed same day (Patrick: "Make the arrival ISV Venture Stars used to stop the tripods will get the people to Pandora"): mission 49 now ends with a scene (`VentureScene` mode `pandora`, `ending: 'pandora'`): the three Venture Stars leave, the Earth is pulled into the black hole, they arrive at Pandora. The in-game sky swap is no longer used, which also removes the "Earth buildings on Pandora" gap. He picked yellow for the stars and the black hole's ring.

## Story chapter 5: Pandora (2026-11-28)

Patrick's words: "Rest of the campaign is on Pandora. Make space buildings. Ask questions as needed." "Not too many buildings." "A whole new map and structures." "A blue lake. Make sure humans have space helmets because Pandora has toxic air. Aliens don't need helmets."

- **The Kree-Lin** are Patrick's own invention. He first asked for the Na'vi from the Avatar films; those cannot be copied, so he named his own people (the Kree-Lin) and picked their colour (blue). They "have tamed Pandora's titans". Keep them original: do not make them look like any film's characters.
- **The map** is `src/world/pandora.js` (class `Pandora`, world kind `pandora`, used by any mission with `pandora: true`): no Earth city at all, the blue lake (his), and Claude's calls: Crystal Mountain, the crystal forest, glow-cap plants, a crystal arch, and the Kree-Lin village (huts, totem, titan pen, banners).
- **The space base** is small on purpose: a landing pad with a shuttle, 2 glass domes, 1 radio tower, 1 row of solar panels, with little colonists in bubble helmets. Buildings are scenery: you walk through them and nothing damages them.
- **Helmets**: the pilot on foot gets a glass helmet and air tanks on Pandora missions; Kree-Lin riders have none (two crystal horns).
- Missions 50 to 52: A New Home (walk to three blue lights to build), The Kree-Lin (defend the base), The Titan Tamers (the Chief).
- His to set in `src/patrick.js`: `KREE_LIN`, `SPACE_BASE`, `PANDORA_MAP` (lake colour and size, number of huts).

## Story chapter 6: The Black Hole Comes Back (2026-11-28)

Patrick's words: "The black hole comes closer each mission. At mission 2 it gets revealed, so Kree-Lin team up to search for a new home." "[Hundun] is their new home at the last mission." (He named the planet Hundun.)

- Missions 53 to 56, all on the Pandora map: Something Is Wrong (scared wild titans, no black hole visible yet), The Black Hole Returns (revealed; the Kree-Lin team up), The Star Stones (`hole: 2`), Leaving Pandora (`hole: 4`, `ending: 'search'`).
- A mission's `hole` number puts the black hole in Pandora's sky at that size (`showBlackHole`); it also grows during the last mission.
- Kree-Lin friends: `spawnKreeFriend` (a friendly Kaiju with a rider and a blue halo). Friendly kaiju now fight enemy kaiju as well as alien machines.
- The ending scene is `VentureScene` mode `search`: Pandora falls into the black hole, the Venture Stars arrive at Hundun.
- His to set in `src/patrick.js`: `BLACK_HOLE` (growth, number of Kree-Lin friends, Void Kaiju colour) and `HUNDUN` (colour, stripes, moons).
- Claude's calls: the scared titans, Void Kaiju, the star stones, the four missions, how Hundun looks.

## Story chapter 7: Hundun (2026-11-28), 15 missions

Patrick's words: "More campaign for Hundun. Humans took one year to make anti black hole ring. Humans made antimatter to shoot the black hole." "Make 15 missions." "Ending: black hole goes supernova."

- Missions 57 to 71, on the Hundun map: world kind `hundun`, which is the Pandora map-maker (`src/world/pandora.js`) with `setPandoraTheme('hundun')`: turned right round, different hills, green and gold, a golden lake, one sun and Hundun's moons.
- The year: land and build New Hope Town (57), wild beasts (58), find ring metal (59), the ring goes up in four quarters (60, 61, 63, 64) with the black hole revealed in between (62), the Antimatter Lab (65), carrying antimatter (66, 68), a Void storm (67), the Void Titan (69), charging (70), firing (71). The black hole (`hole:`) is bigger every mission from 63 on.
- The missions are made by a few makers at the top of the mission list in `src/campaign.js`: `hRing`, `hHunt`, `hWalk`, `hCarry`, `hPercent`, with `hCommon` and `hWave` shared.
- The ring: `buildRing(progress)`, `ringCharge`, `ringFire`; the ending: `blackHoleGone` makes the supernova.
- His to set in `src/patrick.js`: `HUNDUN_MAP` (sky, grass, lake colours) and `ANTI_RING` (ring colour, beam colour, charge seconds).
- Claude's calls: all 15 missions and their order, wild beasts, the lab, the Void Titan, how Hundun's land looks. (Real black holes do not go supernova; in this game the antimatter makes it happen.)
- Same day, Patrick: "It's in the sand, so sand worms." Hundun's ground is sand now (`HUNDUN_MAP.sandColor`), and its own monster is the **sand worm**: a Kaiju with `worm: true`, whose usual body is hidden behind a segmented worm with a round toothed mouth. It replaces the "wild beasts" in missions 57 to 62. His numbers: `SAND_WORM` in `src/patrick.js` (all 1 for now). Keep the worm our own design.
- The end of mission 71, added the same day. Patrick: "At the end of the campaign the person with the hand comes to eat" Hundun (he first wrote "the earth", then corrected it), "but earth does come back at the end: the black hole core makes a new earth." So after the supernova: `newEarth()` grows a blue and green world where the black hole was, then `giantComes()` raises a giant head and hand (the owner of the hand from mission 47) over the horizon with its mouth opening. It is a cliffhanger: nobody fights the giant yet. Its name, eye colour and teeth are his in `src/patrick.js` (`GIANT`); the name is still the placeholder "THE GIANT". How it looks is Claude's call.

## Chapter 8: Reality's Calling, Part 1 (missions 72 to 81, built 2026-12-05)

Patrick's words: "A desperate call to other realities to help defeat the titan, so titanfall and capital ships with other ships will transport the other realities." Who comes: "custom mechs and smaller mechs." Unkhon's monsters: "wait and see" (a surprise, so Claude made the Gulpers, which Unkhon spits out of his mouth). The chapter is 9 parts of 10 missions; Unkhon is beaten at the end of part 9. Part 1 ends with "the Godzilla realities sneak in": Patrick's own giant star lizard, STARZILLA, a troublemaker with a "catonic breath" (built as Cosmic Breath, a stream of starlight). Starzilla is a generic glowing kaiju, not a copy of any film monster.
- Map: Hundun, with Unkhon's head and hand and the new Earth always in the sky (`unkhonSky()`).
- Reality mechs: `Scouts.deploy(..., reality)` builds each one from random parts and colours; `smallMechs` of them are small and fast; they drop out of the sky (titanfall).
- Capital ships come through a portal (`openPortal()`, `capitalShips()`), and later fire at Unkhon (`shipsFire()`).
- Missions: The Desperate Call, Is Anyone Out There?, Titanfall, Small But Mighty, The Portal Opens, Unload the Ships, Unkhon's Fist, Gulper Storm, Ships Open Fire, Starzilla Sneaks In. Their order is Claude's call.
- Starzilla health 9999 (Patrick: "most of the time he is unstoppable"): over 10 means unstoppable, so mission 81 is won by surviving 60 seconds until the portal pulls him back.
- Patrick's numbers: `REALITY` and `STARZILLA` in `src/patrick.js`. `spawnUnkhon()` (Unkhon comes down to fight) is ready for part 9 but not used yet.
- Tested by running every new mission to its win in a desktop browser (time sped up, enemies knocked out by script). Not yet played by hand at full speed or on the iPad.

## Reality's Calling, Part 2: King Storm (missions 82 to 91, built 2026-12-05)

Patrick: "make 10 more missions with the three head dragon." It works for Unkhon; "all lightning"; "at mission five Starzilla mixes with the dragon and comes to make God Dragon"; "at the start of the chapter we don't even know Starzilla is there, only a destroyed mech with a claw mark"; the end: "his head gets ripped off" and "Starzilla gets frozen in ice". The dragon is an original three-headed winged kaiju (`buildKaiju(type, { heads: 3 })`), not a copy of any film monster.
- Missions: The Claw Mark, Storm Clouds, Three Heads, Dragon Weather, The God Dragon, Ships Down, More Realities Answer, Lightning and Fists, Tractor Beams, Rip!. Order and the in-between missions are Claude's call.
- New: `addWreckedMech()`, `dragonBolt()` (blue rings), `spawnDragon(god)`, `flyAway()`, `ripHead()` (a tractor beam pulls one head up into a capital ship, cartoon style), `freezeStarzilla()` (a frozen statue in an ice block).
- Patrick's numbers: `DRAGON` in `src/patrick.js` (Patrick named the dragon KING STORM).
- Tested the same way as part 1 (script, sped up). Not hand-played yet.
- Trophy (Patrick: "Make the head on every map next to spawn"): winning mission 91 sets `kbs.trophy.dragonHead` in localStorage; after that `placeDragonHead()` puts the ripped-off God Dragon head (open mouth, gold horns) 150 units from where you start, on every map and mode.
- Before that (Patrick: "mech head on every map before you beat 91, it gets here at 81"): once mission 81 is won (campaign progress 81+), `placeMechHead()` puts the clawed reality mech's smashed head by your spawn on every map; winning 91 swaps it for the dragon head.
- Starzilla's own look (Patrick: "custom, not normal", health 3): `starzillaLook()` makes him dark cosmic blue with little white stars, and jagged crystal plates (`STARZILLA.plateColor`) on his back and tail that glow brighter just before his breath. Health back to 3, so mission 81 is a normal boss fight again.

### King Storm grows heads (2026-12-05)
- Patrick: "King Storm starts with one head, then it grows three" and "it grows the head when we strike it with lightning". In mission 84 (Three Heads) King Storm lands with one head. When the player's LIGHTNING hits it, two more heads grow out over 2.5 seconds, and only then do they shoot lightning. Later missions spawn it already grown.
- The player's LIGHTNING power (Patrick picked "a button"): key 5, or tap the Lightning tile (iPad). A bolt falls on the aim point and hurts every enemy kaiju within `LIGHTNING.size`. Numbers in `LIGHTNING` in `src/patrick.js` (cooldown 12, damage 300, size 70). Works in every mode.
- Pictures: `docs/pictures/king-storm-one-head.jpg`, `docs/pictures/king-storm-three-heads.jpg`.

### Starzilla and King Storm pick their targets (2026-12-05)
- Patrick: "They should fire at each other. Fire at the closest mech." Starzilla and King Storm (and the God Dragon) are `picky`: every second they pick the closest of the player's Jaeger, any reality mech, or each other (`isRival` in `src/entities/kaiju.js`). Their breath and claws hurt reality mechs and each other. In mission 86 they fight each other until they mix.

### No mixing: King Storm takes Starzilla's DNA, and the ice mech (2026-12-05)
- Patrick: "They don't mix. King Storm gets Starzilla's DNA." Mission 86: they fight for 22 s, then King Storm bites Starzilla and a gold stream (his DNA) flows into King Storm for 5 s (`takeDNA` in game.js). King Storm becomes the God Dragon; Starzilla, weak, runs off into the storm.
- Patrick: "At the end Starzilla gets frozen in ice. It's a cut scene: Starzilla gets grabbed by an ice mech, and then he turns to ice." Mission 91: 3 s after the God Dragon falls, a 12-second cut scene (`startIceScene` / `updateIceScene`): the camera stops following you, everybody else steps out of the shot, Starzilla walks back in, an ice mech drops from the sky, walks up, grabs him, ice spreads over him, and he becomes the frozen statue. Then the trophy unlocks.
- Patrick: "All ice, no other colours." The freeze now turns every material on Starzilla (plates and star specks too) to ice, and the statue is all ice.

### Ideas for Part 3 (from Patrick, not built yet)
- "In mission 96 they find that Starzilla is still alive" (inside the ice).

## Reality's Calling, Part 3: Back to Earth (started 2026-12-05)
- Patrick: "They return to Earth." Mission 92 "Back to Earth" is built: Earth map (wasteland), reality mechs come along, 5 kaiju at the landing zone; the frozen Starzilla is in the cargo hold. Missions 99-116 are built (surprise missions). Patrick's idea for mission 96: they find out Starzilla is still alive in the ice.
- Mission 93 "Make Unkhon Mad" (Patrick: "We piss off Unkhon so he's gone for now"): Unkhon's head appears in Earth's sky; beat 4 Gulpers, each one makes him madder (25% steps), then he sinks away. Gone, for now.
- Patrick: Unkhon "hid in a different galaxy" (mission 93 text says so).
- Mission 94 "Alien Spider" (Patrick: "a giant alien spider attacks when it rises from the desert"): spawnSpider in game.js, a fast stalker kaiju with its body hidden and a spider built on top; sand pours off it as it rises. Numbers in SPIDER in src/patrick.js (legs, eyes, colours, size, health).
- Patrick: the spider rose from the desert "to find Starzilla".
- Patrick set the spider's stats to 2225 ("for all the stats"). Game clamps: size max 3, speed max 3, damage max 5; health over 10 = UNSTOPPABLE (takes no damage), so mission 94 becomes "survive 65 s until it digs back into the sand".
- Patrick (2026-12-05): "A new planet forms in the sky." Mission 95 "A New Planet": a cloud of rocks in the sky spins and falls inward while a ball grows into a whole planet (0% to 100%). Kaiju keep coming; protect Earth until it is finished. Patrick's numbers: NEW_PLANET in src/patrick.js (name, color, rockColor, size 0.5-3, seconds 20-180). Picture: docs/pictures/new-planet-forming.jpg.
- Patrick (2026-12-05): "At 96 it's a cut scene, it shows Starzilla opens an eye." Mission 96 "Still Alive?" is one cut scene: the frozen Starzilla in his ice block, the camera creeps up to his face, a crack, then one gold eye with a lizard pupil opens and glows through the ice. Eye colour = STARZILLA.color. Picture: docs/pictures/starzilla-opens-an-eye.jpg.
- Patrick (2026-12-05): "97 Starzilla breaks out, then 19 more missions." Mission 97 "Breakout": the frozen statue shakes and cracks for 5 s, the ice SMASHES, and the real Starzilla is free. Fight him until he runs away (after BREAKOUT.fightSeconds, or when his health drops to BREAKOUT.runAt percent). Patrick wants 19 more missions after 97 (98 to 116); none built yet. Picture: docs/pictures/starzilla-breaks-out.jpg.
- Patrick (2026-12-05): "The mech gets damaged so you stop the neural link for the first time and explore out of the mech", "with a cut scene". Mission 98 "Out of the Mech": cut scene (mech sparking, NEURAL LINK OFF, pilot jumps out), then explore on foot: walk to EXPLORE.spots glowing beams, then climb back in with F. Picture: docs/pictures/out-of-the-mech.jpg.
- Patrick (2026-12-05): "other missions random". So missions 99-116 are surprise missions made up for him (he can change any): 99 Fix the Mech, 100 Starzilla's Footprints, 101 Kaiju Stampede, 102 The Spider Comes Back, 103 Lightning Storm, 104 Rocks From the Sky, 105 Starzilla Found!, 106 Baby Dragon, 107 Secret Lab (on foot), 108 Protect the Lab, 109 Kaiju Army, 110 Spider Thief, 111 Starzilla vs Spider, 112 Friend or Foe? (Starzilla helps you), 113 Big Ones, 114 The Portal Opens, 115 Unkhon Is Back, 116 Final Battle of Part 3 (Starzilla on your side, Unkhon runs away). Built with mission makers p3Hunt / p3Survive / p3Walk / p3Boss at the bottom of src/campaign.js. All 18 played to MISSION COMPLETE in the browser with a test mech that cannot be hurt; the spider missions are very hard with Patrick's 2225 spider (it hits 5x and cannot be hurt).
- Patrick (2026-12-05): "at the end of the campaign it shows a lot of dots connecting stars that have been colonized". The CAMPAIGN COMPLETE screen now draws a star map: it starts at Earth, and one by one stars light up with a line to the closest colonized star. Patrick's numbers: STAR_MAP in src/patrick.js (stars 5-150, dotColor, lineColor). Code: drawStarMap in src/main.js. Picture: docs/pictures/star-map-colonized.jpg.

## Reality's Calling Part 4: SURVIVAL RISING (Patrick, 2026-12-06)
- Patrick: "We upgrade to a type 100 civilization and our mech gets destroyed, so the next part is Survival Rising." "The map is a ring moon with aliens and new mechs. You could make mechs. Crash sites." "At the start it shows you in an escape pod when the capital ship is crashing, and your escape pod crashes on the beach, and you could see your capital ship crashed." "The ship is very far away." "New map: not drop in mech, drop in escape pod." "Unkhon is a planet, he was defeated", shown "at the start of the cut scene". 20 missions (117-136).
- New map: THE RING MOON (Pandora map-maker theme 'ringmoon', src/world/pandora.js): grey-silver ground, the Silver Sea with Crash Beach, Ring Peak, the Alien Hive, the Glass Forest; a giant ring across the sky; the big planet in the sky is UNKHON, dark and cracked (defeated). Patrick's numbers: RING_MOON in src/patrick.js.
- Mission 117 "Crash Landing": cut scene (Unkhon defeated, the capital ship falls on fire and crashes very far away, the escape pod crashes on the beach, you climb out). Your mech was in the ship (m.wrecked: hidden, cannot be boarded). Then survive on foot: RING_MOON.aliens aliens chase and bite you (Aliens 'hunter' mode); shoot them all. Pictures: docs/pictures/unkhon-defeated.jpg, escape-pod-on-the-beach.jpg.
- Missions 118-136 not built. Ideas from Patrick still to use: make new mechs, crash sites, aliens.
- Patrick (2026-12-06): "Still missions, just you don't need to follow them, and the goal is to get off the ring." So: once you reach Part 4, every Part 4 mission (part: 21) is open in any order (missionOpen in src/campaign.js). The big goal of Part 4 is to GET OFF THE RING MOON (the last mission, 136, is the escape); making a new mech is part of that.
- Patrick (2026-12-06): "Where is the capital ship, it should be in the cut scene" / "and landing where you see it explode and stay there". The ship is now 2.5x bigger and has no fog, the camera holds on the crash, a giant fireball goes up, and the wreck stays with its nose in the ground and its tail sticking up high, with a column of fire and smoke over it for the whole mission. Picture: docs/pictures/capital-ship-crash.jpg.

### Part 4 missions 118-136 (built 2026-12-06)
- 118 is Patrick's: "Find who shot the ship" (it was the Hive Cannon). The rest are Claude's surprise picks, as he asked ("rest random").
- 118-133 are on foot. Every on-foot mission spawns `RING_MOON.tripods` evil tripods (Patrick: "evil tripods are searching for you even not in the mech") and `RING_MOON.giants` Giant Searchers.
- Giant Searcher (config `searcher`): Patrick, "some tripods are giant, bigger than a mech... they could step on you". Size from `RING_MOON.giantSize`. Stomps now hurt the pilot on foot too.
- 133 Build Your Mech ("making the mech is far from the first mission"). 134-136 stay locked until it is built (`needsMech`, flag `kbs.p4.mech`).
- 136 Escape the Ring Moon ends Part 4. All 20 tested to MISSION COMPLETE in the browser; not playtested at full speed.
- Patrick: "I want it to be a surprise." Part 4 missions not played yet show ??? in the list (kbs.p4.played); still pickable in any order.

### Part 5 (Patrick, 2026-12-06): 21 missions, 137-157
- "A fleet crashes. The Outcast. Now you are a soldier on the SS Manila." "An Outcast ship crashes into the SS Manila."
- Planet 4547B (his name; "4546B" is another game's planet, so it is his own number): "an Earth-like planet with a lot of lava". Theme `p4547` in pandora.js, sky with one sun, lava pools (`g.placeLava`, `updateLava`) that hurt the pilot.
- "Other survivors: some are dead, others are hurt, others are alive." Mission 137 The Manila Falls: help the hurt survivors (stand next to them for 2 s). Lost crew are only mentioned, never shown.
- "It shows you running in the cut scene": `startManilaScene` ends with you running from the wreck (`pilot.autoRun`).
- Numbers: `PLANET_4547B` in patrick.js. Only 137 built so far. Next: a new navigator you can talk to (Patrick).
- Patrick: "running inside the ship, not outside, and he gets in an escape pod": the cut scene now goes inside a corridor of the SS Manila (built high in the sky, out of sight), Cooper runs to the pod, the pod falls to 4547B.
- The soldier is COOPER (`PLANET_4547B.soldier`). The new navigator is ATLES (`PLANET_4547B.navigator`): press T or tap TALK to ask questions (src/ui/talk.js). Answers use the live game (distance to wreck, nearest lava, current goal).
- Story arc for Part 5 (Patrick): "Cooper goes from a soldier to a pilot." Later missions should give him a mech.
- Patrick: Cooper becomes a pilot "after he finds a hurt mech, he claims it" (a damaged mech on 4547B that he fixes up and takes). Patrick picked "middle": mission 147. Also "and a jump kit": Cooper has a jump kit from the start of Part 5 (jump again in the air for a rocket boost, `jumpKitBoosts`, `jumpKitPower`).
- 138 The Fleet Falls (Patrick: "he sees the rest of the fleet crash and the Outcast ship above him"): the red Outcast ship hangs smoking right above you, `fleetShips` other ships crash around you, then you check 3 crash sites. Later missions use `P5()` + `p5Start(g)` (Manila wreck stays, lava, on foot).
- 139 The Old Pilot's Mech (Patrick: "finds a destroyed mech and two dead survivors ... it was the old pilot, the one who stopped the tripods, defeated the Ultra Pod and piloted the Mega Mech" / "He didn't make it"): your own hangar mech lies smashed; two stone markers with helmets, the old pilot's has a gold star. Gentle hero goodbye, nothing sad shown.
- Patrick: "Part 5 is first person." On Planet 4547B the camera is at Cooper's eyes (updateCamera `fp`), his body hidden; cut scenes still show him.
- 140 The Hero's Helmet (Patrick: "claiming his helmet"): stand at the gold-star marker; sets `kbs.p5.helmet`, and from then on first person shows a gold visor frame (`showVisor`).
- Story (Patrick, 2026-12-06): the old pilot is named PATRICK, and at some point in Part 5 he comes back to life in the LIFEBRIDGE 3000 (his spelling "lifebriget 3000"). Mission not picked yet.

- Mission 141 "The Lifebridge 3000" (Patrick picked 141): find the Lifebridge near the Manila wreck, carry `powerCells` (3) power cells to it, stand by it, and the old pilot Patrick steps out alive. Talk to him to win.
- Missions 142-147 (Patrick: "Random. He gets a signal for the mech."): 142 A Signal! (Atles hears a hurt mech), 143-146 surprise missions on the way (Lava Jump, Crawler Night, The Red Ship Attacks, Clear the Path; made with p5Foot), 147 Claim the Hurt Mech: stand near it to fix it (PLANET_4547B.mechFixSeconds), then press F. Cooper is a pilot now (kbs.p5.mech).
- Patrick's correction: Cooper is on TEAM MANILA, which has always fought THE OUTCAST. The red ship that rams the Manila is an Outcast ship; the fleet that crashes in 138 is Team Manila. From 148 on the Outcast are the enemy.
- Mission 137 cut scene (Patrick): through Cooper's eyes while he runs down the Manila hallway and rides the escape pod down (round window + blinking dashboard). The outside shots of the ships ramming and the SS Manila crashing stay.
- Mission 148 The Outcast Attack (Patrick: the Outcast fight with mechs, ships and the last of the Tri League): red Outcast mechs (src/entities/outcastMech.js, weak spot = cockpit), an Outcast ship dropping the last Tri Legion tripods. Numbers in OUTCAST (src/patrick.js).
- Patrick: Part 5 ENDS at mission 148 (it was planned as 21 missions to 157; he chose to end it). Part 6 starts at mission 149.
- Part 6 GROUND ZERO starts at mission 149 (Patrick): Cooper at the Team Manila base hears an unknown roar, sees a new kaiju, KNIFE HEAD (knife-blade head, 4 claws, tail, 4 eyes, 2 legs; numbers in KNIFE_HEAD), and the wreck of the MARK 3 GIPSY ORION (Patrick's name; our own design: dark blue + silver, spinning Reactor Core chest; GIPSY_ORION). Lore: the Mark 3 sealed the Breach before the last kaiju were killed.
- Patrick's fix: Knife Head's knife is the same color as its skin, points forward, and blends into the head.

## Part 6, mission 150: The Live Event (Patrick, 2026-12-06)
"A portal opens and the Earth was scattered across different realities... KBS Infinite: new stuff, new worlds, that starts with a live event." "We get sucked in and Titan X fights us, and at the end all the friendly aliens go into the Zero Point... and then KBS Infinite."
- A portal tears open over the base and sucks Cooper's mech in (cut scene).
- Inside: purple sky with floating pieces of Earth. TITAN X attacks: Patrick said it is "a mech", so it is an evil giant black mech (reuses OutcastMech code, boss mode) with a glowing X on its chest and glowing horns.
- When Titan X falls, the Zero Point appears (a tiny bright particle holding infinity). The Kree-Lin friends walk into it, it opens, and the screen says KBS INFINITE.
- Patrick's numbers: LIVE_EVENT in src/patrick.js. Picture: docs/pictures/titan-x.jpg

## KBS Infinite, World 1: mission 151 "The Giant Wall" (Patrick, 2026-12-06)
"Very great graphics, and a giant wall that keeps the kaiju out. But in the cut scene it shows Knife Head break the wall."
- First KBS Infinite world uses the detailed city map (shadows, sunset sky, lit windows) via the mission flag `infinite: true`.
- A giant wall of concrete blocks with lit tops and searchlight towers runs across the north edge. It is solid: you can only pass through the hole.
- Cut scene: BOOM... BOOM..., then Knife Head charges and the wall blocks fly apart. Then more kaiju come through the hole; stop them all to win.
- Patrick's numbers: INFINITE_WALL in src/patrick.js. Picture: docs/pictures/knife-head-breaks-the-wall.jpg
- Mission 151 ending (Patrick: "Knife Head is going to kill Cooper by making the mech fall and the knife goes right through the head"): Knife Head cannot be beaten (its health stops at 40%). After the other kaiju are stopped, the cut scene: Knife Head knocks the mech onto its back by the hole, leans over and strikes the cockpit, the screen goes to static ("SIGNAL LOST"), Atles calls for Cooper, and Knife Head walks back out through the wall. Kept gentle: no blood, only sparks and static. End screen says "COOPER...". Picture: docs/pictures/knife-head-vs-cooper.jpg
- Next (Patrick): play as Hardin Walker, a soldier who becomes a pilot. 20 missions (152-171); the first 5 are training.

## Hardin Walker arc (Patrick, 2026-12-06): missions 152-171, first 5 are training
Patrick's training list: 1 neural link, 2 "wall tuning" (asking what it means), 3 weapons, 4 movement, 5 battling kaiju.
- 152 "Training 1: The Neural Link": a NEURAL LINK bar. Stay calm (touch nothing) until it fills to 100%, then it fades as you move; walk through blue sync rings to refill it. If it hits 0 the mech freezes for a few seconds. Numbers: HARDIN in src/patrick.js. Picture: docs/pictures/neural-link-training.jpg
- KBS Infinite missions (`infinite: true`) now start on the ground (no drop) and skip the old "Touchdown" line.
- Patrick, later: "He rips the head off." After the knife strike, Knife Head rears up and rips the mech's head off and throws it; it flies (with a closer camera) and lands, sparks at the neck, then SIGNAL LOST. Picture: docs/pictures/knife-head-rips-the-head-off.jpg
- Patrick: "And training is a sim." Training missions (`sim: true`) call g.simLook(): everything but your mech becomes dark hologram with glowing blue lines, plus scanlines and a SIMULATION label.
- 153 "Training 2: Running on Walls" (Patrick: "wall tuning" = "running on walls"): three red pits between the Giant Wall and a hologram wall. Get next to a wall and move fast (sprint) and the mech runs along the wall. Fall in and the sim puts you back at a run-up spot. Numbers: HARDIN.wallRunHeight / wallRunSpeed. Picture: docs/pictures/wall-run-training.jpg
- 154 "Training 3: Weapons": hologram targets (g.spawnHoloTarget, tripod-shaped so every weapon hits them) pop up close (sword) and far/high (cannon); red bullseye = weak spot. HARDIN.targets.
- 155 "Training 4: Movement": run through glowing gates in order; red barriers on the road push you back unless you jump (Space). A clock shows your time. HARDIN.gates.
- 156 "Training 5: Battling Kaiju": hologram kaiju (g.holoKaiju), one at a time, getting bigger. Win = "HARDIN IS A PILOT!". HARDIN.holoKaiju. Picture: docs/pictures/hologram-kaiju-training.jpg
- Rebuilt (smashed) buildings stay hologram in the sim. Missions 157-171 (rest of the Hardin arc) still to come from Patrick.
- 157 "First Real Fight" (Patrick: "He fights a category 1 kaiju to assist Infinite"): no simulator; a real Category 1 kaiju comes through the hole in the Giant Wall; Hardin starts on the road near the wall. Picture: docs/pictures/hardin-first-real-fight.jpg
- Fix (Patrick: "It won't do Cooper's last battle"): Knife Head cannot be beaten in 151, but it kept attacking during the fight, so the mech went down before the ending. Now Knife Head backs out through the hole after the opening and only comes back for the final scene.

### Mission 158 "The Pelican" (Patrick, 2026-12-06)
Patrick: "rider is on a pelican, he drops and he runs to the escape pod to get away." "Hardin is actually Cooper." "He landed the escape pod on another ship." "A ship as big as a planet to fight Unkhon, he woke up." "Cooper is Hardin so Hardin is dead."
- Cut scene: the Pelican (our own dropship look: army green, glass nose, twin tilting engines, two tail fins) flies at the hole in the Giant Wall. A Category 1 kaiju behind the wall blasts it. Hardin jumps out the back ramp with a parachute; the Pelican crashes.
- On foot: run to the escape pod (cyan beacon) while the kaiju chases YOU (kaiju.chasePilot) and burning Pelican pieces fall (red ring = where one lands).
- The pod blasts off and lands on THE PLANET SHIP, a ship as big as a planet built to fight Unkhon, because Unkhon woke up.
- The scan says HARDIN WALKER... ERROR... REAL NAME: COOPER. No more Hardin: from here on the player is Cooper again.
- Numbers: PELICAN in src/patrick.js (podDistance, kaijuSpeed vs your sprint of 22, fallingPieces, bigShipName, colors).
- PLAN for the end of this part (mission 171), Patrick 2026-12-06: "at the end of the part Cooper gets killed by an energy sword." Keep it gentle like 151 (a flash of light, static, SIGNAL LOST, no blood). Still to ask: who holds the energy sword?
- Patrick, 2026-12-06: the energy sword that beats Cooper at the end of the part is swung by an OUTCAST MECH.

### Mission 159 "Target Practice" (Patrick, 2026-12-06)
"Cooper preps for Knife Head." "Target practice." The Planet Ship floats over the city and gives Cooper a new mech. Hit the targets (every moveEvery-th one slides side to side; the % sign checks that), then smash a crash-test-yellow KNIFE HEAD DUMMY on the big road by the wall. Numbers: PRACTICE in src/patrick.js.

### Missions 160-171 (Patrick, 2026-12-06: "the rest is random", ending with the energy sword)
Built with one recipe, p26() in src/campaign.js (part 27): 160 Back Through the Wall, 161 Outcast Drop, 162 Night Patrol (hold 60 s), 163 Planet Ship Supply Run, 164 Double Trouble, 165 Outcast Ambush, 166 Hold the Hole (75 s), 167 Unkhon's Signal, 168 Category 3, 169 The Outcast Captain, then 170 Knife Head Rematch (Cooper beats Knife Head) and 171 The Energy Sword: after the last two Outcast mechs, THE OUTCAST BLADE switches on a red energy sword and swings; a bright flash, Cooper's mech falls, static, SIGNAL LOST, "To be continued". Gentle, no blood. Numbers: ENERGY_SWORD in src/patrick.js.
- 171: the sword STABS right through Cooper's mech and leaves a glowing hole (Patrick: "I want the blade to go through the mech and leave a hole").
- 171 update (Patrick: "make the last part a cut scene while Cooper is trying to escape, then it shows Cooper dead"): after the swing knocks the mech down, Cooper ejects and runs; the Blade chases and catches him; one flash; Cooper lies still on the road; the sword switches off and the Blade walks away; "COOPER IS GONE". Video: docs/pictures/the-energy-sword.mp4.

### THE FINAL PART: UNKHON'S DEATH, missions 172-179 (Patrick, 2026-12-06)
"Part 7, 8, 9 all together. It's Unkhon's death. The planet ships go to Unkhon and we fight in mech." "Patrick is back to save KBS Infinite" (the old pilot revived in the Lifebridge in 141 is the pilot now).
Built from the Reality's Calling makers (rHunt/rPercent/rWalk on Hundun with Unkhon in the sky) plus fin(): the Planet Ships hang overhead and fire beams. 172 The Planet Ships Launch, 173 Unkhon's Galaxy, 174 Unkhon's Fist, 175 Gulper Storm, 176 Unkhon's Weak Spot, 177 Planet Ships Open Fire, 178 Last of the Gulpers, 179 Unkhon's Death (spawnUnkhon boss; when he falls the ships fire and the sky explodes; end title UNKHON IS DEAD!). Numbers: FINAL in src/patrick.js. Parts 7-9 of the old chapter-8 plan are replaced by this one part.

### The Ultra Mech and Cooper 2.0 (Patrick, 2026-12-06): the chapter 8 finale

- "Back in the ultra mech as big as Unkhon, they destroyed a planet for the ultra mech." New mission 179 "Building the Ultra Mech": an empty dead planet in the sky shrinks as its pieces fly to the Planet Ship; protect the builders for `FINAL.buildSeconds`.
- 180 "Unkhon's Death" is now a `mega: true` mission with a new `megaName` (the Mega Mech code, reused with a new name): Patrick pilots the ULTRA MECH, as big as Unkhon.
- "Cooper 2.0 is here, it's a duplicate of Cooper, and he is the co-pilot." Cooper 2.0 is a copy of Cooper made from his memories. He calls out lines from `FINAL.coPilotLines` every `FINAL.coPilotTalkEvery` seconds, going round the list with `%`.
- "A chapter finale": the end screen says CHAPTER 8 COMPLETE! and the win line ends "END OF CHAPTER 8: REALITY'S CALLING!" Picture: docs/pictures/ultra-mech-vs-unkhon.jpg.

## Chapter 9 (Patrick, 2026-12-06): 10 missions, 181-190

- "A vision. They find that Cooper is on 4547B and the Planet Ships head there." 181 The Vision (Hundun, part 29): walk to Unkhon's crater, Cooper 2.0 has a vision (a screen-wide picture: planet 4547B, a crashed ship, Cooper waving), the Planet Ships fly off. Numbers: CHAPTER9 in src/patrick.js.
- "They find where Cooper is and head there." 182 Planet 4547B: scan glowing spots for Cooper's signal while Outcast mechs drop in. 183 Heading to Cooper: follow the green signal across the lava.
- New mission flag `mechHere: true`: on Planet 4547B but you start in your mech (no on-foot start, not locked behind building a mech).
- 184-190: not decided yet; ask Patrick what happens when they find Cooper.
- "A kaiju mech, bigger than you, that can open its mouth to eat Cooper. At the end a cut scene: Cooper's mech gets ripped open and he can't eject, so he gets eaten, and then you eject to the bunker." "It rips the mech face off." "Cooper says help me and Nova." 184 The Kaiju Mech: Cooper is found alive in his mech, the KAIJU MECH (OutcastMech titan, size 1.8, kaiju head with a jaw, KAIJU_MECH numbers) climbs out; fight it down to 30% (it cannot die here), then the cut scene: it rips the face off Cooper's mech and you SEE Cooper in the open cockpit waving for help (Patrick: "it should show Cooper"), eject jammed, "HELP ME AND NOVA!", the mouth opens, CHOMP and the screen goes dark (no gore), you eject into a bunker. Video docs/pictures/the-kaiju-mech.mp4.
- "Another cut scene where he is in cryo on the Planet Ship." "Patrick and all the other pilots." 185 Cryo: a cut-scene mission in the Planet Ship's Cryo Bay (makeCryoRoom, sleeper): a row of glowing pods, Patrick in the middle pod and a pilot in every other one, a heartbeat light, Cooper 2.0 keeps watch. Numbers: CRYO. Picture docs/pictures/cryo-bay.jpg.
- "They wake up one by one, and they are at the new galaxy." "In a cut scene." 186 Wake Up: a cut scene in the Cryo Bay, pods open one by one (outside first, Patrick last), the back wall slides up like a window, the pilots turn around, and outside is a spiral galaxy made of thousands of dots (makeGalaxy, THREE.Points). Numbers: NEW_GALAXY (name, wakeEvery, armColors, stars). Video docs/pictures/wake-up.mp4.
- "More missions" (Patrick did not name the galaxy, so I made up 187-190): 187 A Brand New World (walk to 4 purple lights on Hundun-style alien ground), 188 Build a Base (protect builders, base = CAMP COOPER), 189 Big Footprints (hunt, ends with teeth scratches: the Kaiju Mech followed them), 190 Kaiju Mech Rematch (finale, killable this time, bite attack with a red ring warning, endTitle CHAPTER 9 COMPLETE!). Helper ng(m, say). Also renamed 4 missions that had the same title as an older one (114 The Portal Opens Again, 164 Two Kaiju, One Hole, 174 Unkhon's Giant Fist, 175 The Last Gulper Storm).

## Chapter 10: Galaxy Zero Part 2 (Patrick, 2026-12-06)

- Patrick named the new galaxy GALAXY ZERO (NEW_GALAXY.name). "A new map, a new threat."
- New map: pandora.js theme `gzero` (mission flag gzero: true): dark purple ground, glowing crystal trees, a violet sea, Galaxy Zero's spiral in the sky. Places: Zero Landing, the Violet Sea, Star Peak, the Dark Ruins, the Glow Woods. Colours in NEW_GALAXY (groundColor, seaColor, skyColor). Picture docs/pictures/galaxy-zero-map.jpg.
- 191 Zero Landing: scout 3 landing spots. The new threat: waiting on Patrick.
- The new threat: "Skull crawlers: a tail with 2 legs and no arms. It stands short. Its mouth opens wide to eat mech pilots. Not all will make it home." Named SKULL STALKERS (Patrick said yes; the first name belongs to a movie monster). Our own design: purple body, bone skull with glowing cyan eyes and crystal spikes, jaw that opens wide, long swaying tail, two legs, no arms. src/entities/skullStalker.js, numbers SKULL_STALKERS.
- 192 Skull Stalkers: pilots on foot run from the outpost to the Planet Ship; Stalkers hunt them (prey); a caught pilot is gone with a snap and a puff (no gore), "A PILOT DID NOT MAKE IT..."; the end says how many made it home. Picture docs/pictures/skull-stalker.jpg.
- "Only 2 pilots will make it back. 1 pilot gets eaten." 193 Only Two Make It: find 3 lost pilots in the Glow Woods, they follow your mech home; an ambush Stalker jumps out behind the last pilot and cannot be hurt until it bites (snap, puff, "ONE PILOT GOT EATEN..."), then more Stalkers come for your mech; the other two always make it.
- "Some have to die, make 3 die." 193 changed: 5 lost pilots, three ambushes (one every ~9 s, each Stalker cannot be hurt until it bites), and the last two only run for the ship after the third is eaten. Always 2 home, 3 eaten. Tested at slow and fast speed.

### Missions 194-200 (Patrick: "They find there are Skull Stalkers across the galaxy" and "the rest is random")
- 194 All Across the Galaxy: a hologram of Galaxy Zero over the base; a `while` loop adds one red nest dot until the count matches the scan percent (SKULL_STALKERS.scanSeconds, nests). Protect the scanner. Picture: docs/pictures/galaxy-scan.jpg.
- 195-200 are surprise missions built from one recipe, `gzMission({ kind })` with kind hunt / walk / survive / boss:
  195 Nest Busters, 196 Stalker Stampede, 197 Lost in the Glow Woods, 198 The Long Night, 199 Tracks to the Hive,
  200 The Stalker Queen (boss, numbers in STALKER_QUEEN; bite uses `biteDamage`), endTitle CHAPTER 10 COMPLETE!. Picture: docs/pictures/stalker-queen.jpg.
- All tested to a win 2026-12-06.

## Chapter 11: Galaxy Zero Part 3 (Patrick, 2026-12-06)
- 201 Mechs Down (cut scene, part 31): the pilots have mechs; Skull Stalkers take them down one by one (they fall over, no gore), then come for you (SIGNAL LOST). The Planet Ship crashes. Jack, Cooper's brother (PART3.soldier), runs to an escape pod and launches. Numbers: PART3 in patrick.js. Video: docs/pictures/mechs-down.mp4.
- 202 Out of Fuel: Jack's pod reaches galaxy 186465P with no fuel, can't slow down, and crash-lands on a NEW map (pandora.js theme j186, mission flag j186: orange sand, gold trees, blue crystals, teal lake; numbers GALAXY_186). Jack climbs out on foot and checks 3 spots. Video: docs/pictures/out-of-fuel.mp4.
- 203 The Other Ship: the second Planet Ship crashes on 186465P too, full of SWORD MONSTERS (src/entities/swordMonster.js: extends SkullStalker, three eyes, horns, a glowing energy sword; head is the weak spot). Jack walks to the wreck and fights them with his blaster. Numbers: SWORD_MONSTERS. Video: docs/pictures/the-other-ship.mp4.
- Sword monsters are now the same size as Jack (Patrick; SWORD_MONSTERS.size 0.14; SkullStalker supports a `reach` for small monsters).
- 204 Three Survivors: find 3 people from the other ship (SURVIVORS names/helmets), walk them home; one by one a sword monster ambushes one (can't be hurt until it strikes), a red flash, they fall and lie still, like Cooper. Then beat the monsters and get back to the pod. Video: docs/pictures/three-survivors.mp4.
- 205 The Satellite: find a dish and send a message to the fleet while sword monsters attack (SATELLITE numbers). Cut scene: Pelicans come down and Jack boards; the Planet Ships crash; the Pelican lands; sword monsters take every survivor, then Jack (gentle: red flash, falls, lies still, JACK IS GONE). Video: docs/pictures/the-satellite.mp4.
- 206 The Life Portal: a rift in time opens a green life portal; everyone who died steps out (LIFE_PORTAL.returners: Cooper, Jack, Sam, Rio, Dex, Patrick); you play Jack again and the team follows and shoots; revenge = beat LIFE_PORTAL.revenge sword monsters. Video: docs/pictures/the-life-portal.mp4.

### 207 Alive All Along and 208 The Enemy War (2026-12-07)
- 207 (Patrick): nobody really came back through the Life Portal; they were alive all along. Cut scene: Cooper climbs out of the Kaiju Mech's belly, Henry floats down on a parachute. Numbers: ALIVE.
- 208 (Patrick): new Team Manila people ROSES (pilot, fights next to you) and COMMANDER CONDOR (radio). Evil tripods attack, then Starzilla acts weird: humans killed his kaiju friend CUTI, he goes after you until he runs off (normal colours, Patrick; WAR.angryColor can make him red). Numbers: WAR. Part 32.
- 209 Scouts in the Dark (Patrick): the tripods are FORCED to fight (glowing purple collar). New SCOUT tripods: no searchlight, shoot fire, sneak up from behind. Numbers: SCOUT_TRIPODS.
- 210 The Unkhon Egg (Patrick): kaiju are making an Unkhon egg. Skull Stalkers now have sharp tails (blade on every stalker's tail tip). Guards whip a human who comes TOO CLOSE TOO FAST: walk (no Shift) to plant the bomb. Numbers: UNKHON_EGG.
- 208 update (Patrick): Starzilla starts normal, his spikes light up one by one (bottom up), then he fires a radioactive BLUE STARDUST beam (hit + a few seconds of radiation). WAR.spikeSeconds/stardustColor/beamDamage/radiation.
- 211 The Infinity (Patrick): cut scene. Commander Condor tells the pilots the plan INSIDE A BUILDING (briefing room, Patrick), Skull Stalkers burst through the wall and get him (gentle: dark screen); cut scene: Roses' mech drops in and zaps the stalkers before they get the other pilots, Infinity + Ghost Condor; THEN you fight INFINITY.stalkers Skull Stalkers to save the other pilots, Roses' mech helps (Patrick: not just a cut scene); THE INFINITY, 'a zero point that defends life' (white core + spinning rings), brings him back as GHOST CONDOR (see-through). Numbers: INFINITY.
- Infinity War MODE (Patrick: a mode, not a mission; hangar button INFINITY WAR, INFINITY_WAR_MISSION in campaign.js, game.infinityWar): 'a battle with no end', on the destroyed (ruined) city map. Endless waves of tripods (incl. scouts), kaiju and Skull Stalkers, each wave bigger; best wave saved (kbs.infinityWar); Roses fights beside you. Numbers: INFINITY_WAR.

## Mission 212: Mecha Starzilla (Patrick)
A robot Starzilla. He starts on our side in a cut scene and zaps a tripod. Then his plates flicker: he was built from Starzilla's family's bones, so he turns evil. You fight him. He shoots a red laser every `laserEvery` seconds for `laserDamage`. Numbers: `MECHA_STARZILLA` in src/patrick.js.

## Missions 213 to 217: Starzilla to Pander (Patrick, part 33)
- **213 Beam Clash**: Starzilla and Mecha Starzilla charge up and fire at the same time. The beams meet in the middle and push back and forth, then a GIANT explosion. Starzilla flies away hurt; you finish the damaged Mecha Starzilla. Numbers: `BEAM_CLASH`.
- **214 Earth Cracks**: Earth is too old. Protect the Core Base while its giant pistons hold Earth together. Then gravity (like two planets colliding) overloads them, they break one by one, and Earth cracks in half. Numbers: `CORE_BASE` (the pistons are built with a loop).
- **215 Pander** (cut scene, in space): Earth's core is a black hole. It destroys realities and pulls the pieces into a new planet, PANDER. Numbers: `PANDER`.
- **216 The Seven** (new map: pandora.js theme `pander`, mission flag `pander`): meet The Seven. Starzilla arrives (part of Pander came from his reality; he hoped to find his family, but humans got there first) and wipes them out in one breath (gentle: their mechs fall and lie still). Make him run. Numbers: `THE_SEVEN` (names is a list).
- **217 Starzilla's Memory**: hurt him to `EMPIRE.trapAt`, traps drop, link to his memory: the Empire (a group of bad humans, not Team Manila) took his family. Now he knows who really did it, and flies off to find the Empire. Numbers: `EMPIRE`.
