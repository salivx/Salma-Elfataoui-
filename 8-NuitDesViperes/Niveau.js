// =====================================================================
//  niveau.js — class Niveau
//  La description de chaque niveau (données). Le menu les affiche,
//  la Partie les lit pour régler ce qui apparaît, la météo possible,
//  les événements autorisés, l'objectif et les seuils d'étoiles.
// =====================================================================
class Niveau {
  constructor(def) {
    Object.assign(this, {
      // valeurs par défaut
      duree: 0, // en secondes (0 = pas de limite)
      modeImpose: null, // "snake", "leader" ou null
      nbViperes: 14,
      nbObstacles: 9,
      meteos: ["clair"],
      evenements: [],
      folletsParMinute: 0,
      corbeauxMax: 0,
      corbeauxIntervalle: 600, // frames entre deux corbeaux
      mainsParMinute: 0,
      boss: false,
      reineFragile: false, // la partie est perdue si la Reine meurt
      teteSeuleRamasse: false, // en snake : seule la tête ramasse
      etoiles: [0, 0, 0],
      peurFollets: 1, // < 1 : les feux follets fuient moins (plus facile)
      pvBoss: 200,
    }, def);
  }

  static LISTE = [
    new Niveau({
      id: "libre",
      numero: "∞",
      nom: "Mode libre",
      sousTitre: "Le sujet du projet",
      description: "Touches n, s, l, e, d, v et clic : exactement ce que demande le sujet, sans danger.",
      objectif: { type: "aucun" },
      meteos: ["clair", "brouillard", "pluie"],
    }),
    new Niveau({
      id: "invasion",
      numero: "☠",
      nom: "L'Invasion",
      sousTitre: "EN 3D — allumez les 3 braseros",
      description: "Incarnez la Sorcière en 3D (ZQSD, Maj, Espace = feu, C = roulade, E/R/F = ordres). Allumez les 3 braseros gardés par la horde, puis exorcisez le Spectre... ou tenez jusqu'à l'aube.",
      objectif: { type: "invasion" },
      nbViperes: 12,
      nbObstacles: 16,
      meteos: ["clair", "brouillard", "pluie", "orage", "cendres"],
      evenements: ["lune_sang", "nuee", "lanterne", "visage", "manoir", "tombes"],
      corbeauxMax: 2,
      corbeauxIntervalle: 900,
      mainsParMinute: 1.5,
      pvBoss: 450,
      etoiles: [8000, 25000, 50000],
    }),
    new Niveau({
      id: "cour",
      numero: "I",
      nom: "La Cour des Murmures",
      sousTitre: "Récoltez 20 âmes",
      description: "Les feux follets fuient vos vipères (evade). Encerclez-les avant qu'ils ne s'éteignent.",
      objectif: { type: "collecte", cible: 20 },
      duree: 120,
      meteos: ["clair", "brouillard"],
      evenements: ["ames", "lanterne", "visage"],
      folletsParMinute: 16,
      etoiles: [450, 900, 1400],
    }),
    new Niveau({
      id: "serpent",
      numero: "II",
      nom: "Le Serpent du Cimetière",
      sousTitre: "Mode SNAKE imposé — 25 âmes",
      description: "Seule la tête du serpent ramasse les âmes. Les mains des morts attrapent vos anneaux.",
      objectif: { type: "collecte", cible: 25 },
      duree: 150,
      modeImpose: "snake",
      teteSeuleRamasse: true,
      meteos: ["pluie", "brouillard", "cendres"],
      evenements: ["tombes", "ames", "lanterne", "visage"],
      folletsParMinute: 18,
      peurFollets: 0.45,
      mainsParMinute: 6,
      etoiles: [500, 1000, 1500],
    }),
    new Niveau({
      id: "reine",
      numero: "III",
      nom: "La Garde de la Reine",
      sousTitre: "Mode LEADER imposé — survivez 2 min",
      description: "Les corbeaux piquent sur vous. Si la Reine tombe, tout est perdu. ESPACE : cracher.",
      objectif: { type: "survie" },
      duree: 120,
      modeImpose: "leader",
      reineFragile: true,
      meteos: ["orage", "pluie"],
      evenements: ["nuee", "manoir", "lune_sang", "tombes"],
      folletsParMinute: 8,
      corbeauxMax: 5,
      corbeauxIntervalle: 360,
      etoiles: [600, 1100, 1600],
    }),
    new Niveau({
      id: "spectre",
      numero: "IV",
      nom: "Le Spectre du Manoir",
      sousTitre: "Combat de boss en 3 phases",
      description: "Il tire, se téléporte et invoque. Cracher vous immobilise : choisissez le bon moment.",
      objectif: { type: "boss" },
      nbViperes: 16,
      meteos: ["orage", "cendres", "brouillard"],
      evenements: ["lune_sang", "tombes", "nuee", "lanterne"],
      folletsParMinute: 6,
      boss: true,
      etoiles: [1500, 2200, 3000],
    }),
    new Niveau({
      id: "infini",
      numero: "V",
      nom: "La Nuit Sans Fin",
      sousTitre: "Survie infinie — battez votre record",
      description: "Tout arrive, de plus en plus vite. Le Spectre revient toutes les 3 minutes.",
      objectif: { type: "infini" },
      meteos: ["clair", "brouillard", "pluie", "orage", "cendres"],
      evenements: ["lune_sang", "tombes", "nuee", "lanterne", "ames", "manoir", "visage"],
      folletsParMinute: 12,
      corbeauxMax: 3,
      corbeauxIntervalle: 600,
      mainsParMinute: 3,
      pvBoss: 120,
      etoiles: [1500, 3500, 6000],
    }),
  ];

  // nombre d'étoiles obtenues pour un score
  etoilesPour(score) {
    let n = 0;
    for (let seuil of this.etoiles) if (score >= seuil) n++;
    return n;
  }

  // niveau suivant dans la liste (null pour le dernier)
  suivant() {
    let i = Niveau.LISTE.indexOf(this);
    return i >= 0 && i < Niveau.LISTE.length - 1 ? Niveau.LISTE[i + 1] : null;
  }
}
