// =====================================================================
//  cameraSuivi.js — class CameraSuivi extends Vehicle
//  La caméra à la troisième personne du mode 3D : elle suit le
//  la Sorcière par-derrière et au-dessus, comme dans un jeu de console.
//  Son "pos" est le point du sol qu'elle regarde ; elle le rapproche
//  de la Sorcière avec ARRIVE (le comportement du cours) : elle suit en
//  douceur, avec un léger retard, sans à-coups.
//  Elle regarde un peu DEVANT la Sorcière (dans sa direction) pour
//  qu'on voie ce qui arrive.
// =====================================================================
class CameraSuivi extends Vehicle {
  constructor(x, z) {
    super(x, z);
    this.maxSpeed = 9;
    this.maxForce = 0.6;
    this.rayonZoneDeFreinage = 120;
    this.hauteur = 270; // au-dessus du sol
    this.recul = 360; // derrière le point regardé
    this.secousse = createVector(0, 0);
  }

  applyBehaviors(sorciere) {
    let cible = p5.Vector.add(sorciere.pos, sorciere.vel.copy().mult(18));
    let debug = Vehicle.debug;
    Vehicle.debug = false; // pas de cercle de freinage dessiné
    this.applyForce(this.arrive(cible));
    Vehicle.debug = debug;
  }

  secouer(intensite) {
    this.secousse.set(random(-1, 1) * intensite * 2.5, random(-1, 1) * intensite * 2);
  }

  // positions de l'œil et du point visé, pour g.camera()
  etat() {
    let x = this.pos.x + this.secousse.x;
    let z = this.pos.y;
    return {
      oeil: [x, -this.hauteur + this.secousse.y, z + this.recul],
      centre: [x, -20, z - 70],
    };
  }

  show() {}
}
