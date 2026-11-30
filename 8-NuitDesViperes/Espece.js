// =====================================================================
//  espece.js — class Espece
//  Les ESSAIMS que l'on peut jouer (personnages déblocables). Chaque
//  espèce change l'apparence des vipères ET leur façon de jouer.
//  Ce sont des données : Vipere.appliquerEspece() et la Partie les lisent.
//  On débloque une espèce en remplissant une condition (stats gardées
//  par Sauvegarde) : il y a toujours un prochain objectif.
// =====================================================================
class Espece {
  static LISTE = [
    new Espece({
      id: "noires",
      nom: "Vipères noires",
      special: "Équilibrées. L'essaim d'origine.",
      couleurs: { corps: [25, 40, 25], tete: [30, 55, 30], yeux: [255, 40, 40], reineCorps: [70, 10, 15], reineTete: [110, 10, 20] },
      condition: null,
    }),
    new Espece({
      id: "feu",
      nom: "Vipères de feu",
      special: "Venin BRÛLANT : la cible brûle 3 s (1 dégât toutes les ½ s).",
      nombre: 0.8,
      brulure: true,
      couleurs: { corps: [120, 35, 10], tete: [200, 70, 20], yeux: [255, 230, 80], reineCorps: [160, 40, 0], reineTete: [255, 110, 20] },
      condition: { stat: "kills", valeur: 500, texte: "Détruire 500 ennemis (au total)" },
    }),
    new Espece({
      id: "spectrales",
      nom: "Vipères spectrales",
      special: "Traversent les obstacles, ignorent les mains des morts et esquivent 30 % des coups.",
      fantome: true,
      esquive: 0.3,
      vitesse: 1.1,
      couleurs: { corps: [150, 190, 220], tete: [200, 230, 255], yeux: [120, 255, 255], reineCorps: [170, 160, 230], reineTete: [220, 210, 255], alpha: 150 },
      condition: { stat: "tempsInvasion", valeur: 240, texte: "Survivre 4:00 dans L'Invasion" },
    }),
    new Espece({
      id: "marais",
      nom: "Vipères des marais",
      special: "Venin ACIDE : la cible est RALENTIE de moitié pendant 2,5 s.",
      poison: true,
      couleurs: { corps: [40, 75, 20], tete: [90, 140, 30], yeux: [230, 255, 60], reineCorps: [60, 90, 10], reineTete: [130, 180, 40] },
      condition: { stat: "spectre", valeur: 1, texte: "Exorciser le Spectre (niveau IV ou L'Invasion)" },
    }),
    new Espece({
      id: "hydre",
      nom: "L'Hydre",
      special: "Moins nombreuses, mais chaque vipère qui meurt se divise en DEUX petites.",
      nombre: 0.65,
      division: true,
      couleurs: { corps: [20, 60, 80], tete: [30, 110, 130], yeux: [255, 200, 40], reineCorps: [10, 50, 90], reineTete: [40, 90, 170] },
      condition: { stat: "etoiles", valeur: 8, texte: "Obtenir 8 étoiles" },
    }),
    new Espece({
      id: "geante",
      nom: "La Reine Géante",
      special: "Une seule reine énorme, très résistante, qui crache des salves de 5.",
      nombreFixe: 1,
      pvFixe: 10,
      taille: 1.9,
      vitesse: 0.75,
      salve: 5,
      cadence: 0.8,
      couleurs: { corps: [60, 0, 30], tete: [120, 10, 60], yeux: [255, 220, 0], reineCorps: [80, 0, 40], reineTete: [150, 20, 80] },
      condition: { stat: "niveauInvasion", valeur: 15, texte: "Atteindre le niveau 15 dans L'Invasion" },
    }),
  ];

  constructor(def) {
    Object.assign(this, {
      nombre: 1, // multiplicateur du nombre de vipères
      nombreFixe: 0, // si > 0 : nombre exact
      pvFixe: 0, // si > 0 : PV de chaque vipère (multipliés par 3 dans L'Invasion)
      pvBonus: 0,
      taille: 1,
      vitesse: 1,
      cadence: 1, // < 1 : tire plus souvent
      degats: 0,
      salve: 1, // nombre de crachats par tir
      brulure: false,
      poison: false,
      fantome: false,
      esquive: 0,
      division: false,
    }, def);
  }

  static parId(id) {
    return Espece.LISTE.find((e) => e.id === id) || Espece.LISTE[0];
  }

  // nombre de vipères pour un niveau qui en prévoit "n"
  nombrePour(n) {
    return this.nombreFixe > 0 ? this.nombreFixe : max(3, round(n * this.nombre));
  }

  // progression vers la condition : { actuel, cible } (null si débloquée d'office)
  progression(sauvegarde) {
    if (this.condition === null) return null;
    let actuel = this.condition.stat === "etoiles" ? sauvegarde.totalEtoiles() : sauvegarde.stat(this.condition.stat);
    return { actuel: min(actuel, this.condition.valeur), cible: this.condition.valeur };
  }

  estDebloquee(sauvegarde) {
    if (this.condition === null || sauvegarde.donnees.toutDebloque) return true;
    let p = this.progression(sauvegarde);
    return p.actuel >= p.cible;
  }
}
