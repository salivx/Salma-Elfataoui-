// =====================================================================
//  obus.js — class Obus extends Vehicle
//  Le crachat EN CLOCHE du cracheur (mode 3D). Au tir, il vise un point
//  FIXE au sol (là où sera sa cible un peu plus tard) : un cercle violet
//  apparaît à cet endroit et se resserre jusqu'à l'impact. Il suffit de
//  sortir du cercle pour l'esquiver : un ennemi qu'on apprend à lire.
//  Déplacement : ARRIVE vers le point d'impact (sur le sol), et une
//  hauteur en parabole pour l'affichage (la cloche).
// =====================================================================
class Obus extends Vehicle {
  constructor(x, y, cibleX, cibleY) {
    super(x, y);
    this.depart = createVector(x, y);
    this.impact = createVector(cibleX, cibleY);
    this.duree = 60; // frames de vol
    this.age = 0;
    let distance = p5.Vector.dist(this.depart, this.impact);
    this.maxSpeed = max(2, (distance / this.duree) * 1.25);
    this.maxForce = 1;
    this.rayonZoneDeFreinage = 30;
    this.rayonExplosion = 48;
    this.explose = false;
    this.hauteurMax = 60 + distance * 0.25;
  }

  applyBehaviors() {
    let debug = Vehicle.debug;
    Vehicle.debug = false;
    this.applyForce(this.arrive(this.impact));
    Vehicle.debug = debug;
  }

  update() {
    super.update();
    this.age++;
    if (this.age >= this.duree) this.explose = true;
  }

  // la cible (vipère ou Sorcière) est-elle dans le rayon de l'impact ?
  atteint(pos) {
    return p5.Vector.dist(pos, this.impact) < this.rayonExplosion;
  }

  show3D(g) {
    let t = this.age / this.duree;
    let hauteur = -this.hauteurMax * 4 * t * (1 - t) - 12; // parabole
    g.push();
    g.noStroke();
    // le projectile
    g.push();
    g.translate(this.pos.x, hauteur, this.pos.y);
    g.emissiveMaterial(150, 60, 220);
    g.fill(200, 130, 255);
    g.sphere(7, 6, 5);
    g.pop();
    // le cercle d'impact au sol : il se resserre avant l'impact
    g.translate(this.impact.x, -2.5, this.impact.y);
    g.rotateX(HALF_PI);
    g.emissiveMaterial(120, 30, 180);
    g.fill(200, 90, 255, 70 + 120 * t);
    g.torus(this.rayonExplosion * (1.4 - 0.4 * t), 2, 24, 3);
    g.fill(160, 60, 220, 50 * t);
    g.ellipse(0, 0, this.rayonExplosion * 2 * t, this.rayonExplosion * 2 * t, 16);
    g.pop();
  }
}
