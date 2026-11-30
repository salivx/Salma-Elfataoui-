// =====================================================================
//  lieu.js — class Lieu
//  Les LIEUX où l'on peut jouer (données). Chaque lieu a son décor 3D
//  (une classe Decor3D ou une sous-classe), ses obstacles et la couleur
//  de sa brume. On le choisit dans le menu (touche L).
// =====================================================================
class Lieu {
  static LISTE = [
    new Lieu({
      id: "manoir",
      nom: "Le Manoir Hanté",
      description: "La cour d'un vieux manoir : tombes, anges qui pleurent, fontaine brisée.",
      classeDecor: Decor3D,
      obstacles: ["tombe", "tombe", "statue", "fontaine", "arbre", "croix"],
      brume: [190, 200, 220],
    }),
    new Lieu({
      id: "marais",
      nom: "Le Marais Maudit",
      description: "Une chapelle engloutie : eau noire, cyprès moussus, barques coulées.",
      classeDecor: DecorMarais,
      obstacles: ["souche", "rocher", "barque", "croix", "tombe", "arbre"],
      brume: [120, 170, 140],
    }),
  ];

  constructor(def) {
    Object.assign(this, def);
  }

  static parId(id) {
    return Lieu.LISTE.find((l) => l.id === id) || Lieu.LISTE[0];
  }

  suivant() {
    let i = Lieu.LISTE.indexOf(this);
    return Lieu.LISTE[(i + 1) % Lieu.LISTE.length];
  }
}
