/* Vérifications avant le jeu, en JavaScript ancien pour que même un vieux navigateur puisse afficher un message. */
(function () {
  function msg(t) { var u = document.getElementById('ui'); if (u && !window.astra) u.innerHTML = '<div class="old"><b>Astra Rupture</b><p>' + t + '</p></div>'; }
  var MAJ = 'Ton navigateur est trop ancien pour ce jeu. Mets-le à jour, ou ouvre le lien avec Chrome, Edge, Firefox ou Safari récent.';
  var ok = false; try { ok = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { }
  if (!('noModule' in document.createElement('script'))) { window.astraNo = 1; return msg(MAJ); }
  if (!ok) { window.astraNo = 1; return msg('Cet appareil n’affiche pas la 3D dans ce navigateur (WebGL 2). Mets le navigateur à jour, active l’accélération matérielle, ou essaie un autre navigateur.'); }
  window.addEventListener('error', function (e) { if (!window.astra) msg(e.message && /syntax|unexpected/i.test(e.message) ? MAJ : 'Le jeu n’a pas pu se charger. Vérifie ta connexion puis recharge la page.'); }, true);
})();
