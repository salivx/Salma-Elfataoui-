// =====================================================================
//  partieMonde.js — class PartieMonde extends PartieInvasion
//  L'INVASION EN VRAIE 3D. Toute la logique de L'Invasion est gardée
//  (horde, tir automatique, âmes, pouvoirs, boss, flamme, météo,
//  événements) ; ce qui change :
//    - on joue la SORCIÈRE, un personnage 3D dirigé au clavier, qui
//      porte la lanterne, lance des boules de feu et donne des ordres ;
//    - un OBJECTIF : 3 braseros à allumer, puis le boss final ;
//    - des ennemis à lire (charge de brute, tirs en cloche, élites),
//      des objets à ramasser, et la Crypte (améliorations permanentes) ;
//    - une caméra à la 3e personne le suit (CameraSuivi) ;
//    - tout est dessiné en 3D dans la scène du décor (show3D) ;
//    - la lumière est une vraie lumière 3D portée par la lanterne.
//
//  Les steering behaviors restent en 2D, SUR LE SOL : pos.x = x du
//  monde, pos.y = z du monde. C'est exactement le modèle de Reynolds
//  (des véhicules qui se déplacent sur un plan). La zone de jeu
//  (ZONE) est la cour du monde 3D, entre la grille et le manoir.
// =====================================================================
class PartieMonde extends PartieInvasion {
  static ZONE_MONDE = { x0: -1040, y0: -610, x1: 1040, y1: 860 };

  constructor(niveau, sons, espece) {
    super(niveau, sons, espece);
    this.monde3D = true;
    // DIFFICULTÉ choisie dans le Grimoire (Facile par défaut)
    this.diff = Difficulte.parId(typeof sauvegarde !== "undefined" ? sauvegarde.donnees.difficulte : "facile");
    PartieInvasion.DUREE_AUBE = this.diff.aube * 3600;
    this.sorciere = new Sorciere(0, 520);
    // les "chasseurs de flamme" visent le porteur de la lanterne
    this.porteur = this.sorciere;
    this.camera = new CameraSuivi(0, 520);
    this.lanterne.set(0, 490);
    // la nuée de chauves-souris vole au-dessus de la cour 3D
    for (let c of this.chauvesSouris) c.pos.set(random(ZONE.x0, ZONE.x1), random(ZONE.y0 - 300, ZONE.y1));
    // l'essaim démarre autour de la Sorcière
    for (let v of this.viperes) {
      v.pos.set(random(-90, 90), 520 + random(-70, 40));
    }
    PartieInvasion.MAX_HORDE = this.diff.maxHorde;
    PartieMonde.RAYON_FLAIR = this.diff.flair;
    PartieMonde.RAYON_LANTERNE = this.diff.lanterne;
    Brasero.DUREE_ALLUMAGE = this.diff.allumage;
    // en Facile : quelques vipères de plus au départ
    for (let k = 0; k < this.diff.viperesBonus; k++) {
      let v = new Vipere(random(-60, 60), 520 + random(-50, 30), false);
      v.appliquerEspece(this.espece);
      this.viperes.push(v);
    }
    // QUALITÉ AUTOMATIQUE : si l'ordinateur est lent, on allège le dessin
    this.qualite = 2;
    this.fpsMoyen = 60;
    Goule.distanceDetail = 380;
    Goule.tempsGele = false;
    // --- actions de la Sorcière
    this.sorts = []; // boules de feu en vol
    this.modeCommande = null; // "serpent" pendant le sort Serpent géant
    this.chronoCommande = 0;
    this.cibleCharge = null;
    this.flashEcran = 0;
    // L'ESSAIM = VOS YEUX : rôle de départ, les éclaireuses
    this.mode = "eclaireur";
    // les 3 sorts choisis dans le Grimoire (touches E, R, F)
    let choisis = typeof sauvegarde !== "undefined" ? sauvegarde.sortsChoisis() : ["corbeaux", "onde", "leurre"];
    this.sortileges = new Sortileges(this, choisis);
    // l'Ange qui pleure (statue qui bouge dans le noir)
    this.statues = [];
    this.prochaineStatue = this.diff.statueDebut * 60;
    this.flashRouge = 0; // écran rouge quand on est blessé
    // LA SORCIÈRE A DES POINTS DE VIE : les morts peuvent la tuer
    this.vieMax = this.diff.id === "facile" ? 150 : this.diff.id === "normale" ? 100 : 80;
    this.vie = this.vieMax;
    // le choix des pouvoirs NE MET PAS le jeu en pause (touches 7, 8, 9)
    this.choixSansPause = true;
    // ESPACE : souffle de feu (recharge en frames)
    this.delaiSouffle = 0;
    // nappes de brouillard au ras du sol
    this.nappes = [];
    for (let k = 0; k < 9; k++) this.nappes.push(new NappeBrume(random(-700, 700), 520 + random(-600, 300)));
    this.prochaineDetection = 0;
    this.prochainCoeur = 0;

    // --- L'OBJECTIF : 3 braseros rituels, chacun gardé par une horde
    this.bossFait = true; // en 3D, le boss ne vient que par la porte
    this.braseros = [
      new Brasero(-780, 200, "le brasero de l'Ouest"),
      new Brasero(800, 140, "le brasero de l'Est"),
      new Brasero(380, -380, "le brasero du Nord"),
    ];
    // on dégage les obstacles posés sur un brasero
    this.obstacles = this.obstacles.filter((o) => !this.braseros.some((b) => p5.Vector.dist(o.pos, b.pos) < o.r + 110));
    this.braseros.forEach((b, i) => this.placerGardiens(b, this.diff.gardiens + i * 2, i === 2));
    this.alertes = new Set(); // braseros dont la horde a déjà été alertée
    this.porteOuverte = false;
    this.bossFinal = null;
    this.chronoVictoire = -1;

    // --- choses à ramasser et bonus temporaires (en frames restantes)
    this.objets = [];
    this.obus = []; // crachats en cloche des cracheurs
    this.bonusTemp = { vitesse: 0, frenesie: 0, gel: 0 };
    this.prochaineHuile = 15 * 60;
    this.prochaineRune = 40 * 60;
    this.prochaineElite = 75 * 60;

    // --- impact : ralenti (frames) et inclinaison de la caméra (radians)
    this.ralenti = 0;
    this.inclinaison = 0;
    this.prochainPas = 0;
    this.prochainTambour = 0;

    // --- LA CRYPTE : améliorations permanentes achetées entre les nuits
    let niv = (id) => (typeof sauvegarde !== "undefined" ? sauvegarde.niveauCrypte(id) : 0);
    this.peau = niv("peau");
    this.bonusSort = 2 * niv("feu");
    this.facteurRecharge = 1 - 0.12 * niv("ordres");
    this.meche = niv("meche");
    for (let k = 0; k < niv("vipere"); k++) {
      let v = new Vipere(random(-60, 60), 520 + random(-50, 30), false);
      v.appliquerEspece(this.espece);
      this.viperes.push(v);
    }
    for (let v of this.viperes) v.pv = this.pvMaxVipere();
    for (let k = 0; k < niv("grimoire"); k++) {
      let tirage = Amelioration.tirage(this.ameliorations);
      if (tirage.length > 0) {
        this.choix = tirage;
        this.choisir(floor(random(tirage.length)));
      }
    }
  }

  // -------------------------------------------------------------------
  //  La Sorcière au clavier + la caméra
  // -------------------------------------------------------------------
  mettreAJourLanterne() {
    let g = this.sorciere;
    // rune bleue : la Sorcière court 50 % plus vite
    let k = this.bonusTemp.vitesse > 0 ? 1.5 : 1;
    g.vitesseMarche = 3.2 * k;
    g.vitesseCourse = 5.6 * k;
    g.applyBehaviors();
    g.update();
    g.collisions(this.obstacles);
    // les vipères suivent un point un peu DERRIÈRE la Sorcière :
    // l'essaim marche dans ses pas
    this.lanterne.set(p5.Vector.sub(g.pos, g.direction.copy().mult(34)));
    this.camera.applyBehaviors(g);
    this.camera.update();
    this.camera.secouer(this.secousse);

    // ESPACE maintenu : la Sorcière lance des boules de feu
    // la Sorcière lance ses boules de feu TOUTE SEULE sur le mort visible
    // le plus proche (ESPACE : tirer devant soi, sur ce qu'on vise)
    let cibleAuto = this.cibleVisible(420);
    if (cibleAuto) {
      let sort = g.lancerSort(cibleAuto, 6 + (this.bonusSort || 0), 22);
      if (sort) {
        this.sorts.push(sort);
        this.sons.bouleDeFeu();
      }
    }
    if (this.flashEcran > 0) this.flashEcran = max(0, this.flashEcran - 0.06);
    if (this.delaiSouffle > 0) this.delaiSouffle--;
    this.eclatFeu = max(0, (this.eclatFeu || 0) - 0.06);
    // la vie revient doucement (plus vite près d'un brasero allumé)
    let pres = this.braseros.some((b) => b.dansLaZone(g.pos));
    if (this.frames % (pres ? 20 : 120) === 0) this.vie = min(this.vieMax, this.vie + 1);
  }

  // LES RÔLES DE L'ESSAIM (1 à 5) et les SORTS (E, R, F)
  static ROLES = { 1: "eclaireur", 2: "garde", 3: "chasseur", 4: "snake", 5: "leader" };
  touche(k) {
    if (this.choix && "789".includes(k) && k !== "") this.choisir("789".indexOf(k));
    else if (k === " ") this.souffleDeFeu();
    else if (PartieMonde.ROLES[k]) this.mode = PartieMonde.ROLES[k];
    else if (k === "c" && this.sorciere.rouler()) this.sons.note(180, 0.15, "triangle", 0.08, -60);
    else if ("erf".includes(k) && k !== "") this.sortileges.lancer("erf".indexOf(k));
  }

  // ESPACE — SOUFFLE DE FEU : un cône de flammes devant la Sorcière.
  // Tout mort dans le cône (250 px, ±40°) prend de gros dégâts et
  // recule. Recharge : 1,2 s.
  souffleDeFeu() {
    if (this.delaiSouffle > 0 || this.termine) return;
    this.delaiSouffle = 72;
    let s = this.sorciere;
    let dir = s.direction.copy().normalize();
    let degats = 14 + (this.bonusSort || 0);
    let touches = 0;
    for (let e of this.grille.voisins(s.pos, 260)) {
      let v = p5.Vector.sub(e.pos, s.pos);
      let d = v.mag();
      if (e.estMort() || d > 260 || v.normalize().dot(dir) < 0.75) continue;
      this.frapper(e, degats, v);
      if (e instanceof Goule) {
        e.recul = 12;
        e.applyForce(v.copy().setMag(6));
        e.revele = 60;
      }
      touches++;
    }
    // les flammes : des dizaines d'éclats orange projetés en cône
    for (let k = 0; k < 45; k++) {
      let a = dir.heading() + random(-0.65, 0.65);
      let p = new Particule(s.pos.x + cos(a) * 20, s.pos.y + sin(a) * 20, random(["#ff7a20", "#ffb040", "#ffe080", "#ff4010"]), "eclat",
        { vitesse: random(4, 10), taille: random(8, 18) });
      p.vel = createVector(cos(a), sin(a)).mult(random(4, 10));
      this.particules.push(p);
    }
    this.secousse = max(this.secousse, 6 + min(touches, 8));
    this.eclatFeu = 1; // la lumière flambe un instant
    // une vague de feu qui avance dans la direction du souffle
    let bout = p5.Vector.add(s.pos, dir.copy().mult(130));
    this.ondes.push(new Onde(bout.x, bout.y, 140, 0));
    this.sons.bouleDeFeu();
    this.sons.explosion();
  }

  // un mort touche la Sorcière : elle perd des points de vie
  blesserSorciere(degats, source = null) {
    let s = this.sorciere;
    if (s.invulnerable > 0 || this.termine) return;
    this.vie = max(0, this.vie - degats * this.diff.degatsFlamme);
    s.invulnerable = 35;
    this.flashRouge = max(this.flashRouge, 0.7);
    this.secousse = max(this.secousse, 8);
    this.sons.toucheEnnemi();
    this.sons.voix(260, 180, 0.35, [[800, 4, 1], [1300, 5, 0.5]], 0.12, 6, 10, "triangle", 0.3);
    if (source) s.vel.add(p5.Vector.sub(s.pos, source.pos).setMag(5));
    this.textes.push(new TexteFlottant(s.pos.x, s.pos.y - 30, "-" + ceil(degats * this.diff.degatsFlamme), "#ff4040", 20, 45));
  }

  // le mort VISIBLE (repéré) ou l'ennemi le plus proche de la Sorcière
  cibleVisible(portee) {
    let s = this.sorciere;
    let meilleur = null;
    let dMin = portee;
    for (let e of this.grille.voisins(s.pos, portee)) {
      let d = p5.Vector.dist(e.pos, s.pos);
      if (!e.estMort() && (e.revele > 0 || e instanceof Ennemi) && d < dMin) {
        dMin = d;
        meilleur = e;
      }
    }
    return meilleur;
  }

  // l'ennemi le plus proche DEVANT la Sorcière (dans un cône), sinon le
  // plus proche tout court
  cibleDevant(portee) {
    let s = this.sorciere;
    let meilleur = null;
    let dMin = portee;
    for (let e of this.grille.voisins(s.pos, portee)) {
      if (e.estMort()) continue;
      let v = p5.Vector.sub(e.pos, s.pos);
      let d = v.mag();
      if (d < dMin && v.normalize().dot(s.direction) > 0.35) {
        dMin = d;
        meilleur = e;
      }
    }
    return meilleur || this.grille.plusProche(s.pos, portee * 0.6);
  }

  // appelé avant le déplacement des vipères : leurs cibles selon le rôle
  preparerCommandes() {
    let s = this.sorciere;
    // sort Serpent géant : la tête poursuit la cible
    if (this.modeCommande === "serpent") {
      if (this.cibleCharge === null || this.cibleCharge.estMort()) this.cibleCharge = this.grille.plusProche(s.pos, 450);
      for (let v of this.viperes) v.cibleCharge = this.cibleCharge;
      if (--this.chronoCommande <= 0 || this.cibleCharge === null) this.modeCommande = null;
    }
    if (this.mode === "garde") {
      // GARDES : des points répartis sur un cercle qui tourne autour d'elle
      let n = this.viperes.length;
      let rayon = 60 + n * 1.5;
      for (let i = 0; i < n; i++) {
        let a = frameCount * 0.05 + (TWO_PI * i) / n;
        this.viperes[i].pointOrbite = createVector(s.pos.x + cos(a) * rayon, s.pos.y + sin(a) * rayon);
      }
    } else if (this.mode === "chasseur") {
      // CHASSEURS : chacune vise le mort REPÉRÉ le plus proche d'elle
      for (let v of this.viperes) {
        let meilleur = null;
        let dMin = 480;
        for (let e of this.grille.voisins(v.pos, 480)) {
          let d = p5.Vector.dist(e.pos, v.pos);
          if (!e.estMort() && (e.revele > 0 || e instanceof Ennemi) && d < dMin) {
            dMin = d;
            meilleur = e;
          }
        }
        v.cibleChasse = meilleur;
      }
    }
  }

  // effets des commandes et des boules de feu (après le déplacement)
  mettreAJourEnnemis() {
    super.mettreAJourEnnemis();
    let s = this.sorciere;

    // serpent géant (ou chasseuses) : les vipères mordent ce qu'elles touchent
    if (this.modeCommande === "serpent" || this.mode === "chasseur") {
      for (let v of this.viperes) {
        if (v.delaiMorsure > 0) { v.delaiMorsure--; continue; }
        for (let e of this.grille.voisins(v.pos, 40)) {
          if (!e.estMort() && p5.Vector.dist(e.pos, v.pos) < e.r + v.r + 2) {
            this.frapper(e, 2, v.vel);
            v.delaiMorsure = 20;
            break;
          }
        }
      }
    }
    // boules de feu : vol, impact, explosion
    for (let i = this.sorts.length - 1; i >= 0; i--) {
      let b = this.sorts[i];
      b.applyBehaviors();
      b.update();
      let touche = null;
      for (let e of this.grille.voisins(b.pos, 50)) {
        if (!e.estMort() && p5.Vector.dist(e.pos, b.pos) < e.r + b.r) {
          touche = e;
          break;
        }
      }
      if (touche !== null || b.mort || this.obstacles.some((o) => p5.Vector.dist(o.pos, b.pos) < o.r * 0.7)) {
        if (touche) this.frapper(touche, b.degats, b.vel);
        // explosion : dégâts de zone
        for (let e of this.grille.voisins(b.pos, b.rayonExplosion)) {
          if (e !== touche && !e.estMort() && p5.Vector.dist(e.pos, b.pos) < b.rayonExplosion) {
            e.touche(ceil(b.degats / 3), p5.Vector.sub(e.pos, b.pos));
          }
        }
        this.exploser(b.pos.x, b.pos.y, "#ff9030", 12);
        this.sons.explosion();
        this.sorts.splice(i, 1);
      }
    }
    this.sortileges.mettreAJour();
    this.reglerQualite();
    for (let n of this.nappes) {
      n.applyBehaviors(this.sorciere.pos);
      n.update();
    }
    this.mettreAJourRevelation();
    this.mettreAJourStatues();
    this.mettreAJourObjectifs();
    this.mettreAJourObjets();
    this.mettreAJourMenaces();
    this.mettreAJourSons();
    this.inclinaison *= 0.96;
    // la flamme a baissé d'un coup : bords rouges
    if (this.flammeAvant !== undefined && this.flamme < this.flammeAvant - 2) this.flashRouge = max(this.flashRouge, 0.6);
    this.flammeAvant = this.flamme;
  }

  // -------------------------------------------------------------------
  //  LES BRASEROS, LES OBJETS, LES ENNEMIS À LIRE
  // -------------------------------------------------------------------
  // n gardiens rôdent autour d'un brasero (dont un cracheur, et une
  // élite pour le dernier) ; ils attaquent quand on approche
  placerGardiens(b, n, avecElite) {
    for (let k = 0; k < n; k++) {
      let a = random(TWO_PI);
      let type = k === 0 ? "cracheur" : k === 1 && n > 6 ? "brute" : random() < 0.3 ? "rampant" : "goule";
      let g = this.ajouterGoule(type, b.pos.x + cos(a) * 120, b.pos.y + sin(a) * 120);
      g.poste = b.pos.copy();
      g.chasseFlamme = false;
      if (avecElite && k === n - 1) g.devenirElite();
    }
  }

  mettreAJourObjectifs() {
    let s = this.sorciere;
    let allumes = 0;
    for (let b of this.braseros) {
      let pres = b.estAPortee(s.pos);
      // on s'approche : toute la horde du coin est alertée + renforts
      if (!b.allume && p5.Vector.dist(s.pos, b.pos) < 300 && !this.alertes.has(b)) {
        this.alertes.add(b);
        for (let g of this.horde) if (g.poste !== null && g.poste.dist(b.pos) < 1) g.poste = null;
        for (let k = 0; k < 8 + this.alertes.size * 4; k++) {
          let a = random(TWO_PI);
          this.ajouterGoule(random() < 0.3 ? "rampant" : "goule", b.pos.x + cos(a) * 420, b.pos.y + sin(a) * 420);
        }
        this.annoncer("LA HORDE DÉFEND LE BRASERO", "Restez près du feu pour l'allumer (4 s)", "#ff7a30", 130);
        this.sons.horde();
      }
      if (b.avancer(pres)) {
        // il s'allume !
        this.flamme = min(100, this.flamme + 30);
        this.secousse = 10;
        this.inclinaison = 0.1;
        this.ondes.push(new Onde(b.pos.x, b.pos.y, b.rayonZone, 0));
        this.exploser(b.pos.x, b.pos.y - 20, "#ffb040", 30);
        this.score += 500 * this.multiplicateur;
        this.sons.niveauSup();
        let n = this.braseros.filter((x) => x.allume).length;
        if (n < 3) this.annoncer("BRASERO ALLUMÉ  " + n + " / 3", "Une zone sûre repousse la nuit. Trouvez les autres !", "#ffb040", 170);
        else this.ouvrirPorte();
      }
      if (!b.allume) continue;
      allumes++;
      // ZONE SÛRE : les morts fuient le feu (flee) et brûlent
      for (let g of this.grilleHorde.voisins(b.pos, b.rayonZone)) {
        if (p5.Vector.dist(g.pos, b.pos) > b.rayonZone) continue;
        g.applyForce(g.flee(b.pos).mult(g.type === "brute" ? 1.5 : 3));
        if ((this.frames + g.phase * 10) % 40 < 1) {
          g.touche(1);
          this.particules.push(new Particule(g.pos.x, g.pos.y - 10, "#ff9030", "eclat", { vitesse: 2 }));
        }
      }
      // la Sorcière s'y repose : la flamme et les vipères se refont
      if (b.dansLaZone(s.pos)) {
        this.flamme = min(100, this.flamme + 0.06);
        if (this.frames % 120 === 0) for (let v of this.viperes) v.pv = min(this.pvMaxVipere(), v.pv + 1);
      }
    }
    this.braserosAllumes = allumes;
  }

  // les trois braseros brûlent : la porte du manoir s'ouvre, boss final
  ouvrirPorte() {
    this.porteOuverte = true;
    this.manoirFlash = 1;
    this.secousse = 16;
    this.inclinaison = 0.18;
    let p = this.positionPorte();
    let pv = floor(this.diff.pvBoss * (1 + this.frames / 3600 * 0.15));
    this.bossFinal = new Ennemi(p.x, p.y + 80, true, pv);
    this.bossFinal.colere = this.colere;
    this.ennemis.push(this.bossFinal);
    this.annoncer("LA PORTE DU MANOIR S'OUVRE", "Le Spectre sort : exorcisez-le pour finir la nuit !", "#d8f0ff", 220);
    this.sons.criSpectre();
  }

  // objets : apparitions, animation, ramassage
  mettreAJourObjets() {
    let s = this.sorciere;
    // une flasque d'huile toutes les ~15 s, pas trop loin de la Sorcière
    if (this.frames >= this.prochaineHuile) {
      this.prochaineHuile = this.frames + floor(random(12, 20) * 60);
      this.poserObjet("huile", 200, 520);
    }
    // une rune rare toutes les ~40 s
    if (this.frames >= this.prochaineRune) {
      this.prochaineRune = this.frames + floor(random(35, 55) * 60);
      this.poserObjet(random(["vitesse", "frenesie", "gel"]), 250, 600);
    }
    // une élite toutes les ~60 s : elle brille et porte un coffre
    if (this.frames >= this.prochaineElite) {
      this.prochaineElite = this.frames + floor(random(50, 70) * 60);
      let g = this.ajouterGoule(random() < 0.3 ? "brute" : random(["goule", "rampant", "cracheur"]));
      g.devenirElite();
      this.annoncer("UNE ÉLITE APPROCHE", "Elle brille d'or... et porte un coffre", "#ffd050", 120);
    }

    for (let i = this.objets.length - 1; i >= 0; i--) {
      let o = this.objets[i];
      o.update();
      if (o.ramasse) {
        // coffre : il reste ouvert un instant (animation) puis disparaît
        if (o.ouverture <= 0) this.objets.splice(i, 1);
        continue;
      }
      if (p5.Vector.dist(o.pos, s.pos) < o.r + 18) this.ramasser(o);
      else if (o.vie <= 0) this.objets.splice(i, 1);
    }

    // Crypte : "Mèche tenace" ravive la flamme plus vite
    if (this.meche > 0 && this.frames % 90 === 45) this.flamme = min(100, this.flamme + this.meche);

    // bonus temporaires
    for (let k in this.bonusTemp) if (this.bonusTemp[k] > 0) this.bonusTemp[k]--;
    Goule.tempsGele = this.bonusTemp.gel > 0;
    if (Goule.tempsGele) {
      for (let e of this.ennemis) e.etourdi = max(e.etourdi || 0, 2);
      this.obus = [];
    }
    // frénésie : les vipères crachent 3 fois plus vite
    if (this.bonusTemp.frenesie > 0) for (let v of this.viperes) v.cooldown -= 2;
  }

  poserObjet(type, dMin, dMax) {
    for (let essai = 0; essai < 30; essai++) {
      let a = random(TWO_PI);
      let d = random(dMin, dMax);
      let x = this.sorciere.pos.x + cos(a) * d;
      let y = this.sorciere.pos.y + sin(a) * d;
      if (x < ZONE.x0 + 40 || x > ZONE.x1 - 40 || y < ZONE.y0 + 40 || y > ZONE.y1 - 40) continue;
      if (this.positionDansUnObstacle(x, y, 30)) continue;
      this.objets.push(new Objet(x, y, type));
      return;
    }
  }

  ramasser(o) {
    o.ramasse = true;
    let p = o.pos;
    let c = Objet.COULEURS[o.type];
    let hex = "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
    this.exploser(p.x, p.y - 15, hex, 14);
    this.sons.ramasser(2);
    if (o.type === "huile") {
      this.flamme = min(100, this.flamme + 35);
      this.textes.push(new TexteFlottant(p.x, p.y, "+35 FLAMME", hex, 22, 70));
    } else if (o.type === "coffre") {
      // un pouvoir gratuit, tiré au hasard
      o.ouverture = 45;
      let tirage = Amelioration.tirage(this.ameliorations);
      if (tirage.length > 0) {
        let i = floor(random(tirage.length));
        let nom = tirage[i].nom;
        this.choix = tirage;
        this.choisir(i);
        this.annoncer("COFFRE OUVERT !", "Pouvoir gratuit : " + nom, "#ffd050", 140);
      } else {
        this.score += 800;
      }
      this.inclinaison = 0.08;
      for (let k = 0; k < 30; k++) {
        this.particules.push(new Particule(p.x, p.y - 15, random(["#ffd050", "#fff0a0", "#ffb030"]), "eclat",
          { vitesse: random(2, 7), gravite: 0.08, taille: random(3, 6) }));
      }
    } else {
      let noms = { vitesse: ["DOUBLE VITESSE", 600], frenesie: ["FRÉNÉSIE DES SERPENTS", 480], gel: ["TEMPS GELÉ", 300] };
      let [nom, duree] = noms[o.type];
      this.bonusTemp[o.type] = duree;
      this.annoncer(nom, floor(duree / 60) + " secondes", hex, 100);
      if (o.type === "gel") this.flashEcran = 0.5;
    }
  }

  // crachats en cloche (cracheurs) et charges de brutes
  mettreAJourMenaces() {
    let s = this.sorciere;
    // CONTACT : un mort qui touche la Sorcière la blesse (selon son niveau)
    for (let g of this.grilleHorde.voisins(s.pos, 50)) {
      if (g.emergence > 0 || g.etourdi > 0 || g.marionnette > 0 || g.chef || Goule.tempsGele) continue;
      if (p5.Vector.dist(g.pos, s.pos) < g.r + 13) {
        this.blesserSorciere(g.degatsContact(), g);
        break;
      }
    }
    // les cracheurs ont tiré des Obus : on les sort des ectoplasmes
    for (let i = this.ectoplasmes.length - 1; i >= 0; i--) {
      if (this.ectoplasmes[i] instanceof Obus) this.obus.push(this.ectoplasmes.splice(i, 1)[0]);
    }
    for (let i = this.obus.length - 1; i >= 0; i--) {
      let o = this.obus[i];
      o.applyBehaviors();
      o.update();
      if (!o.explose) continue;
      // impact : tout ce qui est dans le cercle est touché
      for (let v of this.viperes) if (o.atteint(v.pos)) this.blesserVipere(v);
      if (o.atteint(s.pos) && !(s.invulnerable > 0)) {
        this.blesserSorciere(10);
        this.secousse = max(this.secousse, 6);
      }
      this.exploser(o.impact.x, o.impact.y, "#c070ff", 14);
      this.particules.push(new Particule(o.impact.x, o.impact.y, "#5a2a70", "tache", { taille: 30 }));
      this.obus.splice(i, 1);
    }
    this.retirerViperesMortes();

    // brute qui charge : elle renverse tout sur son passage
    for (let g of this.horde) {
      if (g.type !== "brute" || g.etatCharge !== "charge") continue;
      if (!(s.invulnerable > 0) && p5.Vector.dist(g.pos, s.pos) < g.r + 16) {
        this.blesserSorciere(g.degatsContact() * 1.3);
        s.vel.add(g.dirCharge.copy().mult(9));
        this.secousse = 12;
        this.inclinaison = 0.06;
        this.sons.explosion();
      }
      for (let v of this.viperes) if (p5.Vector.dist(g.pos, v.pos) < g.r + v.r) this.blesserVipere(v);
    }
  }

  // une élite meurt : elle lâche un coffre
  tuer(g, index) {
    super.tuer(g, index);
    // le SCORE gagné s'affiche là où le mort est tombé
    let c = Goule.COULEURS_NIVEAU[g.niveau] || [255, 220, 120];
    let gain = g.points * this.multiplicateur;
    this.textes.push(new TexteFlottant(g.pos.x, g.pos.y, "+" + gain, "rgb(" + c.join(",") + ")", 16 + min(gain / 20, 18), 50));
    if (g.elite) {
      this.objets.push(new Objet(g.pos.x, g.pos.y, "coffre"));
      this.textes.push(new TexteFlottant(g.pos.x, g.pos.y, "COFFRE !", "#ffd050", 26, 90));
    }
  }

  verifierFin() {
    if (!this.termine && this.vie <= 0) {
      this.fin(false, "La Sorcière est tombée sous les griffes des morts...");
      return;
    }
    super.verifierFin();
    if (this.termine) return;
    // le boss final est mort : ralenti, caméra qui penche, puis victoire
    if (this.bossFinal !== null && this.bossFinal.estMort() && this.chronoVictoire < 0) {
      this.chronoVictoire = 150;
      this.ralenti = 100;
      this.inclinaison = 0.22;
      this.sons.victoire();
    }
    if (this.chronoVictoire > 0 && --this.chronoVictoire === 0) {
      this.score += 3000;
      this.fin(true, "LES TROIS FEUX BRÛLENT — le Spectre est exorcisé, le manoir est libéré !");
    }
  }

  // Crypte : "Peau d'écailles" donne +1 PV par niveau
  pvMaxVipere() {
    return super.pvMaxVipere() + (this.peau || 0);
  }

  // -------------------------------------------------------------------
  //  SON : pas, gémissements qui montent quand ils approchent,
  //  tambour dont le tempo suit la taille de la horde
  // -------------------------------------------------------------------
  mettreAJourSons() {
    let s = this.sorciere;
    let court = s.maxSpeed > 4;
    if (s.vel.mag() > 0.8 && this.frames >= this.prochainPas) {
      this.sons.pas(court);
      this.prochainPas = this.frames + (court ? 13 : 19);
    }
    // gémissements : plus il y a de morts tout près, plus c'est fréquent et fort
    // CŒUR qui bat plus vite quand un mort INVISIBLE est tout près
    let invisibleMin = 400;
    for (let g of this.grilleHorde.voisins(s.pos, 400)) {
      if (!(g.revele > 0)) invisibleMin = min(invisibleMin, p5.Vector.dist(g.pos, s.pos));
    }
    if (invisibleMin < 400 && this.frames >= this.prochainCoeur) {
      this.sons.battement();
      this.prochainCoeur = this.frames + floor(map(invisibleMin, 60, 400, 28, 80, true));
    }
    let proches = this.grilleHorde.voisins(s.pos, 260).length;
    let proximite = min(1, proches / 12);
    if (random() < 0.003 + 0.02 * proximite) this.sons.gemissement(proximite);
    // la musique accélère avec la horde (et encore plus contre le boss)
    let intensite = min(1, this.horde.length / PartieInvasion.MAX_HORDE);
    let intervalle = map(intensite, 0, 1, 80, 22) * (this.bossFinal && !this.bossFinal.estMort() ? 0.75 : 1);
    if (this.frames >= this.prochainTambour) {
      this.sons.tambour(intensite);
      this.prochainTambour = this.frames + floor(intervalle);
    }
  }

  // pendant le bouclier, les vipères sont protégées
  // choisir un pouvoir : le jeu continue, et un EFFET montre le pouvoir
  choisir(i) {
    let a = this.choix && this.choix[i];
    super.choisir(i);
    if (!a) return;
    let s = this.sorciere;
    this.ondes.push(new Onde(s.pos.x, s.pos.y, 260, 0));
    for (let k = 0; k < 40; k++) {
      this.particules.push(new Particule(s.pos.x, s.pos.y - 20, a.couleur, "eclat", { vitesse: random(2, 7), taille: random(3, 7) }));
    }
    for (let v of this.viperes) this.particules.push(new Particule(v.pos.x, v.pos.y - 5, a.couleur, "eclat", { vitesse: 2, taille: 5 }));
    this.textes.push(new TexteFlottant(s.pos.x, s.pos.y - 40, a.nom.toUpperCase() + " !", a.couleur, 26, 90));
    this.inclinaison = max(this.inclinaison, 0.06);
    this.sons.niveauSup();
  }

  // chaque mort reçoit un NIVEAU qui monte avec le temps (1 à 5)
  ajouterGoule(type, x = null, y = null) {
    let g = super.ajouterGoule(type, x, y);
    let minutes = this.frames / 3600;
    let max_ = constrain(1 + floor(minutes * (this.diff.id === "facile" ? 0.6 : 0.9)), 1, 5);
    let n = constrain(max_ - floor(random(3) * random()), 1, 5);
    if (n > 1) g.donnerNiveau(n);
    return g;
  }

  blesserVipere(v) {
    // un mort qui "mord" un leurre ou sa marionnette ne blesse personne
    if (!(v instanceof Vipere)) {
      if (v instanceof Leurre) v.vie -= 2;
      return;
    }
    super.blesserVipere(v);
    // une vipère qui meurt : les bords de l'écran rougissent un instant
    if (v.mort) this.flashRouge = max(this.flashRouge, 0.3);
  }

  // la cible d'un mort : un sort peut l'imposer (leurre, marionnette)
  cibleDe(g) {
    let imposee = this.sortileges.cibleImposee(g);
    return imposee !== undefined ? imposee : super.cibleDe(g);
  }

  // -------------------------------------------------------------------
  //  LES SERPENTS SONT VOS YEUX : les morts sont invisibles dans le
  //  noir. Ils n'apparaissent que près d'une vipère (elles les
  //  "sentent"), dans la lumière de la lanterne ou d'un brasero.
  // -------------------------------------------------------------------
  static RAYON_FLAIR = 170; // portée du flair d'une vipère
  static RAYON_LANTERNE = 230;

  mettreAJourRevelation() {
    let s = this.sorciere;
    let nouveaux = 0;
    for (let g of this.horde) {
      if (g.revele > 0) g.revele--;
      g.flaire = false;
    }
    for (let v of this.viperes) {
      for (let g of this.grilleHorde.voisins(v.pos, PartieMonde.RAYON_FLAIR)) {
        if (p5.Vector.dist(g.pos, v.pos) > PartieMonde.RAYON_FLAIR) continue;
        if (!(g.revele > 0)) nouveaux++;
        g.revele = 45;
        g.flaire = true; // repéré par un serpent : contour vert
      }
    }
    for (let g of this.grilleHorde.voisins(s.pos, PartieMonde.RAYON_LANTERNE)) {
      if (p5.Vector.dist(g.pos, s.pos) < PartieMonde.RAYON_LANTERNE) g.revele = max(g.revele || 0, 20);
    }
    for (let b of this.braseros) {
      if (!b.allume) continue;
      for (let g of this.grilleHorde.voisins(b.pos, b.rayonZone)) g.revele = max(g.revele || 0, 20);
    }
    // un sifflement quand les serpents flairent de nouveaux morts
    if (nouveaux > 0 && this.frames >= this.prochaineDetection) {
      this.sons.detection(min(1, nouveaux / 5));
      this.prochaineDetection = this.frames + 40;
    }
  }

  // -------------------------------------------------------------------
  //  L'ANGE QUI PLEURE
  // -------------------------------------------------------------------
  mettreAJourStatues() {
    let s = this.sorciere;
    if (this.frames >= this.prochaineStatue && this.statues.length < 1 + floor(this.frames / (4 * 3600))) {
      this.prochaineStatue = this.frames + floor(random(50, 80) * 60);
      // elle apparaît dans le noir, loin derrière la Sorcière
      let a = random(TWO_PI);
      let x = constrain(s.pos.x + cos(a) * 650, ZONE.x0 + 60, ZONE.x1 - 60);
      let y = constrain(s.pos.y + sin(a) * 650, ZONE.y0 + 60, ZONE.y1 - 60);
      let st = new Statue(x, y);
      st.vitesse = this.diff.statueVitesse;
      this.statues.push(st);
      this.annoncer("QUELQUE CHOSE VOUS SUIT", "Elle ne bouge que dans le noir... gardez-la dans la lumière", "#c0c0d0", 150);
    }
    for (let i = this.statues.length - 1; i >= 0; i--) {
      let st = this.statues[i];
      let eclairee = p5.Vector.dist(st.pos, s.pos) < PartieMonde.RAYON_LANTERNE * 0.9 ||
        this.braseros.some((b) => b.dansLaZone(st.pos));
      st.applyBehaviors(s, eclairee, this.obstacles);
      st.update();
      // pierre qui racle quand elle avance tout près
      if (!eclairee && st.vel.mag() > 1 && frameCount % 14 === 0 && p5.Vector.dist(st.pos, s.pos) < 500) {
        this.sons.souffle(0.25, "lowpass", 300, 120, 0.25, 1, 0.5);
      }
      if (p5.Vector.dist(st.pos, s.pos) < st.r + 18 && !(s.invulnerable > 0)) {
        this.flamme = max(0, this.flamme - this.diff.statueDegats);
        this.blesserSorciere(this.diff.statueDegats);
        this.flashRouge = 1;
        this.secousse = 18;
        this.inclinaison = 0.2;
        this.cri = 56; // son visage surgit (jump scare)
        this.sons.cri();
        s.invulnerable = 90;
        this.statues.splice(i, 1);
        this.prochaineStatue = this.frames + 60 * 60;
      }
    }
  }


  clic() {}

  // -------------------------------------------------------------------
  //  Apparitions adaptées au monde 3D
  // -------------------------------------------------------------------
  positionPorte() {
    return createVector(random(-40, 40), ZONE.y0 - 40);
  }

  // le Spectre invoque des rampants (il n'y a pas de corbeaux en 3D)
  ajouterInvocation(c) {
    for (let k = 0; k < 2; k++) this.ajouterGoule("rampant", c.pos.x + random(-30, 30), c.pos.y + 40);
  }

  debutEvenement(id, def) {
    if (id === "manoir") {
      // la porte s'ouvre : une colonne de morts en sort
      this.annoncer(def.nom, "Les morts sortent par la grande porte !", def.couleur, 170);
      this.sons.evenement();
      this.manoirFlash = 1;
      this.secousse = 8;
      for (let i = 0; i < 12; i++) {
        let p = this.positionPorte();
        this.ajouterGoule(random() < 0.3 ? "rampant" : "goule", p.x, p.y - i * 15);
      }
    } else if (id === "tombes") {
      // les morts sortent de toutes les tombes en même temps
      this.annoncer(def.nom, "Ils sortent de terre devant chaque tombe !", def.couleur, 170);
      this.sons.evenement();
      for (let o of this.obstacles) {
        if (o.type === "tombe" || o.type === "croix") {
          let g = this.ajouterGoule("goule", o.pos.x + random(-10, 10), o.pos.y + o.r + 8);
          g.emergence = 60;
        }
      }
    } else if (id === "nuee" || id === "ames") {
      // pas de nuée ni de feux follets en 3D : une petite vague à la place
      this.lancerHorde(12);
    } else {
      super.debutEvenement(id, def);
    }
  }

  // -------------------------------------------------------------------
  //  Ce que le décor 3D doit savoir pour dessiner la scène
  // -------------------------------------------------------------------
  etatDecor() {
    let lp = this.sorciere.posLanterne3D();
    return Object.assign(super.etatDecor(), {
      forcer: true, // on redessine la 3D à chaque frame
      cameraJeu: this.cameraPenchee(),
      lumiereJoueur: {
        x: lp.x, y: lp.y, z: lp.z,
        // (le souffle de feu illumine tout un instant)
        flamme: this.ratioFlamme() * (1 - this.obscurite * 0.5) + 1.6 * (this.eclatFeu || 0),
        // chaque brasero allumé repousse un peu la nuit
        nuit: (this.diff.id === "facile" ? 0.32 : 0.24) + 0.14 * (this.braserosAllumes || 0),
        braseros: this.braseros.filter((b) => b.allume).map((b) => ({ x: b.pos.x, z: b.pos.y, feu: b.feu })),
      },
      dessinerEntites: (g) => this.dessiner3D(g),
    });
  }

  // la qualité baisse toute seule si l'image est saccadée (< 32 im/s) :
  // moins de brouillard, morts lointains simplifiés, horde plus petite
  reglerQualite() {
    this.fpsMoyen = lerp(this.fpsMoyen, frameRate() || 60, 0.02);
    // pas trop de particules en 3D (chacune est un objet à dessiner)
    let maxParticules = this.qualite === 2 ? 350 : 150;
    if (this.particules.length > maxParticules) this.particules.splice(0, this.particules.length - maxParticules);
    if (this.frames % 120 !== 0 || this.frames < 240) return;
    if (this.fpsMoyen < 32 && this.qualite > 0) {
      this.qualite--;
      this.fpsMoyen = 45; // on laisse le temps de mesurer à nouveau
      if (this.qualite === 1) {
        this.nappes = this.nappes.slice(0, 4);
        Goule.distanceDetail = 260;
        PartieInvasion.MAX_HORDE = 110;
      } else {
        this.nappes = [];
        Goule.distanceDetail = 150;
        PartieInvasion.MAX_HORDE = 80;
        this.particules = this.particules.slice(-150);
      }
    }
  }

  // la caméra penche (roulis) aux grands moments : on fait tourner son
  // vecteur "haut" d'un petit angle qui oscille et s'amortit
  cameraPenchee() {
    let e = this.camera.etat();
    let a = this.inclinaison * sin(frameCount * 0.12);
    e.haut = [sin(a), cos(a), 0];
    return e;
  }

  // un élément est-il assez près de la caméra pour être dessiné ?
  // (on ne dessine pas ce qui est hors champ : gain de temps)
  visible(e, marge = 0) {
    let c = this.camera.pos;
    let dx = e.pos.x - c.x;
    let dz = e.pos.y - c.y;
    return abs(dx) < 900 + marge && dz > -1300 - marge && dz < 520 + marge;
  }

  // texture d'un halo de lumière (dégradé radial), calculée une fois
  static texHalo = null;
  static creerHalo() {
    let t = createGraphics(256, 256);
    let ctx = t.drawingContext;
    let gr = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(255, 190, 110, 0.75)");
    gr.addColorStop(0.45, "rgba(255, 150, 70, 0.28)");
    gr.addColorStop(1, "rgba(255, 120, 40, 0)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 256, 256);
    return t;
  }

  // niveau de détail : loin de la caméra, les goules sont simplifiées
  dessiner3D(g) {
    Goule.lodCentre = this.camera.pos;

    for (let p of this.particules) if (p.type === "tache" && this.visible(p)) p.show3D(g);
    this.chemin.show3D(g);
    for (let o of this.obstacles) if (this.visible(o, 100)) o.show3D(g);
    for (let b of this.braseros) if (this.visible(b, 250)) b.show3D(g);
    for (let o of this.objets) if (this.visible(o)) o.show3D(g);
    for (let h of this.horde) if (h.type === "brute" && this.visible(h, 300)) h.dessinerTelegraphe(g);
    for (let o of this.obus) o.show3D(g);
    for (let p of this.penitents) if (this.visible(p)) p.show3D(g);
    for (let c of this.chauvesSouris) if (this.visible(c, 200)) c.show3D(g, -170);
    for (let o of this.orbes) if (this.visible(o)) o.show3D(g);
    // les morts : seulement ceux qu'on voit (repérés par les serpents
    // ou éclairés) ; les morts flairés ont un cercle vert au sol
    for (let h of this.horde) {
      if (!(h.revele > 0) || !this.visible(h)) continue;
      h.show3D(g);
      if (h.flaire) {
        g.push();
        g.noStroke();
        g.translate(h.pos.x, -2.8, h.pos.y);
        g.rotateX(HALF_PI);
        g.emissiveMaterial(40, 200, 60);
        g.fill(90, 255, 110, 160);
        g.torus(h.r + 6, 1.3, 16, 3);
        g.pop();
      }
    }
    this.sortileges.dessiner3D(g);
    for (let st of this.statues) if (this.visible(st, 100)) st.show3D(g);
    for (let v of this.viperes) v.show3D(g);
    this.sorciere.show3D(g, this.ratioFlamme());
    for (let c of this.cranes) c.show3D(g);
    for (let m of this.missiles) if (this.visible(m)) m.show3D(g);
    for (let b of this.sorts) b.show3D(g);
    for (let p of this.ectoplasmes) if (this.visible(p)) p.show3D(g);
    for (let o of this.ondes) o.show3D(g);
    for (let p of this.particules) if (p.type !== "tache" && this.visible(p)) p.show3D(g);
    // les fantômes translucides en dernier
    for (let e of this.ennemis) if (e instanceof Ennemi) e.show3D(g);

    // flaque de lumière chaude au sol autour de la lanterne (en dernier,
    // sans éclairage, en mode additif : elle éclaircit le sol)
    if (PartieMonde.texHalo === null) PartieMonde.texHalo = PartieMonde.creerHalo();
    let lp = this.sorciere.posLanterne3D();
    let f = this.ratioFlamme() * (1 - this.obscurite * 0.6) * (0.93 + 0.07 * noise(frameCount * 0.2));
    g.push();
    g.noLights(); // c'est de la lumière : elle n'est pas éclairée
    g.noStroke();
    g.blendMode(ADD);
    g.translate(lp.x, -3, lp.z); // juste au-dessus du sol
    g.rotateX(HALF_PI);
    g.tint(255, 255 * f);
    g.texture(PartieMonde.texHalo);
    g.plane(760 * (0.5 + 0.5 * f), 760 * (0.5 + 0.5 * f));
    g.noTint();
    g.blendMode(BLEND);
    g.pop();
    // le brouillard tout à la fin (transparent, au-dessus de la flaque)
    for (let n of this.nappes) n.show3D(g);
  }

  // -------------------------------------------------------------------
  //  Dessin 2D par-dessus la 3D : météo, textes, effets d'écran
  // -------------------------------------------------------------------
  dessiner() {
    for (let b of this.brumes) b.show(this.meteo.densiteBrume * 0.35);
    this.meteo.dessinerParticules();

    // textes flottants : on projette leur position 3D vers l'écran
    let cam = this.camera.etat();
    if (!this.termine) this.dessinerBoussole(cam);
    this.dessinerNiveaux(cam);
    for (let t of this.textes) {
      let p = decor.projeter(t.pos.x, -45, t.pos.y, cam.oeil, cam.centre, PI / 3);
      push();
      translate(p.x - t.pos.x, p.y - t.pos.y);
      t.show();
      pop();
    }

    this.meteo.dessinerEclair();
    if (this.luneDeSang > 0.01) {
      push();
      noStroke();
      fill(150, 0, 0, 35 * this.luneDeSang);
      rect(0, 0, width, height);
      pop();
    }
    // la lanterne vacille : l'écran s'assombrit
    if (this.obscurite > 0.02) {
      push();
      noStroke();
      fill(0, 0, 0, 120 * this.obscurite);
      rect(0, 0, width, height);
      pop();
    }
    // flash de la lanterne : écran blanc qui s'estompe
    if (this.flashEcran > 0) {
      push();
      noStroke();
      fill(255, 250, 220, 180 * this.flashEcran);
      rect(0, 0, width, height);
      pop();
    }
    this.effetsEcran();
    // temps gelé : voile bleuté
    if (Goule.tempsGele) {
      push();
      noStroke();
      fill(150, 200, 255, 40);
      rect(0, 0, width, height);
      pop();
    }
    this.dessinerDanger();
    this.dessinerCri();
  }

  // le NIVEAU des morts proches (2 et plus), en petit au-dessus d'eux
  dessinerNiveaux(cam) {
    let s = this.sorciere;
    push();
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    textStyle(BOLD);
    noStroke();
    let n = 0;
    for (let g of this.grilleHorde.voisins(s.pos, 520)) {
      if (!(g.revele > 0) || (g.niveau < 2 && !g.elite) || n > 40) continue;
      n++;
      let hauteur = g.type === "brute" ? -105 : g.type === "rampant" ? -30 : -52;
      let p = decor.projeter(g.pos.x, hauteur * (g.r / 12) * 0.9, g.pos.y, cam.oeil, cam.centre, PI / 3);
      let c = Goule.COULEURS_NIVEAU[g.niveau];
      fill(0, 0, 0, 170);
      rect(p.x - 13, p.y - 8, 26, 16, 8);
      fill(c[0], c[1], c[2]);
      textSize(11);
      text((g.elite ? "★" : "") + g.niveau, p.x, p.y);
      // barre de vie si blessé
      if (g.pv < g.pvMax) {
        fill(60, 0, 0, 200);
        rect(p.x - 13, p.y + 9, 26, 3);
        fill(c[0], c[1], c[2]);
        rect(p.x - 13, p.y + 9, 26 * max(0, g.pv / g.pvMax), 3);
      }
    }
    pop();
  }

  // EFFETS D'ÉCRAN (comme au cinéma) : bords très sombres (vignette),
  // grain de pellicule, et bords rouges quand on est blessé
  static grains = null;
  effetsEcran() {
    let ctx = drawingContext;
    let v = ctx.createRadialGradient(width / 2, height * 0.55, min(width, height) * 0.25, width / 2, height * 0.55, max(width, height) * 0.72);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.88)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, width, height);
    if (this.flashRouge > 0.01) {
      let r = ctx.createRadialGradient(width / 2, height / 2, min(width, height) * 0.2, width / 2, height / 2, max(width, height) * 0.7);
      r.addColorStop(0, "rgba(160,0,0,0)");
      r.addColorStop(1, "rgba(200,0,0," + 0.75 * this.flashRouge + ")");
      ctx.fillStyle = r;
      ctx.fillRect(0, 0, width, height);
      this.flashRouge *= 0.93;
    }
    // grain : 3 images de bruit, tirées au hasard à chaque frame
    if (this.qualite < 2) return;
    if (PartieMonde.grains === null) {
      PartieMonde.grains = [];
      for (let k = 0; k < 3; k++) {
        let gr = createGraphics(320, 180);
        gr.pixelDensity(1);
        gr.loadPixels();
        for (let i = 0; i < gr.pixels.length; i += 4) {
          let c = random(255);
          gr.pixels[i] = gr.pixels[i + 1] = gr.pixels[i + 2] = c;
          gr.pixels[i + 3] = random(60);
        }
        gr.updatePixels();
        PartieMonde.grains.push(gr);
      }
    }
    push();
    tint(255, 70);
    image(random(PartieMonde.grains), 0, 0, width, height);
    pop();
  }

  // BOUSSOLE : une flèche autour de la Sorcière vers chaque brasero
  // éteint (ou vers la porte quand elle est ouverte) + l'objectif en
  // haut de l'écran
  dessinerBoussole(cam) {
    let s = this.sorciere;
    let ps = decor.projeter(s.pos.x, -20, s.pos.y, cam.oeil, cam.centre, PI / 3);
    let cibles = this.braseros.filter((b) => !b.allume).map((b) => b.pos);
    if (this.porteOuverte && this.bossFinal && !this.bossFinal.estMort()) cibles = [this.bossFinal.pos];
    push();
    for (let c of cibles) {
      let d = p5.Vector.dist(c, s.pos);
      if (d < 140) continue;
      // la caméra regarde vers -z : x à droite, -z vers le haut de l'écran
      let a = atan2((c.y - s.pos.y) * 0.75, c.x - s.pos.x);
      let r = 70;
      translate(ps.x + cos(a) * r, ps.y + sin(a) * r);
      rotate(a);
      let alpha = 150 + 100 * sin(frameCount * 0.12);
      noStroke();
      fill(this.porteOuverte ? color(200, 230, 255, alpha) : color(255, 160, 50, alpha));
      triangle(14, 0, -6, -8, -6, 8);
      rotate(-a);
      fill(255, 220, 160, 200);
      textAlign(CENTER, CENTER);
      textSize(11);
      text(floor(d / 10) + " m", cos(a) * 22, sin(a) * 22);
      translate(-(ps.x + cos(a) * r), -(ps.y + sin(a) * r));
    }
    // l'objectif, en clair
    let n = this.braseros.filter((b) => b.allume).length;
    let txt = this.porteOuverte ? "OBJECTIF : exorcisez le Spectre" : "OBJECTIF : allumez les braseros  " + n + " / 3";
    textAlign(CENTER, TOP);
    textSize(15);
    textStyle(BOLD);
    fill(0, 150);
    text(txt, width / 2 + 1, 101);
    fill(this.porteOuverte ? "#d8f0ff" : "#ffb860");
    text(txt, width / 2, 100);
    // bonus actifs
    let ligne = [];
    let noms = { vitesse: "Vitesse", frenesie: "Frénésie", gel: "Temps gelé" };
    for (let k in this.bonusTemp) if (this.bonusTemp[k] > 0) ligne.push(noms[k] + " " + ceil(this.bonusTemp[k] / 60) + "s");
    if (ligne.length) {
      textSize(13);
      fill("#a8e0ff");
      text(ligne.join("   ·   "), width / 2, this.porteOuverte ? 152 : 122);
    }
    pop();
  }
}
