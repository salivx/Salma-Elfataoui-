// =====================================================================
//  ennemi.js — class Ennemi extends Vehicle
//  "Le Spectre du manoir".
//
//  - Mode libre (sujet du projet) : il apparaît avec la touche "e",
//    erre (wander + boundaries + avoid) et perd des PV à chaque
//    crachat de venin. Il ne se défend pas.
//  - Niveau "boss" : c'est un vrai combat en 3 phases selon ses PV :
//      phase 1 (100 % -> 66 %) : il erre et tire des ectoplasmes
//                                (projectiles qui font "seek" sur une vipère)
//      phase 2 (66 % -> 33 %)  : plus rapide, il se TÉLÉPORTE et tire
//                                des salves plus larges
//      phase 3 (< 33 %)        : il invoque des corbeaux et lance des
//                                spirales d'ectoplasmes
// =====================================================================
class Ennemi extends Vehicle {
  constructor(x, y, estBoss = false, pv = 200) {
    super(x, y);
    this.estBoss = estBoss;
    this.r = estBoss ? 38 : 30;
    this.maxSpeed = 0.9;
    this.maxForce = 0.05;
    this.vel = p5.Vector.random2D().mult(0.5);
    this.distanceCercle = 80;
    this.wanderRadius = 30;
    this.largeurZoneEvitementDevantVaisseau = this.r / 2;

    this.pvMax = estBoss ? pv : 60;
    this.pv = this.pvMax;
    this.flash = 0; // nb de frames pendant lesquelles il blanchit quand touché

    // apparition progressive (il se matérialise)
    this.apparition = 0;

    // compteurs des attaques du boss
    this.delaiTir = 150;
    this.delaiTeleport = 360;
    this.delaiInvocation = 300;
    this.delaiSpirale = 420;
    this.fondu = 0; // > 0 pendant une téléportation
    this.delaiContact = 0; // frames avant de pouvoir blesser au contact
    this.colere = 1; // multiplicateur (lune de sang)
  }

  phase() {
    let ratio = this.pv / this.pvMax;
    if (ratio > 0.66) return 1;
    if (ratio > 0.33) return 2;
    return 3;
  }

  // limiteHaut : il reste dans la cour, sous la façade du manoir
  applyBehaviors(obstacles, limiteHaut, viperes = []) {
    // étourdi par le flash : il freine
    if (this.etourdi > 0) {
      this.etourdi--;
      this.applyForce(this.arrive(this.pos));
      return;
    }
    // le boss accélère avec les phases
    if (this.estBoss) {
      // (divisée par 2 si ralenti par le venin acide)
      this.maxSpeed = [0, 1.1, 1.8, 2.3][this.phase()] * this.colere * (this.ralenti > 0 ? 0.5 : 1);
      this.maxForce = 0.06 * this.colere;
    }

    let forceWander = this.wander();
    let forceBords = this.boundaries(ZONE.x0, ZONE.y0, ZONE.x1 - ZONE.x0, ZONE.y1 - ZONE.y0, 100);
    let forceAvoid = this.avoid(obstacles);

    forceWander.mult(1);
    forceBords.mult(2);
    forceAvoid.mult(3);

    this.applyForce(forceWander);
    this.applyForce(forceBords);
    this.applyForce(forceAvoid);

    // le boss poursuit mollement la vipère la plus proche (pursue du cours)
    if (this.estBoss && viperes.length > 0) {
      let cible = this.plusProche(viperes);
      let forcePoursuite = this.pursue(cible);
      forcePoursuite.mult(0.3);
      this.applyForce(forcePoursuite);
    }
  }

  plusProche(liste) {
    let meilleur = null;
    let dMin = Infinity;
    for (let e of liste) {
      let d = p5.Vector.dist(this.pos, e.pos);
      if (d < dMin) {
        dMin = d;
        meilleur = e;
      }
    }
    return meilleur;
  }

  // -------------------------------------------------------------------
  //  Attaques du boss : retourne { projectiles: [...], invocations: [...] }
  // -------------------------------------------------------------------
  agir(viperes, limiteHaut) {
    let resultat = { projectiles: [], invocations: [], teleporte: false };
    if (!this.estBoss || viperes.length === 0 || this.apparition < 1 || this.etourdi > 0) return resultat;
    let phase = this.phase();

    // salve d'ectoplasmes vers la vipère la plus proche (éventail)
    this.delaiTir -= this.colere;
    if (this.delaiTir <= 0) {
      let cible = this.plusProche(viperes);
      let nb = [0, 3, 5, 5][phase];
      let base = p5.Vector.sub(cible.pos, this.pos).heading();
      for (let i = 0; i < nb; i++) {
        let angle = base + map(i, 0, nb - 1, -0.6, 0.6);
        let dir = p5.Vector.fromAngle(angle);
        resultat.projectiles.push(new Ectoplasme(this.pos.x, this.pos.y, dir, random(viperes)));
      }
      this.delaiTir = [0, 150, 120, 140][phase];
    }

    // phase 2 et 3 : téléportation (fondu de 30 frames)
    if (phase >= 2) {
      this.delaiTeleport--;
      if (this.delaiTeleport === 30) this.fondu = 30;
      if (this.delaiTeleport <= 0) {
        // téléportation : seul cas où l'on modifie pos directement
        // (exception prévue par ARCHITECTURE.md)
        this.pos.set(random(ZONE.x0 + 120, ZONE.x1 - 120), random(ZONE.y0 + 80, ZONE.y1 - 100));
        this.vel.mult(0);
        this.delaiTeleport = floor(random(300, 420));
        resultat.teleporte = true;
      }
    }

    // phase 3 : invocation de corbeaux + spirale d'ectoplasmes
    if (phase === 3) {
      this.delaiInvocation--;
      if (this.delaiInvocation <= 0) {
        for (let i = 0; i < 2; i++) {
          resultat.invocations.push(new Corbeau(this.pos.x + random(-40, 40), this.pos.y - 60));
        }
        this.delaiInvocation = 480;
      }
      this.delaiSpirale--;
      if (this.delaiSpirale <= 0) {
        let decalage = random(TWO_PI);
        for (let i = 0; i < 12; i++) {
          let dir = p5.Vector.fromAngle(decalage + (TWO_PI * i) / 12);
          resultat.projectiles.push(new Ectoplasme(this.pos.x, this.pos.y, dir, null));
        }
        this.delaiSpirale = 360;
      }
    }
    return resultat;
  }

  // appelé par un missile qui touche l'ennemi
  touche(degats = 1) {
    this.pv -= degats;
    this.flash = 6;
  }

  estMort() {
    return this.pv <= 0;
  }

  update() {
    super.update();
    if (this.fondu > 0) this.fondu--;
    if (this.delaiContact > 0) this.delaiContact--;
  }

  show() {
    this.apparition = min(1, this.apparition + 0.015);
    let r = this.r * echelleProfondeur(this.pos.y);
    // il flotte : petit mouvement vertical purement graphique
    let flotte = sin(frameCount * 0.05) * 6;
    // pendant la téléportation, il devient transparent
    let visibilite = this.fondu > 0 ? this.fondu / 30 : 1;
    let alpha = 200 * this.apparition * visibilite;
    // couleur : bleu pâle, puis violet, puis rouge selon la phase
    let teinte = this.estBoss
      ? [null, [215, 240, 245], [210, 190, 255], [255, 170, 170]][this.phase()]
      : [215, 240, 245];

    push();
    translate(this.pos.x, this.pos.y);

    // ombre au sol (elle ne flotte pas)
    noStroke();
    fill(0, 0, 0, 90 * this.apparition * visibilite);
    ellipse(0, r * 0.9, r * 1.6, r * 0.4);

    translate(0, flotte - r * 0.6);

    // halo
    fill(teinte[0] * 0.5, 255, 220, 30 * this.apparition * visibilite);
    circle(0, 0, r * 4.2);

    // drap du spectre : tête ronde + bas en vagues
    if (this.flash > 0) {
      fill(255, 255, 255, 255 * visibilite);
      this.flash--;
    } else {
      fill(teinte[0], teinte[1], teinte[2], alpha);
    }
    beginShape();
    vertex(-r, 0);
    for (let a = PI; a <= TWO_PI; a += 0.2) vertex(cos(a) * r, sin(a) * r);
    vertex(r, 0);
    vertex(r * 1.05, r * 1.2);
    for (let i = 0; i <= 6; i++) {
      let x = map(i, 0, 6, r * 1.05, -r * 1.05);
      let y = r * 1.2 + (i % 2 === 0 ? 0 : -r * 0.35) + sin(frameCount * 0.15 + i) * 4;
      vertex(x, y);
    }
    endShape(CLOSE);

    // bras tendus
    stroke(teinte[0], teinte[1], teinte[2], alpha);
    strokeWeight(r * 0.22);
    line(-r * 0.8, r * 0.3, -r * 1.5, r * 0.1 + sin(frameCount * 0.1) * 5);
    line(r * 0.8, r * 0.3, r * 1.5, r * 0.1 - sin(frameCount * 0.1) * 5);
    noStroke();

    // yeux et bouche : des trous noirs (yeux rouges en phase 3)
    fill(10, 10, 20, alpha);
    ellipse(-r * 0.35, -r * 0.25, r * 0.32, r * 0.48);
    ellipse(r * 0.35, -r * 0.25, r * 0.32, r * 0.48);
    ellipse(0, r * 0.3, r * 0.35, r * 0.5 + sin(frameCount * 0.1) * 4);
    if (this.estBoss && this.phase() === 3) {
      fill(255, 30, 30, alpha);
      circle(-r * 0.35, -r * 0.2, r * 0.12);
      circle(r * 0.35, -r * 0.2, r * 0.12);
    }
    pop();

    // barre de vie (le boss a sa grande barre dans le HUD)
    if (!this.estBoss) {
      push();
      let largeur = r * 2.4;
      let x = this.pos.x - largeur / 2;
      let y = this.pos.y - r * 2.1;
      noStroke();
      fill(0, 0, 0, 180);
      rect(x - 2, y - 2, largeur + 4, 10, 3);
      fill(120, 255, 200);
      rect(x, y, largeur * (this.pv / this.pvMax), 6, 2);
      pop();
    }

    this.drawVitesseDebug();
  }

  // 3D : un drap de fantôme (sphère + cône) translucide qui flotte,
  // lumineux, avec des trous noirs pour les yeux
  show3D(g) {
    this.apparition = min(1, this.apparition + 0.015);
    let s = this.r / 30;
    let visibilite = this.fondu > 0 ? this.fondu / 30 : 1;
    let teinte = this.estBoss ? [null, [215, 240, 245], [210, 190, 255], [255, 170, 170]][this.phase()] : [215, 240, 245];
    let blanc = this.flash > 0;
    if (this.flash > 0) this.flash--;
    let flotte = sin(frameCount * 0.05) * 6;
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -55 * s + flotte, this.pos.y);
    g.scale(s * this.apparition);
    g.rotateY(-this.vel.heading());
    let a = 210 * visibilite;
    g.emissiveMaterial(teinte[0] * 0.45, teinte[1] * 0.45, teinte[2] * 0.45);
    g.fill(blanc ? 255 : teinte[0], blanc ? 255 : teinte[1], blanc ? 255 : teinte[2], a);
    g.sphere(22, 10, 8); // tête
    g.push();
    g.translate(0, 26, 0);
    g.cone(26, 50, 12, 1); // drap
    g.pop();
    // bras
    for (let k of [-1, 1]) {
      g.push();
      g.translate(10, 18, k * 24);
      g.rotateX(k * 0.6);
      g.box(24, 6, 6);
      g.pop();
    }
    // yeux et bouche : trous noirs
    g.emissiveMaterial(0, 0, 0);
    g.fill(5, 5, 15, a);
    for (let k of [-1, 1]) {
      g.push();
      g.translate(19, -4, k * 8);
      g.scale(0.5, 1, 0.7);
      g.sphere(6, 5, 4);
      g.pop();
    }
    g.push();
    g.translate(20, 9, 0);
    g.scale(0.4, 1.2, 0.8);
    g.sphere(5, 5, 4);
    g.pop();
    g.pop();
  }
}
