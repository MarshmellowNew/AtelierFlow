// Запасы пряжи и ткани: что из имеющегося подходит для вещи. Без DOM.
import { yarnByMetres } from './yarnpick.js';

const num = (v, max) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.min(max, n) : 0; };
export const yarnStock = p => ({ name: p.name, per100: num(p.params?.per100, 3000), grams: num(p.params?.grams, 100000) });
export const fabricStock = p => ({ name: p.name, width: num(p.params?.width, 400), length: num(p.params?.length, 100000) });
export const metresOf = y => Math.floor(y.per100 * y.grams / 100);

// kinds — толщины по порядку; подходит та же категория или соседняя
export function matchYarn(stock, need, kindId, kinds) {
  const at = kinds.findIndex(k => k.id === kindId);
  return stock.map(yarnStock).filter(y => y.per100 && y.grams && Math.abs(kinds.findIndex(k => k.id === yarnByMetres(y.per100).id) - at) <= 1)
    .map(y => ({ ...y, metres: metresOf(y), enough: metresOf(y) >= need }))
    .sort((a, b) => b.enough - a.enough || b.metres - a.metres);
}

// need(ширина) → длина отреза в см или null, если детали не помещаются по ширине
export function matchFabric(stock, need, spare = 10) {
  return stock.map(fabricStock).filter(f => f.width && f.length).slice(0, 12)
    .map(f => { const cm = need(f.width); return { ...f, need: cm, enough: cm !== null && cm + spare <= f.length }; })
    .sort((a, b) => b.enough - a.enough);
}
