// =====================================================================
//  missile.js — class Missile extends Vehicle
//  Crachat de venin tiré par une vipère sur un ennemi (spectre,
//  corbeau...). Comportement : seek vers la cible + avoid des obstacles
//  (amélioration demandée : "les missiles évitent aussi les obstacles").
//  Le vent dévie légèrement les crachats.
// =====================================================================
class Missile extends Vehicle {
  constructor(x, y, directionInitiale, cible) {
    super(x, y);
    this.r = 4;
    this.maxSpeed = 7;
    this.maxForce = 0.4;
    this.cible = cible;
    // vitesse initiale de lancement (déviée aléatoirement par la vipère)
    this.vel = directionInitiale.copy().setMag(this.maxSpeed * 0.8);
    this.distanceAhead = 45;
    this.largeurZoneEvitementDevantVaisseau = 6;

    this.poidsSeek = 1;
    this.poidsAvoid = 2.5;
    this.poidsVent = 0.3;

    // effets du venin selon l'essaim (voir espece.js)
    this.degats = 1;
    this.brulure = false;
    this.poison = false;
    this.fantome = false; // spectral : traverse les obstacles

    this.vie = 300; // nb de frames avant de se dissiper
    this.mort = false;

    // traînée : dernières positions (purement graphique)
    this.trainee = [];
  }

  applyBehaviors(obstacles, vent = null) {
    // la cible est morte entre-temps : le crachat se dissipe
    if (this.cible.estMort()) {
      this.mort = true;
      return;
    }
    let forceSeek = this.seek(this.cible.pos);
    let forceAvoid = this.fantome ? createVector(0, 0) : this.avoid(obstacles);
    forceSeek.mult(this.poidsSeek);
    forceAvoid.mult(this.poidsAvoid);
    this.applyForce(forceSeek);
    this.applyForce(forceAvoid);
    if (vent !== null) this.applyForce(p5.Vector.mult(vent, this.poidsVent));
  }

  // le missile a-t-il touché sa cible ?
  toucheCible() {
    return p5.Vector.dist(this.pos, this.cible.pos) < this.cible.r + this.r;
  }

  // s'il rentre quand même dans un obstacle, il s'écrase dessus
  heurteObstacle(obstacles) {
    if (this.fantome) return false;
    for (let o of obstacles) {
      if (p5.Vector.dist(this.pos, o.pos) < o.r * 0.6) return true;
    }
    return false;
  }

  update() {
    super.update();
    this.vie--;
    if (this.vie <= 0) this.mort = true;

    this.trainee.push(this.pos.copy());
    if (this.trainee.length > 10) this.trainee.shift();
  }

  show() {
    push();
    noStroke();
    // couleur du venin selon l'essaim
    let c = this.brulure ? [255, 140, 30] : this.fantome ? [170, 230, 255] : this.poison ? [200, 255, 40] : [120, 255, 60];
    // traînée qui s'estompe
    for (let i = 0; i < this.trainee.length; i++) {
      let p = this.trainee[i];
      let t = i / this.trainee.length;
      fill(c[0], c[1], c[2], 150 * t);
      circle(p.x, p.y, this.r * 2 * t);
    }
    // goutte de venin lumineuse
    fill(c[0], c[1], c[2], 80);
    circle(this.pos.x, this.pos.y, this.r * 5);
    fill(min(255, c[0] + 60), min(255, c[1] + 40), min(255, c[2] + 80));
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();

    this.drawVitesseDebug();
  }

  // 3D : une goutte lumineuse et deux restes de traînée
  show3D(g) {
    let c = this.brulure ? [255, 140, 30] : this.fantome ? [170, 230, 255] : this.poison ? [200, 255, 40] : [120, 255, 60];
    g.push();
    g.noStroke();
    g.emissiveMaterial(c[0], c[1], c[2]);
    g.fill(c[0], c[1], c[2]);
    g.translate(this.pos.x, -14, this.pos.y);
    g.sphere(this.r * 0.8, 5, 4);
    g.pop();
  }
}
