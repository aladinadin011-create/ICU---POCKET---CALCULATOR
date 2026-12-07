export const number = (key, label, unit, min, max, value, integer = false) =>
  ({key, label, unit, min, max, value, integer});
export const pick = (key, label, options) => ({key, label, options});
export const yes = (key, label) => pick(key, label, [[0,'Tidak'],[1,'Ya']]);
export const out = (label, value, unit = '', digits = 2) => ({label,value,unit,digits});
export function validate(card, raw) {
  const data = {};
  for (const field of card.fields) {
    if (field.when && !field.when(data)) continue;
    const value = raw[field.key];
    if (value == null || String(value).trim() === '') throw Error('Lengkapi ' + field.label + '.');
    const normalized = String(value).trim().replace(',', '.');
    const n = Number(normalized);
    if (field.options ? !field.options.some(([v]) => v === n)
      : !/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized) || !Number.isFinite(n) ||
        n < field.min || n > field.max || (field.integer && !Number.isInteger(n))) {
      throw Error('Periksa nilai dan satuan ' + field.label + '.');
    }
    data[field.key] = n;
  }
  const result = card.run(data);
  const rows = Array.isArray(result) ? result : result.rows;
  if (rows.some(row => typeof row.value === 'number' && !Number.isFinite(row.value))) {
    throw Error('Hasil berada di luar jangkauan perhitungan.');
  }
  return result;
}
export function requireThat(condition, message) {
  if (!condition) throw Error(message);
}
export const bb = (label = 'Berat badan') => number('kg',label,'kg',0.25,450);
export const adultWeight = () => number('kg','Berat badan dewasa','kg',20,450);
export const height = () => number('cm','Tinggi badan dewasa','cm',120,250);
export const sex = () => pick('sex','Kategori dalam rumus',[[0,'Perempuan'],[1,'Laki-laki']]);
export const pf = (pa, fio) => pa / (fio / 100);
export const pbw = (cm, sex) => (sex ? 50 : 45.5) + .91 * (cm - 152.4);
export const fmt = (value, digits = 2) => {
  if (typeof value !== 'number') return value;
  if (value && Math.abs(value) < 10 ** -digits) return value.toExponential(3).replace('.',',');
  return new Intl.NumberFormat('id-ID',{maximumFractionDigits:digits}).format(value);
};
