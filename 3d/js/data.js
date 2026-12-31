/**
 * Unified 4-biome, 28-level food-chain data, wrong-card reasons, "What if?" scenarios,
 * and local progress tracking with unlocking and saved stars.
 *
 * Edit species attributes in FOOD_CHAIN_SPECIES or add/reorder chains in
 * FOOD_CHAIN_BIOMES[*].levels — every screen, 3-to-5 platform layout, and
 * "What if?" quiz updates automatically from this single file.
 */
(function (global) {
  'use strict';

  var PLATFORM_WORLD_SIZE = 1.50;
  var SIZE_TIERS = {
    tiny: 0.65,
    small: 0.75,
    plant: 0.90,
    medium: 0.90,
    large: 1.05,
    giant: 1.20
  };

  var FOOD_CHAIN_SPECIES = {
    // --- Existing Level 1 Species (Grassland, Pond, Forest, Ocean) ---
    grass: {
      name: 'Grass',
      eats: 'sunlight (to make its own food)',
      fact: 'Grass uses sunlight, water, and air to make its own food!',
      pluralCap: 'Grass',
      pluralLower: 'grass',
      verbPlural: false,
      tintCss: '#e4f5e5',
      accentHex: 0x2f8f3d,
      sizeTier: 'plant'
    },
    grasshopper: {
      name: 'Grasshopper',
      eats: 'grass',
      fact: 'Grasshoppers have giant hind legs that leap 20 times their length!',
      pluralCap: 'Grasshoppers',
      pluralLower: 'grasshoppers',
      verbPlural: true,
      tintCss: '#eff5df',
      accentHex: 0x679424,
      sizeTier: 'tiny'
    },
    frog: {
      name: 'Frog',
      eats: 'insects',
      fact: 'A frog zips out its sticky pink tongue faster than you can blink!',
      pluralCap: 'Frogs',
      pluralLower: 'frogs',
      verbPlural: true,
      tintCss: '#e1f5ee',
      accentHex: 0x1b966c,
      sizeTier: 'small'
    },
    snake: {
      name: 'Snake',
      eats: 'frogs',
      fact: 'Snakes flick their forked tongue to smell the air and track prey!',
      pluralCap: 'Snakes',
      pluralLower: 'snakes',
      verbPlural: true,
      tintCss: '#f9efde',
      accentHex: 0xc27814,
      sizeTier: 'medium'
    },
    algae: {
      name: 'Algae',
      eats: 'sunlight (to make its own food)',
      fact: 'Tiny green algae soak up sunlight to power water food chains!',
      pluralCap: 'Algae',
      pluralLower: 'algae',
      verbPlural: true,
      tintCss: '#e1f4ea',
      accentHex: 0x208556,
      sizeTier: 'plant'
    },
    shrimp: {
      name: 'Shrimp',
      eats: 'algae',
      fact: 'Shrimp sweep fan-like legs through the water to gather bits of food.',
      pluralCap: 'Shrimp',
      pluralLower: 'shrimp',
      verbPlural: true,
      tintCss: '#faeae3',
      accentHex: 0xd96226,
      sizeTier: 'tiny'
    },
    fish: {
      name: 'Fish',
      eats: 'shrimp',
      fact: 'Fish steer smoothly through clear pond water using side fins and a tail.',
      pluralCap: 'Fish',
      pluralLower: 'fish',
      verbPlural: true,
      tintCss: '#e1f0fa',
      accentHex: 0x0c74ad,
      sizeTier: 'small'
    },
    heron: {
      name: 'Heron',
      eats: 'fish',
      fact: 'Herons stand completely still in shallow water before striking fast!',
      pluralCap: 'Herons',
      pluralLower: 'herons',
      verbPlural: true,
      tintCss: '#e4ebfa',
      accentHex: 0x3b6dc7,
      sizeTier: 'large'
    },
    leaves: {
      name: 'Leaves',
      eats: 'sunlight (to make food)',
      fact: 'Green tree leaves work like tiny solar panels making sugar from sun!',
      pluralCap: 'Leaves',
      pluralLower: 'leaves',
      verbPlural: true,
      tintCss: '#e4f2e5',
      accentHex: 0x24823b,
      sizeTier: 'plant'
    },
    caterpillar: {
      name: 'Caterpillar',
      eats: 'leaves',
      fact: 'Caterpillars munch leafy food nonstop to grow big before changing into moths or butterflies.',
      pluralCap: 'Caterpillars',
      pluralLower: 'caterpillars',
      verbPlural: true,
      tintCss: '#eef4de',
      accentHex: 0x5c8c18,
      sizeTier: 'tiny'
    },
    small_bird: {
      name: 'Small Bird',
      eats: 'caterpillars',
      fact: 'Small woodland birds carry juicy caterpillars back to feed chicks in their nest.',
      pluralCap: 'Small birds',
      pluralLower: 'small birds',
      verbPlural: true,
      tintCss: '#f8eedc',
      accentHex: 0xc97316,
      sizeTier: 'small'
    },
    hawk: {
      name: 'Hawk',
      eats: 'small birds',
      fact: 'Hawks soar high above trees with razor-sharp eyesight watching the forest below.',
      pluralCap: 'Hawks',
      pluralLower: 'hawks',
      verbPlural: true,
      tintCss: '#f4e9df',
      accentHex: 0x994a14,
      sizeTier: 'medium'
    },
    plankton: {
      name: 'Plankton',
      eats: 'sunlight (to make its own food)',
      fact: 'Microscopic drifting plankton near the sunlit surface feed huge ocean animals!',
      pluralCap: 'Plankton',
      pluralLower: 'plankton',
      verbPlural: true,
      tintCss: '#dff4f0',
      accentHex: 0x0f766e,
      sizeTier: 'tiny'
    },
    krill: {
      name: 'Krill',
      eats: 'plankton',
      fact: 'Swarms of ocean krill glow softly in deep dark water and feed whales and penguins!',
      pluralCap: 'Krill',
      pluralLower: 'krill',
      verbPlural: true,
      tintCss: '#fae8ed',
      accentHex: 0xbe1844,
      sizeTier: 'tiny'
    },
    small_fish: {
      name: 'Small Fish',
      eats: 'krill',
      fact: 'Small ocean fish travel together in tight shimmering schools to stay safe.',
      pluralCap: 'Small fish',
      pluralLower: 'small fish',
      verbPlural: true,
      tintCss: '#dff0fa',
      accentHex: 0x0b7ec1,
      sizeTier: 'small'
    },
    shark: {
      name: 'Shark',
      eats: 'small fish',
      fact: 'Sharks sense tiny vibrations in water and glide effortlessly through the sea.',
      pluralCap: 'Sharks',
      pluralLower: 'sharks',
      verbPlural: true,
      tintCss: '#e5ebf4',
      accentHex: 0x3b4d63,
      sizeTier: 'giant'
    },

    // --- New Ocean Biome Species ---
    phytoplankton: {
      name: 'Phytoplankton',
      eats: 'sunlight (to make its own food)',
      fact: 'Phytoplankton are microscopic sea plants that make over half of Earth oxygen!',
      pluralCap: 'Phytoplankton',
      pluralLower: 'phytoplankton',
      verbPlural: true,
      tintCss: '#dcf7eb',
      accentHex: 0x059669,
      sizeTier: 'tiny'
    },
    zooplankton: {
      name: 'Zooplankton',
      eats: 'phytoplankton',
      fact: 'Zooplankton are tiny drifting ocean animals that graze on phytoplankton!',
      pluralCap: 'Zooplankton',
      pluralLower: 'zooplankton',
      verbPlural: true,
      tintCss: '#e6efff',
      accentHex: 0x3b82f6,
      sizeTier: 'tiny'
    },
    sardine: {
      name: 'Sardine',
      eats: 'zooplankton',
      fact: 'Silver sardines swim in huge swirling bait balls to confuse bigger predators!',
      pluralCap: 'Sardines',
      pluralLower: 'sardines',
      verbPlural: true,
      tintCss: '#e3f1fb',
      accentHex: 0x0284c7,
      sizeTier: 'small'
    },
    tuna: {
      name: 'Tuna',
      eats: 'sardines',
      fact: 'Tuna are streamlined torpedoes that cruise swiftly across entire oceans!',
      pluralCap: 'Tuna',
      pluralLower: 'tuna',
      verbPlural: true,
      tintCss: '#e5ebfa',
      accentHex: 0x1d4ed8,
      sizeTier: 'large'
    },
    penguin: {
      name: 'Penguin',
      eats: 'krill',
      fact: 'Penguins fly underwater with strong flipper-wings to chase chilly krill!',
      pluralCap: 'Penguins',
      pluralLower: 'penguins',
      verbPlural: true,
      tintCss: '#e8eef5',
      accentHex: 0x334155,
      sizeTier: 'medium'
    },
    leopard_seal: {
      name: 'Leopard Seal',
      eats: 'penguins',
      fact: 'Leopard seals are spotted Antarctic hunters with wide jaws and sleek bodies.',
      pluralCap: 'Leopard seals',
      pluralLower: 'leopard seals',
      verbPlural: true,
      tintCss: '#ebeff5',
      accentHex: 0x475569,
      sizeTier: 'large'
    },
    orca: {
      name: 'Orca',
      eats: 'sea otters',
      fact: 'Orcas, also called killer whales, hunt together in smart family pods!',
      pluralCap: 'Orcas',
      pluralLower: 'orcas',
      verbPlural: true,
      tintCss: '#e6eaf2',
      accentHex: 0x0f172a,
      sizeTier: 'giant'
    },
    kelp: {
      name: 'Kelp',
      eats: 'sunlight (to make its own food)',
      fact: 'Giant kelp uses gas-filled bladders to reach up toward ocean sunlight!',
      pluralCap: 'Kelp',
      pluralLower: 'kelp',
      verbPlural: false,
      tintCss: '#dff5e7',
      accentHex: 0x15803d,
      sizeTier: 'plant'
    },
    sea_urchin: {
      name: 'Sea Urchin',
      eats: 'kelp',
      fact: 'Spiky purple sea urchins nibble along the bottoms of tall kelp forests.',
      pluralCap: 'Sea urchins',
      pluralLower: 'sea urchins',
      verbPlural: true,
      tintCss: '#f1e7fc',
      accentHex: 0x7e22ce,
      sizeTier: 'tiny'
    },
    sea_otter: {
      name: 'Sea Otter',
      eats: 'sea urchins',
      fact: 'Sea otters float on their backs and crack hard shells using rocks!',
      pluralCap: 'Sea otters',
      pluralLower: 'sea otters',
      verbPlural: true,
      tintCss: '#f7ece1',
      accentHex: 0x92400e,
      sizeTier: 'medium'
    },
    seaweed: {
      name: 'Seaweed',
      eats: 'sunlight (to make its own food)',
      fact: 'Leafy seaweeds cling to sunny reef rocks and turn sunlight into reef food!',
      pluralCap: 'Seaweed',
      pluralLower: 'seaweed',
      verbPlural: false,
      tintCss: '#def4ee',
      accentHex: 0x0d9488,
      sizeTier: 'plant'
    },
    parrotfish: {
      name: 'Parrotfish',
      eats: 'seaweed',
      fact: 'Parrotfish crunch reef seaweed with their fused parrot beak and make white beach sand!',
      pluralCap: 'Parrotfish',
      pluralLower: 'parrotfish',
      verbPlural: true,
      tintCss: '#dff7f4',
      accentHex: 0x06b6d4,
      sizeTier: 'small'
    },
    moray_eel: {
      name: 'Moray Eel',
      eats: 'parrotfish',
      fact: 'Moray eels curl inside coral reef caves and dart out to catch reef fish!',
      pluralCap: 'Moray eels',
      pluralLower: 'moray eels',
      verbPlural: true,
      tintCss: '#eaf7dc',
      accentHex: 0x65a30d,
      sizeTier: 'medium'
    },
    reef_shark: {
      name: 'Reef Shark',
      eats: 'moray eels',
      fact: 'Blacktip reef sharks patrol warm coral lagoons with sharp black-tipped fins.',
      pluralCap: 'Reef sharks',
      pluralLower: 'reef sharks',
      verbPlural: true,
      tintCss: '#ede8e1',
      accentHex: 0x78716c,
      sizeTier: 'large'
    },
    marine_snow: {
      name: 'Marine Snow',
      eats: 'fallen bits of dead plants and sea life',
      fact: 'Marine snow is a gentle shower of dead organic flakes feeding the deep sea!',
      pluralCap: 'Marine snow',
      pluralLower: 'marine snow',
      verbPlural: false,
      isDetritus: true,
      tintCss: '#eef4fa',
      accentHex: 0x64748b,
      sizeTier: 'tiny'
    },
    lanternfish: {
      name: 'Lanternfish',
      eats: 'marine snow',
      fact: 'Lanternfish light up the dark midnight zone with glowing belly spots!',
      pluralCap: 'Lanternfish',
      pluralLower: 'lanternfish',
      verbPlural: true,
      tintCss: '#e1e8fa',
      accentHex: 0x3730a3,
      sizeTier: 'small'
    },
    squid: {
      name: 'Squid',
      eats: 'lanternfish',
      fact: 'Deep-sea squid jet fast backwards by squirting water through a funnel!',
      pluralCap: 'Squid',
      pluralLower: 'squid',
      verbPlural: true,
      tintCss: '#fce6ea',
      accentHex: 0xe11d48,
      sizeTier: 'medium'
    },
    sperm_whale: {
      name: 'Sperm Whale',
      eats: 'squid',
      fact: 'Sperm whales dive over a mile deep to hunt giant deep-sea squid!',
      pluralCap: 'Sperm whales',
      pluralLower: 'sperm whales',
      verbPlural: true,
      tintCss: '#e6ecf2',
      accentHex: 0x334155,
      sizeTier: 'giant'
    },
    copepod: {
      name: 'Copepod',
      eats: 'algae',
      fact: 'Tiny copepods use long sweeping antennae to dart through coastal surface waves!',
      pluralCap: 'Copepods',
      pluralLower: 'copepods',
      verbPlural: true,
      tintCss: '#faeadd',
      accentHex: 0xea580c,
      sizeTier: 'tiny'
    },
    flying_fish: {
      name: 'Flying Fish',
      eats: 'copepods',
      fact: 'Flying fish leap out of ocean waves and glide cleanly on wing-like fins!',
      pluralCap: 'Flying fish',
      pluralLower: 'flying fish',
      verbPlural: true,
      tintCss: '#e1f2fc',
      accentHex: 0x0284c7,
      sizeTier: 'small'
    },
    mahi_mahi: {
      name: 'Mahi-Mahi',
      eats: 'flying fish',
      fact: 'Bright green and gold Mahi-Mahi race beneath floating seaweed chasing flying fish.',
      pluralCap: 'Mahi-Mahi',
      pluralLower: 'Mahi-Mahi',
      verbPlural: true,
      tintCss: '#e8fad6',
      accentHex: 0x16a34a,
      sizeTier: 'large'
    },
    marlin: {
      name: 'Marlin',
      eats: 'Mahi-Mahi',
      fact: 'Speedy marlins slice through sunlit surface waves with a long sharp bill!',
      pluralCap: 'Marlins',
      pluralLower: 'marlins',
      verbPlural: true,
      tintCss: '#e2ecfa',
      accentHex: 0x1e40af,
      sizeTier: 'giant'
    },

    // --- Pond / Wetlands Species (ready in unified file for next phase) ---
    mosquito: {
      name: 'Mosquito',
      eats: 'algae',
      fact: 'Young mosquito wigglers live in shallow ponds grazing on algae before flying!',
      pluralCap: 'Mosquitoes',
      pluralLower: 'mosquitoes',
      verbPlural: true,
      tintCss: '#f3ede6',
      accentHex: 0x78716c,
      sizeTier: 'tiny'
    },
    water_snake: {
      name: 'Water Snake',
      eats: 'frogs',
      fact: 'Water snakes swim smoothly across marshes hunting frogs along the reeds.',
      pluralCap: 'Water snakes',
      pluralLower: 'water snakes',
      verbPlural: true,
      tintCss: '#e7efdf',
      accentHex: 0x3f6212,
      sizeTier: 'medium'
    },
    alligator: {
      name: 'Alligator',
      eats: 'water snakes',
      fact: 'Armored alligators rule warm marshes and guard baby hatchlings in nests.',
      pluralCap: 'Alligators',
      pluralLower: 'alligators',
      verbPlural: true,
      tintCss: '#dfede1',
      accentHex: 0x166534,
      sizeTier: 'large'
    },
    cattails: {
      name: 'Cattails',
      eats: 'sunlight (to make food)',
      fact: 'Tall marsh cattails anchor pond mud with thick roots and fuzzy brown tops.',
      pluralCap: 'Cattails',
      pluralLower: 'cattails',
      verbPlural: true,
      tintCss: '#eef2df',
      accentHex: 0x65a30d,
      sizeTier: 'plant'
    },
    snail: {
      name: 'Snail',
      eats: 'cattails',
      fact: 'Pond snails scrape algae and soft reeds using a tiny ribbon tongue.',
      pluralCap: 'Snails',
      pluralLower: 'snails',
      verbPlural: true,
      tintCss: '#f5ece0',
      accentHex: 0xa16207,
      sizeTier: 'tiny'
    },
    crawfish: {
      name: 'Crawfish',
      eats: 'snails',
      fact: 'Crawfish look like mini freshwater lobsters hiding under pond rocks!',
      pluralCap: 'Crawfish',
      pluralLower: 'crawfish',
      verbPlural: true,
      tintCss: '#fbe8e3',
      accentHex: 0xb91c1c,
      sizeTier: 'small'
    },
    duckweed: {
      name: 'Duckweed',
      eats: 'sunlight (to make food)',
      fact: 'Tiny floating duckweed blankets still ponds like a bright green carpet!',
      pluralCap: 'Duckweed',
      pluralLower: 'duckweed',
      verbPlural: false,
      tintCss: '#e3f7e1',
      accentHex: 0x16a34a,
      sizeTier: 'plant'
    },
    tadpole: {
      name: 'Tadpole',
      eats: 'duckweed',
      fact: 'Tadpoles breathe underwater with gills before growing frog legs!',
      pluralCap: 'Tadpoles',
      pluralLower: 'tadpoles',
      verbPlural: true,
      tintCss: '#e7f0e9',
      accentHex: 0x4d7c0f,
      sizeTier: 'tiny'
    },
    bluegill_fish: {
      name: 'Bluegill Fish',
      eats: 'tadpoles',
      fact: 'Bluegill sunfish flash bright blue ear flaps near pond lily pads.',
      pluralCap: 'Bluegill fish',
      pluralLower: 'bluegill fish',
      verbPlural: true,
      tintCss: '#e0effa',
      accentHex: 0x0369a1,
      sizeTier: 'small'
    },
    turtle: {
      name: 'Turtle',
      eats: 'bluegill fish',
      fact: 'Pond turtles bask on sunny logs to warm up before diving for fish!',
      pluralCap: 'Turtles',
      pluralLower: 'turtles',
      verbPlural: true,
      tintCss: '#e5f2e1',
      accentHex: 0x15803d,
      sizeTier: 'medium'
    },
    swamp_grass: {
      name: 'Swamp Grass',
      eats: 'sunlight (to make food)',
      fact: 'Swamp grass thrives right in soggy wetland banks.',
      pluralCap: 'Swamp grass',
      pluralLower: 'swamp grass',
      verbPlural: false,
      tintCss: '#e4f3e0',
      accentHex: 0x228b3b,
      sizeTier: 'plant'
    },
    dragonfly_nymph: {
      name: 'Dragonfly Nymph',
      eats: 'swamp grass',
      fact: 'Baby dragonflies live underwater hunting among reeds before growing wings.',
      pluralCap: 'Dragonfly nymphs',
      pluralLower: 'dragonfly nymphs',
      verbPlural: true,
      tintCss: '#e2f4ef',
      accentHex: 0x0d9488,
      sizeTier: 'tiny'
    },
    river_otter: {
      name: 'Otter',
      eats: 'small fish',
      fact: 'Playful river otters slide down muddy banks and dive quickly for fish.',
      pluralCap: 'Otters',
      pluralLower: 'otters',
      verbPlural: true,
      tintCss: '#f3eae1',
      accentHex: 0x7c2d12,
      sizeTier: 'medium'
    },
    dead_leaves: {
      name: 'Dead Leaves',
      eats: 'fallen dead leaves breaking down in mud',
      fact: 'Dead leaves rotting in pond mud feed bottom dwellers!',
      pluralCap: 'Dead leaves',
      pluralLower: 'dead leaves',
      verbPlural: true,
      isDetritus: true,
      tintCss: '#f4ebe1',
      accentHex: 0x92400e,
      sizeTier: 'plant'
    },
    freshwater_shrimp: {
      name: 'Freshwater Shrimp',
      eats: 'dead leaves',
      fact: 'Tiny freshwater shrimp recycle decaying leaves on the muddy pond bed!',
      pluralCap: 'Freshwater shrimp',
      pluralLower: 'freshwater shrimp',
      verbPlural: true,
      tintCss: '#faeae5',
      accentHex: 0xea580c,
      sizeTier: 'tiny'
    },
    catfish: {
      name: 'Catfish',
      eats: 'freshwater shrimp',
      fact: 'Whiskered catfish taste food along dark muddy pond bottoms!',
      pluralCap: 'Catfish',
      pluralLower: 'catfish',
      verbPlural: true,
      tintCss: '#eaeef2',
      accentHex: 0x475569,
      sizeTier: 'medium'
    },
    pelican: {
      name: 'Pelican',
      eats: 'catfish',
      fact: 'Pelicans scoop up water and fish in huge stretchy throat pouches!',
      pluralCap: 'Pelicans',
      pluralLower: 'pelicans',
      verbPlural: true,
      tintCss: '#faf5ea',
      accentHex: 0xd97706,
      sizeTier: 'large'
    },
    water_lilies: {
      name: 'Water Lilies',
      eats: 'sunlight (to make food)',
      fact: 'Broad floating water lilies soak up pond sun above shady fish below.',
      pluralCap: 'Water lilies',
      pluralLower: 'water lilies',
      verbPlural: true,
      tintCss: '#e4f6e8',
      accentHex: 0x15803d,
      sizeTier: 'plant'
    },
    marsh_rabbit: {
      name: 'Marsh Rabbit',
      eats: 'water lilies',
      fact: 'Marsh rabbits are strong swimmers that munch tender wetland plants!',
      pluralCap: 'Marsh rabbits',
      pluralLower: 'marsh rabbits',
      verbPlural: true,
      tintCss: '#f4ece3',
      accentHex: 0x854d0e,
      sizeTier: 'medium'
    },
    cottonmouth_snake: {
      name: 'Cottonmouth Snake',
      eats: 'marsh rabbits',
      fact: 'Water-loving cottonmouth snakes swim smoothly with their heads high.',
      pluralCap: 'Cottonmouth snakes',
      pluralLower: 'cottonmouth snakes',
      verbPlural: true,
      tintCss: '#ecece6',
      accentHex: 0x4d7c0f,
      sizeTier: 'medium'
    },
    bobcat: {
      name: 'Bobcat',
      eats: 'cottonmouth snakes',
      fact: 'Spotted bobcats prowl quietly at dusk with tufted ears and short bobbed tails.',
      pluralCap: 'Bobcats',
      pluralLower: 'bobcats',
      verbPlural: true,
      tintCss: '#f7eadc',
      accentHex: 0xb45309,
      sizeTier: 'medium'
    },

    // --- Forest Biome Species ---
    oak_leaves: {
      name: 'Oak Leaves',
      eats: 'sunlight (to make food)',
      fact: 'Oak leaves grow in wide wavy lobes that shelter woodland insects.',
      pluralCap: 'Oak leaves',
      pluralLower: 'oak leaves',
      verbPlural: true,
      tintCss: '#e4f3e5',
      accentHex: 0x15803d,
      sizeTier: 'plant'
    },
    sparrow: {
      name: 'Sparrow',
      eats: 'caterpillars',
      fact: 'Quick sparrows hop through forest branches hunting caterpillars.',
      pluralCap: 'Sparrows',
      pluralLower: 'sparrows',
      verbPlural: true,
      tintCss: '#f5ede2',
      accentHex: 0x92400e,
      sizeTier: 'small'
    },
    acorns: {
      name: 'Acorns',
      eats: 'sunlight energy stored by oak trees',
      fact: 'Acorns are oak seeds packed with energy that squirrels stash for winter!',
      pluralCap: 'Acorns',
      pluralLower: 'acorns',
      verbPlural: true,
      tintCss: '#f2eadc',
      accentHex: 0x854d0e,
      sizeTier: 'plant'
    },
    squirrel: {
      name: 'Squirrel',
      eats: 'acorns',
      fact: 'Bushy-tailed squirrels bury thousands of acorns and help plant new oak trees!',
      pluralCap: 'Squirrels',
      pluralLower: 'squirrels',
      verbPlural: true,
      tintCss: '#faeadb',
      accentHex: 0xc2410c,
      sizeTier: 'small'
    },
    weasel: {
      name: 'Weasel',
      eats: 'squirrels',
      fact: 'Long slender weasels slip cleanly under fallen forest logs.',
      pluralCap: 'Weasels',
      pluralLower: 'weasels',
      verbPlural: true,
      tintCss: '#f7eddf',
      accentHex: 0x9a3412,
      sizeTier: 'small'
    },
    red_fox: {
      name: 'Red Fox',
      eats: 'weasels',
      fact: 'Clever red foxes use a white-tipped fluffy tail for balance and warmth!',
      pluralCap: 'Red foxes',
      pluralLower: 'red foxes',
      verbPlural: true,
      tintCss: '#fce8df',
      accentHex: 0xea580c,
      sizeTier: 'medium'
    },
    wolf: {
      name: 'Wolf',
      eats: 'red foxes',
      fact: 'Wolves roam wild forests together in loyal family packs.',
      pluralCap: 'Wolves',
      pluralLower: 'wolves',
      verbPlural: true,
      tintCss: '#eaeff5',
      accentHex: 0x475569,
      sizeTier: 'large'
    },
    wild_berries: {
      name: 'Wild Berries',
      eats: 'sunlight (to make food)',
      fact: 'Sweet wild berries grow on thorny bushes dappled by woodland sunbeams.',
      pluralCap: 'Wild berries',
      pluralLower: 'wild berries',
      verbPlural: true,
      tintCss: '#fae6ec',
      accentHex: 0xbe123c,
      sizeTier: 'plant'
    },
    field_mouse: {
      name: 'Field Mouse',
      eats: 'wild berries',
      fact: 'Tiny field mice forage quietly among berries and mossy tree roots at night.',
      pluralCap: 'Field mice',
      pluralLower: 'field mice',
      verbPlural: true,
      tintCss: '#f1ede8',
      accentHex: 0x78716c,
      sizeTier: 'small'
    },
    barn_owl: {
      name: 'Barn Owl',
      eats: 'field mice',
      fact: 'Heart-faced barn owls fly almost silently in total darkness using keen ears!',
      pluralCap: 'Barn owls',
      pluralLower: 'barn owls',
      verbPlural: true,
      tintCss: '#faf3e6',
      accentHex: 0xb45309,
      sizeTier: 'medium'
    },
    great_horned_owl: {
      name: 'Great Horned Owl',
      eats: 'barn owls',
      fact: 'Powerful great horned owls have tall feather tufts and haunt deep woods at night.',
      pluralCap: 'Great horned owls',
      pluralLower: 'great horned owls',
      verbPlural: true,
      tintCss: '#f0e7de',
      accentHex: 0x78350f,
      sizeTier: 'medium'
    },
    fallen_leaves: {
      name: 'Fallen Leaves',
      eats: 'decaying leaves on the forest floor',
      fact: 'Fallen autumn leaves rot down into rich forest compost!',
      pluralCap: 'Fallen leaves',
      pluralLower: 'fallen leaves',
      verbPlural: true,
      isDetritus: true,
      tintCss: '#f7eadb',
      accentHex: 0xb45309,
      sizeTier: 'plant'
    },
    earthworm: {
      name: 'Earthworm',
      eats: 'fallen leaves',
      fact: 'Earthworms pull dead leaves underground and keep forest soil fertile!',
      pluralCap: 'Earthworms',
      pluralLower: 'earthworms',
      verbPlural: true,
      tintCss: '#fbe8ea',
      accentHex: 0xe11d48,
      sizeTier: 'tiny'
    },
    robin: {
      name: 'Robin',
      eats: 'earthworms',
      fact: 'Red-breasted robins listen closely on mossy lawns for wriggling worms!',
      pluralCap: 'Robins',
      pluralLower: 'robins',
      verbPlural: true,
      tintCss: '#faeae3',
      accentHex: 0xd9480f,
      sizeTier: 'small'
    },
    coopers_hawk: {
      name: "Cooper's Hawk",
      eats: 'robins',
      fact: "Agile Cooper's hawks weave cleanly between tight tree trunks chasing woodland birds.",
      pluralCap: "Cooper's hawks",
      pluralLower: "Cooper's hawks",
      verbPlural: true,
      tintCss: '#ece8e4',
      accentHex: 0x57534e,
      sizeTier: 'medium'
    },
    tree_bark_twigs: {
      name: 'Tree Bark & Twigs',
      eats: 'sunlight (stored in woodland trees)',
      fact: 'Young tender bark and woody twigs feed hungry forest browsers in every season.',
      pluralCap: 'Tree bark and twigs',
      pluralLower: 'tree bark and twigs',
      verbPlural: true,
      tintCss: '#f2eae0',
      accentHex: 0x78350f,
      sizeTier: 'plant'
    },
    deer: {
      name: 'Deer',
      eats: 'tree bark and twigs',
      fact: 'Graceful woodland deer browse forest twigs and leap cleanly over fallen logs!',
      pluralCap: 'Deer',
      pluralLower: 'deer',
      verbPlural: true,
      tintCss: '#f7ece0',
      accentHex: 0xa16207,
      sizeTier: 'large'
    },
    mountain_lion: {
      name: 'Mountain Lion',
      eats: 'deer',
      fact: 'Muscular mountain lions stalk quietly along rocky ridges and tall forest slopes.',
      pluralCap: 'Mountain lions',
      pluralLower: 'mountain lions',
      verbPlural: true,
      tintCss: '#f5e9d8',
      accentHex: 0xb45309,
      sizeTier: 'large'
    },
    flowering_plants: {
      name: 'Flowering Plants',
      eats: 'sunlight (to make sweet nectar)',
      fact: 'Woodland flowers bloom with sweet nectar that attracts night pollinators.',
      pluralCap: 'Flowering plants',
      pluralLower: 'flowering plants',
      verbPlural: true,
      tintCss: '#fce8f3',
      accentHex: 0xdb2777,
      sizeTier: 'plant'
    },
    moth: {
      name: 'Moth',
      eats: 'flowering plants',
      fact: 'Fuzzy night moths sip sweet flower nectar under moonlight.',
      pluralCap: 'Moths',
      pluralLower: 'moths',
      verbPlural: true,
      tintCss: '#f5efe2',
      accentHex: 0xa16207,
      sizeTier: 'tiny'
    },
    bat: {
      name: 'Bat',
      eats: 'moths',
      fact: 'Bats use high echoes in the dark to pinpoint flying moths!',
      pluralCap: 'Bats',
      pluralLower: 'bats',
      verbPlural: true,
      tintCss: '#ebe9f2',
      accentHex: 0x4c1d95,
      sizeTier: 'small'
    },
    owl: {
      name: 'Owl',
      eats: 'bats',
      fact: 'Night owls glide with velvety silent feathers through moonlit trees.',
      pluralCap: 'Owls',
      pluralLower: 'owls',
      verbPlural: true,
      tintCss: '#f2eadc',
      accentHex: 0x713f12,
      sizeTier: 'medium'
    },

    // --- Grassland (Savanna / Prairie) Species ---
    shrew: {
      name: 'Shrew',
      eats: 'grasshoppers',
      fact: 'Tiny energetic shrews dash through tall grass tunnels eating their weight daily!',
      pluralCap: 'Shrews',
      pluralLower: 'shrews',
      verbPlural: true,
      tintCss: '#edeae6',
      accentHex: 0x57534e,
      sizeTier: 'small'
    },
    garter_snake: {
      name: 'Garter Snake',
      eats: 'shrews',
      fact: 'Striped garter snakes slither swiftly across sunlit meadow grass.',
      pluralCap: 'Garter snakes',
      pluralLower: 'garter snakes',
      verbPlural: true,
      tintCss: '#eef4de',
      accentHex: 0x4d7c0f,
      sizeTier: 'medium'
    },
    red_tailed_hawk: {
      name: 'Red-Tailed Hawk',
      eats: 'garter snakes',
      fact: 'Red-tailed hawks ride prairie thermals looking for snakes in golden grass!',
      pluralCap: 'Red-tailed hawks',
      pluralLower: 'red-tailed hawks',
      verbPlural: true,
      tintCss: '#faeae3',
      accentHex: 0xb91c1c,
      sizeTier: 'medium'
    },
    acacia_tree: {
      name: 'Acacia Tree',
      eats: 'sunlight (to make food)',
      fact: 'Flat-topped thorny acacia trees shade sunny savannas and feed hungry giants.',
      pluralCap: 'Acacia trees',
      pluralLower: 'acacia trees',
      verbPlural: true,
      tintCss: '#e8f5df',
      accentHex: 0x15803d,
      sizeTier: 'giant'
    },
    giraffe: {
      name: 'Giraffe',
      eats: 'acacia trees',
      fact: 'Giraffes use super-long purple tongues to pluck thorny acacia leaves high up!',
      pluralCap: 'Giraffes',
      pluralLower: 'giraffes',
      verbPlural: true,
      tintCss: '#fbf0d8',
      accentHex: 0xd97706,
      sizeTier: 'giant'
    },
    lion: {
      name: 'Lion',
      eats: 'giraffes',
      fact: 'Savanna lions live together in prides beneath warm golden acacia skies.',
      pluralCap: 'Lions',
      pluralLower: 'lions',
      verbPlural: true,
      tintCss: '#fae6cc',
      accentHex: 0xb45309,
      sizeTier: 'large'
    },
    hyena: {
      name: 'Hyena',
      eats: 'lions and savanna leftovers',
      fact: 'Spotted hyenas are strong hunters and recyclers on the African savanna!',
      pluralCap: 'Hyenas',
      pluralLower: 'hyenas',
      verbPlural: true,
      tintCss: '#f1e7dc',
      accentHex: 0x78350f,
      sizeTier: 'large'
    },
    wildflower_seeds: {
      name: 'Wildflower Seeds',
      eats: 'sunlight (made by prairie wildflowers)',
      fact: 'Prairie wildflowers drop crunchy nutrient-rich seeds across grassland soil!',
      pluralCap: 'Wildflower seeds',
      pluralLower: 'wildflower seeds',
      verbPlural: true,
      tintCss: '#fdf1dc',
      accentHex: 0xd97706,
      sizeTier: 'plant'
    },
    prairie_dog: {
      name: 'Prairie Dog',
      eats: 'wildflower seeds',
      fact: 'Prairie dogs build underground towns and chirp warning yips to neighbors!',
      pluralCap: 'Prairie dogs',
      pluralLower: 'prairie dogs',
      verbPlural: true,
      tintCss: '#f7ead8',
      accentHex: 0xa16207,
      sizeTier: 'small'
    },
    black_footed_ferret: {
      name: 'Black-Footed Ferret',
      eats: 'prairie dogs',
      fact: 'Masked black-footed ferrets sneak straight down prairie dog burrows!',
      pluralCap: 'Black-footed ferrets',
      pluralLower: 'black-footed ferrets',
      verbPlural: true,
      tintCss: '#f4ede4',
      accentHex: 0x78350f,
      sizeTier: 'medium'
    },
    coyote: {
      name: 'Coyote',
      eats: 'black-footed ferrets',
      fact: 'Fast coyotes roam wide open grasslands and sing under prairie stars.',
      pluralCap: 'Coyotes',
      pluralLower: 'coyotes',
      verbPlural: true,
      tintCss: '#efe7dd',
      accentHex: 0x9a3412,
      sizeTier: 'large'
    },
    tall_grass: {
      name: 'Tall Grass',
      eats: 'sunlight (to make food)',
      fact: 'Deep prairie tallgrass reaches as high as your shoulders and feeds giant herds!',
      pluralCap: 'Tall grass',
      pluralLower: 'tall grass',
      verbPlural: false,
      tintCss: '#e4f5e0',
      accentHex: 0x16a34a,
      sizeTier: 'plant'
    },
    bison: {
      name: 'Bison',
      eats: 'tall grass',
      fact: 'Shaggy American bison roam grassy plains in rumbling herds!',
      pluralCap: 'Bison',
      pluralLower: 'bison',
      verbPlural: true,
      tintCss: '#eee4da',
      accentHex: 0x78350f,
      sizeTier: 'giant'
    },
    gray_wolf: {
      name: 'Gray Wolf',
      eats: 'bison',
      fact: 'Gray wolves work together as a clever pack to hunt giant plains grazers.',
      pluralCap: 'Gray wolves',
      pluralLower: 'gray wolves',
      verbPlural: true,
      tintCss: '#eaedf2',
      accentHex: 0x475569,
      sizeTier: 'large'
    },
    clover: {
      name: 'Clover',
      eats: 'sunlight (to make food)',
      fact: 'Three-leaf green clover fixes healthy nitrogen right into meadow soil!',
      pluralCap: 'Clover',
      pluralLower: 'clover',
      verbPlural: false,
      tintCss: '#dff6e2',
      accentHex: 0x15803d,
      sizeTier: 'plant'
    },
    beetle: {
      name: 'Beetle',
      eats: 'clover',
      fact: 'Shiny armored beetles munch clover leaves across sunny fields.',
      pluralCap: 'Beetles',
      pluralLower: 'beetles',
      verbPlural: true,
      tintCss: '#e4f0e8',
      accentHex: 0x047857,
      sizeTier: 'tiny'
    },
    meadowlark: {
      name: 'Meadowlark',
      eats: 'beetles',
      fact: 'Bright yellow-chested meadowlarks sing flutey songs from meadow posts!',
      pluralCap: 'Meadowlarks',
      pluralLower: 'meadowlarks',
      verbPlural: true,
      tintCss: '#fef4d8',
      accentHex: 0xd97706,
      sizeTier: 'small'
    },
    prairie_falcon: {
      name: 'Prairie Falcon',
      eats: 'meadowlarks',
      fact: 'Fast prairie falcons swoop low across windblown plains chasing songbirds.',
      pluralCap: 'Prairie falcons',
      pluralLower: 'prairie falcons',
      verbPlural: true,
      tintCss: '#f4ebe1',
      accentHex: 0x854d0e,
      sizeTier: 'medium'
    },
    jackrabbit: {
      name: 'Jackrabbit',
      eats: 'grass',
      fact: 'Jackrabbits have towering ears to cool off and zig-zag at high speed!',
      pluralCap: 'Jackrabbits',
      pluralLower: 'jackrabbits',
      verbPlural: true,
      tintCss: '#f3ede5',
      accentHex: 0x78716c,
      sizeTier: 'medium'
    },
    golden_eagle: {
      name: 'Golden Eagle',
      eats: 'bobcats',
      fact: 'Mighty golden eagles spread huge bronze wings soaring above high plains.',
      pluralCap: 'Golden eagles',
      pluralLower: 'golden eagles',
      verbPlural: true,
      tintCss: '#f7ead6',
      accentHex: 0x92400e,
      sizeTier: 'large'
    }
  };

  // Level 1 What-If scenarios preserved verbatim per biome
  var LEVEL1_WHATIF = {
    grassland: {
      grass: {
        question: 'If Grass disappears, what happens to the animals?',
        choices: [
          { text: 'All the animals run out of food!', isCorrect: true },
          { text: 'Nothing changes for frogs or snakes.', isCorrect: false },
          { text: 'Grasshoppers start making sunlight food.', isCorrect: false }
        ],
        explanation: 'Without grass, grasshoppers starve — so frogs and snakes run out of food too!',
        effects: [
          { cardId: 'grass', kind: 'removed', anim: 'sad' },
          { cardId: 'grasshopper', kind: 'starve', anim: 'sad' },
          { cardId: 'frog', kind: 'starve', anim: 'sad' },
          { cardId: 'snake', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [0, 1, 2]
      },
      grasshopper: {
        question: 'If Grasshoppers disappear, what happens next?',
        choices: [
          { text: 'Grass grows more, while frogs & snakes go hungry!', isCorrect: true },
          { text: 'Grass dies because nothing eats it.', isCorrect: false },
          { text: 'Frogs start eating grass instead.', isCorrect: false }
        ],
        explanation: 'Grass grows more without grasshoppers eating it, while frogs and snakes lose their food!',
        effects: [
          { cardId: 'grasshopper', kind: 'removed', anim: 'sad' },
          { cardId: 'grass', kind: 'grow', anim: 'eat' },
          { cardId: 'frog', kind: 'starve', anim: 'sad' },
          { cardId: 'snake', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [0, 1, 2]
      },
      frog: {
        question: 'If Frogs disappear, what happens to the others?',
        choices: [
          { text: 'Too many grasshoppers! Grass shrinks & snakes go hungry.', isCorrect: true },
          { text: 'Grasshoppers disappear and grass grows tall.', isCorrect: false },
          { text: 'Snakes eat grass instead of frogs.', isCorrect: false }
        ],
        explanation: 'Without frogs, grasshoppers multiply and eat more grass — while snakes have no frogs to eat!',
        effects: [
          { cardId: 'frog', kind: 'removed', anim: 'sad' },
          { cardId: 'grasshopper', kind: 'multiply', anim: 'hop' },
          { cardId: 'grass', kind: 'shrink', anim: 'sad' },
          { cardId: 'snake', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [1, 2]
      },
      snake: {
        question: 'If Snakes disappear, what happens to the food chain?',
        choices: [
          { text: 'Too many frogs! Grasshoppers shrink & grass grows.', isCorrect: true },
          { text: 'Frogs disappear too without snakes.', isCorrect: false },
          { text: 'Grasshoppers take over and eat all the frogs.', isCorrect: false }
        ],
        explanation: 'Without snakes, frogs multiply and eat more grasshoppers — letting grass grow taller!',
        effects: [
          { cardId: 'snake', kind: 'removed', anim: 'sad' },
          { cardId: 'frog', kind: 'multiply', anim: 'hop' },
          { cardId: 'grasshopper', kind: 'shrink', anim: 'sad' },
          { cardId: 'grass', kind: 'grow', anim: 'eat' }
        ],
        brokenLinks: [2]
      }
    },
    pond: {
      algae: {
        question: 'If Algae disappear, what happens to the pond animals?',
        choices: [
          { text: 'All the pond animals run out of food!', isCorrect: true },
          { text: 'Fish start making food from sunlight.', isCorrect: false },
          { text: 'Herons stay full without fish.', isCorrect: false }
        ],
        explanation: 'Without algae, shrimp starve — so fish and herons run out of food too!',
        effects: [
          { cardId: 'algae', kind: 'removed', anim: 'sad' },
          { cardId: 'shrimp', kind: 'starve', anim: 'sad' },
          { cardId: 'fish', kind: 'starve', anim: 'sad' },
          { cardId: 'heron', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [0, 1, 2]
      },
      shrimp: {
        question: 'If Shrimp disappear, what happens next?',
        choices: [
          { text: 'Algae grow more, while fish & herons go hungry!', isCorrect: true },
          { text: 'Algae die right away without shrimp.', isCorrect: false },
          { text: 'Herons start eating algae instead.', isCorrect: false }
        ],
        explanation: 'Algae grow thick when nothing eats them, while fish and herons lose their food!',
        effects: [
          { cardId: 'shrimp', kind: 'removed', anim: 'sad' },
          { cardId: 'algae', kind: 'grow', anim: 'eat' },
          { cardId: 'fish', kind: 'starve', anim: 'sad' },
          { cardId: 'heron', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [0, 1, 2]
      },
      fish: {
        question: 'If Fish disappear, what happens to the pond?',
        choices: [
          { text: 'Too many shrimp! Algae shrink & herons go hungry.', isCorrect: true },
          { text: 'Shrimp vanish too and algae grow thick.', isCorrect: false },
          { text: 'Herons eat algae instead of fish.', isCorrect: false }
        ],
        explanation: 'Without fish, shrimp multiply and eat more algae — while herons lose their fish food!',
        effects: [
          { cardId: 'fish', kind: 'removed', anim: 'sad' },
          { cardId: 'shrimp', kind: 'multiply', anim: 'hop' },
          { cardId: 'algae', kind: 'shrink', anim: 'sad' },
          { cardId: 'heron', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [1, 2]
      },
      heron: {
        question: 'If Herons disappear, what happens to the pond?',
        choices: [
          { text: 'Too many fish! Shrimp shrink & algae grow more.', isCorrect: true },
          { text: 'Fish disappear too without herons.', isCorrect: false },
          { text: 'Shrimp eat all the fish instead.', isCorrect: false }
        ],
        explanation: 'Without herons, too many fish eat the shrimp — letting algae grow more!',
        effects: [
          { cardId: 'heron', kind: 'removed', anim: 'sad' },
          { cardId: 'fish', kind: 'multiply', anim: 'hop' },
          { cardId: 'shrimp', kind: 'shrink', anim: 'sad' },
          { cardId: 'algae', kind: 'grow', anim: 'eat' }
        ],
        brokenLinks: [2]
      }
    },
    forest: {
      leaves: {
        question: 'If Leaves disappear, what happens to the forest animals?',
        choices: [
          { text: 'All the forest animals run out of food!', isCorrect: true },
          { text: 'Caterpillars grow bigger without leaves.', isCorrect: false },
          { text: 'Hawks do not need leaves in the forest.', isCorrect: false }
        ],
        explanation: 'Without leaves, caterpillars starve — so small birds and hawks lose their food too!',
        effects: [
          { cardId: 'leaves', kind: 'removed', anim: 'sad' },
          { cardId: 'caterpillar', kind: 'starve', anim: 'sad' },
          { cardId: 'small_bird', kind: 'starve', anim: 'sad' },
          { cardId: 'hawk', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [0, 1, 2]
      },
      caterpillar: {
        question: 'If Caterpillars disappear, what happens next?',
        choices: [
          { text: 'Leaves stay lush, while small birds & hawks go hungry!', isCorrect: true },
          { text: 'Tree leaves vanish right away too.', isCorrect: false },
          { text: 'Small birds start eating hawks instead.', isCorrect: false }
        ],
        explanation: 'Nothing eats the leaves so they stay lush, while small birds and hawks run out of food!',
        effects: [
          { cardId: 'caterpillar', kind: 'removed', anim: 'sad' },
          { cardId: 'leaves', kind: 'grow', anim: 'eat' },
          { cardId: 'small_bird', kind: 'starve', anim: 'sad' },
          { cardId: 'hawk', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [0, 1, 2]
      },
      small_bird: {
        question: 'If Small Birds disappear, what happens to the forest?',
        choices: [
          { text: 'Too many caterpillars! Leaves shrink & hawks go hungry.', isCorrect: true },
          { text: 'Caterpillars vanish and leaves grow wild.', isCorrect: false },
          { text: 'Hawks eat tree leaves instead of birds.', isCorrect: false }
        ],
        explanation: 'Without small birds, caterpillars multiply and eat more leaves — leaving hawks hungry!',
        effects: [
          { cardId: 'small_bird', kind: 'removed', anim: 'sad' },
          { cardId: 'caterpillar', kind: 'multiply', anim: 'hop' },
          { cardId: 'leaves', kind: 'shrink', anim: 'sad' },
          { cardId: 'hawk', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [1, 2]
      },
      hawk: {
        question: 'If Hawks disappear, what happens to the forest?',
        choices: [
          { text: 'Too many small birds! Caterpillars shrink & leaves grow.', isCorrect: true },
          { text: 'Small birds disappear without hawks.', isCorrect: false },
          { text: 'Caterpillars eat all the small birds.', isCorrect: false }
        ],
        explanation: 'Without hawks, small birds multiply and eat more caterpillars — so leaves grow lush!',
        effects: [
          { cardId: 'hawk', kind: 'removed', anim: 'sad' },
          { cardId: 'small_bird', kind: 'multiply', anim: 'hop' },
          { cardId: 'caterpillar', kind: 'shrink', anim: 'sad' },
          { cardId: 'leaves', kind: 'grow', anim: 'eat' }
        ],
        brokenLinks: [2]
      }
    },
    ocean: {
      plankton: {
        question: 'If Plankton disappear, what happens to the ocean animals?',
        choices: [
          { text: 'All the ocean animals run out of food!', isCorrect: true },
          { text: 'Sharks do not depend on plankton.', isCorrect: false },
          { text: 'Krill make their own food from sunlight.', isCorrect: false }
        ],
        explanation: 'Without plankton, krill starve — so small fish and sharks run out of food too!',
        effects: [
          { cardId: 'plankton', kind: 'removed', anim: 'sad' },
          { cardId: 'krill', kind: 'starve', anim: 'sad' },
          { cardId: 'small_fish', kind: 'starve', anim: 'sad' },
          { cardId: 'shark', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [0, 1, 2]
      },
      krill: {
        question: 'If Krill disappear, what happens next?',
        choices: [
          { text: 'Plankton grow more, while small fish & sharks go hungry!', isCorrect: true },
          { text: 'Plankton die right away without krill.', isCorrect: false },
          { text: 'Sharks start eating plankton instead.', isCorrect: false }
        ],
        explanation: 'Plankton multiply when krill stop eating them, while small fish and sharks go hungry!',
        effects: [
          { cardId: 'krill', kind: 'removed', anim: 'sad' },
          { cardId: 'plankton', kind: 'grow', anim: 'eat' },
          { cardId: 'small_fish', kind: 'starve', anim: 'sad' },
          { cardId: 'shark', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [0, 1, 2]
      },
      small_fish: {
        question: 'If Small Fish disappear, what happens to the ocean?',
        choices: [
          { text: 'Too many krill! Plankton shrink & sharks go hungry.', isCorrect: true },
          { text: 'Krill disappear too and plankton grow.', isCorrect: false },
          { text: 'Sharks start eating plankton instead.', isCorrect: false }
        ],
        explanation: 'Without small fish, krill multiply and eat more plankton — while sharks lose their food!',
        effects: [
          { cardId: 'small_fish', kind: 'removed', anim: 'sad' },
          { cardId: 'krill', kind: 'multiply', anim: 'hop' },
          { cardId: 'plankton', kind: 'shrink', anim: 'sad' },
          { cardId: 'shark', kind: 'starve', anim: 'sad' }
        ],
        brokenLinks: [1, 2]
      },
      shark: {
        question: 'If Sharks disappear, what happens to the ocean?',
        choices: [
          { text: 'Too many small fish! Krill shrink & plankton grow.', isCorrect: true },
          { text: 'Small fish disappear without sharks.', isCorrect: false },
          { text: 'Krill eat all the small fish instead.', isCorrect: false }
        ],
        explanation: 'Without sharks, small fish multiply and eat more krill — letting plankton grow more!',
        effects: [
          { cardId: 'shark', kind: 'removed', anim: 'sad' },
          { cardId: 'small_fish', kind: 'multiply', anim: 'hop' },
          { cardId: 'krill', kind: 'shrink', anim: 'sad' },
          { cardId: 'plankton', kind: 'grow', anim: 'eat' }
        ],
        brokenLinks: [2]
      }
    }
  };

  /**
   * Easily editable Biome & Level list.
   * Level 1 keeps each biome's existing chain; new chains follow in order.
   */
  var FOOD_CHAIN_BIOMES = [
    {
      id: 'grassland',
      name: 'Grassland',
      tagline: 'Sunlit meadows, prairies & wild savannas',
      accentCss: '#2d8a3e',
      cardTintCss: '#ebf7ec',
      firstSlotHint: 'Start with the plant',
      winDescription: 'Energy from the sun flows through every step of the grassland chain!',
      levels: [
        {
          id: 'grassland_1',
          number: 1,
          title: 'Sunny Meadow',
          tagline: 'Original meadow food chain',
          chainIds: ['grass', 'grasshopper', 'frog', 'snake'],
          eatsOverrides: { frog: 'insects' },
          customWhatIf: LEVEL1_WHATIF.grassland
        },
        {
          id: 'grassland_2',
          number: 2,
          title: 'Classic Prairie',
          tagline: 'Five-step prairie grassland chain',
          chainIds: ['grass', 'grasshopper', 'shrew', 'garter_snake', 'red_tailed_hawk']
        },
        {
          id: 'grassland_3',
          number: 3,
          title: 'African Savanna',
          tagline: 'Acacia savanna giants & hunters',
          chainIds: ['acacia_tree', 'giraffe', 'lion', 'hyena']
        },
        {
          id: 'grassland_4',
          number: 4,
          title: 'Burrower Chain',
          tagline: 'Prairie burrows & meadow hunters',
          chainIds: ['wildflower_seeds', 'prairie_dog', 'black_footed_ferret', 'coyote']
        },
        {
          id: 'grassland_5',
          number: 5,
          title: 'Grazing Herd Chain',
          tagline: 'Three-step tallgrass prairie chain',
          chainIds: ['tall_grass', 'bison', 'gray_wolf']
        },
        {
          id: 'grassland_6',
          number: 6,
          title: 'Insect-to-Bird Chain',
          tagline: 'Clover field songbirds & falcons',
          chainIds: ['clover', 'beetle', 'meadowlark', 'prairie_falcon']
        },
        {
          id: 'grassland_7',
          number: 7,
          title: 'Small Mammal Chain',
          tagline: 'Swift runners & soaring eagles',
          chainIds: ['grass', 'jackrabbit', 'bobcat', 'golden_eagle']
        }
      ]
    },
    {
      id: 'pond',
      name: 'Pond',
      tagline: 'Lily pads, wetlands & marsh streams',
      accentCss: '#147d9e',
      cardTintCss: '#e4f4fa',
      firstSlotHint: 'Start with the pond producer',
      winDescription: 'Energy from the sun flows through every step of the pond chain!',
      levels: [
        {
          id: 'pond_1',
          number: 1,
          title: 'Sunny Lily Pond',
          tagline: 'Original pond food chain',
          chainIds: ['algae', 'shrimp', 'fish', 'heron'],
          customWhatIf: LEVEL1_WHATIF.pond
        },
        {
          id: 'pond_2',
          number: 2,
          title: 'Classic Marsh',
          tagline: 'Five-step marsh wetland chain',
          chainIds: ['algae', 'mosquito', 'frog', 'water_snake', 'alligator']
        },
        {
          id: 'pond_3',
          number: 3,
          title: 'Bird Predator Chain',
          tagline: 'Cattails to wading marsh giants',
          chainIds: ['cattails', 'snail', 'crawfish', 'heron', 'alligator']
        },
        {
          id: 'pond_4',
          number: 4,
          title: 'Freshwater Surface',
          tagline: 'Sunlit pond surface five-step chain',
          chainIds: ['duckweed', 'tadpole', 'bluegill_fish', 'turtle', 'hawk']
        },
        {
          id: 'pond_5',
          number: 5,
          title: 'Insect Hunter Chain',
          tagline: 'Swamp grass to sleek pond hunters',
          chainIds: ['swamp_grass', 'dragonfly_nymph', 'small_fish', 'river_otter', 'alligator']
        },
        {
          id: 'pond_6',
          number: 6,
          title: 'Detritus / Mudflat',
          tagline: 'Mudflat recyclers starting from dead matter',
          isDetritus: true,
          firstSlotHint: 'Start with dead matter',
          winDescription: 'Recycled energy from dead leaves flows through every step of this detritus chain!',
          chainIds: ['dead_leaves', 'freshwater_shrimp', 'catfish', 'pelican']
        },
        {
          id: 'pond_7',
          number: 7,
          title: 'Mammal Scavenger Chain',
          tagline: 'Water lilies & wetland prowlers',
          chainIds: ['water_lilies', 'marsh_rabbit', 'cottonmouth_snake', 'bobcat']
        }
      ]
    },
    {
      id: 'forest',
      name: 'Forest',
      tagline: 'Tall pines, canopy & woodland trails',
      accentCss: '#236e38',
      cardTintCss: '#e7f2e7',
      firstSlotHint: 'Start with the plant part',
      winDescription: 'Energy from the sun flows through every step of the forest chain!',
      levels: [
        {
          id: 'forest_1',
          number: 1,
          title: 'Sunny Glade',
          tagline: 'Original forest food chain',
          chainIds: ['leaves', 'caterpillar', 'small_bird', 'hawk'],
          customWhatIf: LEVEL1_WHATIF.forest
        },
        {
          id: 'forest_2',
          number: 2,
          title: 'Classic Woodland',
          tagline: 'Five-step oak forest food chain',
          chainIds: ['oak_leaves', 'caterpillar', 'sparrow', 'snake', 'hawk']
        },
        {
          id: 'forest_3',
          number: 3,
          title: 'Nut & Mammal Chain',
          tagline: 'Oak acorns through woodland mammals',
          chainIds: ['acorns', 'squirrel', 'weasel', 'red_fox', 'wolf']
        },
        {
          id: 'forest_4',
          number: 4,
          title: 'Berry Bush Chain',
          tagline: 'Understory berries & night owls',
          chainIds: ['wild_berries', 'field_mouse', 'barn_owl', 'great_horned_owl']
        },
        {
          id: 'forest_5',
          number: 5,
          title: 'Forest Floor (Detritus)',
          tagline: 'Fallen-leaf recyclers on the forest floor',
          isDetritus: true,
          firstSlotHint: 'Start with dead matter',
          winDescription: 'Recycled energy from fallen leaves flows through every step of this detritus chain!',
          chainIds: ['fallen_leaves', 'earthworm', 'robin', 'coopers_hawk']
        },
        {
          id: 'forest_6',
          number: 6,
          title: 'Bark & Browser Chain',
          tagline: 'Three-step big woodland browsers',
          chainIds: ['tree_bark_twigs', 'deer', 'mountain_lion']
        },
        {
          id: 'forest_7',
          number: 7,
          title: 'Nocturnal Insect Chain',
          tagline: 'Moonlit flowers, moths, bats & owls',
          chainIds: ['flowering_plants', 'moth', 'bat', 'owl']
        }
      ]
    },
    {
      id: 'ocean',
      name: 'Ocean',
      tagline: 'Deep sea reef, kelp forest & open waves',
      accentCss: '#0b68a3',
      cardTintCss: '#e1f0fa',
      firstSlotHint: 'Start with the ocean producer',
      winDescription: 'Energy from the sun flows through every step of the ocean chain!',
      levels: [
        {
          id: 'ocean_1',
          number: 1,
          title: 'Sunlit Coral Lagoon',
          tagline: 'Original ocean food chain',
          chainIds: ['plankton', 'krill', 'small_fish', 'shark'],
          customWhatIf: LEVEL1_WHATIF.ocean
        },
        {
          id: 'ocean_2',
          number: 2,
          title: 'Classic Open Ocean',
          tagline: 'Five-step deep blue ocean chain',
          chainIds: ['phytoplankton', 'zooplankton', 'sardine', 'tuna', 'shark']
        },
        {
          id: 'ocean_3',
          number: 3,
          title: 'Polar / Antarctic',
          tagline: 'Icy southern sea five-step chain',
          chainIds: ['phytoplankton', 'krill', 'penguin', 'leopard_seal', 'orca']
        },
        {
          id: 'ocean_4',
          number: 4,
          title: 'Kelp Forest',
          tagline: 'Towering kelp & clever sea otters',
          chainIds: ['kelp', 'sea_urchin', 'sea_otter', 'orca']
        },
        {
          id: 'ocean_5',
          number: 5,
          title: 'Coral Reef',
          tagline: 'Vibrant coral reef swimmers & eels',
          chainIds: ['seaweed', 'parrotfish', 'moray_eel', 'reef_shark']
        },
        {
          id: 'ocean_6',
          number: 6,
          title: 'Deep Sea / Mid-Water',
          tagline: 'Midnight zone recyclers on marine snow',
          isDetritus: true,
          firstSlotHint: 'Start with dead matter',
          winDescription: 'Recycled energy from marine snow flows through every step of this detritus chain!',
          chainIds: ['marine_snow', 'lanternfish', 'squid', 'sperm_whale']
        },
        {
          id: 'ocean_7',
          number: 7,
          title: 'Coastal Surface',
          tagline: 'Fast open-wave five-step hunters',
          chainIds: ['algae', 'copepod', 'flying_fish', 'mahi_mahi', 'marlin']
        }
      ]
    }
  ];

  function resolveLevelObjects(biome, levelSpec) {
    var chain = [];
    var isDetritus = !!(levelSpec.isDetritus);
    for (var i = 0; i < levelSpec.chainIds.length; i++) {
      var sid = levelSpec.chainIds[i];
      var base = FOOD_CHAIN_SPECIES[sid] || {
        name: sid,
        eats: i === 0 ? 'sunlight' : 'food below',
        fact: '',
        pluralCap: sid,
        pluralLower: sid,
        verbPlural: true,
        tintCss: biome.cardTintCss,
        accentHex: 0x2f8f3d
      };
      var eatsOverride = levelSpec.eatsOverrides && levelSpec.eatsOverrides[sid];
      var computedEats = eatsOverride
        ? eatsOverride
        : (i === 0 ? base.eats : (chain[i - 1] ? chain[i - 1].pluralLower : base.eats));
      chain.push({
        id: sid,
        name: base.name,
        eats: computedEats,
        fact: base.fact || '',
        pluralCap: base.pluralCap,
        pluralLower: base.pluralLower,
        verbPlural: base.verbPlural,
        isDetritus: !!(base.isDetritus || (i === 0 && isDetritus)),
        tintCss: base.tintCss || biome.cardTintCss,
        accentHex: base.accentHex || 0x2f8f3d
      });
    }
    return chain;
  }

  // Expose biome.chain alias on Level 1 for backwards compatibility with Home showcase & tests
  for (var bIdx = 0; bIdx < FOOD_CHAIN_BIOMES.length; bIdx++) {
    var bm = FOOD_CHAIN_BIOMES[bIdx];
    bm.chain = resolveLevelObjects(bm, bm.levels[0]);
  }

  global.FOOD_CHAIN_SPECIES = FOOD_CHAIN_SPECIES;
  global.FOOD_CHAIN_BIOMES = FOOD_CHAIN_BIOMES;

  global.FoodChainProgress = (function () {
    var STORAGE_KEY = 'food_chain_builder_completed_v1';
    var DISCOVERED_KEY = 'food_chain_builder_discovered_v1';
    var memorySet = {};
    var discoveredMemory = {};

    function loadDiscoveredMap() {
      var map = {};
      for (var k in discoveredMemory) {
        if (Object.prototype.hasOwnProperty.call(discoveredMemory, k)) {
          map[k] = discoveredMemory[k];
        }
      }
      try {
        if (global.localStorage) {
          var raw = global.localStorage.getItem(DISCOVERED_KEY);
          if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
              for (var key in parsed) {
                if (parsed[key]) map[key] = true;
              }
            }
          }
        }
      } catch (e) {}
      return map;
    }

    function saveDiscoveredMap(map) {
      discoveredMemory = Object.assign({}, map);
      try {
        if (global.localStorage) {
          global.localStorage.setItem(DISCOVERED_KEY, JSON.stringify(map));
        }
      } catch (e) {}
    }

    function markDiscovered(speciesId) {
      if (!speciesId) return;
      var map = loadDiscoveredMap();
      if (map[speciesId]) return;
      map[speciesId] = true;
      saveDiscoveredMap(map);
    }

    function isSpeciesDiscovered(speciesId) {
      if (!speciesId) return false;
      var map = loadDiscoveredMap();
      if (map[speciesId]) return true;
      for (var b = 0; b < FOOD_CHAIN_BIOMES.length; b++) {
        var bm = FOOD_CHAIN_BIOMES[b];
        for (var l = 0; l < bm.levels.length; l++) {
          var lv = bm.levels[l];
          if (lv.chainIds && lv.chainIds.indexOf(speciesId) >= 0 && isLevelCompleted(bm.id, lv.id)) {
            return true;
          }
        }
      }
      return false;
    }

    function getBiomeDiscoveryList(biomeId) {
      var biome = findBiome(biomeId);
      var seen = {};
      var list = [];
      for (var l = 0; l < biome.levels.length; l++) {
        var cids = biome.levels[l].chainIds || [];
        for (var c = 0; c < cids.length; c++) {
          var sid = cids[c];
          if (seen[sid]) continue;
          seen[sid] = true;
          var sp = FOOD_CHAIN_SPECIES[sid] || { name: sid, eats: '', fact: '', tintCss: biome.cardTintCss };
          list.push({
            id: sid,
            name: sp.name,
            eats: sp.eats || '',
            fact: sp.fact || '',
            tintCss: sp.tintCss || biome.cardTintCss,
            discovered: isSpeciesDiscovered(sid)
          });
        }
      }
      list.sort(function (a, b) {
        if (a.discovered !== b.discovered) return a.discovered ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      return list;
    }

    function loadMap() {
      var map = {};
      for (var k in memorySet) {
        if (Object.prototype.hasOwnProperty.call(memorySet, k)) {
          map[k] = memorySet[k];
        }
      }
      try {
        if (global.localStorage) {
          var raw = global.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
              for (var key in parsed) {
                if (parsed[key]) {
                  map[key] = true;
                }
              }
            }
          }
        }
      } catch (e) {}
      return map;
    }

    function saveMap(map) {
      memorySet = Object.assign({}, map);
      try {
        if (global.localStorage) {
          global.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
        }
      } catch (e) {}
    }

    function findBiome(biomeId) {
      for (var i = 0; i < FOOD_CHAIN_BIOMES.length; i++) {
        if (FOOD_CHAIN_BIOMES[i].id === biomeId) return FOOD_CHAIN_BIOMES[i];
      }
      return FOOD_CHAIN_BIOMES[0];
    }

    function isLevelCompleted(biomeId, levelId) {
      var map = loadMap();
      if (map[levelId]) return true;
      var biome = findBiome(biomeId);
      if (biome && biome.levels[0] && biome.levels[0].id === levelId && map[biomeId]) {
        return true;
      }
      return false;
    }

    function isLevelUnlocked(biomeId, levelIndex) {
      if (!levelIndex || levelIndex <= 0) return true;
      var biome = findBiome(biomeId);
      var prev = biome.levels[levelIndex - 1];
      return prev ? isLevelCompleted(biomeId, prev.id) : true;
    }

    return {
      isLevelCompleted: isLevelCompleted,
      isLevelUnlocked: isLevelUnlocked,
      isCompleted: function (biomeId) {
        var biome = findBiome(biomeId);
        return isLevelCompleted(biomeId, biome.levels[0].id);
      },
      markCompleted: function (biomeId, levelId) {
        var map = loadMap();
        var biome = findBiome(biomeId);
        var targetLevelId = levelId || (biome.levels[0] && biome.levels[0].id);
        if (targetLevelId) {
          map[targetLevelId] = true;
        }
        if (!targetLevelId || (biome.levels[0] && biome.levels[0].id === targetLevelId)) {
          map[biomeId] = true;
        }
        saveMap(map);
        for (var l = 0; l < biome.levels.length; l++) {
          if (biome.levels[l].id === targetLevelId) {
            var cids = biome.levels[l].chainIds || [];
            for (var c = 0; c < cids.length; c++) {
              markDiscovered(cids[c]);
            }
            break;
          }
        }
      },
      markDiscovered: markDiscovered,
      isSpeciesDiscovered: isSpeciesDiscovered,
      getBiomeDiscoveryList: getBiomeDiscoveryList,
      getBiomeCompletedCount: function (biomeId) {
        var biome = findBiome(biomeId);
        var count = 0;
        for (var i = 0; i < biome.levels.length; i++) {
          if (isLevelCompleted(biome.id, biome.levels[i].id)) count += 1;
        }
        return count;
      },
      getBiomeTotalCount: function (biomeId) {
        var biome = findBiome(biomeId);
        return biome.levels.length;
      },
      getCompletedCount: function () {
        var count = 0;
        for (var i = 0; i < FOOD_CHAIN_BIOMES.length; i++) {
          var b = FOOD_CHAIN_BIOMES[i];
          if (isLevelCompleted(b.id, b.levels[0].id)) {
            count += 1;
          }
        }
        return count;
      },
      getTotalStarsEarned: function () {
        var count = 0;
        for (var i = 0; i < FOOD_CHAIN_BIOMES.length; i++) {
          var b = FOOD_CHAIN_BIOMES[i];
          for (var l = 0; l < b.levels.length; l++) {
            if (isLevelCompleted(b.id, b.levels[l].id)) count += 1;
          }
        }
        return count;
      },
      getTotalLevelCount: function () {
        var total = 0;
        for (var i = 0; i < FOOD_CHAIN_BIOMES.length; i++) {
          total += FOOD_CHAIN_BIOMES[i].levels.length;
        }
        return total;
      }
    };
  })();

  global.FoodChainConfig = (function () {
    var biomes = FOOD_CHAIN_BIOMES;

    function buildCorrectReason(item, order, isDetritusChain) {
      var verbDo = item.verbPlural ? 'use' : 'uses';
      if (order === 0) {
        if (isDetritusChain || item.isDetritus) {
          return 'Nice! ' + item.pluralCap + ' is dead organic matter that starts a detritus chain!';
        }
        return 'Nice! ' + item.pluralCap + ' ' + verbDo + ' sunlight to make food!';
      }
      return 'Great! ' + item.pluralCap + ' eat ' + item.eats + '!';
    }

    function buildWrongReasons(chain, item, order, isDetritusChain) {
      var reasons = {};
      var dont = item.verbPlural ? "don't" : "doesn't";
      var pron = item.verbPlural ? 'They' : 'It';
      var verbUse = item.verbPlural ? 'use' : 'uses';
      var baseDetritus = !!(isDetritusChain || chain[0].isDetritus);

      for (var slotIdx = 0; slotIdx < chain.length; slotIdx++) {
        if (slotIdx === order) continue;
        if (order === 0) {
          if (item.isDetritus || baseDetritus) {
            if (slotIdx === 1) {
              reasons[slotIdx] =
                item.pluralCap + ' ' + dont + ' eat anything. Dead matter starts the chain in box 1!';
            } else {
              var eatenD = chain[slotIdx - 1];
              reasons[slotIdx] =
                item.pluralCap + ' ' + dont + ' eat ' + eatenD.pluralLower + '. Dead matter starts in box 1!';
            }
          } else if (slotIdx === 1) {
            reasons[slotIdx] =
              item.pluralCap + ' ' + dont + ' eat anything. ' + pron + ' ' + verbUse + ' sunlight to make food in box 1!';
          } else {
            var eatenAtSlot = chain[slotIdx - 1];
            reasons[slotIdx] =
              item.pluralCap + ' ' + dont + ' eat ' + eatenAtSlot.pluralLower + '. ' + pron + ' ' + verbUse + ' sunlight to make food in box 1!';
          }
        } else if (slotIdx === 0) {
          if (baseDetritus) {
            reasons[slotIdx] = item.pluralCap + " aren't dead matter. They eat " + item.eats + '!';
          } else {
            reasons[slotIdx] = item.pluralCap + " don't make food from sunlight. They eat " + item.eats + '!';
          }
        } else {
          var foodBelow = chain[slotIdx - 1];
          if (foodBelow.id === item.id) {
            if (order < chain.length - 1) {
              var predator = chain[order + 1];
              reasons[slotIdx] =
                item.pluralCap + " don't eat other " + item.pluralLower + '. They eat ' + item.eats + ', and ' + predator.pluralLower + ' eat ' + item.pluralLower + '!';
            } else {
              reasons[slotIdx] = item.pluralCap + " don't eat other " + item.pluralLower + '. They eat ' + item.eats + '!';
            }
          } else {
            reasons[slotIdx] = item.pluralCap + " don't eat " + foodBelow.pluralLower + '. They eat ' + item.eats + '!';
          }
        }
      }
      return reasons;
    }

    function buildGeneratedWhatIf(chain, item, order, isDetritusChain) {
      var n = chain.length;
      var lastIdx = n - 1;
      var baseDetritus = !!(isDetritusChain || chain[0].isDetritus);
      var effects = [{ cardId: item.id, kind: 'removed', anim: 'sad' }];
      var brokenLinks = [];

      if (order === 0) {
        for (var s = 1; s < n; s++) {
          effects.push({ cardId: chain[s].id, kind: 'starve', anim: 'sad' });
          brokenLinks.push(s - 1);
        }
        return {
          question: 'If ' + item.pluralCap + ' disappear, what happens next?',
          choices: [
            { text: 'All the animals up the chain run out of food!', isCorrect: true },
            { text: chain[lastIdx].pluralCap + ' do not depend on ' + item.pluralLower + '.', isCorrect: false },
            { text: chain[1].pluralCap + ' start making their own food instead.', isCorrect: false }
          ],
          explanation: baseDetritus
            ? ('Without ' + item.pluralLower + ', ' + chain[1].pluralLower + ' starve — so every consumer above loses food too!')
            : ('Without ' + item.pluralLower + ', ' + chain[1].pluralLower + ' starve — so every animal up the chain runs out of food too!'),
          effects: effects,
          brokenLinks: brokenLinks
        };
      }

      if (order === lastIdx) {
        var prey = chain[lastIdx - 1];
        var baseItem = chain[lastIdx - 2];
        effects.push({ cardId: prey.id, kind: 'multiply', anim: 'hop' });
        if (baseItem) {
          effects.push({ cardId: baseItem.id, kind: 'shrink', anim: 'sad' });
        }
        for (var k = lastIdx - 3; k >= 0; k--) {
          var stepDist = (lastIdx - 1) - k;
          var odd = stepDist % 2 === 1;
          effects.push({
            cardId: chain[k].id,
            kind: odd ? 'shrink' : 'grow',
            anim: odd ? 'sad' : (k === 0 ? 'eat' : 'hop')
          });
        }
        brokenLinks.push(lastIdx - 1);
        return {
          question: 'If ' + item.pluralCap + ' disappear, what happens to the chain?',
          choices: [
            { text: 'Too many ' + prey.pluralLower + '! ' + baseItem.pluralCap + ' shrink.', isCorrect: true },
            { text: prey.pluralCap + ' disappear too without ' + item.pluralLower + '.', isCorrect: false },
            { text: baseItem.pluralCap + ' start hunting ' + prey.pluralLower + '.', isCorrect: false }
          ],
          explanation: 'Without ' + item.pluralLower + ', ' + prey.pluralLower + ' multiply and eat much more ' + baseItem.pluralLower + '!',
          effects: effects,
          brokenLinks: brokenLinks
        };
      }

      // Middle consumer removed (1 <= order < lastIdx)
      var directBelow = chain[order - 1];
      var directAbove = chain[order + 1];
      var topPred = chain[lastIdx];

      for (var d = order - 1; d >= 0; d--) {
        var belowDist = order - d; // 1 = directBelow grows; 2 = shrinks; 3 = grows
        var isGrow = belowDist % 2 === 1;
        effects.push({
          cardId: chain[d].id,
          kind: isGrow ? (d === 0 ? 'grow' : 'multiply') : 'shrink',
          anim: isGrow ? (d === 0 ? 'eat' : 'hop') : 'sad'
        });
      }
      brokenLinks.push(order - 1);
      for (var a = order + 1; a < n; a++) {
        effects.push({ cardId: chain[a].id, kind: 'starve', anim: 'sad' });
        brokenLinks.push(a - 1);
      }

      var growDesc = (order === 1 && baseDetritus)
        ? (directBelow.pluralCap + ' pile up unused')
        : (directBelow.pluralCap + (directBelow.verbPlural ? ' grow more' : ' grows more'));
      var aboveDesc = (order + 1 === lastIdx)
        ? (directAbove.pluralLower + ' go hungry!')
        : (directAbove.pluralLower + ' & ' + topPred.pluralLower + ' go hungry!');

      return {
        question: 'If ' + item.pluralCap + ' disappear, what happens next?',
        choices: [
          { text: growDesc + ', while ' + aboveDesc, isCorrect: true },
          { text: directBelow.pluralCap + ' vanish right away too.', isCorrect: false },
          { text: directAbove.pluralCap + ' start eating sunlight instead.', isCorrect: false }
        ],
        explanation: growDesc + ' without ' + item.pluralLower + ' eating it, while ' + aboveDesc,
        effects: effects,
        brokenLinks: brokenLinks
      };
    }

    function getBiomeList() {
      return biomes.slice();
    }

    function getBiomeLevels(biomeId) {
      var biome = biomes[0];
      for (var i = 0; i < biomes.length; i++) {
        if (biomes[i].id === biomeId) {
          biome = biomes[i];
          break;
        }
      }
      return biome.levels.slice();
    }

    function getBiomeLevel(biomeId, levelIdOrNum) {
      var biome = biomes[0];
      for (var i = 0; i < biomes.length; i++) {
        if (biomes[i].id === biomeId) {
          biome = biomes[i];
          break;
        }
      }
      var levelSpec = biome.levels[0];
      if (levelIdOrNum !== undefined && levelIdOrNum !== null) {
        for (var j = 0; j < biome.levels.length; j++) {
          if (biome.levels[j].id === levelIdOrNum || biome.levels[j].number === levelIdOrNum) {
            levelSpec = biome.levels[j];
            break;
          }
        }
      }

      var chain = resolveLevelObjects(biome, levelSpec);
      var isDetritus = !!(levelSpec.isDetritus || (chain[0] && chain[0].isDetritus));
      var effectiveBiome = Object.assign({}, biome, {
        levelId: levelSpec.id,
        levelNumber: levelSpec.number,
        levelTitle: levelSpec.title,
        levelTagline: levelSpec.tagline,
        isDetritus: isDetritus,
        firstSlotHint: levelSpec.firstSlotHint || (isDetritus ? 'Start with dead matter' : biome.firstSlotHint),
        winDescription: levelSpec.winDescription || biome.winDescription,
        chain: chain
      });

      var cards = [];
      var whatIfMap = {};
      for (var c = 0; c < chain.length; c++) {
        var item = chain[c];
        cards.push({
          id: item.id,
          name: item.name,
          eats: item.eats,
          fact: item.fact || '',
          isDetritus: !!item.isDetritus,
          tintCss: item.tintCss,
          accentHex: item.accentHex,
          order: c,
          correctReason: buildCorrectReason(item, c, isDetritus),
          wrongReasons: buildWrongReasons(chain, item, c, isDetritus)
        });
        whatIfMap[item.id] = (levelSpec.customWhatIf && levelSpec.customWhatIf[item.id])
          ? levelSpec.customWhatIf[item.id]
          : buildGeneratedWhatIf(chain, item, c, isDetritus);
      }
      return { biome: effectiveBiome, level: levelSpec, cards: cards, whatIfMap: whatIfMap };
    }

    function getSpeciesSizeInfo(speciesId) {
      var sp = FOOD_CHAIN_SPECIES[speciesId];
      var tier = (sp && sp.sizeTier && SIZE_TIERS[sp.sizeTier]) ? sp.sizeTier : 'medium';
      var ratio = SIZE_TIERS[tier];
      var pct = Math.round(ratio * 100);
      var labelMap = {
        tiny: 'Tiny',
        small: 'Small',
        plant: 'Plant',
        medium: 'Medium',
        large: 'Large',
        giant: 'Giant'
      };
      return {
        tier: tier,
        fillRatio: ratio,
        fillPercent: pct,
        size: Math.round(ratio * PLATFORM_WORLD_SIZE * 1000) / 1000,
        label: (labelMap[tier] || 'Medium') + ' (' + pct + '%)',
        tinyAnimalBubble: false
      };
    }

    function getSpeciesRelativeSize(speciesId) {
      return getSpeciesSizeInfo(speciesId).size;
    }

    return {
      SIZE_TIERS: SIZE_TIERS,
      getBiomeList: getBiomeList,
      getBiomeLevels: getBiomeLevels,
      getBiomeLevel: getBiomeLevel,
      getSpeciesSizeInfo: getSpeciesSizeInfo,
      getSpeciesRelativeSize: getSpeciesRelativeSize
    };
  })();
})(window);
