// valores iniciais; o barbeiro altera tudo pelo painel
const { db } = require('./banco');

const DEF = {
  hours: [null, ...Array(6).fill([540, 1200])],
  services: [['corte', 'Corte de cabelo', 50, 30], ['barba', 'Barba', 40, 30], ['combo', 'Corte + barba', 80, 60], ['sobr', 'Sobrancelha', 20, 15], ['full', 'Corte + barba + sobrancelha', 100, 75]].map(([id, name, price, dur]) => ({ id, name, price, dur })),
  barbers: [['lucas', 'Lucas Ferreira', 50], ['gabriel', 'Gabriel Santos', 50], ['rafael', 'Rafael Lima', 45], ['matheus', 'Matheus Alves', 45]].map(([id, name, com]) => ({ id, name, com, off: [] })),
  coupons: [{ code: 'BEMVINDO10', pct: 10 }],
};
const config = () => ({ ...DEF, ...db.docs['config/main'] });

module.exports = { config };
