// =====================================================================
//  partieInvasion.js — class PartieInvasion extends Partie
//  Le mode principal "L'Invasion" (inspiré des jeux "survivors") :
//    - des hordes de morts-vivants (Goule) sortent des tombes, de la
//      porte du manoir et des bords de la cour ;
//    - les vipères CRACHENT TOUTES SEULES sur l'ennemi le plus proche :
//      le joueur ne vise pas, il DIRIGE L'ESSAIM avec la lanterne ;
//    - chaque mort lâche une âme (Ame) : on gagne de l'expérience, et à
//      chaque niveau on choisit 1 pouvoir parmi 3 (Amelioration) ;
//    - la horde grossit et se renforce ; le Spectre arrive à 5:00 ;
//    - il faut tenir jusqu'à l'AUBE (8:00).
//  Les modes du sujet ont un effet tactique :
//    n : normal (équilibré)   s : snake (+30 % de vitesse, pour fuir)
//    l : leader (+33 % de cadence de tir : formation disciplinée)
//
//  On réutilise toute la Partie (météo, événements, corbeaux, boss,
//  fin...) et on redéfinit seulement ce qui change.
// =====================================================================
class PartieInvasion extends Partie {
  static DUREE_AUBE = 8 * 60 * 60; // 8 minutes en frames
  static MAX_HORDE = 260;

  constructor(niveau, sons, espece) {
    super(niveau, sons, espece);
    PartieInvasion.MAX_HORDE = 260;
    // réglages de difficulté (en 3D : choisis dans le Grimoire)
    this.diff = { vitesseMorts: 1, apparition: 1, croissancePV: 0.3, vague: 1, degatsFlamme: 1, regenFlamme: 90 };
    this.horde = [];
    this.orbes = []; // les âmes à ramasser (Ame)
    this.cranes = [];
    this.ondes = [];
    this.grille = new GrilleSpatiale(60); // toutes les cibles
    this.grilleHorde = new GrilleSpatiale(60); // goules seules (separate)

    // progression du joueur
    this.niveauJoueur = 1;
    this.xp = 0;
    this.xpSuivant = 6;
    this.ameliorations = {};
    this.choix = null; // les 3 pouvoirs proposés (le jeu est en pause)
    this.choixEnAttente = 0;

    // LA FLAMME : ce que les morts veulent éteindre. Certaines goules
    // (les "chasseurs de flamme", yeux orange) foncent sur la lanterne.
    this.flamme = 100;
    this.chronoFlamme = 0; // pour l'alerte "la flamme faiblit"

    // statistiques
    this.kills = 0;
    this.serie = 0; // série de morts rapprochées
    this.chronoSerie = 0;

    // le "directeur" qui fait apparaître la horde
    this.prochaineHorde = 60 * 60;
    this.bossFait = false;
    this.prochainCri = floor(random(80, 130) * 60);
    this.cri = 0; // > 0 pendant un jump scare
    this.delaiOnde = 0;
    this.force = 1; // PV des goules (augmente avec le temps)

    // chaque vipère a 3 PV (30 pour la Reine Géante) et en regagne 1
    // toutes les 15 s
    this.pvMaxBase = this.espece.pvFixe > 0 ? this.espece.pvFixe * 3 : 3 + this.espece.pvBonus;
    for (let v of this.viperes) v.pv = this.pvMaxBase;
  }

  niv(id) {
    return this.ameliorations[id] || 0;
  }

  ratioFlamme() {
    return this.flamme / 100;
  }

  pvMaxVipere() {
    return this.pvMaxBase + this.niv("ecailles") * (this.espece.pvFixe > 0 ? 3 : 1);
  }

  // ===================================================================
  //  LOGIQUE
  // ===================================================================
  mettreAJour() {
    // pause pendant le choix d'un pouvoir
    if ((this.choix !== null && !this.choixSansPause) || this.termine) return;
    super.mettreAJour();
    if (this.frames % 60 === 0) this.score += 2 * this.multiplicateur; // survie
    // la flamme se ravive doucement (+1 toutes les 1,5 s)
    if (this.frames % this.diff.regenFlamme === 0) this.flamme = min(100, this.flamme + 1);
    if (this.chronoFlamme > 0) this.chronoFlamme--;
    // régénération : +1 PV toutes les 15 s
    if (this.frames % 900 === 0) {
      for (let v of this.viperes) v.pv = min(this.pvMaxVipere(), v.pv + 1);
    }
  }

  // -------------------------------------------------------------------
  //  Le directeur : qui apparaît, où et quand
  // -------------------------------------------------------------------
  apparitions() {
    super.apparitions(); // corbeaux, mains (réglés dans le niveau)
    let secondes = this.frames / 60;
    let minutes = secondes / 60;
    this.force = 1 + minutes * this.diff.croissancePV;

    // flux continu, de plus en plus dense
    let parSeconde = (0.8 + minutes * 1.0) * this.diff.apparition;
    if (this.horde.length < PartieInvasion.MAX_HORDE && random() < parSeconde / 60) {
      this.ajouterGoule(this.choisirType(secondes));
    }

    // une grosse vague toutes les 50 s
    if (this.frames >= this.prochaineHorde) {
      this.lancerHorde(floor((15 + minutes * 9) * this.diff.vague));
      this.prochaineHorde += 50 * 60;
    }

    // le Spectre à 5:00
    if (!this.bossFait && secondes >= 300) {
      this.bossFait = true;
      this.invoquerBoss();
    }

    // jump scare
    if (this.frames >= this.prochainCri) {
      this.cri = 100;
      this.prochainCri = this.frames + floor(random(110, 170) * 60);
    }
    this.mettreAJourCri();
  }

  choisirType(secondes) {
    let r = random();
    if (secondes > 150 && r < 0.05 + secondes / 6000) return "brute";
    if (secondes > 90 && r < 0.25) return "cracheur";
    if (secondes > 40 && r < 0.45) return "rampant";
    return "goule";
  }

  // une goule apparaît : bords de la cour, porte du manoir ou tombe
  ajouterGoule(type, x = null, y = null) {
    let sortDeTerre = false;
    if (x === null) {
      let r = random();
      let tombes = this.obstacles.filter((o) => o.type === "tombe" || o.type === "croix");
      let tombe = tombes.length > 0 ? random(tombes) : null;
      if (r < 0.3 && tombe && dist(tombe.pos.x, tombe.pos.y, this.lanterne.x, this.lanterne.y) > 220) {
        // elle sort de terre devant une tombe
        x = tombe.pos.x + random(-15, 15);
        y = tombe.pos.y + tombe.r * 0.9;
        sortDeTerre = true;
      } else if (r < 0.45) {
        // elle sort par la porte du manoir
        let porte = this.positionPorte();
        x = porte.x;
        y = porte.y;
      } else {
        // elle arrive par un bord
        let bord = floor(random(3));
        if (bord === 0) { x = ZONE.x0 - 25; y = random(ZONE.y0 + 20, ZONE.y1 - 20); }
        else if (bord === 1) { x = ZONE.x1 + 25; y = random(ZONE.y0 + 20, ZONE.y1 - 20); }
        else { x = random(ZONE.x0, ZONE.x1); y = ZONE.y1 + 25; }
      }
    }
    let g = new Goule(x, y, type, this.force, sortDeTerre);
    g.vitesseBase *= this.diff.vitesseMorts;
    g.maxSpeed = g.vitesseBase;
    g.colere = this.colere;
    // 1 goule sur 4 (sauf les brutes) chasse la flamme plutôt que les vipères
    g.chasseFlamme = type !== "brute" && random() < 0.25;
    this.horde.push(g);
    return g;
  }

  // la porte du manoir (ou de la chapelle), à l'écran
  positionPorte() {
    let porte = decor.versEcran(0, 0, Decor3D.FACADE_Z + 10);
    return createVector(porte.x + random(-30, 30), limiteHaut + 5);
  }

  // grosse vague qui arrive d'un seul côté
  lancerHorde(n) {
    let cote = floor(random(3));
    for (let i = 0; i < n && this.horde.length < PartieInvasion.MAX_HORDE; i++) {
      let x, y;
      if (cote === 0) { x = random(ZONE.x0 - 120, ZONE.x0 - 20); y = random(ZONE.y0 + 20, ZONE.y1 - 20); }
      else if (cote === 1) { x = random(ZONE.x1 + 20, ZONE.x1 + 120); y = random(ZONE.y0 + 20, ZONE.y1 - 20); }
      else { x = random(ZONE.x0, ZONE.x1); y = random(ZONE.y1 + 20, ZONE.y1 + 120); }
      this.ajouterGoule(random() < 0.3 ? "rampant" : "goule", x, y);
    }
    let noms = ["de l'ouest", "de l'est", "du sud"];
    this.annoncer("LA HORDE ARRIVE", "Des dizaines de morts surgissent " + noms[cote] + " !", "#ff4040", 150);
    this.sons.horde();
    this.secousse = 8;
  }

  // jump scare : noir complet, visage, cri, et ils sortent de terre autour de vous
  mettreAJourCri() {
    if (this.cri <= 0) return;
    this.cri--;
    if (this.cri === 99) this.cibleObscurite = 1;
    if (this.cri === 55) {
      this.sons.cri();
      this.secousse = 20;
      for (let i = 0; i < 10; i++) {
        let a = (TWO_PI * i) / 10;
        let x = constrain(this.lanterne.x + cos(a) * 230, ZONE.x0 + 20, ZONE.x1 - 20);
        let y = constrain(this.lanterne.y + sin(a) * 160, ZONE.y0 + 20, ZONE.y1 - 20);
        let g = this.ajouterGoule("goule", x, y);
        g.emergence = 60;
      }
    }
    if (this.cri === 1) this.cibleObscurite = 0;
  }

  // -------------------------------------------------------------------
  //  Vipères : déplacement + tir automatique
  // -------------------------------------------------------------------
  // (redéfini en 3D : commandes de l'essaim E / R)
  preparerCommandes() {}

  mettreAJourViperesEtTirs() {
    // une commande en cours (charge, bouclier) remplace le mode
    this.modeEffectif = this.modeCommande || this.mode;
    this.crache = false;
    let tousObstacles = this.obstaclesActifs();

    // toutes les cibles possibles dans la grille
    let cibles = this.horde.concat(this.ennemis);
    this.grille.remplir(cibles);
    this.preparerCommandes();

    let vitesse = 1 + 0.12 * this.niv("vitesse") + (this.mode === "snake" ? 0.3 : 0);
    let delaiTir = 55 * pow(0.82, this.niv("cadence")) * (this.mode === "leader" ? 0.75 : 1) * this.espece.cadence;
    let portee = 250 * (1 + 0.2 * this.niv("portee"));

    for (let i = 0; i < this.viperes.length; i++) {
      let v = this.viperes[i];
      if (v.vitesseBase === undefined) v.vitesseBase = v.maxSpeed;
      v.maxSpeed = v.vitesseBase * vitesse;
      v.applyBehaviors(this.modeEffectif, i, this.viperes, this.lanterne, tousObstacles,
        limiteHaut, this.nuee, this.meteo.vent);
      v.update();

      // tir automatique sur l'ennemi le plus proche à portée
      v.cooldown--;
      if (v.cooldown <= 0) {
        let cible = this.grille.plusProche(v.pos, portee);
        if (cible !== null && this.missiles.length < (this.monde3D ? 180 : 300)) {
          // les crachats de l'espèce (salve de 5 pour la Reine Géante)
          for (let m of v.creerMissiles(cible)) {
            m.vel.setMag(6);
            m.maxSpeed = 8;
            m.degats += this.niv("degats");
            m.perce = this.niv("perce");
            m.dejaTouche = new Set();
            this.missiles.push(m);
          }
          if (random() < 0.1) this.sons.crachat();
          v.cooldown = delaiTir * random(0.85, 1.15);
        } else {
          v.cooldown = 10;
        }
      }
    }

    // crachats : on change de cible si la leur est morte
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      let m = this.missiles[i];
      if (m.cible.estMort()) {
        let autre = this.grille.plusProche(m.pos, 300);
        if (autre !== null) m.cible = autre;
      }
      m.applyBehaviors(tousObstacles, this.meteo.vent);
      if (!m.mort) m.update();
      if (m.mort || m.heurteObstacle(tousObstacles)) {
        this.missiles.splice(i, 1);
        continue;
      }
      // collision avec n'importe quel ennemi proche (pas seulement la cible)
      for (let e of this.grille.voisins(m.pos, 40)) {
        if (e.estMort() || m.dejaTouche.has(e)) continue;
        if (p5.Vector.dist(m.pos, e.pos) > e.r + m.r + 2) continue;
        m.dejaTouche.add(e);
        this.frapper(e, m.degats, m.vel);
        this.appliquerVenin(e, m);
        this.effetsImpact(e);
        if (m.perce > 0) m.perce--;
        else {
          m.mort = true;
          break;
        }
      }
      if (m.mort) this.missiles.splice(i, 1);
    }
  }

  // dégâts sur un ennemi (goule, corbeau ou spectre) + éclats
  frapper(e, degats, direction = null) {
    e.touche(degats, direction);
    if (e instanceof Ennemi && !this.libre) this.score += 2 * this.multiplicateur;
    for (let k = 0; k < 3; k++) {
      this.particules.push(new Particule(e.pos.x, e.pos.y - 6, "#a8ff60", "eclat", { vitesse: random(1, 4) }));
    }
  }

  // pouvoirs déclenchés par un impact : explosion et foudre
  effetsImpact(e) {
    let nExplo = this.niv("explosion");
    if (nExplo > 0) {
      let rayon = 35 + 12 * nExplo;
      for (let autre of this.grille.voisins(e.pos, rayon)) {
        if (autre !== e && !autre.estMort() && p5.Vector.dist(autre.pos, e.pos) < rayon) {
          autre.touche(1 + floor(nExplo / 2), p5.Vector.sub(autre.pos, e.pos));
        }
      }
      for (let k = 0; k < 8; k++) {
        this.particules.push(new Particule(e.pos.x, e.pos.y, random(["#ffb040", "#ff7020", "#ffe080"]), "eclat",
          { vitesse: random(2, 6), taille: random(3, 6) }));
      }
    }
    let nFoudre = this.niv("foudre");
    if (nFoudre > 0 && random() < 0.25) {
      let precedent = e;
      let touches = new Set([e]);
      for (let k = 0; k < nFoudre + 2; k++) {
        let suivant = null;
        let dMin = 150;
        for (let autre of this.grille.voisins(precedent.pos, 150)) {
          if (touches.has(autre) || autre.estMort()) continue;
          let d = p5.Vector.dist(autre.pos, precedent.pos);
          if (d < dMin) {
            dMin = d;
            suivant = autre;
          }
        }
        if (suivant === null) break;
        this.particules.push(new Particule(precedent.pos.x, precedent.pos.y - 8, "#b0d0ff", "arc",
          { vie: 12, fin: createVector(suivant.pos.x, suivant.pos.y - 8) }));
        suivant.touche(2);
        touches.add(suivant);
        precedent = suivant;
      }
    }
  }

  // -------------------------------------------------------------------
  //  Ennemis : corbeaux et spectre (Partie) + la horde
  // -------------------------------------------------------------------
  mettreAJourEnnemis() {
    super.mettreAJourEnnemis();

    this.mettreAJourAfflictions(this.horde);
    let tousObstacles = this.obstaclesActifs();
    this.grilleHorde.remplir(this.horde);
    for (let g of this.horde) {
      // les chasseurs de flamme visent la lanterne (un Vehicle, donc
      // pursue fonctionne aussi sur elle)
      let cible = this.cibleDe(g);
      let voisins = this.grilleHorde.voisins(g.pos, g.r * 2.4);
      g.applyBehaviors(cible, voisins, tousObstacles, limiteHaut);
      g.update();
      let tir = g.tirer(cible);
      if (tir !== null) this.ectoplasmes.push(tir);
      // un chasseur atteint la lanterne : la flamme faiblit, il est repoussé
      // (pendant une roulade, la Sorcière est invulnérable)
      if (g.chasseFlamme && g.emergence === 0 && !(g.etourdi > 0) && !(this.porteur.invulnerable > 0) &&
        p5.Vector.dist(g.pos, this.porteur.pos) < g.r + 14) {
        this.flamme = max(0, this.flamme - 12 * this.diff.degatsFlamme);
        g.touche(2, p5.Vector.sub(g.pos, this.porteur.pos));
        g.recul = 15;
        g.applyForce(g.flee(this.porteur.pos).mult(30));
        this.secousse = max(this.secousse, 7);
        this.sons.toucheEnnemi();
        if (this.chronoFlamme <= 0) {
          this.annoncer("LA FLAMME FAIBLIT", "Protégez la lanterne !", "#ffa040", 80);
          this.chronoFlamme = 240;
        }
        continue;
      }
      // morsure au contact (pas quand elle est étourdie par le flash)
      if (!g.chasseFlamme && !(g.etourdi > 0) && cible !== null && g.emergence === 0 && p5.Vector.dist(g.pos, cible.pos) < g.r + cible.r) {
        this.blesserVipere(cible);
        if (cible.mort) this.exploser(cible.pos.x, cible.pos.y, "#ff3030", 14);
      }
    }

    for (let i = this.horde.length - 1; i >= 0; i--) {
      if (this.horde[i].estMort()) this.tuer(this.horde[i], i);
    }
    this.retirerViperesMortes();
  }

  // ce que vise un mort : la lanterne (chasseurs de flamme) ou la
  // vipère la plus proche (redéfini en 3D : les sorts peuvent l'imposer)
  cibleDe(g) {
    return g.chasseFlamme ? this.porteur : this.plusProcheVipere(g.pos);
  }

  plusProcheVipere(pos) {
    let meilleur = null;
    let dMin = Infinity;
    for (let v of this.viperes) {
      let d = p5.Vector.dist(pos, v.pos);
      if (d < dMin) {
        dMin = d;
        meilleur = v;
      }
    }
    return meilleur;
  }

  // une goule meurt : points, âme, éclats, tache au sol, série
  tuer(g, index) {
    this.horde.splice(index, 1);
    this.kills++;
    this.ennemisVaincus++;
    this.score += g.points * this.multiplicateur;
    this.orbes.push(new Ame(g.pos.x, g.pos.y, g.xp));
    let couleurs = { goule: "#8fb07a", rampant: "#c090b0", brute: "#90a080", cracheur: "#b070e0" };
    this.exploser(g.pos.x, g.pos.y - 6, couleurs[g.type], g.type === "brute" ? 25 : 8);
    this.particules.push(new Particule(g.pos.x, g.pos.y + 4, "#3a5a28", "tache", { taille: g.r * 1.3 }));
    if (g.type === "brute") {
      this.secousse = 10;
      this.sons.explosion();
    }

    // série : morts à moins de 2 s d'intervalle
    this.serie++;
    this.chronoSerie = 120;
    let paliers = { 15: "CARNAGE", 30: "MASSACRE", 60: "HÉCATOMBE", 100: "APOCALYPSE" };
    if (paliers[this.serie]) {
      let bonus = this.serie * 10;
      this.score += bonus;
      this.annoncer(paliers[this.serie] + " ×" + this.serie, "+" + bonus + " points", "#ff6040", 90);
    }
  }

  exploser(x, y, couleur, n) {
    for (let k = 0; k < n; k++) {
      this.particules.push(new Particule(x, y, couleur, "eclat", { vitesse: random(1.5, 5), gravite: 0.05 }));
    }
  }

  // -------------------------------------------------------------------
  //  Âmes, pouvoirs actifs, particules
  // -------------------------------------------------------------------
  mettreAJourAmbiance() {
    super.mettreAJourAmbiance();

    // âmes aspirées par la lanterne et les vipères
    let collecteurs = [this.lanterne].concat(this.viperes.map((v) => v.pos));
    // (le monde 3D est plus grand : l'aimant porte deux fois plus loin)
    let aimant = (this.monde3D ? 150 : 70) * (1 + 0.4 * this.niv("aimant"));
    for (let i = this.orbes.length - 1; i >= 0; i--) {
      let o = this.orbes[i];
      o.applyBehaviors(collecteurs, aimant);
      o.update();
      if (o.ramassee) {
        this.orbes.splice(i, 1);
        this.gagnerXP(o.valeur);
      } else if (o.vie <= 0) {
        this.orbes.splice(i, 1);
      }
    }

    // crânes orbitaux
    let nCranes = this.niv("cranes");
    while (this.cranes.length < nCranes) {
      this.cranes.push(new Crane(this.lanterne.x, this.lanterne.y, 0));
    }
    for (let k = 0; k < this.cranes.length; k++) {
      let c = this.cranes[k];
      // les crânes sont répartis régulièrement sur le cercle
      c.angle = frameCount * 0.05 + (TWO_PI * k) / this.cranes.length;
      c.applyBehaviors(this.lanterne, 85, 0);
      c.update();
      for (let g of this.grilleHorde.voisins(c.pos, 40)) {
        if (!g.estMort() && c.peutToucher(g)) {
          this.frapper(g, 2 + floor(nCranes / 2), p5.Vector.sub(g.pos, this.lanterne));
        }
      }
    }

    // lanterne sacrée : onde périodique
    let nOnde = this.niv("onde");
    if (nOnde > 0) {
      this.delaiOnde--;
      if (this.delaiOnde <= 0) {
        this.ondes.push(new Onde(this.lanterne.x, this.lanterne.y, 230 + 30 * nOnde, 2 + nOnde));
        this.delaiOnde = (8 - 1.5 * nOnde) * 60;
      }
    }
    for (let i = this.ondes.length - 1; i >= 0; i--) {
      let o = this.ondes[i];
      o.update();
      for (let g of this.horde) {
        if (o.atteint(g)) {
          g.touche(o.degats, p5.Vector.sub(g.pos, o.pos));
          // flee : la goule est repoussée loin de la lanterne
          g.recul = 12;
          g.applyForce(g.flee(o.pos).mult(25));
        }
      }
      if (o.finie) this.ondes.splice(i, 1);
    }


    // série
    if (this.chronoSerie > 0) {
      this.chronoSerie--;
      if (this.chronoSerie === 0) this.serie = 0;
    }
  }

  // -------------------------------------------------------------------
  //  Expérience et choix des pouvoirs
  // -------------------------------------------------------------------
  gagnerXP(valeur) {
    this.ames += valeur;
    this.xp += valeur;
    if (random() < 0.3) this.sons.note(900 + random(300), 0.06, "sine", 0.03);
    while (this.xp >= this.xpSuivant) {
      this.xp -= this.xpSuivant;
      this.niveauJoueur++;
      this.xpSuivant = floor(6 + this.niveauJoueur * 4.5);
      this.choixEnAttente++;
    }
    if (this.choixEnAttente > 0 && this.choix === null) this.ouvrirChoix();
  }

  ouvrirChoix() {
    this.choixEnAttente--;
    let tirage = Amelioration.tirage(this.ameliorations);
    if (tirage.length === 0) {
      this.score += 500; // tout est au maximum
      return;
    }
    this.choix = tirage;
    this.sons.niveauSup();
  }

  choisir(i) {
    if (this.choix === null || i >= this.choix.length) return;
    let a = this.choix[i];
    this.ameliorations[a.id] = this.niv(a.id) + 1;
    // effets immédiats
    if (a.id === "nid") {
      let reine = this.viperes[0];
      // la Reine Géante reçoit de petites vipères noires
      let espece = this.espece.id === "geante" ? Espece.LISTE[0] : this.espece;
      for (let k = 0; k < 3; k++) {
        let v = new Vipere(reine ? reine.pos.x : this.lanterne.x, reine ? reine.pos.y : this.lanterne.y, false);
        v.appliquerEspece(espece);
        v.pv = espece === this.espece ? this.pvMaxVipere() : 3 + this.niv("ecailles");
        this.viperes.push(v);
      }
    }
    if (a.id === "ecailles") for (let v of this.viperes) v.pv++;
    this.choix = null;
    if (this.choixEnAttente > 0) this.ouvrirChoix();
  }

  // -------------------------------------------------------------------
  //  Fin
  // -------------------------------------------------------------------
  verifierFin() {
    if (this.termine) return;
    if (this.flamme <= 0) {
      this.fin(false, "La flamme s'est éteinte... les morts ont gagné la nuit.");
    } else if (this.viperes.length === 0) {
      this.fin(false, "L'essaim a été dévoré... (" + this.kills + " morts-vivants détruits)");
    } else if (this.frames >= PartieInvasion.DUREE_AUBE) {
      this.fin(true, "L'AUBE SE LÈVE — vous avez survécu à la nuit !");
    }
  }

  // ===================================================================
  //  DESSIN
  // ===================================================================
  dessiner() {
    for (let c of this.chauvesSouris) c.show();
    for (let p of this.particules) if (p.type === "tache") p.show();
    for (let o of this.obstacles) o.show();
    for (let m of this.mains) m.show();
    for (let o of this.orbes) o.show();
    for (let e of this.ennemis) if (e instanceof Ennemi) e.show();

    // horde dessinée du fond vers l'avant (profondeur)
    this.horde.sort((a, b) => a.pos.y - b.pos.y);
    for (let g of this.horde) g.show();

    for (let v of this.viperes) v.show();
    if (this.mode === "snake" && this.viperes.length > 0) this.viperes[0].show();
    for (let c of this.cranes) c.show();
    for (let m of this.missiles) m.show();
    for (let p of this.ectoplasmes) p.show();
    for (let p of this.particules) if (p.type !== "tache") p.show();
    for (let e of this.ennemis) if (e instanceof Corbeau) e.show();
    for (let c of this.nuee) c.show();

    for (let b of this.brumes) b.show(this.meteo.densiteBrume);
    this.meteo.dessinerParticules();
    for (let t of this.textes) t.show();

    this.porteur.dessinerBras();
    if (!Vehicle.debug) this.dessinerObscurite();
    this.dessinerLanterne();
    for (let o of this.ondes) o.show();
    this.meteo.dessinerEclair();

    if (this.luneDeSang > 0.01) {
      push();
      noStroke();
      fill(150, 0, 0, 45 * this.luneDeSang);
      rect(0, 0, width, height);
      pop();
    }
    this.dessinerDanger();
    this.dessinerCri();
  }

  // bords de l'écran qui pulsent en rouge quand l'essaim est presque mort
  dessinerDanger() {
    if (this.viperes.length > 4) return;
    let p = 0.5 + 0.5 * sin(frameCount * 0.12);
    let ctx = drawingContext;
    let g = ctx.createRadialGradient(width / 2, height / 2, min(width, height) * 0.35, width / 2, height / 2, max(width, height) * 0.7);
    g.addColorStop(0, "rgba(120,0,0,0)");
    g.addColorStop(1, `rgba(160,0,0,${0.25 + 0.3 * p})`);
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    if (frameCount % 50 === 0) this.sons.battement();
  }

  // le visage du jump scare (14 frames)
  dessinerCri() {
    if (this.cri <= 0) return;
    if (this.cri > 70) {
      // noir qui se referme
      push();
      noStroke();
      fill(0, map(this.cri, 100, 70, 0, 230));
      rect(0, 0, width, height);
      pop();
    } else if (this.cri > 55 - 14 && this.cri <= 55 + 2) {
      // le même visage que celui de l'écran d'accueil
      interfaceJeu.visageCri(map(this.cri, 57, 41, 0, 1));
    }
  }
}
