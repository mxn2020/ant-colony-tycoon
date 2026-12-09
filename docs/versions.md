# Ant Colony Tycoon: what changed for players

Newest first. Each version has a picture in `docs/timeline/` and a git tag of the same name.

## v8.1 (9 Dec 2026)
- Raids with a twist: from the fourth raid on, raids lean to one raider type (wasps, armored beetles or a termite swarm), each needing the right ants, or come as rear raids: a hidden group arrives through the back tunnel a third of the way into the fight. The forecast can't count that group; the warning only says it is coming, so over-prepare and save the Queen's call. A lost rear raid comes back, and then the forecast counts the group.
- Raiders grow tougher with every raid won, so a maxed-out colony still has to fight for it.
- Fire ants spray up to 4 raiders at once instead of the whole raid (they out-hit ten soldiers before), with a little more bite.
- Play-bot runs over 90 minutes: an attentive player who uses the Queen's call never loses; one who only follows the forecast loses each new rear raid and the late raids; a careless one loses everything.

## v8 (9 Dec 2026)
- A fair economy, because food ran away from everything: a fungus farm used to cost the same however many you had, so a colony could fill every tunnel with farms and earn 400 food a second after five minutes. Each further farm now costs more than the last (stores and barracks too), and leafcutters boost farms by 4% each, up to double. Food still grows fast, but saving for fighters, barracks and the queen is a real choice again.
- Raids are a threat: raiders get tougher at every colony level and more come with each raid you win, so you need barracks, the right ants and the queen's upgrades, not only more soldiers.
- Losing hurts: a lost raid steals at least a minute and a half of your income, a third of your fighters fall, and up to two fungus farms are trampled for two minutes. The raid card says exactly what was lost. Winning pays 30 seconds of your income.
- The forecast before every raid still tells you whether your fighters will hold, so you can always prepare.
- The CrazyGames package no longer contains the `?unlock=all` tester switch.

## v7.2 (9 Dec 2026)
- Phone layout. The title is its own screen with one big Play; the colony and its buttons wait hidden behind it.
- One row on top: food (with its rate under it), jelly, ants and level, and ☰ at the top right. The trip and aphid chips join on a second row when they matter, and the goal line and hints always sit below.
- The bottom bar keeps the five things you tap all the time: Worker, Digger, Soldier, Ants and Build. Queen, Trips, the Colony book, Quests and Settings are under ☰ in large rows (a dot shows when your first trip is ready).
- Every panel has ‹ Back at the top left, its name in the middle and ☰ at the top right.

## v7.1 (9 Dec 2026)
- Crash reports now also cover a game that never draws its first frame, or whose drawing stops for 6 seconds while it is on screen, with the stage reached, the device and the browser.

## v7 (9 Dec 2026)
- New: the Aphid Ranch. At colony level 3 an aphid moves onto a tall stalk by the entrance, already full of honeydew, with a worker keeping watch. Each aphid's drop swells as it fills over 2 minutes, and glints once full.
- Tap the aphids (or the 🍯 chip at the top, which flashes "Milk!") to milk them. They give food worth 12 seconds of your food rate per aphid. A full herd also gives royal jelly: 1 at 4 aphids, 2 at 8. You can milk early from the ranch card once they're a quarter full, but then there's no jelly.
- Grow the herd to 8 aphids from the ranch card, for food. Its price is shown on the card.
- Honeydew keeps building while the game is closed. Like a trip's load, milked food is never thrown away when the stores are full.
- `?unlock=all` starts with a full herd of 8.
- New videos: the herd fills up, is milked for food and jelly, and grows by one aphid.

## v6 (9 Dec 2026)
- Foraging trips: send a crew out of the colony and they come home with a big load. You can see them file out of the entrance and across the grass, and come back in carrying it. Five destinations open as the colony grows: the Clover Patch (3 workers, 1 minute), the Picnic Blanket (workers and a soldier on watch), the Compost Heap (leafcutters), the Old Garden Shed (diggers bring home a treasure every time) and the Beehive Edge (scouts sneak back royal jelly, guarded by fighters).
- Every trip shows its crew, how long it takes and exactly what it will bring before you send it. Loads grow with your colony's food rate. While the crew is away they don't gather or fight, so pick your moment between raids.
- A trip chip at the top counts down. When the crew is home it flashes "Unload!", and one tap unloads the trip with a burst. Trips keep going while the game is closed.
- Food brought in from outside (a trip's load, or the food gathered while you were away) is never thrown away, even when the stores are full. Only the workers stop at the stores' size.
- Every panel has a Back button in its top-left corner. Testers can open `?unlock=all` to get the colony at its top level with every ant, layer and trip. That mode keeps nothing, so a player's real colony is never touched.

## v5.1 (9 Dec 2026)
- Crash reports: errors and a start-up that stalls are reported with the start-up stage reached, the device and the browser, and a friendly Retry is shown instead of a frozen screen; the test build sends them to the admin analytics (the CrazyGames package sends nothing).

## v5 (9 Dec 2026)
- Fixed: the panels could not be used. The title screen's style covered every panel, so Build, Queen, Book, Quests, Settings and the raid result ignored taps. Every panel works now.
- Five new ants, one opening at each colony level from 2 to 6: Nurse Ants hatch eggs faster, Leafcutters bring lots of food and feed the fungus farms, Fire Ants spray every raider at once, Bullet Ants break armor, and Winged Scouts hit wasps fully and bring home royal jelly. Each one is announced when it opens, and the goal line says which ant comes next.
- New raiders: termite swarms and armored scorpions join spiders, beetles, wasps and the centipede, and raids mix them.
- Raids you can win and follow: the first raid comes later and brings 2 spiders, a lost raid comes back the same size 3 minutes later instead of growing, and the queen houses 3 guards without barracks. Before every raid a forecast says whether your fighters will hold, or how many more soldiers you need. During the fight a raid bar shows both sides' strength and has the Queen's call and Pebble trap buttons; the fight happens on screen with health bars, every kind of fighter, acid, falling traps and golden calls. The result says clearly "Raid driven off!" or "Raid lost", with what it cost and a tip.
- Fighters live by the queen and in the barracks and no longer fill up the colony, so a full colony can always raise soldiers.
- Nurseries hatch several eggs at once (more per level), not one at a time.
- A deeper farm: soil in wavy layers with grain, pebbles, roots, fossils and depth shade; tunnels with rough crumbly walls, shadows under the roof and worn floors; chambers are real caves with their own light, furniture that grows with them and ants living in them; a proper throne room for the queen. Ants are bigger, and each type looks different. On wide screens the ground goes on past the farm with worm burrows, a sleeping mole and seed caches.
- The soil shows what you can do: soft brackets on every cell you can dig next, and closed layers are marked with the colony level that opens them.
- Onboarding: one step at a time with the ghost hand: dig, hatch a worker, tap your new tunnel to build a Food store, hatch a soldier. The Build button finds a spot for you. Every number at the top explains itself when tapped, and every panel row has a picture, what it does and its price.
- Real music and sound: a cozy kalimba and guitar tune for the colony that cross-fades into a taiko and brass march during raids, and recorded-style sounds for digging, hatching, building, treasures, levels, raids, traps and the queen's call. The preview videos have this music and sound.

## v4.1 (8 Dec 2026)
- Every chamber looks like what it is: the food store fills up with your food, eggs lie in the nursery while ants hatch, the fungus farm glows green and puffs spores, banners wave in the barracks, the vault glitters, and the queen's chamber shines purple.
- The colony behaves: amber scent trails show where the workers carry food, diggers throw crumbs at the dig face, a happy worker shows a heart now and then, and you hear the ants chatter.
- Raids are tense and readable: a red alarm pulses round the screen, workers and diggers hide by the queen, soldiers rush up the shaft and fight the first raider with sparks flying.

## v4 (8 Dec 2026)
- Real music: a cozy marimba tune for the colony that turns into a tense march while a raid is on, and sounds for digging, hatching, building, treasures, level ups, quests and raids. Before, there was one beep every second.
- Every moment shows: "+15" floats up from a food pocket, new ants pop out at the queen, chambers sparkle when they are built, treasures burst into confetti, and "Colony level 3!", "Raid!" and "Raid driven off!" fill the screen.
- A clear goal: a line under the top bar always says what the next colony level needs, with your progress. Before, the levels rose on hidden conditions.
- A title screen, and a ghost hand that taps where the tutorial wants: the first cell to dig, the Worker button, then Build.
- The surface lives: the day passes from morning to a starry night, the sun and the moon cross the sky, butterflies by day, fireflies by night, and a ladybug on its rounds.
- Fixed: on phones, tapping the label of a hatch or menu button did nothing.
- The farm keeps a good cell size on wide screens and phones held sideways. The first CrazyGames version.

## v3 (6 Dec 2026)
- The "store full" warning only shows when food is really being wasted, not at the start.

## v2 (6 Dec 2026)
- A cozy cartoon ant farm, and a new look for the buttons, chips, hints and panels.

## v1 (6 Dec 2026)
- First version: dig tunnels, hatch workers, diggers and soldiers, build chambers, upgrade the queen, find treasures and survive raids.
