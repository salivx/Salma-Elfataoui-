// =====================================================================
//  decor3D.js — class Decor3D
//  Le décor en VRAIE 3D : la cour d'un vieux manoir hanté.
//
//  Principe : la simulation (steering behaviors) reste en 2D, comme
//  dans le cours. Le décor est rendu en 3D (mode WEBGL de p5) dans un
//  canvas hors écran (createGraphics(w, h, WEBGL)), puis copié dans
//  une image 2D qu'on affiche en fond à chaque frame avec image().
//
//  Le décor est VIVANT : bougies qui vacillent, éclairs d'orage qui
//  illuminent la scène, lune de sang, visage à une fenêtre, et dans le
//  menu la caméra tourne autour du manoir.
//
//  Repère 3D (WEBGL) : x vers la droite, y vers le BAS (y négatif =
//  en hauteur), z vers la caméra. Le sol de la cour est le plan y = 0.
//  La façade du manoir est en z = -670, la caméra en z = +700.
//
//  Ce n'est pas un élément qui se déplace par steering : c'est la
//  scène fixe. Le seul élément animé, la caméra, est un Vehicle
//  (voir cameraParallaxe.js).
// =====================================================================
class Decor3D {
  // paramètres de la caméra (de base, sans la parallaxe)
  static OEIL = { x: 0, y: -430, z: 760 };
  static VISEE = { x: 0, y: -150, z: -300 };
  static FOV = Math.PI / 3.2;

  // dimensions du manoir
  static FACADE_Z = -670;

  // graine : chaque nuit (session) a son propre manoir (fenêtres
  // allumées, arbres, silhouettes...), mais il reste stable pendant
  // toute la session, même si on redimensionne la fenêtre.
  constructor(w, h, graine = 1888) {
    this.w = w;
    this.h = h;

    randomSeed(graine);
    noiseSeed(graine);

    // fenêtres peintes sur les façades (position 3D + type), remplies
    // par creerTextureFacade : on s'en sert pour les faire vaciller
    this.fenetres = [];

    this.g = createGraphics(w, h, WEBGL);
    this.g.pixelDensity(1);

    // textures peintes une seule fois (frontloading)
    this.pal = this.palette();
    this.texCiel = this.creerTextureCiel();
    this.texCour = this.creerTextureCour();
    this.texVisage = this.creerTextureVisage();
    this.preparerScene(); // façades, arbres... (redéfini par chaque lieu)
    // la fenêtre éteinte où apparaîtra le visage
    let eteintes = this.fenetres.filter((f) => f.type !== "allumee");
    this.fenetreVisage = eteintes.length > 0 ? random(eteintes) : this.fenetres[0];

    // dernière position de caméra rendue
    this.dernierRendu = null;

    randomSeed(); // on rend le hasard au reste du jeu
  }

  // -------------------------------------------------------------------
  //  Rendu : appelé à chaque frame avec la position de la caméra.
  //  Ne recalcule la 3D que si la caméra a bougé.
  // -------------------------------------------------------------------
  // etat : { eclair, luneDeSang, visage, manoirFlash, orbite }
  //   orbite = angle de la caméra qui tourne autour du manoir (menu),
  //            ou null en jeu (caméra fixe + parallaxe).
  // Pour les performances, la 3D est recalculée une frame sur deux
  // (assez pour faire vaciller les bougies), ou à chaque frame quand
  // la caméra tourne, ou tout de suite quand la caméra bouge.
  afficher(camera, etat = {}) {
    let cx = camera.pos.x + camera.decalageSecousse.x;
    let cy = camera.pos.y + camera.decalageSecousse.y;
    let aBouge =
      this.dernierRendu === null ||
      abs(cx - this.dernierRendu.x) > 0.3 ||
      abs(cy - this.dernierRendu.y) > 0.3;
    let animer = etat.forcer || etat.orbite != null || frameCount % 2 === 0 || (etat.eclair || 0) > 0;

    if (aBouge || animer) {
      this.rendre3D(cx, cy, etat);
      this.dernierRendu = { x: cx, y: cy };
    }
    image(this.g, 0, 0);
  }

  // -------------------------------------------------------------------
  //  Ce qui change d'un lieu à l'autre (redéfini par DecorMarais)
  // -------------------------------------------------------------------
  // couleurs du lieu : ciel, lune, lumières, sol
  palette() {
    return {
      cielHaut: [4, 3, 14], cielBas: [48, 26, 58],
      lune: [240, 236, 215], silhouette: [8, 6, 14],
      ambiante: [45, 45, 65], lumiereLune: [110, 120, 165],
      porte: [255, 150, 60], posPorte: [0, -110, -560],
      sol: [16, 20, 15], eau: false,
    };
  }

  preparerScene() {
    this.texFacade = this.creerTextureFacade(760, 340, 2, 6, true, { x: -380, y: -340, z: Decor3D.FACADE_Z + 2 });
    this.texTourG = this.creerTextureFacade(160, 520, 3, 1, false, { x: -510, y: -520, z: -687 });
    this.texTourD = this.creerTextureFacade(160, 520, 3, 1, false, { x: 350, y: -520, z: -687 });
    // arbres morts 3D : structure aléatoire calculée une seule fois
    this.arbres = [
      { x: -820, z: -900, h: 260, branches: this.creerBranches(3) },
      { x: 860, z: -950, h: 300, branches: this.creerBranches(3) },
      { x: -1250, z: -300, h: 240, branches: this.creerBranches(3) },
      { x: 1300, z: 100, h: 280, branches: this.creerBranches(3) },
    ];
  }

  dessinerScene(g, etat) {
    this.dessinerManoir(g);
    this.dessinerGrille(g);
    for (let a of this.arbres) this.dessinerArbre(g, a);
  }

  rendre3D(decalageX, decalageY, etat = {}) {
    let g = this.g;
    let eclair = etat.eclair || 0;
    let lune = etat.luneDeSang || 0;
    let t = frameCount;

    g.push();
    g.background(5, 4, 12);

    let o = Decor3D.OEIL;
    let v = Decor3D.VISEE;
    g.perspective(Decor3D.FOV, this.w / this.h, 10, 9000);
    this.modeJeu = !!etat.cameraJeu;
    if (etat.cameraJeu) {
      // mode 3D : caméra à la 3e personne qui suit la Sorcière
      g.perspective(PI / 3, this.w / this.h, 5, 9000);
      g.camera(...etat.cameraJeu.oeil, ...etat.cameraJeu.centre, ...(etat.cameraJeu.haut || [0, 1, 0]));
    } else if (etat.orbite != null) {
      // menu : la caméra tourne lentement autour du manoir
      let a = etat.orbite;
      let rayon = 1550;
      g.camera(sin(a) * rayon, -470 + sin(a * 2) * 40, -780 + cos(a) * rayon, 0, -230, -780, 0, 1, 0);
    } else {
      g.camera(o.x + decalageX, o.y + decalageY, o.z, v.x, v.y, v.z, 0, 1, 0);
    }

    // ---- ciel (non éclairé) : un grand panneau au fond
    // teinté de rouge pendant la lune de sang, blanchi par l'éclair
    g.noLights();
    g.noStroke();
    g.push();
    g.translate(0, -700, -2600);
    g.tint(255, 255 - 150 * lune, 255 - 160 * lune);
    g.texture(this.texCiel);
    g.plane(9000, 4800);
    g.noTint();
    if (eclair > 0) {
      g.translate(0, 0, 1);
      g.fill(200, 210, 255, 140 * eclair);
      g.plane(9000, 4800);
    }
    g.pop();

    // ---- éclairage : clair de lune (bleu, ou rouge sang) + porche
    // + l'éclair qui illumine toute la scène d'un coup
    let p = this.pal;
    // en mode 3D, la nuit est plus noire : c'est la lanterne qui éclaire
    let nuit = etat.lumiereJoueur ? etat.lumiereJoueur.nuit : 1;
    let a = p.ambiante.map((c) => c * nuit);
    let l = p.lumiereLune.map((c) => c * (0.4 + 0.6 * nuit));
    g.ambientLight(a[0] + 180 * eclair + 30 * lune, a[1] + 180 * eclair, a[2] + 190 * eclair);
    g.directionalLight(
      lerp(l[0], 200, lune) + 145 * eclair,
      lerp(l[1], 30, lune) + 135 * eclair,
      lerp(l[2], 30, lune) + 90 * eclair,
      -0.45, 0.75, -0.5
    );
    g.lightFalloff(1, 0.0015, 0);
    // la lumière de la porte vacille comme une flamme
    let flamme = 0.85 + 0.15 * noise(t * 0.08);
    if (etat.lumiereJoueur) {
      // la lumière de la lanterne : elle baisse vite avec la distance
      g.lightFalloff(1, 0.0004, 0.0000022);
    }
    g.pointLight(p.porte[0] * flamme, p.porte[1] * flamme, p.porte[2] * flamme, ...p.posPorte);
    if (etat.lumiereJoueur) {
      // vraie source de lumière 3D portée par la Sorcière
      let lj = etat.lumiereJoueur;
      let f = lj.flamme * (0.92 + 0.08 * noise(t * 0.2));
      g.pointLight(255 * f, 175 * f, 90 * f, lj.x, lj.y, lj.z);
      // les braseros rituels allumés (3 au maximum : 5 lumières en tout)
      for (let b of lj.braseros || []) {
        let fb = b.feu * (0.85 + 0.15 * noise(t * 0.15, b.x));
        g.pointLight(255 * fb, 140 * fb, 50 * fb, b.x, -60, b.z);
      }
    }

    // ---- sol : terrain sombre (ou eau brillante) + cour texturée
    g.push();
    g.rotateX(HALF_PI);
    g.fill(p.sol[0], p.sol[1], p.sol[2]);
    g.translate(0, 0, 1); // juste sous la cour
    g.plane(9000, 9000);
    g.pop();
    if (p.eau) {
      // eau du marais : un long reflet de lune qui ondule sur l'eau noire
      g.push();
      g.noLights();
      g.translate(700, -0.5, -1700);
      g.rotateX(HALF_PI);
      g.fill(170, 210, 180, 50 + 15 * sin(t * 0.05));
      g.plane(160, 1500);
      g.fill(200, 230, 200, 40);
      g.plane(50, 1300);
      g.pop();
    }

    g.push();
    g.translate(0, 0, 100); // cour : z de -700 à +900
    g.rotateX(HALF_PI);
    g.texture(this.texCour);
    g.plane(2200, 1600);
    g.pop();

    this.dessinerScene(g, etat);
    // mode 3D : les personnages, ennemis, projectiles... dans la scène
    if (etat.dessinerEntites) etat.dessinerEntites(g);

    g.pop();
  }

  // projection d'un point 3D vers l'écran pour une caméra quelconque
  // (oeil, centre : tableaux [x, y, z] ; fov : angle vertical)
  projeter(px, py, pz, oeil, centre, fov) {
    let f = createVector(centre[0] - oeil[0], centre[1] - oeil[1], centre[2] - oeil[2]).normalize();
    let droite = p5.Vector.cross(f, createVector(0, 1, 0)).normalize();
    let hautCam = p5.Vector.cross(droite, f).normalize();
    let d = createVector(px - oeil[0], py - oeil[1], pz - oeil[2]);
    let zc = d.dot(f);
    let k = this.h / 2 / tan(fov / 2);
    return createVector(this.w / 2 - (d.dot(droite) / zc) * k, this.h / 2 + (d.dot(hautCam) / zc) * k);
  }

  // -------------------------------------------------------------------
  //  Le manoir : un corps central, deux tours, un porche à colonnes
  // -------------------------------------------------------------------
  dessinerManoir(g) {
    g.noStroke();

    // volumes éclairés (box)
    g.fill(42, 36, 44);
    this.boite(g, 0, -170, -800, 760, 340, 260); // corps central
    this.boite(g, -430, -260, -780, 160, 520, 180); // tour gauche
    this.boite(g, 430, -260, -780, 160, 520, 180); // tour droite

    g.fill(35, 30, 32);
    this.boite(g, -220, -540, -820, 50, 130, 50); // cheminées
    this.boite(g, 240, -520, -760, 50, 110, 50);

    // perron : trois marches
    g.fill(70, 68, 72);
    this.boite(g, 0, -8, -640, 300, 16, 70);
    this.boite(g, 0, -20, -655, 260, 16, 45);
    this.boite(g, 0, -32, -665, 220, 16, 20);

    // porche : toit + colonnes
    g.fill(30, 26, 30);
    this.boite(g, 0, -165, -620, 320, 14, 110);
    g.fill(150, 145, 140);
    for (let x of [-140, -50, 50, 140]) {
      g.push();
      g.translate(x, -80, -575);
      g.cylinder(7, 160);
      g.pop();
    }

    // toits (formes faites à la main) : non éclairés, ombrage "peint"
    g.noLights();
    this.toitDeuxPans(g, -390, 390, -340, -490, -670, -930);
    this.toitPyramide(g, -430, -780, -520, 100, 110);
    this.toitPyramide(g, 430, -780, -520, 100, 110);
    // fronton triangulaire au-dessus de l'entrée
    g.fill(30, 26, 32);
    g.beginShape(TRIANGLES);
    g.vertex(-140, -340, Decor3D.FACADE_Z + 2);
    g.vertex(140, -340, Decor3D.FACADE_Z + 2);
    g.vertex(0, -440, Decor3D.FACADE_Z + 2);
    g.endShape();
    g.fill(255, 190, 90);
    g.push();
    g.translate(0, -380, Decor3D.FACADE_Z + 3);
    g.circle(0, 0, 34); // œil-de-bœuf allumé
    g.pop();

    // façades peintes (fenêtres allumées, portes) collées sur les volumes
    g.push();
    g.translate(0, -170, Decor3D.FACADE_Z + 1);
    g.texture(this.texFacade);
    g.plane(760, 340);
    g.pop();
    for (let x of [-430, 430]) {
      g.push();
      g.translate(x, -260, -689);
      g.texture(x < 0 ? this.texTourG : this.texTourD);
      g.plane(160, 520);
      g.pop();
    }

    this.dessinerLueursFenetres(g, etat);

    // lanternes du porche
    g.fill(255, 200, 90);
    for (let x of [-95, 95]) {
      g.push();
      g.translate(x, -120, -560);
      g.sphere(7);
      g.pop();
    }
  }

  // -------------------------------------------------------------------
  //  Fenêtres vivantes : la lueur de chaque bougie vacille (bruit de
  //  Perlin), le manoir "s'éveille" (toutes les fenêtres flambent) et
  //  un visage pâle peut apparaître à une fenêtre éteinte.
  // -------------------------------------------------------------------
  dessinerLueursFenetres(g, etat) {
    let t = frameCount;
    let flash = etat.manoirFlash || 0;
    g.push();
    g.blendMode(ADD);
    g.noStroke();
    for (let i = 0; i < this.fenetres.length; i++) {
      let f = this.fenetres[i];
      let allumee = f.type === "allumee";
      if (!allumee && flash <= 0) continue;
      let vacille = allumee ? noise(t * 0.05, i * 10) : 0;
      // parfois une bougie s'éteint un instant
      if (allumee && noise(t * 0.01, i * 3) < 0.25) vacille *= 0.2;
      let a = 70 * vacille + 200 * flash;
      g.fill(255, 140 + 60 * flash, 50, a);
      g.push();
      g.translate(f.x, f.y, f.z + 0.5);
      g.plane(f.w * 1.5, f.h * 1.4);
      g.pop();
    }
    g.blendMode(BLEND);
    g.pop();

    // visage à la fenêtre
    let visage = etat.visage || 0;
    if (visage > 0.02 && this.fenetreVisage) {
      let f = this.fenetreVisage;
      g.push();
      g.translate(f.x, f.y + sin(t * 0.03) * 2, f.z + 1);
      g.tint(255, 255 * visage);
      g.texture(this.texVisage);
      g.plane(f.w * 0.9, f.h * 0.9);
      g.noTint();
      g.pop();
    }
  }

  creerTextureVisage() {
    let t = createGraphics(64, 96);
    t.noStroke();
    t.fill(230, 235, 240, 200);
    t.ellipse(32, 42, 38, 52);
    t.rect(14, 60, 36, 40, 10);
    t.fill(10);
    t.ellipse(24, 38, 9, 13);
    t.ellipse(40, 38, 9, 13);
    t.ellipse(32, 58, 8, 14);
    return t;
  }

  // un box() positionné par son centre
  boite(g, x, y, z, w, h, d) {
    g.push();
    g.translate(x, y, z);
    g.box(w, h, d);
    g.pop();
  }

  // toit à deux pans le long de l'axe x (avec débord)
  toitDeuxPans(g, x1, x2, yBas, yHaut, zAvant, zArriere) {
    let zMilieu = (zAvant + zArriere) / 2;
    g.beginShape(TRIANGLES);
    // pan avant (éclairé par la lune)
    g.fill(52, 46, 62);
    g.vertex(x1, yBas, zAvant + 15); g.vertex(x2, yBas, zAvant + 15); g.vertex(x2, yHaut, zMilieu);
    g.vertex(x1, yBas, zAvant + 15); g.vertex(x2, yHaut, zMilieu); g.vertex(x1, yHaut, zMilieu);
    // pignons
    g.fill(34, 30, 38);
    g.vertex(x1, yBas, zAvant + 15); g.vertex(x1, yHaut, zMilieu); g.vertex(x1, yBas, zArriere);
    g.vertex(x2, yBas, zAvant + 15); g.vertex(x2, yHaut, zMilieu); g.vertex(x2, yBas, zArriere);
    g.endShape();
    // arête du faîtage
    g.stroke(80, 75, 90);
    g.strokeWeight(2);
    g.line(x1, yHaut, zMilieu, x2, yHaut, zMilieu);
    g.noStroke();
  }

  // toit pointu de tour
  toitPyramide(g, cx, cz, yBas, demi, hauteur) {
    let yHaut = yBas - hauteur * 2.2;
    let a = [cx - demi, yBas, cz + demi];
    let b = [cx + demi, yBas, cz + demi];
    let c = [cx + demi, yBas, cz - demi];
    let d = [cx - demi, yBas, cz - demi];
    let s = [cx, yHaut, cz];
    g.beginShape(TRIANGLES);
    g.fill(55, 48, 66); g.vertex(...a); g.vertex(...b); g.vertex(...s); // face avant
    g.fill(32, 28, 40); g.vertex(...b); g.vertex(...c); g.vertex(...s);
    g.fill(40, 35, 50); g.vertex(...d); g.vertex(...a); g.vertex(...s);
    g.endShape();
    // girouette
    g.stroke(20);
    g.strokeWeight(2);
    g.line(cx, yHaut, cz, cx, yHaut - 40, cz);
    g.noStroke();
  }

  // -------------------------------------------------------------------
  //  Grille en fer forgé autour de la cour
  // -------------------------------------------------------------------
  dessinerGrille(g) {
    g.ambientLight(30, 30, 40);
    g.directionalLight(110, 120, 165, -0.45, 0.75, -0.5);
    g.fill(18, 18, 22);
    // côtés gauche et droit
    for (let cote of [-1100, 1100]) {
      for (let z = -740; z <= 900; z += 46) this.barreau(g, cote, z);
      this.boite(g, cote, -95, 80, 5, 5, 1640);
      this.boite(g, cote, -25, 80, 5, 5, 1640);
    }
    // fond, entre les tours et les côtés
    for (let x = -1100; x <= -520; x += 46) this.barreau(g, x, -740);
    for (let x = 520; x <= 1100; x += 46) this.barreau(g, x, -740);
    this.boite(g, -810, -95, -740, 580, 5, 5);
    this.boite(g, 810, -95, -740, 580, 5, 5);
    // piliers de pierre aux coins
    g.fill(80, 78, 82);
    this.boite(g, -1100, -75, -740, 34, 150, 34);
    this.boite(g, 1100, -75, -740, 34, 150, 34);
  }

  barreau(g, x, z) {
    this.boite(g, x, -60, z, 4, 120, 4);
    if (this.modeJeu) return; // en jeu 3D : pas de pointes (moins d'objets)
    // pointe de lance (petit cube tourné de 45°)
    g.push();
    g.translate(x, -124, z);
    g.rotateZ(QUARTER_PI);
    g.box(7, 7, 3);
    g.pop();
  }

  // -------------------------------------------------------------------
  //  Arbres morts 3D (cylindres récursifs)
  // -------------------------------------------------------------------
  creerBranches(profondeur) {
    if (profondeur === 0) return [];
    let n = floor(random(2, 4));
    let branches = [];
    for (let i = 0; i < n; i++) {
      branches.push({
        rz: random(-0.9, 0.9),
        rx: random(-0.6, 0.6),
        ratio: random(0.55, 0.75),
        enfants: this.creerBranches(profondeur - 1),
      });
    }
    return branches;
  }

  dessinerArbre(g, arbre) {
    g.push();
    g.translate(arbre.x, 0, arbre.z);
    g.fill(28, 22, 20);
    this.segment(g, arbre.h * 0.5, 14, arbre.branches);
    g.pop();
  }

  segment(g, longueur, rayon, branches) {
    g.translate(0, -longueur / 2, 0);
    g.cylinder(rayon, longueur, 6, 1);
    g.translate(0, -longueur / 2, 0);
    for (let b of branches) {
      g.push();
      g.rotateZ(b.rz);
      g.rotateX(b.rx);
      this.segment(g, longueur * b.ratio, max(1.5, rayon * 0.6), b.enfants);
      g.pop();
    }
  }

  // -------------------------------------------------------------------
  //  Textures peintes en 2D (une seule fois)
  // -------------------------------------------------------------------
  creerTextureCiel() {
    let w = 1600, h = 860;
    let t = createGraphics(w, h);
    for (let y = 0; y < h; y++) {
      t.stroke(lerpColor(color(...this.pal.cielHaut), color(...this.pal.cielBas), min(1, pow(y / (h * 0.65), 1.6))));
      t.line(0, y, w, y);
    }
    t.noStroke();
    for (let i = 0; i < 260; i++) {
      t.fill(255, random(60, 220));
      t.circle(random(w), random(h * 0.62), random(0.8, 2.4));
    }
    // lune et halo
    let lx = w * 0.66, ly = h * 0.43;
    for (let i = 12; i > 0; i--) {
      t.fill(220, 220, 255, 7);
      t.circle(lx, ly, 90 + i * 22);
    }
    t.fill(...this.pal.lune);
    t.circle(lx, ly, 95);
    t.fill(this.pal.lune[0] - 30, this.pal.lune[1] - 30, this.pal.lune[2] - 30);
    t.circle(lx - 18, ly - 10, 20);
    t.circle(lx + 15, ly + 18, 13);
    t.circle(lx + 22, ly - 20, 9);
    // nuages devant la lune
    for (let i = 0; i < 14; i++) {
      t.fill(20, 15, 30, 120);
      t.ellipse(lx + random(-260, 260), ly + random(20, 90), random(120, 300), random(14, 30));
    }
    // forêt morte à l'horizon
    t.fill(...this.pal.silhouette);
    t.beginShape();
    t.vertex(0, h);
    for (let x = 0; x <= w; x += 6) {
      let base = h * 0.655 - noise(x * 0.01) * 30;
      let pic = random() < 0.08 ? random(20, 60) : 0;
      t.vertex(x, base - pic);
    }
    t.vertex(w, h);
    t.endShape(CLOSE);
    return t;
  }

  creerTextureCour() {
    let w = 1024, h = 1024;
    let t = createGraphics(w, h);
    t.background(34, 40, 28);
    t.noStroke();
    // herbe morte : taches de couleurs variées
    for (let i = 0; i < 5000; i++) {
      let c = random([
        [44, 52, 32], [30, 36, 24], [52, 48, 30], [26, 30, 22], [60, 55, 35],
      ]);
      t.fill(c[0], c[1], c[2], 140);
      t.ellipse(random(w), random(h), random(6, 26), random(4, 14));
    }
    // feuilles mortes
    for (let i = 0; i < 700; i++) {
      t.fill(random(90, 140), random(40, 70), 20, 180);
      t.ellipse(random(w), random(h), 5, 3);
    }
    // allée de dalles qui mène à la porte (centre de la texture)
    let largeur = 120;
    for (let y = 0; y < h; y += 22) {
      for (let x = w / 2 - largeur / 2; x < w / 2 + largeur / 2; x += 30) {
        if (random() < 0.12) continue; // dalle manquante
        let gris = random(60, 90);
        t.fill(gris, gris, gris + 4);
        t.rect(x + random(-2, 2), y + random(-2, 2), random(24, 28), random(17, 20), 3);
      }
    }
    // mousse sur l'allée
    for (let i = 0; i < 300; i++) {
      t.fill(40, 70, 35, 120);
      t.circle(w / 2 + random(-70, 70), random(h), random(3, 10));
    }
    return t;
  }

  // façade : bardage en bois, étages de fenêtres (allumées, éteintes, cassées)
  // origine : coin haut-gauche de la façade dans le repère 3D, pour
  // enregistrer la position 3D de chaque fenêtre
  creerTextureFacade(w, h, nbEtages, nbFenetres, avecPorte, origine) {
    let s = 2; // résolution x2 pour la netteté
    let t = createGraphics(w * s, h * s);
    t.scale(s);
    t.background(44, 38, 46);
    // planches verticales
    for (let x = 0; x < w; x += 12) {
      t.stroke(30, 26, 32);
      t.line(x, 0, x, h);
      t.stroke(56, 50, 58, 120);
      t.line(x + 1, 0, x + 1, h);
    }
    // traînées d'humidité et mousse en bas
    t.noStroke();
    for (let i = 0; i < 40; i++) {
      t.fill(20, 25, 18, 60);
      t.rect(random(w), random(h * 0.2), random(3, 8), random(40, 140));
    }
    for (let i = 0; i < 80; i++) {
      t.fill(30, 50, 28, 90);
      t.circle(random(w), h - random(30), random(8, 22));
    }

    let hEtage = h / nbEtages;
    for (let e = 0; e < nbEtages; e++) {
      // corniche entre les étages
      t.fill(28, 24, 30);
      t.rect(0, e * hEtage, w, 6);
      for (let i = 0; i < nbFenetres; i++) {
        let fx = (w / nbFenetres) * (i + 0.5);
        let fy = e * hEtage + hEtage * 0.5;
        let porteIci = avecPorte && e === nbEtages - 1 && (i === 2 || i === 3);
        if (porteIci) continue;
        let fw = min(56, (w / nbFenetres) * 0.5);
        let fh = hEtage * 0.58;
        let type = random(["allumee", "allumee", "eteinte", "cassee"]);
        this.dessinerFenetre(t, fx, fy, fw, fh, type);
        this.fenetres.push({ x: origine.x + fx, y: origine.y + fy, z: origine.z, w: fw, h: fh, type: type });
      }
    }

    if (avecPorte) {
      // grande porte à double battant, entrouverte
      let px = w / 2, ph = hEtage * 0.82, pw = 92;
      let py = h - ph;
      t.fill(20, 14, 14);
      t.rect(px - pw / 2, py + 20, pw, ph - 20);
      t.arc(px, py + 20, pw, 60, PI, TWO_PI);
      t.fill(255, 160, 60, 160);
      t.rect(px - 3, py + 10, 6, ph - 10); // lumière par l'entrebâillement
      t.fill(60, 30, 25);
      t.rect(px - pw / 2 + 6, py + 26, pw / 2 - 12, ph - 32);
      t.rect(px + 6, py + 26, pw / 2 - 12, ph - 32);
    }
    return t;
  }

  dessinerFenetre(t, x, y, w, h, type) {
    t.push();
    t.translate(x, y);
    t.rectMode(CENTER);
    // encadrement
    t.fill(22, 18, 22);
    t.rect(0, 0, w + 10, h + 10);
    if (type === "allumee") {
      // lueur de bougie
      for (let i = 4; i > 0; i--) {
        t.fill(255, 150, 50, 18);
        t.rect(0, 0, w + i * 10, h + i * 10, 4);
      }
      t.fill(255, 190, 90);
      t.rect(0, 0, w, h);
      t.fill(255, 230, 150);
      t.rect(0, h * 0.15, w * 0.5, h * 0.5);
      // silhouette inquiétante derrière le rideau (une fois sur trois)
      if (random() < 0.35) {
        t.fill(30, 15, 10, 200);
        t.ellipse(0, -h * 0.05, w * 0.28, w * 0.3);
        t.rect(0, h * 0.3, w * 0.45, h * 0.5, 6);
      }
    } else if (type === "eteinte") {
      t.fill(20, 24, 40);
      t.rect(0, 0, w, h);
      t.fill(120, 130, 170, 70); // reflet de la lune
      t.triangle(-w / 2, -h / 2, -w / 2 + w * 0.4, -h / 2, -w / 2, -h / 2 + h * 0.4);
    } else {
      // fenêtre cassée, condamnée par des planches
      t.fill(8, 8, 12);
      t.rect(0, 0, w, h);
      t.stroke(90, 70, 50);
      t.strokeWeight(6);
      t.line(-w / 2, -h / 4, w / 2, -h / 2.5);
      t.line(-w / 2, h / 4, w / 2, h / 6);
      t.noStroke();
    }
    // croisillons
    t.stroke(22, 18, 22);
    t.strokeWeight(3);
    t.line(0, -h / 2, 0, h / 2);
    t.line(-w / 2, 0, w / 2, 0);
    t.noStroke();
    // volet de travers
    t.fill(40, 30, 30);
    t.push();
    t.translate(-w / 2 - 10, 0);
    t.rotate(random(-0.15, 0.05));
    t.rect(0, 0, 12, h + 6);
    t.pop();
    t.pop();
  }

  // -------------------------------------------------------------------
  //  Projection d'un point 3D vers l'écran (même calcul que la caméra
  //  p5 : repère caméra puis perspective). Sert à savoir où se trouve
  //  le pied de la façade à l'écran = limite haute de la cour.
  // -------------------------------------------------------------------
  versEcran(px, py, pz) {
    let o = Decor3D.OEIL;
    let v = Decor3D.VISEE;
    let f = createVector(v.x - o.x, v.y - o.y, v.z - o.z).normalize(); // avant
    let haut = createVector(0, 1, 0);
    let droite = p5.Vector.cross(f, haut).normalize();
    let hautCam = p5.Vector.cross(droite, f).normalize();
    let d = createVector(px - o.x, py - o.y, pz - o.z);
    let xc = d.dot(droite);
    let yc = d.dot(hautCam);
    let zc = d.dot(f);
    let k = this.h / 2 / tan(Decor3D.FOV / 2);
    return createVector(this.w / 2 - (xc / zc) * k, this.h / 2 + (yc / zc) * k);
  }

  // ordonnée à l'écran du pied de la façade
  limiteHautCour() {
    return this.versEcran(0, 0, Decor3D.FACADE_Z).y;
  }
}
