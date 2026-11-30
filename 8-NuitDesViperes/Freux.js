// =====================================================================
//  freux.js — class Freux extends Vehicle
//  Un corbeau du sort "Nuée de corbeaux". La nuée est un vrai BOIDS
//  (cours n°7, Reynolds) :
//    - align    : même direction que les voisins ;
//    - cohesion : vers le centre des voisins ;
//    - separate : pas trop près des voisins ;
//  + seek vers le mort repéré le plus proche : la nuée entière fond
//  dessus en restant groupée. Chaque corbeau blesse ce qu'il touche.
// =====================================================================
class Freux extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.maxSpeed = 6.5;
    this.maxForce = 0.35;
    this.r = 8;
    this.vie = 8 * 60;
    this.delaiCoup = 0;
    this.vel = p5.Vector.random2D().mult(4);
    this.phase = random(TWO_PI);
  }

  applyBehaviors(nuee, cible, sorciere) {
    this.applyForce(this.align(nuee, 80).mult(1.2));
    this.applyForce(this.cohesion(nuee, 120).mult(0.8));
    this.applyForce(this.separate(nuee, 26).mult(2));
    let but = cible ? cible.pos : sorciere.pos;
    this.applyForce(this.seek(but).mult(cible ? 1.6 : 0.8));
  }

  update() {
    super.update();
    this.vie--;
    if (this.delaiCoup > 0) this.delaiCoup--;
  }

  show3D(g) {
    let battement = sin(frameCount * 0.6 + this.phase);
    g.push();
    g.translate(this.pos.x, -34 + 6 * battement, this.pos.y);
    g.rotateY(-this.vel.heading());
    g.noStroke();
    g.fill(18, 18, 24);
    g.box(16, 5, 6); // corps
    g.push();
    g.translate(9, -1, 0);
    g.fill(40, 36, 30);
    g.cone(2.5, 7, 4, 1); // bec
    g.pop();
    for (let cote of [-1, 1]) {
      g.push();
      g.rotateX(cote * (0.3 + 0.9 * battement));
      g.translate(0, 0, cote * 9);
      g.fill(10, 10, 16);
      g.box(9, 1.5, 16); // aile
      g.pop();
    }
    g.emissiveMaterial(255, 40, 30);
    g.fill(255, 60, 40);
    g.translate(6, -2, 0);
    g.sphere(1.2, 4, 3);
    g.pop();
  }
}
