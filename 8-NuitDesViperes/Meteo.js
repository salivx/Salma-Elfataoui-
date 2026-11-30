// =====================================================================
//  meteo.js — class Meteo
//  La météo dynamique. Ce n'est pas un élément graphique qui se
//  déplace : c'est un "gestionnaire" qui
//   - choisit le temps qu'il fait et le change au hasard toutes les
//     30 à 50 secondes (chaque partie est différente) ;
//   - calcule le VENT : une force (p5.Vector) qui varie avec un bruit
//     de Perlin (rafales) et que l'on applique aux vipères, feux
//     follets, crachats, brume et gouttes (steering : applyForce) ;
//   - gère les particules (Goutte, qui sont des Vehicle) ;
//   - déclenche les éclairs pendant l'orage.
// =====================================================================
class Meteo {
  static TYPES = {
    clair: { nom: "Nuit claire", brume: 0.3, particules: 0, type: null, vent: 0.004 },
    brouillard: { nom: "Brouillard épais", brume: 1, particules: 0, type: null, vent: 0.003 },
    pluie: { nom: "Pluie glaciale", brume: 0.5, particules: 220, type: "pluie", vent: 0.018 },
    orage: { nom: "Orage", brume: 0.4, particules: 340, type: "pluie", vent: 0.04 },
    cendres: { nom: "Pluie de cendres", brume: 0.6, particules: 140, type: "cendre", vent: 0.01 },
  };

  constructor(typesPossibles, sons) {
    this.typesPossibles = typesPossibles;
    this.sons = sons;
    this.type = random(typesPossibles);
    this.densiteBrume = Meteo.TYPES[this.type].brume;
    this.vent = createVector(0, 0);
    this.directionVent = random() < 0.5 ? -1 : 1;
    this.gouttes = [];
    this.eclair = 0; // 1 au moment de l'éclair, puis décroît
    this.trajetEclair = [];
    this.prochainChangement = floor(random(1800, 3000));
    this.annonce = null; // texte à afficher quand la météo change
  }

  get nom() {
    return Meteo.TYPES[this.type].nom;
  }

  update() {
    let def = Meteo.TYPES[this.type];

    // --- changement de météo au hasard
    this.prochainChangement--;
    if (this.prochainChangement <= 0 && this.typesPossibles.length > 1) {
      let autres = this.typesPossibles.filter((t) => t !== this.type);
      this.changer(random(autres));
    }

    // --- la brume s'épaissit ou se dissipe doucement
    this.densiteBrume = lerp(this.densiteBrume, def.brume, 0.005);

    // --- vent : force de base + rafales (bruit de Perlin)
    let rafale = noise(frameCount * 0.01) * 2;
    if (this.type === "orage") rafale *= 1.6;
    let cible = createVector(this.directionVent * def.vent * rafale, 0);
    this.vent.lerp(cible, 0.02);

    // --- particules : on en ajoute ou on en retire jusqu'au nombre voulu
    let actives = this.gouttes.filter((g) => g.active && g.type === def.type);
    if (def.type !== null && actives.length < def.particules) {
      for (let i = 0; i < 4; i++) this.gouttes.push(new Goutte(def.type));
    }
    for (let g of this.gouttes) {
      if (g.type !== def.type) g.active = false; // elle finit sa chute puis disparaît
    }
    for (let i = this.gouttes.length - 1; i >= 0; i--) {
      let g = this.gouttes[i];
      g.applyBehaviors(this.vent);
      g.update();
      if (g.fini) this.gouttes.splice(i, 1);
    }

    // --- éclairs pendant l'orage
    if (this.eclair > 0) this.eclair = max(0, this.eclair - 0.05);
    if (this.type === "orage" && random() < 1 / 260) this.declencherEclair();
  }

  changer(type) {
    this.type = type;
    this.directionVent = random() < 0.5 ? -1 : 1;
    this.prochainChangement = floor(random(1800, 3000));
    this.annonce = Meteo.TYPES[type].nom;
    if (type === "orage") this.declencherEclair();
  }

  declencherEclair() {
    this.eclair = 1;
    // trajet en zigzag depuis le haut du ciel
    this.trajetEclair = [];
    let x = random(width * 0.1, width * 0.9);
    let y = 0;
    while (y < limiteHaut * 0.85) {
      this.trajetEclair.push(createVector(x, y));
      x += random(-40, 40);
      y += random(20, 45);
    }
    if (this.sons) this.sons.tonnerre();
  }

  // pluie / cendres : dessinées par-dessus la scène
  dessinerParticules() {
    for (let g of this.gouttes) g.show();
  }

  // éclair + flash blanc : dessinés après l'obscurité
  dessinerEclair() {
    if (this.eclair <= 0) return;
    push();
    noStroke();
    fill(220, 225, 255, this.eclair * 110);
    rect(0, 0, width, height);
    if (this.eclair > 0.6) {
      noFill();
      stroke(240, 240, 255, 255 * this.eclair);
      strokeWeight(3);
      beginShape();
      for (let p of this.trajetEclair) vertex(p.x, p.y);
      endShape();
      stroke(160, 170, 255, 120 * this.eclair);
      strokeWeight(9);
      beginShape();
      for (let p of this.trajetEclair) vertex(p.x, p.y);
      endShape();
    }
    pop();
  }
}
