/** Points de reprise, dans l'ordre du jeu : [étape, titre]. L'étape est celle qui commence quand on reprend. */
export const POINTS: Record<number, [string, string][]> = {
  1: [['intro', 'La route, en voiture'], ['station', 'La station-service'], ['landline', 'Le téléphone de la station'], ['forest', 'Le sentier dans la forêt'], ['door', 'Devant la maison']],
  2: [['power', 'Remettre le courant'], ['settle', 'S’installer pour la nuit'], ['evening', 'Les messages du soir']],
  3: [['unknown', 'L’inconnu écrit'], ['porch', 'Quelqu’un dehors'], ['volet', 'Le message d’Élise'], ['ship', 'Trouver « le bateau »'], ['radioRoom', 'La pièce verrouillée'], ['maman', 'L’inconnu écrit encore'], ['visit', 'On frappe à la porte'], ['cut', 'La coupure']],
  4: [['dark', 'Dans le noir'], ['prepare', 'Avant la remise'], ['shed', 'La remise'], ['window', 'Retour à la maison'], ['home', 'S’enfermer dans la maison'], ['day1', 'Vendredi : la journée'], ['courses', 'La quête de la station-service'], ['night2', 'Deuxième nuit : la fenêtre'], ['day2', 'Samedi : la journée'], ['night3', 'Troisième nuit'], ['day3', 'Dimanche : la journée'], ['night4', 'Quatrième nuit'], ['escape', 'Hervé est dans la maison (juste avant la poursuite)'], ['chase', 'La course-poursuite'], ['shore', 'Le chemin du hangar']],
  5: [['enter', 'Entrer dans le hangar'], ['generator', 'Remettre la lumière'], ['files', 'Le dossier et le téléphone'], ['hunt', 'Hervé arrive : se cacher'], ['up', 'Libérer Élise']],
  6: [['radio', 'Rallumer la radio'], ['antenna', 'Rebrancher l’antenne'], ['visit1', 'Des pas dans l’escalier'], ['tune', 'Régler le canal 16'], ['visit2', 'Encore des pas'], ['call', 'Appeler les secours']],
};
