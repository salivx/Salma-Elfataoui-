// =====================================================================
//  chemin.js — class Chemin
//  Un chemin fermé (une boucle de points) avec un rayon : la "route"
//  du comportement PATH FOLLOWING (cours n°5). Ici, c'est l'allée que
//  suivent les pénitents en procession autour de la cour.
//  Ce n'est pas un élément animé : c'est une donnée (et un dessin).
// =====================================================================
class Chemin {
  constructor(points, rayon) {
    this.points = points; // p5.Vector (en 3D : x = x du monde, y = z)
    this.rayon = rayon;
  }

  // une boucle "ovale" dans un rectangle, avec un peu de hasard
  static boucle(x0, y0, x1, y1, nbPoints = 10) {
    let cx = (x0 + x1) / 2;
    let cy = (y0 + y1) / 2;
    let rx = (x1 - x0) / 2;
    let ry = (y1 - y0) / 2;
    let pts = [];
    for (let i = 0; i < nbPoints; i++) {
      let a = (TWO_PI * i) / nbPoints;
      let bruit = random(0.85, 1.05);
      pts.push(createVector(cx + cos(a) * rx * bruit, cy + sin(a) * ry * bruit));
    }
    return pts;
  }

  // dessin 2D : visible en mode debug (comme dans l'exemple du cours)
  show() {
    if (!Vehicle.debug) return;
    push();
    noFill();
    stroke(255, 255, 255, 40);
    strokeWeight(this.rayon * 2);
    strokeJoin(ROUND);
    beginShape();
    for (let p of this.points) vertex(p.x, p.y);
    endShape(CLOSE);
    stroke(255, 255, 255, 160);
    strokeWeight(1);
    beginShape();
    for (let p of this.points) vertex(p.x, p.y);
    endShape(CLOSE);
    pop();
  }

  // dessin 3D : une allée de pierres plates au sol
  show3D(g) {
    g.push();
    g.noStroke();
    g.fill(60, 58, 55);
    for (let i = 0; i < this.points.length; i++) {
      let a = this.points[i];
      let b = this.points[(i + 1) % this.points.length];
      let n = floor(p5.Vector.dist(a, b) / 70);
      for (let k = 0; k < n; k++) {
        let p = p5.Vector.lerp(a, b, k / n);
        g.push();
        g.translate(p.x, -1.5, p.y);
        g.rotateX(HALF_PI);
        g.ellipse(0, 0, 30, 22, 6);
        g.pop();
      }
    }
    g.pop();
  }
}
