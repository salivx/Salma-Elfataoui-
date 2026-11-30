// =====================================================================
//  grimoire.js — class Grimoire
//  Les 8 SORTILÈGES de la Sorcière. Avant chaque nuit, on en choisit 3
//  (touches E, R, F). Chaque sort est un STEERING BEHAVIOR du cours
//  transformé en magie : c'est là que le cours devient du gameplay.
//  4 sorts sont ouverts au départ ; les autres s'achètent avec les âmes.
//  Ce sont des DONNÉES : le gestionnaire Sortileges les exécute.
// =====================================================================
class Grimoire {
  static SORTS = [
    { id: "corbeaux", nom: "Nuée de corbeaux", cours: "Boids : align + cohesion + separate", prix: 0,
      recharge: 14, couleur: "#9aa0b8", texte: "14 corbeaux volent en nuée et fondent sur les morts repérés." },
    { id: "onde", nom: "Onde de choc", cours: "Flee", prix: 0,
      recharge: 8, couleur: "#ffe0a0", texte: "La lanterne éclate : les morts proches fuient, étourdis." },
    { id: "leurre", nom: "Fantôme leurre", cours: "Pursue / Evade", prix: 0,
      recharge: 15, couleur: "#d0f0ff", texte: "Votre double fantôme fuit les morts... qui le poursuivent tous." },
    { id: "vortex", nom: "Vortex", cours: "Seek / Arrive", prix: 0,
      recharge: 16, couleur: "#c070ff", texte: "Un tourbillon aspire les morts en un point, puis explose." },
    { id: "epines", nom: "Mur d'épines", cours: "Évitement d'obstacles", prix: 60,
      recharge: 18, couleur: "#80c060", texte: "Des ronces sortent du sol : les morts doivent les contourner." },
    { id: "follet", nom: "Feu follet menteur", cours: "Path following", prix: 90,
      recharge: 20, couleur: "#60ffd0", texte: "Un feu follet trace un chemin : les morts le suivent dans un cercle de feu." },
    { id: "marionnette", nom: "Marionnette", cours: "Leader following", prix: 120,
      recharge: 22, couleur: "#ff80c0", texte: "Possédez un mort : les autres le suivent loin de vous, puis il explose." },
    { id: "serpent", nom: "Serpent géant", cours: "Snake + pursue", prix: 150,
      recharge: 20, couleur: "#90ff60", texte: "L'essaim forme un serpent géant qui charge et dévore tout." },
  ];
  static TOUCHES = ["E", "R", "F"];

  static parId(id) {
    return Grimoire.SORTS.find((s) => s.id === id);
  }
}
