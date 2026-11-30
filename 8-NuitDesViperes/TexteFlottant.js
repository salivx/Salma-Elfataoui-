// =====================================================================
//  texteFlottant.js — class TexteFlottant extends Vehicle
//  Petit texte animé ("-1", "FERMIER VAINCU !") qui monte et s'efface.
//  Comme tout élément animé, il se déplace via une force (seek vers un
//  point situé au-dessus de lui) et non en modifiant pos à la main.
// =====================================================================
class TexteFlottant extends Vehicle {
  constructor(x, y, texte, couleur, taille = 16, duree = 60) {
    super(x, y);
    this.texte = texte;
    this.couleur = couleur;
    this.taille = taille;
    this.maxSpeed = 1.5;
    this.maxForce = 0.1;
    this.vel = createVector(random(-0.5, 0.5), -1);
    this.cible = createVector(x + random(-20, 20), y - 120);
    this.duree = duree;
    this.vie = duree;
  }

  applyBehaviors() {
    this.applyForce(this.seek(this.cible));
  }

  update() {
    super.update();
    this.vie--;
  }

  estFini() {
    return this.vie <= 0;
  }

  show() {
    push();
    let alpha = map(this.vie, 0, this.duree, 0, 255);
    let c = color(this.couleur);
    c.setAlpha(alpha);
    fill(c);
    stroke(0, alpha);
    strokeWeight(3);
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    textSize(this.taille);
    text(this.texte, this.pos.x, this.pos.y);
    pop();
  }
}
