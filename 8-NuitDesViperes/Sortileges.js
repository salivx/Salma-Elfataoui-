// =====================================================================
//  sortileges.js — class Sortileges
//  Le gestionnaire des 3 sorts choisis dans le Grimoire (touches E, R,
//  F). Il lance les sorts, fait vivre ce qu'ils créent (corbeaux,
//  leurres, vortex, feux follets, épines, marionnettes) et applique
//  leurs effets aux morts. Ce n'est pas un élément animé : tout ce qui
//  bouge est un Vehicle (Freux, Leurre, Vortex, FeuMenteur, Obstacle).
// =====================================================================
class Sortileges {
  constructor(partie, ids) {
    this.partie = partie;
    // les 3 emplacements : le sort et son temps de recharge (frames)
    this.slots = ids.map((id) => ({ def: Grimoire.parId(id), recharge: 0 }));
    this.freux = [];
    this.leurres = [];
    this.vortex = [];
    this.follets = [];
    this.epines = []; // { obstacles, chrono }
    this.marionnettes = [];
  }

  // durée de recharge d'un sort, en frames (la Crypte peut la réduire)
  dureeRecharge(def) {
    return floor(def.recharge * 60 * (this.partie.facteurRecharge || 1));
  }

  // touche E / R / F -> emplacement 0 / 1 / 2
  lancer(i) {
    let slot = this.slots[i];
    if (!slot || slot.recharge > 0) return;
    let p = this.partie;
    let s = p.sorciere;
    let devant = (d) => p5.Vector.add(s.pos, s.direction.copy().mult(d));
    let ok = true;
    switch (slot.def.id) {
      case "corbeaux":
        for (let k = 0; k < 14; k++) this.freux.push(new Freux(s.pos.x + random(-30, 30), s.pos.y + random(-30, 30)));
        p.sons.corbeauMort();
        break;
      case "onde":
        ok = this.onde();
        break;
      case "leurre":
        this.leurres.push(new Leurre(s.pos.x, s.pos.y));
        p.sons.criSpectre();
        break;
      case "vortex": {
        let c = devant(240);
        this.vortex.push(new Vortex(c.x, c.y));
        p.sons.evenement();
        break;
      }
      case "epines":
        this.murEpines(devant(130), s.direction);
        break;
      case "follet":
        this.feuFollet(devant(260));
        break;
      case "marionnette":
        ok = this.marionnette();
        break;
      case "serpent":
        ok = this.serpent();
        break;
    }
    if (!ok) return;
    slot.recharge = this.dureeRecharge(slot.def);
    p.inclinaison = max(p.inclinaison, 0.04);
    p.textes.push(new TexteFlottant(s.pos.x, s.pos.y - 20, slot.def.nom.toUpperCase(), slot.def.couleur, 22, 60));
  }

  // ---- ONDE DE CHOC (flee) : étourdit, blesse et repousse
  onde() {
    let p = this.partie;
    let s = p.sorciere;
    p.flashEcran = 1;
    p.secousse = 10;
    p.ondes.push(new Onde(s.pos.x, s.pos.y, 300, 0));
    for (let e of p.horde.concat(p.ennemis)) {
      if (p5.Vector.dist(e.pos, s.pos) > 300) continue;
      e.etourdi = e instanceof Ennemi ? 45 : 130;
      e.touche(2, p5.Vector.sub(e.pos, s.pos));
      if (e instanceof Goule) {
        e.recul = 14;
        e.applyForce(e.flee(s.pos).mult(30));
        e.revele = 60;
      }
    }
    p.sons.explosion();
    return true;
  }

  // ---- MUR D'ÉPINES (évitement d'obstacles) : 7 ronces en arc
  murEpines(centre, direction) {
    let p = this.partie;
    let cote = createVector(-direction.y, direction.x);
    let obstacles = [];
    for (let k = -3; k <= 3; k++) {
      let pos = p5.Vector.add(centre, cote.copy().mult(k * 34)).add(direction.copy().mult(abs(k) * -8));
      let o = new Obstacle(pos.x, pos.y, 18, "epines");
      obstacles.push(o);
      p.obstacles.push(o);
    }
    this.epines.push({ obstacles, chrono: 10 * 60 });
    p.sons.souffle(0.6, "lowpass", 900, 200, 0.3, 1, 0.4);
  }

  // ---- FEU FOLLET MENTEUR (path following)
  feuFollet(centre) {
    let p = this.partie;
    let f = new FeuMenteur(p.sorciere.pos.x, p.sorciere.pos.y, centre);
    this.follets.push(f);
    for (let g of p.horde) {
      if (g.type === "brute" || p5.Vector.dist(g.pos, p.sorciere.pos) > 450) continue;
      g.cheminLeurre = f.chemin;
      g.chronoLeurre = 8 * 60;
    }
    p.sons.ramasser(4);
  }

  // ---- MARIONNETTE (leader following) : on possède le mort repéré le
  // plus proche ; les morts autour le suivent (point "behind")
  marionnette() {
    let p = this.partie;
    let s = p.sorciere;
    let chef = null;
    let dMin = 450;
    for (let g of p.horde) {
      let d = p5.Vector.dist(g.pos, s.pos);
      if (g.revele > 0 && g.type !== "brute" && d < dMin) {
        dMin = d;
        chef = g;
      }
    }
    if (chef === null) return false;
    chef.marionnette = 8 * 60;
    chef.chasseFlamme = false;
    // il part loin de la Sorcière
    let loin = p5.Vector.add(s.pos, p5.Vector.sub(chef.pos, s.pos).setMag(900));
    chef.pointFuite = createVector(constrain(loin.x, ZONE.x0 + 50, ZONE.x1 - 50), constrain(loin.y, ZONE.y0 + 50, ZONE.y1 - 50));
    for (let g of p.horde) {
      if (g !== chef && p5.Vector.dist(g.pos, chef.pos) < 380) {
        g.chef = chef;
        g.chasseFlamme = false;
      }
    }
    this.marionnettes.push(chef);
    p.sons.voix(300, 200, 1.2, [[700, 4, 1], [1100, 5, 0.5]], 0.15, 6, 20, "triangle", 0.8);
    return true;
  }

  // ---- SERPENT GÉANT (snake + pursue) : l'essaim charge en serpent
  serpent() {
    let p = this.partie;
    let cible = p.cibleDevant(600);
    if (!cible) return false;
    p.modeCommande = "serpent";
    p.cibleCharge = cible;
    p.chronoCommande = 6 * 60;
    p.sons.horde();
    return true;
  }

  // -------------------------------------------------------------------
  //  Chaque frame
  // -------------------------------------------------------------------
  mettreAJour() {
    let p = this.partie;
    for (let slot of this.slots) if (slot.recharge > 0) slot.recharge--;

    // corbeaux (boids)
    for (let i = this.freux.length - 1; i >= 0; i--) {
      let f = this.freux[i];
      let cible = p.grille.plusProche(f.pos, 450);
      f.applyBehaviors(this.freux, cible, p.sorciere);
      f.update();
      if (cible && f.delaiCoup === 0 && p5.Vector.dist(f.pos, cible.pos) < cible.r + 10) {
        p.frapper(cible, 2, f.vel);
        f.delaiCoup = 25;
      }
      if (f.vie <= 0) this.freux.splice(i, 1);
    }

    // leurres (evade)
    for (let i = this.leurres.length - 1; i >= 0; i--) {
      let l = this.leurres[i];
      l.applyBehaviors(p.grille.plusProche(l.pos, 300));
      l.update();
      if (l.vie <= 0) {
        this.exploser(l.pos, 140, 6, "#d0f0ff");
        this.leurres.splice(i, 1);
      }
    }

    // vortex (arrive vers le centre, puis explosion)
    for (let i = this.vortex.length - 1; i >= 0; i--) {
      let v = this.vortex[i];
      v.update();
      for (let g of p.grilleHorde.voisins(v.pos, v.rayon)) {
        if (p5.Vector.dist(g.pos, v.pos) > v.rayon) continue;
        g.applyForce(g.arrive(v.pos).mult(g.type === "brute" ? 2 : 4));
        g.revele = max(g.revele || 0, 10);
      }
      if (v.explose()) {
        this.exploser(v.pos, v.rayonExplosion, 12, "#c070ff");
        this.vortex.splice(i, 1);
      }
    }

    // feux follets (path following) + cercle de feu
    for (let i = this.follets.length - 1; i >= 0; i--) {
      let f = this.follets[i];
      f.applyBehaviors();
      f.update();
      if (p.frames % 20 === 0) {
        for (let g of p.grilleHorde.voisins(f.centre, 140)) {
          let d = p5.Vector.dist(g.pos, f.centre);
          if (d > 60 && d < 135) p.frapper(g, 2);
        }
      }
      if (f.vie <= 0) {
        for (let g of p.horde) if (g.cheminLeurre === f.chemin) g.cheminLeurre = null;
        this.follets.splice(i, 1);
      }
    }
    for (let g of p.horde) {
      if (g.cheminLeurre && --g.chronoLeurre <= 0) g.cheminLeurre = null;
    }

    // épines : elles blessent ce qui les frôle, puis disparaissent
    for (let i = this.epines.length - 1; i >= 0; i--) {
      let mur = this.epines[i];
      mur.chrono--;
      if (p.frames % 30 === 0) {
        for (let o of mur.obstacles) {
          for (let g of p.grilleHorde.voisins(o.pos, o.r + 20)) {
            if (p5.Vector.dist(g.pos, o.pos) < o.r + g.r + 4) p.frapper(g, 1);
          }
        }
      }
      if (mur.chrono <= 0) {
        p.obstacles = p.obstacles.filter((o) => !mur.obstacles.includes(o));
        this.epines.splice(i, 1);
      }
    }

    // marionnettes : à la fin, elles explosent au milieu de leur troupe
    for (let i = this.marionnettes.length - 1; i >= 0; i--) {
      let chef = this.marionnettes[i];
      if (chef.estMort() || chef.marionnette <= 0) {
        if (!chef.estMort()) {
          chef.pv = 0;
          this.exploser(chef.pos, 150, 10, "#ff80c0");
        }
        for (let g of p.horde) if (g.chef === chef) g.chef = null;
        this.marionnettes.splice(i, 1);
      }
    }
  }

  // explosion de sort : dégâts de zone + éclats + son
  exploser(pos, rayon, degats, couleur) {
    let p = this.partie;
    for (let e of p.grille.voisins(pos, rayon)) {
      if (!e.estMort() && p5.Vector.dist(e.pos, pos) < rayon) p.frapper(e, degats, p5.Vector.sub(e.pos, pos));
    }
    p.exploser(pos.x, pos.y - 10, couleur, 26);
    p.ondes.push(new Onde(pos.x, pos.y, rayon, 0));
    p.secousse = max(p.secousse, 9);
    p.sons.explosion();
  }

  // le mort a-t-il une cible imposée par un sort ? (sinon undefined)
  cibleImposee(g) {
    if (g.marionnette > 0) return null; // la marionnette ne mord personne
    if (g.chef && !g.chef.estMort()) return g.chef;
    for (let l of this.leurres) if (p5.Vector.dist(l.pos, g.pos) < 500) return l;
    return undefined;
  }

  dessiner3D(g) {
    for (let f of this.freux) f.show3D(g);
    for (let l of this.leurres) l.show3D(g);
    for (let v of this.vortex) v.show3D(g);
    for (let f of this.follets) f.show3D(g);
    // fils violets de la marionnette (elle est "tenue" par la magie)
    for (let chef of this.marionnettes) {
      g.push();
      g.noStroke();
      g.translate(chef.pos.x, -120, chef.pos.y);
      g.emissiveMaterial(200, 60, 140);
      g.fill(255, 120, 200, 150);
      g.cylinder(1, 200, 4, 1);
      g.translate(0, 95, 0);
      g.rotateX(HALF_PI);
      g.torus(16, 1.5, 16, 3);
      g.pop();
    }
  }
}
