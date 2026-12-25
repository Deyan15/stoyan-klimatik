// Данни за едно преиграване на нивото: оцеляват след загуба на живот
export const newRun = () => ({ coins: 0, lives: 3, parts: [false, false, false], taken: new Set(), check: null, time: 0, deaths: 0 });
