// =====================================================================
//  decorMarais.js — class DecorMarais extends Decor3D
//  Deuxième lieu : LE MARAIS MAUDIT. Une chapelle en ruine au milieu
//  d'un marais : eau noire et brillante (matériau spéculaire qui
//  reflète la lune verdâtre), cyprès morts couverts de mousse
//  pendante, croix penchées, clocher sans cloche, vitraux qui luisent.
//
//  On réutilise tout Decor3D (caméra, éclairs, lune de sang, fenêtres
//  qui vacillent, visage, projection vers l'écran) et on ne redéfinit
//  que ce qui change : la palette, le sol, et la scène.
//  La façade de la chapelle est au même endroit que celle du manoir
//  (FACADE_Z) : la "cour" jouable est donc la même.
// =====================================================================
class DecorMarais extends Decor3D {
  palette() {
    return {
      cielHaut: [3, 8, 8], cielBas: [30, 52, 40],
      lune: [215, 235, 190], silhouette: [4, 10, 8],
      ambiante: [35, 50, 45], lumiereLune: [100, 150, 120],
      porte: [120, 255, 150], posPorte: [0, -100, -580],
      sol: [6, 14, 12], eau: true,
    };
  }

  preparerScene() {
    // façade de la chapelle (420 x 300) et du clocher (130 x 520)
    this.texChapelle = this.creerTextureChapelle(420, 300, { x: -150, y: -300, z: Decor3D.FACADE_Z + 2 });
    this.texClocher = this.creerTextureClocher(130, 520, { x: -385, y: -520, z: -727 });

    // cyprès des marais tout autour de la cour
    this.arbres = [];
    let places = [
      [-900, -950], [-1150, -650], [-1350, -200], [-1300, 350], [900, -1000],
      [1200, -700], [1400, -250], [1350, 300], [-600, -1150], [650, -1200],
    ];
    for (let [x, z] of places) {
      this.arbres.push({
        x: x + random(-60, 60), z: z + random(-60, 60), h: random(260, 380),
        branches: this.creerBranches(3),
        mousses: Array.from({ length: 6 }, () => ({ dx: random(-60, 60), dz: random(-30, 30), l: random(40, 110), y: random(0.55, 0.9) })),
      });
    }
    // croix penchées et murets en ruine
    this.croix = [];
    for (let i = 0; i < 9; i++) {
      let cote = random() < 0.5 ? -1 : 1;
      this.croix.push({ x: cote * random(450, 1000), z: random(-900, -520), rz: random(-0.35, 0.35), h: random(70, 110) });
    }
  }

  dessinerScene(g, etat) {
    g.noStroke();
    this.dessinerChapelle(g);
    // croix
    g.fill(70, 72, 66);
    for (let c of this.croix) {
      g.push();
      g.translate(c.x, 0, c.z);
      g.rotateZ(c.rz);
      g.translate(0, -c.h / 2, 0);
      g.box(9, c.h, 9);
      g.translate(0, -c.h * 0.22, 0);
      g.box(c.h * 0.5, 9, 9);
      g.pop();
    }
    for (let a of this.arbres) this.dessinerCypres(g, a);
  }

  // -------------------------------------------------------------------
  //  La chapelle : nef + toit à moitié effondré + clocher
  // -------------------------------------------------------------------
  dessinerChapelle(g) {
    g.fill(72, 76, 70);
    this.boite(g, 60, -150, -820, 420, 300, 300); // nef
    this.boite(g, -320, -260, -800, 130, 520, 140); // clocher
    g.fill(55, 58, 52);
    // murets en ruine devant la chapelle
    this.boite(g, -520, -25, -700, 200, 50, 30);
    this.boite(g, 560, -18, -690, 160, 36, 30);
    this.boite(g, 660, -40, -760, 40, 80, 40);
    // marches
    g.fill(80, 82, 76);
    this.boite(g, 60, -8, -650, 180, 16, 50);

    // toits (formes faites à la main, non éclairées)
    g.noLights();
    // toit de la nef : seulement la moitié droite, l'autre s'est effondrée
    let x1 = 40, x2 = 270, yBas = -300, yHaut = -430, zAv = -670, zAr = -970;
    let zMil = (zAv + zAr) / 2;
    g.beginShape(TRIANGLES);
    g.fill(40, 44, 42);
    g.vertex(x1, yBas, zAv + 10); g.vertex(x2, yBas, zAv + 10); g.vertex(x2, yHaut, zMil);
    g.vertex(x1, yBas, zAv + 10); g.vertex(x2, yHaut, zMil); g.vertex(x1, yHaut, zMil);
    g.fill(28, 30, 30);
    g.vertex(x2, yBas, zAv + 10); g.vertex(x2, yHaut, zMil); g.vertex(x2, yBas, zAr);
    g.endShape();
    // poutres nues de la partie effondrée
    g.stroke(35, 28, 22);
    g.strokeWeight(4);
    for (let x = -140; x < 40; x += 45) {
      g.line(x, yBas, zAv + 10, x, yHaut + noise(x) * 30, zMil);
    }
    g.noStroke();
    // pignon triangulaire de la façade
    g.fill(64, 68, 62);
    g.beginShape(TRIANGLES);
    g.vertex(-150, -300, Decor3D.FACADE_Z + 1);
    g.vertex(270, -300, Decor3D.FACADE_Z + 1);
    g.vertex(60, -440, Decor3D.FACADE_Z + 1);
    g.endShape();
    // croix au sommet
    g.fill(50);
    g.push();
    g.translate(60, -470, Decor3D.FACADE_Z + 2);
    g.plane(8, 60);
    g.translate(0, -8, 0);
    g.plane(34, 8);
    g.pop();
    // toit pointu du clocher
    this.toitPyramide(g, -320, -800, -520, 80, 100);

    // façades peintes
    g.push();
    g.translate(60, -150, Decor3D.FACADE_Z + 1);
    g.texture(this.texChapelle);
    g.plane(420, 300);
    g.pop();
    g.push();
    g.translate(-320, -260, -729);
    g.texture(this.texClocher);
    g.plane(130, 520);
    g.pop();

    this.dessinerLueursFenetres(g, this.etatCourant || {});

    // lanternes vertes de la porte
    g.fill(150, 255, 170);
    for (let x of [-15, 135]) {
      g.push();
      g.translate(x, -120, -660);
      g.sphere(6);
      g.pop();
    }
  }

  // cyprès : tronc évasé, branches torses, mousse espagnole qui pend
  dessinerCypres(g, a) {
    g.push();
    g.translate(a.x, 0, a.z);
    g.fill(30, 34, 26);
    // racines évasées
    g.push();
    g.translate(0, -18, 0);
    g.cone(28, 36, 6, 1);
    g.pop();
    this.segment(g, a.h * 0.5, 13, a.branches);
    g.pop();
    // mousse : traits gris-vert qui pendent
    g.push();
    g.stroke(110, 130, 100, 200);
    g.strokeWeight(2);
    for (let m of a.mousses) {
      let x = a.x + m.dx;
      let z = a.z + m.dz;
      let y = -a.h * m.y;
      // la mousse se balance doucement au vent
      g.line(x, y, z, x + sin(frameCount * 0.02 + m.dx) * 4, y + m.l, z);
    }
    g.noStroke();
    g.pop();
  }

  // on garde l'état pour les lueurs (appelé depuis dessinerChapelle)
  rendre3D(dx, dy, etat = {}) {
    this.etatCourant = etat;
    super.rendre3D(dx, dy, etat);
  }

  // -------------------------------------------------------------------
  //  Textures
  // -------------------------------------------------------------------
  // sol de la "cour" : vase, flaques d'eau noire, roseaux, ponton de bois
  creerTextureCour() {
    let w = 1024, h = 1024;
    let t = createGraphics(w, h);
    t.background(30, 38, 26);
    t.noStroke();
    for (let i = 0; i < 4500; i++) {
      let c = random([[38, 48, 30], [26, 34, 22], [45, 52, 32], [22, 30, 26], [50, 58, 38]]);
      t.fill(c[0], c[1], c[2], 140);
      t.ellipse(random(w), random(h), random(6, 28), random(4, 14));
    }
    // flaques d'eau noire avec un reflet
    for (let i = 0; i < 14; i++) {
      let x = random(w), y = random(h), r = random(60, 160);
      t.fill(10, 22, 20, 230);
      t.ellipse(x, y, r, r * 0.55);
      t.fill(120, 160, 140, 40);
      t.ellipse(x + r * 0.15, y - r * 0.08, r * 0.4, r * 0.08);
      // nénuphars
      for (let k = 0; k < 3; k++) {
        t.fill(40, 80, 40);
        t.arc(x + random(-r / 3, r / 3), y + random(-r / 6, r / 6), 14, 9, 0.4, TWO_PI);
      }
    }
    // roseaux
    t.stroke(70, 80, 40, 200);
    for (let i = 0; i < 500; i++) {
      let x = random(w), y = random(h);
      t.line(x, y, x + random(-3, 3), y - random(6, 14));
    }
    t.noStroke();
    // ponton de planches jusqu'à la porte de la chapelle
    let largeur = 90;
    for (let y = 0; y < h; y += 16) {
      if (random() < 0.08) continue; // planche manquante
      let gris = random(55, 80);
      t.fill(gris + 10, gris, gris - 15);
      t.rect(w / 2 - largeur / 2 + 30 + random(-2, 2), y, largeur, 12, 2);
    }
    return t;
  }

  // façade : pierre, porte en ogive, rosace et deux vitraux en lancette
  creerTextureChapelle(w, h, origine) {
    let s = 2;
    let t = createGraphics(w * s, h * s);
    t.scale(s);
    t.background(66, 70, 64);
    t.noStroke();
    // blocs de pierre
    for (let y = 0; y < h; y += 18) {
      for (let x = (y / 18) % 2 === 0 ? 0 : -15; x < w; x += 30) {
        t.fill(random(58, 78), random(62, 80), random(56, 72));
        t.rect(x + 1, y + 1, 28, 16, 2);
      }
    }
    // lierre / mousse
    for (let i = 0; i < 120; i++) {
      t.fill(35, random(60, 90), 35, 150);
      t.circle(random(w), random(h * 0.4, h), random(4, 14));
    }
    // rosace (cercle de vitrail)
    let rx = w / 2, ry = 75;
    t.fill(20, 24, 22);
    t.circle(rx, ry, 92);
    t.fill(80, 200, 120);
    t.circle(rx, ry, 80);
    t.stroke(20, 24, 22);
    t.strokeWeight(4);
    for (let a = 0; a < TWO_PI; a += TWO_PI / 8) t.line(rx, ry, rx + cos(a) * 40, ry + sin(a) * 40);
    t.noStroke();
    t.fill(200, 60, 60);
    t.circle(rx, ry, 18);
    this.fenetres.push({ x: origine.x + rx, y: origine.y + ry, z: origine.z, w: 80, h: 80, type: "allumee" });

    // vitraux en lancette (ogive)
    for (let fx of [70, w - 70]) {
      let type = random() < 0.65 ? "allumee" : "eteinte";
      this.lancette(t, fx, 170, 46, 110, type);
      this.fenetres.push({ x: origine.x + fx, y: origine.y + 170, z: origine.z, w: 46, h: 110, type: type });
    }
    // porte en ogive, entrouverte, lumière verte
    let px = w / 2, pw = 86, ph = 120;
    t.fill(18, 14, 12);
    t.rect(px - pw / 2, h - ph + 30, pw, ph - 30);
    t.arc(px, h - ph + 30, pw, 90, PI, TWO_PI);
    t.fill(120, 255, 150, 170);
    t.rect(px - 4, h - ph + 10, 8, ph - 10);
    t.fill(45, 30, 22);
    t.rect(px - pw / 2 + 6, h - ph + 36, pw / 2 - 12, ph - 40);
    t.rect(px + 6, h - ph + 36, pw / 2 - 12, ph - 40);
    return t;
  }

  creerTextureClocher(w, h, origine) {
    let s = 2;
    let t = createGraphics(w * s, h * s);
    t.scale(s);
    t.background(60, 64, 58);
    t.noStroke();
    for (let y = 0; y < h; y += 18) {
      for (let x = (y / 18) % 2 === 0 ? 0 : -15; x < w; x += 30) {
        t.fill(random(52, 72), random(56, 74), random(50, 66));
        t.rect(x + 1, y + 1, 28, 16, 2);
      }
    }
    // ouverture du clocher (vide, sans cloche)
    t.fill(6, 8, 8);
    t.rect(w / 2 - 30, 40, 60, 80);
    t.arc(w / 2, 40, 60, 60, PI, TWO_PI);
    // deux vitraux
    for (let fy of [230, 380]) {
      let type = random() < 0.5 ? "allumee" : "eteinte";
      this.lancette(t, w / 2, fy, 34, 90, type);
      this.fenetres.push({ x: origine.x + w / 2, y: origine.y + fy, z: origine.z, w: 34, h: 90, type: type });
    }
    return t;
  }

  lancette(t, x, y, w, h, type) {
    t.push();
    t.noStroke();
    t.fill(20, 24, 22);
    t.rect(x - w / 2 - 4, y - h / 2, w + 8, h + 4);
    t.arc(x, y - h / 2, w + 8, w + 8, PI, TWO_PI);
    if (type === "allumee") {
      // vitrail : losanges colorés
      let couleurs = [[80, 200, 120], [200, 60, 60], [90, 120, 220], [220, 200, 80]];
      for (let yy = y - h / 2; yy < y + h / 2; yy += 12) {
        for (let xx = x - w / 2; xx < x + w / 2; xx += 12) {
          t.fill(...random(couleurs));
          t.rect(xx, yy, 11, 11);
        }
      }
      t.fill(80, 200, 120);
      t.arc(x, y - h / 2, w, w, PI, TWO_PI);
    } else {
      t.fill(14, 20, 24);
      t.rect(x - w / 2, y - h / 2, w, h);
      t.arc(x, y - h / 2, w, w, PI, TWO_PI);
    }
    t.pop();
  }
}
