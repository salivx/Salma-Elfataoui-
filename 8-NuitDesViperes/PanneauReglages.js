// =====================================================================
//  panneauReglages.js — class PanneauReglages
//  Les CURSEURS demandés dans les exercices du cours (createSlider) :
//  on règle en direct les paramètres des steering behaviors et on voit
//  tout de suite l'effet. Le panneau s'affiche dans le MODE LIBRE quand
//  le mode debug est actif (touche D), à côté des vecteurs de debug.
//
//  Chaque curseur a une fonction "appliquer" qui recopie sa valeur dans
//  les vipères (ou dans un paramètre statique) à chaque frame.
// =====================================================================
class PanneauReglages {
  constructor() {
    this.boite = createDiv("");
    this.boite.style("position", "absolute");
    this.boite.style("background", "rgba(10, 4, 20, 0.88)");
    this.boite.style("border", "1px solid #7a3a5a");
    this.boite.style("border-radius", "8px");
    this.boite.style("padding", "10px 12px");
    this.boite.style("color", "#eee");
    this.boite.style("font", "13px Georgia, serif");
    this.boite.style("width", "250px");
    this.boite.style("user-select", "none");
    let titre = createDiv("Réglages (steering behaviors)");
    titre.style("font-weight", "bold");
    titre.style("color", "#ff8080");
    titre.style("margin-bottom", "6px");
    titre.parent(this.boite);

    // [libellé, min, max, valeur, pas, application à chaque vipère / globale]
    this.reglages = [
      ["Vitesse max", 1, 10, 4.5, 0.1, (v, val) => (v.maxSpeed = val * (v.estReine ? 1.1 : 1))],
      ["Force max", 0.05, 1, 0.25, 0.01, (v, val) => (v.maxForce = val)],
      ["Évitement : longueur ahead", 10, 200, 60, 1, (v, val) => (v.distanceAhead = val)],
      ["Évitement : largeur de la zone", 2, 40, 10, 1, (v, val) => (v.largeurZoneEvitementDevantVaisseau = val)],
      ["Poids de l'évitement", 0, 6, 3, 0.1, (v, val) => (v.poidsAvoid = val)],
      ["Poids de la séparation", 0, 5, 1.5, 0.1, (v, val) => (v.poidsSeparation = val)],
      ["Freinage (arrive) : rayon", 20, 300, 100, 1, (v, val) => (v.rayonZoneDeFreinage = val)],
      ["Leader : distance derrière", 20, 200, 70, 1, null, (val) => (Vipere.LEADER_BEHIND_DIST = val)],
      ["Leader : rayon de vue", 20, 200, 60, 1, null, (val) => (Vipere.LEADER_SIGHT_RADIUS = val)],
      ["Pursue / evade : prédiction (frames)", 2, 30, 10, 1, null, (val) => (Vehicle.prediction = val)],
    ];
    this.curseurs = [];
    for (let r of this.reglages) {
      let ligne = createDiv("");
      ligne.parent(this.boite);
      ligne.style("margin", "4px 0");
      let label = createDiv("");
      label.parent(ligne);
      let curseur = createSlider(r[1], r[2], r[3], r[4]);
      curseur.parent(ligne);
      curseur.style("width", "100%");
      this.curseurs.push({ def: r, curseur, label });
    }
    this.visible = true;
    this.cacher();
  }

  afficher() {
    if (this.visible) return;
    this.boite.style("display", "block");
    this.visible = true;
  }

  cacher() {
    if (!this.visible) return;
    this.boite.style("display", "none");
    this.visible = false;
  }

  // la souris est-elle sur le panneau ? (pour ne pas poser d'obstacle
  // en réglant un curseur)
  contient(x, y) {
    if (!this.visible) return false;
    let r = this.boite.elt.getBoundingClientRect();
    let c = document.querySelector("canvas").getBoundingClientRect();
    return x + c.left >= r.left && x + c.left <= r.right && y + c.top >= r.top && y + c.top <= r.bottom;
  }

  // à chaque frame : visible seulement en mode libre + debug
  mettreAJour(partie) {
    let actif = partie !== null && partie.libre && Vehicle.debug && etat === "jeu";
    if (!actif) {
      this.cacher();
      return;
    }
    this.afficher();
    this.boite.position(width - 290, 70);
    for (let c of this.curseurs) {
      let val = c.curseur.value();
      c.label.html(c.def[0] + " : <b>" + val + "</b>");
      if (c.def[5]) for (let v of partie.viperes) c.def[5](v, val);
      if (c.def[6]) c.def[6](val);
    }
  }
}
