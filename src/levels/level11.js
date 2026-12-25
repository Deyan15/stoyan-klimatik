// Гонка 1: градът. Пътят е списък от [отсечки по 5 м, завой, наклон].
export const LEVEL11 = {
  id: 11, name: 'ПО ПЕТИТЕ НА СИМОН', intro: 'Черен Голф 6. Без климатик.', cry: 'АННА, ИДВАМ!!!', music: 'chase', theme: 'street', signs: [],
  outro: 'СИМОН ЗАВИ В ЗАДРЪСТВАНЕТО!',
  drive: {
    len: 3600, lose: 230,
    track: [[40], [34, 1.6], [20], [40, -2.2], [26, 0, 0.9], [34, 2.6], [18], [30, -1.4, -0.7], [30, 1.8], [22, 0, 1.2], [44, -2.8], [24], [36, 2, 0.6], [30, -2]],
    plan: ['holes', 'cars', 'cones', 'slick', 'zebra', 'cars', 'fix', 'front', 'works2', 'holes', 'tram', 'cars', 'zebra', 'cones', 'front', 'slick', 'fix', 'works2', 'tram'],
    throws: ['box', 'tire', 'papers', 'slick', 'box', 'ac'],
    parts: [[820, -0.66], [1980, 0.66], [3050, 0]],
  },
};
