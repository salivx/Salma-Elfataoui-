// =====================================================================
//  penitent.js — class Penitent extends Vehicle
//  Une procession de fantômes encapuchonnés qui portent des cierges et
//  font sans fin le tour de la cour. Ils sont neutres (ni amis ni
//  ennemis) : c'est la démonstration du PATH FOLLOWING du cours.
//  applyBehaviors = somme pondérée (comme l'exemple 5-3 du cours) :
//    follow(chemin) × 2   +   separate(pénitents) × 1.2   +   avoid × 2
//  Ils réapparaissent en douceur et ne sortent jamais de leur allée.
// =====================================================================
class Penitent extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 12;
    this.maxSpeed = random(1.1, 1.5);
    this.maxForce = 0.08;
    this.vel = p5.Vector.random2D().mult(this.maxSpeed);
    this.poidsChemin = 2;
    this.poidsSeparation = 1.2;
    this.poidsAvoid = 2;
    this.phase = random(TWO_PI);
  }

  applyBehaviors(chemin, penitents, obstacles) {
    let f = this.follow(chemin);
    let s = this.separate(penitents, this.r * 3.5);
    let a = this.avoid(obstacles);
    f.mult(this.poidsChemin);
    s.mult(this.poidsSeparation);
    a.mult(this.poidsAvoid);
    this.applyForce(f);
    this.applyForce(s);
    this.applyForce(a);
  }

  // dessin 2D : robe grise translucide, capuche, cierge allumé
  show() {
    let s = echelleProfondeur(this.pos.y);
    let flotte = sin(frameCount * 0.06 + this.phase) * 2;
    push();
    translate(this.pos.x, this.pos.y);
    scale(s);
    noStroke();
    fill(0, 0, 0, 80);
    ellipse(0, 10, 20, 6);
    translate(0, flotte);
    fill(150, 150, 165, 150);
    triangle(-10, 10, 10, 10, 0, -22);
    fill(110, 110, 125, 170);
    arc(0, -16, 14, 16, PI, TWO_PI);
    fill(10);
    ellipse(0, -14, 6, 7);
    // cierge
    fill(230, 225, 200);
    rect(7, -12, 3, 10);
    fill(255, 200, 80, 120 + 80 * sin(frameCount * 0.3 + this.phase));
    circle(8.5, -15, 7);
    fill(255, 240, 180);
    ellipse(8.5, -14.5, 2.5, 4);
    pop();
    this.drawVitesseDebug();
  }

  // dessin 3D : cône gris translucide + cierge lumineux
  show3D(g) {
    let flotte = sin(frameCount * 0.06 + this.phase) * 2;
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -26 + flotte, this.pos.y);
    g.rotateY(-this.vel.heading());
    g.emissiveMaterial(40, 40, 55);
    g.fill(150, 150, 170, 170);
    g.push();
    g.rotateX(PI);
    g.cone(12, 46, 8, 1);
    g.pop();
    g.translate(0, -26, 0);
    g.sphere(7, 6, 5);
    g.emissiveMaterial(0, 0, 0);
    g.fill(10, 10, 14);
    g.translate(4, 1, 0);
    g.sphere(4, 5, 4);
    // cierge
    g.translate(6, 14, 7);
    g.emissiveMaterial(120, 110, 90);
    g.fill(230, 225, 200);
    g.box(2.5, 10, 2.5);
    g.translate(0, -7, 0);
    g.emissiveMaterial(255, 190, 70);
    g.fill(255, 220, 120);
    g.sphere(2.2, 5, 4);
    g.pop();
  }
}
