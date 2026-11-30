// =====================================================================
//  sort.js — class Sort extends Vehicle
//  La BOULE DE FEU de la Sorcière (touche Espace).
//  Comme les missiles du sujet, c'est un véhicule avec un comportement
//  SEEK sur sa cible (avec une grande maxForce : il tourne vite).
//  Sans cible, il file tout droit. À l'impact il EXPLOSE : gros dégâts
//  sur la cible + dégâts de zone autour. C'est l'arme qui abat les
//  géants (les brutes) que les vipères n'arrivent pas à tuer seules.
// =====================================================================
class Sort extends Vehicle {
  constructor(x, y, direction, cible, degats) {
    super(x, y);
    this.cible = cible;
    this.degats = degats;
    this.r = 7;
    this.maxSpeed = 9;
    this.maxForce = 0.9;
    this.vel = direction.copy().setMag(this.maxSpeed);
    this.vie = 80;
    this.mort = false;
    this.rayonExplosion = 55;
  }

  applyBehaviors() {
    if (this.cible && !this.cible.estMort()) {
      this.applyForce(this.seek(this.cible.pos));
    }
  }

  update() {
    super.update();
    this.vie--;
    if (this.vie <= 0) this.mort = true;
  }

  show3D(g) {
    let p = 1 + 0.2 * sin(frameCount * 0.6);
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -28, this.pos.y);
    g.emissiveMaterial(255, 120, 20);
    g.fill(255, 140, 40, 120);
    g.sphere(this.r * 1.8 * p, 7, 5); // halo
    g.emissiveMaterial(255, 220, 120);
    g.fill(255, 240, 180);
    g.sphere(this.r * 0.9, 6, 5); // cœur
    // petite traînée de flammes derrière
    let arriere = this.vel.copy().setMag(-9);
    g.emissiveMaterial(255, 80, 0);
    g.fill(255, 100, 20, 150);
    g.translate(arriere.x, 0, arriere.y);
    g.sphere(this.r * 0.9, 5, 4);
    g.pop();
  }
}
