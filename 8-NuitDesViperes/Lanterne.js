// =====================================================================
//  lanterne.js — class Lanterne extends Vehicle
//  VOUS (en 2D) : votre bras sort du bas de l'écran et votre main
//  tient la lanterne. La main suit la souris ; la lanterne PEND sous
//  la main et se balance comme un pendule.
//
//  Physique du pendule (en forces, comme les steering behaviors) :
//   - deux forces : la gravité (vers le bas) et le frottement de l'air
//     (opposé à la vitesse) ;
//   - puis une CONTRAINTE de corde : après update(), la lanterne est
//     replacée à "longueur" pixels de la main, et sa vitesse devient
//     son déplacement réel. Quand la main bouge, la lanterne est donc
//     entraînée, puis continue de se balancer quand la main s'arrête.
//  La lumière du jeu (le trou dans l'obscurité) est centrée sur elle.
// =====================================================================
class Lanterne extends Vehicle {
  constructor(x, y) {
    super(x, y + 30);
    this.main = createVector(x, y);
    this.longueur = 40;
    this.maxSpeed = 40;
    this.maxForce = 5;
  }

  // main : position de la main (la souris)
  applyBehaviors(main) {
    this.main.set(main.x, main.y);
    this.applyForce(createVector(0, 0.9)); // gravité
    this.applyForce(this.vel.copy().mult(-0.05)); // frottement de l'air
  }

  update() {
    let avant = this.pos.copy();
    super.update();
    // contrainte de corde : toujours à "longueur" de la main
    let corde = p5.Vector.sub(this.pos, this.main);
    if (corde.mag() < 0.001) corde.set(0, 1);
    corde.setMag(this.longueur * echelleProfondeur(this.main.y));
    this.pos = p5.Vector.add(this.main, corde);
    // la vitesse = le déplacement réel (méthode de Verlet)
    this.vel = p5.Vector.sub(this.pos, avant);
  }

  // angle du balancement (0 = verticale)
  angle() {
    return atan2(this.main.x - this.pos.x, this.pos.y - this.main.y);
  }

  // -------------------------------------------------------------------
  //  Le bras et la main (dessinés AVANT l'obscurité : l'épaule, loin de
  //  la lumière, reste dans le noir ; la main est éclairée)
  // -------------------------------------------------------------------
  dessinerBras() {
    let s = echelleProfondeur(this.main.y);
    let main = this.main;
    // l'épaule est hors de l'écran, en bas à droite, et suit un peu la main
    let epaule = createVector(width * 0.5 + (main.x - width * 0.5) * 0.3 + 180, height + 90);
    let bras = p5.Vector.sub(main, epaule);
    // le coude plie le bras vers l'extérieur
    let normale = createVector(bras.y, -bras.x).setMag(bras.mag() * 0.16);
    let coude = p5.Vector.add(epaule, bras.copy().mult(0.5)).add(normale);
    let poignet = p5.Vector.lerp(coude, main, 0.86);

    push();
    noStroke();
    // manche de la cape : deux segments qui s'affinent. L'épaule est
    // tout près de nous (grosse), la main est loin (petite).
    let wEpaule = 150;
    let wCoude = lerp(wEpaule, 46 * s, 0.55);
    let wPoignet = 46 * s;
    this.segmentBras(epaule, coude, wEpaule, wCoude, color(48, 34, 58));
    this.segmentBras(coude, poignet, wCoude, wPoignet, color(56, 40, 68));
    fill(48, 34, 58);
    circle(coude.x, coude.y, wCoude);
    // revers effiloché de la manche
    let dir = p5.Vector.sub(main, poignet).normalize();
    let perp = createVector(-dir.y, dir.x);
    fill(80, 58, 72);
    beginShape();
    for (let k = -3; k <= 3; k++) {
      let p = p5.Vector.add(poignet, perp.copy().mult(k * 8 * s));
      vertex(p.x, p.y);
      let pointe = p5.Vector.add(p, dir.copy().mult((k % 2 === 0 ? 14 : 6) * s));
      vertex(pointe.x, pointe.y);
    }
    endShape();

    // main pâle qui serre l'anse de la lanterne
    push();
    translate(main.x, main.y);
    rotate(dir.heading());
    scale(s * 1.6);
    stroke(120, 95, 85);
    strokeWeight(0.8);
    fill(225, 205, 185);
    ellipse(-7, 0, 24, 20); // dos de la main
    // doigts repliés autour de l'anse (phalanges)
    for (let k = 0; k < 4; k++) {
      fill(218, 198, 178);
      ellipse(5, -7.5 + k * 5, 11, 6);
      fill(200, 180, 160);
      ellipse(8.5, -7.5 + k * 5, 4, 4.5);
    }
    fill(210, 190, 170);
    ellipse(-3, -10, 14, 7); // pouce
    // veines (main de vieux gardien)
    noFill();
    stroke(160, 140, 150, 160);
    line(-14, -3, -4, -1);
    line(-14, 3, -4, 2);
    pop();
    pop();
  }

  segmentBras(a, b, wa, wb, couleur) {
    let d = p5.Vector.sub(b, a);
    let perp = createVector(-d.y, d.x).normalize();
    fill(couleur);
    beginShape();
    vertex(a.x + perp.x * wa / 2, a.y + perp.y * wa / 2);
    vertex(b.x + perp.x * wb / 2, b.y + perp.y * wb / 2);
    vertex(b.x - perp.x * wb / 2, b.y - perp.y * wb / 2);
    vertex(a.x - perp.x * wa / 2, a.y - perp.y * wa / 2);
    endShape(CLOSE);
    // pli de lumière sur le dessus de la manche
    stroke(60, 45, 70, 120);
    strokeWeight(2);
    line(a.x + perp.x * wa * 0.3, a.y + perp.y * wa * 0.3, b.x + perp.x * wb * 0.3, b.y + perp.y * wb * 0.3);
    noStroke();
  }

  // -------------------------------------------------------------------
  //  La lanterne (dessinée APRÈS l'obscurité : elle brille)
  //  flamme : de 0 (éteinte) à 1 (pleine flamme)
  // -------------------------------------------------------------------
  dessinerLampe(flamme = 1) {
    let s = echelleProfondeur(this.main.y);
    push();
    // anse : du haut de la lanterne à la main
    stroke(40, 35, 30);
    strokeWeight(2 * s);
    noFill();
    let haut = p5.Vector.sub(this.pos, p5.Vector.sub(this.pos, this.main).setMag(10 * s));
    line(this.main.x, this.main.y, haut.x, haut.y);

    translate(this.pos.x, this.pos.y);
    rotate(-this.angle());
    scale(s * 1.4);
    noStroke();
    // halo
    let vacille = random(0.92, 1.08);
    fill(255, 200, 80, 55 * flamme);
    circle(0, 4, 70 * flamme * vacille + 10);
    // armature
    fill(55, 45, 35);
    triangle(-11, -8, 11, -8, 0, -16);
    rect(-11, -9, 22, 4, 1);
    rect(-10, 15, 20, 4, 1);
    // verre
    fill(255, 210, 120, 70 + 120 * flamme);
    rect(-8, -5, 16, 20, 2);
    // flamme
    fill(255, 240, 180, 255 * flamme);
    ellipse(0, 7, 6 * flamme * vacille, 11 * flamme * vacille);
    fill(255, 150, 40, 220 * flamme);
    ellipse(0, 9, 4 * flamme, 6 * flamme);
    // montants
    stroke(55, 45, 35);
    strokeWeight(1.5);
    line(-8, -5, -8, 15);
    line(8, -5, 8, 15);
    line(0, -5, 0, 15);
    pop();
  }
}
