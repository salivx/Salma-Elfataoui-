// =====================================================================
//  nappeBrume.js — class NappeBrume extends Vehicle
//  Une nappe de brouillard qui rampe au ras du sol dans la cour 3D.
//  Elle dérive lentement (wander) : la brume n'est jamais immobile.
//  Le brouillard est une texture de bruit (noise) calculée une fois,
//  posée à plat sur un grand plan transparent.
// =====================================================================
class NappeBrume extends Vehicle {
  static texture = null;

  constructor(x, y) {
    super(x, y);
    this.maxSpeed = 0.35;
    this.maxForce = 0.01;
    this.taille = random(380, 620);
    this.hauteur = random(-4, -16);
    this.angle = random(TWO_PI);
    this.opacite = random(25, 50);
  }

  static creerTexture() {
    let t = createGraphics(256, 256);
    t.pixelDensity(1);
    t.loadPixels();
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        // bruit de Perlin, plus transparent vers les bords (disque flou)
        let d = dist(x, y, 128, 128) / 128;
        let n = noise(x * 0.02, y * 0.02) * max(0, 1 - d * d);
        let i = 4 * (y * 256 + x);
        // en mode additif, c'est la couleur qui compte (noir = invisible)
        t.pixels[i] = 120 * n;
        t.pixels[i + 1] = 130 * n;
        t.pixels[i + 2] = 150 * n;
        t.pixels[i + 3] = 255;
      }
    }
    t.updatePixels();
    return t;
  }

  applyBehaviors(centre) {
    this.applyForce(this.wander());
    // elle reste autour de la Sorcière (sinon on ne la verrait pas)
    if (p5.Vector.dist(this.pos, centre) > 900) {
      let a = random(TWO_PI);
      this.pos.set(centre.x + cos(a) * 700, centre.y + sin(a) * 700);
    }
  }

  show3D(g) {
    if (NappeBrume.texture === null) NappeBrume.texture = NappeBrume.creerTexture();
    g.push();
    g.noLights();
    g.noStroke();
    g.blendMode(ADD); // la brume éclaircit ce qui est derrière (pas de carré noir)
    g.translate(this.pos.x, this.hauteur, this.pos.y);
    g.rotateX(HALF_PI);
    g.rotateZ(this.angle + frameCount * 0.0006);
    g.tint(255, this.opacite);
    g.texture(NappeBrume.texture);
    g.plane(this.taille, this.taille);
    g.noTint();
    g.blendMode(BLEND);
    g.pop();
  }
}
