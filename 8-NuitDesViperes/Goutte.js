// =====================================================================
//  goutte.js — class Goutte extends Vehicle
//  Une particule de météo : goutte de pluie ou cendre incandescente.
//  Elle tombe sous l'effet de deux forces : la gravité et le vent.
//  Quand elle touche le "sol" (une hauteur au hasard dans la cour,
//  pour donner de la profondeur), elle éclabousse puis repart d'en haut.
// =====================================================================
class Goutte extends Vehicle {
  constructor(type) {
    super(random(-100, width + 100), random(-height, 0));
    this.type = type; // "pluie" ou "cendre"
    if (type === "pluie") {
      this.maxSpeed = random(13, 18);
      this.maxForce = 2;
      this.longueur = random(10, 20);
    } else {
      this.maxSpeed = random(0.8, 1.8);
      this.maxForce = 0.05;
      this.displaceRange = 0.4;
      this.distanceCercle = 20;
      this.wanderRadius = 10;
      this.taille = random(2, 4);
    }
    this.vel = createVector(0, this.maxSpeed * 0.5);
    this.sol = random(limiteHaut * 0.8, height);
    this.eclaboussure = 0;
    this.active = true; // false = elle finit sa chute puis disparaît
    this.fini = false;
  }

  applyBehaviors(vent) {
    if (this.eclaboussure > 0) return;
    let gravite = createVector(0, this.type === "pluie" ? 1 : 0.02);
    this.applyForce(gravite);
    // le vent a beaucoup d'effet sur la pluie et les cendres légères
    this.applyForce(p5.Vector.mult(vent, this.type === "pluie" ? 12 : 0.6));
    if (this.type === "cendre") this.applyForce(this.wander().mult(0.3));
  }

  update() {
    if (this.eclaboussure > 0) {
      this.eclaboussure--;
      if (this.eclaboussure === 0) this.recommencer();
      return;
    }
    super.update();
    if (this.pos.y > this.sol) {
      if (this.type === "pluie") this.eclaboussure = 6;
      else this.recommencer();
    }
  }

  // la goutte repart d'en haut (si la météo est encore active)
  recommencer() {
    if (!this.active) {
      this.fini = true;
      return;
    }
    this.pos.set(random(-100, width + 100), random(-80, -10));
    this.vel.set(0, this.maxSpeed * 0.5);
    this.sol = random(limiteHaut * 0.8, height);
  }

  show() {
    push();
    if (this.type === "pluie") {
      if (this.eclaboussure > 0) {
        noFill();
        stroke(170, 190, 230, 120);
        let e = (6 - this.eclaboussure) * 1.5;
        ellipse(this.pos.x, this.pos.y, e * 3, e);
      } else {
        stroke(170, 190, 230, 110);
        strokeWeight(1.2);
        let dir = this.vel.copy().setMag(this.longueur);
        line(this.pos.x, this.pos.y, this.pos.x - dir.x, this.pos.y - dir.y);
      }
    } else {
      noStroke();
      let scint = 150 + 100 * sin(frameCount * 0.2 + this.pos.x);
      fill(255, 120, 30, 60);
      circle(this.pos.x, this.pos.y, this.taille * 3);
      fill(255, 170, 60, scint);
      circle(this.pos.x, this.pos.y, this.taille);
    }
    pop();
  }
}
