// =====================================================================
//  sauvegarde.js — class Sauvegarde
//  Records et étoiles de chaque niveau, gardés dans le navigateur
//  (localStorage). Tout est dans des try/catch : si le navigateur
//  refuse le stockage, le jeu marche quand même (sans records gardés).
//
//  Un niveau est débloqué quand le précédent a au moins 1 étoile.
//  Le mode libre, L'Invasion et le niveau I sont toujours ouverts.
// =====================================================================
class Sauvegarde {
  static CLE = "nuitDesViperes_v1";

  constructor() {
    this.donnees = {
      niveaux: {},
      toutDebloque: false,
      nuits: 0,
      // statistiques cumulées (pour débloquer les essaims)
      stats: { kills: 0, tempsInvasion: 0, niveauInvasion: 0, spectre: 0 },
      espece: "noires", // essaim choisi
      lieu: "manoir", // lieu choisi
      histoireVue: false, // l'écran d'histoire a-t-il été vu ?
      ames: 0, // monnaie de la Crypte
      crypte: {}, // niveaux des améliorations permanentes
      sortsOuverts: [], // sorts du Grimoire achetés (en plus des gratuits)
      grimoire: ["corbeaux", "onde", "leurre"], // les 3 sorts choisis
      difficulte: "facile",
    };
    try {
      let texte = localStorage.getItem(Sauvegarde.CLE);
      if (texte) {
        let lu = JSON.parse(texte);
        lu.stats = Object.assign({}, this.donnees.stats, lu.stats || {});
        this.donnees = Object.assign(this.donnees, lu);
      }
    } catch (e) {
      // pas de stockage disponible : on garde les valeurs par défaut
    }
  }

  ecrire() {
    try {
      localStorage.setItem(Sauvegarde.CLE, JSON.stringify(this.donnees));
    } catch (e) {}
  }

  infos(id) {
    return this.donnees.niveaux[id] || { record: 0, etoiles: 0, parties: 0 };
  }

  // enregistre un résultat ; retourne true si c'est un nouveau record
  enregistrer(id, score, etoiles) {
    let info = this.infos(id);
    let record = score > info.record;
    this.donnees.niveaux[id] = {
      record: max(info.record, score),
      etoiles: max(info.etoiles, etoiles),
      parties: info.parties + 1,
    };
    this.ecrire();
    return record;
  }

  estDebloque(niveau) {
    if (this.donnees.toutDebloque) return true;
    let i = Niveau.LISTE.indexOf(niveau);
    // mode libre, L'Invasion et le niveau I sont toujours ouverts
    if (i <= 2) return true;
    return this.infos(Niveau.LISTE[i - 1].id).etoiles > 0;
  }

  toutDebloquer() {
    this.donnees.toutDebloque = true;
    this.ecrire();
  }

  totalEtoiles() {
    let total = 0;
    for (let id in this.donnees.niveaux) total += this.donnees.niveaux[id].etoiles;
    return total;
  }

  stat(nom) {
    return this.donnees.stats[nom] || 0;
  }

  especeChoisie() {
    let e = Espece.parId(this.donnees.espece);
    return e.estDebloquee(this) ? e : Espece.LISTE[0];
  }

  choisirEspece(id) {
    this.donnees.espece = id;
    this.ecrire();
  }

  // met à jour les statistiques après une partie ;
  // retourne la liste des essaims qui viennent d'être débloqués
  // avant : essaims débloqués AVANT d'enregistrer la partie (record + stats)
  enregistrerStats(partie, avant) {
    if (partie.libre) return [];
    let s = this.donnees.stats;
    s.kills += partie.ennemisVaincus;
    if (partie.spectreVaincu) s.spectre = 1;
    if (partie.niveau.objectif.type === "invasion") {
      s.tempsInvasion = max(s.tempsInvasion, floor(partie.frames / 60));
      s.niveauInvasion = max(s.niveauInvasion, partie.niveauJoueur);
    }
    this.ecrire();
    return Espece.LISTE.filter((e) => e.estDebloquee(this) && !avant.includes(e));
  }

  choisirLieu(id) {
    this.donnees.lieu = id;
    this.ecrire();
  }

  marquerHistoireVue() {
    this.donnees.histoireVue = true;
    this.ecrire();
  }

  especesDebloquees() {
    return Espece.LISTE.filter((e) => e.estDebloquee(this));
  }

  // --- LA CRYPTE ---------------------------------------------------
  niveauCrypte(id) {
    return (this.donnees.crypte || {})[id] || 0;
  }

  // les âmes d'une partie d'Invasion vont dans la Crypte
  gagnerAmes(n) {
    this.donnees.ames = (this.donnees.ames || 0) + n;
    this.ecrire();
  }

  // retourne true si l'achat a réussi
  acheter(def) {
    let n = this.niveauCrypte(def.id);
    let prix = Crypte.prix(def, n);
    if (n >= def.max || this.donnees.ames < prix) return false;
    this.donnees.ames -= prix;
    this.donnees.crypte = this.donnees.crypte || {};
    this.donnees.crypte[def.id] = n + 1;
    this.ecrire();
    return true;
  }

  // --- LE GRIMOIRE ---------------------------------------------------
  sortOuvert(def) {
    return def.prix === 0 || (this.donnees.sortsOuverts || []).includes(def.id);
  }

  acheterSort(def) {
    if (this.sortOuvert(def) || this.donnees.ames < def.prix) return false;
    this.donnees.ames -= def.prix;
    this.donnees.sortsOuverts = (this.donnees.sortsOuverts || []).concat([def.id]);
    this.ecrire();
    return true;
  }

  // les 3 sorts choisis (on complète avec des sorts gratuits si besoin)
  sortsChoisis() {
    let ids = (this.donnees.grimoire || []).filter((id) => Grimoire.parId(id) && this.sortOuvert(Grimoire.parId(id)));
    for (let d of Grimoire.SORTS) if (ids.length < 3 && d.prix === 0 && !ids.includes(d.id)) ids.push(d.id);
    return ids.slice(0, 3);
  }

  // cliquer un sort : on l'ajoute (le plus ancien choix sort s'il y en a déjà 3)
  basculerSort(id) {
    let ids = this.sortsChoisis();
    if (ids.includes(id)) {
      if (ids.length > 1) ids = ids.filter((x) => x !== id);
    } else {
      ids.push(id);
      if (ids.length > 3) ids.shift();
    }
    this.donnees.grimoire = ids;
    this.ecrire();
  }

  choisirDifficulte(id) {
    this.donnees.difficulte = id;
    this.ecrire();
  }

  // compteur de nuits jouées (affiché dans le menu)
  nouvelleNuit() {
    this.donnees.nuits++;
    this.ecrire();
    return this.donnees.nuits;
  }
}
