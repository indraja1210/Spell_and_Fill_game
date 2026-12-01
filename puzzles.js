const PUZZLE_PACKS = [];

(function registerStarterPack() {
  // ---- Small drawing helpers (private to this file) ----
  const E  = (cx, cy, rx, ry) => ({ tag: 'ellipse', attrs: { cx, cy, rx, ry } });
  const C  = (cx, cy, r) => ({ tag: 'circle', attrs: { cx, cy, r } });
  const R  = (x, y, width, height, rx = 0) => ({ tag: 'rect', attrs: { x, y, width, height, rx } });
  const P  = (points) => ({ tag: 'polygon', attrs: { points } });
  const D  = (d) => ({ tag: 'path', attrs: { d } });
  // Rotate a shape around a point (used for petals, blades, telescope tube)
  const rot = (shape, angle, cx, cy) => ({
    tag: shape.tag,
    attrs: Object.assign({}, shape.attrs, { transform: 'rotate(' + angle + ' ' + cx + ' ' + cy + ')' })
  });
  const move = (shape, x, y) => ({
    tag: shape.tag,
    attrs: Object.assign({}, shape.attrs, { transform: 'translate(' + x + ' ' + y + ')' })
  });
  // Detail helpers: line, outline circle, solid dot (never coloured)
  const L  = (d) => ({ tag: 'path', cls: 'detail', attrs: { d } });
  const Co = (cx, cy, r) => ({ tag: 'circle', cls: 'detail', attrs: { cx, cy, r } });
  const Dt = (cx, cy, r) => ({ tag: 'circle', cls: 'dot', attrs: { cx, cy, r } });

  const make = (number, word, difficulty, easyClue, trickyClue, sections, details = []) => ({
    id: 'starter-' + String(number).padStart(2, '0'),
    word, difficulty, easyClue, trickyClue, sections, details
  });

  // A half-ring used by the rainbow
  const band = (outer, inner) => D(
    'M' + (100 - outer) + ' 150 A' + outer + ' ' + outer + ' 0 0 1 ' + (100 + outer) + ' 150 ' +
    'L' + (100 + inner) + ' 150 A' + inner + ' ' + inner + ' 0 0 0 ' + (100 - inner) + ' 150 Z'
  );

  const BANANA_PATH = 'M50 40 L52 24 L66 24 L68 42 C74 100 110 130 168 122 C174 128 176 136 172 142 C100 160 40 120 50 40 Z';

  const puzzles = [
    make(1, 'DOG', 'easy',
      'A furry pet that barks and loves to fetch.',
      'A tamed cousin of the wolf that has lived beside people for thousands of years.',
      [ D('M58 55 Q35 60 40 105 Q65 100 70 70 Z'), D('M142 55 Q165 60 160 105 Q135 100 130 70 Z'),
        E(100, 152, 40, 38), C(100, 80, 45), E(100, 102, 24, 18), E(100, 93, 9, 6) ],
      [ Dt(85, 72, 4), Dt(115, 72, 4), L('M100 99 V107 M92 111 Q100 117 108 111') ]),

    make(2, 'CAT', 'easy',
      'A small pet that purrs and says meow.',
      'I always land on my feet, and people say I have nine lives.',
      [ D('M138 160 Q190 160 178 110 L168 112 Q172 145 138 148 Z'), E(100, 152, 38, 34),
        P('62,62 66,24 92,48'), P('138,62 134,24 108,48'), C(100, 78, 42) ],
      [ Dt(86, 74, 4.5), Dt(114, 74, 4.5), L('M96 88 L104 88 L100 93 Z M100 93 V99 M100 99 Q94 105 88 100 M100 99 Q106 105 112 100'),
        L('M66 86 H46 M68 94 L48 100 M134 86 H154 M132 94 L152 100') ]),

    make(3, 'SUN', 'easy',
      'The bright star in the sky that gives us daylight.',
      'I am the centre of our solar system, and every planet travels around me.',
      [ D('M100 10 L112 40 L88 40 Z M190 100 L160 112 L160 88 Z M100 190 L88 160 L112 160 Z M10 100 L40 88 L40 112 Z'),
        D('M164 164 L151 134 L134 151 Z M36 164 L49 134 L66 151 Z M164 36 L151 66 L134 49 Z M36 36 L49 66 L66 49 Z'),
        C(100, 100, 50), E(76, 112, 9, 6), E(124, 112, 9, 6) ],
      [ Dt(86, 92, 4), Dt(114, 92, 4), L('M86 108 Q100 122 114 108') ]),

    make(4, 'STAR', 'easy',
      'A twinkling light you can see in the night sky.',
      'Make a wish upon me: I am a giant glowing ball of gas, far, far away.',
      [ P('100,20 120,77.5 80,77.5'), P('180.8,78.7 132.3,115.5 120,77.5'), P('150,173.8 100,139 132.3,115.5'),
        P('50,173.8 67.7,115.5 100,139'), P('19.2,78.7 80,77.5 67.7,115.5'),
        P('80,77.5 120,77.5 132.3,115.5 100,139 67.7,115.5') ],
      [ Dt(90, 100, 4), Dt(110, 100, 4), L('M92 114 Q100 122 108 114') ]),

    make(5, 'TREE', 'easy',
      'It has a trunk, branches and green leaves.',
      'Rings inside me tell my age, and birds build their nests in my arms.',
      [ D('M10 175 Q100 152 190 175 L190 192 L10 192 Z'), R(88, 110, 24, 68),
        C(70, 98, 32), C(130, 98, 32), C(100, 64, 38) ],
      [ L('M96 150 V168 M106 140 V158') ]),

    make(6, 'FISH', 'easy',
      'It lives in water and swims using fins.',
      'I breathe underwater through gills and often swim in a school.',
      [ P('150,100 190,68 190,132'), D('M78 66 Q100 36 124 68 Z'), D('M88 134 Q104 158 120 134 Z'),
        E(95, 100, 60, 38), D('M100 100 Q125 90 132 112 Q115 120 100 100 Z') ],
      [ Dt(58, 92, 5), L('M36 108 Q45 112 50 106'), L('M74 78 Q84 100 74 122'), Co(24, 72, 5), Co(16, 54, 3.5) ]),

    make(7, 'BIRD', 'easy',
      'It has feathers and wings, and many of them can fly.',
      'Robins, sparrows and eagles all belong to my feathered family.',
      [ P('140,118 192,100 188,146'), E(100, 118, 50, 38), C(62, 82, 26),
        D('M85 108 Q115 92 138 122 Q105 142 85 108 Z'), P('38,76 14,86 38,92') ],
      [ Dt(54, 78, 3.5), L('M90 150 V176 M110 150 V176 M80 176 H98 M102 176 H120') ]),

    make(8, 'APPLE', 'easy',
      'A round red or green fruit that grows on trees.',
      'Eat one a day, the saying goes, to keep the doctor away.',
      [ D('M98 52 Q100 30 112 22 L118 28 Q108 38 108 54 Z'), D('M112 42 Q140 15 168 36 Q140 60 112 42 Z'),
        D('M100 62 Q60 40 38 82 Q25 135 70 172 Q90 185 100 172 Z'),
        D('M100 62 Q140 40 162 82 Q175 135 130 172 Q110 185 100 172 Z'),
        D('M50 88 Q46 112 56 134 Q64 114 62 92 Z') ],
      []),

    make(9, 'HOUSE', 'easy',
      'A building where a family lives.',
      'Home sweet home! The three little pigs learned that straw is a poor choice for building one.',
      [ R(10, 170, 180, 14, 7), R(128, 52, 18, 40), R(45, 100, 110, 70), P('28,106 100,42 172,106'),
        D('M90 170 V138 Q100 122 110 138 V170 Z'), R(56, 114, 24, 24, 2), R(120, 114, 24, 24, 2) ],
      [ L('M68 114 V138 M56 126 H80 M132 114 V138 M120 126 H144'), Dt(106, 152, 2.5) ]),

    make(10, 'HEART', 'easy',
      'The shape that means love.',
      'I beat about one hundred thousand times every day inside your chest.',
      [ D('M168 28 C158 14 142 22 150 34 L168 52 L186 34 C194 22 178 14 168 28 Z'),
        D('M26 150 C18 138 4 146 10 158 L26 174 L42 158 C48 146 34 138 26 150 Z'),
        D('M100 170 C20 120 20 50 62 45 C85 42 98 58 100 70 Z'),
        D('M100 70 C102 58 115 42 138 45 C180 50 180 120 100 170 Z'),
        D('M48 72 Q50 58 66 58 Q56 64 54 80 Z') ],
      []),

    make(11, 'CLOUD', 'easy',
      'A fluffy white shape floating in the sky.',
      'I am made of tiny water droplets, and I bring rain when I turn grey.',
      [ C(65, 108, 30), C(138, 108, 32), C(100, 86, 40), R(48, 106, 104, 34, 17),
        D('M70 152 Q62 166 70 172 Q78 166 70 152 Z'), D('M100 158 Q92 172 100 178 Q108 172 100 158 Z'),
        D('M130 152 Q122 166 130 172 Q138 166 130 152 Z') ],
      [ Dt(86, 104, 3.5), Dt(114, 104, 3.5), L('M92 116 Q100 124 108 116') ]),

    make(12, 'FLOWER', 'medium',
      'A colourful plant part with petals that often smells sweet.',
      'Bees visit me for nectar, and a rose or a daisy is one of my kind.',
      [ R(96, 104, 8, 90), D('M104 152 Q142 120 168 142 Q138 172 104 152 Z'), D('M96 140 Q58 108 32 130 Q62 160 96 140 Z'),
        rot(E(100, 38, 16, 28), 0, 100, 70), rot(E(100, 38, 16, 28), 72, 100, 70), rot(E(100, 38, 16, 28), 144, 100, 70),
        rot(E(100, 38, 16, 28), 216, 100, 70), rot(E(100, 38, 16, 28), 288, 100, 70), C(100, 70, 17) ],
      [ Dt(94, 67, 2.5), Dt(106, 67, 2.5), L('M94 76 Q100 81 106 76') ]),

    make(13, 'MOON', 'easy',
      'It glows in the night sky and seems to change shape each month.',
      'I am Earth\'s only natural satellite, and astronauts have left footprints on me.',
      [ D('M106.4 25.9 A75 75 0 1 0 161.1 135.4 A62 62 0 1 1 106.4 25.9 Z'),
        D('M165 40 L170 55 L185 60 L170 65 L165 80 L160 65 L145 60 L160 55 Z'),
        D('M160 150 L163 158 L171 161 L163 164 L160 172 L157 164 L149 161 L157 158 Z'), C(36, 44, 6) ],
      [ L('M38 92 Q46 99 54 92'), L('M40 112 Q48 118 56 112') ]),

    make(14, 'CAR', 'easy',
      'A vehicle with four wheels that drives along roads.',
      'I have a steering wheel and a horn, and I run on petrol or electricity.',
      [ D('M55 100 L75 62 H125 L150 100 Z'), R(15, 100, 170, 40, 12), P('70,98 82,70 98,70 98,98'),
        P('104,98 104,70 122,70 138,98'), C(178, 114, 6), C(55, 142, 20), C(145, 142, 20) ],
      [ Co(55, 142, 8), Co(145, 142, 8), L('M101 98 V132') ]),

    make(15, 'BOAT', 'easy',
      'It floats on water and carries people.',
      'A sailing one catches the wind in its sail, and a rowing one uses oars.',
      [ D('M0 168 Q25 156 50 168 T100 168 T150 168 T200 168 V196 H0 Z'), D('M22 134 H178 L152 172 H48 Z'),
        R(97, 28, 6, 106), P('94,34 94,126 40,126'), P('106,50 106,126 156,126'), P('103,14 103,34 128,24') ],
      [ Co(75, 150, 5), Co(125, 150, 5) ]),

    make(16, 'CAKE', 'easy',
      'A sweet baked treat with candles on birthdays.',
      'Make a wish, blow out the candles on top of me, then eat a slice.',
      [ E(100, 180, 82, 10), R(38, 128, 124, 48, 6), R(58, 88, 84, 40, 6),
        D('M58 94 Q58 88 64 88 H136 Q142 88 142 94 V100 Q132 112 122 100 Q112 114 100 100 Q88 114 78 100 Q68 112 58 100 Z'),
        R(96, 52, 8, 36, 2), D('M100 28 Q112 42 100 52 Q88 42 100 28 Z') ],
      [ Dt(60, 150, 3), Dt(82, 162, 3), Dt(110, 148, 3), Dt(134, 162, 3), Dt(148, 146, 3) ]),

    make(17, 'BALL', 'easy',
      'A round toy you can throw, kick or bounce.',
      'Footballers kick me, tennis players hit me, and I roll away when dropped.',
      [ D('M100 100 L100 25 A75 75 0 0 1 164.95 62.5 Z'), D('M100 100 L164.95 62.5 A75 75 0 0 1 164.95 137.5 Z'),
        D('M100 100 L164.95 137.5 A75 75 0 0 1 100 175 Z'), D('M100 100 L100 175 A75 75 0 0 1 35.05 137.5 Z'),
        D('M100 100 L35.05 137.5 A75 75 0 0 1 35.05 62.5 Z'), D('M100 100 L35.05 62.5 A75 75 0 0 1 100 25 Z') ],
      [ Co(100, 100, 9) ]),

    make(18, 'DUCK', 'easy',
      'A bird that quacks and paddles on ponds.',
      'Water rolls off my feathers, and my babies are called ducklings.',
      [ P('158,122 192,100 176,146'), E(105, 138, 62, 36), C(70, 80, 30),
        D('M44 82 Q22 80 18 92 Q30 100 46 94 Z'), D('M85 130 Q115 108 142 134 Q112 152 85 130 Z') ],
      [ Dt(62, 74, 3.5), L('M14 186 Q30 178 46 186 T78 186 T110 186 T142 186 T174 186') ]),

    make(19, 'FROG', 'easy',
      'A green jumper that croaks near ponds.',
      'I start life as a tadpole with a tail before I grow my legs.',
      [ E(46, 164, 28, 16), E(154, 164, 28, 16), E(100, 138, 55, 40), E(100, 92, 52, 36), C(68, 56, 18), C(132, 56, 18) ],
      [ Dt(70, 57, 6), Dt(130, 57, 6), L('M58 102 Q100 128 142 102'), Dt(92, 86, 2), Dt(108, 86, 2) ]),

    make(20, 'PIG', 'easy',
      'A pink farm animal that oinks.',
      'I love rolling in mud to keep cool, and a famous trio of my kind built three little houses.',
      [ R(68, 152, 18, 30, 5), R(112, 152, 18, 30, 5), E(108, 122, 66, 44), C(58, 100, 36),
        D('M40 74 L46 46 L72 66 Z'), E(24, 106, 13, 16) ],
      [ Dt(52, 92, 3.5), Dt(21, 101, 2), Dt(21, 111, 2), L('M172 112 Q192 104 184 90 Q176 98 184 80') ]),

    make(21, 'BEE', 'easy',
      'A buzzing insect that makes honey.',
      'I dance to tell my friends where the flowers are, and I live in a hive with a queen.',
      [ E(74, 64, 16, 30), E(126, 64, 16, 30), E(100, 120, 46, 38), R(74, 90, 14, 60, 3), R(98, 88, 14, 64, 3),
        R(122, 97, 12, 46, 3), C(100, 78, 20) ],
      [ L('M92 60 Q86 42 78 38 M108 60 Q114 42 122 38'), Dt(93, 76, 3), Dt(107, 76, 3), L('M94 85 Q100 90 106 85'), L('M100 158 V170') ]),

    make(22, 'KEY', 'easy',
      'You use it to open a lock.',
      'Small and metal with teeth, I live on a ring with my jangling friends.',
      [ R(80, 92, 108, 16, 4), R(150, 108, 12, 22, 2), R(170, 108, 12, 16, 2), C(55, 100, 34) ],
      [ Co(55, 100, 14) ]),

    make(23, 'HAT', 'easy',
      'You wear it on your head.',
      'A cowboy\'s, a chef\'s and a wizard\'s are all different kinds of me.',
      [ E(100, 150, 76, 16), R(62, 56, 76, 96, 5), R(62, 116, 76, 20), E(100, 56, 38, 10), C(124, 126, 8) ],
      []),

    make(24, 'UMBRELLA', 'hard',
      'You open it to stay dry in the rain.',
      'I have ribs and a handle, and I shield you from both showers and strong sun.',
      [ D('M15 100 Q15 30 100 15 Q57.5 30 57.5 100 Q36.25 85 15 100 Z'),
        D('M57.5 100 Q57.5 30 100 15 Q100 30 100 100 Q78.75 85 57.5 100 Z'),
        D('M100 100 Q100 30 100 15 Q142.5 30 142.5 100 Q121.25 85 100 100 Z'),
        D('M142.5 100 Q142.5 30 100 15 Q185 30 185 100 Q163.75 85 142.5 100 Z'),
        D('M96 100 H104 V166 Q104 182 84 182 Q68 182 68 166 H76 Q76 174 84 174 Q96 174 96 166 Z'),
        P('100,4 96,16 104,16'), D('M28 140 Q22 152 28 158 Q34 152 28 140 Z'), D('M170 132 Q164 144 170 150 Q176 144 170 132 Z') ],
      []),

    make(25, 'BUTTERFLY', 'hard',
      'An insect with large, colourful wings.',
      'I begin as a caterpillar, wrap myself in a chrysalis, and then emerge with wings.',
      [ D('M98 100 C60 20 15 40 25 85 C30 108 70 108 98 100 Z'), D('M102 100 C140 20 185 40 175 85 C170 108 130 108 102 100 Z'),
        D('M98 106 C60 108 25 120 40 155 C55 180 90 150 98 106 Z'), D('M102 106 C140 108 175 120 160 155 C145 180 110 150 102 106 Z'),
        E(100, 108, 6, 44), C(100, 60, 8), C(52, 72, 9), C(148, 72, 9) ],
      [ L('M97 54 Q90 36 80 30 M103 54 Q110 36 120 30'), Dt(80, 30, 2.5), Dt(120, 30, 2.5) ]),

    make(26, 'RAINBOW', 'medium',
      'A colourful arch in the sky after rain.',
      'Sunlight splits into red, orange, yellow, green, blue, indigo and violet to make me.',
      [ band(95, 80), band(80, 65), band(65, 50), band(50, 35), band(35, 20),
        D('M6 160 Q4 140 24 142 Q30 126 48 138 Q66 140 62 160 Z'),
        D('M194 160 Q196 140 176 142 Q170 126 152 138 Q134 140 138 160 Z') ],
      []),

    make(27, 'TURTLE', 'medium',
      'A slow reptile that carries a hard shell on its back.',
      'I can pull my head and legs into my shell, and some of my relatives live over one hundred years.',
      [ R(46, 148, 22, 24, 6), R(132, 148, 22, 24, 6), E(24, 120, 18, 15), P('168,138 194,142 168,148'),
        R(26, 136, 148, 14, 7), D('M30 135 Q35 55 100 55 Q165 55 170 135 Z'),
        P('88,78 112,78 122,100 112,122 88,122 78,100'), P('48,125 56,100 70,106 70,125'), P('152,125 144,100 130,106 130,125') ],
      [ Dt(18, 115, 3), L('M10 127 Q18 131 26 127') ]),

    make(28, 'PENCIL', 'medium',
      'You write and draw with it, and it has an eraser on top.',
      'My "lead" is really graphite, and I get shorter every time I am sharpened.',
      [ R(80, 16, 40, 24, 7), R(80, 40, 40, 14), R(80, 54, 20, 88), R(100, 54, 20, 88),
        P('80,142 120,142 100,186'), P('92,168 108,168 100,186') ],
      [ L('M132 176 Q146 160 158 176 T184 176') ]),

    make(29, 'CAMERA', 'medium',
      'It takes photographs.',
      'Say cheese! I capture a moment through my lens, sometimes with a flash.',
      [ R(58, 56, 44, 22, 4), R(126, 60, 30, 18, 3), R(24, 76, 152, 92, 12), C(100, 122, 36), C(100, 122, 24),
        C(100, 122, 11), C(152, 94, 7) ],
      [ L('M84 108 Q88 100 98 98'), Dt(40, 94, 4) ]),

    make(30, 'ORANGE', 'medium',
      'A round citrus fruit, and also the name of a colour.',
      'I share my name with a colour, and I am packed with vitamin C.',
      [ D('M100 48 A62 62 0 0 0 100 172 Z'), D('M100 48 A62 62 0 0 1 100 172 Z'), R(97, 36, 8, 18, 2),
        D('M104 52 Q135 20 165 38 Q135 62 104 52 Z'), D('M60 95 Q62 75 80 68 Q70 82 70 100 Z'), C(100, 112, 5) ],
      []),

    make(31, 'BANANA', 'medium',
      'A long, curved yellow fruit.',
      'Monkeys love me, you peel me before eating, and slipping on my skin is a classic cartoon joke.',
      [ E(100, 184, 84, 9), move({ tag: 'path', attrs: { d: BANANA_PATH } }, -14, 22),
        { tag: 'path', attrs: { d: BANANA_PATH } }, move({ tag: 'path', attrs: { d: BANANA_PATH } }, 14, 0) ],
      []),

    make(32, 'MOUNTAIN', 'hard',
      'A very tall landform with a peak at the top.',
      'Climbers try to reach my summit, and my top can be covered in snow.',
      [ C(158, 42, 18), E(44, 36, 24, 11), P('90,165 150,85 196,165'), P('10,165 80,55 150,165'),
        P('150,85 135,105 143,100 150,110 157,100 161,105'), P('80,55 64,80 72,75 80,84 89,75 96,80'),
        R(0, 160, 200, 36) ],
      []),

    make(33, 'SUNFLOWER', 'hard',
      'A tall yellow flower that seems to follow the sun.',
      'Young ones turn their heads to face the sun, and my seeds are a popular snack.',
      [ R(96, 112, 8, 84), D('M104 160 Q142 128 166 150 Q136 180 104 160 Z'), D('M96 150 Q58 118 34 140 Q64 170 96 150 Z'),
        rot(E(100, 28, 12, 25), 0, 100, 70), rot(E(100, 28, 12, 25), 45, 100, 70), rot(E(100, 28, 12, 25), 90, 100, 70),
        rot(E(100, 28, 12, 25), 135, 100, 70), rot(E(100, 28, 12, 25), 180, 100, 70), rot(E(100, 28, 12, 25), 225, 100, 70),
        rot(E(100, 28, 12, 25), 270, 100, 70), rot(E(100, 28, 12, 25), 315, 100, 70), C(100, 70, 22) ],
      [ Dt(93, 64, 2), Dt(107, 64, 2), Dt(100, 72, 2), Dt(92, 78, 2), Dt(108, 78, 2) ]),

    make(34, 'ROCKET', 'medium',
      'A vehicle that blasts off into outer space.',
      'Ten, nine, eight... countdown! I launch astronauts and satellites beyond the sky.',
      [ D('M88 150 Q100 196 112 150 Z'), D('M72 118 L44 160 L74 150 Z'), D('M128 118 L156 160 L126 150 Z'),
        D('M100 18 Q136 56 130 150 H70 Q64 56 100 18 Z'), D('M100 18 Q117 36 123 58 H77 Q83 36 100 18 Z'),
        C(100, 92, 16), D('M30 28 L34 38 L44 42 L34 46 L30 56 L26 46 L16 42 L26 38 Z'),
        D('M170 50 L173 57 L180 60 L173 63 L170 70 L167 63 L160 60 L167 57 Z') ],
      [ Co(100, 92, 9), L('M70 150 H130') ]),

    make(35, 'CASTLE', 'medium',
      'A big stone building where kings and queens once lived.',
      'Knights defended me with towers, thick walls and sometimes a moat.',
      [ R(82, 62, 36, 42), P('78,64 100,32 122,64'), R(24, 72, 42, 100), R(134, 72, 42, 100), R(48, 100, 104, 72),
        D('M24 72 V56 H33 V63 H42 V56 H49 V63 H57 V56 H66 V72 Z'), D('M134 72 V56 H143 V63 H152 V56 H159 V63 H167 V56 H176 V72 Z'),
        D('M88 172 V140 Q100 120 112 140 V172 Z'), P('100,32 100,12 122,22') ],
      [ L('M42 96 V112 M158 96 V112 M100 78 V92') ]),

    make(36, 'BICYCLE', 'medium',
      'A two-wheeled ride that you pedal.',
      'You balance, pedal and ring a bell. There is no engine, just leg power.',
      [ C(50, 135, 32), C(150, 135, 32),
        D('M46 136 L54 136 L90 86 L82 84 Z M82 84 L90 86 L106 135 L98 135 Z M98 135 L106 135 L134 86 L126 84 Z M126 84 L134 86 L154 136 L146 136 Z M82 82 H130 V90 H82 Z'),
        C(100, 135, 8), R(70, 70, 28, 8, 4), R(120, 64, 26, 8, 4) ],
      [ Co(50, 135, 5), Co(150, 135, 5), L('M50 103 V167 M18 135 H82 M150 103 V167 M118 135 H182'), L('M130 86 V72') ]),

    make(37, 'GUITAR', 'medium',
      'A musical instrument with strings that you strum.',
      'Rock stars play me with a pick. I usually have six strings and a hollow wooden body.',
      [ R(92, 22, 16, 92), R(86, 4, 28, 24, 4), C(100, 100, 28), C(100, 142, 40), C(100, 128, 12), R(84, 164, 32, 9, 3) ],
      [ L('M96 28 V164 M104 28 V164'), Dt(88, 10, 2.5), Dt(112, 10, 2.5) ]),

    make(38, 'CANDLE', 'medium',
      'A stick of wax with a wick that gives light when lit.',
      'You blow me out after making a wish, and my flame slowly burns down my wick.',
      [ E(100, 178, 56, 10), R(78, 86, 44, 92, 4), D('M122 100 Q134 122 124 134 Q116 128 118 100 Z'),
        D('M78 104 Q68 120 80 128 Q86 118 84 104 Z'), D('M100 34 Q124 62 100 84 Q76 62 100 34 Z'),
        D('M100 54 Q112 68 100 80 Q88 68 100 54 Z') ],
      [ L('M100 82 V88'), L('M62 52 L52 44 M138 52 L148 44 M100 22 V12') ]),

    make(39, 'PIZZA', 'easy',
      'A round Italian dish with cheese and toppings.',
      'I arrive in a flat box, get cut into triangle slices, and was born in Naples.',
      [ D('M23 70 Q100 40 177 70 L100 185 Z'), D('M20 52 Q100 18 180 52 L177 74 Q100 42 23 74 Z'),
        C(76, 98, 12), C(124, 98, 12), C(100, 138, 11), D('M96 112 Q100 100 108 108 Q104 118 96 112 Z') ],
      []),

    make(40, 'SNOWMAN', 'hard',
      'A figure built from snowballs with a carrot nose.',
      'I am built in winter with a scarf and coal buttons, and I melt when it gets warm.',
      [ E(100, 188, 72, 8), C(100, 148, 38), C(100, 100, 29), C(100, 58, 22),
        D('M72 74 Q100 88 128 74 L128 86 Q100 100 72 86 Z'), R(82, 14, 36, 28), R(72, 38, 56, 8, 3), P('100,60 124,64 100,68') ],
      [ Dt(92, 54, 2.5), Dt(108, 54, 2.5), Dt(100, 106, 3), Dt(100, 118, 3), Dt(100, 140, 3), Dt(100, 154, 3),
        L('M72 98 L42 80 L36 70 M42 80 L34 82 M128 98 L158 80 L164 70 M158 80 L166 82') ]),

    make(41, 'WINDMILL', 'hard',
      'A tower with big blades that spin in the wind.',
      'Farmers used me to grind grain, and the Dutch countryside is famous for me.',
      [ R(0, 176, 200, 20), P('68,176 132,176 116,80 84,80'), D('M82 80 Q100 50 118 80 Z'),
        D('M92 176 V150 Q100 138 108 150 V176 Z'),
        rot(R(100, 22, 18, 48), 0, 100, 76), rot(R(100, 22, 18, 48), 90, 100, 76),
        rot(R(100, 22, 18, 48), 180, 100, 76), rot(R(100, 22, 18, 48), 270, 100, 76), C(100, 76, 9) ],
      [ Co(100, 116, 6) ]),

    make(42, 'LIGHTHOUSE', 'hard',
      'A tall tower by the sea with a bright light on top.',
      'I guide ships safely past rocks at night with a sweeping beam of light.',
      [ P('80,40 6,16 6,66'), P('120,40 194,16 194,66'), D('M6 192 Q40 160 74 172 L126 172 Q160 160 194 192 Z'),
        P('75,172 125,172 115,60 85,60'), P('81.8,95 118.2,95 120.5,120 79.5,120'), P('77.3,145 122.7,145 125,172 75,172'),
        R(76, 50, 48, 10, 2), R(88, 28, 24, 22, 2), P('84,28 100,10 116,28') ],
      [ L('M100 28 V50'), L('M94 172 V156 Q100 148 106 156 V172') ]),

    make(43, 'OCTOPUS', 'hard',
      'A sea animal with eight arms.',
      'I have three hearts, I squirt ink to escape, and I can squeeze through tiny gaps.',
      [ D('M62 100 Q40 130 55 150 Q60 165 45 172 Q70 182 72 160 Q75 135 85 105 Z'),
        D('M82 105 Q72 150 85 172 Q98 178 98 158 Q96 130 100 105 Z'),
        D('M118 105 Q128 150 115 172 Q102 178 102 158 Q104 130 100 105 Z'),
        D('M138 100 Q160 130 145 150 Q140 165 155 172 Q130 182 128 160 Q125 135 115 105 Z'),
        E(100, 70, 50, 45), C(76, 48, 7), C(126, 46, 6) ],
      [ Co(80, 72, 10), Dt(82, 74, 4), Co(120, 72, 10), Dt(118, 74, 4), L('M88 92 Q100 100 112 92') ]),

    make(44, 'PENGUIN', 'hard',
      'A black-and-white bird that cannot fly but swims very well.',
      'Emperors, my biggest kind, huddle together on Antarctic ice to keep warm.',
      [ E(80, 184, 18, 7), E(120, 184, 18, 7), D('M52 104 Q24 134 36 156 Q56 146 62 120 Z'),
        D('M148 104 Q176 134 164 156 Q144 146 138 120 Z'), E(100, 118, 50, 64), E(100, 128, 31, 46), C(100, 64, 30),
        P('88,68 112,68 100,84') ],
      [ Dt(90, 56, 3.5), Dt(110, 56, 3.5) ]),

    make(45, 'ELEPHANT', 'hard',
      'A huge grey animal with a long trunk.',
      'I am the largest animal on land, with big ears and tusks, and they say I never forget.',
      [ D('M168 94 Q190 108 184 142 Q176 118 162 108 Z'), R(66, 142, 24, 40, 6), R(128, 142, 24, 40, 6),
        E(112, 112, 60, 44), C(54, 92, 34), D('M32 104 Q12 126 22 160 Q30 172 42 164 Q38 140 50 118 Z'), E(80, 92, 22, 30) ],
      [ Dt(44, 84, 3.5) ]),

    make(46, 'GIRAFFE', 'hard',
      'The tallest animal, with a very long neck.',
      'I eat leaves from the tops of acacia trees, and my tongue is long and dark.',
      [ D('M45 150 h10 v35 h-10 Z M60 155 h10 v30 h-10 Z M95 155 h10 v30 h-10 Z M110 150 h10 v35 h-10 Z'),
        E(80, 135, 48, 28), D('M100 120 L118 40 L140 42 L124 125 Z'), E(145, 34, 20, 13),
        C(65, 128, 7), C(92, 142, 6), C(112, 95, 5) ],
      [ L('M138 23 V12 M152 23 V12'), Dt(138, 11, 2.5), Dt(152, 11, 2.5), Dt(152, 32, 2.5), L('M32 130 Q18 140 24 160'), Dt(24, 162, 3) ]),

    make(47, 'CACTUS', 'medium',
      'A spiky plant that grows in the desert.',
      'I store water in my thick stem so I can survive with very little rain.',
      [ D('M66 152 H134 L127 192 H73 Z'),
        D('M82 104 H60 Q48 104 48 92 V72 Q48 62 58 62 Q68 62 68 72 V86 H82 Z'),
        D('M118 90 H140 Q152 90 152 78 V58 Q152 48 142 48 Q132 48 132 58 V72 H118 Z'),
        R(82, 42, 36, 106, 18), R(60, 140, 80, 14, 4), C(100, 36, 9) ],
      [ L('M96 66 H104 M96 86 H104 M96 106 H104 M96 126 H104') ]),

    make(48, 'ANCHOR', 'medium',
      'A heavy metal hook that stops a ship from drifting away.',
      'Sailors drop me overboard and I grip the seabed.',
      [ R(94, 44, 12, 122), R(64, 68, 72, 12, 5),
        D('M30 110 Q40 175 100 180 Q160 175 170 110 L150 125 Q140 155 100 158 Q60 155 50 125 Z'),
        P('28,106 12,130 46,128'), P('172,106 188,130 154,128'), C(100, 30, 15) ],
      [ Co(100, 30, 6) ]),

    make(49, 'TELESCOPE', 'hard',
      'A tube you look through to see faraway stars.',
      'Galileo pointed one at the sky to study the Moon and Jupiter.',
      [ D('M92 118 L52 192 H66 L100 134 L134 192 H148 L108 118 Z M98 130 H102 V192 H98 Z'),
        rot(R(30, 92, 36, 16, 3), -25, 100, 100), rot(R(66, 86, 50, 28, 2), -25, 100, 100),
        rot(R(116, 80, 58, 40, 4), -25, 100, 100), rot(E(176, 100, 5, 20), -25, 100, 100),
        D('M34 36 L38 46 L48 50 L38 54 L34 64 L30 54 L20 50 L30 46 Z'),
        D('M166 128 L169 136 L177 139 L169 142 L166 150 L163 142 L155 139 L163 136 Z') ],
      []),

    make(50, 'ROBOT', 'easy',
      'A machine that can move and do jobs, often shaped like a person.',
      'Built from metal and circuits, I follow programmed instructions. Beep boop!',
      [ C(100, 12, 6), R(70, 156, 22, 30, 6), R(108, 156, 22, 30, 6), R(25, 92, 26, 52, 10), R(149, 92, 26, 52, 10),
        R(55, 88, 90, 68, 8), R(65, 30, 70, 52, 10), C(85, 56, 9), C(115, 56, 9), R(80, 104, 40, 30, 4) ],
      [ L('M100 30 V18'), Dt(85, 56, 4), Dt(115, 56, 4), L('M86 72 H114 M92 68 V76 M100 68 V76 M108 68 V76'),
        L('M88 114 H112 M88 124 H104') ])
  ];

  PUZZLE_PACKS.push({ id: 'starter', name: 'Starter Pack', puzzles: puzzles });
})();
