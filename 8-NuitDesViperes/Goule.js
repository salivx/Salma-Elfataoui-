// =====================================================================
//  goule.js — class Goule extends Vehicle
//  Les morts-vivants de la horde (mode L'Invasion). Quatre types :
//    "goule"    : de base. seek vers la vipère la plus proche.
//    "rampant"  : rapide et fragile. PURSUE (il anticipe la trajectoire).
//    "brute"    : énorme, lente, très résistante, presque insensible
//                 au recul.
//    "cracheur" : il garde ses distances (arrive vers un point situé
//                 à 230 px de sa cible) et crache des ectoplasmes.
//  Tous font aussi : separate (avec leurs voisins, grâce à la grille
//  spatiale), avoid (obstacles) et boundaries (une fois dans la cour).
//  C'est un vrai "crowd" à la Reynolds : des centaines d'agents
//  simples, et un comportement de foule qui émerge.
// =====================================================================
class Goule extends Vehicle {
  static tempsGele = false;
  // NIVEAUX des morts (1 à 5) : couleur des yeux et de l'étiquette
  static COULEURS_NIVEAU = [null, [235, 225, 200], [120, 255, 120], [90, 180, 255], [200, 110, 255], [255, 60, 50]];
  // dégâts infligés à la Sorcière au contact (avant le bonus de niveau)
  static DEGATS = { goule: 6, rampant: 4, brute: 18, cracheur: 3 };
  static distanceDetail = 380; // au-delà : modèle simplifié (réglé par la qualité) // bonus "temps gelé" de la Sorcière
  static TYPES = {
    goule: { pv: 3, vitesse: 1.5, force: 0.08, r: 12, xp: 1, points: 10 },
    rampant: { pv: 2, vitesse: 2.7, force: 0.15, r: 9, xp: 1, points: 15 },
    brute: { pv: 28, vitesse: 0.8, force: 0.05, r: 24, xp: 6, points: 80 },
    cracheur: { pv: 6, vitesse: 1.3, force: 0.08, r: 13, xp: 2, points: 25 },
  };

  // force : multiplicateur de PV (la horde se renforce avec le temps)
  constructor(x, y, type = "goule", force = 1, sortDeTerre = false) {
    super(x, y);
    let def = Goule.TYPES[type];
    this.type = type;
    this.pvMax = ceil(def.pv * force);
    this.pv = this.pvMax;
    this.maxSpeed = def.vitesse * random(0.85, 1.15);
    this.vitesseBase = this.maxSpeed;
    this.maxForce = def.force;
    this.r = def.r;
    this.xp = def.xp;
    this.points = def.points;
    this.niveau = 1;
    this.largeurZoneEvitementDevantVaisseau = this.r / 2;
    this.distanceAhead = 40;

    this.flash = 0;
    this.recul = 0; // frames de recul (la vitesse peut alors dépasser maxSpeed)
    this.entre = false; // true une fois entrée dans la cour
    this.phase = random(TWO_PI);
    this.delaiTir = floor(random(120, 240));
    this.colere = 1;
    // sortie de terre : la goule est d'abord immobile et "pousse" du sol
    this.emergence = sortDeTerre ? 60 : 0;
    // --- mode 3D : des ennemis qu'on apprend à LIRE
    this.poste = null; // gardien d'un brasero : il reste près de son poste
    this.elite = false; // élite : brille, 5× plus de PV, lâche un coffre
    // charge de la brute : "marche" -> "prepare" (ligne rouge) -> "charge" -> "repos"
    this.etatCharge = "marche";
    this.chronoCharge = floor(random(60, 180));
    this.dirCharge = createVector(1, 0);
  }

  // NIVEAU d'un mort : plus de PV, plus rapide, plus de dégâts, plus de
  // points. On le reconnaît à la couleur de ses yeux et à son chiffre.
  donnerNiveau(n) {
    this.niveau = n;
    let k = n - 1;
    this.pvMax = ceil(this.pvMax * (1 + 0.6 * k));
    this.pv = this.pvMax;
    this.vitesseBase *= 1 + 0.07 * k;
    this.maxSpeed = this.vitesseBase;
    this.points *= n;
    this.xp += k;
    this.r *= 1 + 0.06 * k;
  }

  degatsContact() {
    return Goule.DEGATS[this.type] * (1 + 0.35 * (this.niveau - 1)) * (this.elite ? 1.5 : 1);
  }

  // un ennemi d'élite : plus gros, plus résistant, il brille
  devenirElite() {
    this.elite = true;
    this.pvMax *= 5;
    this.pv = this.pvMax;
    this.points *= 5;
    this.xp *= 4;
    this.r *= 1.15;
    this.chasseFlamme = false;
  }

  // LA BRUTE QUI CHARGE (mode 3D) — une petite machine à états :
  //  marche  : seek normal ; si la cible est à moins de 330, elle se prépare
  //  prepare : 55 frames immobile (arrive sur place). Sa direction est
  //            figée : une LIGNE ROUGE au sol montre où elle va foncer
  //  charge  : 38 frames tout droit (seek vers un point très loin dans
  //            dirCharge), maxSpeed ×7 : on a le temps de s'écarter
  //  repos   : 150 frames de marche avant la prochaine charge
  // Retourne la force de suivi, ou null si elle marche normalement.
  forceCharge(cible) {
    this.chronoCharge--;
    if (this.etatCharge === "marche") {
      if (cible !== null && this.chronoCharge <= 0 && p5.Vector.dist(this.pos, cible.pos) < 330) {
        this.etatCharge = "prepare";
        this.chronoCharge = 55;
        this.dirCharge = p5.Vector.sub(cible.pos, this.pos).normalize();
      }
      return null;
    }
    if (this.etatCharge === "prepare") {
      if (this.chronoCharge <= 0) {
        this.etatCharge = "charge";
        this.chronoCharge = 38;
      }
      return this.arrive(this.pos);
    }
    if (this.etatCharge === "charge") {
      this.maxSpeed = this.vitesseBase * 7;
      if (this.chronoCharge <= 0) {
        this.etatCharge = "repos";
        this.chronoCharge = 150;
      }
      let loin = p5.Vector.add(this.pos, this.dirCharge.copy().mult(400));
      return this.seek(loin).mult(4);
    }
    // repos
    if (this.chronoCharge <= 0) this.etatCharge = "marche";
    return null;
  }

  // la ligne rouge au sol, avant la charge (et pendant)
  dessinerTelegraphe(g) {
    if (this.etatCharge !== "prepare" && this.etatCharge !== "charge") return;
    let longueur = 7 * this.vitesseBase * 38 * 1.1;
    let a = this.dirCharge.heading();
    let k = this.etatCharge === "prepare" ? constrain(1 - this.chronoCharge / 55, 0, 1) : 1;
    g.push();
    g.noStroke();
    g.translate(this.pos.x, -2.6, this.pos.y);
    g.rotateY(-a);
    g.translate(longueur / 2, 0, 0);
    g.emissiveMaterial(200, 0, 0);
    g.fill(255, 30, 30, 90 + 120 * k * (frameCount % 8 < 4 ? 1 : 0.6));
    g.box(longueur, 1, this.r * 1.6 * k + 4);
    g.pop();
  }

  // cible : la vipère visée ; voisins : goules proches (grille)
  applyBehaviors(cible, voisins, obstacles, limiteHaut) {
    // temps gelé (bonus de la Sorcière) : tout le monde est figé
    if (Goule.tempsGele) {
      this.vel.mult(0);
      this.etourdi = max(this.etourdi || 0, 1);
      return;
    }
    if (this.emergence > 0) {
      this.emergence--;
      return;
    }
    // étourdie par le flash de la lanterne : elle freine et ne fait rien
    // (arrive vers sa propre position = vitesse désirée nulle)
    if (this.etourdi > 0) {
      this.etourdi--;
      this.applyForce(this.arrive(this.pos));
      return;
    }
    // ralentie par le venin acide (vipères des marais)
    this.maxSpeed = this.vitesseBase * this.colere * (this.ralenti > 0 ? 0.5 : 1);

    let forceSuivi = null;
    // --- les SORTS de la Sorcière passent avant tout le reste :
    if (this.marionnette > 0) {
      // MARIONNETTE possédée : elle part loin de la Sorcière (arrive)
      this.marionnette--;
      forceSuivi = this.arrive(this.pointFuite);
    } else if (this.chef && !this.chef.estMort()) {
      // LEADER FOLLOWING : on suit la marionnette, au point "behind"
      // derrière elle ; si on est devant elle, on s'écarte (flee)
      let dir = this.chef.vel.copy().setMag(45);
      forceSuivi = this.arrive(p5.Vector.sub(this.chef.pos, dir));
      if (p5.Vector.dist(this.pos, p5.Vector.add(this.chef.pos, dir)) < 40) forceSuivi.add(this.flee(this.chef.pos));
    } else if (this.cheminLeurre) {
      // PATH FOLLOWING : le chemin du feu follet menteur
      forceSuivi = this.follow(this.cheminLeurre);
    }
    if (forceSuivi !== null) {
      // déjà choisie par un sort
    } else if (this.poste !== null && (cible === null || p5.Vector.dist(cible.pos, this.poste) > 330)) {
      // gardien d'un brasero : tant que personne n'approche, il rôde
      // autour de son poste (arrive vers un point qui tourne autour)
      let a = frameCount * 0.004 + this.phase;
      let point = createVector(this.poste.x + cos(a) * 110, this.poste.y + sin(a) * 110);
      forceSuivi = this.arrive(point);
    } else if (mode3D && this.type === "brute") {
      forceSuivi = this.forceCharge(cible);
    }
    if (forceSuivi !== null) {
      // déjà choisie (gardien ou charge de brute)
    } else if (cible === null) {
      forceSuivi = this.wander();
    } else if (this.type === "rampant") {
      forceSuivi = this.pursue(cible);
    } else if (this.type === "cracheur") {
      // point à 230 px de la cible, du côté où se trouve le cracheur
      let recul = p5.Vector.sub(this.pos, cible.pos).setMag(230);
      forceSuivi = this.arrive(p5.Vector.add(cible.pos, recul));
    } else {
      forceSuivi = this.seek(cible.pos);
    }
    this.applyForce(forceSuivi);

    let forceSeparation = this.separate(voisins, this.r * 2.4);
    forceSeparation.mult(this.type === "brute" ? 0.6 : 1.8);
    this.applyForce(forceSeparation);

    let forceAvoid = this.avoid(obstacles);
    forceAvoid.mult(2);
    this.applyForce(forceAvoid);

    // elles arrivent de l'extérieur : boundaries seulement une fois dedans
    if (!this.entre) {
      this.entre = this.pos.x > ZONE.x0 + 20 && this.pos.x < ZONE.x1 - 20 && this.pos.y > ZONE.y0 && this.pos.y < ZONE.y1 - 20;
    } else {
      let forceBords = this.boundaries(ZONE.x0, ZONE.y0, ZONE.x1 - ZONE.x0, ZONE.y1 - ZONE.y0, 15);
      this.applyForce(forceBords.mult(2));
    }
  }

  // le cracheur tire un ectoplasme quand son délai est écoulé
  tirer(cible) {
    if (this.type !== "cracheur" || cible === null || this.emergence > 0 || this.etourdi > 0) return null;
    this.delaiTir--;
    if (this.delaiTir > 0) return null;
    this.delaiTir = floor(random(150, 220));
    // en 3D : un tir en cloche vers l'endroit où sera la cible dans
    // 1 seconde (prédiction comme pursue), avec un cercle au sol
    if (mode3D) {
      let futur = p5.Vector.add(cible.pos, cible.vel.copy().mult(40));
      return new Obus(this.pos.x, this.pos.y, futur.x, futur.y);
    }
    let dir = p5.Vector.sub(cible.pos, this.pos);
    return new Ectoplasme(this.pos.x, this.pos.y, dir, cible);
  }

  // dégâts + recul dans la direction du coup
  touche(degats = 1, direction = null) {
    this.pv -= degats;
    this.flash = 3;
    if (direction !== null && this.type !== "brute") {
      this.recul = 8;
      this.applyForce(direction.copy().setMag(3));
    }
  }

  estMort() {
    return this.pv <= 0;
  }

  update() {
    // pendant le recul, on laisse la vitesse dépasser maxSpeed
    let vMax = this.maxSpeed;
    if (this.recul > 0) {
      this.maxSpeed = vMax * 4;
      this.recul--;
    }
    super.update();
    this.maxSpeed = vMax;
  }

  show() {
    let s = echelleProfondeur(this.pos.y) * (this.r / 12);
    let emerge = this.emergence > 0 ? 1 - this.emergence / 60 : 1;
    let pas = sin(frameCount * 0.2 * (this.maxSpeed / 1.5) + this.phase);
    // touchée : les couleurs sont éclaircies (mélange avec du blanc)
    // pour un flash rapide qui garde la forme lisible
    this.eclat = this.flash > 0 ? 0.6 : 0;
    if (this.flash > 0) this.flash--;
    let blanc = false;

    push();
    translate(this.pos.x, this.pos.y);
    scale(s);
    // ombre
    noStroke();
    fill(0, 0, 0, 110);
    ellipse(0, 10, 22, 7);

    // sortie de terre : on ne voit que le haut du corps
    if (emerge < 1) {
      fill(this.c(45, 32, 22));
      ellipse(0, 9, 26, 9);
      drawingContext.save();
      drawingContext.beginPath();
      drawingContext.rect(-30, -60, 60, 60 + 10);
      drawingContext.clip();
      translate(0, (1 - emerge) * 26);
    }

    // orientation gauche / droite selon la vitesse
    if (this.vel.x < 0) scale(-1, 1);

    switch (this.type) {
      case "rampant":
        this.dessineRampant(pas, blanc);
        break;
      case "brute":
        this.dessineBrute(pas, blanc);
        break;
      case "cracheur":
        this.dessineCracheur(pas, blanc);
        break;
      default:
        this.dessineGoule(pas, blanc);
    }
    if (emerge < 1) drawingContext.restore();
    pop();

    // barre de vie des brutes
    if (this.type === "brute" && this.pv < this.pvMax) {
      push();
      noStroke();
      fill(0, 150);
      rect(this.pos.x - 20, this.pos.y - 40 * s, 40, 5);
      fill(this.c(200, 40, 40));
      rect(this.pos.x - 20, this.pos.y - 40 * s, 40 * (this.pv / this.pvMax), 5);
      pop();
    }
  }

  // couleur éclaircie pendant le flash
  c(r, g, b, a = 255) {
    let e = this.eclat || 0;
    if (Goule.tempsGele) return color(lerp(r, 170, 0.6), lerp(g, 210, 0.6), lerp(b, 255, 0.6), a); // givre
    if (this.elite) { r = lerp(r, 230, 0.35); g = lerp(g, 180, 0.35); b = lerp(b, 60, 0.2); }
    return color(r + (255 - r) * e, g + (255 - g) * e, b + (255 - b) * e, a);
  }

  // silhouette voûtée, bras tendus, yeux qui brillent
  dessineGoule(pas, blanc) {
    let peau = this.c(120, 145, 105);
    stroke(this.c(70, 90, 60));
    strokeWeight(3);
    line(-3, 4, -5 + pas * 3, 10); // jambes
    line(3, 4, 5 - pas * 3, 10);
    noStroke();
    fill(this.c(60, 50, 55));
    ellipse(0, -3, 13, 16); // haillons
    fill(peau);
    circle(4, -13, 11); // tête penchée en avant
    stroke(peau);
    strokeWeight(2.5);
    line(2, -6, 13, -8 + pas * 2); // bras tendus
    line(0, -4, 12, -3 - pas * 2);
    noStroke();
    if (this.chasseFlamme) {
      // chasseur de flamme : yeux orange qui fixent la lumière
      fill(255, 140, 0, 90);
      circle(7, -14, 9);
      fill(255, 160, 30);
      circle(7, -14, 3.5);
    } else {
      fill(this.c(255, 230, 60));
      circle(7, -14, 2.5);
    }
  }

  // corps bas, quatre pattes, vif
  dessineRampant(pas, blanc) {
    stroke(this.c(150, 120, 140));
    strokeWeight(2);
    for (let i = -1; i <= 1; i += 2) {
      line(-4, 0, -9, 6 + pas * 3 * i);
      line(4, 0, 9, 6 - pas * 3 * i);
    }
    noStroke();
    fill(this.c(170, 140, 160));
    ellipse(0, 0, 16, 9);
    fill(this.c(190, 160, 175));
    circle(8, -2, 8);
    fill(this.c(255, 40, 40));
    circle(10, -3, 2.5);
  }

  // masse énorme, chaînes, petite tête
  dessineBrute(pas, blanc) {
    noStroke();
    fill(this.c(45, 50, 42));
    ellipse(-3 + pas, 5, 9, 12); // jambes
    ellipse(5 - pas, 5, 9, 12);
    fill(this.c(70, 78, 62));
    ellipse(0, -8, 26, 24); // torse
    fill(this.c(95, 60, 55));
    ellipse(-2, -6, 10, 7); // plaie
    fill(this.c(60, 68, 54));
    ellipse(11, -6 + pas * 2, 9, 16); // bras
    fill(this.c(85, 92, 75));
    circle(6, -20, 9); // tête
    fill(this.c(255, 60, 30));
    circle(8, -21, 2.5);
    stroke(20);
    strokeWeight(1);
    line(3, -17, 9, -17); // bouche cousue
    noStroke();
    stroke(140, 140, 150);
    strokeWeight(1.5);
    noFill();
    arc(0, -6, 22, 14, 0.2, PI - 0.2); // chaîne
  }

  // ventre gonflé violet qui pulse
  dessineCracheur(pas, blanc) {
    let gonfle = 1 + 0.12 * sin(frameCount * 0.15 + this.phase);
    stroke(this.c(90, 60, 100));
    strokeWeight(3);
    line(-3, 4, -4 + pas * 2, 10);
    line(3, 4, 4 - pas * 2, 10);
    noStroke();
    fill(this.c(130, 80, 150));
    ellipse(0, -4, 16 * gonfle, 18 * gonfle);
    fill(this.c(200, 140, 230, 150));
    ellipse(2, -2, 8 * gonfle, 8 * gonfle);
    fill(this.c(150, 110, 160));
    circle(3, -15, 10);
    fill(this.c(200, 120, 255));
    ellipse(8, -13, 4, 5); // bouche ouverte
  }

  // -------------------------------------------------------------------
  //  Dessin 3D : des corps faits de boîtes et de sphères, qui marchent
  //  (jambes et bras animés avec sin), sortent de terre, flashent.
  // -------------------------------------------------------------------
  show3D(g) {
    let s = this.r / 12;
    let emerge = this.emergence > 0 ? 1 - this.emergence / 60 : 1;
    let pas = sin(frameCount * 0.2 * (this.maxSpeed / 1.5) + this.phase);
    this.eclat = this.flash > 0 ? 0.6 : 0;
    if (this.flash > 0) this.flash--;

    g.push();
    // elle sort de terre : elle monte depuis sous le sol
    g.translate(this.pos.x, (1 - emerge) * 40 * s, this.pos.y);
    g.rotateY(-this.vel.heading());
    g.scale(s);
    g.noStroke();
    // élite : une aura dorée qui pulse autour d'elle
    if (this.elite) {
      g.push();
      g.translate(0, -1.5, 0);
      g.rotateX(HALF_PI);
      g.emissiveMaterial(220, 160, 20);
      g.fill(255, 210, 60);
      g.torus(15 + 2 * sin(frameCount * 0.15), 1.6, 20, 3);
      g.pop();
    }
    // loin de la caméra : modèle simplifié (2 objets au lieu de ~10)
    let c = Goule.lodCentre;
    let lod = Goule.distanceDetail;
    if (c && (abs(this.pos.x - c.x) > lod || this.pos.y - c.y < -lod * 1.1 || this.pos.y - c.y > lod)) {
      this.couleur3D(g, 70, 65, 64);
      g.translate(0, -16, 0);
      g.box(9, 30, 10);
      this.yeux3D(g, 5, -12, 2, 1.2);
      g.pop();
      return;
    }
    // étourdie : trois petites étoiles qui tournent au-dessus de la tête
    if (this.etourdi > 1) {
      g.push();
      g.emissiveMaterial(255, 230, 80);
      g.fill(255, 240, 120);
      for (let k = 0; k < 3; k++) {
        let a = frameCount * 0.15 + (TWO_PI * k) / 3;
        g.push();
        g.translate(cos(a) * 7, -44, sin(a) * 7);
        g.sphere(1.4, 4, 3);
        g.pop();
      }
      g.pop();
    }
    // effets de couleur rares (coup reçu, élite, temps gelé) : dessin
    // direct ; sinon on utilise le modèle déjà construit (bien plus rapide)
    if (this.eclat > 0 || this.elite || Goule.tempsGele) this.dessinerModele(g, pas);
    else this.modeleEnCache(g);
    g.pop();
  }

  dessinerModele(g, pas) {
    switch (this.type) {
      case "rampant":
        this.modeleRampant(g, pas);
        break;
      case "brute":
        this.modeleBrute(g, pas);
        break;
      case "cracheur":
        this.modeleCracheur(g, pas);
        break;
      default:
        this.modeleGoule(g, pas);
    }
  }

  // -------------------------------------------------------------------
  //  PERFORMANCES : un mort est fait d'une quarantaine de formes. Les
  //  dessiner une par une pour 150 morts = 6000 appels par image : trop
  //  lent. On construit donc UNE FOIS chaque pose (8 images du cycle de
  //  marche, par type et par variante de vêtements) avec buildGeometry,
  //  et ensuite chaque mort n'est plus qu'UN seul model() par image :
  //  le principe d'un dessin animé image par image.
  // -------------------------------------------------------------------
  static modeles = {};
  static yeux = {}; // position des yeux de chaque type (dessinés à part : ils brillent)
  static NB_IMAGES = 8;

  modeleEnCache(g) {
    let n = Goule.NB_IMAGES;
    let angle = frameCount * 0.2 * (this.maxSpeed / 1.5) + this.phase;
    let image = floor((((angle % TWO_PI) + TWO_PI) % TWO_PI) / TWO_PI * n) % n;
    if (this.variante === undefined) this.variante = floor(random(4));
    let variante = this.type === "goule" ? this.variante : 0;
    let charge = this.type === "brute" ? this.etatCharge : "";
    if (charge === "repos" || charge === "marche") charge = "";
    let cle = this.type + variante + "-" + image + charge;
    if (!Goule.modeles[cle]) {
      // construction (une seule fois par pose) : sans effet de couleur
      let sauve = [this.eclat, this.variante];
      this.eclat = 0;
      this.variante = variante;
      this.construction = true;
      Goule.modeles[cle] = g.buildGeometry(() => this.dessinerModele(g, sin((image / n) * TWO_PI)));
      this.construction = false;
      [this.eclat, this.variante] = sauve;
    }
    g.model(Goule.modeles[cle]);
    let y = Goule.yeux[this.type];
    if (y) this.yeux3D(g, ...y);
  }

  couleur3D(g, r, v, b) {
    g.fill(this.c(r, v, b));
  }

  yeux3D(g, x, y, ecart, taille) {
    // pendant la construction du modèle : on note seulement où sont les
    // yeux (ils brillent : ils sont dessinés à part, avec emissiveMaterial)
    if (this.construction) {
      Goule.yeux[this.type] = [x, y, ecart, taille];
      return;
    }
    // yeux orange : chasseur de flamme ; sinon la couleur de son NIVEAU
    let c = this.chasseFlamme ? [255, 140, 10] : Goule.COULEURS_NIVEAU[this.niveau] || [240, 220, 60];
    g.push();
    g.emissiveMaterial(c[0], c[1], c[2]);
    g.fill(c[0], c[1], c[2]);
    for (let k of [-1, 1]) {
      g.push();
      g.translate(x, y, k * ecart);
      g.sphere(taille, 4, 3);
      g.pop();
    }
    g.pop();
  }

  // -------------------------------------------------------------------
  //  LE MORT-VIVANT : un corps articulé (cuisses, tibias, pieds, torse
  //  voûté, bras en deux parties, mains et doigts, mâchoire pendante),
  //  des vêtements déchirés de couleurs variées. pas = -1..1 (la marche)
  // -------------------------------------------------------------------
  static PEAUX = [[126, 140, 110], [148, 146, 124], [108, 122, 98], [138, 126, 116]];
  static CHEMISES = [[72, 62, 52], [52, 60, 74], [88, 38, 38], [58, 70, 52]];
  static PANTALONS = [[38, 36, 44], [52, 46, 36], [34, 40, 48], [46, 40, 38]];

  modeleGoule(g, pas) {
    if (this.variante === undefined) this.variante = floor(random(4));
    let peau = Goule.PEAUX[this.variante];
    let chemise = Goule.CHEMISES[this.variante];
    let pantalon = Goule.PANTALONS[this.variante];

    // JAMBES : la hanche balance, le genou se plie quand la jambe revient
    for (let k of [-1, 1]) {
      let phase = pas * k;
      g.push();
      g.translate(0, -16, k * 3.2);
      g.rotateZ(phase * 0.55);
      this.couleur3D(g, ...pantalon);
      g.translate(0, 4.5, 0);
      g.box(3.8, 9, 3.8); // cuisse
      g.translate(0, 4.5, 0);
      g.rotateZ(-max(0, -phase) * 0.8);
      g.translate(0, 3.8, 0);
      this.couleur3D(g, pantalon[0] * 0.85, pantalon[1] * 0.85, pantalon[2] * 0.85);
      g.box(3.3, 7.6, 3.3); // tibia (pantalon en lambeaux)
      g.translate(1.6, 4, 0);
      this.couleur3D(g, 34, 28, 24);
      g.box(5.6, 1.8, 3.4); // pied
      g.pop();
    }

    // BASSIN
    g.push();
    g.translate(0, -16.5, 0);
    this.couleur3D(g, ...pantalon);
    g.box(5, 4, 9);
    g.pop();

    // TORSE voûté : chemise déchirée, côtes visibles, tache de sang
    g.push();
    g.translate(1.5, -23, 0);
    g.rotateZ(-0.5 + 0.05 * pas);
    this.couleur3D(g, ...chemise);
    g.ellipsoid(4.6, 7.5, 6, 8, 6);
    // lambeaux de chemise qui pendent
    for (let k = -2; k <= 2; k++) {
      g.push();
      g.translate(-0.5, 7 + (k % 2) * 1.5, k * 2.4);
      g.box(4, 4 + abs(k), 1.2);
      g.pop();
    }
    // côtes à nu sur le flanc
    this.couleur3D(g, 200, 190, 165);
    for (let k = 0; k < 3; k++) {
      g.push();
      g.translate(3.2, -1 + k * 2.2, 3.6);
      g.box(1.2, 0.8, 3.2);
      g.pop();
    }
    this.couleur3D(g, 80, 12, 12);
    g.translate(4, 2, -2.5);
    g.box(1, 4, 3); // sang séché
    g.pop();

    // TÊTE penchée qui dodeline, mâchoire pendante, cheveux épars
    g.push();
    g.translate(7.5, -31, 0);
    g.rotateX(0.25 * sin(frameCount * 0.05 + this.phase));
    g.rotateZ(-0.25);
    this.couleur3D(g, ...peau);
    g.ellipsoid(4, 4.8, 3.8, 8, 6); // crâne
    g.push();
    g.translate(2.6, 3.4, 0);
    g.rotateZ(0.35 + 0.15 * sin(frameCount * 0.12 + this.phase));
    this.couleur3D(g, peau[0] * 0.85, peau[1] * 0.85, peau[2] * 0.85);
    g.box(3.2, 1.6, 4.2); // mâchoire
    g.pop();
    // orbites creuses
    this.couleur3D(g, 15, 10, 10);
    for (let k of [-1, 1]) {
      g.push();
      g.translate(3.2, -0.6, k * 1.5);
      g.sphere(1.15, 5, 4);
      g.pop();
    }
    // cheveux
    this.couleur3D(g, 30, 26, 22);
    for (let k = 0; k < 4; k++) {
      g.push();
      g.translate(-1.5 + k * 0.8, -4.2, -1.5 + k);
      g.rotateZ(0.4 - k * 0.3);
      g.box(0.8, 3.5, 0.8);
      g.pop();
    }
    g.pop();
    this.yeux3D(g, 10.9, -31.3, 1.5, 0.6);

    // BRAS tendus vers l'avant, qui se balancent ; avant-bras, main, doigts
    for (let k of [-1, 1]) {
      g.push();
      g.translate(4, -27, k * 6.2);
      g.rotateY(k * 0.12);
      g.rotateZ(-1.35 + k * pas * 0.18);
      this.couleur3D(g, ...chemise);
      g.translate(0, 4, 0);
      g.box(3, 8, 3); // bras (manche)
      g.translate(0, 4, 0);
      g.rotateZ(0.25);
      g.translate(0, 3.8, 0);
      this.couleur3D(g, ...peau);
      g.box(2.4, 7.6, 2.4); // avant-bras décharné
      g.translate(0, 4.6, 0);
      g.ellipsoid(1.7, 1.6, 1.4, 5, 4); // main
      for (let d = -1; d <= 1; d++) {
        g.push();
        g.translate(0, 2, d * 0.9);
        g.rotateZ(0.4);
        g.box(0.6, 3, 0.6); // doigts crochus
        g.pop();
      }
      g.pop();
    }
  }

  modeleRampant(g, pas) {
    this.couleur3D(g, 160, 130, 150);
    g.push();
    g.translate(0, -5, 0);
    g.box(16, 6, 9);
    g.pop();
    g.push();
    g.translate(9, -7, 0);
    this.couleur3D(g, 180, 150, 165);
    g.sphere(4.5, 6, 4);
    g.pop();
    this.yeux3D(g, 12.5, -8, 1.6, 0.9);
    // quatre pattes
    this.couleur3D(g, 140, 110, 130);
    for (let i of [-1, 1]) {
      for (let k of [-1, 1]) {
        g.push();
        g.translate(i * 5 + k * pas * 2 * i, -3, k * 7);
        g.box(3, 3, 6);
        g.pop();
      }
    }
  }

  // LA BRUTE : un colosse recousu. Épaules énormes, petite tête
  // enfoncée, ventre, bras qui traînent jusqu'au sol, poings serrés,
  // chaînes et coutures. Pendant la charge, elle se penche en avant.
  modeleBrute(g, pas) {
    let charge = this.etatCharge === "charge" ? 1 : this.etatCharge === "prepare" ? 0.5 : 0;
    // jambes épaisses
    for (let k of [-1, 1]) {
      let phase = pas * k;
      g.push();
      g.translate(0, -18, k * 6);
      g.rotateZ(phase * 0.4);
      this.couleur3D(g, 40, 36, 32);
      g.translate(0, 5, 0);
      g.box(7, 10, 7);
      g.translate(0, 5, 0);
      g.rotateZ(-max(0, -phase) * 0.5);
      g.translate(0, 4, 0);
      this.couleur3D(g, 62, 72, 56);
      g.box(6, 8, 6);
      g.translate(1.5, 4.5, 0);
      this.couleur3D(g, 30, 26, 22);
      g.box(9, 2.5, 6.5);
      g.pop();
    }
    g.push();
    g.rotateZ(-0.25 - 0.45 * charge); // se penche pour charger
    // ventre + torse massif
    g.translate(0, -27, 0);
    this.couleur3D(g, 74, 84, 64);
    g.ellipsoid(8, 9, 10, 8, 6);
    g.translate(1, -9, 0);
    g.ellipsoid(8, 7, 13, 8, 6); // épaules
    // coutures + chaîne en bandoulière
    this.couleur3D(g, 25, 20, 18);
    for (let k = -2; k <= 2; k++) {
      g.push();
      g.translate(7.8, 2 + k * 2, k * 2.5);
      g.box(0.6, 0.6, 3);
      g.pop();
    }
    this.couleur3D(g, 110, 110, 115);
    g.push();
    g.rotateX(0.7);
    g.translate(6, 3, 0);
    g.box(1.2, 1.2, 22);
    g.pop();
    // petite tête enfoncée, crâne cabossé
    g.push();
    g.translate(5, -7, 0);
    this.couleur3D(g, 92, 100, 80);
    g.ellipsoid(4, 4, 4, 7, 5);
    this.couleur3D(g, 60, 66, 52);
    g.translate(2.5, 2.5, 0);
    g.box(3, 2.5, 5); // mâchoire carrée
    g.pop();
    this.yeux3D(g, 9.2, -8, 1.6, 0.8);
    // bras énormes qui pendent jusqu'au sol, poings
    for (let k of [-1, 1]) {
      g.push();
      g.translate(1, -1, k * 13);
      g.rotateZ(-0.2 + k * pas * 0.25 - 0.9 * charge);
      this.couleur3D(g, 66, 76, 58);
      g.translate(0, 7, 0);
      g.box(6.5, 14, 6.5);
      g.translate(0, 7, 0);
      g.rotateZ(-0.3);
      g.translate(0, 6, 0);
      g.box(5.5, 12, 5.5);
      g.translate(0, 7, 0);
      this.couleur3D(g, 82, 90, 70);
      g.sphere(4.2, 6, 5); // poing
      g.pop();
    }
    g.pop();
  }

  modeleCracheur(g, pas) {
    this.couleur3D(g, 90, 60, 100);
    for (let k of [-1, 1]) {
      g.push();
      g.translate(k * pas * 3, -6, k * 3);
      g.box(3, 12, 3);
      g.pop();
    }
    let gonfle = 1 + 0.12 * sin(frameCount * 0.15 + this.phase);
    g.push();
    g.translate(0, -20, 0);
    g.scale(gonfle);
    this.couleur3D(g, 130, 80, 150);
    g.sphere(9, 8, 6);
    g.pop();
    g.push();
    g.translate(3, -32, 0);
    this.couleur3D(g, 150, 110, 160);
    g.sphere(5, 6, 5);
    g.emissiveMaterial(160, 60, 220);
    g.fill(200, 120, 255);
    g.translate(4.5, 1, 0);
    g.sphere(2, 5, 4); // bouche
    g.pop();
    this.yeux3D(g, 7, -34, 1.8, 0.9);
  }
}
