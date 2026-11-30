// =====================================================================
//  grilleSpatiale.js — class GrilleSpatiale
//  Optimisation pour les hordes : avec 250 goules, tester chaque goule
//  contre toutes les autres (separate) ferait 250 × 250 = 62 500
//  distances par frame. On range donc les éléments dans une grille de
//  cases de 60 px : pour trouver les voisins d'un point, on ne regarde
//  que les cases autour de lui.
//  (C'est la "spatial partitioning" dont parle Reynolds pour les boids.)
// =====================================================================
class GrilleSpatiale {
  constructor(taille = 60) {
    this.taille = taille;
    this.cases = new Map();
  }

  cle(cx, cy) {
    return cx * 10000 + cy;
  }

  // on reconstruit la grille à chaque frame
  remplir(elements) {
    this.cases.clear();
    for (let e of elements) {
      let k = this.cle(floor(e.pos.x / this.taille), floor(e.pos.y / this.taille));
      let liste = this.cases.get(k);
      if (liste) liste.push(e);
      else this.cases.set(k, [e]);
    }
  }

  // éléments dont la case est à moins de "rayon" du point
  voisins(pos, rayon) {
    let resultat = [];
    let n = ceil(rayon / this.taille);
    let cx = floor(pos.x / this.taille);
    let cy = floor(pos.y / this.taille);
    for (let i = cx - n; i <= cx + n; i++) {
      for (let j = cy - n; j <= cy + n; j++) {
        let liste = this.cases.get(this.cle(i, j));
        if (liste) for (let e of liste) resultat.push(e);
      }
    }
    return resultat;
  }

  // l'élément vivant le plus proche dans le rayon (ou null)
  plusProche(pos, rayon) {
    let meilleur = null;
    let dMin = rayon;
    for (let e of this.voisins(pos, rayon)) {
      if (e.estMort()) continue;
      let d = p5.Vector.dist(pos, e.pos);
      if (d < dMin) {
        dMin = d;
        meilleur = e;
      }
    }
    return meilleur;
  }
}
