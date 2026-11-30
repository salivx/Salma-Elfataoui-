// =====================================================================
//  gestionnaireEvenements.js — class GestionnaireEvenements
//  Les événements aléatoires : toutes les 18 à 32 secondes, un
//  événement tiré au sort parmi ceux autorisés par le niveau se
//  déclenche. Ce n'est pas un élément graphique : c'est le "metteur
//  en scène". Les effets eux-mêmes sont appliqués par la Partie
//  (méthodes debutEvenement / finEvenement).
// =====================================================================
class GestionnaireEvenements {
  static TOUS = {
    lune_sang: { nom: "LUNE DE SANG", texte: "Points ×2 — mais les monstres sont enragés", duree: 900, couleur: "#ff3030" },
    tombes: { nom: "LES TOMBES S'OUVRENT", texte: "Des mains sortent de terre... évitez-les !", duree: 0, couleur: "#9fe070" },
    nuee: { nom: "NUÉE DE CHAUVES-SOURIS", texte: "Elles dispersent vos vipères", duree: 0, couleur: "#c0a0ff" },
    lanterne: { nom: "LA LANTERNE VACILLE", texte: "L'obscurité se referme...", duree: 480, couleur: "#ffb040" },
    ames: { nom: "PLUIE D'ÂMES", texte: "Des feux follets partout — vite !", duree: 0, couleur: "#80e0ff" },
    manoir: { nom: "LE MANOIR S'ÉVEILLE", texte: "Les corbeaux quittent le toit", duree: 0, couleur: "#ff8040" },
    visage: { nom: "QUELQU'UN VOUS REGARDE", texte: "...à la fenêtre du manoir", duree: 360, couleur: "#e0e0e0" },
  };

  // liste : identifiants des événements autorisés dans le niveau
  constructor(liste) {
    this.liste = liste;
    this.actif = null; // { id, reste }
    this.dernier = null;
    this.prochain = floor(random(600, 1100)); // premier événement après 10-18 s
  }

  update(partie) {
    if (this.liste.length === 0) return;

    if (this.actif !== null) {
      this.actif.reste--;
      if (this.actif.reste <= 0) {
        partie.finEvenement(this.actif.id);
        this.actif = null;
      }
      return;
    }

    this.prochain--;
    if (this.prochain <= 0) {
      // pas deux fois de suite le même événement
      let possibles = this.liste.filter((id) => id !== this.dernier);
      if (possibles.length === 0) possibles = this.liste;
      this.declencher(random(possibles), partie);
    }
  }

  declencher(id, partie) {
    let def = GestionnaireEvenements.TOUS[id];
    this.dernier = id;
    this.prochain = floor(random(1080, 1920)); // 18 à 32 s
    partie.debutEvenement(id, def);
    if (def.duree > 0) this.actif = { id: id, reste: def.duree };
  }

  // nom de l'événement en cours (pour le HUD)
  enCours() {
    return this.actif ? GestionnaireEvenements.TOUS[this.actif.id] : null;
  }
}
