// =====================================================================
//  vortex.js — class Vortex extends Vehicle
//  Le sort "Vortex" : un tourbillon IMMOBILE (maxSpeed = 0). Pendant
//  3 secondes, les morts dans son rayon font ARRIVE vers son centre
//  (ils sont aspirés et s'entassent), puis il EXPLOSE.
// =====================================================================
class Vortex extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.maxSpeed = 0;
    this.rayon = 330;
    this.duree = 190;
    this.chrono = this.duree;
    this.rayonExplosion = 140;
  }

  update() {
    this.chrono--;
  }

  explose() {
    return this.chrono <= 0;
  }

  show3D(g) {
    let t = 1 - this.chrono / this.duree;
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -3, this.pos.y);
    g.rotateX(HALF_PI);
    g.emissiveMaterial(120, 40, 200);
    for (let k = 0; k < 4; k++) {
      let r = ((k / 4 + frameCount * 0.02) % 1) * 160 * (1 - 0.5 * t) + 10;
      g.fill(200, 120, 255, 160 * (1 - r / 170));
      g.torus(r, 2.5, 32, 3);
    }
    g.pop();
    // colonne qui tourne
    g.push();
    g.translate(this.pos.x, -40, this.pos.y);
    g.rotateY(frameCount * 0.3);
    g.emissiveMaterial(160, 60, 255);
    g.fill(210, 150, 255, 90);
    g.cylinder(12 + 18 * t, 80, 8, 1, false, false);
    g.pop();
  }
}
