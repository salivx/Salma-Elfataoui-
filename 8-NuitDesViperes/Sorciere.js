// =====================================================================
//  sorciere.js — class Sorciere extends Vehicle
//  VOUS, en 3D : la SORCIÈRE, gardienne de la flamme. Chapeau pointu,
//  robe sombre, lanterne à la main. On la dirige AU CLAVIER.
//  Les vipères s'occupent des petits morts ; la Sorcière, elle, lance
//  des BOULES DE FEU (classe Sort) capables d'abattre les géants.
//
//  Contrôle par steering (le "vehicle piloté par le joueur" de
//  Reynolds) : les touches donnent une DIRECTION ; la vitesse désirée
//  vaut direction × maxSpeed, et la force = vitesse désirée − vitesse
//  (limitée par maxForce). Sans touche, la vitesse désirée est nulle
//  et il freine. Résultat : des départs et des arrêts doux, comme un
//  vrai personnage.
//    ZQSD / WASD / flèches : marcher     Maj : courir
//    Espace (maintenu) : boule de feu     C : roulade (esquive)
//
//  Repère : pos.x = x du monde 3D, pos.y = z du monde 3D (le sol).
// =====================================================================
class Sorciere extends Vehicle {
  constructor(x, z) {
    super(x, z);
    this.r = 14;
    this.vitesseMarche = 3.2;
    this.vitesseCourse = 5.6;
    this.maxSpeed = this.vitesseMarche;
    this.maxForce = 0.7;
    this.direction = createVector(0, -1); // il regarde vers le manoir
    this.roulade = 0; // frames restantes de roulade
    this.delaiRoulade = 0;
    this.invulnerable = 0;
    this.delaiSort = 0; // frames avant la prochaine boule de feu
    this.lancement = 0; // animation du bras qui lance
    this.pas = 0; // cycle de marche (animation)
    this.balancement = 0; // angle de la lanterne
  }

  // direction voulue d'après le clavier (AZERTY et QWERTY)
  directionClavier() {
    let d = createVector(0, 0);
    if (keyIsDown(90) || keyIsDown(87) || keyIsDown(UP_ARROW)) d.y -= 1; // Z / W
    if (keyIsDown(83) || keyIsDown(DOWN_ARROW)) d.y += 1; // S
    if (keyIsDown(81) || keyIsDown(65) || keyIsDown(LEFT_ARROW)) d.x -= 1; // Q / A
    if (keyIsDown(68) || keyIsDown(RIGHT_ARROW)) d.x += 1; // D
    return d;
  }

  applyBehaviors() {
    if (this.roulade > 0) return; // pendant la roulade, l'élan suffit
    let dir = this.directionClavier();
    let court = keyIsDown(SHIFT);
    this.maxSpeed = court ? this.vitesseCourse : this.vitesseMarche;
    // vitesse désirée -> force de steering
    let vitesseDesiree = dir.mag() > 0 ? dir.setMag(this.maxSpeed) : createVector(0, 0);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    this.applyForce(force);
  }

  // roulade : un élan dans la direction où l'on va (ou regarde)
  rouler() {
    // (touche C : la roulade)
    if (this.roulade > 0 || this.delaiRoulade > 0) return false;
    let dir = this.directionClavier();
    if (dir.mag() === 0) dir = this.direction.copy();
    this.roulade = 18;
    this.delaiRoulade = 55;
    this.invulnerable = 24;
    this.maxSpeed = 11;
    this.vel = dir.setMag(11);
    return true;
  }

  // boule de feu vers la cible (la plus proche devant elle) ;
  // retourne un Sort, ou null si le sort n'est pas encore rechargé
  lancerSort(cible, degats, recharge) {
    if (this.delaiSort > 0) return null;
    this.delaiSort = recharge;
    this.lancement = 12;
    let dir = cible ? p5.Vector.sub(cible.pos, this.pos) : this.direction.copy();
    let lp = this.posLanterne3D();
    return new Sort(lp.x, lp.z, dir, cible, degats);
  }

  // obstacles : on ne peut pas traverser une tombe (on est repoussé
  // hors de son cercle) ; et on reste dans la zone de jeu
  collisions(obstacles) {
    for (let o of obstacles) {
      let d = p5.Vector.sub(this.pos, o.pos);
      let mini = o.r + this.r * 0.6;
      if (d.mag() < mini) {
        d.setMag(mini);
        this.pos = p5.Vector.add(o.pos, d);
      }
    }
    this.pos.x = constrain(this.pos.x, ZONE.x0 + 10, ZONE.x1 - 10);
    this.pos.y = constrain(this.pos.y, ZONE.y0 + 10, ZONE.y1 - 10);
  }

  update() {
    super.update();
    if (this.roulade > 0) {
      this.roulade--;
      if (this.roulade === 0) this.maxSpeed = this.vitesseMarche;
    }
    if (this.delaiRoulade > 0) this.delaiRoulade--;
    if (this.delaiSort > 0) this.delaiSort--;
    if (this.lancement > 0) this.lancement--;
    if (this.invulnerable > 0) this.invulnerable--;
    let v = this.vel.mag();
    if (v > 0.2) this.direction = this.vel.copy().normalize();
    this.pas += v * 0.09;
    // la lanterne se balance quand on accélère / tourne
    let cible = constrain(-this.vel.x * 0.06, -0.6, 0.6);
    this.balancement = lerp(this.balancement, cible, 0.08) + sin(frameCount * 0.05) * 0.01;
  }

  // position 3D de la lanterne (pour la lumière)
  posLanterne3D() {
    let a = this.direction.heading();
    // la lanterne est tenue devant, à droite
    let avant = 13;
    let cote = 9;
    return {
      x: this.pos.x + cos(a) * avant - sin(a) * cote,
      y: -30,
      z: this.pos.y + sin(a) * avant + cos(a) * cote,
    };
  }

  // -------------------------------------------------------------------
  //  Dessin 3D (dans le canvas WEBGL du décor)
  //  flamme : 0 à 1
  // -------------------------------------------------------------------
  show3D(g, flamme) {
    let v = this.vel.mag();
    let marche = min(1, v / this.vitesseMarche);
    let rebond = abs(sin(this.pas)) * 2.5 * marche;

    g.push();
    g.translate(this.pos.x, 0, this.pos.y);
    g.scale(1.35); // un peu plus grand que les goules : c'est le héros
    // ombre au sol
    g.push();
    g.translate(0, -2.5, 0);
    g.rotateX(HALF_PI);
    g.fill(0, 0, 0, 120);
    g.noStroke();
    g.ellipse(0, 0, 34, 34, 10);
    g.pop();

    g.rotateY(-this.direction.heading());
    // roulade : il fait un tour complet sur lui-même vers l'avant
    if (this.roulade > 0) {
      g.translate(0, -14, 0);
      g.rotateZ(-TWO_PI * (1 - this.roulade / 18));
      g.translate(0, 14, 0);
    }
    g.translate(0, -rebond, 0);
    g.noStroke();

    let t = frameCount;
    let vent = sin(this.pas) * marche; // la cape suit la marche
    // ROBE : un cône sombre + un bas en lambeaux (bandes qui flottent)
    g.push();
    g.translate(0, -26, 0);
    g.rotateX(PI);
    g.fill(34, 22, 46);
    g.cone(13, 42, 14, 1);
    g.pop();
    for (let k = 0; k < 14; k++) {
      let a = (TWO_PI * k) / 14;
      g.push();
      g.translate(cos(a) * 12.5, -5, sin(a) * 12.5);
      g.rotateY(-a);
      g.rotateZ(0.12 + 0.18 * sin(t * 0.12 + k) * (0.3 + marche) - (cos(a) < 0 ? 0.25 * marche : 0));
      g.fill(k % 2 ? color(40, 26, 54) : color(28, 18, 38));
      g.box(1.2, 10 + (k % 3) * 3, 5.5);
      g.pop();
    }
    // CAPE : longue, derrière, qui ondule et se soulève quand elle court
    g.push();
    g.translate(-6, -44, 0);
    g.rotateZ(0.12 + 0.35 * marche + 0.06 * sin(t * 0.1));
    for (let k = 0; k < 5; k++) {
      g.push();
      g.translate(-1, 7 + k * 7, 0);
      g.rotateZ(0.08 * sin(t * 0.15 + k * 0.8) * (1 + vent));
      g.fill(18 + k * 2, 10, 26 + k * 2);
      g.box(2, 7.5, 20 + k * 2);
      g.pop();
    }
    g.pop();
    // CORSET lacé + ceinture à boucle
    g.push();
    g.translate(0.5, -38, 0);
    g.fill(58, 30, 52);
    g.ellipsoid(5.5, 8, 7, 8, 6);
    g.fill(170, 140, 70);
    for (let k = 0; k < 4; k++) {
      g.push();
      g.translate(5.3, -4 + k * 2.6, 0);
      g.box(0.6, 0.6, 3); // lacets dorés
      g.pop();
    }
    g.translate(0, 6, 0);
    g.fill(60, 40, 22);
    g.cylinder(6.8, 2.6, 12, 1);
    g.fill(210, 180, 90);
    g.translate(6.4, 0, 0);
    g.box(1, 2.6, 2.6); // boucle
    g.pop();
    // épaules + manches évasées
    g.push();
    g.translate(0, -45, 0);
    g.fill(30, 20, 40);
    g.ellipsoid(5, 3.5, 9, 8, 5);
    g.pop();
    // bras gauche (libre) : manche en cloche qui balance
    g.push();
    g.translate(0, -44, -8);
    g.rotateZ(0.2 - vent * 0.3);
    g.translate(0, 6, 0);
    g.fill(34, 22, 46);
    g.cone(4, 13, 8, 1);
    g.translate(0, 7.5, 0);
    g.fill(225, 210, 200);
    g.sphere(1.8, 5, 4);
    g.pop();
    // COU + VISAGE pâle, nez fin, lèvres sombres, yeux verts qui luisent
    g.push();
    g.translate(1.5, -50, 0);
    g.fill(220, 208, 198);
    g.cylinder(1.8, 4, 6, 1);
    g.translate(0.5, -5, 0);
    g.ellipsoid(4, 5, 4, 10, 8);
    g.push();
    g.translate(4, 0.3, 0);
    g.rotateZ(-HALF_PI);
    g.fill(210, 195, 185);
    g.cone(0.9, 2.6, 5, 1); // nez
    g.pop();
    g.fill(90, 20, 40);
    g.translate(3.6, 2.6, 0);
    g.box(0.6, 0.6, 2.2); // lèvres
    g.emissiveMaterial(120, 255, 150);
    g.fill(150, 255, 175);
    g.translate(0.2, -3.8, -1.5);
    g.sphere(0.65, 4, 3);
    g.translate(0, 0, 3);
    g.sphere(0.65, 4, 3);
    g.pop();
    // LONGS CHEVEUX NOIRS : des mèches qui pendent dans le dos et
    // ondulent avec la marche
    for (let k = -3; k <= 3; k++) {
      g.push();
      g.translate(-2.5, -56, k * 1.4);
      g.rotateZ(0.25 + 0.3 * marche + 0.08 * sin(t * 0.13 + k));
      g.translate(-1, 8, 0);
      g.fill(14, 10, 16);
      g.box(1.6, 17 + abs(k) * 1.2, 1.6);
      g.pop();
    }
    // CHAPEAU POINTU : large bord souple, ruban, cône en 3 morceaux qui
    // se plie (comme un vrai chapeau de sorcière usé)
    g.push();
    g.translate(0, -59, 0);
    g.rotateZ(-0.08);
    g.fill(22, 14, 30);
    g.cylinder(14, 1.2, 18, 1); // bord
    g.push();
    g.translate(0, 0.8, 0);
    g.rotateX(0.08 * sin(t * 0.07));
    g.cylinder(15.5, 0.6, 18, 1); // bord qui ondule
    g.pop();
    g.fill(110, 30, 70);
    g.translate(0, -2, 0);
    g.cylinder(6.8, 2.8, 14, 1); // ruban
    g.fill(200, 170, 80);
    g.push();
    g.translate(6.6, 0, 0);
    g.box(1, 2.4, 2.4); // boucle du ruban
    g.pop();
    g.fill(22, 14, 30);
    g.translate(0, -6, 0);
    g.cylinder(6.4, 9, 12, 1, false, false);
    g.translate(-0.8, -7, 0);
    g.rotateZ(0.25);
    g.cylinder(4.6, 7, 10, 1, false, false);
    g.translate(-1.5, -5.5, 0);
    g.rotateZ(0.55 + 0.05 * sin(t * 0.08));
    g.rotateX(PI);
    g.cone(3.2, 10, 8, 1); // pointe pliée
    g.pop();

    // bras tendu qui tient la lanterne (il se lève quand elle lance)
    g.push();
    g.translate(2, -41, 8);
    g.rotateZ(-0.5 + (this.lancement > 0 ? 0.9 * (this.lancement / 12) : 0));
    g.translate(7, 0, 0);
    g.fill(46, 30, 62);
    g.box(14, 5, 5);
    g.translate(8, 0, 0);
    g.fill(215, 190, 165);
    g.sphere(2.6, 6, 4); // main
    g.pop();

    // la lanterne pend sous la main et se balance
    g.push();
    g.translate(13, -38, 9);
    g.rotateX(this.balancement);
    g.translate(0, 8, 0);
    g.fill(40, 34, 28);
    g.box(7, 1.5, 7); // toit
    g.translate(0, 5, 0);
    g.emissiveMaterial(255 * flamme, 170 * flamme, 60 * flamme);
    g.fill(255, 200, 110);
    g.box(5, 8, 5); // verre éclairé
    g.pop();

    g.pop();
  }
}
