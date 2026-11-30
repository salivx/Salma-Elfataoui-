// =====================================================================
//  statue.js — class Statue extends Vehicle
//  L'ANGE QUI PLEURE : une statue de pierre qui ne bouge QUE quand elle
//  est dans le noir. Dans la lumière (lanterne, brasero), elle se fige.
//  Dès qu'elle est hors de la lumière : SEEK vers la Sorcière, très
//  vite. Si elle la touche : la flamme perd beaucoup, puis l'ange
//  disparaît... et revient plus tard ailleurs.
// =====================================================================
class Statue extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.vitesse = 5.5;
    this.maxSpeed = this.vitesse;
    this.maxForce = 0.5;
    this.r = 16;
    this.figee = true;
    this.direction = createVector(0, 1);
  }

  // eclairee : la statue est-elle dans une lumière ?
  applyBehaviors(sorciere, eclairee, obstacles) {
    this.figee = eclairee;
    if (eclairee) {
      // dans la lumière : elle se fige net (vitesse remise à zéro)
      this.vel.mult(0);
      this.maxSpeed = 0;
      return;
    }
    this.maxSpeed = this.vitesse;
    this.applyForce(this.seek(sorciere.pos));
    this.applyForce(this.avoid(obstacles).mult(2));
  }

  update() {
    super.update();
    if (this.vel.mag() > 0.1) this.direction = this.vel.copy().normalize();
  }

  show3D(g) {
    g.push();
    g.translate(this.pos.x, 0, this.pos.y);
    g.rotateY(-this.direction.heading() + HALF_PI);
    g.noStroke();
    g.fill(125, 128, 132);
    // socle
    g.translate(0, -6, 0);
    g.box(30, 12, 30);
    // robe
    g.translate(0, -30, 0);
    g.rotateX(PI);
    g.cone(15, 50, 10, 1);
    g.rotateX(-PI);
    // tête penchée, les mains sur le visage (elle "pleure")
    g.translate(0, -32, 4);
    g.rotateX(0.4);
    g.sphere(8, 8, 6);
    g.fill(115, 118, 122);
    g.translate(0, 2, 7);
    g.box(12, 7, 4); // mains
    g.rotateX(-0.4);
    // ailes repliées
    for (let cote of [-1, 1]) {
      g.push();
      g.translate(cote * 10, 8, -10);
      g.rotateZ(cote * 0.3);
      g.box(5, 46, 16);
      g.pop();
    }
    // les yeux : rouges quand elle bouge (on ne la voit jamais bouger...)
    if (!this.figee) {
      g.emissiveMaterial(255, 0, 0);
      g.fill(255, 30, 30);
      g.translate(0, -4, 5);
      g.sphere(2.5, 4, 3);
    }
    g.pop();
  }
}
