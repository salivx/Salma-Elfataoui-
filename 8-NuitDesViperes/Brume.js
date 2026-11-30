// =====================================================================
//  brume.js — class Brume extends Vehicle
//  Nappes de brouillard qui rampent lentement dans la cour du manoir.
//  Élément animé -> c'est un Vehicle qui utilise wander + edges, et le
//  vent de la météo le pousse. Son opacité dépend de la météo.
//  L'image du nuage est calculée UNE SEULE fois dans setup()
//  (bonne pratique p5.js : pas de dégradé recalculé à chaque frame).
// =====================================================================
class Brume extends Vehicle {
  constructor(x, y, image) {
    super(x, y);
    this.image = image;
    this.taille = random(250, 450);
    this.r = this.taille / 2;
    this.maxSpeed = random(0.2, 0.5);
    this.maxForce = 0.005;
    this.vel = createVector(random(0.1, 0.4), random(-0.05, 0.05));
    this.displaceRange = 0.05;
  }

  applyBehaviors(vent = null) {
    this.applyForce(this.wander());
    if (vent !== null) {
      // par grand vent, la brume file plus vite
      this.maxSpeed = 0.4 + vent.mag() * 40;
      this.applyForce(p5.Vector.mult(vent, 0.5));
    }
  }

  // opacite : de 0 (pas de brume) à 1 (brouillard épais)
  show(opacite = 0.4) {
    push();
    imageMode(CENTER);
    tint(255, 175 * opacite);
    image(this.image, this.pos.x, this.pos.y, this.taille, this.taille * 0.5);
    pop();
  }
}
