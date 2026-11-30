// =====================================================================
//  regard.js — class Regard extends Vehicle
//  Une paire d'YEUX qui brillent dans le noir, sur l'écran d'accueil.
//  Le joueur tient une petite flamme (la souris) : tout le reste est
//  noir, et des dizaines de regards rôdent autour.
//    - ils ont PEUR de la lumière : trop près de la flamme -> flee ;
//    - mais ils veulent la voir : ils font ARRIVE vers un point au
//      bord de la lumière (le côté où ils se trouvent) ;
//    - un peu de WANDER pour qu'ils ne restent jamais immobiles ;
//    - BOUNDARIES pour rester dans l'écran.
//  Résultat : quand on bouge la flamme, ils s'enfuient ; quand on
//  s'arrête... ils se rapprochent lentement, tout autour de vous.
// =====================================================================
class Regard extends Vehicle {
  static COULEURS = [
    [255, 40, 30], // rouge
    [255, 190, 40], // jaune
    [150, 255, 90], // vert
  ];

  constructor(x, y) {
    super(x, y);
    this.maxSpeed = random(0.7, 1.6);
    this.maxForce = random(0.03, 0.07);
    this.taille = random(0.6, 1.5);
    this.couleur = random(Regard.COULEURS);
    this.distanceVoulue = random(40, 160); // à quelle distance du bord de la lumière il s'arrête
    this.paupiere = 0; // 1 = œil fermé
    this.prochainClignement = floor(random(60, 300));
    this.rayonZoneDeFreinage = 60;
  }

  applyBehaviors(lumiere, rayonLumiere) {
    let debug = Vehicle.debug;
    Vehicle.debug = false;
    let d = p5.Vector.dist(this.pos, lumiere);
    let force;
    if (d < rayonLumiere + 25) {
      // dans la lumière : il fuit, vite
      force = this.flee(lumiere).mult(4);
    } else {
      // dans le noir : il s'approche du bord de la lumière
      let bord = p5.Vector.sub(this.pos, lumiere).setMag(rayonLumiere + this.distanceVoulue);
      force = this.arrive(p5.Vector.add(lumiere, bord));
    }
    this.applyForce(force);
    this.applyForce(this.wander().mult(0.4));
    this.applyForce(this.boundaries(0, 0, width, height, 30).mult(2));
    Vehicle.debug = debug;
  }

  update() {
    super.update();
    // clignement des yeux
    this.prochainClignement--;
    if (this.prochainClignement <= 0) {
      this.paupiere = 1;
      this.prochainClignement = floor(random(90, 360));
    }
    this.paupiere = max(0, this.paupiere - 0.12);
  }

  // regarde vers la flamme ; il s'efface quand la lumière le touche
  show(lumiere, rayonLumiere) {
    let d = p5.Vector.dist(this.pos, lumiere);
    let alpha = constrain(map(d, rayonLumiere, rayonLumiere + 90, 0, 255), 0, 255);
    if (alpha < 5) return;
    let [r, g, b] = this.couleur;
    let ouverture = 1 - this.paupiere;
    let s = this.taille;
    let versLumiere = p5.Vector.sub(lumiere, this.pos).setMag(1.6 * s);

    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    drawingContext.shadowColor = "rgba(" + r + "," + g + "," + b + "," + (alpha / 255) * 0.9 + ")";
    drawingContext.shadowBlur = 14 * s;
    for (let cote of [-1, 1]) {
      let x = cote * 9 * s;
      // l'œil : une amande inclinée (air méchant)
      fill(r, g, b, alpha);
      push();
      translate(x, 0);
      rotate(cote * 0.25);
      ellipse(0, 0, 11 * s, 6 * s * ouverture + 0.5);
      pop();
      // la pupille fendue, tournée vers la flamme
      if (ouverture > 0.4) {
        drawingContext.shadowBlur = 0;
        fill(0, alpha);
        ellipse(x + versLumiere.x, versLumiere.y, 1.8 * s, 5 * s * ouverture);
        drawingContext.shadowBlur = 14 * s;
      }
    }
    drawingContext.shadowBlur = 0;
    pop();
  }
}
