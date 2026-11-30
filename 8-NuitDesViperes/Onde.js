// =====================================================================
//  onde.js — class Onde extends Vehicle
//  Amélioration "Lanterne sacrée" : une onde de lumière part de la
//  lanterne. Son rayon grandit (comme la main de zombie, c'est un
//  Vehicle immobile dont la taille est animée). Les goules touchées
//  par le front de l'onde reçoivent des dégâts et une force de FLEE
//  qui les repousse loin de la lanterne.
// =====================================================================
class Onde extends Vehicle {
  constructor(x, y, rayonMax, degats) {
    super(x, y);
    this.r = 10;
    this.rayonMax = rayonMax;
    this.degats = degats;
    this.maxSpeed = 0;
    this.touchees = new Set();
    this.finie = false;
  }

  update() {
    this.r += 12;
    if (this.r >= this.rayonMax) this.finie = true;
  }

  // le front de l'onde passe-t-il sur cette goule (une seule fois) ?
  atteint(goule) {
    if (this.touchees.has(goule)) return false;
    if (p5.Vector.dist(this.pos, goule.pos) > this.r) return false;
    this.touchees.add(goule);
    return true;
  }

  show() {
    let a = 1 - this.r / this.rayonMax;
    push();
    noFill();
    stroke(255, 230, 150, 220 * a);
    strokeWeight(6 * a + 1);
    ellipse(this.pos.x, this.pos.y, this.r * 2, this.r * 1.4);
    stroke(255, 255, 255, 120 * a);
    strokeWeight(2);
    ellipse(this.pos.x, this.pos.y, this.r * 1.9, this.r * 1.33);
    pop();
  }

  // 3D : un anneau de lumière qui s'élargit au ras du sol
  show3D(g) {
    let a = 1 - this.r / this.rayonMax;
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -3, this.pos.y);
    g.rotateX(HALF_PI);
    g.emissiveMaterial(255 * a, 220 * a, 140 * a);
    g.fill(255, 230, 150, 200 * a);
    g.torus(this.r, 2 + 4 * a, 24, 4);
    g.pop();
  }
}
