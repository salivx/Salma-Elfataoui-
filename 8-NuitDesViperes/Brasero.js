// =====================================================================
//  brasero.js — class Brasero extends Vehicle
//  Les 3 BRASEROS RITUELS de L'Invasion 3D : l'objectif de la carte.
//  La Sorcière doit rester près d'un brasero quelques secondes pour
//  l'allumer (une jauge se remplit autour). Allumé, il :
//    - éclaire la nuit (vraie lumière 3D) ;
//    - crée une ZONE SÛRE : les morts qui y entrent sont repoussés
//      (flee) et prennent feu ;
//    - ravive la flamme de la lanterne.
//  Quand les 3 sont allumés, la porte du manoir s'ouvre : boss final.
//  C'est un Vehicle immobile (maxSpeed = 0), comme les obstacles.
// =====================================================================
class Brasero extends Vehicle {
  static DUREE_ALLUMAGE = 240; // 4 secondes à côté pour l'allumer

  constructor(x, z, nom) {
    super(x, z);
    this.nom = nom;
    this.r = 22;
    this.maxSpeed = 0;
    this.allume = false;
    this.progression = 0; // de 0 à 1
    this.rayonZone = 230;
    this.rayonAllumage = 75;
    this.feu = 0; // intensité du feu (pour l'apparition)
  }

  // la Sorcière est-elle assez près pour l'allumer ?
  estAPortee(pos) {
    return p5.Vector.dist(this.pos, pos) < this.rayonAllumage;
  }

  // appelé à chaque frame ; retourne true au moment où il s'allume
  avancer(sorcierePres) {
    if (this.allume) {
      this.feu = min(1, this.feu + 0.03);
      return false;
    }
    if (sorcierePres) this.progression += 1 / Brasero.DUREE_ALLUMAGE;
    else this.progression = max(0, this.progression - 0.004); // la braise retombe
    if (this.progression >= 1) {
      this.allume = true;
      return true;
    }
    return false;
  }

  dansLaZone(pos) {
    return this.allume && p5.Vector.dist(this.pos, pos) < this.rayonZone;
  }

  show3D(g) {
    let t = frameCount;
    g.push();
    g.translate(this.pos.x, 0, this.pos.y);
    g.noStroke();
    // socle de pierre + vasque
    g.fill(80, 78, 74);
    g.translate(0, -12, 0);
    g.cylinder(14, 24, 8, 1);
    g.translate(0, -16, 0);
    g.fill(60, 50, 45);
    g.cylinder(26, 10, 12, 1);
    g.fill(25, 20, 18);
    g.translate(0, -5.5, 0);
    g.cylinder(22, 1, 12, 1);

    if (this.allume) {
      // flammes : cônes lumineux qui dansent
      for (let k = 0; k < 5; k++) {
        let a = (TWO_PI * k) / 5 + t * 0.02;
        let h = (26 + 10 * noise(t * 0.1, k)) * this.feu;
        g.push();
        g.translate(cos(a) * 8, -h / 2, sin(a) * 8);
        g.emissiveMaterial(255, 120 + 60 * noise(k, t * 0.05), 20);
        g.fill(255, 170, 60, 220);
        g.rotateX(PI);
        g.cone(7, h, 6, 1);
        g.pop();
      }
      g.emissiveMaterial(255, 240, 150);
      g.fill(255, 240, 180);
      g.translate(0, -14 * this.feu, 0);
      g.cone(9, 30 * this.feu, 6, 1);
    } else {
      // braises qui rougeoient + jauge d'allumage en anneau au sol
      g.emissiveMaterial(120 + 100 * this.progression, 30, 0);
      g.fill(150, 40, 10);
      g.sphere(6 + 8 * this.progression, 6, 4);
    }
    g.pop();

    // anneaux au sol : zone d'allumage, ou zone sûre
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -2.5, this.pos.y);
    g.rotateX(HALF_PI);
    if (this.allume) {
      g.emissiveMaterial(160, 70, 10);
      g.fill(255, 140, 40, 60 + 30 * sin(t * 0.05));
      g.torus(this.rayonZone, 2.5, 48, 3);
    } else {
      g.emissiveMaterial(120, 100, 60);
      g.fill(255, 220, 140, 90 + 60 * sin(t * 0.1));
      g.torus(this.rayonAllumage, 1.5, 32, 3);
      if (this.progression > 0) {
        // la jauge : un arc qui se remplit
        g.emissiveMaterial(255, 150, 30);
        g.fill(255, 170, 60);
        let n = max(1, floor(this.progression * 24));
        for (let k = 0; k < n; k++) {
          let a = (TWO_PI * k) / 24 - HALF_PI;
          g.push();
          g.translate(cos(a) * this.rayonAllumage, sin(a) * this.rayonAllumage, 0);
          g.box(9, 9, 2);
          g.pop();
        }
      }
    }
    g.pop();
  }
}
