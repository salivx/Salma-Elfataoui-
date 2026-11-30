// =====================================================================
//  difficulte.js — class Difficulte
//  Les 3 niveaux de difficulté de L'Invasion 3D (choisis dans l'écran
//  du Grimoire). "Facile" est celui par défaut : on peut découvrir le
//  jeu tranquillement. Ce sont des DONNÉES lues par PartieMonde.
// =====================================================================
class Difficulte {
  static LISTE = [
    { id: "facile", nom: "Facile", couleur: "#80e090",
      vitesseMorts: 0.8, apparition: 0.5, croissancePV: 0.12, vague: 0.55, maxHorde: 90,
      degatsFlamme: 0.5, regenFlamme: 40, aube: 6, pvBoss: 320, viperesBonus: 4,
      statueDebut: 180, statueVitesse: 3.6, statueDegats: 12, flair: 230, lanterne: 290,
      allumage: 150, gardiens: 3, texte: "Moins de morts, plus lents. Idéal pour découvrir." },
    { id: "normale", nom: "Normale", couleur: "#ffc060",
      vitesseMorts: 1, apparition: 1, croissancePV: 0.3, vague: 1, maxHorde: 150,
      degatsFlamme: 1, regenFlamme: 90, aube: 8, pvBoss: 600, viperesBonus: 0,
      statueDebut: 60, statueVitesse: 5.5, statueDegats: 30, flair: 170, lanterne: 230,
      allumage: 240, gardiens: 5, texte: "La vraie nuit." },
    { id: "cauchemar", nom: "Cauchemar", couleur: "#ff5050",
      vitesseMorts: 1.15, apparition: 1.4, croissancePV: 0.4, vague: 1.3, maxHorde: 170,
      degatsFlamme: 1.3, regenFlamme: 120, aube: 8, pvBoss: 800, viperesBonus: 0,
      statueDebut: 45, statueVitesse: 6.5, statueDegats: 35, flair: 150, lanterne: 210,
      allumage: 300, gardiens: 6, texte: "Pour celles qui n'ont plus peur de rien." },
  ];

  static parId(id) {
    return Difficulte.LISTE.find((d) => d.id === id) || Difficulte.LISTE[0];
  }
}
