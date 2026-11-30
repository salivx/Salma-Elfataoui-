// =====================================================================
//  partie.js — class Partie
//  Une partie d'un niveau, du début à l'écran de fin. Elle contient
//  tous les éléments du jeu (vipères, obstacles, ennemis, feux follets,
//  projectiles...), la météo et les événements, et calcule le score.
//
//  Ce n'est pas un élément graphique animé : c'est le "chef
//  d'orchestre". Chaque élément animé reste un Vehicle qui se déplace
//  avec ses propres steering behaviors (applyBehaviors -> update -> show).
//
//  Déroulé d'une frame : mettreAJour() (logique) puis dessiner().
//  En pause, on appelle seulement dessiner() : la scène est figée.
// =====================================================================
class Partie {
  // espece : l'essaim choisi dans le menu (le mode libre garde les
  // vipères noires, pour coller exactement au sujet)
  constructor(niveau, sons, espece = Espece.LISTE[0]) {
    this.niveau = niveau;
    this.sons = sons;
    this.libre = niveau.id === "libre";
    this.espece = this.libre ? Espece.LISTE[0] : espece;
    this.spectreVaincu = false;
    this.particules = []; // éclats, flammes, taches au sol
    this.aAjouter = []; // vipères nées pendant la frame (division de l'Hydre)

    // mode de déplacement des vipères : "normal", "snake", "leader"
    this.mode = niveau.modeImpose || "normal";
    this.modeAvantAttaque = this.mode; // (mode libre : touche "e")
    this.modeEffectif = this.mode; // mode réellement appliqué cette frame

    this.frames = 0;

    // --- score
    this.score = 0;
    this.combo = 1;
    this.chronoCombo = 0; // frames restantes pour enchaîner le combo
    this.meilleurCombo = 1;
    this.ames = 0;
    this.ennemisVaincus = 0;
    this.viperesPerdues = 0;
    this.multiplicateur = 1; // x2 pendant la lune de sang

    // --- combat
    this.venin = 100; // jauge : cracher la vide, elle se recharge au repos
    this.crache = false;

    // --- ambiance (lues par le décor 3D et l'affichage)
    this.luneDeSang = 0;
    this.cibleLune = 0;
    this.obscurite = 0;
    this.cibleObscurite = 0;
    this.visage = 0;
    this.cibleVisage = 0;
    this.manoirFlash = 0;
    this.secousse = 0; // tremblement de la caméra
    this.colere = 1; // vitesse des ennemis (lune de sang)

    // --- fin de partie
    this.termine = false;
    this.victoire = false;
    this.raison = "";
    this.bonus = [];
    this.banniere = null;

    // la main du joueur (la souris) et la lanterne qui pend dessous
    this.lanterne = createVector((ZONE.x0 + ZONE.x1) / 2, (ZONE.y0 + ZONE.y1) / 2);
    this.porteur = new Lanterne(this.lanterne.x, this.lanterne.y);

    // --- éléments du jeu
    this.viperes = [];
    this.obstacles = [];
    this.mains = [];
    this.missiles = [];
    this.ectoplasmes = [];
    this.ennemis = []; // spectre(s) et corbeaux
    this.follets = [];
    this.nuee = [];
    this.textes = [];
    this.brumes = [];
    this.chauvesSouris = [];

    this.meteo = new Meteo(niveau.meteos, sons);
    this.evenements = new GestionnaireEvenements(niveau.evenements);

    this.chronoCorbeau = niveau.corbeauxIntervalle;
    this.chronoBoss = niveau.boss ? 150 : -1;
    this.prochainBossInfini = niveau.objectif.type === "infini" ? 120 * 60 : -1;

    this.creerObstacles(niveau.nbObstacles);
    let nb = this.espece.nombrePour(niveau.nbViperes);
    for (let i = 0; i < nb; i++) {
      let v = new Vipere(lerp(ZONE.x0, ZONE.x1, random(0.3, 0.7)), random(ZONE.y0 + 60, ZONE.y1 - 40), i === 0);
      v.appliquerEspece(this.espece);
      v.pv = this.espece.pvFixe > 0 ? this.espece.pvFixe : 1 + this.espece.pvBonus;
      if (i === 0 && niveau.reineFragile) v.pv = max(v.pv, 3);
      this.viperes.push(v);
    }
    for (let i = 0; i < 6; i++) {
      this.brumes.push(new Brume(random(width), random(limiteHaut, height), imageBrume));
    }
    // la procession des pénitents : PATH FOLLOWING autour de la cour
    let m = 90; // marge par rapport au bord de la zone de jeu
    this.chemin = new Chemin(Chemin.boucle(ZONE.x0 + m, ZONE.y0 + m * 0.5, ZONE.x1 - m, ZONE.y1 - m * 0.6, 12),
      mode3D ? 30 : 16);
    this.penitents = [];
    for (let i = 0; i < (mode3D ? 6 : 4); i++) {
      let p = this.chemin.points[floor(random(this.chemin.points.length))];
      this.penitents.push(new Penitent(p.x + random(-10, 10), p.y + random(-10, 10)));
    }

    // une nuée de chauves-souris (boids) au-dessus du manoir
    for (let i = 0; i < 14; i++) {
      this.chauvesSouris.push(new ChauveSouris(random(width), random(limiteHaut * 0.6)));
    }

    if (!this.libre) {
      let titre = niveau.numero + " — " + niveau.nom;
      this.annoncer(titre, niveau.sousTitre, "#ff5050", 200);
    }
  }

  // ===================================================================
  //  LOGIQUE
  // ===================================================================
  mettreAJour() {
    if (this.termine) return;
    this.frames++;

    // --- météo et événements
    this.meteo.update();
    this.sons.reglerVent(this.meteo.vent.mag());
    if (this.meteo.annonce) {
      this.annoncer(this.meteo.annonce, "La météo change", "#a8c4ff", 150);
      this.meteo.annonce = null;
    }
    this.evenements.update(this);

    // transitions douces de l'ambiance
    this.luneDeSang = lerp(this.luneDeSang, this.cibleLune, 0.02);
    this.obscurite = lerp(this.obscurite, this.cibleObscurite, 0.03);
    this.visage = lerp(this.visage, this.cibleVisage, 0.04);
    this.manoirFlash = max(0, this.manoirFlash - 0.01);
    this.secousse = max(0, this.secousse - 0.5);

    // --- la lanterne suit la souris, mais reste dans la cour
    this.mettreAJourLanterne();

    this.apparitions();
    this.mettreAJourViperesEtTirs();
    this.mettreAJourEnnemis();
    this.mettreAJourProjectilesEnnemis();
    this.mettreAJourFollets();
    this.mettreAJourMains();
    this.mettreAJourAmbiance();

    // --- combo : il retombe à 1 si on n'enchaîne pas
    if (this.chronoCombo > 0) {
      this.chronoCombo--;
      if (this.chronoCombo === 0) this.combo = 1;
    }

    // --- survie : 1 point par seconde en mode infini
    if (this.niveau.objectif.type === "infini" && this.frames % 60 === 0) {
      this.score += this.multiplicateur;
    }

    this.verifierFin();
  }

  // la main (souris) et la lanterne qui pend dessous
  // (redéfini en 3D : c'est la Sorcière qui marche au clavier)
  mettreAJourLanterne() {
    if (mouseX !== 0 || mouseY !== 0) {
      this.lanterne.set(constrain(mouseX, 0, width), constrain(mouseY, limiteHaut + 15, height));
    }
    this.porteur.applyBehaviors(this.lanterne);
    this.porteur.update();
  }

  // -------------------------------------------------------------------
  //  Apparitions au hasard (feux follets, corbeaux, mains, boss)
  // -------------------------------------------------------------------
  apparitions() {
    let n = this.niveau;
    // difficulté qui monte avec le temps en mode infini
    let difficulte = n.objectif.type === "infini" ? 1 + this.frames / 3600 * 0.4 : 1;

    // feux follets : une chance par frame (taux par minute / 3600)
    if (n.folletsParMinute > 0 && this.follets.length < 7 && random() < n.folletsParMinute / 3600) {
      this.ajouterFollet(random() < 0.1);
    }

    // mains de zombies (pas dans le mode 3D)
    if (!this.monde3D && n.mainsParMinute > 0 && random() < (n.mainsParMinute * difficulte) / 3600) {
      this.ajouterMain();
    }

    // corbeaux
    let maxCorbeaux = this.monde3D ? 0 : floor(n.corbeauxMax * difficulte);
    if (maxCorbeaux > 0) {
      this.chronoCorbeau--;
      let nbCorbeaux = this.ennemis.filter((e) => e instanceof Corbeau).length;
      if (this.chronoCorbeau <= 0 && nbCorbeaux < maxCorbeaux) {
        this.ajouterCorbeau(random(width), -20);
        this.chronoCorbeau = floor(n.corbeauxIntervalle / difficulte);
      }
    }

    // boss du niveau IV
    if (this.chronoBoss > 0) {
      this.chronoBoss--;
      if (this.chronoBoss === 0) this.invoquerBoss();
    }
    // le spectre revient toutes les 3 minutes en mode infini
    if (this.prochainBossInfini > 0 && this.frames >= this.prochainBossInfini) {
      if (!this.ennemis.some((e) => e instanceof Ennemi)) this.invoquerBoss();
      this.prochainBossInfini += 180 * 60;
    }
  }

  ajouterFollet(dore = false) {
    let x = random(ZONE.x0 + 80, ZONE.x1 - 80);
    let y = random(ZONE.y0 + 40, ZONE.y1 - 60);
    this.follets.push(new FeuFollet(x, y, dore, this.niveau.peurFollets));
  }

  ajouterMain() {
    // pas trop près de la lanterne : on laisse une chance au joueur
    for (let essai = 0; essai < 20; essai++) {
      let x = random(ZONE.x0 + 60, ZONE.x1 - 60);
      let y = random(ZONE.y0 + 40, ZONE.y1 - 30);
      if (dist(x, y, this.lanterne.x, this.lanterne.y) > 90 && !this.positionDansUnObstacle(x, y, 20)) {
        this.mains.push(new MainZombie(x, y));
        return;
      }
    }
  }

  // créature invoquée par le Spectre (redéfini en 3D)
  ajouterInvocation(c) {
    c.colere = this.colere;
    this.ennemis.push(c);
  }

  ajouterCorbeau(x, y) {
    let c = new Corbeau(x, y);
    c.colere = this.colere;
    this.ennemis.push(c);
  }

  invoquerBoss() {
    let x = (ZONE.x0 + ZONE.x1) / 2 + random(-200, 200);
    let y = ZONE.y0 + 90;
    let boss = new Ennemi(x, y, true, this.niveau.pvBoss);
    boss.colere = this.colere;
    this.ennemis.push(boss);
    this.annoncer("LE SPECTRE SORT DU MANOIR", "Tenez ESPACE pour cracher du venin", "#d8f0ff", 180);
    this.sons.criSpectre();
    this.secousse = 12;
  }

  // mode libre : touche "e" (exactement le sujet)
  faireApparaitreEnnemi() {
    if (this.ennemis.length > 0) return;
    let x, y, essais = 0;
    do {
      x = random(ZONE.x0 + 100, ZONE.x1 - 100);
      y = random(ZONE.y0 + 80, ZONE.y1 - 80);
      essais++;
    } while (this.positionDansUnObstacle(x, y, 60) && essais < 50);
    this.ennemis.push(new Ennemi(x, y, false));
    this.modeAvantAttaque = this.mode;
    this.textes.push(new TexteFlottant(x, y - 70, "LE SPECTRE SORT DU MANOIR...", "#ff3b3b", 28, 100));
  }

  // -------------------------------------------------------------------
  //  Vipères + crachats de venin
  // -------------------------------------------------------------------
  mettreAJourViperesEtTirs() {
    let vivants = this.ennemis.filter((e) => !e.estMort());

    // choix du mode réel de cette frame
    if (this.libre) {
      // sujet : quand l'ennemi est là, les vipères s'arrêtent et tirent
      this.crache = vivants.length > 0;
    } else {
      // niveaux : on crache en tenant ESPACE (si la jauge le permet)
      let veutCracher = keyIsDown(32) && vivants.length > 0;
      if (this.venin < 1) this.crache = false;
      else if (veutCracher && (this.crache || this.venin > 15)) this.crache = true;
      else this.crache = false;
    }
    this.modeEffectif = this.crache ? "attaque" : this.mode;

    let tousObstacles = this.obstaclesActifs();
    let menaces = this.nuee;
    for (let i = 0; i < this.viperes.length; i++) {
      let v = this.viperes[i];
      v.applyBehaviors(this.modeEffectif, i, this.viperes, this.lanterne, tousObstacles,
        limiteHaut, menaces, this.meteo.vent);
      v.update();

      // tir sur l'ennemi le plus proche de cette vipère
      if (this.crache) {
        let cible = this.plusProche(v.pos, vivants);
        let tir = v.tirer(cible);
        if (tir !== null) {
          this.missiles.push(...tir);
          if (!this.libre) this.venin = max(0, this.venin - 2.2);
          if (random() < 0.3) this.sons.crachat();
        }
      }
    }
    if (!this.crache) this.venin = min(100, this.venin + 0.35);

    // crachats
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      let m = this.missiles[i];
      m.applyBehaviors(tousObstacles, this.meteo.vent);
      if (m.mort) {
        this.missiles.splice(i, 1);
        continue;
      }
      m.update();
      if (m.toucheCible()) {
        m.cible.touche(m.degats);
        this.appliquerVenin(m.cible, m);
        this.sons.toucheEnnemi();
        if (m.cible instanceof Ennemi && !this.libre) this.score += 2 * this.multiplicateur;
        if (m.cible instanceof Ennemi) {
          this.textes.push(new TexteFlottant(m.cible.pos.x + random(-15, 15), m.cible.pos.y - 30, "-1", "#9dff5a", 20, 35));
        }
        this.missiles.splice(i, 1);
      } else if (m.mort || m.heurteObstacle(tousObstacles)) {
        this.missiles.splice(i, 1);
      }
    }
  }

  // -------------------------------------------------------------------
  //  Ennemis : spectre(s) et corbeaux
  // -------------------------------------------------------------------
  mettreAJourEnnemis() {
    this.mettreAJourAfflictions(this.ennemis);
    let tousObstacles = this.obstaclesActifs();
    for (let e of this.ennemis) {
      if (e instanceof Ennemi) {
        e.applyBehaviors(tousObstacles, limiteHaut, this.libre ? [] : this.viperes);
        e.update();
        let res = e.agir(this.viperes, limiteHaut);
        this.ectoplasmes.push(...res.projectiles);
        for (let c of res.invocations) this.ajouterInvocation(c);
        if (res.teleporte) this.secousse = 6;
        // toucher le spectre est mortel pour une vipère
        // (au plus une vipère toutes les 45 frames)
        if (e.estBoss && e.fondu === 0 && e.delaiContact <= 0) {
          for (let v of this.viperes) {
            if (p5.Vector.dist(e.pos, v.pos) < e.r * 0.8 + v.r) {
              this.blesserVipere(v);
              e.delaiContact = 45;
              break;
            }
          }
        }
      } else {
        e.applyBehaviors(this.viperes, limiteHaut);
        e.update();
        for (let v of this.viperes) {
          if (e.attaque(v)) {
            this.blesserVipere(v);
            e.remonter();
            break;
          }
        }
      }
    }

    // ennemis vaincus
    for (let i = this.ennemis.length - 1; i >= 0; i--) {
      let e = this.ennemis[i];
      if (!e.estMort()) continue;
      this.ennemis.splice(i, 1);
      this.ennemisVaincus++;
      if (e instanceof Corbeau) {
        this.gagner(30, e.pos.x, e.pos.y, "#ffb060", true);
        this.sons.corbeauMort();
      } else {
        this.spectreVaincu = true;
        this.textes.push(new TexteFlottant(e.pos.x, e.pos.y, "SPECTRE EXORCISÉ !", "#7affd9", 44, 140));
        this.secousse = 15;
        this.ectoplasmes = [];
        if (!this.libre) {
          this.gagner(1000, e.pos.x, e.pos.y + 50, "#7affd9", false);
          if (this.niveau.objectif.type === "boss") this.fin(true, "Le Spectre est exorcisé !");
        }
      }
      this.missiles = this.missiles.filter((m) => m.cible !== e);
    }
  }

  mettreAJourProjectilesEnnemis() {
    let tousObstacles = this.obstaclesActifs();
    for (let i = this.ectoplasmes.length - 1; i >= 0; i--) {
      let p = this.ectoplasmes[i];
      p.applyBehaviors();
      p.update();
      let detruit = p.mort || p.heurteObstacle(tousObstacles);
      if (!detruit) {
        for (let v of this.viperes) {
          if (p.touche(v)) {
            this.blesserVipere(v);
            detruit = true;
            break;
          }
        }
      }
      if (detruit) this.ectoplasmes.splice(i, 1);
    }
    this.retirerViperesMortes();
  }

  // -------------------------------------------------------------------
  //  Feux follets (âmes à récolter)
  // -------------------------------------------------------------------
  mettreAJourFollets() {
    let ramasseurs = this.niveau.teteSeuleRamasse ? this.viperes.slice(0, 1) : this.viperes;
    for (let i = this.follets.length - 1; i >= 0; i--) {
      let f = this.follets[i];
      f.applyBehaviors(this.viperes, limiteHaut, this.meteo.vent);
      f.update();
      let attrape = ramasseurs.some((v) => f.estAttrapePar(v));
      if (attrape) {
        this.follets.splice(i, 1);
        this.ames += f.dore ? 3 : 1;
        // combo : il faut ramasser la suivante en moins de 4 secondes
        this.combo = min(8, this.combo + 1);
        this.meilleurCombo = max(this.meilleurCombo, this.combo);
        this.chronoCombo = 240;
        this.gagner(f.dore ? 50 : 10, f.pos.x, f.pos.y, f.dore ? "#ffd75a" : "#9fe8ff", true);
        this.sons.ramasser(this.combo);
        // toutes les 10 âmes, un œuf éclot : une vipère de plus
        if (floor(this.ames / 10) > floor((this.ames - (f.dore ? 3 : 1)) / 10)) {
          let reine = this.viperes[0];
          if (reine) this.viperes.push(new Vipere(reine.pos.x, reine.pos.y, false));
          this.annoncer("UN ŒUF ÉCLOT", "+1 vipère", "#9fe070", 100);
        }
      } else if (f.estEteint()) {
        this.follets.splice(i, 1);
      }
    }
  }

  // -------------------------------------------------------------------
  //  Mains de zombies (obstacles mobiles qui attrapent)
  // -------------------------------------------------------------------
  mettreAJourMains() {
    for (let i = this.mains.length - 1; i >= 0; i--) {
      let m = this.mains[i];
      m.update();
      for (let v of this.viperes) {
        // les vipères spectrales ne peuvent pas être attrapées
        if (!v.espece.fantome && m.attrape(v)) this.blesserVipere(v);
      }
      if (m.disparue) this.mains.splice(i, 1);
    }
    this.retirerViperesMortes();
  }

  // -------------------------------------------------------------------
  //  Ambiance : brume, chauves-souris, nuée, textes, bannière
  // -------------------------------------------------------------------
  mettreAJourAmbiance() {
    for (let b of this.brumes) {
      b.applyBehaviors(this.meteo.vent);
      b.update();
      b.edges();
    }
    // en 3D, la nuée vole au-dessus de toute la cour
    let ciel = this.monde3D ? { x: ZONE.x0, y: ZONE.y0 - 300, w: ZONE.x1 - ZONE.x0, h: ZONE.y1 - ZONE.y0 } : null;
    for (let c of this.chauvesSouris) {
      c.applyBehaviors(limiteHaut, this.chauvesSouris, ciel);
      c.update();
    }
    for (let p of this.penitents) {
      p.applyBehaviors(this.chemin, this.penitents, this.obstacles);
      p.update();
    }
    for (let i = this.nuee.length - 1; i >= 0; i--) {
      let c = this.nuee[i];
      c.applyBehaviors(limiteHaut);
      c.update();
      if (c.partie) this.nuee.splice(i, 1);
    }
    for (let i = this.textes.length - 1; i >= 0; i--) {
      let t = this.textes[i];
      t.applyBehaviors();
      t.update();
      if (t.estFini()) this.textes.splice(i, 1);
    }
    if (this.banniere !== null) {
      this.banniere.vie--;
      if (this.banniere.vie <= 0) this.banniere = null;
    }
    for (let i = this.particules.length - 1; i >= 0; i--) {
      let p = this.particules[i];
      p.applyBehaviors();
      p.update();
      if (p.estFinie()) this.particules.splice(i, 1);
    }
    if (this.particules.length > 900) this.particules.splice(0, this.particules.length - 900);
  }

  // -------------------------------------------------------------------
  //  Venin spécial des essaims : brûlure (feu) et ralentissement (marais)
  // -------------------------------------------------------------------
  appliquerVenin(e, m) {
    if (m.brulure) e.brulure = 180;
    if (m.poison) {
      e.ralenti = 150;
      if (random() < 0.3) {
        this.particules.push(new Particule(e.pos.x, e.pos.y + 6, "#7a9a10", "tache", { taille: 10, vie: 300 }));
      }
    }
  }

  // à chaque frame : la brûlure fait 1 dégât toutes les 30 frames,
  // le ralentissement décompte (les ennemis lisent "ralenti" pour
  // diviser leur maxSpeed par 2)
  mettreAJourAfflictions(liste) {
    for (let e of liste) {
      if (e.brulure > 0) {
        e.brulure--;
        if (e.brulure % 30 === 0) e.touche(1);
        if (frameCount % 4 === 0) {
          this.particules.push(new Particule(e.pos.x + random(-6, 6), e.pos.y - 10, random(["#ff7020", "#ffb040", "#ff3010"]), "eclat",
            { vitesse: random(0.5, 1.5), gravite: -0.08, vie: 25 }));
        }
      }
      if (e.ralenti > 0) {
        e.ralenti--;
        if (frameCount % 10 === 0) {
          this.particules.push(new Particule(e.pos.x, e.pos.y - 4, "#b0e030", "eclat", { vitesse: 0.5, gravite: 0.1, vie: 20 }));
        }
      }
    }
  }

  // -------------------------------------------------------------------
  //  Dégâts, score, fin
  // -------------------------------------------------------------------
  blesserVipere(v) {
    if (v.mort || v.invulnerable > 0) return;
    // vipères spectrales : une chance d'esquiver le coup
    if (v.espece.esquive > 0 && random() < v.espece.esquive) {
      v.invulnerable = 30;
      this.textes.push(new TexteFlottant(v.pos.x, v.pos.y - 10, "esquive", "#bfefff", 14, 30));
      return;
    }
    let meurt = v.blesser();
    // l'Hydre : une vipère qui meurt se divise en deux petites
    if (meurt && v.peutSeDiviser) {
      for (let k = 0; k < 2; k++) {
        let petite = new Vipere(v.pos.x + random(-8, 8), v.pos.y + random(-8, 8), false);
        petite.appliquerEspece(v.espece);
        petite.r *= 0.7;
        petite.peutSeDiviser = false;
        petite.invulnerable = 60;
        this.aAjouter.push(petite);
      }
      this.textes.push(new TexteFlottant(v.pos.x, v.pos.y - 20, "DIVISION !", "#40c0e0", 18, 50));
    }
    this.secousse = max(this.secousse, 4);
    if (meurt) {
      this.viperesPerdues++;
      this.combo = 1;
      this.chronoCombo = 0;
      this.textes.push(new TexteFlottant(v.pos.x, v.pos.y, "✝", "#dddddd", 22, 60));
      this.sons.viperePerdue();
    } else if (v.estReine && this.niveau.reineFragile) {
      this.textes.push(new TexteFlottant(v.pos.x, v.pos.y - 20, "REINE : " + v.pv + " PV", "#ff5050", 20, 70));
    }
  }

  retirerViperesMortes() {
    let reineMorte = this.viperes.length > 0 && this.viperes[0].mort;
    this.viperes = this.viperes.filter((v) => !v.mort);
    if (this.aAjouter.length > 0) {
      this.viperes.push(...this.aAjouter);
      this.aAjouter = [];
    }
    if (reineMorte) {
      if (this.niveau.reineFragile) {
        this.fin(false, "La Reine est tombée...");
      } else if (this.viperes.length > 0) {
        // une nouvelle Reine prend la tête du groupe
        this.viperes[0].devenirReine();
        this.annoncer("LA REINE EST MORTE", "Vive la Reine !", "#ff5050", 120);
      }
    }
  }

  // ajoute des points (avec combo et multiplicateur) + texte flottant
  gagner(points, x, y, couleur, avecCombo) {
    let total = round(points * this.multiplicateur * (avecCombo ? this.combo : 1));
    this.score += total;
    let texte = "+" + total + (avecCombo && this.combo > 1 ? "  x" + this.combo : "");
    this.textes.push(new TexteFlottant(x, y - 10, texte, couleur, 20 + min(this.combo, 6) * 2, 60));
  }

  secondes() {
    return floor(this.frames / 60);
  }

  tempsRestant() {
    return this.niveau.duree > 0 ? max(0, this.niveau.duree - this.frames / 60) : null;
  }

  verifierFin() {
    if (this.termine || this.libre) return;
    let obj = this.niveau.objectif;
    if (this.viperes.length === 0) {
      this.fin(obj.type === "infini", "Toutes vos vipères ont péri.");
      return;
    }
    if (obj.type === "collecte" && this.ames >= obj.cible) {
      this.fin(true, "Toutes les âmes sont récoltées !");
      return;
    }
    let reste = this.tempsRestant();
    if (reste !== null && reste <= 0) {
      if (obj.type === "survie") this.fin(true, "La Reine a survécu à la nuit !");
      else this.fin(false, "Le temps est écoulé.");
    }
  }

  fin(victoire, raison) {
    if (this.termine) return;
    this.termine = true;
    this.victoire = victoire;
    this.raison = raison;
    let obj = this.niveau.objectif.type;
    let nbV = this.viperes.length;
    this.bonus = [];

    if (victoire) {
      if (obj === "collecte") {
        this.bonus.push(["Temps restant", floor(this.tempsRestant()) * 10]);
        this.bonus.push(["Vipères en vie", nbV * 15]);
      } else if (obj === "survie") {
        this.bonus.push(["Vipères en vie", nbV * 30]);
        this.bonus.push(["PV de la Reine", (this.viperes[0] ? this.viperes[0].pv : 0) * 100]);
      } else if (obj === "invasion") {
        this.bonus.push(["Vipères en vie", nbV * 60]);
        this.bonus.push(["Niveau atteint", this.niveauJoueur * 100]);
      } else if (obj === "boss") {
        this.bonus.push(["Vipères en vie", nbV * 40]);
        this.bonus.push(["Rapidité", max(0, 240 - this.secondes()) * 5]);
      }
      this.bonus.push(["Meilleur combo", (this.meilleurCombo - 1) * 25]);
      for (let b of this.bonus) this.score += b[1];
      this.sons.victoire();
    } else {
      this.sons.defaite();
    }
    // en mode infini on garde toujours le score
    this.etoiles = victoire || obj === "infini" || obj === "invasion" ? this.niveau.etoilesPour(this.score) : 0;
  }

  // -------------------------------------------------------------------
  //  Événements aléatoires (appelés par GestionnaireEvenements)
  // -------------------------------------------------------------------
  debutEvenement(id, def) {
    this.annoncer(def.nom, def.texte, def.couleur, 170);
    this.sons.evenement();
    switch (id) {
      case "lune_sang":
        this.cibleLune = 1;
        this.multiplicateur = 2;
        this.reglerColere(1.35);
        break;
      case "tombes":
        for (let i = 0; i < floor(random(4, 7)); i++) this.ajouterMain();
        break;
      case "nuee": {
        let deGauche = random() < 0.5;
        for (let i = 0; i < 18; i++) {
          let x = deGauche ? random(-200, -20) : random(width + 20, width + 200);
          this.nuee.push(new ChauveSouris(x, random(limiteHaut + 30, height - 30), true));
        }
        break;
      }
      case "lanterne":
        this.cibleObscurite = 1;
        break;
      case "ames":
        for (let i = 0; i < 8; i++) this.ajouterFollet(i === 0);
        break;
      case "manoir":
        this.manoirFlash = 1;
        this.secousse = 8;
        for (let i = 0; i < 3; i++) this.ajouterCorbeau(width / 2 + random(-250, 250), limiteHaut * 0.4);
        break;
      case "visage":
        this.cibleVisage = 1;
        break;
    }
  }

  finEvenement(id) {
    if (id === "lune_sang") {
      this.cibleLune = 0;
      this.multiplicateur = 1;
      this.reglerColere(1);
    } else if (id === "lanterne") {
      this.cibleObscurite = 0;
    } else if (id === "visage") {
      this.cibleVisage = 0;
    }
  }

  reglerColere(c) {
    this.colere = c;
    for (let e of this.ennemis) e.colere = c;
  }

  annoncer(titre, texte, couleur, duree) {
    this.banniere = { titre, texte, couleur, vie: duree, duree };
  }

  // -------------------------------------------------------------------
  //  Clavier / souris (appelés par sketch.js)
  // -------------------------------------------------------------------
  touche(k) {
    let modeDemande = null;
    if (k === "s") modeDemande = "snake";
    else if (k === "n") modeDemande = "normal";
    else if (k === "l") modeDemande = "leader";

    if (modeDemande !== null && this.niveau.modeImpose === null) {
      this.mode = modeDemande;
    }
    if (this.libre) {
      if (k === "e") this.faireApparaitreEnnemi();
      else if (k === "v") this.viperes.push(new Vipere(this.lanterne.x, this.lanterne.y, false));
    }
  }

  clic(x, y) {
    // mode libre : un clic ajoute un obstacle (comme dans le sujet)
    if (this.libre && y > limiteHaut + 20 && !this.positionDansUnObstacle(x, y, 10)) {
      this.obstacles.push(new Obstacle(x, y, random(30, 45) * echelleProfondeur(y)));
      this.obstacles.sort((a, b) => a.pos.y - b.pos.y);
    }
  }

  // -------------------------------------------------------------------
  //  Outils
  // -------------------------------------------------------------------
  creerObstacles(n) {
    let essais = 0;
    while (this.obstacles.length < n && essais < 800) {
      essais++;
      let x = random(ZONE.x0 + 80, ZONE.x1 - 80);
      let y = random(ZONE.y0 + 50, ZONE.y1 - 40);
      let r = random(30, 48) * echelleProfondeur(y);
      let loinDuCentre = dist(x, y, (ZONE.x0 + ZONE.x1) / 2, (ZONE.y0 + ZONE.y1) / 2) > 140;
      if (loinDuCentre && !this.positionDansUnObstacle(x, y, r + 45)) {
        this.obstacles.push(new Obstacle(x, y, r));
      }
    }
    // ceux du fond sont dessinés en premier
    this.obstacles.sort((a, b) => a.pos.y - b.pos.y);
  }

  positionDansUnObstacle(x, y, marge) {
    for (let o of this.obstacles) {
      if (dist(x, y, o.pos.x, o.pos.y) < o.r + marge) return true;
    }
    return false;
  }

  // obstacles fixes + mains de zombies (obstacles mobiles)
  obstaclesActifs() {
    return this.mains.length > 0 ? this.obstacles.concat(this.mains) : this.obstacles;
  }

  plusProche(pos, liste) {
    let meilleur = liste[0];
    let dMin = Infinity;
    for (let e of liste) {
      let d = p5.Vector.dist(pos, e.pos);
      if (d < dMin) {
        dMin = d;
        meilleur = e;
      }
    }
    return meilleur;
  }

  // état transmis au décor 3D
  etatDecor() {
    return {
      eclair: this.meteo.eclair,
      luneDeSang: this.luneDeSang,
      visage: this.visage,
      manoirFlash: this.manoirFlash,
    };
  }

  // ===================================================================
  //  DESSIN
  // ===================================================================
  dessiner() {
    for (let c of this.chauvesSouris) c.show();
    this.chemin.show();
    for (let o of this.obstacles) o.show();
    for (let p of this.penitents) p.show();
    for (let m of this.mains) m.show();
    for (let f of this.follets) f.show();
    for (let e of this.ennemis) if (e instanceof Ennemi) e.show();

    for (let v of this.viperes) v.show();
    // en mode snake, la tête est redessinée par-dessus la chaîne
    if (this.modeEffectif === "snake" && this.viperes.length > 0) this.viperes[0].show();

    for (let m of this.missiles) m.show();
    for (let p of this.ectoplasmes) p.show();
    for (let p of this.particules) p.show();
    for (let e of this.ennemis) if (e instanceof Corbeau) e.show();
    for (let c of this.nuee) c.show();

    for (let b of this.brumes) b.show(this.meteo.densiteBrume);
    this.meteo.dessinerParticules();
    for (let t of this.textes) t.show();

    this.porteur.dessinerBras();
    if (!Vehicle.debug) this.dessinerObscurite();
    this.dessinerLanterne();
    this.meteo.dessinerEclair();

    // teinte rouge pendant la lune de sang
    if (this.luneDeSang > 0.01) {
      push();
      noStroke();
      fill(150, 0, 0, 45 * this.luneDeSang);
      rect(0, 0, width, height);
      pop();
    }
  }

  // voile sombre avec un "trou" de lumière autour de la lanterne
  // force de la flamme, de 0 à 1 (L'Invasion la fait baisser)
  ratioFlamme() {
    return 1;
  }

  dessinerObscurite() {
    let ctx = drawingContext;
    // la lumière vient de la lanterne qui se balance
    let x = this.porteur.pos.x;
    let y = this.porteur.pos.y;
    // quand la lanterne vacille, le cercle de lumière rétrécit et tremble
    let vacille = this.obscurite > 0.1 && random() < 0.08 * this.obscurite ? 0.5 : 1;
    let f = this.ratioFlamme();
    let rayon = (340 - 190 * this.obscurite) * vacille * (0.4 + 0.6 * f) + random(-6, 6);
    let bord = 0.6 + 0.33 * this.obscurite;

    let gradient = ctx.createRadialGradient(x, y, 40, x, y, max(80, rayon));
    gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
    gradient.addColorStop(0.6, `rgba(2, 0, 10, ${0.35 + 0.3 * this.obscurite})`);
    gradient.addColorStop(1, `rgba(2, 0, 10, ${bord})`);
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    let lueur = ctx.createRadialGradient(x, y, 0, x, y, 160);
    lueur.addColorStop(0, "rgba(255, 170, 70, 0.18)");
    lueur.addColorStop(1, "rgba(255, 170, 70, 0)");
    ctx.save();
    ctx.fillStyle = lueur;
    ctx.fillRect(x - 160, y - 160, 320, 320);
    ctx.restore();
  }

  dessinerLanterne() {
    this.porteur.dessinerLampe(this.ratioFlamme() * (1 - this.obscurite * 0.4));
  }
}
