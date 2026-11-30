// =====================================================================
//  sons.js — class Sons
//  Tous les sons du jeu, SYNTHÉTISÉS avec la Web Audio API (aucun
//  fichier à charger). Pour qu'ils sonnent "vrais" et pas "jeu vidéo
//  des années 80", on utilise les techniques du sound design :
//    - une RÉVERBÉRATION (ConvolverNode) dont la réponse est un bruit
//      qui décroît : tout semble résonner dans une grande cour de pierre ;
//    - un COMPRESSEUR sur la sortie : les explosions ne saturent pas ;
//    - des BRUITS FILTRÉS (vent, pas, explosions, souffle du feu) ;
//    - des FORMANTS (filtres passe-bande) pour les voix : gémissements
//      des morts, cri, plainte du Spectre ;
//    - des cloches à partiels inharmoniques (gong, carillons).
//  Le navigateur n'autorise le son qu'après un clic. Touche "m" : muet.
// =====================================================================
class Sons {
  constructor() {
    this.ctx = null;
    this.muet = false;
    this.volumeVent = null;
  }

  // à appeler depuis un clic ou une touche (règle des navigateurs)
  demarrer() {
    if (this.ctx !== null) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      // sortie : compresseur -> volume général -> haut-parleurs
      this.compresseur = this.ctx.createDynamicsCompressor();
      this.compresseur.threshold.value = -16;
      this.compresseur.ratio.value = 4;
      this.maitre = this.ctx.createGain();
      this.maitre.gain.value = 0.7;
      this.compresseur.connect(this.maitre).connect(this.ctx.destination);
      // bus de réverbération (la cour de pierre)
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this.reponseReverb(2.8, 2.5);
      this.envoiReverb = this.ctx.createGain();
      this.envoiReverb.gain.value = 0.55;
      this.reverb.connect(this.envoiReverb).connect(this.compresseur);
      this.tamponBruit = this.bruit(2);
      this.demarrerAmbiance();
    } catch (e) {
      this.ctx = null; // pas d'audio : le jeu continue sans son
    }
  }

  basculerMuet() {
    this.muet = !this.muet;
    if (this.maitre) this.maitre.gain.value = this.muet ? 0 : 0.7;
  }

  // -------------------------------------------------------------------
  //  Briques de base
  // -------------------------------------------------------------------
  bruit(duree) {
    let n = Math.floor(this.ctx.sampleRate * duree);
    let buffer = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    let data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // réponse impulsionnelle : du bruit stéréo qui décroît (exponentielle)
  reponseReverb(duree, pente) {
    let n = Math.floor(this.ctx.sampleRate * duree);
    let buffer = this.ctx.createBuffer(2, n, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      let data = buffer.getChannelData(c);
      for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, pente);
    }
    return buffer;
  }

  // relie une source à la sortie : une part sèche + une part réverbérée
  sortie(noeud, sec = 1, humide = 0.3) {
    let gSec = this.ctx.createGain();
    gSec.gain.value = sec;
    noeud.connect(gSec).connect(this.compresseur);
    if (humide > 0) {
      let gHum = this.ctx.createGain();
      gHum.gain.value = humide;
      noeud.connect(gHum).connect(this.reverb);
    }
  }

  // enveloppe : attaque puis décroissance exponentielle
  enveloppe(gain, t, volume, attaque, duree) {
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + attaque);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  }

  pret() {
    return this.ctx !== null && !this.muet;
  }

  // oscillateur avec enveloppe (glisse : variation de fréquence en Hz)
  note(freq, duree, type = "sine", volume = 0.15, glisse = 0, humide = 0.25, retard = 0) {
    if (!this.pret()) return;
    let t = this.ctx.currentTime + retard;
    let osc = this.ctx.createOscillator();
    let g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glisse !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + glisse), t + duree);
    this.enveloppe(g, t, volume, 0.005, duree);
    osc.connect(g);
    this.sortie(g, 1, humide);
    osc.start(t);
    osc.stop(t + duree + 0.05);
  }

  // bruit filtré avec enveloppe ; le filtre peut balayer (de f0 à f1)
  souffle(duree, type, f0, f1, volume, q = 1, humide = 0.3, attaque = 0.005, retard = 0) {
    if (!this.pret()) return;
    let t = this.ctx.currentTime + retard;
    let src = this.ctx.createBufferSource();
    src.buffer = this.tamponBruit;
    let filtre = this.ctx.createBiquadFilter();
    filtre.type = type;
    filtre.Q.value = q;
    filtre.frequency.setValueAtTime(f0, t);
    filtre.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + duree);
    let g = this.ctx.createGain();
    this.enveloppe(g, t, volume, attaque, duree);
    src.connect(filtre).connect(g);
    this.sortie(g, 1, humide);
    src.start(t, Math.random() * 1.2);
    src.stop(t + duree + 0.05);
  }

  // une VOIX : oscillateur (avec vibrato) passé dans des formants
  // (les résonances de la bouche) -> gémissement, cri, plainte
  voix(f0, f1, duree, formants, volume, vibrato = 5, profondeur = 4, type = "sawtooth", humide = 0.5) {
    if (!this.pret()) return;
    let t = this.ctx.currentTime;
    let osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + duree);
    let lfo = this.ctx.createOscillator();
    let lfoG = this.ctx.createGain();
    lfo.frequency.value = vibrato;
    lfoG.gain.value = profondeur;
    lfo.connect(lfoG).connect(osc.frequency);
    let g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + duree * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    for (let [f, q, v] of formants) {
      let bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = f;
      bp.Q.value = q;
      let gv = this.ctx.createGain();
      gv.gain.value = v;
      osc.connect(bp).connect(gv).connect(g);
    }
    this.sortie(g, 1, humide);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + duree + 0.05);
    lfo.stop(t + duree + 0.05);
  }

  // cloche / gong : partiels inharmoniques qui s'éteignent lentement
  cloche(f, duree, volume, humide = 0.6, retard = 0) {
    for (let [k, v] of [[1, 1], [2.76, 0.45], [5.4, 0.25], [8.93, 0.12]]) {
      this.note(f * k, duree / Math.sqrt(k), "sine", volume * v, 0, humide, retard);
    }
  }

  // -------------------------------------------------------------------
  //  Ambiance : nappe grave qui respire + vent qui siffle
  // -------------------------------------------------------------------
  demarrerAmbiance() {
    let t = this.ctx.currentTime;
    // nappe : 3 dents de scie désaccordées dans un passe-bas qui "respire"
    let passeBas = this.ctx.createBiquadFilter();
    passeBas.type = "lowpass";
    passeBas.frequency.value = 220;
    let lfo = this.ctx.createOscillator();
    let lfoG = this.ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoG.gain.value = 120;
    lfo.connect(lfoG).connect(passeBas.frequency);
    lfo.start(t);
    let nappe = this.ctx.createGain();
    nappe.gain.value = 0.05;
    for (let f of [55, 55.4, 82.6]) {
      let osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = f;
      osc.connect(passeBas);
      osc.start(t);
    }
    passeBas.connect(nappe);
    this.sortie(nappe, 1, 0.4);

    // vent : bruit dans un passe-bande dont la fréquence ondule
    let src = this.ctx.createBufferSource();
    src.buffer = this.tamponBruit;
    src.loop = true;
    let filtre = this.ctx.createBiquadFilter();
    filtre.type = "bandpass";
    filtre.frequency.value = 500;
    filtre.Q.value = 1.2;
    let lfoVent = this.ctx.createOscillator();
    let lfoVentG = this.ctx.createGain();
    lfoVent.frequency.value = 0.13;
    lfoVentG.gain.value = 260;
    lfoVent.connect(lfoVentG).connect(filtre.frequency);
    lfoVent.start(t);
    this.volumeVent = this.ctx.createGain();
    this.volumeVent.gain.value = 0.05;
    src.connect(filtre).connect(this.volumeVent);
    this.sortie(this.volumeVent, 1, 0.3);
    src.start(t);
  }

  // le vent suit la météo (force du vent entre 0 et ~0.08)
  reglerVent(force) {
    if (!this.volumeVent) return;
    this.volumeVent.gain.setTargetAtTime(0.035 + force * 3, this.ctx.currentTime, 0.5);
  }

  // -------------------------------------------------------------------
  //  Les sons du jeu
  // -------------------------------------------------------------------
  tonnerre() {
    // craquement puis long grondement qui roule
    this.souffle(0.25, "highpass", 3000, 1500, 0.35, 0.7, 0.6);
    this.souffle(3.5, "lowpass", 900, 60, 0.6, 0.8, 0.8, 0.05);
    this.note(38, 2.5, "sine", 0.35, -10, 0.5);
  }

  // un pas : craquement de terre + petit choc sourd
  pas(course) {
    let v = course ? 1.3 : 1;
    this.souffle(0.07, "bandpass", 900 + Math.random() * 600, 500, 0.12 * v, 1.5, 0.1);
    this.note(70 + Math.random() * 20, 0.08, "sine", 0.12 * v, -30, 0.05);
  }

  // gémissement de mort-vivant : une voix rauque "euuuh" qui descend ;
  // plus il est proche, plus il est fort et moins il y a d'écho
  gemissement(proximite) {
    let f = 85 + Math.random() * 55;
    let duree = 1 + Math.random() * 0.9;
    this.voix(f, f * 0.7, duree, [[450, 6, 1], [950, 8, 0.5], [2600, 10, 0.15]],
      0.06 + 0.25 * proximite, 4 + Math.random() * 3, 3 + Math.random() * 4, "sawtooth", 0.8 - 0.5 * proximite);
    // souffle de la gorge
    this.souffle(duree, "bandpass", 700, 400, 0.02 + 0.06 * proximite, 3, 0.5, duree * 0.3);
  }

  tambour(intensite) {
    this.note(62, 0.35, "sine", 0.3 + 0.2 * intensite, -30, 0.35);
    this.souffle(0.12, "lowpass", 400, 120, 0.15 + 0.1 * intensite, 1, 0.3);
    if (intensite > 0.45) this.souffle(0.09, "bandpass", 2200, 1500, 0.06 + 0.1 * intensite, 1.5, 0.3);
  }

  ramasser(combo) {
    this.cloche(880 + combo * 110, 1.2, 0.08, 0.5);
  }

  // crachat de venin : un "tsss" bref
  crachat() {
    this.souffle(0.12, "highpass", 3500, 2000, 0.05, 1, 0.15);
  }

  // impact sur un mort : choc mou ("splotch")
  toucheEnnemi() {
    this.souffle(0.14, "bandpass", 1200, 300, 0.18, 2, 0.2);
    this.note(110, 0.12, "sine", 0.15, -60, 0.1);
  }

  // boule de feu : souffle qui monte + crépitement
  bouleDeFeu() {
    this.souffle(0.45, "bandpass", 300, 2400, 0.22, 1.2, 0.35, 0.03);
    this.souffle(0.3, "highpass", 4000, 6000, 0.04, 1, 0.2);
  }

  corbeauMort() {
    this.voix(900, 500, 0.4, [[1200, 5, 1], [2400, 6, 0.5]], 0.1, 25, 60, "sawtooth", 0.4);
  }

  viperePerdue() {
    this.souffle(0.5, "highpass", 2500, 1200, 0.08, 1, 0.4); // sifflement qui s'éteint
    this.note(220, 0.6, "sine", 0.12, -160, 0.5);
  }

  // plainte du Spectre : une voix fantôme qui monte, avec beaucoup d'écho
  criSpectre() {
    this.voix(180, 420, 2.2, [[800, 4, 1], [1200, 5, 0.6], [2800, 8, 0.2]], 0.28, 5, 18, "sawtooth", 1.2);
    this.voix(240, 160, 2.0, [[600, 4, 1], [1100, 5, 0.5]], 0.15, 3, 10, "triangle", 1.2);
    this.souffle(2, "bandpass", 1500, 400, 0.08, 2, 1, 0.4);
  }

  // annonce d'événement : un gong grave
  evenement() {
    this.cloche(73, 4, 0.3, 0.9);
    this.souffle(1.5, "lowpass", 300, 60, 0.15, 1, 0.6, 0.02);
  }

  // la horde arrive : tambours de guerre
  horde() {
    [0, 0.22, 0.44, 0.56, 0.9].forEach((d) => {
      this.note(58, 0.5, "sine", 0.45, -25, 0.5, d);
      this.souffle(0.2, "lowpass", 500, 100, 0.25, 1, 0.5, 0.005, d);
    });
  }

  // cri du jump scare : voix aiguë déchirée + souffle + choc grave
  cri() {
    this.voix(900, 1500, 1.1, [[1100, 3, 1], [2600, 4, 0.7], [3800, 6, 0.3]], 0.45, 18, 60, "sawtooth", 0.6);
    this.voix(620, 1100, 1.0, [[900, 3, 1], [2200, 4, 0.5]], 0.3, 13, 40, "square", 0.6);
    this.souffle(1, "highpass", 2000, 5000, 0.25, 1, 0.5, 0.01);
    this.note(45, 1.2, "sawtooth", 0.4, -15, 0.4);
  }

  // explosion : souffle qui se referme + coup de basse
  explosion() {
    this.souffle(0.9, "lowpass", 3500, 120, 0.5, 0.8, 0.5, 0.004);
    this.note(70, 0.7, "sine", 0.5, -40, 0.3);
  }

  // battement de cœur (lub-dub)
  battement() {
    this.note(52, 0.18, "sine", 0.45, -12, 0.15);
    this.souffle(0.1, "lowpass", 180, 80, 0.2, 1, 0.1);
    this.note(46, 0.18, "sine", 0.35, -10, 0.15, 0.2);
  }

  // les serpents flairent des morts : sifflement + crécelle
  detection(force) {
    this.souffle(0.35, "highpass", 5000, 3000, 0.04 + 0.05 * force, 1, 0.3, 0.05);
    for (let k = 0; k < 4; k++) this.souffle(0.04, "bandpass", 3500, 3000, 0.04 * force + 0.02, 6, 0.2, 0.002, 0.25 + k * 0.05);
  }

  // petits sons d'interface (survol et clic d'un bouton)
  survol() {
    this.souffle(0.12, "bandpass", 1800, 2600, 0.03, 4, 0.3);
  }
  clic() {
    this.note(140, 0.25, "sine", 0.2, -70, 0.4);
    this.souffle(0.15, "lowpass", 1500, 200, 0.1, 1, 0.4);
  }

  niveauSup() {
    [523, 659, 784, 1047].forEach((f, i) => this.cloche(f, 1.2, 0.07, 0.6, i * 0.08));
  }
  victoire() {
    [392, 523, 659, 784, 1047].forEach((f, i) => this.cloche(f, 2.2, 0.09, 0.7, i * 0.15));
  }
  defaite() {
    [220, 207, 196, 147].forEach((f, i) => this.note(f, 1.2, "triangle", 0.15, 0, 0.7, i * 0.3));
    this.evenement();
  }
}
