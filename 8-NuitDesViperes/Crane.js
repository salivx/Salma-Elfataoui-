// =====================================================================
//  crane.js — class Crane extends Vehicle
//  Amélioration "Crânes orbitaux" : des crânes enflammés tournent
//  autour de la lanterne et blessent les goules qu'ils traversent.
//  Steering : la cible est un point qui tourne sur un cercle autour de
//  la lanterne ; le crâne la rejoint avec ARRIVE. Résultat : une orbite
//  souple qui "traîne" un peu quand la lanterne bouge vite.
// =====================================================================
class Crane extends Vehicle {
  constructor(x, y, angle) {
    super(x, y);
    this.angle = angle;
    this.r = 11;
    this.maxSpeed = 14;
    this.maxForce = 2.5;
    this.rayonZoneDeFreinage = 40;
    this.dejaTouche = new Map(); // goule -> frame du dernier coup
  }

  applyBehaviors(centre, rayonOrbite, vitesseRotation) {
    this.angle += vitesseRotation;
    let cible = createVector(centre.x + cos(this.angle) * rayonOrbite, centre.y + sin(this.angle) * rayonOrbite * 0.7);
    this.applyForce(this.arrive(cible));
  }

  // peut-il frapper cette goule ? (un coup toutes les 30 frames par goule)
  peutToucher(goule) {
    let dernier = this.dejaTouche.get(goule) || -999;
    if (frameCount - dernier < 30) return false;
    if (p5.Vector.dist(this.pos, goule.pos) > this.r + goule.r) return false;
    this.dejaTouche.set(goule, frameCount);
    return true;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    // flammes
    fill(80, 200, 255, 60);
    circle(0, 0, 34 + random(-3, 3));
    fill(140, 230, 255, 120);
    triangle(-7, 2, 7, 2, random(-3, 3), -16);
    // crâne
    fill(235, 230, 215);
    ellipse(0, 0, 18, 16);
    rect(-5, 4, 10, 6, 2);
    fill(20);
    ellipse(-4, -1, 5, 6);
    ellipse(4, -1, 5, 6);
    triangle(-1, 3, 1, 3, 0, 5);
    pop();
  }

  // 3D : un crâne blanc entouré d'une flamme bleue
  show3D(g) {
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -24, this.pos.y);
    g.emissiveMaterial(60, 160, 255);
    g.fill(120, 210, 255, 120);
    g.sphere(9 + random(-1, 1), 6, 5);
    g.emissiveMaterial(120, 120, 110);
    g.fill(235, 230, 215);
    g.sphere(6, 6, 5);
    g.pop();
  }
}
