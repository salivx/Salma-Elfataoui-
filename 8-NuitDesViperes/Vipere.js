// =====================================================================
//  vipere.js — class Vipere extends Vehicle
//  Les "véhicules" du projet b) : des vipères noires qui rampent dans
//  la cour du manoir hanté et suivent la lanterne (la souris).
//
//  Toute la logique de mouvement est dans applyBehaviors(...) :
//    - "normal" : arrive vers la lanterne + avoid + separate
//    - "snake"  : la 1re suit la lanterne, chaque vipère suit la
//                 précédente (arrive avec distance d) + avoid
//    - "leader" : la 1re (la Reine) suit la lanterne, les autres
//                 appliquent l'algorithme "leader following" (transparent 47)
//    - "attaque": les vipères s'arrêtent et crachent du venin (missiles)
//  Dans tous les modes : avoid (obstacles), boundaries (rester dans la
//  cour), flee (fuir les menaces proches, ex. nuée de chauves-souris)
//  et la force du vent (météo).
// =====================================================================
class Vipere extends Vehicle {
  // paramètres du leader following (transparent 47)
  static LEADER_BEHIND_DIST = 70; // distance du point "behind" derrière le leader
  static LEADER_SIGHT_RADIUS = 60; // rayon de la zone "devant le leader"

  constructor(x, y, estReine = false) {
    super(x, y);
    this.vel = p5.Vector.random2D().mult(2);
    this.maxSpeed = random(4, 5.5);
    this.maxForce = random(0.2, 0.3);
    this.r = 10;
    this.largeurZoneEvitementDevantVaisseau = this.r;
    this.estReine = false;
    if (estReine) this.devenirReine();

    // poids des comportements (somme pondérée, cf. ARCHITECTURE.md §4)
    this.poidsSuivi = 1;
    this.poidsAvoid = 3; // l'évitement est prioritaire
    this.poidsSeparation = 1.5;
    this.poidsFuiteLeader = 2;
    this.poidsBords = 3;
    this.poidsFuiteMenace = 2.5;
    this.poidsVent = 0.6;

    // dernière direction connue (utile quand le leader est presque arrêté)
    this.direction = this.vel.copy().normalize();

    // tir de venin : délai aléatoire entre deux crachats
    this.cooldown = floor(random(20, 60));

    // points de vie (la Reine en a plus dans certains niveaux)
    this.pv = 1;
    this.invulnerable = 0; // frames d'invulnérabilité après un coup
    this.mort = false;

    // déphasage de l'ondulation du corps (purement graphique)
    this.phase = random(TWO_PI);

    // essaim (espèce) : couleurs et pouvoirs ; noires par défaut
    this.espece = Espece.LISTE[0];
    this.peutSeDiviser = false;
  }

  // applique l'espèce choisie dans le menu (essaims déblocables)
  appliquerEspece(espece) {
    this.espece = espece;
    this.r *= espece.taille;
    this.maxSpeed *= espece.vitesse;
    this.largeurZoneEvitementDevantVaisseau = this.r;
    // les vipères spectrales traversent les obstacles : pas d'avoid
    if (espece.fantome) this.poidsAvoid = 0;
    this.peutSeDiviser = espece.division;
  }

  // crée les crachats d'un tir (salve en éventail pour la Reine Géante)
  creerMissiles(cible) {
    let missiles = [];
    let e = this.espece;
    for (let k = 0; k < e.salve; k++) {
      let ecart = e.salve > 1 ? map(k, 0, e.salve - 1, -0.9, 0.9) : random(-PI / 2, PI / 2);
      let directionTir = p5.Vector.sub(cible.pos, this.pos).rotate(ecart);
      let m = new Missile(this.pos.x, this.pos.y, directionTir, cible);
      m.degats = 1 + e.degats;
      m.brulure = e.brulure;
      m.poison = e.poison;
      m.fantome = e.fantome;
      missiles.push(m);
    }
    return missiles;
  }

  // la Reine : plus grosse, plus rapide, couronnée
  devenirReine() {
    this.estReine = true;
    this.maxSpeed = 5;
    this.maxForce = 0.25;
    this.r = 14;
    this.largeurZoneEvitementDevantVaisseau = this.r;
  }

  // -------------------------------------------------------------------
  //  Sélection d'action + mélange des forces
  // -------------------------------------------------------------------
  // index    : position de la vipère dans le tableau
  // viperes  : toutes les vipères (pour snake, leader, separate)
  // lanterne : position de la souris (p5.Vector)
  // obstacles: tableau d'Obstacle
  // limiteHaut: ordonnée du pied de la façade (la cour est en dessous)
  // menaces  : éléments à fuir s'ils sont proches (ex. chauves-souris)
  // vent     : force du vent (p5.Vector) ou null
  applyBehaviors(mode, index, viperes, lanterne, obstacles, limiteHaut, menaces = [], vent = null) {
    let forceSuivi;

    switch (mode) {
      case "snake":
        if (index === 0) {
          forceSuivi = this.arrive(lanterne);
        } else {
          // chaque vipère suit la précédente et s'arrête à 22 px d'elle
          forceSuivi = this.arrive(viperes[index - 1].pos, 22);
        }
        break;

      case "leader":
        if (index === 0) {
          forceSuivi = this.arrive(lanterne);
        } else {
          forceSuivi = this.followLeader(viperes[0], viperes);
        }
        break;

      // commande E : toute la nuée poursuit la cible désignée (pursue)
      case "charge":
        forceSuivi = this.cibleCharge && !this.cibleCharge.estMort()
          ? this.pursue(this.cibleCharge)
          : this.arrive(lanterne);
        break;

      // commande R : chaque vipère rejoint SON point sur un cercle qui
      // tourne autour de la Sorcière (arrive) -> un anneau en orbite
      case "bouclier":
      case "garde": // rôle GARDES : même anneau, en permanence
        forceSuivi = this.arrive(this.pointOrbite || lanterne);
        break;

      // RÔLE ÉCLAIREURS (3D) : elles partent fouiller le noir. wander
      // (chacune sa route) + une "laisse" : trop loin de la Sorcière,
      // elles reviennent (arrive). La séparation (large) les disperse.
      case "eclaireur": {
        let laisse = p5.Vector.dist(this.pos, lanterne);
        forceSuivi = this.wander().mult(1.6);
        if (laisse > 380) forceSuivi.add(this.arrive(lanterne).mult(map(laisse, 380, 560, 0.5, 3, true)));
        break;
      }

      // RÔLE CHASSEURS (3D) : chacune poursuit (pursue) le mort repéré
      // qu'on lui a désigné ; sinon elle revient près de la Sorcière
      case "chasseur":
        forceSuivi = this.cibleChasse && !this.cibleChasse.estMort()
          ? this.pursue(this.cibleChasse)
          : this.arrive(lanterne);
        break;

      // sort SERPENT GÉANT : la tête poursuit la cible, les autres
      // suivent en chaîne (snake) -> un serpent géant qui charge
      case "serpent":
        if (index === 0) {
          forceSuivi = this.cibleCharge && !this.cibleCharge.estMort() ? this.pursue(this.cibleCharge) : this.arrive(lanterne);
        } else {
          forceSuivi = this.arrive(viperes[index - 1].pos, 18);
        }
        break;

      case "attaque":
        // on s'arrête : arrive() vers sa propre position donne une
        // vitesse désirée nulle, donc force = -vitesse (freinage)
        forceSuivi = this.arrive(this.pos);
        break;

      default: // "normal"
        forceSuivi = this.arrive(lanterne);
        break;
    }

    forceSuivi.mult(this.poidsSuivi);
    this.applyForce(forceSuivi);

    // dans tous les modes on évite les obstacles
    let forceAvoid = this.avoid(obstacles);
    forceAvoid.mult(this.poidsAvoid);
    this.applyForce(forceAvoid);

    // les vipères restent dans la cour : elles ne grimpent pas sur la
    // façade du manoir (comportement boundaries / containment du cours)
    // (ZONE : la zone de jeu, la cour à l'écran ou le monde 3D)
    let forceBords = this.boundaries(ZONE.x0, ZONE.y0, ZONE.x1 - ZONE.x0, ZONE.y1 - ZONE.y0, 20);
    forceBords.mult(this.poidsBords);
    this.applyForce(forceBords);

    // séparation en mode normal et attaque (en mode leader, elle est
    // déjà dans followLeader ; en mode snake, elle casserait la chaîne)
    if (mode === "normal" || mode === "attaque" || mode === "charge" || mode === "eclaireur" || mode === "chasseur") {
      // les éclaireuses s'écartent beaucoup plus : elles couvrent le terrain
      let forceSeparation = this.separate(viperes, mode === "eclaireur" ? 90 : this.r * 3);
      forceSeparation.mult(this.poidsSeparation);
      this.applyForce(forceSeparation);
    }

    // fuite des menaces proches (flee du cours, dans un rayon de 90 px)
    for (let m of menaces) {
      if (p5.Vector.dist(this.pos, m.pos) < 90) {
        let fuite = this.flee(m.pos);
        fuite.mult(this.poidsFuiteMenace);
        this.applyForce(fuite);
      }
    }

    // le vent pousse les vipères (sauf quand elles sont ancrées pour cracher)
    if (vent !== null && mode !== "attaque") {
      this.applyForce(p5.Vector.mult(vent, this.poidsVent));
    }
  }

  // -------------------------------------------------------------------
  //  LEADER FOLLOWING (transparent 47)
  // -------------------------------------------------------------------
  // 1. on calcule le point "behind", à LEADER_BEHIND_DIST derrière le
  //    leader (opposé à sa vitesse), et le point "ahead" devant lui ;
  // 2. si la vipère est dans la zone devant le leader (près du point
  //    ahead ou du leader lui-même), elle s'écarte : flee(leader)
  //    -> c'est ce qui se passe quand le leader fait demi-tour ;
  // 3. sinon elle fait arrive vers le point behind ;
  // 4. dans tous les cas, separate entre suiveurs.
  followLeader(leader, viperes) {
    let tv = leader.direction.copy().mult(Vipere.LEADER_BEHIND_DIST);
    let ahead = p5.Vector.add(leader.pos, tv);
    let behind = p5.Vector.sub(leader.pos, tv);

    let force = createVector(0, 0);

    if (this.estDansLaVueDuLeader(leader, ahead)) {
      let fuite = this.flee(leader.pos);
      fuite.mult(this.poidsFuiteLeader);
      force.add(fuite);
    }

    force.add(this.arrive(behind, 0));

    let separation = this.separate(viperes, this.r * 3);
    separation.mult(this.poidsSeparation);
    force.add(separation);

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(255, 0, 0, 120);
      circle(ahead.x, ahead.y, Vipere.LEADER_SIGHT_RADIUS * 2);
      fill(0, 255, 255);
      noStroke();
      circle(behind.x, behind.y, 8);
      pop();
    }

    return force;
  }

  estDansLaVueDuLeader(leader, ahead) {
    return (
      p5.Vector.dist(ahead, this.pos) <= Vipere.LEADER_SIGHT_RADIUS ||
      p5.Vector.dist(leader.pos, this.pos) <= Vipere.LEADER_SIGHT_RADIUS
    );
  }

  // -------------------------------------------------------------------
  //  Tir de venin sur une cible (spectre, corbeau...)
  // -------------------------------------------------------------------
  // Retourne un tableau de Missile quand le délai est écoulé, sinon null.
  // Le missile part dans la direction de la cible, avec un angle
  // aléatoire : comme il a un comportement seek, il va s'incurver.
  tirer(cible) {
    this.cooldown--;
    if (this.cooldown > 0) return null;
    this.cooldown = floor(random(60, 120) * this.espece.cadence);
    return this.creerMissiles(cible);
  }

  // un ennemi touche la vipère ; retourne true si elle meurt
  blesser() {
    if (this.invulnerable > 0) return false;
    this.pv--;
    this.invulnerable = 60;
    if (this.pv <= 0) this.mort = true;
    return this.mort;
  }

  update() {
    super.update();
    if (this.invulnerable > 0) this.invulnerable--;
    // on mémorise la direction tant que la vipère bouge vraiment
    if (this.vel.mag() > 0.3) {
      this.direction = this.vel.copy().normalize();
    }
  }

  // -------------------------------------------------------------------
  //  Dessin : corps ondulant + tête + yeux rouges (la Reine a une couronne)
  // -------------------------------------------------------------------
  // echelleForcee : taille imposée (aperçu dans l'écran des essaims)
  show(echelleForcee = null) {
    // clignote quand elle vient d'être touchée
    if (this.invulnerable > 0 && frameCount % 8 < 4) return;

    let angle = this.direction.heading();
    // l'ondulation dépend de la vitesse : à l'arrêt la vipère est immobile
    let vitesse = this.vel.mag() / this.maxSpeed;
    let longueur = this.r * 4;

    push();
    translate(this.pos.x, this.pos.y);
    // perspective : les vipères au fond de la cour sont dessinées plus petites
    scale(echelleForcee !== null ? echelleForcee : echelleProfondeur(this.pos.y));
    rotate(angle);

    // --- corps : une suite de cercles de plus en plus petits vers l'arrière
    // couleurs de l'espèce
    let c = this.espece.couleurs;
    let corps = this.estReine ? c.reineCorps : c.corps;
    let tete = this.estReine ? c.reineTete : c.tete;
    let alpha = c.alpha || 255;

    // vipères de feu : halo de braise ; spectrales : halo pâle
    noStroke();
    if (this.espece.brulure) {
      fill(255, 120, 20, 50 + 30 * sin(frameCount * 0.3 + this.phase));
      circle(-longueur * 0.3, 0, this.r * 3.2);
    } else if (this.espece.fantome) {
      fill(170, 230, 255, 40);
      circle(-longueur * 0.3, 0, this.r * 3.4);
    }

    let nbSegments = 8;
    for (let i = nbSegments; i >= 1; i--) {
      let t = i / nbSegments;
      let x = -t * longueur;
      let y = sin(frameCount * 0.25 + this.phase - i * 0.9) * this.r * 0.5 * t * (0.3 + vitesse);
      let taille = this.r * 1.4 * (1 - t * 0.7);
      // les anneaux s'éclaircissent vers la queue
      fill(corps[0] + i * 3, corps[1] + i * 3, corps[2] + i * 2, alpha);
      circle(x, y, taille);
    }

    // --- tête (l'Hydre a une deuxième tête)
    stroke(0, alpha);
    strokeWeight(1);
    fill(tete[0], tete[1], tete[2], alpha);
    if (this.espece.division) {
      ellipse(-this.r * 0.2, -this.r * 0.9, this.r * 1.4, this.r * 1.05);
    }
    ellipse(this.r * 0.2, 0, this.r * 2, this.r * 1.5);

    // --- yeux luisants
    noStroke();
    let y = c.yeux;
    fill(y[0], y[1], y[2], 90);
    circle(this.r * 0.55, -this.r * 0.35, this.r * 0.9);
    circle(this.r * 0.55, this.r * 0.35, this.r * 0.9);
    fill(y[0], y[1], y[2]);
    circle(this.r * 0.55, -this.r * 0.35, this.r * 0.35);
    circle(this.r * 0.55, this.r * 0.35, this.r * 0.35);

    // --- langue fourchue qui sort de temps en temps
    if ((frameCount + floor(this.phase * 10)) % 60 < 12) {
      stroke(200, 0, 40);
      strokeWeight(1.5);
      let lx = this.r * 1.2;
      line(lx, 0, lx + this.r * 0.7, 0);
      line(lx + this.r * 0.7, 0, lx + this.r, -this.r * 0.25);
      line(lx + this.r * 0.7, 0, lx + this.r, this.r * 0.25);
    }

    // --- couronne de la Reine (le leader)
    if (this.estReine) {
      fill(220, 180, 40);
      stroke(80, 60, 0);
      strokeWeight(1);
      let c = this.r * 0.5;
      triangle(-c, -c, -c, c, -c * 2.2, -c * 1.2);
      triangle(-c, -c * 0.3, -c, c * 0.3, -c * 2.4, 0);
      triangle(-c, -c, -c, c, -c * 2.2, c * 1.2);
    }
    pop();

    this.drawVitesseDebug();
  }

  // -------------------------------------------------------------------
  //  Dessin 3D (mode L'Invasion 3D) : une file de sphères qui ondule
  //  sur le sol, une tête aplatie et deux yeux lumineux.
  // -------------------------------------------------------------------
  show3D(g) {
    if (this.invulnerable > 0 && frameCount % 8 < 4) return;
    let c = this.espece.couleurs;
    let corps = this.estReine ? c.reineCorps : c.corps;
    let tete = this.estReine ? c.reineTete : c.tete;
    let alpha = c.alpha || 255;
    let vitesse = this.vel.mag() / this.maxSpeed;
    let r = this.r * 0.55;
    let longueur = this.r * 4.5;

    g.push();
    g.translate(this.pos.x, 0, this.pos.y);
    g.rotateY(-this.direction.heading());
    g.noStroke();
    for (let i = 6; i >= 1; i--) {
      let t = i / 6;
      let z = sin(frameCount * 0.25 + this.phase - i * 0.9) * this.r * 0.5 * t * (0.3 + vitesse);
      let taille = r * (1.2 - t * 0.7);
      g.push();
      g.translate(-t * longueur, -taille, z);
      g.fill(corps[0] + i * 4, corps[1] + i * 4, corps[2] + i * 3, alpha);
      g.sphere(taille, 6, 4);
      g.pop();
    }
    // tête
    g.push();
    g.translate(r * 0.6, -r * 1.1, 0);
    g.scale(1.4, 0.8, 1);
    g.fill(tete[0], tete[1], tete[2], alpha);
    g.sphere(r * 1.1, 7, 5);
    g.pop();
    // yeux lumineux
    let y = c.yeux;
    g.emissiveMaterial(y[0], y[1], y[2]);
    g.fill(y[0], y[1], y[2]);
    for (let s of [-1, 1]) {
      g.push();
      g.translate(r * 1.4, -r * 1.5, s * r * 0.55);
      g.sphere(r * 0.3, 4, 3);
      g.pop();
    }
    // couronne de la Reine
    if (this.estReine) {
      g.emissiveMaterial(120, 90, 0);
      g.fill(230, 190, 50);
      g.push();
      g.translate(r * 0.3, -r * 2.2, 0);
      g.cylinder(r * 0.7, r * 0.6, 6, 1);
      g.pop();
    }
    g.pop();
  }
}
