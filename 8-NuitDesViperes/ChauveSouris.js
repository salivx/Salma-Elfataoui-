// =====================================================================
//  chauveSouris.js — class ChauveSouris extends Vehicle
//  Deux usages :
//   - ambiance : elles volent EN NUÉE dans le ciel au-dessus du manoir.
//     C'est un vrai BOIDS (cours n°7) : align + cohesion + separate,
//     plus un peu de wander et boundaries pour rester dans le ciel ;
//   - événement "Nuée" : elles traversent la cour en rase-mottes
//     (seek vers un point de l'autre côté de l'écran). Les vipères
//     les fuient (flee), ce qui disperse le groupe.
// =====================================================================
class ChauveSouris extends Vehicle {
  constructor(x, y, traversee = false) {
    super(x, y);
    this.traversee = traversee;
    this.r = random(6, 10);
    this.maxSpeed = traversee ? random(5, 7) : random(2, 3.5);
    this.maxForce = traversee ? 0.3 : 0.15;
    this.vel = p5.Vector.random2D().mult(2);
    this.distanceCercle = 60;
    this.wanderRadius = 30;
    this.displaceRange = 0.6;
    this.phase = random(TWO_PI);
    this.partie = false; // true quand une chauve-souris de nuée a quitté l'écran

    if (traversee) {
      // elle part d'un bord et vise le bord opposé
      let deGauche = x < width / 2;
      this.cible = createVector(deGauche ? width + 80 : -80, y + random(-150, 150));
      this.r = random(9, 13);
    }
  }

  // zoneBas : ordonnée du pied de la façade (elles restent au-dessus)
  // autres : les autres chauves-souris de la nuée (pour les boids)
  // zone : rectangle où voler (par défaut : le ciel au-dessus du manoir)
  applyBehaviors(zoneBas, autres = [], zone = null) {
    if (this.traversee) {
      this.applyForce(this.seek(this.cible));
      this.applyForce(this.wander().mult(1.5));
      if (this.pos.x < -60 || this.pos.x > width + 60) this.partie = true;
      return;
    }
    // boids : les trois règles de Reynolds (poids comme dans l'exemple 7)
    let alignement = this.align(autres, 70);
    let cohesion = this.cohesion(autres, 120);
    let separation = this.separate(autres, 28);
    let forceWander = this.wander();
    let z = zone || { x: 0, y: 0, w: width, h: zoneBas * 0.75 };
    let forceBords = this.boundaries(z.x, z.y, z.w, z.h, 40);
    alignement.mult(1.5);
    cohesion.mult(1);
    separation.mult(2);
    forceWander.mult(0.4);
    forceBords.mult(3);
    this.applyForce(alignement);
    this.applyForce(cohesion);
    this.applyForce(separation);
    this.applyForce(forceWander);
    this.applyForce(forceBords);
  }

  // 3D : une petite silhouette noire aux ailes qui battent, en altitude
  show3D(g, altitude) {
    let b = sin(frameCount * 0.5 + this.phase);
    g.push();
    g.noStroke();
    g.translate(this.pos.x, altitude + sin(frameCount * 0.05 + this.phase) * 15, this.pos.y);
    g.rotateY(-this.vel.heading());
    g.fill(8, 6, 12);
    g.sphere(2.5, 4, 3);
    for (let k of [-1, 1]) {
      g.push();
      g.rotateX(k * (0.3 + 0.6 * b));
      g.translate(0, 0, k * 6);
      g.box(5, 0.6, 11);
      g.pop();
    }
    g.pop();
  }

  show() {
    // battement d'ailes : l'angle des ailes suit un sinus
    let battement = sin(frameCount * 0.5 + this.phase);
    let r = this.r;
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(10, 8, 14);
    ellipse(0, 0, r * 0.7, r);
    beginShape();
    vertex(0, -r * 0.2);
    vertex(-r * 1.6, -r * 0.6 * battement);
    vertex(-r * 1.1, r * 0.2);
    vertex(-r * 0.6, 0);
    vertex(0, r * 0.3);
    vertex(r * 0.6, 0);
    vertex(r * 1.1, r * 0.2);
    vertex(r * 1.6, -r * 0.6 * battement);
    endShape(CLOSE);
    if (this.traversee) {
      fill(255, 60, 60);
      circle(-r * 0.12, -r * 0.1, 2);
      circle(r * 0.12, -r * 0.1, 2);
    }
    pop();
  }
}
