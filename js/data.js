/**
 * Unified list of all 4 biome food chains (from producer to top eater).
 * Every biome uses the exact same GameScene and "What if?" logic driven by this list.
 * To replace emoji placeholder art with custom sprites later:
 * 1) Preload each sprite using `imageKey`.
 * 2) Swap the emoji Text object in GameScene with an Image sprite.
 */
window.FOOD_CHAIN_BIOMES = [
  {
    id: 'grassland',
    name: 'Grassland',
    icon: '🌾',
    skyColor: '#5CC4FF',
    accentColor: 0x39b54a,
    tintHex: 0xeefbe7,
    hasLivingWorld: true,
    firstSlotHint: 'Start with the plant',
    winDescription: 'Energy from the sun flows through\nevery step of the grassland chain!',
    chain: [
      {
        id: 'grass',
        name: 'Grass',
        emoji: '🌱',
        eats: 'sunlight (to make its own food)',
        pluralCap: 'Grass',
        pluralLower: 'grass',
        verbPlural: false,
        artVariant: 'grass',
        tintHex: 0xeafbe7,
        badgeColor: 0x39b54a,
        whatIf: {
          question: 'If Grass disappears, what happens to the animals?',
          choices: [
            { text: 'All the animals run out of food!', isCorrect: true },
            { text: 'Nothing changes for frogs or snakes.', isCorrect: false },
            { text: 'Grasshoppers start making sunlight food.', isCorrect: false },
          ],
          explanation:
            'Without grass, grasshoppers starve — so frogs and snakes run out of food too!',
          effects: [
            { cardId: 'grass', kind: 'removed', badge: 'Removed' },
            { cardId: 'grasshopper', kind: 'starve', badge: 'No food!' },
            { cardId: 'frog', kind: 'starve', badge: 'No food!' },
            { cardId: 'snake', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [0, 1, 2],
        },
      },
      {
        id: 'grasshopper',
        name: 'Grasshopper',
        emoji: '🦗',
        eats: 'grass',
        pluralCap: 'Grasshoppers',
        pluralLower: 'grasshoppers',
        verbPlural: true,
        artVariant: 'default',
        tintHex: 0xf4fae0,
        badgeColor: 0x7cb518,
        whatIf: {
          question: 'If Grasshoppers disappear, what happens next?',
          choices: [
            { text: 'Grass grows more, while frogs & snakes go hungry!', isCorrect: true },
            { text: 'Grass dies because nothing eats it.', isCorrect: false },
            { text: 'Frogs start eating grass instead.', isCorrect: false },
          ],
          explanation:
            'Grass grows more without grasshoppers eating it, while frogs and snakes lose their food!',
          effects: [
            { cardId: 'grasshopper', kind: 'removed', badge: 'Removed' },
            { cardId: 'grass', kind: 'grow', badge: 'Grows more!' },
            { cardId: 'frog', kind: 'starve', badge: 'No food!' },
            { cardId: 'snake', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [0, 1, 2],
        },
      },
      {
        id: 'frog',
        name: 'Frog',
        emoji: '🐸',
        eats: 'insects',
        pluralCap: 'Frogs',
        pluralLower: 'frogs',
        verbPlural: true,
        artVariant: 'default',
        tintHex: 0xe6fbf4,
        badgeColor: 0x1fb584,
        whatIf: {
          question: 'If Frogs disappear, what happens to the others?',
          choices: [
            { text: 'Too many grasshoppers! Grass shrinks & snakes go hungry.', isCorrect: true },
            { text: 'Grasshoppers disappear and grass grows tall.', isCorrect: false },
            { text: 'Snakes eat grass instead of frogs.', isCorrect: false },
          ],
          explanation:
            'Without frogs, grasshoppers multiply and eat more grass — while snakes have no frogs to eat!',
          effects: [
            { cardId: 'frog', kind: 'removed', badge: 'Removed' },
            { cardId: 'grasshopper', kind: 'multiply', badge: 'Too many!' },
            { cardId: 'grass', kind: 'shrink', badge: 'Eaten more!' },
            { cardId: 'snake', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [1, 2],
        },
      },
      {
        id: 'snake',
        name: 'Snake',
        emoji: '🐍',
        eats: 'frogs',
        pluralCap: 'Snakes',
        pluralLower: 'snakes',
        verbPlural: true,
        artVariant: 'default',
        tintHex: 0xfff5e4,
        badgeColor: 0xf59e0b,
        whatIf: {
          question: 'If Snakes disappear, what happens to the food chain?',
          choices: [
            { text: 'Too many frogs! Grasshoppers shrink & grass grows.', isCorrect: true },
            { text: 'Frogs disappear too without snakes.', isCorrect: false },
            { text: 'Grasshoppers take over and eat all the frogs.', isCorrect: false },
          ],
          explanation:
            'Without snakes, frogs multiply and eat more grasshoppers — letting grass grow taller!',
          effects: [
            { cardId: 'snake', kind: 'removed', badge: 'Removed' },
            { cardId: 'frog', kind: 'multiply', badge: 'Too many!' },
            { cardId: 'grasshopper', kind: 'shrink', badge: 'Eaten more!' },
            { cardId: 'grass', kind: 'grow', badge: 'Grows more!' },
          ],
          brokenLinks: [2],
        },
      },
    ],
  },
  {
    id: 'pond',
    name: 'Pond',
    icon: '🪷',
    skyColor: '#66D0FF',
    accentColor: 0x1ea8c6,
    tintHex: 0xe6f8fd,
    firstSlotHint: 'Start with the pond producer',
    winDescription: 'Energy from the sun flows through\nevery step of the pond chain!',
    chain: [
      {
        id: 'algae',
        name: 'Algae',
        emoji: '🌿',
        eats: 'sunlight (to make its own food)',
        pluralCap: 'Algae',
        pluralLower: 'algae',
        verbPlural: true,
        artVariant: 'pond_plant',
        tintHex: 0xe3f9ec,
        badgeColor: 0x26a96c,
        whatIf: {
          question: 'If Algae disappear, what happens to the pond animals?',
          choices: [
            { text: 'All the pond animals run out of food!', isCorrect: true },
            { text: 'Fish start making food from sunlight.', isCorrect: false },
            { text: 'Herons stay full without fish.', isCorrect: false },
          ],
          explanation:
            'Without algae, shrimp starve — so fish and herons run out of food too!',
          effects: [
            { cardId: 'algae', kind: 'removed', badge: 'Removed' },
            { cardId: 'shrimp', kind: 'starve', badge: 'No food!' },
            { cardId: 'fish', kind: 'starve', badge: 'No food!' },
            { cardId: 'heron', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [0, 1, 2],
        },
      },
      {
        id: 'shrimp',
        name: 'Shrimp',
        emoji: '🦐',
        eats: 'algae',
        pluralCap: 'Shrimp',
        pluralLower: 'shrimp',
        verbPlural: true,
        artVariant: 'shrimp',
        tintHex: 0xfff1eb,
        badgeColor: 0xf97316,
        whatIf: {
          question: 'If Shrimp disappear, what happens next?',
          choices: [
            { text: 'Algae grow more, while fish & herons go hungry!', isCorrect: true },
            { text: 'Algae die right away without shrimp.', isCorrect: false },
            { text: 'Herons start eating algae instead.', isCorrect: false },
          ],
          explanation:
            'Algae grow thick when nothing eats them, while fish and herons lose their food!',
          effects: [
            { cardId: 'shrimp', kind: 'removed', badge: 'Removed' },
            { cardId: 'algae', kind: 'grow', badge: 'Grows more!' },
            { cardId: 'fish', kind: 'starve', badge: 'No food!' },
            { cardId: 'heron', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [0, 1, 2],
        },
      },
      {
        id: 'fish',
        name: 'Fish',
        emoji: '🐟',
        eats: 'shrimp',
        pluralCap: 'Fish',
        pluralLower: 'fish',
        verbPlural: true,
        artVariant: 'pond_fish',
        tintHex: 0xe3f4fe,
        badgeColor: 0x0284c7,
        whatIf: {
          question: 'If Fish disappear, what happens to the pond?',
          choices: [
            { text: 'Too many shrimp! Algae shrink & herons go hungry.', isCorrect: true },
            { text: 'Shrimp vanish too and algae grow thick.', isCorrect: false },
            { text: 'Herons eat algae instead of fish.', isCorrect: false },
          ],
          explanation:
            'Without fish, shrimp multiply and eat more algae — while herons lose their fish food!',
          effects: [
            { cardId: 'fish', kind: 'removed', badge: 'Removed' },
            { cardId: 'shrimp', kind: 'multiply', badge: 'Too many!' },
            { cardId: 'algae', kind: 'shrink', badge: 'Eaten more!' },
            { cardId: 'heron', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [1, 2],
        },
      },
      {
        id: 'heron',
        name: 'Heron',
        emoji: '🐦',
        eats: 'fish',
        pluralCap: 'Herons',
        pluralLower: 'herons',
        verbPlural: true,
        artVariant: 'heron',
        tintHex: 0xe2ecff,
        badgeColor: 0x3b82f6,
        whatIf: {
          question: 'If Herons disappear, what happens to the pond?',
          choices: [
            { text: 'Too many fish! Shrimp shrink & algae grow more.', isCorrect: true },
            { text: 'Fish disappear too without herons.', isCorrect: false },
            { text: 'Shrimp eat all the fish instead.', isCorrect: false },
          ],
          explanation:
            'Without herons, too many fish eat the shrimp — letting algae grow more!',
          effects: [
            { cardId: 'heron', kind: 'removed', badge: 'Removed' },
            { cardId: 'fish', kind: 'multiply', badge: 'Too many!' },
            { cardId: 'shrimp', kind: 'shrink', badge: 'Eaten more!' },
            { cardId: 'algae', kind: 'grow', badge: 'Grows more!' },
          ],
          brokenLinks: [2],
        },
      },
    ],
  },
  {
    id: 'forest',
    name: 'Forest',
    icon: '🌲',
    skyColor: '#69C8EB',
    accentColor: 0x2e9e4b,
    tintHex: 0xeaf9ea,
    firstSlotHint: 'Start with the plant part',
    winDescription: 'Energy from the sun flows through\nevery step of the forest chain!',
    chain: [
      {
        id: 'leaves',
        name: 'Leaves',
        emoji: '🍃',
        eats: 'sunlight (to make food)',
        pluralCap: 'Leaves',
        pluralLower: 'leaves',
        verbPlural: true,
        artVariant: 'leaves',
        tintHex: 0xe8faea,
        badgeColor: 0x2da84e,
        whatIf: {
          question: 'If Leaves disappear, what happens to the forest animals?',
          choices: [
            { text: 'All the forest animals run out of food!', isCorrect: true },
            { text: 'Caterpillars grow bigger without leaves.', isCorrect: false },
            { text: 'Hawks do not need leaves in the forest.', isCorrect: false },
          ],
          explanation:
            'Without leaves, caterpillars starve — so small birds and hawks lose their food too!',
          effects: [
            { cardId: 'leaves', kind: 'removed', badge: 'Removed' },
            { cardId: 'caterpillar', kind: 'starve', badge: 'No food!' },
            { cardId: 'small_bird', kind: 'starve', badge: 'No food!' },
            { cardId: 'hawk', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [0, 1, 2],
        },
      },
      {
        id: 'caterpillar',
        name: 'Caterpillar',
        emoji: '🐛',
        eats: 'leaves',
        pluralCap: 'Caterpillars',
        pluralLower: 'caterpillars',
        verbPlural: true,
        artVariant: 'default',
        tintHex: 0xf4fae0,
        badgeColor: 0x65a30d,
        whatIf: {
          question: 'If Caterpillars disappear, what happens next?',
          choices: [
            { text: 'Leaves stay lush, while small birds & hawks go hungry!', isCorrect: true },
            { text: 'Tree leaves vanish right away too.', isCorrect: false },
            { text: 'Small birds start eating hawks instead.', isCorrect: false },
          ],
          explanation:
            'Nothing eats the leaves so they stay lush, while small birds and hawks run out of food!',
          effects: [
            { cardId: 'caterpillar', kind: 'removed', badge: 'Removed' },
            { cardId: 'leaves', kind: 'grow', badge: 'Grows more!' },
            { cardId: 'small_bird', kind: 'starve', badge: 'No food!' },
            { cardId: 'hawk', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [0, 1, 2],
        },
      },
      {
        id: 'small_bird',
        name: 'Small Bird',
        emoji: '🐦',
        eats: 'caterpillars',
        pluralCap: 'Small birds',
        pluralLower: 'small birds',
        verbPlural: true,
        artVariant: 'small_bird',
        tintHex: 0xfff5dc,
        badgeColor: 0xd97706,
        whatIf: {
          question: 'If Small Birds disappear, what happens to the forest?',
          choices: [
            { text: 'Too many caterpillars! Leaves shrink & hawks go hungry.', isCorrect: true },
            { text: 'Caterpillars vanish and leaves grow wild.', isCorrect: false },
            { text: 'Hawks eat tree leaves instead of birds.', isCorrect: false },
          ],
          explanation:
            'Without small birds, caterpillars multiply and eat more leaves — leaving hawks hungry!',
          effects: [
            { cardId: 'small_bird', kind: 'removed', badge: 'Removed' },
            { cardId: 'caterpillar', kind: 'multiply', badge: 'Too many!' },
            { cardId: 'leaves', kind: 'shrink', badge: 'Eaten more!' },
            { cardId: 'hawk', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [1, 2],
        },
      },
      {
        id: 'hawk',
        name: 'Hawk',
        emoji: '🦅',
        eats: 'small birds',
        pluralCap: 'Hawks',
        pluralLower: 'hawks',
        verbPlural: true,
        artVariant: 'default',
        tintHex: 0xf9efe6,
        badgeColor: 0xb45309,
        whatIf: {
          question: 'If Hawks disappear, what happens to the forest?',
          choices: [
            { text: 'Too many small birds! Caterpillars shrink & leaves grow.', isCorrect: true },
            { text: 'Small birds disappear without hawks.', isCorrect: false },
            { text: 'Caterpillars eat all the small birds.', isCorrect: false },
          ],
          explanation:
            'Without hawks, small birds multiply and eat more caterpillars — so leaves grow lush!',
          effects: [
            { cardId: 'hawk', kind: 'removed', badge: 'Removed' },
            { cardId: 'small_bird', kind: 'multiply', badge: 'Too many!' },
            { cardId: 'caterpillar', kind: 'shrink', badge: 'Eaten more!' },
            { cardId: 'leaves', kind: 'grow', badge: 'Grows more!' },
          ],
          brokenLinks: [2],
        },
      },
    ],
  },
  {
    id: 'ocean',
    name: 'Ocean',
    icon: '🌊',
    skyColor: '#25B6E8',
    accentColor: 0x0284c7,
    tintHex: 0xe2f5ff,
    firstSlotHint: 'Start with the ocean producer',
    winDescription: 'Energy from the sun flows through\nevery step of the ocean chain!',
    chain: [
      {
        id: 'plankton',
        name: 'Plankton',
        emoji: '🦠',
        eats: 'sunlight (to make its own food)',
        pluralCap: 'Plankton',
        pluralLower: 'plankton',
        verbPlural: true,
        artVariant: 'plankton',
        tintHex: 0xe0fbf6,
        badgeColor: 0x0d9488,
        whatIf: {
          question: 'If Plankton disappear, what happens to the ocean animals?',
          choices: [
            { text: 'All the ocean animals run out of food!', isCorrect: true },
            { text: 'Sharks do not depend on plankton.', isCorrect: false },
            { text: 'Krill make their own food from sunlight.', isCorrect: false },
          ],
          explanation:
            'Without plankton, krill starve — so small fish and sharks run out of food too!',
          effects: [
            { cardId: 'plankton', kind: 'removed', badge: 'Removed' },
            { cardId: 'krill', kind: 'starve', badge: 'No food!' },
            { cardId: 'small_fish', kind: 'starve', badge: 'No food!' },
            { cardId: 'shark', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [0, 1, 2],
        },
      },
      {
        id: 'krill',
        name: 'Krill',
        emoji: '🦐',
        eats: 'plankton',
        pluralCap: 'Krill',
        pluralLower: 'krill',
        verbPlural: true,
        artVariant: 'krill',
        tintHex: 0xffeff2,
        badgeColor: 0xe11d48,
        whatIf: {
          question: 'If Krill disappear, what happens next?',
          choices: [
            { text: 'Plankton grow more, while small fish & sharks go hungry!', isCorrect: true },
            { text: 'Plankton die right away without krill.', isCorrect: false },
            { text: 'Sharks start eating plankton instead.', isCorrect: false },
          ],
          explanation:
            'Plankton multiply when krill stop eating them, while small fish and sharks go hungry!',
          effects: [
            { cardId: 'krill', kind: 'removed', badge: 'Removed' },
            { cardId: 'plankton', kind: 'grow', badge: 'Grows more!' },
            { cardId: 'small_fish', kind: 'starve', badge: 'No food!' },
            { cardId: 'shark', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [0, 1, 2],
        },
      },
      {
        id: 'small_fish',
        name: 'Small Fish',
        emoji: '🐟',
        eats: 'krill',
        pluralCap: 'Small fish',
        pluralLower: 'small fish',
        verbPlural: true,
        artVariant: 'small_fish',
        tintHex: 0xe0f2fe,
        badgeColor: 0x0ea5e9,
        whatIf: {
          question: 'If Small Fish disappear, what happens to the ocean?',
          choices: [
            { text: 'Too many krill! Plankton shrink & sharks go hungry.', isCorrect: true },
            { text: 'Krill disappear too and plankton grow.', isCorrect: false },
            { text: 'Sharks start eating plankton instead.', isCorrect: false },
          ],
          explanation:
            'Without small fish, krill multiply and eat more plankton — while sharks lose their food!',
          effects: [
            { cardId: 'small_fish', kind: 'removed', badge: 'Removed' },
            { cardId: 'krill', kind: 'multiply', badge: 'Too many!' },
            { cardId: 'plankton', kind: 'shrink', badge: 'Eaten more!' },
            { cardId: 'shark', kind: 'starve', badge: 'No food!' },
          ],
          brokenLinks: [1, 2],
        },
      },
      {
        id: 'shark',
        name: 'Shark',
        emoji: '🦈',
        eats: 'small fish',
        pluralCap: 'Sharks',
        pluralLower: 'sharks',
        verbPlural: true,
        artVariant: 'default',
        tintHex: 0xe8eef8,
        badgeColor: 0x475569,
        whatIf: {
          question: 'If Sharks disappear, what happens to the ocean?',
          choices: [
            { text: 'Too many small fish! Krill shrink & plankton grow.', isCorrect: true },
            { text: 'Small fish disappear without sharks.', isCorrect: false },
            { text: 'Krill eat all the small fish instead.', isCorrect: false },
          ],
          explanation:
            'Without sharks, small fish multiply and eat more krill — letting plankton grow more!',
          effects: [
            { cardId: 'shark', kind: 'removed', badge: 'Removed' },
            { cardId: 'small_fish', kind: 'multiply', badge: 'Too many!' },
            { cardId: 'krill', kind: 'shrink', badge: 'Eaten more!' },
            { cardId: 'plankton', kind: 'grow', badge: 'Grows more!' },
          ],
          brokenLinks: [2],
        },
      },
    ],
  },
];

/**
 * Convenience reference to the Grassland organisms list (used by existing helpers/checks).
 */
window.FOOD_CHAIN_ANIMALS = window.FOOD_CHAIN_BIOMES[0].chain;

/**
 * Tracks completed biome stars locally with safe in-memory fallback.
 */
window.FoodChainProgress = (function () {
  var STORAGE_KEY = 'food_chain_builder_completed_v1';
  var memorySet = {};

  function loadMap() {
    var map = {};
    for (var k in memorySet) {
      if (Object.prototype.hasOwnProperty.call(memorySet, k)) map[k] = memorySet[k];
    }
    try {
      if (window.localStorage) {
        var raw = window.localStorage.getItem(STORAGE_KEY);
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

  function saveMap(map) {
    memorySet = Object.assign({}, map);
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
      }
    } catch (e) {}
  }

  return {
    isCompleted: function (biomeId) {
      return Boolean(loadMap()[biomeId]);
    },
    markCompleted: function (biomeId) {
      var map = loadMap();
      map[biomeId] = true;
      saveMap(map);
    },
    getCompletedCount: function () {
      var map = loadMap();
      var count = 0;
      for (var i = 0; i < window.FOOD_CHAIN_BIOMES.length; i++) {
        if (map[window.FOOD_CHAIN_BIOMES[i].id]) count += 1;
      }
      return count;
    },
  };
})();

/**
 * Builds uniform level configs for any biome from FOOD_CHAIN_BIOMES.
 */
window.FoodChainConfig = (function () {
  var biomes = window.FOOD_CHAIN_BIOMES;

  function buildCorrectReason(item, order) {
    var verbDo = item.verbPlural ? 'use' : 'uses';
    if (order === 0) {
      return 'Nice! ' + item.pluralCap + ' ' + verbDo + ' sunlight to make food!';
    }
    return 'Great! ' + item.pluralCap + ' eat ' + item.eats + '!';
  }

  function buildWrongReasons(chain, item, order) {
    var reasons = {};
    var dont = item.verbPlural ? "don't" : "doesn't";
    var pron = item.verbPlural ? 'They' : 'It';
    var verbUse = item.verbPlural ? 'use' : 'uses';

    for (var slotIdx = 0; slotIdx < chain.length; slotIdx++) {
      if (slotIdx === order) continue;

      if (order === 0) {
        if (slotIdx === 1) {
          reasons[slotIdx] =
            item.pluralCap +
            ' ' +
            dont +
            ' eat anything. ' +
            pron +
            ' ' +
            verbUse +
            ' sunlight to make food in box 1!';
        } else {
          var eatenAtSlot = chain[slotIdx - 1];
          reasons[slotIdx] =
            item.pluralCap +
            ' ' +
            dont +
            ' eat ' +
            eatenAtSlot.pluralLower +
            '. ' +
            pron +
            ' ' +
            verbUse +
            ' sunlight to make food in box 1!';
        }
      } else if (slotIdx === 0) {
        reasons[slotIdx] =
          item.pluralCap + " don't make food from sunlight. They eat " + item.eats + '!';
      } else {
        var foodBelow = chain[slotIdx - 1];
        if (foodBelow.id === item.id) {
          if (order < chain.length - 1) {
            var predator = chain[order + 1];
            reasons[slotIdx] =
              item.pluralCap +
              " don't eat other " +
              item.pluralLower +
              '. They eat ' +
              item.eats +
              ', and ' +
              predator.pluralLower +
              ' eat ' +
              item.pluralLower +
              '!';
          } else {
            reasons[slotIdx] =
              item.pluralCap +
              " don't eat other " +
              item.pluralLower +
              '. They eat ' +
              item.eats +
              '!';
          }
        } else {
          reasons[slotIdx] =
            item.pluralCap +
            " don't eat " +
            foodBelow.pluralLower +
            '. They eat ' +
            item.eats +
            '!';
        }
      }
    }
    return reasons;
  }

  function buildBiomeLevel(biomeId) {
    var biome = biomes[0];
    for (var b = 0; b < biomes.length; b++) {
      if (biomes[b].id === biomeId) {
        biome = biomes[b];
        break;
      }
    }

    var cards = [];
    var whatIfMap = {};
    for (var i = 0; i < biome.chain.length; i++) {
      var item = biome.chain[i];
      var cardObj = {
        id: item.id,
        name: item.name,
        emoji: item.emoji,
        eats: item.eats,
        artVariant: item.artVariant || 'default',
        imageKey: 'card_' + item.id,
        order: i,
        tintHex: item.tintHex,
        badgeColor: item.badgeColor,
        correctReason: buildCorrectReason(item, i),
        wrongReasons: buildWrongReasons(biome.chain, item, i),
      };
      cards.push(cardObj);
      whatIfMap[item.id] = item.whatIf;
    }

    return {
      biome: biome,
      cards: cards,
      whatIfMap: whatIfMap,
      winChainText:
        '☀️ ➔ ' +
        cards
          .map(function (c) {
            return c.emoji;
          })
          .join(' ➔ '),
    };
  }

  var grasslandLevel = buildBiomeLevel('grassland');

  return {
    FONT_FAMILY: '"Fredoka", "Nunito", "Trebuchet MS", sans-serif',
    EMOJI_FONT_FAMILY: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif',
    COLORS: {
      skyTop: 0x5cc4ff,
      skyBottom: 0xc2f0ff,
      sunCore: 0xffd93d,
      sunGlow: 0xfff099,
      sunRay: 0xffc82c,
      hillBack: 0x7fd858,
      hillMid: 0x5bc746,
      hillFront: 0x42b238,
      inkDark: '#1E4631',
      inkSoft: '#496E59',
      cardBg: 0xfffdf7,
      cardBorder: 0xc9e4d2,
      cardSelectedBorder: 0xffa62b,
      cardLockedBg: 0xf0fff4,
      cardLockedBorder: 0x30b55b,
      cardWrongBorder: 0xff5a5f,
      slotBg: 0xf7fff9,
      slotBorder: 0x62b878,
      slotHoverBorder: 0xffa62b,
      slotHoverBg: 0xfffbe8,
      arrowFill: 0xffb703,
      arrowStroke: 0xd97706,
      shadow: 0x153e25,
      btnGreen: 0x2ec45c,
      btnGreenDark: 0x1e9643,
      btnGreenHover: 0x38d669,
    },
    CARDS: grasslandLevel.cards,
    WHAT_IF: grasslandLevel.whatIfMap,
    getBiomeLevel: buildBiomeLevel,
  };
})();
