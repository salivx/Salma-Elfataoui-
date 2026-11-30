// =====================================================================
//  cameraParallaxe.js — class CameraParallaxe extends Vehicle
//  La caméra du décor 3D bouge un peu quand on déplace la souris
//  (effet de parallaxe : on sent la profondeur du manoir).
//
//  Règle d'architecture : tout ce qui est animé est un Vehicle.
//  Ici, pos n'est pas une position à l'écran mais le DÉCALAGE (x, y)
//  de l'œil de la caméra 3D. La caméra rejoint en douceur le décalage
//  voulu grâce au comportement arrive() du cours : pas de saccade.
//  Elle peut aussi trembler (secousse) : coup reçu, téléportation...
// =====================================================================
class CameraParallaxe extends Vehicle {
  constructor() {
    super(0, 0);
    this.maxSpeed = 6;
    this.maxForce = 0.4;
    this.rayonZoneDeFreinage = 60;
    // amplitude maximale du décalage de l'œil (en unités 3D)
    this.amplitudeX = 140;
    this.amplitudeY = 50;
    // tremblement : décalage aléatoire ajouté à la position
    this.decalageSecousse = createVector(0, 0);
  }

  // souris à gauche -> la caméra glisse à gauche, etc.
  applyBehaviors(sourisX, sourisY) {
    let cible = createVector(
      map(sourisX, 0, width, -this.amplitudeX, this.amplitudeX, true),
      map(sourisY, 0, height, -this.amplitudeY, this.amplitudeY, true)
    );
    // la caméra n'est pas à l'écran : on n'affiche pas son debug
    // (sinon arrive() dessinerait sa zone de freinage dans un coin)
    let debug = Vehicle.debug;
    Vehicle.debug = false;
    this.applyForce(this.arrive(cible));
    Vehicle.debug = debug;
  }

  // intensite : 0 = immobile ; 10 = fort tremblement
  secouer(intensite) {
    this.decalageSecousse.set(random(-1, 1) * intensite * 3, random(-1, 1) * intensite * 2);
  }

  // la caméra ne se dessine pas
  show() {}
}
