/** Pourquoi Camille fait ce qu'elle fait : une phrase au début de chaque tâche. Une valeur « vo:… » est dite à voix haute, les autres s'affichent. */
const WHY: Record<string, string> = {
  'Remettre le courant': 'vo:q_courant', 'Poser mon sac': 'vo:q_sac', 'Fermer les volets': 'vo:q_volets', 'Soupe': 'vo:q_soupe',
  'Wi-Fi': 'Sans Wi-Fi, impossible de donner des nouvelles. Élise a dû noter le code quelque part.',
  'Répondre aux messages': 'Ça capte, enfin. Je vais rassurer tout le monde.',
  'Se reposer un peu': 'Je tombe de sommeil. Le canapé fera l’affaire.',
  'Regarder dehors depuis l’étage': 'D’en haut, je verrai qui c’est.',
  'Trouver « le bateau »': 'vo:q_bateau',
  'Ouvrir la pièce verrouillée': 'Cette clé… C’est sûrement pour la porte verte, à l’étage.',
  'Écouter la cassette': 'Je veux savoir ce qu’Élise a entendu.',
  'Trouver une vraie lampe': 'vo:q_lampe',
  'Clé de la remise': 'Le courant se remet dans la remise. La clé doit être dans le buffet.',
  'Rejoindre la remise': 'Si je remets le courant, je retrouve la lumière. Et mon téléphone.',
  'Retourner à la maison': 'Mon téléphone doit être rechargé. Je rentre le chercher.',
  'Suivre le sentier de la grève jusqu’au hangar': 'Les coups venaient du hangar. Je dois aller voir.',
  'Remettre la lumière': 'On n’y voit rien. Il doit y avoir un groupe électrogène.',
  'Lire le dossier': 'Un bureau. S’il y a des réponses, elles sont là.',
  'Libérer Élise': 'vo:q_elise', 'Monter à la salle radio': 'La radio, en haut. C’est notre seule chance d’appeler.',
  'Remettre le poste radio sous tension': 'Le poste est mort. Il faut lui rendre le courant.',
  'Appeler les secours': 'Quelqu’un va m’entendre. Il le faut.',
  'Cuisine : faire un café': 'vo:q_cafe', 'Salon : allumer un feu': 'vo:q_feu',
  'Buanderie : laver mes affaires': 'Mes vêtements sont trempés et pleins de sable. Une machine, vite.',
  'Salle de bain': 'J’ai encore du sel sur la peau. Je monte me laver le visage.',
  'Le ramasser dans l’entrée': 'Qu’est-ce que c’est que ce papier ?',
  'Buanderie : vider la machine': 'Mes vêtements doivent être propres. Je vais vider la machine.',
  'Toilettes': 'De l’eau coule, aux toilettes. Ce bruit va me rendre folle.',
  'Chambre d’amis : ranger': 'Si je dois rester, autant ranger mes affaires. Ça m’occupera les mains.',
  'Bureau d’Élise': 'vo:q_dossiers',
  'Palier, à l’étage': 'Ce caillou n’est pas venu tout seul. Je vais regarder par la fenêtre, en haut.',
  'Pièce radio : écouter': 'Je dois savoir quand le sentier sera praticable. La radio d’Élise capte la météo marine.',
  'Chambre d’amis : préparer': 'Je prépare mon sac. Demain, je ne veux pas perdre une minute.',
  'Cuisine : manger': 'Il faut que je mange quelque chose. J’ai les mains qui tremblent.',
  'Entrée : trouver le double': 'vo:q_double',
  'S’enfermer dans la maison': 'vo:q_portes', 'Aller fermer la porte de la cuisine': 'Ça venait de la cuisine.', 'Fermer la porte d’entrée': 'Et celle de l’entrée. Elle est restée ouverte.',
  'Essayer de dormir': 'Il faut que je dorme. Au moins une heure.',
};
const KEYS = Object.keys(WHY);
/** La clé qui correspond à un titre d'objectif ou à une tâche. */
export const whyKey = (t: string) => (t ? KEYS.find((k) => t.startsWith(k)) ?? '' : '');
export const why = (k: string) => WHY[k];
export const whyVoices = () => Object.values(WHY).filter((v) => v.startsWith('vo:')).map((v) => v.slice(3));
