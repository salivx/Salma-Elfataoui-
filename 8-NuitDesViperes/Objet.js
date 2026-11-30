// =====================================================================
//  objet.js — class Objet extends Vehicle
//  Les objets à RAMASSER dans L'Invasion 3D (la Sorcière marche dessus) :
//    "huile"    : flasque d'huile, ravive la flamme (+35)
//    "coffre"   : coffre lâché par un ennemi d'élite = un pouvoir gratuit
//    "vitesse"  : rune bleue, la Sorcière court 50 % plus vite (10 s)
//    "frenesie" : rune verte, les vipères crachent 3× plus vite (8 s)
//    "gel"      : rune blanche, le temps se fige pour les morts (5 s)
//  Ils flottent et tournent sur eux-mêmes (animation), et s'en vont au
//  bout d'un moment : il faut prendre des risques pour aller les chercher.
// =====================================================================
class Objet extends Vehicle {
  static COULEURS = {
    huile: [255, 180, 60],
    coffre: [255, 210, 80],
    vitesse: [90, 200, 255],
    frenesie: [120, 255, 90],
    gel: [210, 240, 255],
  };

  constructor(x, y, type) {
    super(x, y);
    this.type = type;
    this.r = 14;
    this.maxSpeed = 0;
    this.vie = type === "coffre" ? 2400 : 1500;
    this.ouverture = 0; // animation d'ouverture du coffre
    this.ramasse = false;
    this.phase = random(TWO_PI);
  }

  update() {
    this.vie--;
    if (this.ouverture > 0) this.ouverture--;
  }

  show3D(g) {
    let t = frameCount * 0.04 + this.phase;
    let c = Objet.COULEURS[this.type];
    let clignote = this.vie < 240 && frameCount % 12 < 6;
    if (clignote) return;
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -20 + sin(t * 2) * 4, this.pos.y);
    // halo lumineux
    g.emissiveMaterial(c[0] * 0.4, c[1] * 0.4, c[2] * 0.4);
    g.fill(c[0], c[1], c[2], 30);
    g.sphere(11, 8, 6);
    // un rond lumineux au sol, pour le repérer de loin
    g.push();
    g.translate(0, 18 - sin(t * 2) * 4, 0);
    g.rotateX(HALF_PI);
    g.torus(16, 1.4, 20, 3);
    g.pop();
    g.rotateY(t);
    if (this.type === "huile") {
      g.emissiveMaterial(160, 90, 10);
      g.fill(230, 150, 40, 230);
      g.cylinder(6, 14, 10, 1); // flasque
      g.translate(0, -10, 0);
      g.fill(120, 90, 60);
      g.cylinder(2.5, 6, 6, 1); // goulot
      g.translate(0, -4, 0);
      g.fill(90, 60, 30);
      g.sphere(2.6, 5, 4); // bouchon
    } else if (this.type === "coffre") {
      g.emissiveMaterial(60, 40, 10);
      g.fill(110, 70, 35);
      g.box(20, 12, 13);
      g.fill(230, 190, 60);
      g.box(21, 2.5, 14); // bande dorée
      // couvercle qui s'ouvre
      g.translate(0, -6, -6.5);
      g.rotateX(this.ouverture > 0 ? -1.2 : 0);
      g.translate(0, -2, 6.5);
      g.fill(120, 78, 38);
      g.box(20, 4, 13);
    } else {
      // rune : deux pointes (cônes) collées, qui tournent
      g.emissiveMaterial(c[0] * 0.8, c[1] * 0.8, c[2] * 0.8);
      g.fill(c[0], c[1], c[2]);
      g.cone(7, 10, 4, 1);
      g.rotateX(PI);
      g.translate(0, 10, 0);
      g.cone(7, 10, 4, 1);
    }
    g.pop();
  }
}
