// =====================================================================
//  mainZombie.js — class MainZombie extends Obstacle
//  Événement "Les tombes s'ouvrent" : des mains sortent de terre.
//  C'est un OBSTACLE MOBILE (sous-classe d'Obstacle, donc de Vehicle) :
//  son rayon grandit quand elle sort, puis diminue quand elle rentre.
//  Les vipères l'évitent avec avoid() comme n'importe quel obstacle,
//  mais si l'une d'elles passe trop près, la main l'attrape !
// =====================================================================
class MainZombie extends Obstacle {
  constructor(x, y) {
    let rFinal = random(22, 32) * echelleProfondeur(y);
    super(x, y, 1, "main");
    this.rFinal = rFinal;
    this.age = 0;
    this.duree = floor(random(360, 600));
    this.disparue = false;
    this.phase = random(TWO_PI);
  }

  update() {
    this.age++;
    // sort de terre (40 frames), reste, puis rentre (40 frames)
    if (this.age < 40) this.r = map(this.age, 0, 40, 1, this.rFinal);
    else if (this.age > this.duree - 40) this.r = map(this.age, this.duree - 40, this.duree, this.rFinal, 1);
    else this.r = this.rFinal;
    if (this.age >= this.duree) this.disparue = true;
  }

  // la main attrape une vipère qui passe sur elle
  attrape(vipere) {
    return this.age > 30 && p5.Vector.dist(this.pos, vipere.pos) < this.r * 0.65;
  }

  show() {
    let r = this.r;
    let griffe = sin(frameCount * 0.12 + this.phase) * 0.25;
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    // terre retournée
    fill(40, 30, 22);
    ellipse(0, r * 0.4, r * 2, r * 0.7);
    fill(60, 45, 30);
    ellipse(-r * 0.4, r * 0.3, r * 0.5, r * 0.2);
    // avant-bras
    fill(95, 115, 80);
    rect(-r * 0.2, -r * 0.3, r * 0.4, r * 0.75, 4);
    // paume
    fill(110, 130, 90);
    ellipse(0, -r * 0.45, r * 0.75, r * 0.6);
    // doigts crochus qui s'agitent
    stroke(110, 130, 90);
    strokeWeight(max(2, r * 0.12));
    for (let i = -2; i <= 2; i++) {
      let a = -HALF_PI + i * 0.35 + griffe * (i % 2 === 0 ? 1 : -1);
      let x1 = i * r * 0.14;
      let y1 = -r * 0.65;
      let x2 = x1 + cos(a) * r * 0.5;
      let y2 = y1 + sin(a) * r * 0.5;
      line(x1, y1, x2, y2);
      line(x2, y2, x2 + cos(a + 0.8) * r * 0.2, y2 + sin(a + 0.8) * r * 0.2);
    }
    pop();

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(this.couleurDebug);
      circle(this.pos.x, this.pos.y, this.r * 2);
      pop();
    }
    this.couleurDebug = "lime";
  }
}
