// =====================================================================
//  feuMenteur.js — class FeuMenteur extends Vehicle
//  Le sort "Feu follet menteur" : un feu follet trace un CHEMIN en
//  boucle (un cercle de points) autour d'un piège de feu. Les morts
//  proches oublient leur cible et font PATH FOLLOWING (follow, cours
//  n°5) sur ce chemin : ils tournent en rond... dans les flammes.
//  Le feu follet lui-même suit aussi le chemin (follow).
// =====================================================================
class FeuMenteur extends Vehicle {
  constructor(x, y, centre) {
    super(x, y);
    this.centre = centre.copy();
    this.maxSpeed = 5;
    this.maxForce = 0.4;
    this.r = 8;
    this.vie = 9 * 60;
    // le chemin : un cercle de 12 points autour du piège
    let pts = [];
    for (let i = 0; i < 12; i++) {
      let a = (TWO_PI * i) / 12;
      pts.push(createVector(centre.x + cos(a) * 95, centre.y + sin(a) * 95));
    }
    this.chemin = new Chemin(pts, 22);
  }

  applyBehaviors() {
    let debug = Vehicle.debug;
    Vehicle.debug = false;
    this.applyForce(this.follow(this.chemin));
    Vehicle.debug = debug;
  }

  update() {
    super.update();
    this.vie--;
  }

  show3D(g) {
    let t = frameCount;
    g.push();
    g.noStroke();
    // le cercle de feu (le piège)
    for (let p of this.chemin.points) {
      g.push();
      g.translate(p.x, -10 - 6 * noise(p.x, t * 0.05), p.y);
      g.emissiveMaterial(255, 110, 20);
      g.fill(255, 150, 50, 200);
      g.rotateX(PI);
      g.cone(7, 22 + 8 * noise(p.y, t * 0.08), 5, 1);
      g.pop();
    }
    // le feu follet
    g.translate(this.pos.x, -30 + 5 * sin(t * 0.15), this.pos.y);
    g.emissiveMaterial(80, 255, 200);
    g.fill(150, 255, 220, 220);
    g.sphere(7, 8, 6);
    g.pop();
  }
}
