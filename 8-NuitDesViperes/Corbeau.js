// =====================================================================
//  corbeau.js — class Corbeau extends Vehicle
//  Un corbeau du manoir qui attaque les vipères. Petite machine à
//  états (= "Action Selection" de Reynolds, niveau 1 de sa hiérarchie) :
//    "rode"    : il tourne dans le ciel (wander + boundaries)
//    "pique"   : il fond sur une vipère (pursue du cours)
//    "remonte" : après l'attaque, il fuit vers le ciel (flee)
//  Il meurt après 4 crachats de venin.
// =====================================================================
class Corbeau extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 13;
    this.maxSpeed = 4;
    this.maxForce = 0.18;
    this.vel = p5.Vector.random2D().mult(2);
    this.distanceCercle = 70;
    this.wanderRadius = 35;
    this.displaceRange = 0.4;

    this.etat = "rode";
    this.chrono = floor(random(90, 200)); // frames avant de piquer
    this.cible = null;
    this.pv = 4;
    this.flash = 0;
    this.phase = random(TWO_PI);
    this.colere = 1; // multiplicateur de vitesse (lune de sang)
  }

  applyBehaviors(viperes, limiteHaut) {
    this.chrono--;
    // ralenti par le venin acide (vipères des marais)
    let f = this.ralenti > 0 ? 0.5 : 1;

    if (this.etat === "rode") {
      this.maxSpeed = 3 * this.colere * f;
      this.applyForce(this.wander());
      let bords = this.boundaries(0, 0, width, limiteHaut + 60, 40);
      this.applyForce(bords.mult(2));
      if (this.chrono <= 0 && viperes.length > 0) {
        this.etat = "pique";
        this.cible = random(viperes);
        this.chrono = 240; // il abandonne s'il ne l'a pas eue en 4 s
      }
    } else if (this.etat === "pique") {
      this.maxSpeed = 5.5 * this.colere * f;
      this.maxForce = 0.22 * this.colere;
      if (this.cible === null || this.cible.mort || this.chrono <= 0) {
        this.remonter();
      } else {
        this.applyForce(this.pursue(this.cible));
      }
    } else {
      // "remonte" : il s'éloigne de son point d'attaque puis repart rôder
      this.maxSpeed = 4;
      this.applyForce(this.seek(this.pointRetraite));
      if (this.chrono <= 0 || this.pos.y < limiteHaut * 0.6) {
        this.etat = "rode";
        this.chrono = floor(random(120, 260) / this.colere);
      }
    }
  }

  remonter() {
    this.etat = "remonte";
    this.chrono = 120;
    this.pointRetraite = createVector(this.pos.x + random(-200, 200), random(40, 140));
  }

  // collision avec une vipère pendant le piqué
  attaque(vipere) {
    return this.etat === "pique" && p5.Vector.dist(this.pos, vipere.pos) < this.r + vipere.r;
  }

  touche(degats = 1) {
    this.pv -= degats;
    this.flash = 6;
    // touché, il interrompt son attaque
    if (this.etat === "pique") this.remonter();
  }

  estMort() {
    return this.pv <= 0;
  }

  show() {
    let battement = sin(frameCount * (this.etat === "pique" ? 0.2 : 0.45) + this.phase);
    let r = this.r * (this.pos.y > limiteHaut ? echelleProfondeur(this.pos.y) : 0.8);
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    noStroke();
    if (this.flash > 0) {
      fill(255);
      this.flash--;
    } else {
      fill(12, 10, 16);
    }
    // corps + queue
    ellipse(0, 0, r * 2.2, r * 0.9);
    triangle(-r, 0, -r * 1.7, -r * 0.4, -r * 1.7, r * 0.4);
    // ailes (repliées en piqué)
    let envergure = this.etat === "pique" ? 0.8 : 2;
    beginShape();
    vertex(r * 0.3, 0);
    vertex(-r * 0.3, -r * envergure * battement);
    vertex(-r * 0.8, -r * envergure * 0.6 * battement);
    vertex(-r * 0.4, 0);
    endShape(CLOSE);
    beginShape();
    vertex(r * 0.3, 0);
    vertex(-r * 0.3, r * envergure * battement);
    vertex(-r * 0.8, r * envergure * 0.6 * battement);
    vertex(-r * 0.4, 0);
    endShape(CLOSE);
    // bec + œil rouge
    fill(60, 50, 40);
    triangle(r * 1.05, -r * 0.15, r * 1.05, r * 0.15, r * 1.5, 0);
    fill(255, 40, 40);
    circle(r * 0.75, -r * 0.15, r * 0.25);
    pop();

    if (Vehicle.debug && this.cible && this.etat === "pique") {
      push();
      stroke(255, 0, 0, 120);
      line(this.pos.x, this.pos.y, this.cible.pos.x, this.cible.pos.y);
      pop();
    }
    this.drawVitesseDebug();
  }
}
