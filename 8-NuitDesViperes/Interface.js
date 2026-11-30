// =====================================================================
//  interface.js — class Interface
//  Tout ce qui est "écran" par-dessus le jeu : menu des niveaux, HUD
//  (score, combo, venin, objectif, météo, événement), bannières,
//  pause et écran de fin. Ce n'est pas un élément animé du monde.
//
//  À chaque dessin, les zones cliquables sont rangées dans this.zones
//  ({x, y, w, h, action}) ; sketch.js les teste au clic.
// =====================================================================
class Interface {
  constructor() {
    this.zones = [];
    this.survol = null;
    this.apercus = null; // une vipère d'aperçu par essaim (créées au besoin)
  }

  // zone cliquable sous la souris (ou null)
  zoneSous(x, y) {
    for (let z of this.zones) {
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    return null;
  }

  // ===================================================================
  //  MENU
  // ===================================================================
  dessinerMenu(sauvegarde, numeroNuit) {
    this.zones = [];
    this.survol = this.zoneSous(mouseX, mouseY);

    push();
    // assombrir le bas pour lire les cartes
    let ctx = drawingContext;
    let degrade = ctx.createLinearGradient(0, height * 0.35, 0, height);
    degrade.addColorStop(0, "rgba(0,0,0,0)");
    degrade.addColorStop(1, "rgba(0,0,8,0.85)");
    ctx.fillStyle = degrade;
    ctx.fillRect(0, 0, width, height);

    // --- titre (sa taille s'adapte à la largeur ET à la hauteur)
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    let tailleTitre = min(96, width / 10, height / 8.5);
    let yTitre = max(tailleTitre * 0.65 + 8, height * 0.09);
    let pulse = 0.5 + 0.5 * sin(frameCount * 0.04);
    // lueur rouge qui pulse (ombre floue du canvas 2D)
    drawingContext.shadowColor = "rgba(255, 0, 0, " + (0.4 + 0.4 * pulse) + ")";
    drawingContext.shadowBlur = 30 + 20 * pulse;
    fill(200, 10, 10);
    stroke(0);
    strokeWeight(6);
    textSize(tailleTitre);
    text("LA NUIT DES VIPÈRES", width / 2, yTitre);
    drawingContext.shadowBlur = 0;
    noStroke();
    fill(225);
    textFont("Cormorant Garamond");
    this.texteAjuste("Nuit n°" + numeroNuit + " — " + lieuActuel.nom + " — rien n'est jamais pareil deux fois",
      width / 2, yTitre + tailleTitre * 0.62, width - 40, 16);
    fill(255, 215, 90);
    textSize(14);
    let yEtoiles = yTitre + tailleTitre * 0.62 + 22;
    text("★ " + sauvegarde.totalEtoiles() + " / 18", width / 2, yEtoiles);

    // boutons : lieu, essaim (personnages déblocables), histoire
    let espece = sauvegarde.especeChoisie();
    let nbOuverts = sauvegarde.especesDebloquees().length;
    let yb = yEtoiles + 36;
    let lb = min(260, (width - 60) / 4);
    let xb = (i) => width / 2 + (i - 1.5) * (lb + 12);
    this.bouton("Lieu : " + lieuActuel.nom + "  (L)", xb(0), yb, "lieu", lb);
    this.bouton("Essaim : " + espece.nom + " " + nbOuverts + "/" + Espece.LISTE.length + "  (E)", xb(1), yb, "essaims", lb);
    this.bouton("Crypte  ✦ " + (sauvegarde.donnees.ames || 0) + " âmes  (B)", xb(2), yb, "crypte", lb);
    this.bouton("L'histoire  (H)", xb(3), yb, "histoire", lb);
    textFont("Cormorant Garamond");

    // --- cartes des niveaux : la grille s'adapte à la fenêtre
    // (7, 4 ou 3 cartes par ligne ; hauteur des cartes réduite si
    // besoin ; et si ça ne tient toujours pas, on fait défiler)
    let niveaux = Niveau.LISTE;
    let parLigne = width >= 1100 ? niveaux.length : width >= 760 ? 4 : width >= 520 ? 3 : 2;
    let marge = 14;
    let w = min(230, (width - marge * (parLigne + 1)) / parLigne);
    let nbLignes = ceil(niveaux.length / parLigne);
    let yHautCartes = yb + 62; // sous la ligne de description
    let yBasCartes = height - 52; // au-dessus du pied de page
    let h = constrain((yBasCartes - yHautCartes - (nbLignes - 1) * marge) / nbLignes, 104, 170);
    let hTotal = nbLignes * h + (nbLignes - 1) * marge;
    let defilable = hTotal > yBasCartes - yHautCartes;
    this.defilementMax = defilable ? hTotal - (yBasCartes - yHautCartes) + 10 : 0;
    this.defilement = constrain(this.defilement || 0, 0, this.defilementMax);
    // si tout tient, on colle les cartes en bas de l'écran
    let yDepart = defilable ? yHautCartes + 6 - this.defilement : yBasCartes - hTotal;
    let xDepart = (width - (parLigne * w + (parLigne - 1) * marge)) / 2;

    // on ne dessine les cartes que dans leur zone (pas sur les boutons)
    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.rect(0, yHautCartes - 8, width, yBasCartes - yHautCartes + 12);
    drawingContext.clip();
    let description = null;
    for (let i = 0; i < niveaux.length; i++) {
      let n = niveaux[i];
      let x = xDepart + (i % parLigne) * (w + marge);
      let y = yDepart + floor(i / parLigne) * (h + marge);
      let ouvert = sauvegarde.estDebloque(n);
      let survole = this.survol && this.survol.niveau === n;
      if (survole) description = n;
      this.dessinerCarte(n, x, y, w, h, ouvert, survole, sauvegarde.infos(n.id));
      // zone cliquable : seulement la partie visible de la carte
      let yv = max(y, yHautCartes - 8);
      let hv = min(y + h, yBasCartes + 4) - yv;
      if (hv > 10) this.zones.push({ x, y: yv, w, h: hv, action: ouvert ? "jouer" : "verrouille", niveau: n });
    }
    drawingContext.restore();

    // --- description du niveau survolé
    textAlign(CENTER, CENTER);
    textFont("Cormorant Garamond");
    fill(235);
    let ligne = description
      ? (sauvegarde.estDebloque(description) ? description.description : "Verrouillé : obtenez au moins 1 étoile au niveau précédent.")
      : "Choisissez un niveau. La météo, les événements et le lieu changent à chaque partie.";
    this.texteAjuste(ligne, width / 2, yb + 40, width - 30, 15);
    if (defilable) {
      fill(200, 200, 200, 150 + 100 * sin(frameCount * 0.1));
      textSize(13);
      text("▲ ▼  molette ou flèches pour voir tous les niveaux", width / 2, yBasCartes + 12);
    }

    // --- pied de page
    fill(160);
    this.texteAjuste("Souris : choisir   ESPACE : cracher (défis)   n / s / l : modes   P : pause   M : son   D : debug   U : tout débloquer (démo)   0-6 : raccourcis",
      width / 2, height - 30, width - 20, 12);
    fill(120);
    this.texteAjuste("Salma Elfataoui & Wiam Talbi Alami Idrissi — EMSI Marrakech — Steering Behaviors (Craig Reynolds)", width / 2, height - 13, width - 20, 11);
    pop();
  }

  // écrit un texte centré en réduisant sa taille s'il dépasse la largeur
  texteAjuste(t, x, y, largeurMax, taille) {
    textSize(taille);
    while (taille > 8 && textWidth(t) > largeurMax) {
      taille -= 0.5;
      textSize(taille);
    }
    text(t, x, y);
  }

  dessinerCarte(n, x, y, w, h, ouvert, survole, infos) {
    push();
    let leve = survole && ouvert ? -6 : 0;
    translate(0, leve);
    // fond
    noStroke();
    fill(0, 0, 0, survole ? 120 : 70);
    rect(x + 4, y + 6, w, h, 10); // ombre
    let principal = n.id === "invasion";
    fill(principal ? color(40, 8, 12, 235) : color(18, 10, 24, ouvert ? 225 : 170));
    // le mode principal a un cadre doré qui pulse
    let bord = principal ? color(255, 200, 80, 150 + 100 * sin(frameCount * 0.08)) : color(90, 60, 100);
    stroke(survole && ouvert ? color(255, 70, 70) : bord);
    strokeWeight(survole || principal ? 2.5 : 1.2);
    rect(x, y, w, h, 10);

    // numéro
    noStroke();
    textAlign(LEFT, TOP);
    textFont("Cinzel");
    textSize(h < 140 ? 30 : 40);
    fill(ouvert ? color(200, 20, 20) : color(80));
    text(n.numero, x + 12, y + 6);

    // étoiles (plus petites si la carte est étroite)
    let te = w < 190 ? 13 : 18;
    this.dessinerEtoiles(x + w - 14 - 3 * (te + 4), y + 22, n.id === "libre" ? -1 : infos.etoiles, te);

    // nom + sous-titre (le sous-titre disparaît sur les petites cartes)
    let compacte = h < 140;
    textFont("Cormorant Garamond");
    textStyle(BOLD);
    textSize(w < 190 ? 13 : 15);
    fill(ouvert ? 240 : 120);
    text(n.nom, x + 12, y + (compacte ? 48 : 62), w - 24, 40);
    textStyle(NORMAL);
    if (!compacte) {
      textSize(12);
      fill(ouvert ? 185 : 100);
      text(n.sousTitre, x + 12, y + 102, w - 24, 36);
    }

    // record / cadenas
    textSize(12);
    if (!ouvert) {
      this.dessinerCadenas(x + w / 2, y + h - 24);
    } else if (n.id !== "libre") {
      fill(255, 215, 90);
      text("Record : " + infos.record, x + 12, y + h - 22);
    } else {
      fill(150, 220, 255);
      text("Pour la démo du sujet", x + 12, y + h - 22);
    }
    pop();
  }

  // ===================================================================
  //  ÉCRAN DES ESSAIMS (personnages déblocables)
  // ===================================================================
  dessinerEssaims(sauvegarde) {
    this.zones = [];
    if (this.apercus === null) {
      this.apercus = {};
      for (let e of Espece.LISTE) {
        let v = new Vipere(0, 0, e.id === "geante");
        v.appliquerEspece(e);
        this.apercus[e.id] = v;
      }
    }
    let choisie = sauvegarde.especeChoisie();

    push();
    noStroke();
    fill(0, 0, 10, 200);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    fill(200, 20, 20);
    let petit = height < 650;
    // le titre laisse la place au bouton retour (en haut à gauche)
    this.texteAjuste("CHOISISSEZ VOTRE ESSAIM", width / 2, petit ? 38 : 60, width - 360, min(56, height / 12));
    textFont("Cormorant Garamond");
    fill(190);
    this.texteAjuste("Chaque essaim joue différemment. Débloquez-les en relevant les défis.", width / 2, petit ? 72 : 102, width - 40, 15);

    let parLigne = width > 900 ? 3 : 2;
    let w = min(320, (width - 40 - (parLigne - 1) * 20) / parLigne);

    let total = parLigne * w + (parLigne - 1) * 20;
    let x0 = (width - total) / 2;
    let y0 = petit ? 92 : 135;
    let nbL = ceil(Espece.LISTE.length / parLigne);
    // la hauteur des cartes s'adapte à la fenêtre
    let h = constrain((height - y0 - 16 - (nbL - 1) * 14) / nbL, 118, 230);
    for (let i = 0; i < Espece.LISTE.length; i++) {
      let e = Espece.LISTE[i];
      let x = x0 + (i % parLigne) * (w + 20);
      let y = y0 + floor(i / parLigne) * (h + 14);
      this.carteEssaim(e, x, y, w, h, e.estDebloquee(sauvegarde), e === choisie, sauvegarde);
    }
    pop();
    // bouton retour en haut à gauche : il ne cache jamais les cartes
    this.bouton("← Retour (Échap)", 86, 26, "retour", 150);
  }

  // -------------------------------------------------------------------
  //  L'ÉCRAN D'ACCUEIL : le manoir en 3D derrière, un voile sombre,
  //  des regards dans les coins (Regard), le titre, puis deux grands
  //  boutons : COMMENCER LA PARTIE, et en dessous COMMENT JOUER.
  // -------------------------------------------------------------------
  dessinerAccueil(regards, lumiere, anim) {
    this.zones = [];
    let ctx = drawingContext;
    let apparition = constrain(anim / 90, 0, 1); // fondu d'entrée
    push();
    // voile : sombre sur les bords (vignette), un peu plus clair au centre
    let vignette = ctx.createRadialGradient(width / 2, height * 0.45, min(width, height) * 0.15, width / 2, height * 0.45, max(width, height) * 0.75);
    vignette.addColorStop(0, "rgba(0,0,0,0.35)");
    vignette.addColorStop(1, "rgba(0,0,0,0.95)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
    // les regards ne restent que dans l'ombre
    for (let r of regards) r.show(lumiere, 170);

    // titre
    textAlign(CENTER, CENTER);
    let taille = min(110, width / 9, height / 7);
    let yTitre = height * 0.27;
    textFont("Cormorant Garamond");
    textStyle(NORMAL);
    textSize(min(18, width / 50));
    fill(230, 200, 160, 230 * apparition);
    // "B I E N V E N U E" espacé, élégant
    text("B I E N V E N U E   D A N S", width / 2, yTitre - taille * 0.78);
    let panne = random() < 0.025;
    textFont("Cinzel");
    ctx.shadowColor = "rgba(255,20,0," + 0.85 * apparition + ")";
    ctx.shadowBlur = panne ? 0 : 30 + 12 * sin(anim * 0.05);
    fill(panne ? color(120, 0, 0, 255 * apparition) : color(205, 10, 10, 255 * apparition));
    textSize(taille);
    text("LA NUIT DES VIPÈRES", width / 2, yTitre);
    ctx.shadowBlur = 0;
    textFont("Cormorant Garamond");
    textStyle(ITALIC);
    textSize(min(19, width / 45));
    fill(220, 220, 220, 220 * constrain((anim - 60) / 60, 0, 1));
    text("Ils sont déjà là. Ils vous regardent. Votre flamme est la dernière.", width / 2, yTitre + taille * 0.72);
    textStyle(NORMAL);
    pop();

    // les boutons apparaissent après le titre
    let b = constrain((anim - 80) / 40, 0, 1);
    if (b <= 0) return;
    let yb = height * 0.58;
    let w = min(420, width - 40);
    this.boutonLuxe("COMMENCER LA PARTIE", width / 2, yb, w, 66, "entrer", true, b);
    this.boutonLuxe("COMMENT JOUER", width / 2, yb + 84, w * 0.8, 52, "aide", false, b);
    // liens discrets
    let liens = [["Autres modes", "modes"], ["La Crypte", "crypte"], ["L'histoire", "histoire"]];
    let lw = min(170, (width - 40) / 3);
    for (let k = 0; k < liens.length; k++) {
      this.lien(liens[k][0], width / 2 + (k - 1) * lw, yb + 156, lw - 10, liens[k][1], b);
    }
    push();
    textAlign(CENTER, CENTER);
    textFont("Cormorant Garamond");
    textSize(12);
    fill(140, 140, 140, 200 * b);
    text("Entrée : commencer   ·   M : couper le son   ·   Salma Elfataoui & Wiam Talbi Alami Idrissi", width / 2, height - 22);
    pop();
  }

  // gros bouton soigné : il grossit et s'illumine au survol (animé)
  boutonLuxe(texte, cx, cy, w, h, action, principal, opacite = 1) {
    this.survols = this.survols || {};
    let x = cx - w / 2;
    let y = cy - h / 2;
    let dessus = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
    let s = (this.survols[action] = lerp(this.survols[action] || 0, dessus ? 1 : 0, 0.18));
    if (dessus && this.dernierSurvol !== action) sons.survol();
    if (dessus) this.dernierSurvol = action;
    else if (this.dernierSurvol === action) this.dernierSurvol = null;

    let ctx = drawingContext;
    push();
    translate(cx, cy);
    scale(1 + 0.05 * s);
    ctx.globalAlpha = opacite;
    ctx.shadowColor = principal ? "rgba(255,40,20,0.8)" : "rgba(255,180,90,0.6)";
    ctx.shadowBlur = 10 + 30 * s;
    let degrade = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    if (principal) {
      degrade.addColorStop(0, "rgb(" + (150 + 60 * s) + ",15,15)");
      degrade.addColorStop(1, "rgb(" + (60 + 30 * s) + ",0,5)");
    } else {
      degrade.addColorStop(0, "rgba(40,25,30," + (0.75 + 0.2 * s) + ")");
      degrade.addColorStop(1, "rgba(15,8,12,0.9)");
    }
    ctx.fillStyle = degrade;
    stroke(principal ? color(255, 120, 90) : color(220, 170, 110));
    strokeWeight(1.5 + s);
    rect(-w / 2, -h / 2, w, h, h / 2);
    ctx.shadowBlur = 0;
    noStroke();
    // reflet en haut du bouton
    fill(255, 255, 255, 18 + 15 * s);
    rect(-w / 2 + 8, -h / 2 + 4, w - 16, h * 0.4, h / 2);
    textAlign(CENTER, CENTER);
    textFont(principal ? "Cinzel" : "Cormorant Garamond");
    textStyle(principal ? NORMAL : BOLD);
    fill(principal ? color(255, 235, 220) : color(240, 215, 180));
    this.texteAjuste((principal ? "▶  " : "") + texte, 0, 1, w - 30, principal ? h * 0.48 : h * 0.34);
    textStyle(NORMAL);
    ctx.globalAlpha = 1;
    pop();
    this.zones.push({ x, y, w, h, action });
  }

  // lien discret (texte souligné au survol)
  lien(texte, cx, cy, w, action, opacite = 1) {
    let h = 26;
    let dessus = abs(mouseX - cx) < w / 2 && abs(mouseY - cy) < h / 2;
    push();
    textAlign(CENTER, CENTER);
    textFont("Cormorant Garamond");
    textSize(15);
    fill(dessus ? color(255, 200, 140, 255 * opacite) : color(200, 190, 180, 200 * opacite));
    text(texte, cx, cy);
    if (dessus) {
      stroke(255, 200, 140);
      line(cx - textWidth(texte) / 2, cy + 11, cx + textWidth(texte) / 2, cy + 11);
    }
    pop();
    this.zones.push({ x: cx - w / 2, y: cy - h / 2, w, h, action });
  }

  // -------------------------------------------------------------------
  //  COMMENT JOUER : 6 cartes avec les touches dessinées
  // -------------------------------------------------------------------
  dessinerAide() {
    this.zones = [];
    let cartes = [
      ["SE DÉPLACER", [["Z Q S D", "marcher (W A S D ou flèches)"], ["Maj", "courir"], ["C", "roulade : esquive"]]],
      ["ATTAQUER", [["", "la Sorcière tire TOUTE SEULE sur les morts"], ["", "vos vipères crachent toutes seules"], ["Espace", "SOUFFLE DE FEU : brûle les morts devant vous"]]],
      ["L'ESSAIM = VOS YEUX", [["1", "éclaireuses : elles flairent les morts invisibles"], ["2 3", "gardes autour de vous / chasseuses"], ["4 5", "serpent / leader"]]],
      ["LE BUT", [["1", "allumez les 3 braseros (restez 4 s)"], ["2", "suivez les flèches orange"], ["3", "puis battez le Spectre du manoir"]]],
      ["LIRE LES ENNEMIS", [["", "ligne rouge au sol : une brute va charger"], ["", "cercle violet : un crachat va tomber là"], ["", "ennemi doré : élite, il lâche un coffre"]]],
      ["VOS SORTS", [["E R F", "ou cliquez sur les ronds en bas de l'écran"], ["7 8 9", "choisir un pouvoir (le jeu continue)"], ["", "l'ange de pierre ne bouge que dans le noir"]]],
    ];
    push();
    noStroke();
    fill(0, 0, 5, 215);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    fill(210, 20, 20);
    let petit = height < 680;
    this.texteAjuste("COMMENT JOUER", width / 2, petit ? 38 : 60, width - 360, min(58, height / 11));
    textFont("Cormorant Garamond");
    fill(200);
    this.texteAjuste("Tout se joue au clavier. Ne laissez pas les morts éteindre votre flamme.", width / 2, petit ? 70 : 102, width - 40, 15);

    let parLigne = width > 980 ? 3 : 2;
    let ecart = 16;
    let w = min(340, (width - 40 - (parLigne - 1) * ecart) / parLigne);
    let x0 = (width - (parLigne * w + (parLigne - 1) * ecart)) / 2;
    let y0 = petit ? 90 : 130;
    let nbL = ceil(cartes.length / parLigne);
    let h = constrain((height - y0 - 100 - (nbL - 1) * ecart) / nbL, 120, 175);
    for (let i = 0; i < cartes.length; i++) {
      let [titre, lignes] = cartes[i];
      let x = x0 + (i % parLigne) * (w + ecart);
      let y = y0 + floor(i / parLigne) * (h + ecart);
      fill(25, 14, 20, 235);
      stroke(150, 60, 50);
      strokeWeight(1);
      rect(x, y, w, h, 12);
      noStroke();
      fill(255, 170, 90);
      textAlign(LEFT, TOP);
      textStyle(BOLD);
      textSize(min(16, w / 18));
      text(titre, x + 16, y + 12);
      textStyle(NORMAL);
      let hl = (h - 44) / 3;
      for (let k = 0; k < lignes.length; k++) {
        let [touche, explication] = lignes[k];
        let yl = y + 40 + k * hl + hl / 2;
        let xt = x + 16;
        if (touche !== "") xt += this.toucheClavier(touche, x + 16, yl) + 10;
        else {
          fill(255, 120, 80);
          circle(x + 22, yl, 6);
          xt += 16;
        }
        fill(225);
        textAlign(LEFT, CENTER);
        textSize(min(14, w / 24));
        text(explication, xt, yl);
      }
    }
    pop();
    let yb = height - 46;
    this.boutonLuxe("COMMENCER LA PARTIE", width / 2 + 110, yb, min(300, width / 2 - 30), 56, "entrer", true);
    this.boutonLuxe("← RETOUR", width / 2 - 170, yb, 160, 46, "accueil", false);
  }

  // une touche de clavier dessinée (retourne sa largeur)
  toucheClavier(t, x, y) {
    push();
    textFont("Cormorant Garamond");
    textStyle(BOLD);
    textSize(13);
    let w = max(28, textWidth(t) + 16);
    fill(60, 55, 60);
    rect(x, y - 13, w, 28, 5);
    fill(225, 220, 210);
    rect(x, y - 15, w, 26, 5);
    fill(30);
    textAlign(CENTER, CENTER);
    text(t, x + w / 2, y - 2);
    pop();
    return w;
  }

  // -------------------------------------------------------------------
  //  LE GRIMOIRE : choisir 3 sorts avant la nuit (touches E, R, F).
  //  Les sorts fermés s'achètent avec les âmes (clic).
  // -------------------------------------------------------------------
  dessinerGrimoire(sauvegarde) {
    this.zones = [];
    let choisis = sauvegarde.sortsChoisis();
    let ames = sauvegarde.donnees.ames || 0;
    push();
    noStroke();
    fill(4, 0, 8, 225);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    let petit = height < 680;
    textFont("Cinzel");
    fill(210, 20, 20);
    this.texteAjuste("LE GRIMOIRE", width / 2, petit ? 34 : 52, width - 360, min(56, height / 12));
    textFont("Cormorant Garamond");
    fill(205);
    this.texteAjuste("Choisissez 3 sortilèges pour cette nuit. Chacun est un comportement du cours, devenu magie.", width / 2, petit ? 64 : 92, width - 40, 15);
    fill(160, 230, 255);
    textSize(15);
    text("✦ " + ames + " âmes", width - 90, 26);

    let parLigne = width > 1050 ? 4 : 2;
    let ecart = 14;
    let w = min(280, (width - 40 - (parLigne - 1) * ecart) / parLigne);
    let x0 = (width - (parLigne * w + (parLigne - 1) * ecart)) / 2;
    let y0 = petit ? 84 : 122;
    let nbL = ceil(Grimoire.SORTS.length / parLigne);
    let h = constrain((height - y0 - 150 - (nbL - 1) * ecart) / nbL, 105, 200);
    for (let i = 0; i < Grimoire.SORTS.length; i++) {
      let d = Grimoire.SORTS[i];
      let x = x0 + (i % parLigne) * (w + ecart);
      let y = y0 + floor(i / parLigne) * (h + ecart);
      let ouvert = sauvegarde.sortOuvert(d);
      let rang = choisis.indexOf(d.id);
      let dessus = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
      let c = color(d.couleur);
      // carte
      drawingContext.shadowColor = d.couleur;
      drawingContext.shadowBlur = rang >= 0 ? 22 : dessus ? 10 : 0;
      fill(rang >= 0 ? color(35, 18, 30, 245) : color(16, 10, 20, 235));
      stroke(rang >= 0 ? c : dessus ? color(160) : color(70, 55, 70));
      strokeWeight(rang >= 0 ? 2.5 : 1);
      rect(x, y, w, h, 12);
      drawingContext.shadowBlur = 0;
      noStroke();
      // médaillon de couleur avec la touche si choisi
      fill(ouvert ? c : color(70));
      circle(x + 30, y + 30, 34);
      fill(10);
      textStyle(BOLD);
      textSize(16);
      textAlign(CENTER, CENTER);
      text(rang >= 0 ? Grimoire.TOUCHES[rang] : ouvert ? "" : "🔒", x + 30, y + 31);
      textAlign(LEFT, CENTER);
      fill(ouvert ? 255 : 150);
      textSize(min(16, w / 16));
      text(d.nom, x + 56, y + 24);
      textStyle(ITALIC);
      textSize(11);
      fill(ouvert ? c : color(120));
      text(d.cours, x + 56, y + 42);
      textStyle(NORMAL);
      fill(ouvert ? 210 : 130);
      textAlign(LEFT, TOP);
      textSize(min(13, w / 21));
      text(d.texte, x + 14, y + 62, w - 28, h - 90);
      // bas de carte : recharge ou prix
      textAlign(LEFT, CENTER);
      textSize(12);
      fill(150);
      text("Recharge " + d.recharge + " s", x + 14, y + h - 16);
      textAlign(RIGHT, CENTER);
      if (!ouvert) {
        fill(ames >= d.prix ? color(160, 230, 255) : color(170, 90, 90));
        text("✦ " + d.prix + " — acheter", x + w - 14, y + h - 16);
      } else if (rang >= 0) {
        fill(c);
        text("CHOISI", x + w - 14, y + h - 16);
      }
      this.zones.push({ x, y, w, h, action: ouvert ? "choisirSort" : "acheterSort", def: d });
    }
    pop();
    // DIFFICULTÉ : 3 boutons (Facile par défaut)
    let choisie = Difficulte.parId(sauvegarde.donnees.difficulte);
    let wd = min(170, (width - 80) / 3);
    push();
    textAlign(CENTER, CENTER);
    textFont("Cormorant Garamond");
    for (let i = 0; i < Difficulte.LISTE.length; i++) {
      let d = Difficulte.LISTE[i];
      let cx = width / 2 + (i - 1) * (wd + 12);
      let cy = height - 104;
      let actif = d === choisie;
      let dessus = abs(mouseX - cx) < wd / 2 && abs(mouseY - cy) < 17;
      fill(actif ? color(d.couleur) : dessus ? color(60, 45, 60) : color(25, 18, 28, 230));
      stroke(d.couleur);
      strokeWeight(1.5);
      rect(cx - wd / 2, cy - 17, wd, 34, 17);
      noStroke();
      fill(actif ? 15 : 230);
      textStyle(BOLD);
      textSize(16);
      text(d.nom, cx, cy);
      this.zones.push({ x: cx - wd / 2, y: cy - 17, w: wd, h: 34, action: "difficulte", id: d.id });
    }
    textStyle(ITALIC);
    textSize(13);
    fill(200);
    text(choisie.texte, width / 2, height - 78);
    pop();
    let yb = height - 40;
    this.boutonLuxe("PARTIR DANS LA NUIT", width / 2 + 110, yb, min(320, width / 2 - 30), 56, "partir", true);
    this.boutonLuxe("← RETOUR", width / 2 - 170, yb, 160, 46, "accueil", false);
  }

  // le visage du jump scare (p de 0 à 1 : il grossit vers l'écran)
  visageCri(p) {
    push();
    background(0);
    translate(width / 2 + random(-12, 12), height / 2 + random(-12, 12));
    scale((min(width, height) / 400) * lerp(0.8, 1.45, p));
    noStroke();
    fill(225, 230, 235);
    ellipse(0, 0, 230, 300);
    fill(5);
    ellipse(-50, -40, 55, 80);
    ellipse(50, -40, 55, 80);
    fill(200, 0, 0);
    circle(-50, -35, 10);
    circle(50, -35, 10);
    fill(5);
    ellipse(0, 80, 80, 120);
    pop();
  }

  // -------------------------------------------------------------------
  //  LA CRYPTE : boutique d'améliorations permanentes (touches 1 à 6)
  // -------------------------------------------------------------------
  dessinerCrypte(sauvegarde) {
    this.zones = [];
    push();
    noStroke();
    fill(0, 0, 10, 210);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    let petit = height < 650;
    textFont("Cinzel");
    fill(200, 20, 20);
    this.texteAjuste("LA CRYPTE", width / 2, petit ? 36 : 58, width - 360, min(60, height / 11));
    textFont("Cormorant Garamond");
    fill(190);
    this.texteAjuste("Dépensez les âmes de L'Invasion : ces améliorations sont permanentes.", width / 2, petit ? 68 : 100, width - 40, 15);
    fill(160, 230, 255);
    textSize(20);
    text("✦ " + (sauvegarde.donnees.ames || 0) + " âmes", width / 2, petit ? 94 : 132);

    let liste = Crypte.LISTE;
    let parLigne = width > 900 ? 3 : 2;
    let w = min(330, (width - 40 - (parLigne - 1) * 18) / parLigne);
    let x0 = (width - (parLigne * w + (parLigne - 1) * 18)) / 2;
    let y0 = petit ? 114 : 160;
    let nbL = ceil(liste.length / parLigne);
    let h = constrain((height - y0 - 20 - (nbL - 1) * 14) / nbL, 96, 170);
    let ames = sauvegarde.donnees.ames || 0;
    for (let i = 0; i < liste.length; i++) {
      let d = liste[i];
      let n = sauvegarde.niveauCrypte(d.id);
      let prix = Crypte.prix(d, n);
      let x = x0 + (i % parLigne) * (w + 18);
      let y = y0 + floor(i / parLigne) * (h + 14);
      let max_ = n >= d.max;
      let possible = !max_ && ames >= prix;
      let survole = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
      // carte
      fill(survole && possible ? color(50, 20, 35, 240) : color(20, 12, 25, 230));
      stroke(possible ? d.couleur : color(90, 70, 90));
      strokeWeight(survole && possible ? 2.5 : 1.2);
      rect(x, y, w, h, 10);
      noStroke();
      fill(d.couleur);
      textAlign(LEFT, TOP);
      textSize(min(19, h / 6));
      textStyle(BOLD);
      text((i + 1) + ". " + d.nom, x + 14, y + 12);
      textStyle(NORMAL);
      fill(215);
      textSize(min(14, h / 9));
      text(d.texte(n), x + 14, y + 12 + h / 5.2, w - 28, h * 0.4);
      // niveaux achetés (petits losanges)
      for (let k = 0; k < d.max; k++) {
        let cx = x + 20 + k * 18;
        let cy = y + h - 22;
        fill(k < n ? d.couleur : color(60, 50, 65));
        quad(cx, cy - 6, cx + 6, cy, cx, cy + 6, cx - 6, cy);
      }
      // prix
      textAlign(RIGHT, CENTER);
      textSize(15);
      fill(max_ ? color(255, 215, 90) : possible ? color(160, 230, 255) : color(150, 90, 90));
      text(max_ ? "MAX" : "✦ " + prix, x + w - 14, y + h - 22);
      if (!max_) this.zones.push({ x, y, w, h, action: "acheter", def: d });
    }
    pop();
    this.bouton("← Retour (Échap)", 86, 26, "retour", 150);
  }

  carteEssaim(e, x, y, w, h, ouvert, choisie, sauvegarde) {
    // k : facteur d'échelle si la carte est moins haute (petite fenêtre)
    let k = h / 230;
    let survol = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
    push();
    fill(choisie ? color(40, 25, 10, 240) : color(16, 8, 24, 235));
    stroke(choisie ? color(255, 200, 80) : survol && ouvert ? color(255, 80, 80) : color(80, 55, 95));
    strokeWeight(choisie ? 3 : survol ? 2 : 1);
    rect(x, y, w, h, 12);

    // aperçu animé : une vraie Vipere de l'espèce, qui ondule
    noStroke();
    fill(0, 0, 0, 120);
    ellipse(x + w / 2, y + 40 * k + 10, w * 0.7, 70 * k);
    if (ouvert) {
      let v = this.apercus[e.id];
      let angle = sin(frameCount * 0.02 + x) * 0.5;
      v.pos.set(x + w / 2 + 20, y + 40 * k + 10);
      v.vel = p5.Vector.fromAngle(angle).mult(v.maxSpeed * 0.8);
      v.direction = p5.Vector.fromAngle(angle);
      v.show((e.id === "geante" ? 1.1 : 1.8) * k);
    } else {
      this.dessinerCadenas(x + w / 2, y + 44 * k + 10);
    }

    textAlign(CENTER, TOP);
    noStroke();
    textFont("Cormorant Garamond");
    textStyle(BOLD);
    textSize(17);
    fill(ouvert ? 240 : 130);
    let yNom = y + max(58, 104 * k);
    text(e.nom, x + w / 2, yNom);
    textStyle(NORMAL);
    textSize(13);
    if (ouvert) {
      fill(205);
      textSize(h < 170 ? 12 : 13);
      text(e.special, x + 14, yNom + 22, w - 28, y + h - 30 - (yNom + 22));
      fill(choisie ? color(255, 200, 80) : color(150, 220, 255));
      textSize(13);
      text(choisie ? "★ CHOISI" : "Cliquer pour choisir", x + w / 2, y + h - 30);
      this.zones.push({ x, y, w, h, action: "espece", espece: e });
    } else {
      // condition + barre de progression : le prochain objectif
      fill(170);
      textSize(h < 170 ? 12 : 13);
      text(e.condition.texte, x + 14, yNom + 22, w - 28, 34);
      let p = e.progression(sauvegarde);
      let bx = x + 30;
      let bw = w - 60;
      fill(255, 255, 255, 30);
      rect(bx, y + h - 44, bw, 10, 5);
      fill(255, 120, 60);
      rect(bx, y + h - 44, bw * (p.actuel / p.cible), 10, 5);
      fill(200);
      textSize(12);
      text(p.actuel + " / " + p.cible, x + w / 2, y + h - 28);
      this.zones.push({ x, y, w, h, action: "especeVerrouillee", espece: e });
    }
    pop();
  }

  // ===================================================================
  //  L'HISTOIRE : pourquoi on est là, ce qu'on fait
  // ===================================================================
  dessinerHistoire(porteur) {
    this.zones = [];
    push();
    noStroke();
    fill(0, 0, 8, 205);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    fill(255, 190, 90);
    drawingContext.shadowColor = "rgba(255, 150, 40, 0.6)";
    drawingContext.shadowBlur = 25;
    textSize(min(64, width / 14));
    text("LA DERNIÈRE FLAMME", width / 2, height * 0.12);
    drawingContext.shadowBlur = 0;

    let paragraphes = [
      "Chaque nuit, les morts se relèvent. Ils n'ont qu'un but : éteindre la dernière flamme sacrée.",
      "Cette flamme brûle dans VOTRE lanterne. Vous êtes la Sorcière qui la garde.",
      "Sa lumière charme les vipères de la nuit : elles suivent la lanterne partout, vous protègent et crachent leur venin sur tout ce qui approche.",
      "Marchez (ZQSD), lancez des boules de feu (Espace), donnez des ordres à l'essaim (E, R, F). Rallumez les trois braseros du rituel : la porte du manoir s'ouvrira sur le Spectre.",
    ];
    textFont("Cormorant Garamond");
    textSize(min(19, width / 60));
    let w = min(760, width - 60);
    let y = height * 0.21;
    for (let i = 0; i < paragraphes.length; i++) {
      fill(i === 1 ? color(255, 210, 120) : color(225));
      textAlign(CENTER, TOP);
      text(paragraphes[i], width / 2 - w / 2, y, w, 70);
      y += i === 1 ? 44 : 66;
    }

    // la main qui tient la lanterne, qui se balance (démonstration)
    let mx = width / 2 + sin(frameCount * 0.03) * 120;
    let my = height * 0.72 + cos(frameCount * 0.045) * 20;
    porteur.applyBehaviors(createVector(mx, my));
    porteur.update();
    porteur.dessinerBras();
    let ctx = drawingContext;
    let gr = ctx.createRadialGradient(porteur.pos.x, porteur.pos.y, 0, porteur.pos.x, porteur.pos.y, 140);
    gr.addColorStop(0, "rgba(255,170,70,0.25)");
    gr.addColorStop(1, "rgba(255,170,70,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(porteur.pos.x - 140, porteur.pos.y - 140, 280, 280);
    porteur.dessinerLampe(1);
    pop();

    this.bouton("Entrer dans la nuit  (Entrée)", width / 2, height * 0.9, "commencer", 320);
  }

  // nb = -1 : pas d'étoiles (mode libre)
  dessinerEtoiles(x, y, nb, taille) {
    if (nb < 0) return;
    push();
    for (let i = 0; i < 3; i++) {
      let pleine = i < nb;
      fill(pleine ? color(255, 205, 60) : color(60, 50, 70));
      stroke(pleine ? color(120, 80, 0) : color(30));
      strokeWeight(1);
      this.etoile(x + i * (taille + 4) + taille / 2, y, taille / 2, taille / 4.5);
    }
    pop();
  }

  etoile(cx, cy, r1, r2) {
    beginShape();
    for (let a = -HALF_PI, i = 0; i < 10; i++, a += PI / 5) {
      let r = i % 2 === 0 ? r1 : r2;
      vertex(cx + cos(a) * r, cy + sin(a) * r);
    }
    endShape(CLOSE);
  }

  dessinerCadenas(x, y) {
    push();
    noFill();
    stroke(110);
    strokeWeight(3);
    arc(x, y - 6, 16, 18, PI, TWO_PI);
    noStroke();
    fill(110);
    rect(x - 11, y - 6, 22, 16, 3);
    pop();
  }

  // ===================================================================
  //  HUD en jeu
  // ===================================================================
  dessinerHUD(partie) {
    if (partie instanceof PartieInvasion) {
      this.dessinerHUDInvasion(partie);
      return;
    }
    this.zones = [];
    let n = partie.niveau;
    push();
    textFont("Cormorant Garamond");

    // --- en haut à gauche : niveau + objectif
    this.panneau(12, 12, 270, 66);
    noStroke();
    textAlign(LEFT, TOP);
    fill(255, 90, 90);
    textFont("Cinzel");
    textSize(20);
    text(n.numero + "  " + n.nom, 24, 18);
    textFont("Cormorant Garamond");
    textSize(14);
    fill(230);
    text(this.texteObjectif(partie), 24, 48);

    // --- en haut au centre : score + combo
    if (!partie.libre) {
      textAlign(CENTER, TOP);
      textFont("Cinzel");
      fill(255, 220, 120);
      stroke(0);
      strokeWeight(4);
      textSize(38);
      text(partie.score, width / 2, 10);
      noStroke();
      if (partie.combo > 1) {
        fill(120, 230, 255);
        textSize(22);
        text("COMBO x" + partie.combo, width / 2, 52);
        fill(120, 230, 255, 160);
        rect(width / 2 - 50, 80, 100 * (partie.chronoCombo / 240), 4, 2);
      }
      if (partie.multiplicateur > 1) {
        fill(255, 60, 60);
        textSize(18);
        text("POINTS x" + partie.multiplicateur, width / 2, partie.combo > 1 ? 88 : 54);
      }
    }

    this.panneauMeteo(partie);

    // --- en bas à gauche : mode, vipères, venin
    let hBas = partie.libre ? 112 : 92;
    this.panneau(12, height - hBas - 12, 300, hBas);
    noStroke();
    textAlign(LEFT, TOP);
    textFont("Cormorant Garamond");
    fill(255, 120, 120);
    textSize(15);
    let nomsModes = { normal: "NORMAL", snake: "SNAKE", leader: "LEADER", attaque: "ATTAQUE" };
    let imposé = n.modeImpose ? " (imposé)" : "";
    text("Mode : " + nomsModes[partie.modeEffectif] + imposé, 24, height - hBas);
    fill(220);
    textSize(13);
    text("Vipères : " + partie.viperes.length + "    Âmes : " + partie.ames + "    Perdues : " + partie.viperesPerdues,
      24, height - hBas + 22);
    if (partie.libre) {
      fill(200);
      text("n : normal   s : snake   l : leader   e : ennemi", 24, height - hBas + 44);
      text("d : debug   v : + vipère   clic : + obstacle", 24, height - hBas + 62);
      fill(140);
      text("P : pause / menu", 24, height - hBas + 80);
    } else {
      // jauge de venin
      fill(200);
      text("Venin (ESPACE)", 24, height - hBas + 46);
      fill(255, 255, 255, 40);
      rect(130, height - hBas + 48, 160, 10, 4);
      fill(partie.venin > 15 ? color(140, 255, 90) : color(255, 80, 60));
      rect(130, height - hBas + 48, 1.6 * partie.venin, 10, 4);
      fill(140);
      text("P : pause   M : son", 24, height - hBas + 66);
    }

    this.barreBoss(partie);

    // --- debug
    if (Vehicle.debug) {
      fill(0, 255, 0);
      textAlign(RIGHT, TOP);
      textSize(13);
      text("DEBUG  " + floor(frameRate()) + " fps", width - 16, 100);
      stroke(0, 255, 0, 120);
      line(0, limiteHaut, width, limiteHaut);
    }
    pop();

    this.dessinerBanniere(partie.banniere);
  }

  // météo + événement en cours (en haut à droite)
  panneauMeteo(partie) {
    push();
    textFont("Cormorant Garamond");
    this.panneau(width - 262, 12, 250, partie.evenements.enCours() ? 78 : 50);
    noStroke();
    textAlign(LEFT, TOP);
    textFont("Cormorant Garamond");
    textSize(14);
    fill(170, 200, 255);
    text(partie.meteo.nom, width - 250, 20);
    this.flecheVent(width - 40, 30, partie.meteo.vent);
    textSize(11);
    fill(150);
    text("vent", width - 74, 24);
    let evt = partie.evenements.enCours();
    if (evt) {
      fill(evt.couleur);
      textSize(13);
      text(evt.nom, width - 250, 44);
      let reste = min(1, partie.evenements.actif.reste / evt.duree);
      fill(255, 255, 255, 60);
      rect(width - 250, 66, 226, 4, 2);
      fill(evt.couleur);
      rect(width - 250, 66, 226 * reste, 4, 2);
    }

    pop();
  }

  // grande barre de vie du Spectre (en bas au centre)
  barreBoss(partie) {
    push();
    let boss = partie.ennemis.find((e) => e instanceof Ennemi && e.estBoss);
    if (boss) {
      let w = min(520, width * 0.5);
      let x = (width - w) / 2;
      // en 3D, la barre d'actions occupe le bas : la barre du boss monte
      let y = partie.monde3D ? 128 : height - 46;
      this.panneau(x - 12, y - 30, w + 24, 52);
      noStroke();
      textAlign(CENTER, TOP);
      fill(220, 240, 255);
      textFont("Cinzel");
      textSize(18);
      text("LE SPECTRE — PHASE " + boss.phase(), width / 2, y - 26);
      fill(255, 255, 255, 40);
      rect(x, y, w, 12, 5);
      fill([0, color(160, 230, 255), color(190, 150, 255), color(255, 90, 90)][boss.phase()]);
      rect(x, y, w * max(0, boss.pv / boss.pvMax), 12, 5);
    }

    pop();
  }

  texteObjectif(partie) {
    let n = partie.niveau;
    let reste = partie.tempsRestant();
    let chrono = reste !== null ? "   ⏱ " + this.formatTemps(reste) : "";
    switch (n.objectif.type) {
      case "collecte":
        return "Âmes : " + partie.ames + " / " + n.objectif.cible + chrono;
      case "survie":
        return "Protégez la Reine" + chrono;
      case "boss":
        return "Exorcisez le Spectre   ⏱ " + this.formatTemps(partie.frames / 60);
      case "infini":
        return "Survie   ⏱ " + this.formatTemps(partie.frames / 60);
      default:
        return "Mode libre — démonstration du sujet";
    }
  }

  formatTemps(s) {
    s = max(0, floor(s));
    return floor(s / 60) + ":" + nf(s % 60, 2);
  }

  // panneau du HUD : verre sombre qui s'efface vers la droite, avec un
  // fin liseré doré à gauche (style "vieux grimoire")
  panneau(x, y, w, h) {
    push();
    let ctx = drawingContext;
    let gr = ctx.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, "rgba(8,4,10,0.82)");
    gr.addColorStop(1, "rgba(8,4,10,0.25)");
    ctx.fillStyle = gr;
    noStroke();
    rect(x, y, w, h, 4);
    stroke(200, 160, 90, 170);
    strokeWeight(1.5);
    line(x, y + 4, x, y + h - 4);
    stroke(200, 160, 90, 60);
    strokeWeight(1);
    line(x, y, x + w * 0.7, y);
    line(x, y + h, x + w * 0.7, y + h);
    pop();
  }

  flecheVent(x, y, vent) {
    let force = min(1, vent.mag() / 0.06);
    push();
    translate(x, y);
    rotate(vent.heading());
    stroke(170, 200, 255);
    strokeWeight(2);
    let l = 6 + 16 * force;
    line(-l / 2, 0, l / 2, 0);
    line(l / 2, 0, l / 2 - 5, -4);
    line(l / 2, 0, l / 2 - 5, 4);
    pop();
  }

  // grand titre qui apparaît puis s'efface (événement, météo, niveau)
  dessinerBanniere(b) {
    if (b === null) return;
    let t = b.vie / b.duree;
    let alpha = t > 0.85 ? map(t, 1, 0.85, 0, 255) : t < 0.2 ? map(t, 0.2, 0, 255, 0) : 255;
    push();
    textAlign(CENTER, CENTER);
    let y = height * 0.3;
    noStroke();
    fill(0, 0, 0, alpha * 0.45);
    rect(0, y - 46, width, 92);
    let c = color(b.couleur);
    c.setAlpha(alpha);
    fill(c);
    stroke(0, alpha);
    strokeWeight(5);
    textFont("Cinzel");
    textSize(min(52, width / 16));
    text(b.titre, width / 2, y - 10);
    noStroke();
    fill(235, alpha);
    textFont("Cormorant Garamond");
    textSize(16);
    text(b.texte, width / 2, y + 28);
    pop();
  }

  // ===================================================================
  //  HUD de L'Invasion
  // ===================================================================
  dessinerHUDInvasion(p) {
    this.zones = [];
    push();
    // --- barre d'expérience tout en haut
    noStroke();
    fill(0, 0, 0, 170);
    rect(0, 0, width, 10);
    fill(110, 220, 255);
    rect(0, 0, width * (p.xp / p.xpSuivant), 10);

    // --- en haut à gauche : niveau, aube, (vie), flamme
    let avecVie = p.vieMax !== undefined;
    this.panneau(12, 18, 270, avecVie ? 116 : 96);
    textAlign(LEFT, TOP);
    textFont("Cinzel");
    fill(255, 90, 90);
    textSize(22);
    text("☠ L'INVASION — NIV. " + p.niveauJoueur, 24, 24);
    textFont("Cormorant Garamond");
    textSize(14);
    fill(230);
    let reste = (PartieInvasion.DUREE_AUBE - p.frames) / 60;
    text("Aube dans " + this.formatTemps(reste) + "    Horde : " + p.horde.length, 24, 56);
    // jauge de VIE de la Sorcière (3D) : à 0, la partie est perdue
    let yf = 80;
    if (avecVie) {
      let v = p.vie / p.vieMax;
      fill(255, 120, 120);
      textSize(13);
      text("Vie", 24, 80);
      fill(255, 255, 255, 40);
      rect(84, 82, 186, 10, 5);
      fill(v > 0.3 ? color(220, 40, 50) : color(255, 30, 30, frameCount % 16 < 8 ? 255 : 110));
      rect(84, 82, 186 * v, 10, 5);
      fill(255);
      textSize(10);
      text(ceil(p.vie) + " / " + p.vieMax, 200, 81);
      yf = 100;
    }
    // jauge de la flamme : si elle tombe à 0, la partie est perdue
    fill(255, 190, 90);
    textSize(13);
    text("Flamme", 24, yf);
    fill(255, 255, 255, 40);
    rect(84, yf + 2, 186, 10, 5);
    let f = p.flamme / 100;
    fill(f > 0.35 ? color(255, 170, 50) : color(255, 60, 40, frameCount % 20 < 10 ? 255 : 120));
    rect(84, yf + 2, 186 * f, 10, 5);

    // --- score + série
    textAlign(CENTER, TOP);
    textFont("Cinzel");
    fill(255, 220, 120);
    stroke(0);
    strokeWeight(4);
    textSize(40);
    text(p.score, width / 2, 16);
    noStroke();
    if (p.serie >= 5) {
      fill(255, 120, 60);
      textSize(20 + min(p.serie, 40) / 3);
      text("SÉRIE ×" + p.serie, width / 2, 60);
    }
    if (p.multiplicateur > 1) {
      fill(255, 60, 60);
      textSize(18);
      text("POINTS x" + p.multiplicateur, width / 2, p.serie >= 5 ? 92 : 62);
    }
    pop();

    this.panneauMeteo(p);

    // --- en bas à gauche : mode et essaim (en 3D : les rôles)
    if (p.monde3D) this.panneauRoles(p);
    else {
    push();
    let h = 82;
    this.panneau(12, height - h - 12, 330, h);
    noStroke();
    textAlign(LEFT, TOP);
    textFont("Cormorant Garamond");
    let infoMode = {
      normal: "NORMAL — équilibré",
      snake: "SNAKE — +30 % de vitesse",
      leader: "LEADER — +33 % de cadence",
    };
    fill(255, 120, 120);
    textSize(15);
    text("Mode : " + infoMode[p.mode], 24, height - h - 2);
    fill(220);
    textSize(13);
    text("Vipères : " + p.viperes.length + "    Morts-vivants détruits : " + p.kills, 24, height - h + 20);
    fill(140);
    text(p.monde3D ? "1 2 3 : modes   Maj : courir   C : roulade   P : pause"
      : "n / s / l : modes    P : pause    M : son", 24, height - h + 42);
    pop();
    }

    // --- en bas au centre : les actions de la Sorcière et leur recharge
    if (p.monde3D) this.barreActions(p);
    // --- en bas à droite : pouvoirs acquis
    this.listePouvoirs(p);
    this.barreBoss(p);
    if (Vehicle.debug) {
      push();
      fill(0, 255, 0);
      textAlign(RIGHT, TOP);
      textSize(13);
      text("DEBUG  " + floor(frameRate()) + " fps", width - 16, 100);
      pop();
    }
    this.dessinerBanniere(p.banniere);
    if (p.choix !== null) {
      if (p.choixSansPause) this.dessinerChoixCompact(p);
      else this.dessinerChoix(p);
    }
  }

  // barre de sorts (comme dans un vrai jeu) : des médaillons ronds,
  // un arc qui se remplit pendant la recharge
  barreActions(p) {
    let s = p.sorciere;
    let actions = [["Espace", "Souffle de feu", "#ff7030", p.delaiSouffle / 72, false]];
    p.sortileges.slots.forEach((slot, i) => {
      actions.push([Grimoire.TOUCHES[i], slot.def.nom, slot.def.couleur, slot.recharge / p.sortileges.dureeRecharge(slot.def),
        slot.def.id === "serpent" && p.modeCommande === "serpent"]);
    });
    actions.push(["C", "Roulade", "#c0c0c0", s.delaiRoulade / 55, s.roulade > 0]);
    let r = min(32, width / 26);
    let ecart = r * 2 + 26;
    let x0 = width / 2 - ((actions.length - 1) * ecart) / 2;
    let y = height - r - 30;
    push();
    textAlign(CENTER, CENTER);
    textFont("Cormorant Garamond");
    for (let i = 0; i < actions.length; i++) {
      let [touche, nom, couleur, recharge, actif] = actions[i];
      let x = x0 + i * ecart;
      let c = color(couleur);
      let pret = recharge <= 0;
      // médaillon
      noStroke();
      // halo du sort prêt : un anneau translucide (pas d'ombre floue du
      // canvas, trop lente à dessiner à chaque image)
      if (pret) {
        noFill();
        stroke(red(c), green(c), blue(c), 70 + 40 * sin(frameCount * 0.08 + i));
        strokeWeight(6);
        circle(x, y, r * 2 + 6);
        noStroke();
      }
      fill(12, 8, 16, 225);
      circle(x, y, r * 2);
      // recharge : part sombre qui se réduit (comme une horloge)
      if (!pret) {
        fill(0, 0, 0, 170);
        arc(x, y, r * 2, r * 2, -HALF_PI, -HALF_PI + TWO_PI * min(1, recharge), PIE);
      }
      noFill();
      stroke(pret ? c : color(80, 70, 90));
      strokeWeight(actif ? 4 : 2.5);
      circle(x, y, r * 2);
      noStroke();
      // on peut aussi CLIQUER sur un sort (E R F) pour le lancer
      if (i === 0) this.zones.push({ x: x - r, y: y - r, w: r * 2, h: r * 2, action: "souffle" });
      if (i >= 1 && i <= p.sortileges.slots.length) this.zones.push({ x: x - r, y: y - r, w: r * 2, h: r * 2, action: "sort", index: i - 1 });
      fill(pret ? 255 : 140);
      textStyle(BOLD);
      textSize(touche.length > 1 ? r * 0.36 : r * 0.62);
      text(touche, x, y);
      textStyle(NORMAL);
      textSize(11);
      fill(pret ? c : color(130));
      this.texteAjuste(nom, x, y + r + 12, ecart - 4, 11);
    }
    pop();
  }

  // les 5 rôles de l'essaim (touches 1 à 5), en bas à gauche
  panneauRoles(p) {
    let roles = [
      ["1", "eclaireur", "Éclaireuses", "partent flairer les morts dans le noir"],
      ["2", "garde", "Gardes", "tournent autour de vous"],
      ["3", "chasseur", "Chasseuses", "poursuivent les morts repérés"],
      ["4", "snake", "Serpent", "une seule chaîne derrière vous"],
      ["5", "leader", "Leader", "la Reine mène, les autres suivent"],
    ];
    let x = 14;
    let y = height - 150;
    push();
    this.panneau(x - 4, y - 8, 230, 140);
    textFont("Cormorant Garamond");
    textAlign(LEFT, CENTER);
    for (let i = 0; i < roles.length; i++) {
      let [t, id, nom] = roles[i];
      let actif = p.mode === id;
      let yl = y + 8 + i * 21;
      this.zones.push({ x: x, y: yl - 10, w: 200, h: 20, action: "role", touche: t });
      noStroke();
      fill(actif ? color(90, 200, 110) : color(60, 60, 70));
      rect(x + 4, yl - 8, 18, 16, 4);
      fill(actif ? 10 : 200);
      textStyle(BOLD);
      textSize(11);
      textAlign(CENTER, CENTER);
      text(t, x + 13, yl);
      textAlign(LEFT, CENTER);
      textStyle(actif ? BOLD : NORMAL);
      textSize(13);
      fill(actif ? color(140, 255, 150) : 190);
      text(nom, x + 30, yl);
    }
    let actif = roles.find((r) => r[1] === p.mode);
    fill(170);
    textSize(11);
    textStyle(ITALIC);
    if (actif) this.texteAjuste(actif[3], x + 110, y + 116, 210, 11);
    textStyle(NORMAL);
    pop();
  }

  listePouvoirs(p) {
    let acquis = Amelioration.LISTE.filter((a) => p.niv(a.id) > 0);
    if (acquis.length === 0) return;
    push();
    let w = 210;
    let h = 16 + acquis.length * 20;
    let x = width - w - 12;
    let y = height - h - 12;
    this.panneau(x, y, w, h);
    textFont("Cormorant Garamond");
    textSize(12);
    textAlign(LEFT, CENTER);
    for (let i = 0; i < acquis.length; i++) {
      let a = acquis[i];
      let ly = y + 18 + i * 20;
      noStroke();
      fill(a.couleur);
      circle(x + 16, ly, 10);
      fill(225);
      text(a.nom, x + 28, ly);
      for (let k = 0; k < a.max; k++) {
        fill(k < p.niv(a.id) ? color(a.couleur) : color(70));
        rect(x + w - 14 - (a.max - k) * 9, ly - 4, 6, 8, 1);
      }
    }
    pop();
  }

  // les 3 cartes de pouvoir à choisir (le jeu est en pause)
  // choix d'un pouvoir SANS PAUSE (3D) : 3 petites cartes sur la droite,
  // touches 7, 8, 9 ou clic ; le jeu continue pendant ce temps
  dessinerChoixCompact(p) {
    let w = min(250, width * 0.24);
    let h = 62;
    let x = width - w - 14;
    let y0 = height * 0.3;
    push();
    textFont("Cinzel");
    textAlign(RIGHT, BOTTOM);
    textSize(15);
    fill(120, 220, 255, 200 + 55 * sin(frameCount * 0.15));
    text("NIVEAU " + p.niveauJoueur + " — NOUVEAU POUVOIR", width - 16, y0 - 8);
    for (let i = 0; i < p.choix.length; i++) {
      let a = p.choix[i];
      let y = y0 + i * (h + 8);
      let dessus = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
      let niv = p.niv(a.id);
      fill(12, 8, 20, dessus ? 240 : 205);
      stroke(a.couleur);
      strokeWeight(dessus ? 2.5 : 1.2);
      rect(x, y, w, h, 10);
      noStroke();
      fill(a.couleur);
      circle(x + 26, y + h / 2, 32);
      fill(10);
      textAlign(CENTER, CENTER);
      textFont("Cinzel");
      textStyle(BOLD);
      textSize(16);
      text(7 + i, x + 26, y + h / 2 + 1);
      textFont("Cormorant Garamond");
      textAlign(LEFT, TOP);
      textSize(15);
      fill(245);
      text(a.nom + (niv > 0 ? "  (niv. " + (niv + 1) + ")" : ""), x + 50, y + 8);
      textStyle(NORMAL);
      textSize(12);
      fill(200);
      text(a.texte(niv), x + 50, y + 28, w - 58, h - 30);
      this.zones.push({ x, y, w, h, action: "choisir", index: i });
    }
    pop();
  }

  dessinerChoix(p) {
    push();
    noStroke();
    fill(0, 0, 10, 190);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    fill(110, 220, 255);
    textSize(min(54, width / 18));
    text("NIVEAU " + p.niveauJoueur + " — CHOISISSEZ UN POUVOIR", width / 2, height * 0.2);
    textFont("Cormorant Garamond");
    fill(190);
    textSize(15);
    text("Cliquez sur une carte, ou touches 1, 2, 3", width / 2, height * 0.2 + 46);

    let w = min(260, (width - 80) / 3);
    let h = 250;
    let total = p.choix.length * w + (p.choix.length - 1) * 24;
    let x0 = (width - total) / 2;
    let y = height / 2 - h / 2 + 30;
    for (let i = 0; i < p.choix.length; i++) {
      let a = p.choix[i];
      let x = x0 + i * (w + 24);
      let survol = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
      let niv = p.niv(a.id);
      let dy = survol ? -8 : 0;
      fill(16, 8, 26, 240);
      stroke(a.couleur);
      strokeWeight(survol ? 3 : 1.5);
      rect(x, y + dy, w, h, 14);
      noStroke();
      // grand cercle coloré (icône)
      let c = color(a.couleur);
      c.setAlpha(60 + (survol ? 40 : 0));
      fill(c);
      circle(x + w / 2, y + dy + 62, 80);
      fill(a.couleur);
      textFont("Cinzel");
      textSize(38);
      text(i + 1, x + w / 2, y + dy + 62);
      textFont("Cormorant Garamond");
      textStyle(BOLD);
      textSize(17);
      fill(240);
      text(a.nom, x + w / 2, y + dy + 124);
      textStyle(NORMAL);
      textSize(13);
      fill(a.couleur);
      text(niv === 0 ? "NOUVEAU" : "Niv. " + niv + " → " + (niv + 1), x + w / 2, y + dy + 150);
      fill(210);
      textSize(14);
      textAlign(CENTER, TOP);
      text(a.texte(niv), x + 18, y + dy + 170, w - 36, 70);
      textAlign(CENTER, CENTER);
      this.zones.push({ x, y, w, h, action: "choisir", index: i });
    }
    pop();
  }

  // ===================================================================
  //  PAUSE
  // ===================================================================
  dessinerPause() {
    this.zones = [];
    push();
    noStroke();
    fill(0, 0, 10, 170);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    fill(220, 30, 30);
    textSize(64);
    text("PAUSE", width / 2, height * 0.38);
    pop();
    this.bouton("Reprendre  (P)", width / 2, height * 0.52, "reprendre");
    this.bouton("Recommencer  (R)", width / 2, height * 0.52 + 60, "rejouer");
    this.bouton("Menu  (Échap)", width / 2, height * 0.52 + 120, "menu");
  }

  // ===================================================================
  //  FIN DE PARTIE
  // ===================================================================
  // anim : nb de frames depuis la fin (pour faire apparaître les étoiles)
  dessinerFin(partie, record, suivantOuvert, anim, nouveauxEssaims = []) {
    this.zones = [];
    let w = min(520, width - 40);
    let h = 470;
    let x = (width - w) / 2;
    let y = (height - h) / 2;
    push();
    noStroke();
    fill(0, 0, 10, min(170, anim * 6));
    rect(0, 0, width, height);
    fill(14, 6, 20, 235);
    stroke(partie.victoire ? color(255, 200, 80) : color(160, 20, 20));
    strokeWeight(2);
    rect(x, y, w, h, 14);

    textAlign(CENTER, CENTER);
    noStroke();
    textFont("Cinzel");
    textSize(54);
    let infini = partie.niveau.objectif.type === "infini" || partie.niveau.objectif.type === "invasion";
    fill(partie.victoire || infini ? color(255, 200, 80) : color(220, 30, 30));
    text(partie.victoire ? "VICTOIRE" : infini ? "FIN DE LA NUIT" : "DÉFAITE", width / 2, y + 50);
    textFont("Cormorant Garamond");
    textSize(16);
    fill(220);
    text(partie.raison, width / 2, y + 92);

    // étoiles qui apparaissent une à une
    let nbVisibles = min(partie.etoiles, floor(max(0, anim - 30) / 20));
    this.dessinerEtoiles(width / 2 - 3 * 25, y + 140, nbVisibles, 46);

    // détail du score
    textSize(15);
    let ly = y + 190;
    textAlign(LEFT, CENTER);
    fill(200);
    let lignes = [
      ["Âmes récoltées", partie.ames],
      ["Ennemis vaincus", partie.ennemisVaincus],
      ["Meilleur combo", "x" + partie.meilleurCombo],
      ["Temps", this.formatTemps(partie.frames / 60)],
    ];
    for (let b of partie.bonus) lignes.push(["Bonus — " + b[0], "+" + b[1]]);
    for (let l of lignes) {
      text(l[0], x + 50, ly);
      textAlign(RIGHT, CENTER);
      text(l[1], x + w - 50, ly);
      textAlign(LEFT, CENTER);
      ly += 22;
    }
    textAlign(CENTER, CENTER);
    textFont("Cinzel");
    textSize(40);
    fill(255, 220, 120);
    text(partie.score, width / 2, y + h - 110);
    if (record && anim > 60 && frameCount % 40 < 28) {
      fill(120, 255, 200);
      textSize(22);
      text("NOUVEAU RECORD !", width / 2, y + h - 78);
    }
    // seuil de la prochaine étoile : une raison de rejouer
    let n = partie.niveau;
    let prochain = n.etoiles.find((s) => s > partie.score);
    if (prochain && (partie.victoire || infini)) {
      textFont("Cormorant Garamond");
      textSize(13);
      fill(170);
      text("Prochaine étoile à " + prochain + " points", width / 2, y + h - 56);
    }
    pop();

    // ruban doré : un essaim vient d'être débloqué
    if (nouveauxEssaims.length > 0 && anim > 40) {
      push();
      let ry = max(40, y - 50);
      let p = 0.5 + 0.5 * sin(frameCount * 0.1);
      noStroke();
      fill(60, 35, 0, 230);
      rect(width / 2 - 300, ry - 28, 600, 56, 10);
      stroke(255, 200, 80, 150 + 100 * p);
      strokeWeight(2);
      noFill();
      rect(width / 2 - 300, ry - 28, 600, 56, 10);
      noStroke();
      textAlign(CENTER, CENTER);
      textFont("Cinzel");
      fill(255, 210, 90);
      textSize(26);
      text("NOUVEL ESSAIM : " + nouveauxEssaims.map((e) => e.nom).join(", ") + " !", width / 2, ry - 6);
      textFont("Cormorant Garamond");
      textSize(12);
      fill(230);
      text("Menu → Essaim (touche E) pour le jouer", width / 2, ry + 16);
      pop();
    }

    let by = y + h - 24;
    this.bouton("Rejouer (R)", width / 2 - (suivantOuvert ? 165 : 85), by, "rejouer", 150);
    this.bouton("Menu (Échap)", width / 2 + (suivantOuvert ? 0 : 85), by, "menu", 150);
    if (suivantOuvert) this.bouton("Suivant (Entrée)", width / 2 + 165, by, "suivant", 150);
    // L'Invasion : les âmes récoltées partent dans la Crypte
    if (amesGagnees > 0 && anim > 10) {
      push();
      textAlign(CENTER, CENTER);
      textFont("Cormorant Garamond");
      textSize(16);
      fill(160, 230, 255);
      text("+" + amesGagnees + " âmes pour la Crypte  —  appuyez sur B pour les dépenser", width / 2, by + 44);
      pop();
    }
  }

  bouton(texte, cx, cy, action, w = 260) {
    let h = 44;
    let x = cx - w / 2;
    let y = cy - h / 2;
    let survole = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
    push();
    fill(survole ? color(150, 20, 20) : color(40, 15, 30));
    stroke(200, 60, 60);
    strokeWeight(1.5);
    rect(x, y, w, h, 8);
    noStroke();
    fill(240);
    textAlign(CENTER, CENTER);
    textFont("Cormorant Garamond");
    this.texteAjuste(texte, cx, cy, w - 14, 15);
    pop();
    this.zones.push({ x, y, w, h, action });
  }
}
