// =====================================================================
//  ame.js — class Ame extends Vehicle
//  L'âme lâchée par un mort-vivant détruit (l'"expérience" du joueur).
//  Elle flotte sur place ; quand la lanterne ou une vipère passe dans
//  le rayon de l'aimant, elle est aspirée : SEEK vers le collecteur,
//  avec une maxSpeed qui augmente -> effet d'aspiration.
// =====================================================================
class Ame extends Vehicle {
  constructor(x, y, valeur = 1) {
    super(x, y);
    this.valeur = valeur;
    this.r = valeur >= 5 ? 7 : 4;
    this.maxSpeed = 1;
    this.maxForce = 0.6;
    // petite projection au moment où elle sort du corps
    this.vel = p5.Vector.random2D().mult(random(1, 2.5));
    this.aspiree = false;
    this.ramassee = false;
    this.vie = 1800; // 30 s avant de disparaître
    this.phase = random(TWO_PI);
  }

  // collecteurs : la lanterne + les vipères ; aimant : rayon d'aspiration
  applyBehaviors(collecteurs, aimant) {
    let cible = null;
    let dMin = this.aspiree ? Infinity : aimant;
    for (let c of collecteurs) {
      let d = p5.Vector.dist(this.pos, c);
      if (d < dMin) {
        dMin = d;
        cible = c;
      }
    }
    if (cible !== null) {
      this.aspiree = true;
      this.maxSpeed = min(14, this.maxSpeed + 0.5);
      this.applyForce(this.seek(cible));
      if (dMin < 14) this.ramassee = true;
    } else {
      // freinage doux : vitesse désirée nulle (arrive vers sa position)
      this.maxSpeed = 1;
      this.applyForce(this.arrive(this.pos).mult(0.2));
    }
  }

  update() {
    super.update();
    this.vie--;
  }

  show() {
    let p = 1 + 0.25 * sin(frameCount * 0.2 + this.phase);
    let grosse = this.valeur >= 5;
    push();
    noStroke();
    fill(grosse ? color(255, 200, 80, 60) : color(110, 220, 255, 55));
    circle(this.pos.x, this.pos.y, this.r * 4 * p);
    fill(grosse ? color(255, 230, 150) : color(190, 240, 255));
    circle(this.pos.x, this.pos.y, this.r * 1.6);
    pop();
  }

  // 3D : une petite lumière qui flotte et monte/descend
  show3D(g) {
    let grosse = this.valeur >= 5;
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -8 - 3 * sin(frameCount * 0.1 + this.phase), this.pos.y);
    g.emissiveMaterial(grosse ? 255 : 110, grosse ? 200 : 220, grosse ? 80 : 255);
    g.fill(grosse ? 255 : 190, grosse ? 230 : 240, grosse ? 150 : 255);
    g.sphere(this.r * 0.9, 5, 4);
    g.pop();
  }
}
