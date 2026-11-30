// =====================================================================
//  particule.js — class Particule extends Vehicle
//  Les effets visuels des impacts et des morts : éclats, gouttes de
//  venin, éclaboussures au sol, arcs de foudre.
//  Physique : une impulsion de départ, puis une force de FROTTEMENT
//  (opposée à la vitesse) qui la ralentit, et une gravité optionnelle.
//  Types :
//    "eclat" : petit disque lumineux qui s'estompe
//    "tache" : éclaboussure au sol, immobile, qui s'efface lentement
//    "arc"   : arc électrique entre deux points (chaîne de foudre)
// =====================================================================
class Particule extends Vehicle {
  constructor(x, y, couleur, type = "eclat", options = {}) {
    super(x, y);
    this.couleur = color(couleur);
    this.type = type;
    this.vieMax = options.vie || (type === "tache" ? 900 : floor(random(20, 45)));
    this.vie = this.vieMax;
    this.taille = options.taille || random(2, 5);
    this.gravite = options.gravite || 0;
    this.maxSpeed = 12;
    this.maxForce = 5;
    if (type === "eclat") {
      let v = options.vitesse || random(1, 6);
      this.vel = p5.Vector.random2D().mult(v);
    }
    if (type === "arc") this.fin = options.fin.copy();
  }

  applyBehaviors() {
    if (this.type !== "eclat") return;
    // frottement : force opposée à la vitesse
    this.applyForce(this.vel.copy().mult(-0.08));
    if (this.gravite) this.applyForce(createVector(0, this.gravite));
  }

  update() {
    super.update();
    this.vie--;
  }

  estFinie() {
    return this.vie <= 0;
  }

  show() {
    let a = this.vie / this.vieMax;
    let c = this.couleur;
    push();
    if (this.type === "tache") {
      noStroke();
      fill(red(c), green(c), blue(c), 110 * min(1, a * 3));
      ellipse(this.pos.x, this.pos.y, this.taille * 2.2, this.taille);
    } else if (this.type === "arc") {
      stroke(red(c), green(c), blue(c), 255 * a);
      strokeWeight(2);
      noFill();
      // ligne brisée entre les deux points
      beginShape();
      vertex(this.pos.x, this.pos.y);
      for (let i = 1; i < 5; i++) {
        let p = p5.Vector.lerp(this.pos, this.fin, i / 5);
        vertex(p.x + random(-8, 8), p.y + random(-8, 8));
      }
      vertex(this.fin.x, this.fin.y);
      endShape();
    } else {
      noStroke();
      fill(red(c), green(c), blue(c), 255 * a);
      circle(this.pos.x, this.pos.y, this.taille * (0.5 + a));
    }
    pop();
  }

  // 3D : éclats = petits cubes lumineux ; taches = disques au sol ;
  // arcs = traits de foudre
  show3D(g) {
    let a = this.vie / this.vieMax;
    let c = this.couleur;
    g.push();
    g.noStroke();
    if (this.type === "tache") {
      g.translate(this.pos.x, -2.5, this.pos.y);
      g.rotateX(HALF_PI);
      g.fill(red(c), green(c), blue(c), 140 * min(1, a * 3));
      g.ellipse(0, 0, this.taille * 2.4, this.taille * 1.6, 8);
    } else if (this.type === "arc") {
      g.stroke(red(c), green(c), blue(c), 255 * a);
      g.strokeWeight(2);
      g.line(this.pos.x, -16, this.pos.y, this.fin.x, -16, this.fin.y);
    } else {
      // l'éclat monte puis retombe (hauteur = fonction de l'âge)
      let h = -10 - 18 * sin(PI * (1 - a));
      g.translate(this.pos.x, h, this.pos.y);
      g.emissiveMaterial(red(c) * 0.6, green(c) * 0.6, blue(c) * 0.6);
      g.fill(red(c), green(c), blue(c));
      g.box(this.taille * (0.4 + a * 0.6));
    }
    g.pop();
  }
}
