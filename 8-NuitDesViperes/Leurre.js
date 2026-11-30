// =====================================================================
//  leurre.js — class Leurre extends Vehicle
//  Le "Fantôme leurre" : un double translucide de la Sorcière.
//    - lui : EVADE (le cours) du mort le plus proche, + wander + boundaries ;
//    - les morts proches changent de cible et le POURSUIVENT (pursue).
//  Il les entraîne loin de vous, puis éclate en les blessant.
// =====================================================================
class Leurre extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.maxSpeed = 3.4;
    this.maxForce = 0.25;
    this.r = 14;
    this.vie = 7 * 60;
    this.distanceCercle = 80;
    this.wanderRadius = 40;
  }

  applyBehaviors(menace) {
    let debug = Vehicle.debug;
    Vehicle.debug = false;
    if (menace) this.applyForce(this.evade(menace).mult(1.6));
    this.applyForce(this.wander().mult(0.7));
    this.applyForce(this.boundaries(ZONE.x0, ZONE.y0, ZONE.x1 - ZONE.x0, ZONE.y1 - ZONE.y0, 60).mult(3));
    Vehicle.debug = debug;
  }

  update() {
    super.update();
    this.vie--;
  }

  show3D(g) {
    let a = 0.5 + 0.3 * sin(frameCount * 0.2);
    g.push();
    g.translate(this.pos.x, 0, this.pos.y);
    g.rotateY(-this.vel.heading());
    g.noStroke();
    g.emissiveMaterial(120, 170, 200);
    g.fill(200, 235, 255, 120 * a + 40);
    g.translate(0, -22, 0);
    g.rotateX(PI);
    g.cone(15, 44, 10, 1); // robe
    g.rotateX(-PI);
    g.translate(0, -30, 0);
    g.sphere(8, 8, 6); // tête
    g.translate(0, -12, 0);
    g.rotateX(PI);
    g.cone(12, 24, 8, 1); // chapeau pointu
    g.pop();
  }
}
