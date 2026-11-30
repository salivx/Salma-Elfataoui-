// =====================================================================
//  LA NUIT DES VIPÈRES — Projet EMSI Marrakech (projet b : évitement
//  d'obstacles) — Salma Elfataoui & Wiam Talbi Alami Idrissi
//
//  sketch.js : le point d'entrée p5.js. Il gère les ÉCRANS du jeu
//  (machine à états) et délègue tout le reste :
//    "menu"  : le manoir 3D tourne, on choisit un niveau
//    "jeu"   : une Partie est en cours (partie.js)
//    "pause" : la partie est figée
//    "fin"   : écran de victoire / défaite, étoiles, record
//    "essaims" : choix de l'essaim (personnages déblocables)
//    "histoire": l'histoire du jeu (affichée au premier lancement)
// =====================================================================

p5.disableFriendlyErrors = true; // cf. P5JS_BEST_PRACTICES.md §2.3

let etat = "menu";
let partie = null;

// décor 3D + caméra qui fait la parallaxe
let decor;
let cameraDecor;
// ordonnée à l'écran du pied de la façade : la cour est en dessous
let limiteHaut;
let graineNuit; // chaque session a son propre manoir
let lieuActuel; // le lieu choisi (Lieu.LISTE)
// ZONE : la zone de jeu dans laquelle les Vehicle évoluent.
//  - en 2D : la cour à l'écran (sous la façade du manoir)
//  - en 3D : la cour dans le monde 3D (le sol, en x et z)
// Les steering behaviors sont les mêmes dans les deux cas.
let ZONE = { x0: 0, y0: 0, x1: 100, y1: 100 };
let mode3D = false;
let porteurMenu; // la main + lanterne de l'écran d'histoire

let interfaceJeu;
let sons;
let sauvegarde;
let numeroNuit;
let imageBrume;

// écran de fin
let animFin = 0;
let nouveauRecord = false;
let nouveauxEssaims = [];
let regards = []; // les yeux dans le noir de l'écran d'accueil
let animAccueil = 0;
let frayeur = 0; // frames restantes du jump scare d'entrée
let amesGagnees = 0; // âmes gagnées par la dernière partie (pour la Crypte)

// ambiance du menu (des Vehicle qui vivent derrière les cartes)
let ambianceMenu = { chauvesSouris: [], follets: [], brumes: [] };
let eclairMenu = 0;
let panneau; // curseurs de réglage (mode libre + debug)
let curseurCache = false;

function setup() {
  // 1 pixel de canvas = 1 pixel CSS : sur les écrans "retina" (densité 2),
  // cela divise par 4 le nombre de pixels à dessiner -> beaucoup plus fluide
  pixelDensity(1);
  let canvas = createCanvas(windowWidth, windowHeight);
  // le canvas peut recevoir le focus clavier (page dans un cadre)
  canvas.elt.tabIndex = 0;
  canvas.elt.style.outline = "none";
  canvas.elt.focus();

  sauvegarde = new Sauvegarde();
  numeroNuit = sauvegarde.nouvelleNuit();
  graineNuit = floor(random(1000000));
  lieuActuel = Lieu.parId(sauvegarde.donnees.lieu);

  creerDecor();
  cameraDecor = new CameraParallaxe();
  imageBrume = creerImageBrume();
  porteurMenu = new Lanterne(width / 2, height * 0.8);
  // on commence toujours par l'écran d'accueil (dans le noir)
  etat = "accueil";
  for (let i = 0; i < 16; i++) regards.push(new Regard(random(width), random(height)));
  // tout est prêt : on enlève l'écran de chargement
  let chargement = document.getElementById("chargement");
  if (chargement) chargement.style.display = "none";
  interfaceJeu = new Interface();
  panneau = new PanneauReglages();
  sons = new Sons();

  for (let i = 0; i < 16; i++) {
    ambianceMenu.chauvesSouris.push(new ChauveSouris(random(width), random(limiteHaut * 0.6)));
  }
  for (let i = 0; i < 4; i++) {
    ambianceMenu.brumes.push(new Brume(random(width), random(limiteHaut, height), imageBrume));
  }
}

function creerDecor() {
  // chaque lieu a sa classe de décor (Decor3D ou une sous-classe)
  decor = new lieuActuel.classeDecor(width, height, graineNuit);
  limiteHaut = decor.limiteHautCour();
  if (!mode3D) zoneEcran();
}

// zone de jeu 2D : la cour, à l'écran
function zoneEcran() {
  mode3D = false;
  ZONE = { x0: 0, y0: limiteHaut, x1: width, y1: height };
}

// ---------------------------------------------------------------------
//  Perspective "2D et demie" : un objet au fond de la cour (près de la
//  façade) est dessiné plus petit qu'un objet au premier plan.
// ---------------------------------------------------------------------
function echelleProfondeur(y) {
  if (mode3D) return 1; // en 3D, la perspective est faite par la caméra
  return map(y, limiteHaut, height, 0.6, 1.15, true);
}

function draw() {
  // --- caméra 3D (un Vehicle) + secousses
  cameraDecor.applyBehaviors(mouseX, mouseY);
  cameraDecor.update();
  cameraDecor.secouer(etat === "jeu" && partie ? partie.secousse : 0);

  // --- décor 3D
  let etatDecor;
  if (etat === "menu" || etat === "essaims" || etat === "histoire" || etat === "crypte" || etat === "accueil" || etat === "aide" || etat === "grimoire") {
    eclairMenu = max(0, eclairMenu - 0.05);
    if (random() < 1 / 500) {
      eclairMenu = 1;
      sons.tonnerre();
    }
    etatDecor = { orbite: sin(frameCount * 0.004) * 0.42, eclair: eclairMenu };
  } else {
    etatDecor = partie.etatDecor();
  }
  decor.afficher(cameraDecor, etatDecor);

  // --- curseur : visible (main) sur les menus et les choix, caché en
  // jeu, où la main qui tient la lanterne le remplace
  // (en 3D le curseur reste visible : on peut cliquer sur les sorts)
  let enJeu = etat === "jeu" && !(partie && partie.choix) && !mode3D;
  if (enJeu !== curseurCache) {
    if (enJeu) noCursor();
    else cursor(ARROW);
    curseurCache = enJeu;
  }
  // main pointée sur les éléments cliquables
  if (!enJeu) cursor(interfaceJeu.zoneSous(mouseX, mouseY) ? HAND : ARROW);

  // --- écran courant
  switch (etat) {
    case "menu":
      dessinerAmbianceMenu();
      interfaceJeu.dessinerMenu(sauvegarde, numeroNuit);
      break;

    case "jeu":
      // ralenti (mort du boss final) : on ne met à jour qu'1 frame sur 3
      if (partie.ralenti > 0) partie.ralenti--;
      if (!(partie.ralenti > 0) || frameCount % 3 === 0) partie.mettreAJour();
      partie.dessiner();
      interfaceJeu.dessinerHUD(partie);
      if (partie.termine) terminerPartie();
      break;

    case "pause":
      partie.dessiner();
      interfaceJeu.dessinerHUD(partie);
      interfaceJeu.dessinerPause();
      break;

    case "fin":
      partie.dessiner();
      animFin++;
      interfaceJeu.dessinerFin(partie, nouveauRecord, suivantOuvert(), animFin, nouveauxEssaims);
      break;

    case "essaims":
      dessinerAmbianceMenu();
      interfaceJeu.dessinerEssaims(sauvegarde);
      break;

    case "accueil":
      dessinerAmbianceMenu();
      dessinerAccueil();
      break;

    case "grimoire":
      dessinerAmbianceMenu();
      interfaceJeu.dessinerGrimoire(sauvegarde);
      dessinerFrayeur();
      break;

    case "aide":
      dessinerAmbianceMenu();
      interfaceJeu.dessinerAide();
      dessinerFrayeur();
      break;

    case "crypte":
      dessinerAmbianceMenu();
      interfaceJeu.dessinerCrypte(sauvegarde);
      break;

    case "histoire":
      dessinerAmbianceMenu();
      interfaceJeu.dessinerHistoire(porteurMenu);
      break;
  }

  // curseurs de réglage du mode libre (visibles en debug)
  panneau.mettreAJour(etat === "jeu" ? partie : null);
}

// ---------------------------------------------------------------------
//  Changements d'écran
// ---------------------------------------------------------------------
function lancerNiveau(niveau) {
  // L'Invasion a sa propre sous-classe de Partie
  let espece = sauvegarde.especeChoisie();
  if (niveau.objectif.type === "invasion") {
    // L'Invasion se joue en vraie 3D : la zone de jeu est la cour du
    // monde 3D (à définir AVANT de créer la partie)
    mode3D = true;
    ZONE = Object.assign({}, PartieMonde.ZONE_MONDE);
    partie = new PartieMonde(niveau, sons, espece);
  } else {
    zoneEcran();
    partie = new Partie(niveau, sons, espece);
  }
  etat = "jeu";
}

function terminerPartie() {
  etat = "fin";
  animFin = 0;
  let avant = sauvegarde.especesDebloquees();
  nouveauRecord = sauvegarde.enregistrer(partie.niveau.id, partie.score, partie.etoiles);
  nouveauxEssaims = sauvegarde.enregistrerStats(partie, avant);
  // les âmes récoltées vont dans la Crypte (+50 en cas de victoire)
  amesGagnees = 0;
  if (partie.niveau.objectif.type === "invasion" && !partie.libre) {
    amesGagnees = floor(partie.ames) + (partie.victoire ? 50 : 0);
    sauvegarde.gagnerAmes(amesGagnees);
  }
}

function suivantOuvert() {
  let s = partie.niveau.suivant();
  return s !== null && sauvegarde.estDebloque(s);
}

// ---------------------------------------------------------------------
//  L'écran d'accueil : la flamme (souris), les regards, le battement
// ---------------------------------------------------------------------
function dessinerAccueil() {
  animAccueil += min(deltaTime / 16.7, 4); // en temps réel, même si l'ordinateur est lent
  // les regards fuient la souris et rôdent dans les coins sombres
  let lumiere = createVector(mouseX || width / 2, mouseY || height / 2);
  for (let r of regards) {
    r.applyBehaviors(lumiere, 170);
    r.update();
  }
  interfaceJeu.dessinerAccueil(regards, lumiere, animAccueil);
  // battement de cœur lent, et parfois un gémissement dans le noir
  if (frameCount % 75 === 0) sons.battement();
  if (random() < 1 / 500) sons.gemissement(0.3);
  dessinerFrayeur();
}

// le jump scare d'entrée, puis on part directement dans L'Invasion
function dessinerFrayeur() {
  if (frayeur > 0) {
    frayeur--;
    if (frayeur > 18) interfaceJeu.visageCri(map(frayeur, 30, 18, 0, 1));
    else background(0);
    if (frayeur === 0) lancerNiveau(Niveau.LISTE[1]);
  }
}

function entrerDansLaNuit() {
  if (frayeur > 0) return;
  sons.demarrer();
  window.focus();
  sons.cri();
  frayeur = 30;
}

function allerAuMenu() {
  etat = "menu";
  partie = null;
  zoneEcran();
}

function executer(action, zone) {
  if (action === "jouer") lancerNiveau(zone.niveau);
  else if (action === "verrouille") sons.note(110, 0.2, "square", 0.05);
  else if (action === "reprendre") etat = "jeu";
  else if (action === "rejouer") lancerNiveau(partie.niveau);
  else if (action === "menu") allerAuMenu();
  else if (action === "suivant") lancerNiveau(partie.niveau.suivant());
  else if (action === "choisir") partie.choisir(zone.index);
  else if (action === "essaims") etat = "essaims";
  else if (action === "espece") sauvegarde.choisirEspece(zone.espece.id);
  else if (action === "especeVerrouillee") sons.note(110, 0.2, "square", 0.05);
  else if (action === "retour") etat = "menu";
  else if (action === "lieu") changerLieu();
  else if (action === "histoire") etat = "histoire";
  else if (action === "entrer") etat = "grimoire"; // on choisit ses sorts d'abord
  else if (action === "partir") entrerDansLaNuit();
  else if (action === "difficulte") sauvegarde.choisirDifficulte(zone.id);
  else if (action === "sort") partie.touche("erf"[zone.index]);
  else if (action === "souffle") partie.souffleDeFeu();
  else if (action === "role") partie.touche(zone.touche);
  else if (action === "choisirSort") sauvegarde.basculerSort(zone.def.id);
  else if (action === "acheterSort") {
    if (sauvegarde.acheterSort(zone.def)) sons.niveauSup();
    else sons.note(110, 0.2, "square", 0.05);
  }
  else if (action === "modes") etat = "menu";
  else if (action === "aide") etat = "aide";
  else if (action === "accueil") etat = "accueil";
  else if (action === "crypte") {
    if (etat === "fin") allerAuMenu();
    etat = "crypte";
  }
  else if (action === "acheter") {
    if (sauvegarde.acheter(zone.def)) sons.niveauSup();
    else sons.note(110, 0.2, "square", 0.05);
  }
  else if (action === "commencer") {
    sauvegarde.marquerHistoireVue();
    etat = "menu";
  }
}

// ---------------------------------------------------------------------
//  Ambiance du menu : chauves-souris, brume, feux follets
// ---------------------------------------------------------------------
function dessinerAmbianceMenu() {
  for (let c of ambianceMenu.chauvesSouris) {
    c.applyBehaviors(limiteHaut, ambianceMenu.chauvesSouris);
    c.update();
    c.show();
  }
  if (ambianceMenu.follets.length < 5 && random() < 0.02) {
    ambianceMenu.follets.push(new FeuFollet(random(width), random(limiteHaut + 30, height * 0.7), random() < 0.2));
  }
  for (let i = ambianceMenu.follets.length - 1; i >= 0; i--) {
    let f = ambianceMenu.follets[i];
    f.applyBehaviors([], limiteHaut);
    f.update();
    f.show();
    if (f.estEteint()) ambianceMenu.follets.splice(i, 1);
  }
  for (let b of ambianceMenu.brumes) {
    b.applyBehaviors();
    b.update();
    b.edges();
    b.show(0.5);
  }
  if (eclairMenu > 0) {
    push();
    noStroke();
    fill(220, 225, 255, eclairMenu * 90);
    rect(0, 0, width, height);
    pop();
  }
}

// ---------------------------------------------------------------------
//  Souris et clavier
// ---------------------------------------------------------------------
function mousePressed() {
  sons.demarrer(); // le son ne peut démarrer qu'après un clic
  window.focus(); // le clavier doit arriver au jeu (page dans un cadre)
  if (document.querySelector("canvas")) document.querySelector("canvas").focus();
  if (frayeur > 0) return;
  if (panneau.contient(mouseX, mouseY)) return; // on règle un curseur
  let zone = interfaceJeu.zoneSous(mouseX, mouseY);
  if (zone !== null) {
    sons.clic();
    executer(zone.action, zone);
    return;
  }
  if (etat === "jeu") partie.clic(mouseX, mouseY);
}

function keyPressed() {
  sons.demarrer();
  let k = key.toLowerCase();

  // touches valables partout
  if (k === "m") sons.basculerMuet();
  // debug : D (en 3D, D sert à marcher : c'est G)
  if ((k === "d" && !mode3D) || (k === "g" && mode3D)) Vehicle.debug = !Vehicle.debug;

  if (etat === "accueil" || etat === "aide" || etat === "grimoire") {
    if (frayeur > 0) return;
    if (keyCode === ENTER || k === " ") {
      if (etat === "grimoire") entrerDansLaNuit();
      else etat = "grimoire";
    }
    else if (keyCode === ESCAPE) etat = "accueil";
    else if (k === "h" && etat === "accueil") etat = "aide";
  } else if (etat === "menu") {
    if (keyCode === ESCAPE) etat = "accueil";
    if (k === "u") sauvegarde.toutDebloquer();
    if (keyCode === DOWN_ARROW) interfaceJeu.defilement = (interfaceJeu.defilement || 0) + 80;
    if (keyCode === UP_ARROW) interfaceJeu.defilement = (interfaceJeu.defilement || 0) - 80;
    if (k === "e") etat = "essaims";
    if (k === "l") changerLieu();
    if (k === "h") etat = "histoire";
    if (k === "b") etat = "crypte";
    // raccourcis : 0 = mode libre, 1 = L'Invasion, 2 à 6 = niveaux I à V
    let i = "0123456".indexOf(k);
    if (i >= 0 && sauvegarde.estDebloque(Niveau.LISTE[i])) lancerNiveau(Niveau.LISTE[i]);
  } else if (etat === "histoire") {
    if (keyCode === ESCAPE || keyCode === ENTER || k === " ") executer("commencer", null);
  } else if (etat === "essaims") {
    if (keyCode === ESCAPE || k === "e") etat = "menu";
  } else if (etat === "crypte") {
    if (keyCode === ESCAPE || k === "b") etat = "menu";
    let i = "123456".indexOf(k);
    if (i >= 0) executer("acheter", { def: Crypte.LISTE[i] });
  } else if (etat === "jeu" && partie.choix && !partie.choixSansPause) {
    // choix d'un pouvoir (L'Invasion) : touches 1, 2, 3
    let i = "123".indexOf(k);
    if (i >= 0) partie.choisir(i);
  } else if (etat === "jeu") {
    if (k === "p" || keyCode === ESCAPE) etat = "pause";
    else partie.touche(k);
  } else if (etat === "pause") {
    if (k === "p") etat = "jeu";
    else if (k === "r") lancerNiveau(partie.niveau);
    else if (keyCode === ESCAPE) allerAuMenu();
    else if (k === "b") {
      allerAuMenu();
      etat = "crypte"; // directement à la Crypte pour dépenser les âmes
    }
  } else if (etat === "fin") {
    if (k === "r") lancerNiveau(partie.niveau);
    else if (keyCode === ENTER && suivantOuvert()) lancerNiveau(partie.niveau.suivant());
    else if (keyCode === ESCAPE) allerAuMenu();
  }

  // empêcher la barre d'espace de faire défiler la page
  if (key === " ") return false;
}

// passe au lieu suivant (touche L ou bouton du menu)
function changerLieu() {
  lieuActuel = lieuActuel.suivant();
  sauvegarde.choisirLieu(lieuActuel.id);
  creerDecor();
  imageBrume = creerImageBrume();
  for (let b of ambianceMenu.brumes) b.image = imageBrume;
}

// molette : faire défiler les niveaux du menu (petite fenêtre)
function mouseWheel(e) {
  if (etat === "menu") {
    interfaceJeu.defilement = (interfaceJeu.defilement || 0) + e.delta * 0.6;
    return false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  creerDecor(); // le décor 3D est recalculé à la nouvelle taille (même manoir)
}

// ---------------------------------------------------------------------
//  Image de la brume (calculée une seule fois)
// ---------------------------------------------------------------------
// la couleur de la brume dépend du lieu (verte dans le marais)
function creerImageBrume() {
  let c = lieuActuel.brume;
  let g = createGraphics(256, 256);
  let ctx = g.drawingContext;
  let gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0.55)`);
  gradient.addColorStop(1, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return g;
}
