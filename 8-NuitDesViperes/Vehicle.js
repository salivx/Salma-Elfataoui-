// =====================================================================
//  vehicle.js — classe de base Vehicle (modèle "Simple Vehicle Model"
//  de Craig Reynolds, GDC 1999), reprise du cours (3-Arrival) et
//  complétée avec : flee, avoid (évitement d'obstacles), separate.
//
//  Toutes les méthodes de comportement (seek, arrive, flee, pursue,
//  evade, wander, avoid, separate, boundaries) RETOURNENT une force
//  (p5.Vector limitée à maxForce) SANS l'appliquer : c'est la méthode
//  applyBehaviors() des sous-classes qui pondère et applique les forces.
// =====================================================================
class Vehicle {
  // mode debug global : touche "d" -> dessine vecteurs, zones, capteurs
  static debug = false;

  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.maxSpeed = 4;
    this.maxForce = 0.2;
    this.r = 16;

    // pour le comportement arrive
    this.rayonZoneDeFreinage = 100;

    // pour le comportement wander (cf. cours 4-Wander)
    this.distanceCercle = 150;
    this.wanderRadius = 50;
    this.wanderTheta = -Math.PI / 2;
    this.displaceRange = 0.3;

    // pour le comportement avoid (évitement d'obstacles)
    // longueur du vecteur "ahead" (le "capteur" devant le véhicule)
    this.distanceAhead = 60;
    // demi-largeur de la zone d'évitement devant le véhicule
    this.largeurZoneEvitementDevantVaisseau = this.r / 2;
  }

  // -------------------------------------------------------------------
  //  SEEK / ARRIVE (code du cours 3-Arrival)
  // -------------------------------------------------------------------
  // seek : vitesse désirée = vecteur vers la cible de norme maxSpeed
  // si arrival = true, on ralentit dans la zone de freinage.
  // d = distance à laquelle on veut s'arrêter derrière la cible
  // (utile pour le mode SNAKE : chaque anneau s'arrête à d pixels du précédent)
  seek(target, arrival = false, d = 0) {
    let valueDesiredSpeed = this.maxSpeed;

    if (arrival) {
      if (Vehicle.debug) {
        push();
        stroke(255, 255, 255, 120);
        noFill();
        circle(target.x, target.y, this.rayonZoneDeFreinage * 2);
        pop();
      }
      // distance entre le véhicule et la cible
      let distance = p5.Vector.dist(this.pos, target);
      // dans la zone de freinage, la vitesse désirée devient
      // proportionnelle à la distance (0 à d pixels, maxSpeed au bord)
      if (distance < this.rayonZoneDeFreinage) {
        valueDesiredSpeed = map(distance, d, this.rayonZoneDeFreinage, 0, this.maxSpeed);
        // si on est plus près que d, on ne "recule" pas
        valueDesiredSpeed = max(valueDesiredSpeed, 0);
      }
    }

    let desiredSpeed = p5.Vector.sub(target, this.pos);
    desiredSpeed.setMag(valueDesiredSpeed);

    // Force = vitesseDesiree - vitesseActuelle
    let force = p5.Vector.sub(desiredSpeed, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  arrive(target, d = 0) {
    return this.seek(target, true, d);
  }

  // flee : l'inverse de seek.
  // ATTENTION (transparent "Exercices" de flee) : l'article de Reynolds
  // dit qu'il faut inverser la VITESSE DÉSIRÉE, pas la force.
  //  - version naïve : seek(cible).mult(-1)  -> on inverse la force
  //    (desiree - vitesse), donc aussi la vitesse actuelle : faux ;
  //  - version correcte (ci-dessous) : la vitesse désirée part de la
  //    cible vers le véhicule, puis force = désirée - vitesse.
  flee(target) {
    let vitesseDesiree = p5.Vector.sub(this.pos, target);
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // -------------------------------------------------------------------
  //  PURSUE / EVADE (code du cours 2-PursueEvade)
  // -------------------------------------------------------------------
  // nombre de frames de prédiction de pursue / evade (réglable par curseur)
  static prediction = 10;

  // point où sera le véhicule dans "prediction" frames
  positionFuture(vehicle) {
    return p5.Vector.add(vehicle.pos, vehicle.vel.copy().mult(Vehicle.prediction));
  }

  pursue(vehicle) {
    let target = this.positionFuture(vehicle);
    if (Vehicle.debug) {
      push();
      fill(0, 255, 0);
      noStroke();
      circle(target.x, target.y, 10);
      pop();
    }
    return this.seek(target);
  }

  // evade : comme pour flee, on inverse la vitesse désirée (et pas la
  // force renvoyée par pursue) : on FUIT le point futur de la cible
  evade(vehicle) {
    let target = this.positionFuture(vehicle);
    if (Vehicle.debug) {
      push();
      fill(255, 80, 80);
      noStroke();
      circle(target.x, target.y, 8);
      pop();
    }
    return this.flee(target);
  }

  // -------------------------------------------------------------------
  //  WANDER (code du cours 4-Wander)
  // -------------------------------------------------------------------
  wander() {
    // centre du cercle, à distanceCercle devant le véhicule
    let pointDevant = this.vel.copy();
    pointDevant.setMag(this.distanceCercle);
    pointDevant.add(this.pos);

    // point sur le cercle, à l'angle wanderTheta (relatif au cap du véhicule)
    let theta = this.wanderTheta + this.vel.heading();
    let pointSurLeCercle = createVector(
      this.wanderRadius * cos(theta),
      this.wanderRadius * sin(theta)
    );
    pointSurLeCercle.add(pointDevant);

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(255, 120);
      circle(pointDevant.x, pointDevant.y, this.wanderRadius * 2);
      fill("green");
      noStroke();
      circle(pointSurLeCercle.x, pointSurLeCercle.y, 8);
      stroke("yellow");
      line(this.pos.x, this.pos.y, pointSurLeCercle.x, pointSurLeCercle.y);
      pop();
    }

    // petite perturbation aléatoire de l'angle à chaque frame
    this.wanderTheta += random(-this.displaceRange, this.displaceRange);

    // force = vecteur qui va du véhicule au point sur le cercle
    let force = p5.Vector.sub(pointSurLeCercle, this.pos);
    force.setMag(this.maxForce);
    return force;
  }

  // -------------------------------------------------------------------
  //  AVOID : évitement d'obstacles (algorithme vu en cours)
  // -------------------------------------------------------------------
  // On projette devant le véhicule deux points :
  //   - ahead  : au bout du vecteur vitesse, à distanceAhead pixels
  //   - ahead2 : à mi-chemin
  // On teste aussi la position du véhicule lui-même.
  // Pour chaque obstacle on prend la distance minimale entre son centre
  // et ces 3 points. L'obstacle "le plus menaçant" est celui pour lequel
  // cette distance, moins son rayon, est la plus petite.
  // S'il entre dans la zone d'évitement (rayon obstacle + largeur zone),
  // la vitesse désirée va du centre de l'obstacle vers le point le plus
  // proche : on est "poussé" latéralement hors de l'obstacle.
  // Contrairement à flee, rien ne se passe si l'obstacle est derrière
  // ou sur le côté (il n'intersecte pas la zone devant le véhicule).
  avoid(obstacles) {
    if (obstacles.length === 0) return createVector(0, 0);

    // longueur du capteur proportionnelle à la vitesse (plus on va vite,
    // plus on doit anticiper)
    let longueur = this.distanceAhead * (this.vel.mag() / this.maxSpeed);
    let ahead = this.vel.copy().setMag(longueur);
    let ahead2 = ahead.copy().mult(0.5);

    let pointAhead = p5.Vector.add(this.pos, ahead);
    let pointAhead2 = p5.Vector.add(this.pos, ahead2);
    let pointsTestes = [pointAhead, pointAhead2, this.pos];

    // recherche de l'obstacle le plus menaçant
    let obstacleMenacant = null;
    let pointLePlusProche = null;
    let margeMin = Infinity;

    for (let obstacle of obstacles) {
      for (let p of pointsTestes) {
        let marge = p5.Vector.dist(p, obstacle.pos) - obstacle.r;
        if (marge < margeMin) {
          margeMin = marge;
          obstacleMenacant = obstacle;
          pointLePlusProche = p;
        }
      }
    }

    if (Vehicle.debug) {
      push();
      stroke(255, 255, 0);
      strokeWeight(this.largeurZoneEvitementDevantVaisseau * 2);
      stroke(255, 255, 0, 40);
      line(this.pos.x, this.pos.y, pointAhead.x, pointAhead.y);
      strokeWeight(1);
      stroke(255, 255, 0);
      line(this.pos.x, this.pos.y, pointAhead.x, pointAhead.y);
      fill("red");
      noStroke();
      circle(pointAhead.x, pointAhead.y, 6);
      fill("orange");
      circle(pointAhead2.x, pointAhead2.y, 6);
      pop();
    }

    // collision possible ?
    if (margeMin < this.largeurZoneEvitementDevantVaisseau) {
      if (Vehicle.debug) {
        obstacleMenacant.couleurDebug = "red";
      }
      // vitesse désirée : du centre de l'obstacle vers le point menacé
      let vitesseDesiree = p5.Vector.sub(pointLePlusProche, obstacleMenacant.pos);
      vitesseDesiree.setMag(this.maxSpeed);
      let force = p5.Vector.sub(vitesseDesiree, this.vel);
      force.limit(this.maxForce);
      return force;
    }

    return createVector(0, 0);
  }

  // -------------------------------------------------------------------
  //  SEPARATE : chaque véhicule s'éloigne de ses voisins trop proches
  // -------------------------------------------------------------------
  // Somme des vecteurs d'éloignement pondérés par 1/distance, puis
  // moyenne -> vitesse désirée de norme maxSpeed.
  separate(autres, distanceSeparation) {
    let somme = createVector(0, 0);
    let nb = 0;
    for (let autre of autres) {
      if (autre === this) continue;
      let d = p5.Vector.dist(this.pos, autre.pos);
      if (d > 0 && d < distanceSeparation) {
        let eloignement = p5.Vector.sub(this.pos, autre.pos);
        eloignement.normalize();
        eloignement.div(d); // plus il est proche, plus on le fuit
        somme.add(eloignement);
        nb++;
      }
    }
    if (nb === 0) return createVector(0, 0);

    somme.div(nb);
    somme.setMag(this.maxSpeed);
    let force = p5.Vector.sub(somme, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // -------------------------------------------------------------------
  //  ALIGN et COHESION : comportements de voisinage (boids, cours n°7)
  // -------------------------------------------------------------------
  // align : la vitesse désirée est la vitesse MOYENNE des voisins
  align(autres, rayon) {
    let somme = createVector(0, 0);
    let nb = 0;
    for (let autre of autres) {
      if (autre === this) continue;
      if (p5.Vector.dist(this.pos, autre.pos) < rayon) {
        somme.add(autre.vel);
        nb++;
      }
    }
    if (nb === 0) return createVector(0, 0);
    somme.div(nb);
    somme.setMag(this.maxSpeed);
    let force = p5.Vector.sub(somme, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // cohesion : seek vers la position MOYENNE des voisins
  cohesion(autres, rayon) {
    let somme = createVector(0, 0);
    let nb = 0;
    for (let autre of autres) {
      if (autre === this) continue;
      if (p5.Vector.dist(this.pos, autre.pos) < rayon) {
        somme.add(autre.pos);
        nb++;
      }
    }
    if (nb === 0) return createVector(0, 0);
    somme.div(nb);
    return this.seek(somme);
  }

  // -------------------------------------------------------------------
  //  PATH FOLLOWING : suivre un chemin (cours n°5, algorithme de
  //  Reynolds, comme dans l'exemple 5-3 du cours)
  // -------------------------------------------------------------------
  // 1. on prédit la position du véhicule 25 frames plus tard ;
  // 2. pour chaque segment [a, b] du chemin, on projette ce point sur
  //    le segment (PROJECTION SCALAIRE, voir projectionScalaire) ;
  // 3. on garde la projection la plus proche (le "point normal") ;
  // 4. la cible est un peu plus loin que ce point, sur le segment ;
  // 5. si le point prédit sort du chemin (distance > rayon), on fait
  //    seek vers la cible ; sinon force nulle, on continue tout droit.
  follow(chemin) {
    let predit = this.vel.copy().setMag(25);
    let positionPredite = p5.Vector.add(this.pos, predit);

    let normal = null;
    let cible = null;
    let record = Infinity;
    let pts = chemin.points;
    for (let i = 0; i < pts.length; i++) {
      let a = pts[i];
      let b = pts[(i + 1) % pts.length]; // le chemin boucle
      let pointNormal = Vehicle.projectionScalaire(positionPredite, a, b);
      let dir = p5.Vector.sub(b, a);
      // projection en dehors du segment : on prend le bout b et le
      // segment suivant
      if (pointNormal.x < min(a.x, b.x) - 0.01 || pointNormal.x > max(a.x, b.x) + 0.01 ||
          pointNormal.y < min(a.y, b.y) - 0.01 || pointNormal.y > max(a.y, b.y) + 0.01) {
        pointNormal = b.copy();
        let a2 = pts[(i + 1) % pts.length];
        let b2 = pts[(i + 2) % pts.length];
        dir = p5.Vector.sub(b2, a2);
      }
      let d = p5.Vector.dist(positionPredite, pointNormal);
      if (d < record) {
        record = d;
        normal = pointNormal;
        // on vise 25 px plus loin que le point normal, sur le segment
        cible = p5.Vector.add(normal, dir.setMag(25));
      }
    }

    if (Vehicle.debug) {
      push();
      stroke(255);
      line(this.pos.x, this.pos.y, positionPredite.x, positionPredite.y);
      noStroke();
      fill(255);
      circle(normal.x, normal.y, 5);
      fill(record > chemin.rayon ? color(255, 0, 0) : color(0, 255, 0));
      circle(cible.x, cible.y, 8);
      pop();
    }

    if (record > chemin.rayon) return this.seek(cible);
    return createVector(0, 0);
  }

  // PROJECTION SCALAIRE (cours, exemple 5-1) : projeté orthogonal du
  // point p sur la droite (a, b). ap · ab_unitaire = longueur de la
  // projection ; on la reporte depuis a dans la direction de ab.
  static projectionScalaire(p, a, b) {
    let ap = p5.Vector.sub(p, a);
    let ab = p5.Vector.sub(b, a).normalize();
    ab.mult(ap.dot(ab));
    return p5.Vector.add(a, ab);
  }

  // -------------------------------------------------------------------
  //  BOUNDARIES : rester dans un rectangle (code du cours, corrigé :
  //  on renvoie bien la FORCE et non la vitesse désirée)
  // -------------------------------------------------------------------
  boundaries(bx, by, bw, bh, d) {
    let vitesseDesiree = null;

    if (this.pos.x < bx + d) {
      vitesseDesiree = createVector(this.maxSpeed, this.vel.y);
    } else if (this.pos.x > bx + bw - d) {
      vitesseDesiree = createVector(-this.maxSpeed, this.vel.y);
    }
    if (this.pos.y < by + d) {
      vitesseDesiree = createVector(this.vel.x, this.maxSpeed);
    } else if (this.pos.y > by + bh - d) {
      vitesseDesiree = createVector(this.vel.x, -this.maxSpeed);
    }

    if (vitesseDesiree !== null) {
      vitesseDesiree.setMag(this.maxSpeed);
      let force = p5.Vector.sub(vitesseDesiree, this.vel);
      force.limit(this.maxForce);
      return force;
    }
    return createVector(0, 0);
  }

  // -------------------------------------------------------------------
  //  Physique (intégration d'Euler)
  // -------------------------------------------------------------------
  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
  }

  // passage d'un bord de l'écran à l'autre
  edges() {
    if (this.pos.x > width + this.r) this.pos.x = -this.r;
    else if (this.pos.x < -this.r) this.pos.x = width + this.r;
    if (this.pos.y > height + this.r) this.pos.y = -this.r;
    else if (this.pos.y < -this.r) this.pos.y = height + this.r;
  }

  // dessin par défaut : un triangle orienté selon la vitesse
  show() {
    push();
    stroke(0);
    strokeWeight(2);
    fill(255);
    translate(this.pos.x, this.pos.y);
    if (this.vel.mag() > 0.2) rotate(this.vel.heading());
    triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
    pop();
  }

  // dessin du vecteur vitesse en mode debug
  drawVitesseDebug() {
    if (!Vehicle.debug) return;
    push();
    stroke(0, 200, 255);
    strokeWeight(2);
    let v = this.vel.copy().mult(10);
    line(this.pos.x, this.pos.y, this.pos.x + v.x, this.pos.y + v.y);
    pop();
  }
}
