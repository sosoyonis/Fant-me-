import type { Msg } from '../save/state';
/** Textes du jeu : répliques, conversations, documents, indices. */
export const VO: Record<string, { who: string; text: string }> = {
  radio1: { who: 'Radio Iroise', text: "Dix-sept heures dix sur Radio Iroise. La gendarmerie maintient son appel à témoins à Port-Hellac, après la disparition inquiétante d'une femme de trente-quatre ans. Elle a été vue pour la dernière fois lundi soir, près du port. Elle portait une veste claire." },
  radio2: { who: 'Radio Iroise', text: 'Les recherches en mer ont été suspendues à cause de la houle. Et justement, la météo : avis de grand frais ce soir sur toute la côte, coup de vent dans la nuit. Pleine mer à quatre heures douze.' },
  mayday: { who: 'Canal 16', text: "Mayday, mayday, mayday. Ici le chalutier L'Astrée, L'Astrée, L'Astrée. On prend l'eau par l'arrière. Cinq hommes à bord. Est-ce que quelqu'un me reçoit ?" },
  paul_tape: { who: 'Paul Morvan', text: "À celui qui écoute... J'ai un enfant. Camille. Huit ans. Dites-lui que la mer était belle, ce soir. Je sais que vous m'entendez. Je sais que vous êtes là." },
  news_dead: { who: 'Radio Iroise', text: "Le corps d'Élise Kermadec a été retrouvé ce matin dans une chambre froide désaffectée du port de Port-Hellac. Selon les secouristes, elle aurait frappé contre la porte une bonne partie de la nuit." },
  news_alive: { who: 'Radio Iroise', text: 'Élise Kermadec a été retrouvée vivante cette nuit, à Port-Hellac. Entendu par les gendarmes, un commerçant de la commune nie les faits. Faute de preuves, il a été relâché en début de soirée.' },
  news_truth: { who: 'Radio Iroise', text: "Vingt et un ans après le naufrage de L'Astrée, un enregistrement diffusé cette nuit sur le canal seize relance l'affaire. Un homme a été placé en garde à vue." },
  yvon_phone: { who: 'Voix inconnue', text: "Ne prenez pas ces clés. Reprenez la route. S'il vous plaît." },
  tape1a: { who: 'Cassette 1', text: "Cassette numéro un. Yvon Kermadec, opérateur radio, Port-Hellac. Cette nuit-là, j'étais au poste. À vingt-trois heures vingt-six, j'ai reçu un appel sur le canal seize. J'ai répondu. Je leur ai dit que les secours partaient. On m'a posé une main sur l'épaule. Et on m'a demandé de couper." },
  tape1b: { who: 'Cassette 1', text: "Ils ont appelé pendant quarante-sept minutes. J'ai tout enregistré. Tout. Demain, je dirai que je n'ai rien entendu." },
  shed_y1: { who: 'Une voix, tout près', text: "Ne criez pas. Il vous entendrait." },
  shed_c1: { who: 'Camille', text: "Ne m'approchez pas ! Vous êtes qui ?" },
  shed_y2: { who: 'Yvon', text: "Yvon. Le père d'Élise. Les messages, c'était moi." },
  shed_c2a: { who: 'Camille', text: "Où est Élise ?" },
  shed_y3a: { who: 'Yvon', text: "En bas. Au hangar. Les coups, dans le tuyau, c'est elle. Elle est vivante. Pour l'instant." },
  shed_c2b: { who: 'Camille', text: "C'est vous, dehors, depuis ce soir ? C'est vous qui me regardez ?" },
  shed_y3b: { who: 'Yvon', text: "Je regardais la maison. Pas vous. J'attendais de voir s'il viendrait. Il est venu." },
  shed_c3: { who: 'Camille', text: "Qui ça, « il » ?" },
  shed_y4: { who: 'Yvon', text: "Celui qui a frappé à votre porte. Il a coupé le courant pour vous faire sortir. Et maintenant, il est chez vous." },
  shed_c4: { who: 'Camille', text: "Et pourquoi je vous croirais, vous ?" },
  shed_y5: { who: 'Yvon', text: "Ne me croyez pas. Écoutez. Je boite. Lui, non. Cette nuit, si on frappe... écoutez les pas, avant d'ouvrir." },
  shed_c5a: { who: 'Camille', text: "D'accord. Je vous crois." },
  shed_c5b: { who: 'Camille', text: "Restez loin de moi. Et loin de cette maison." },
  hitch_1: { who: 'Auto-stoppeuse', text: "Hé ! S'il vous plaît ! Vous pouvez me déposer ?" },
  hitch_c: { who: 'Camille', text: "Non, désolée. Je prends personne la nuit." },
  hitch_2: { who: 'Auto-stoppeuse', text: "Mais quelle connasse ! C'est ça, casse-toi ! Tu vas l'avoir, ton karma ! Tu m'entends ? Tu vas l'avoir !" },
  back_1: { who: 'Auto-stoppeuse', text: "Bonjour… connasse." },
  back_c: { who: 'Camille', text: "Vous ?! Mais… qu'est-ce que vous faites là ?" },
  back_2: { who: 'Auto-stoppeuse', text: "J'ai marché. Toute la nuit. Sous la pluie. Grâce à toi. Elle est jolie, ta maison. J'ai vu ta lumière, au salon. J'ai regardé longtemps." },
  back_3: { who: 'Auto-stoppeuse', text: "Vas-y, prends à manger. Prends des forces. Tu vas en avoir besoin." },
  win_1: { who: 'Auto-stoppeuse', text: "Coucou, connasse. Tu dors pas ?" },
  win_2: { who: 'Auto-stoppeuse', text: "Lui non plus, il dort pas. Il entre quand il veut. Il s'assoit à côté du canapé… et il te regarde respirer. Je l'ai vu faire. Par cette fenêtre." },
  win_3: { who: 'Auto-stoppeuse', text: "Il en a déjà une, en bas, dans le froid. Et toi, il t'a gardé la place. Ouvre-moi. Ouvre. S'il te plaît, il est là, il est derr…" },
  loic_1: { who: 'Un promeneur', text: "Bonsoir ! N'ayez pas peur, je rentre chez moi. Vous n'allez pas à la maison Kermadec, quand même ?" },
  loic_c: { who: 'Camille', text: "Si. C'est la maison d'une amie." },
  loic_2: { who: 'Un promeneur', text: "N'y allez pas. Je vous le dis gentiment. Cette maison, personne n'y reste. Faites demi-tour, dormez au bourg." },
  loic_3: { who: 'Un promeneur', text: "Des histoires de village. Mais mon chien, lui, il ne veut plus passer devant. Et c'est pas un peureux." },
  loic_4: { who: 'Un promeneur', text: "Bon. Alors fermez bien tout. Et prenez soin de vous, hein. Bonne nuit." },
  shop_c1: { who: 'Camille', text: "Attendez. Dites-moi qui vous êtes." },
  shop_y1: { who: 'Voix inconnue', text: "Quelqu'un qui a déjà perdu sa fille." },
  night_yvon: { who: 'Derrière la porte', text: "Camille... C'est Yvon. Ouvrez-moi." },
  night_herve: { who: 'Derrière la porte', text: "Camille... C'est Yvon. Ouvrez-moi." },
  night_yvon_in: { who: 'Yvon', text: "Vous avez écouté les pas. C'est bien. Il reviendra. Il revient toujours. La mer a pris le sentier, vous ne partirez pas avant qu'elle descende. Alors fermez tout. Et n'ouvrez qu'à moi." },
  night_herve_in: { who: 'Hervé', text: "Vous voyez. On finit toujours par ouvrir." },
  night_herve_no: { who: 'Derrière la porte', text: "Je sais que vous écoutez, Camille. Moi aussi, j'écoute. Bonne nuit." },
  yvon_door: { who: 'Derrière la porte', text: "Camille. Ouvrez. J'ai la bande. La vraie. C'est la voix de votre père, dessus." },
  yvon_in: { who: 'Yvon', text: "Vingt et un ans que je l'écoute, toutes les nuits. Mettez-la sur le seize. Que tout le monde l'entende. Moi, je vais tenir la porte." },
  maman1: { who: 'Maman', text: "C'est maman. Rappelle-moi dès que tu as ce message. Qu'est-ce que tu fais là-bas ? Qui t'a dit d'aller là-bas ?" },
  maman2: { who: 'Maman', text: "Écoute-moi. Ton père n'est pas mort à Brest. Je t'ai menti. Son bateau, c'était L'Astrée. Il est parti de ce port-là. Ne dors pas dans cette maison. Tu m'entends ? Ne dors pas dans..." },
  herve_door1: { who: 'Derrière la porte', text: "Bonsoir ! Désolé de vous déranger si tard. Hervé Lannic, je m'occupe de la station. C'est Élise qui m'envoie. Elle voulait savoir si tout allait bien, avec ce temps." },
  herve_leave: { who: 'Hervé Lannic', text: 'Je vois la lumière, vous savez. Bon. Je ne vais pas insister. Fermez bien derrière moi.' },
  herve_open: { who: 'Hervé Lannic', text: "Ah, voilà. Le courant saute, par ici, quand il pleut. Le local est derrière la maison. Si vous voyez un vieux rôder, ne lui parlez pas, il n'a plus toute sa tête. C'est drôle. Vous ressemblez à quelqu'un que j'ai connu." },
  chase_1: { who: 'Hervé', text: 'CAMILLE ! Cours ! Allez, cours !' },
  chase_2: { who: 'Hervé', text: 'Je connais chaque arbre, ici ! Tu vas tomber, Camille !' },
  herve_house: { who: 'Hervé', text: "Je sais que vous êtes là. On va discuter. C'est tout." },
  herve_hangar1: { who: 'Hervé', text: "Camille ! Ce n'est pas un endroit pour se promener la nuit." },
  herve_hangar2: { who: 'Hervé', text: 'Elle non plus, elle ne voulait pas écouter.' },
  herve_fake: { who: 'Derrière la porte', text: "Camille. Ouvrez-moi. C'est Yvon. J'ai la bande." },
  elise_tape: { who: 'Élise (dictaphone)', text: "Lundi, vingt-deux heures. Je suis dans le hangar. J'ai trouvé le dossier d'assurance. La coque était condamnée trois semaines avant le départ. Lannic le savait, c'est lui qui a signé. Y a quelqu'un en bas." },
  elise_help: { who: 'Derrière la paroi', text: "Il y a quelqu'un ? S'il vous plaît... L'eau monte. La manivelle... il l'a laissée à l'atelier." },
  elise_freed: { who: 'Élise', text: "Camille... T'es venue. T'es venue me chercher." },
  camille_freed: { who: 'Camille', text: "Je sais tout, Élise. Les messages, c'était pas toi. C'est fini, je suis là." },
  elise_radio: { who: 'Élise', text: "La radio est là-haut. Canal seize. Attends... je monte avec toi. Je reste pas ici. Et mon père boite, d'accord ? Si les pas sont réguliers, t'ouvres pas." },
  elise_steps: { who: 'Élise', text: "Quelqu'un monte. Écoute les pas, Camille. Écoute bien." },
  reunion_1: { who: 'Élise', text: "Papa ? Papa !" },
  reunion_2: { who: 'Yvon', text: "Élise... Oh, ma petite fille. T'es vivante. T'es vivante." },
  reunion_3: { who: 'Élise', text: "J'ai cru que je te reverrais jamais." },
  reunion_4: { who: 'Yvon', text: "Je t'ai cherchée partout. C'est fini, ma fille. Je te lâche plus." },
  cross1: { who: 'CROSS Corsen', text: 'Station appelant sur le seize, ici le CROSS Corsen. Je vous reçois faible, mais clair. Donnez votre position et la nature de votre détresse. À vous.' },
  cross2: { who: 'CROSS Corsen', text: 'Bien reçu, Port-Hellac. Un hélicoptère et une patrouille sont en route. Ne quittez pas ce canal. On vous entend.' },
  boat1: { who: 'Marie-Josèphe', text: 'Ici le Marie-Josèphe. On a tout entendu.' },
  boat2: { who: 'Le Petit Hellacois', text: 'Le Petit Hellacois. On a entendu, nous aussi. Tous.' },
};
export const VOICES = Object.keys(VO);
export const CONTACTS: Record<string, string> = { elise: 'Élise K.', maman: 'Maman', inconnu: '06 47 •• •• 16', theo: 'Théo (labo)' };

/** Historique : le style d'Élise change après le lundi 11. C'est le premier indice du jeu. */
export const HISTORY: Record<string, Msg[]> = {
  elise: [
    { day: 'sam. 12 octobre', t: '19:02', text: "salut c'est élise, la cousine de marion, elle m'a dit que tu retapes des vieilles bandes" },
    { t: '19:20', me: true, text: "Salut ! Oui c'est mon boulot, archives sonores. T'as quoi ?" },
    { t: '19:21', text: 'des cassettes de mon père' }, { t: '19:21', text: 'genre une centaine mdr' }, { t: '19:22', text: 'il était à la radio du port, à port hellac' },
    { t: '19:40', me: true, text: 'Elles sont dans quel état ?' }, { t: '19:41', text: 'humides et salées. comme tout ici' },
    { day: 'dim. 3 novembre', t: '11:15', text: "si tu veux tu viens les écouter sur place, je te laisse la maison qq jours. y a un magnéto" }, { t: '11:32', me: true, text: 'Sérieux ? Mi-novembre ça irait ?' }, { t: '11:33', text: 'nickel' },
    { day: 'dim. 10 novembre', t: '23:47', text: 'camille ton père il était marin ou pas' }, { t: '23:58', me: true, text: "Euh… oui. Mort en mer, au large de Brest, j'avais 8 ans. Pourquoi ?" }, { t: '23:59', text: "faut que je te parle d'un truc. pas par msg" },
    { day: 'lun. 11 novembre', t: '22:20', me: true, text: "J'ai un appel manqué, tout va bien ?" }, { t: '22:51', me: true, text: 'Élise ?' },
    { day: 'mer. 13 novembre', t: '18:30', text: 'Bonsoir Camille. Vous pouvez venir demain comme prévu. Je serai absente mais tout est prêt pour vous.' }, { t: '18:34', me: true, text: 'Ah super. On se vouvoie maintenant ? 😄' }, { t: '18:52', text: 'Pardon. La fatigue.' },
  ],
  maman: [
    { day: 'mar. 12 novembre', t: '12:10', text: 'Tu manges avec nous dimanche ?' }, { t: '12:45', me: true, text: "Dimanche je peux pas je pars qq jours pour le boulot. L'autre d'après ?" }, { t: '12:46', text: "D'accord mon cœur. Couvre-toi" },
  ],
  theo: [
    { day: 'jeu. 14 novembre', t: '09:12', text: "t'as pris le petit enregistreur ? il est plus dans l'armoire" }, { t: '09:30', me: true, text: 'Oui avec moi, je le ramène lundi' }, { t: '09:31', text: "ok. ramène du kouign aussi c'est non négociable" },
  ],
};
export interface Doc { title: string; img?: string; body?: string; hand?: boolean; clue?: string }
export const DOCS: Record<string, Doc> = {
  missing: { title: 'Affiche — station-service', img: 'missing', body: "Élise Kermadec, 34 ans. Vue pour la dernière fois lundi 11 novembre, vers 22 h, à proximité du port. Veste claire, cheveux bruns.\n\nLe numéro de la gendarmerie a été arraché, languette par languette. Il n'en reste aucune.", clue: 'missing' },
  closed: { title: 'Écriteau de la caisse', img: 'closed' },
  names: { title: 'Le calvaire', img: 'names', body: "Des fleurs fraîches. Pas une goutte de pluie dans le vase : elles ont été posées aujourd'hui.\n\nMORVAN Paul.", clue: 'morvan' },
  note: { title: 'Post-it sur le frigo', img: 'note' },
  newspaper: { title: 'Le Courrier du Large, 16 novembre 1998', img: 'newspaper', body: "« AUCUN SIGNAL REÇU »\nLe chalutier L'Astrée a disparu dans la nuit de samedi avec ses cinq hommes. Selon l'opérateur du poste de Port-Hellac, M. Y. Kermadec, « le canal 16 est resté muet toute la nuit ».\nLa coopérative, propriétaire du navire, fait savoir par la voix de M. H. Lannic qu'il était « en parfait état de navigation ».", clue: 'journal' },
  fridge: { title: 'Dans le frigo', body: "Un reste de gratin entamé. Une salade qui a rendu son eau. Un ticket de caisse, plié sous une bouteille de lait :\n\nLUNDI 11 NOV. — 17:52\npain · lait · piles LR6 · cadenas\n\nPersonne n'a rien touché depuis lundi." , clue: 'lundi' },
  laptop: { title: "L'ordinateur d'Élise", body: "Batterie : 3 %. Une recherche est restée ouverte.\n\n« morvan paul marin astrée »\n« camille morvan restauration bandes »\n« prescription homicide involontaire mer »\n« hervé lannic coopérative assurance 1998 »\n\nElle savait qui tu étais. Avant de t'écrire.", clue: 'recherche' },
  glasses: { title: "Les lunettes d'Élise", body: "Des verres épais. Très épais.\n\nPersonne ne part plusieurs jours sans ça.", clue: 'lunettes' },
  dayNote: { title: 'Glissé sous la porte', hand: true, body: "N'ouvrez pas à celui qui marche droit.\n\nMoi, je traîne la jambe depuis vingt et un ans.\n\nY." },
  eliseKeys: { title: 'Un trousseau', body: "Des clés de voiture, une carte de bibliothèque : KERMADEC Élise.\n\nElle est partie sans ses clés.", clue: 'lunettes' },
  logbook: { title: 'Registre de veille — canal 16', body: "13 nov. 98 — RAS. Vent O 6. (Y.K.)\n\n14 nov. 98 —\n\nLa page a été arrachée. En inclinant le registre, le creux du stylo se lit encore sur la suivante :\n\n23 h 26   L'ASTRÉE   MAYDAY   5 pers.\n23 h 31   L'ASTRÉE\n23 h 38   L'ASTRÉE\n23 h 52   L'ASTRÉE\n00 h 13   L'Astrée. — fin.", hand: true, clue: 'registre' },
  crew: { title: "Photo d'équipage", img: 'crew', body: "Au dos, à l'encre bleue : Yann, Loïc, Jean-Marie, Mikaël, Paul.\n\nLe dernier à droite te regarde. Tu as déjà vu ce pull. Il est dans une boîte, chez ta mère.", clue: 'morvan' },
  father: { title: 'Un homme, une enfant', img: 'father', body: "Un marin et une petite silhouette en pull rouge, sur le quai de Port-Hellac.\n\nTu n'es jamais venu·e ici. C'est ce qu'on t'a toujours dit." },
  yvon: { title: "Yvon Kermadec, au poste", img: 'yvon', body: 'Port-Hellac Radio, 1996.' },
  jacket: { title: 'Une veste claire', body: "Accrochée derrière la porte, encore humide d'eau de mer. La fermeture est arrachée.\n\nDans la poche, un briquet et un ticket de caisse du lundi 11.", clue: 'veste' },
  file: { title: "Dossier n° 98-114 — L'Astrée", body: "EXPERTISE DE COQUE — 22 octobre 1998\nBordé arrière tribord : corrosion perforante.\nConclusion : NAVIRE INAPTE. Interdiction de sortie.\n\nSOUSCRIPTION — 24 octobre 1998\nAugmentation de la valeur assurée : × 4\nPour la coopérative : H. LANNIC\n\nRÈGLEMENT — mars 1999\nVersé. Dossier clos.", clue: 'assurance' },
  tideboard: { title: 'Tableau des marées', img: 'tideboard', clue: 'maree' },
  cap: { title: 'Une casquette', body: "« COOPÉRATIVE MARITIME — PORT-HELLAC ».\n\nLe capot est chaud. Celui qui conduit cette voiture vient d'arriver." },
};
export const CLUES: Record<string, string> = {
  style: "Élise n'écrit plus comme avant depuis mercredi : majuscules, points, vouvoiement.", missing: 'La femme disparue de Port-Hellac, c’est Élise.', morvan: "Paul Morvan, mon père, est mort à bord de L'Astrée. Pas à Brest.", journal: "Officiellement, L'Astrée n'a jamais appelé au secours.", lundi: "Personne n'a vécu ici depuis lundi.", recherche: 'Élise me cherchait, moi, avant de me contacter.', lunettes: 'Élise est partie sans ses lunettes ni ses clés.', registre: "L'Astrée a appelé cinq fois. La page a été arrachée.", tape: 'Yvon Kermadec a tout enregistré. On lui a demandé de couper.', sos: 'On frappe dans les tuyaux : trois courts, trois longs, trois courts.', veste: "La veste claire d'Élise est dans la remise.", assurance: 'La coque était condamnée. Hervé Lannic a quadruplé l’assurance deux jours après.', dictaphone: 'Élise était dans le hangar lundi soir. Elle y a été surprise.', boite: 'Yvon boite. Lannic, non.', maree: 'Pleine mer à 4 h 12. La chambre froide sera sous l’eau.', telephone: "Le téléphone d'Élise est dans le hangar. Ce n'est pas elle qui m'écrit.",
};
export const CHAPTERS: { n: number; title: string; time: string }[] = [{ n: 1, title: 'Le trajet', time: '17 h 08' }, { n: 2, title: 'La maison', time: '18 h 10' }, { n: 3, title: "Quelqu'un dehors", time: '21 h 40' }, { n: 4, title: 'La panne', time: '23 h 50' }, { n: 5, title: 'Le hangar maritime', time: '01 h 30' }, { n: 6, title: 'Le dernier signal', time: '03 h 20' }];
export const ENDINGS: Record<string, { title: string; line: string }> = {
  toutvabien: { title: 'Tout va bien', line: "Vous avez ouvert la porte." }, mareehaute: { title: 'Marée haute', line: "Les secours sont arrivés. La mer aussi." }, quarantesept: { title: 'Quarante-sept minutes', line: 'La vérité, avec une nuit de retard.' }, preuves: { title: 'Faute de preuves', line: 'Élise est vivante. Lui est rentré chez lui.' }, signal: { title: 'Le dernier signal', line: 'Cette fois, quelqu’un a répondu.' }, demitour: { title: 'Demi-tour', line: 'Fin secrète. Vous avez écouté la voix. Elle, personne ne l’a écoutée.' },
};
/** Mot de passe Wi-Fi : tolérant aux accents, espaces et majuscules. */
export const wifiOk = (s: string) => ['astree1998', 'lastree1998'].includes(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''));
export const clock = (m: number) => { const q = ((Math.floor(m) % 1440) + 1440) % 1440; return `${String(Math.floor(q / 60)).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`; };
/** Découpe une réplique en phrases, durées proportionnelles à leur longueur. */
export function splitSub(text: string, dur: number) { const raw = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text]; const p: string[] = []; for (const s of raw) { const l = p[p.length - 1]; if (l && l.length + s.length < 70) p[p.length - 1] = l + ' ' + s; else p.push(s); } const n = p.reduce((a, s) => a + s.length + 8, 0); return p.map((s) => ({ text: s, dur: (dur * (s.length + 8)) / n })); }
