// =====================================================================
//  ectoplasme.js — class Ectoplasme extends Vehicle
//  Projectile du Spectre. Deux types :
//   - avec une cible (une vipère) : comportement seek, mais avec une
//     petite maxForce -> il tourne lentement, on peut l'esquiver ;
//   - sans cible (spirale) : il va tout droit.
//  Les obstacles bloquent les ectoplasmes : se cacher derrière une
//  tombe protège (idée du comportement "hide" de Reynolds).
// =====================================================================
class Ectoplasme extends Vehicle {
  constructor(x, y, direction, cible) {
    super(x, y);
    this.cible = cible;
    this.r = 7;
    this.maxSpeed = cible ? 3.4 : 2.8;
    this.maxForce = 0.06;
    this.vel = direction.copy().setMag(this.maxSpeed);
    this.vie = 420;
    this.mort = false;
    this.phase = random(TWO_PI);
  }

  applyBehaviors() {
    if (this.cible && !this.cible.mort) {
      this.applyForce(this.seek(this.cible.pos));
    }
  }

  update() {
    super.update();
    this.vie--;
    if (this.vie <= 0) this.mort = true;
    if (this.pos.x < ZONE.x0 - 150 || this.pos.x > ZONE.x1 + 150 || this.pos.y < ZONE.y0 - 400 || this.pos.y > ZONE.y1 + 150) {
      this.mort = true;
    }
  }

  // collision avec une vipère
  touche(vipere) {
    return p5.Vector.dist(this.pos, vipere.pos) < this.r + vipere.r * 0.8;
  }

  // bloqué par un obstacle
  heurteObstacle(obstacles) {
    for (let o of obstacles) {
      if (p5.Vector.dist(this.pos, o.pos) < o.r * 0.8) return true;
    }
    return false;
  }

  show() {
    let pulse = 1 + 0.25 * sin(frameCount * 0.3 + this.phase);
    push();
    noStroke();
    fill(170, 90, 255, 50);
    circle(this.pos.x, this.pos.y, this.r * 5 * pulse);
    fill(200, 150, 255, 160);
    circle(this.pos.x, this.pos.y, this.r * 2.4);
    fill(250, 235, 255);
    circle(this.pos.x, this.pos.y, this.r);
    pop();
  }

  // 3D : une boule violette qui pulse, à hauteur de poitrine
  show3D(g) {
    let pulse = 1 + 0.25 * sin(frameCount * 0.3 + this.phase);
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -18, this.pos.y);
    g.emissiveMaterial(170, 90, 255);
    g.fill(200, 150, 255, 200);
    g.sphere(this.r * 0.8 * pulse, 6, 5);
    g.pop();
  }
}
