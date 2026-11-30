// =====================================================================
//  feuFollet.js — class FeuFollet extends Vehicle
//  Une âme perdue (feu follet) qui flotte dans la cour. Les vipères
//  doivent la toucher pour la récupérer (points + combo).
//  Comportements :
//    - wander pour flotter au hasard ;
//    - evade (du cours) quand une vipère s'approche : il fuit en
//      anticipant sa trajectoire -> il faut l'encercler ;
//    - boundaries pour rester dans la cour ;
//    - le vent le pousse.
//  Il s'éteint au bout de quelques secondes : il faut se dépêcher.
// =====================================================================
class FeuFollet extends Vehicle {
  // peur : 1 = normal ; plus petit = il fuit moins loin et moins vite
  constructor(x, y, dore = false, peur = 1) {
    super(x, y);
    this.dore = dore; // âme dorée : rare, vaut beaucoup plus
    this.r = dore ? 11 : 8;
    this.maxSpeed = dore ? 3.4 : 2.4;
    this.maxForce = 0.12;
    this.vel = p5.Vector.random2D();
    this.distanceCercle = 50;
    this.wanderRadius = 25;
    this.displaceRange = 0.5;
    this.vieMax = dore ? 480 : 900;
    this.vie = this.vieMax;
    this.ramasse = false;
    this.phase = random(TWO_PI);
    this.rayonPeur = (dore ? 150 : 110) * peur;
    this.maxSpeed *= 0.5 + 0.5 * peur;
  }

  applyBehaviors(viperes, limiteHaut, vent = null) {
    this.applyForce(this.wander());

    // la vipère la plus proche dans le rayon de peur -> evade
    let menace = null;
    let dMin = this.rayonPeur;
    for (let v of viperes) {
      let d = p5.Vector.dist(this.pos, v.pos);
      if (d < dMin) {
        dMin = d;
        menace = v;
      }
    }
    if (menace !== null) {
      let fuite = this.evade(menace);
      fuite.mult(1.5);
      this.applyForce(fuite);
    }

    let bords = this.boundaries(30, limiteHaut + 20, width - 60, height - limiteHaut - 40, 50);
    this.applyForce(bords.mult(2));
    if (vent !== null) this.applyForce(p5.Vector.mult(vent, 0.8));
  }

  update() {
    super.update();
    this.vie--;
  }

  estEteint() {
    return this.vie <= 0;
  }

  // une vipère (ou la tête du serpent) le touche ?
  estAttrapePar(vipere) {
    return p5.Vector.dist(this.pos, vipere.pos) < this.r + vipere.r + 4;
  }

  show() {
    // clignote quand il va s'éteindre
    let fin = this.vie < 120 && frameCount % 10 < 5;
    let pulse = 1 + 0.2 * sin(frameCount * 0.15 + this.phase);
    let c = this.dore ? [255, 210, 80] : [120, 220, 255];
    push();
    translate(this.pos.x, this.pos.y + sin(frameCount * 0.07 + this.phase) * 4);
    noStroke();
    fill(c[0], c[1], c[2], fin ? 20 : 45);
    circle(0, 0, this.r * 6 * pulse);
    fill(c[0], c[1], c[2], fin ? 60 : 130);
    circle(0, 0, this.r * 2.6 * pulse);
    // flamme
    fill(255, 255, 255, fin ? 100 : 230);
    beginShape();
    vertex(0, -this.r * 1.8);
    vertex(this.r * 0.55, 0);
    vertex(0, this.r * 0.6);
    vertex(-this.r * 0.55, 0);
    endShape(CLOSE);
    pop();
  }
}
