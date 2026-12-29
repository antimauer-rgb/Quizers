const first = ["Massive", "Turbo", "Mroczny", "Spocony", "Wujek", "Smutny", "Tłusty", "Legalny", "Nielegalny", "Pijany", "Cichy", "Goły", "Podejrzany", "Martwy", "Śliski", "Zimny"];
const second = ["Cock", "Pierd", "Kebab", "Grabarz", "Nieboszczyk", "Pasztet", "Komornik", "Ogór", "Proboszcz", "Bimber", "Parówa", "Trup", "Zakalec", "Bęben", "Szczur", "Denat"];
const whole = ["MassiveCock", "BigDickEnergy", "DeezNuts", "BenDover", "MikeOxlong", "HughJass", "GrabarzNaL4", "TrumnaNaRaty", "OstatniaWieczerza", "StypaParty", "KostnicaVIP", "UrnaPrestige", "SpadekPoBabci", "ZgonNaMiejscu", "PogrzebowyDJ", "KremacjaExpress", "RIPBozo", "CichoSzaTrup", "TestamentPdf", "NerkaNaSprzedaż", "ŻonaNieWie", "SraczkaBojowa", "DupaBiskupa", "BąkWWindzie"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Random joke nickname for guests, at most 24 characters. */
export function guestNick() {
  const base = Math.random() < 0.6 ? pick(whole) : pick(first) + pick(second);
  return base + Math.floor(10 + Math.random() * 90);
}
