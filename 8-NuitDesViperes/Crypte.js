// =====================================================================
//  crypte.js — class Crypte
//  LA CRYPTE : la boutique entre deux parties. On y dépense les âmes
//  récoltées pendant L'Invasion pour des améliorations PERMANENTES
//  (gardées dans la Sauvegarde). Une raison de revenir : chaque nuit
//  ratée rend la suivante un peu plus facile.
//  Ce sont des DONNÉES (comme Amelioration) : PartieMonde lit le niveau
//  de chaque amélioration au début de la partie.
// =====================================================================
class Crypte {
  static LISTE = [
    { id: "vipere", nom: "Œufs de la crypte", max: 5, prix: 40, couleur: "#9fe070",
      texte: (n) => "+1 vipère au départ (" + n + " / 5)" },
    { id: "feu", nom: "Feu de sorcière", max: 5, prix: 50, couleur: "#ff9040",
      texte: (n) => "Boules de feu : +2 dégâts par niveau" },
    { id: "ordres", nom: "Voix de commandement", max: 4, prix: 60, couleur: "#80c8ff",
      texte: (n) => "Sorts du grimoire : -12 % de recharge" },
    { id: "meche", nom: "Mèche tenace", max: 3, prix: 55, couleur: "#ffd060",
      texte: (n) => "La flamme se ravive plus vite" },
    { id: "peau", nom: "Peau d'écailles", max: 3, prix: 70, couleur: "#c0a0ff",
      texte: (n) => "+1 PV pour chaque vipère" },
    { id: "grimoire", nom: "Grimoire interdit", max: 2, prix: 150, couleur: "#ff6070",
      texte: (n) => "Commencez avec un pouvoir au hasard" },
  ];

  // prix du prochain niveau : il augmente avec le niveau déjà acheté
  static prix(def, niveau) {
    return def.prix * (niveau + 1);
  }
}
