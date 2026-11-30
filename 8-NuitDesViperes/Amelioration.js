// =====================================================================
//  amelioration.js — class Amelioration
//  Les pouvoirs que l'on choisit à chaque montée de niveau dans
//  L'Invasion (1 parmi 3, tirés au hasard). Chaque pouvoir a un niveau
//  maximum. Ce sont des DONNÉES : la PartieInvasion lit
//  this.niveaux[id] pour savoir ce qui est actif.
// =====================================================================
class Amelioration {
  static LISTE = [
    { id: "nid", nom: "Nid de vipères", max: 5, couleur: "#9fe070",
      texte: () => "+3 vipères rejoignent l'essaim" },
    { id: "cadence", nom: "Venin rapide", max: 5, couleur: "#9dff5a",
      texte: () => "Les vipères crachent 18 % plus vite" },
    { id: "degats", nom: "Crocs empoisonnés", max: 5, couleur: "#c8ff60",
      texte: () => "+1 dégât par crachat" },
    { id: "perce", nom: "Crochets perçants", max: 3, couleur: "#e0ffb0",
      texte: (n) => "Le venin traverse " + (n + 1) + " ennemi" + (n > 0 ? "s" : "") },
    { id: "explosion", nom: "Venin explosif", max: 4, couleur: "#ffb040",
      texte: (n) => "Chaque crachat explose (rayon " + (35 + 12 * n) + " px)" },
    { id: "foudre", nom: "Chaîne de foudre", max: 4, couleur: "#a0c8ff",
      texte: (n) => "Un crachat sur 4 électrocute " + (n + 2) + " ennemis voisins" },
    { id: "cranes", nom: "Crânes orbitaux", max: 5, couleur: "#80e0ff",
      texte: (n) => (n + 1) + " crâne" + (n > 0 ? "s" : "") + " enflammé" + (n > 0 ? "s" : "") + " tournent autour de la lanterne" },
    { id: "onde", nom: "Lanterne sacrée", max: 4, couleur: "#ffe08a",
      texte: (n) => "Une onde repousse la horde toutes les " + (8 - n * 1.5) + " s" },
    { id: "ecailles", nom: "Écailles de fer", max: 3, couleur: "#c0c0d0",
      texte: () => "+1 point de vie pour chaque vipère" },
    { id: "aimant", nom: "Aimant à âmes", max: 4, couleur: "#9fe8ff",
      texte: () => "Les âmes sont aspirées de 40 % plus loin" },
    { id: "vitesse", nom: "Sang froid", max: 3, couleur: "#ff9090",
      texte: () => "Les vipères rampent 12 % plus vite" },
    { id: "portee", nom: "Regard du serpent", max: 3, couleur: "#ffd0ff",
      texte: () => "+20 % de portée de tir" },
  ];

  static parId(id) {
    return Amelioration.LISTE.find((a) => a.id === id);
  }

  // 3 améliorations au hasard parmi celles qui ne sont pas au maximum
  static tirage(niveaux) {
    let possibles = Amelioration.LISTE.filter((a) => (niveaux[a.id] || 0) < a.max);
    return shuffle(possibles).slice(0, 3);
  }
}
