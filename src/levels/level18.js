// Гонка 2: нощната магистрала. Анна мята чехли, камионът се разтоварва, а пътят свършва на места.
export const LEVEL18 = {
  id: 18, name: 'НЕДОВЪРШЕНАТА МАГИСТРАЛА', intro: 'Анна мята чехли. Ти карай!', cry: 'НАСТИГАМЕ ГО!', music: 'highway', theme: 'highway', signs: [],
  outro: 'СИМОН ИЗБЯГА КЪМ ПРИСТАНИЩЕТО!',
  drive: {
    night: true, truck: 14, lose: 240,
    track: [[50], [34, 1.6], [16], [4, 0, 0, 'lip'], [6, 0, 0, 'gap'], [30], [30, -2, 0.6], [44, 1.2, 0, 'tunnel'], [24], [34, 2.4], [14], [4, 0, 0, 'lip'], [7, 0, 0, 'gap'], [34], [30, -2.4], [24, 0, 1], [40, -1, 0, 'tunnel'], [30, 2]],
    plan: ['cars', 'thug', 'holes', 'trucks', 'radar', 'cones', 'thug', 'fix', 'trucks', 'works2', 'cars', 'slick', 'thug', 'radar', 'holes', 'fix'],
    throws: ['ac', 'box', 'ac', 'papers', 'tire'],
    parts: [[560, 0.66], [1300, -0.66], [2100, 0.66]],
  },
};
