// =====================================================================
//  obstacle.js — class Obstacle extends Vehicle
//  Règle d'architecture : même un élément fixe est un Vehicle
//  (vitesse nulle, maxSpeed = 0). Il pourrait donc bouger plus tard.
//
//  Pour l'algorithme d'évitement, un obstacle est un CERCLE
//  (centre this.pos, rayon this.r). Le dessin (pierre tombale, statue
//  d'ange, fontaine brisée, arbre mort) tient dans ce cercle.
//  Le rayon est réduit pour les obstacles situés au fond de la cour
//  (perspective : ce qui est loin est plus petit).
//  Le dessin est ombré (face éclairée par la lune à droite, face
//  sombre à gauche) pour donner du volume, comme le décor 3D.
// =====================================================================
class Obstacle extends Vehicle {
  static TYPES = ["tombe", "tombe", "statue", "fontaine", "arbre", "croix"];

  constructor(x, y, r, type) {
    super(x, y);
    this.r = r;
    this.maxSpeed = 0;
    // sans type imposé : un type au hasard parmi ceux du lieu choisi
    let types = typeof lieuActuel !== "undefined" ? lieuActuel.obstacles : Obstacle.TYPES;
    this.type = type || random(types);
    // couleur du cercle en debug : passe au rouge s'il est menaçant
    this.couleurDebug = "lime";
    this.inclinaison = random(-0.12, 0.12); // les tombes penchent
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);

    // ombre portée au sol, allongée vers la gauche (lune à droite)
    noStroke();
    fill(0, 0, 0, 120);
    ellipse(-this.r * 0.35, this.r * 0.55, this.r * 2.1, this.r * 0.55);

    switch (this.type) {
      case "statue":
        this.dessineStatue();
        break;
      case "fontaine":
        this.dessineFontaine();
        break;
      case "arbre":
        this.dessineArbre();
        break;
      case "croix":
        this.dessineCroix();
        break;
      case "souche":
        this.dessineSouche();
        break;
      case "rocher":
        this.dessineRocher();
        break;
      case "barque":
        this.dessineBarque();
        break;
      default:
        this.dessineTombe();
    }
    pop();

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(this.couleurDebug);
      strokeWeight(2);
      circle(this.pos.x, this.pos.y, this.r * 2);
      pop();
    }
    // on remet la couleur normale ; avoid() la repassera au rouge si besoin
    this.couleurDebug = "lime";
  }

  // pierre tombale en 3 faces : dessus, face avant, flanc sombre
  dessineTombe() {
    let r = this.r;
    rotate(this.inclinaison);
    noStroke();
    // flanc (épaisseur)
    fill(55, 58, 66);
    rect(-r * 0.5 + r * 0.14, -r * 0.95 - r * 0.08, r, r * 1.45, r * 0.5, r * 0.5, 0, 0);
    // face avant
    fill(118, 122, 130);
    rect(-r * 0.5, -r * 0.95, r, r * 1.45, r * 0.5, r * 0.5, 0, 0);
    // reflet de lune sur le bord droit
    fill(170, 175, 190, 120);
    rect(r * 0.32, -r * 0.7, r * 0.12, r * 1.1, 4);
    // inscription
    stroke(70, 72, 80);
    strokeWeight(max(1, r * 0.04));
    line(0, -r * 0.65, 0, -r * 0.2);
    line(-r * 0.16, -r * 0.5, r * 0.16, -r * 0.5);
    line(-r * 0.25, 0, r * 0.25, 0);
    line(-r * 0.2, r * 0.12, r * 0.2, r * 0.12);
    // fissure + mousse
    stroke(60, 62, 68);
    line(-r * 0.3, -r * 0.8, -r * 0.1, -r * 0.45);
    noStroke();
    fill(45, 80, 40, 200);
    ellipse(-r * 0.25, r * 0.45, r * 0.5, r * 0.18);
  }

  dessineCroix() {
    let r = this.r;
    rotate(this.inclinaison * 1.5);
    noStroke();
    fill(50, 52, 60);
    rect(-r * 0.1, -r * 1.15, r * 0.28, r * 1.75);
    rect(-r * 0.48, -r * 0.8, r * 1.0, r * 0.26);
    fill(125, 128, 138);
    rect(-r * 0.14, -r * 1.2, r * 0.26, r * 1.75);
    rect(-r * 0.52, -r * 0.84, r * 1.0, r * 0.24);
    // tertre de terre
    fill(45, 35, 28);
    ellipse(0, r * 0.55, r * 1.4, r * 0.4);
  }

  // -------------------------------------------------------------------
  //  Obstacles du marais
  // -------------------------------------------------------------------
  // souche de cyprès pourrie, avec champignons luminescents
  dessineSouche() {
    let r = this.r;
    noStroke();
    fill(40, 32, 24);
    rect(-r * 0.55, -r * 0.6, r * 1.1, r * 1.1, 4);
    fill(62, 50, 36);
    rect(-r * 0.55, -r * 0.6, r * 0.75, r * 1.1, 4);
    // racines
    fill(45, 36, 26);
    triangle(-r * 0.55, r * 0.5, -r * 0.95, r * 0.6, -r * 0.4, r * 0.2);
    triangle(r * 0.55, r * 0.5, r * 0.95, r * 0.6, r * 0.4, r * 0.2);
    // dessus coupé (cernes)
    fill(95, 78, 55);
    ellipse(0, -r * 0.6, r * 1.1, r * 0.4);
    noFill();
    stroke(70, 55, 40);
    strokeWeight(1);
    ellipse(0, -r * 0.6, r * 0.6, r * 0.2);
    noStroke();
    // champignons qui luisent
    let lueur = 150 + 80 * sin(frameCount * 0.05 + this.pos.x);
    fill(120, 255, 180, lueur * 0.4);
    circle(r * 0.45, -r * 0.1, r * 0.5);
    fill(170, 255, 200, lueur);
    ellipse(r * 0.45, -r * 0.15, r * 0.3, r * 0.15);
    ellipse(r * 0.3, r * 0.1, r * 0.2, r * 0.1);
  }

  // gros rocher couvert de mousse
  dessineRocher() {
    let r = this.r;
    noStroke();
    fill(55, 58, 56);
    ellipse(-r * 0.05, 0, r * 1.9, r * 1.3);
    fill(85, 88, 84);
    ellipse(r * 0.15, -r * 0.15, r * 1.3, r * 0.85);
    fill(110, 112, 106, 160);
    ellipse(r * 0.35, -r * 0.3, r * 0.5, r * 0.25);
    fill(50, 85, 45, 210);
    ellipse(-r * 0.4, -r * 0.35, r * 0.8, r * 0.35);
    // flaque d'eau noire au pied
    fill(10, 22, 20, 200);
    ellipse(r * 0.5, r * 0.55, r * 0.9, r * 0.25);
  }

  // barque à moitié coulée
  dessineBarque() {
    let r = this.r;
    rotate(this.inclinaison * 2);
    noStroke();
    // eau autour
    fill(10, 24, 22, 220);
    ellipse(0, r * 0.2, r * 2.2, r * 0.9);
    // coque (avant qui dépasse de l'eau)
    fill(70, 50, 32);
    arc(0, 0, r * 1.9, r * 1.1, 0, PI);
    fill(95, 70, 45);
    arc(0, 0, r * 1.9, r * 0.5, PI, TWO_PI);
    fill(40, 28, 18);
    ellipse(0, 0, r * 1.6, r * 0.35);
    // banc + rame cassée
    fill(110, 85, 55);
    rect(-r * 0.1, -r * 0.18, r * 0.2, r * 0.36);
    stroke(120, 95, 60);
    strokeWeight(max(2, r * 0.07));
    line(-r * 0.2, -r * 0.1, -r * 1.1, -r * 0.7);
    noStroke();
    // reflet sur l'eau
    fill(140, 180, 160, 50);
    ellipse(r * 0.6, r * 0.45, r * 0.6, r * 0.08);
  }

  // statue d'ange sur un piédestal
  dessineStatue() {
    let r = this.r;
    noStroke();
    // piédestal (face + flanc)
    fill(70, 72, 78);
    rect(-r * 0.45, r * 0.05, r * 0.9, r * 0.6);
    fill(125, 125, 132);
    rect(-r * 0.45, r * 0.05, r * 0.65, r * 0.6);
    fill(150, 150, 158);
    rect(-r * 0.55, -r * 0.02, r * 1.1, r * 0.12);
    // ailes (derrière)
    fill(105, 108, 118);
    triangle(-r * 0.1, -r * 0.9, -r * 0.75, -r * 1.25, -r * 0.55, -r * 0.2);
    fill(145, 148, 158);
    triangle(r * 0.1, -r * 0.9, r * 0.75, -r * 1.25, r * 0.55, -r * 0.2);
    // robe
    fill(120, 122, 130);
    triangle(-r * 0.32, 0, r * 0.32, 0, 0, -r * 0.95);
    fill(150, 152, 162);
    triangle(0, 0, r * 0.32, 0, 0, -r * 0.95);
    // tête penchée, visage dans les mains
    fill(140, 142, 150);
    circle(-r * 0.03, -r * 1.05, r * 0.32);
    // larmes noires (statue qui pleure...)
    stroke(15);
    strokeWeight(max(1, r * 0.03));
    line(-r * 0.08, -r * 1.02, -r * 0.08, -r * 0.8);
    line(r * 0.03, -r * 1.02, r * 0.03, -r * 0.85);
    noStroke();
  }

  // fontaine brisée vue en légère plongée : bassin ovale + colonne cassée
  dessineFontaine() {
    let r = this.r;
    noStroke();
    // paroi extérieure du bassin
    fill(80, 82, 90);
    ellipse(0, r * 0.15, r * 2, r * 1.1);
    // rebord éclairé
    fill(140, 142, 150);
    ellipse(0, 0, r * 2, r * 0.95);
    // eau croupie
    fill(25, 45, 35);
    ellipse(0, 0, r * 1.65, r * 0.7);
    fill(70, 110, 80, 120);
    ellipse(r * 0.3, -r * 0.08, r * 0.4, r * 0.1);
    // colonne centrale cassée (face sombre / face claire)
    fill(85, 88, 96);
    rect(-r * 0.14, -r * 0.75, r * 0.14, r * 0.8);
    fill(140, 142, 150);
    rect(0, -r * 0.75, r * 0.14, r * 0.8);
    fill(110, 112, 120);
    triangle(-r * 0.14, -r * 0.75, r * 0.14, -r * 0.75, r * 0.05, -r * 0.95);
    // débris
    fill(120, 122, 130);
    rect(r * 0.6, r * 0.45, r * 0.18, r * 0.1);
    rect(-r * 0.8, r * 0.5, r * 0.14, r * 0.12);
  }

  dessineArbre() {
    let r = this.r;
    stroke(30, 24, 22);
    strokeWeight(r * 0.28);
    line(0, r * 0.5, 0, -r * 0.2);
    strokeWeight(r * 0.14);
    line(0, -r * 0.1, -r * 0.7, -r * 0.85);
    line(0, 0, r * 0.75, -r * 0.65);
    line(0, -r * 0.2, r * 0.1, -r * 1.1);
    strokeWeight(r * 0.07);
    line(-r * 0.45, -r * 0.55, -r * 0.85, -r * 0.45);
    line(r * 0.5, -r * 0.45, r * 0.95, -r * 0.85);
    line(r * 0.05, -r * 0.75, -r * 0.3, -r * 1.05);
    // liseré clair côté lune
    stroke(80, 70, 70);
    strokeWeight(max(1, r * 0.05));
    line(r * 0.1, r * 0.45, r * 0.1, -r * 0.15);
    // deux yeux de hibou qui clignent dans les branches
    if (frameCount % 200 > 8) {
      noStroke();
      fill(255, 220, 60);
      circle(-r * 0.42, -r * 0.62, r * 0.09);
      circle(-r * 0.3, -r * 0.62, r * 0.09);
    }
  }

  // -------------------------------------------------------------------
  //  Dessin 3D de chaque type d'obstacle (tient dans le cercle de
  //  rayon r utilisé par l'évitement)
  // -------------------------------------------------------------------
  show3D(g) {
    let r = this.r;
    g.push();
    g.translate(this.pos.x, 0, this.pos.y);
    g.noStroke();
    switch (this.type) {
      case "tombe":
        g.rotateZ(this.inclinaison);
        g.fill(118, 122, 130);
        g.translate(0, -r * 0.6, 0);
        g.box(r * 0.95, r * 1.2, r * 0.3);
        g.translate(0, -r * 0.6, 0);
        g.rotateX(HALF_PI);
        g.cylinder(r * 0.475, r * 0.3, 10, 1);
        break;
      case "croix":
        g.rotateZ(this.inclinaison * 1.5);
        g.fill(125, 128, 138);
        g.translate(0, -r * 0.8, 0);
        g.box(r * 0.22, r * 1.6, r * 0.22);
        g.translate(0, -r * 0.3, 0);
        g.box(r * 0.9, r * 0.2, r * 0.22);
        break;
      case "statue":
        g.fill(110, 110, 118);
        g.translate(0, -r * 0.3, 0);
        g.box(r, r * 0.6, r);
        g.fill(140, 142, 150);
        g.translate(0, -r * 0.75, 0);
        g.cone(r * 0.35, r * 0.9, 8, 1);
        g.translate(0, -r * 0.6, 0);
        g.sphere(r * 0.16, 6, 5);
        g.fill(125, 128, 138);
        for (let k of [-1, 1]) {
          g.push();
          g.translate(-r * 0.15, r * 0.25, k * r * 0.35);
          g.rotateX(k * 0.5);
          g.box(r * 0.08, r * 0.7, r * 0.4);
          g.pop();
        }
        break;
      case "fontaine":
        g.fill(120, 122, 130);
        g.translate(0, -r * 0.2, 0);
        g.cylinder(r, r * 0.4, 16, 1);
        g.fill(25, 45, 35);
        g.translate(0, -r * 0.21, 0);
        g.cylinder(r * 0.85, 1, 16, 1);
        g.fill(140, 142, 150);
        g.translate(0, -r * 0.4, 0);
        g.cylinder(r * 0.12, r * 0.8, 8, 1);
        break;
      case "arbre":
      case "souche": {
        let haut = this.type === "arbre" ? r * 2.6 : r * 0.7;
        g.fill(42, 32, 26);
        g.translate(0, -haut / 2, 0);
        g.cylinder(r * 0.22, haut, 7, 1);
        if (this.type === "arbre") {
          // branches mortes
          for (let k = 0; k < 4; k++) {
            g.push();
            g.translate(0, -haut * 0.2 + k * 6, 0);
            g.rotateY(k * 1.7 + this.inclinaison * 10);
            g.rotateZ(0.9);
            g.translate(0, -r * 0.5, 0);
            g.cylinder(r * 0.07, r, 5, 1);
            g.pop();
          }
        } else {
          g.emissiveMaterial(60, 160, 100);
          g.fill(150, 255, 190);
          g.translate(r * 0.3, haut * 0.1, r * 0.2);
          g.sphere(r * 0.12, 5, 4); // champignon qui luit
        }
        break;
      }
      case "rocher":
        g.fill(80, 84, 80);
        g.translate(0, -r * 0.35, 0);
        g.scale(1, 0.6, 0.85);
        g.sphere(r * 0.9, 7, 5);
        break;
      case "barque":
        g.rotateY(this.inclinaison * 5);
        g.fill(80, 58, 38);
        g.translate(0, -r * 0.12, 0);
        g.rotateZ(0.15);
        g.box(r * 1.9, r * 0.35, r * 0.7);
        g.fill(40, 28, 18);
        g.translate(0, -r * 0.18, 0);
        g.box(r * 1.6, 1, r * 0.5);
        break;
      case "epines":
        // ronces du sort "Mur d'épines" : des pointes tordues
        g.fill(45, 70, 30);
        for (let k = 0; k < 7; k++) {
          g.push();
          g.rotateY(k * 2.4 + this.inclinaison * 10);
          g.translate(r * 0.4, -r * 0.7, 0);
          g.rotateZ(PI + 0.35);
          g.cone(3.5, r * 1.6 + (k % 3) * 6, 4, 1);
          g.pop();
        }
        break;
      default:
        g.fill(100);
        g.translate(0, -r * 0.4, 0);
        g.box(r, r * 0.8, r);
    }
    g.pop();
  }
}
