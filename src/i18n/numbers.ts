const NUMBER_WORDS: Record<string, number> = {
  three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30,
  third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
  tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30,
  tercer: 3, tercero: 3, tercera: 3, cuarto: 4, cuarta: 4, quinto: 5, quinta: 5, sexto: 6, sexta: 6,
  séptimo: 7, séptima: 7, octavo: 8, octava: 8, noveno: 9, novena: 9, décimo: 10, décima: 10,
};
// English "once" means one time, not eleven.
const ENGLISH_ONLY_SKIP = new Set(["once"]);
const UNITS: Record<string, string> = {
  m: "m", metre: "m", metres: "m", meter: "m", meters: "m", metro: "m", metros: "m",
  km: "km", kilometre: "km", kilometres: "km", kilómetro: "km", kilómetros: "km",
  second: "s", seconds: "s", segundo: "s", segundos: "s",
  minute: "min", minutes: "min", minuto: "min", minutos: "min",
  hour: "h", hours: "h", hora: "h", horas: "h",
  "%": "%",
  week: "weeks", weeks: "weeks", semana: "weeks", semanas: "weeks",
};
export const quantities = (text: string, language: "en" | "es") => {
  const tokens = text.toLowerCase().match(/\p{L}+|\d+(?:\.\d+)?|%/gu) ?? [];
  const found: string[] = [];
  tokens.forEach((token, i) => {
    const skip = language === "en" && ENGLISH_ONLY_SKIP.has(token);
    const value = /^\d/.test(token) ? token : skip ? undefined : NUMBER_WORDS[token]?.toString();
    if (value === undefined) return;
    const unit = UNITS[tokens[i + 1] ?? ""];
    found.push(unit ? `${value} ${unit}` : value);
  });
  return found.sort();
};
