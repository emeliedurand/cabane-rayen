/* Données de la cabane : une seule source pour tous les onglets.
   Tout vient du dossier du projet (guide, liste des matériaux, budget, décisions du 14/12/2026). */
window.CABANE = (function () {

  /* ---------- Couches de la vue éclatée (même ordre que la construction) ---------- */
  const layers = [
    { id: 'fond',  n: 1,  nom: 'Fondations', step: 3,
      resume: 'Semelles en béton armé sous les 3 côtés construits (ouest, nord, est) et semelle de la cheminée, liée à la semelle ouest.',
      cotes: ['Tranchées de 40 cm de large, 40 cm sous le jardin', 'Semelles de ~30 cm d\'épaisseur, béton à 350 kg', 'Semelle de la cheminée 1,20 × 0,80 × 0,30, quadrillage HA10 / 20 cm', 'Pas de tranchée le long du mur du jardin : bord de dalle épaissi'],
      mats: ['Béton à 350 kg (~1,25 m³)', 'HA10 filantes + épingles HA6', 'Attentes des poteaux : 4 HA10 par coin'] },
    { id: 'dalle', n: 2,  nom: 'Dalle lissée', step: 4,
      resume: 'Hérisson de cailloux, film polyane, gaine du câble solaire, treillis soudé et 10 cm de béton lissé à la lisseuse.',
      cotes: ['Dessus de la dalle à +0,10 m', 'Pente de 1 % vers la porte (1,8 cm)', 'Hérisson 15 cm, dalle 10 cm à 300 kg'],
      mats: ['Cailloux ~1 m³', 'Polyane 4 × 3 m', 'Treillis soudé', 'Gaine Ø 25 (câble solaire)'] },
    { id: 'murs',  n: 3,  nom: 'Murs et poteaux', step: 5,
      resume: 'Brique de 12 posée couchée (mur de 20 cm), 4 poteaux en béton armé coulés tous les 5 ou 6 rangs, baies de la porte, de la fenêtre et de la cheminée.',
      cotes: ['11 rangs ≈ 1,76 m', 'Porte : baie 0,80 × 1,76', 'Fenêtre 46 × 30, appui à ~0,96 (mur est)', 'Baie cheminée 0,80 × 0,80, axe à 1,15 m de la façade (mur ouest)', 'Pas de mur au fond : c\'est le mur du jardin, jamais touché'],
      mats: ['~335 briques de 12', 'Mortier à 300 kg', 'Cadres HA6 / 15 cm', 'Linteau BA de la cheminée 1,20 m'] },
    { id: 'chain', n: 4,  nom: 'Chaînage haut', step: 6,
      resume: 'Ceinture en béton armé de 20 × 20 sur les 4 côtés. Au nord elle sert de linteau de porte, au sud c\'est la poutre arrière qui franchit 2,60 m contre le mur du jardin.',
      cotes: ['20 × 20 cm, 4 HA10 + cadres HA6 / 20 cm', 'Dessus à 1,96 m de la dalle (2,06 m du jardin)', 'Tiges filetées M12 tous les 60 cm (sablières)', '1 à 2 cm de polystyrène contre le mur du jardin'],
      mats: ['Béton à 350 kg (~0,4 m³)', '10 tiges filetées M12', 'Polystyrène 2 cm'] },
    { id: 'pign',  n: 5,  nom: 'Pignons', step: 7,
      resume: 'Deux petits triangles en brique (avant et arrière) fermés par un rampant en béton : ils portent la panne faîtière.',
      cotes: ['Base 3,00 m, hauteur 0,40 m (pente ~15°)', 'Encoche de 10 × 18 cm pour la faîtière', 'Le pignon arrière dépasse de 5 cm : relevé d\'étanchéité', 'Grille d\'air haute 10 × 20 dans le pignon avant'],
      mats: ['Briques coupées à la disqueuse', 'Rampants 10 × 15, 2 HA8'] },
    { id: 'chem',  n: 6,  nom: 'Cheminée en applique', step: 8,
      resume: 'Caisson dehors contre le mur ouest : sole, foyer en réfractaire, avaloir, pyramide, souche courte et chapeau aspirateur. Le feu s\'utilise depuis l\'intérieur.',
      cotes: ['Caisson 1,00 × 0,60 m, ~1,40 m de haut, B8 à plat', 'Foyer 50 × 40 × 40, sole à 0,30', 'Souche ~0,55 × 0,55 en B8 en cloison, jusqu\'à ~2,45 m', 'Chapeau ≤ 2,70 m : sous le haut du mur (2,80)', 'Prise d\'air : canal 30 × 11 sous la sole'],
      mats: ['~55 briques réfractaires + mortier réfractaire', '~125 B8, ~30 petites briques 6 trous', 'Avaloir, boisseaux 20 × 20', 'Chapeau inox anti-refoulement', 'Porte vitrée en fonte (conseillée)'] },
    { id: 'charp', n: 7,  nom: 'Charpente', step: 9,
      resume: 'Par le menuisier : sablières fixées sur les tiges filetées, panne faîtière sur les pignons, chevrons tous les 50 à 55 cm.',
      cotes: ['Débords : 30 cm sur les côtés, 40 cm en façade', 'Débord ouest arrêté à 10 cm de la souche', 'Bois traité anti-termites'],
      mats: ['2 sablières ≈ 6 × 8', '1 faîtière ≈ 8 × 16', '~12 chevrons ≈ 6 × 8', 'Isolant + canisse ou jrid'] },
    { id: 'osb',   n: 8,  nom: 'Panneaux OSB', step: 9,
      resume: 'OSB 3 de 18 mm vissé sur les chevrons, 2 à 3 mm de jeu entre les panneaux. Il n\'est pas étanche : on le couvre vite.',
      cotes: ['~10 m², 4 panneaux de 2,50 × 1,25', 'Chants protégés par les planches de rive'],
      mats: ['OSB 3, 18 mm', 'Planches de rive ~10 m'] },
    { id: 'memb',  n: 9,  nom: 'Membrane alu et tôle', step: 9,
      resume: 'Membrane bitumineuse autoprotégée aluminium, auto-adhésive (jamais de chalumeau sur l\'OSB). Tôle galvanisée sur 1 m autour de la souche contre les étincelles.',
      cotes: ['Recouvrements de 10 cm', 'Point le plus haut ≈ 2,62 m : 18 cm sous le mur', 'Solin alu + bavette autour de la souche'],
      mats: ['~11 m² de membrane alu (2 rouleaux)', 'Bande alu adhésive', 'Tôle galva ~1 × 1 m'] },
    { id: 'menu',  n: 10, nom: 'Porte et fenêtre', step: 11,
      resume: 'Porte en planches du menuisier, qui s\'ouvre vers l\'extérieur avec un loquet sans clé à l\'intérieur. Fenêtre 46 × 30 avec volet et moustiquaire.',
      cotes: ['Porte 80 × 175', 'Fenêtre 46 × 30, au-dessus du lit (mur est)'],
      mats: ['Pentures et clous forgés', 'Huile de lin teintée'] },
    { id: 'amen',  n: 11, nom: 'Aménagement', step: 14,
      resume: 'Banc-lit maçonné avec coffre (batterie solaire), table basse mobile, âtre en pierre et poutre de manteau devant le feu.',
      cotes: ['Lit 1,80 × 0,70 × 0,45 le long du mur est', 'Table basse ~80 × 50, h 35-40', 'Âtre en pierre ~1,00 × 0,50', 'Feu → lit ≈ 1,90 m'],
      mats: ['Matelas sur mesure 180 × 70 × 12', 'Plateau à lattes', 'Mergoum à plus de 1 m du feu'] }
  ];

  /* ---------- Étapes (guide de construction) ---------- */
  const steps = [
    { n: 0, titre: 'Préparer', duree: '1 à 2 jours', attente: 'Délai du menuisier', img: 'materiaux.jpg',
      intro: 'Le plus long, ce sont les délais du menuisier : on commande dès le premier jour, puis on fait tout livrer en une fois.',
      actions: [
        'Commander chez le menuisier : porte 80 × 175 avec son dormant (s\'ouvre vers l\'extérieur), fenêtre 46 × 30 avec volet, table basse, et le devis de la charpente en OSB.',
        'Prévenir le voisin du petit chantier. La cheminée restera sous le haut du mur : il ne la verra pas.',
        'Vérifier qu\'il reste ~1,2 m de libre à l\'ouest pour le caisson de la cheminée et pour circuler.',
        'Se renseigner à la baladiya pour savoir s\'il faut une autorisation.',
        'Faire livrer en une fois briques, sable, gravier et fer. Le ciment s\'achète au fur et à mesure.',
        'Outils : bétonnière, brouette, truelles, taloche, lisseuse, règle alu de 2 m, niveaux, niveau à eau, cordeau, équerre, disqueuse, planches de coffrage.'
      ],
      controle: 'Matériaux livrés et bâchés, porte commandée, zone dégagée sur 4 × 3 m.',
      attention: ['Gants, lunettes et chaussures fermées : le ciment humide brûle la peau.'],
      mats: ['b12', 'ciment', 'sable', 'gravier', 'ha10'] },
    { n: 1, titre: 'Implanter', duree: '½ jour', img: null,
      intro: 'On trace au sol le rectangle exact de la cabane, à 1 ou 2 cm du mur du jardin.',
      actions: [
        'Tracer la face arrière à 1 à 2 cm du mur du jardin, sur 3,00 m.',
        'Planter des chaises d\'implantation à 1 m de chaque coin et tendre les cordeaux (3,00 × 2,00).',
        'Équerrage : les 2 diagonales doivent être égales (≈ 3,61 m), ou règle 3-4-5.',
        'Reporter le niveau +0,10 (dessus de la dalle) au niveau à eau sur les chaises.'
      ],
      controle: 'Diagonales égales à 1 cm près, cordeaux de niveau.',
      attention: [], mats: [] },
    { n: 2, titre: 'Creuser les fondations', duree: '1 jour', img: 'etape-fondations.jpg',
      intro: 'Des tranchées sous les 3 côtés construits seulement. Côté mur du jardin, on ne creuse pas.',
      actions: [
        'Tranchées de 40 cm de large sous les côtés ouest, nord et est (~7 m), jusque sous les poteaux arrière.',
        'Pas de tranchée le long du mur du jardin : la poutre arrière franchit 2,60 m. Les tranchées s\'arrêtent à 10-20 cm du mur.',
        'Profondeur : 40 cm sous le jardin, jusqu\'au sol ferme.',
        'Fondation de la cheminée : 1,20 × 0,80 m collée à l\'extérieur de la tranchée ouest, centrée à 1,15 m de la façade.',
        'Couler 5 cm de béton de propreté au fond.'
      ],
      controle: 'Fond plat, ferme et propre, profondeur régulière.',
      attention: ['Si la fondation du mur du jardin dépasse, s\'arrêter dessus sans la casser.'],
      mats: ['ciment', 'sable', 'gravier'] },
    { n: 3, titre: 'Ferrailler et couler les semelles', duree: '1 jour', attente: '2 à 3 jours', img: 'etape-fondations.jpg',
      intro: 'Le fer ne touche jamais la terre, et les attentes des poteaux sortent bien droites.',
      actions: [
        'Ferraillage : 3 HA10 filantes, épingles HA6 tous les 25 cm, sur cales de 5 cm.',
        'Attentes des poteaux aux 4 coins : 4 HA10 pliées en L au pied, qui dépassent de 60 cm au-dessus de la future dalle.',
        'Couler en béton à 350 kg sur ~30 cm, jusqu\'à 10 cm sous le jardin. Piquer avec une barre pour vibrer.',
        'Semelle de la cheminée 1,20 × 0,80 × 0,30 : quadrillage HA10 / 20 cm attaché à la semelle ouest. Couler les deux ensemble.'
      ],
      controle: 'Attentes bien verticales et à la bonne place (vérifier au cordeau), béton humidifié.',
      attention: ['Climat chaud : couler tôt le matin et mouiller 2 fois par jour pendant 7 jours.'],
      mats: ['ha10', 'ha6', 'fil', 'cales', 'ciment'] },
    { n: 4, titre: 'Réaliser la dalle lissée', duree: '1 jour', attente: '7 jours', img: 'etape-dalle.jpg',
      intro: 'La dalle est déjà le sol fini : on la lisse à la coulée.',
      actions: [
        'Monter 1 ou 2 rangs de brique (soubassement) ou un coffrage autour.',
        'Hérisson : 15 cm de cailloux compactés, puis film polyane épais.',
        'Poser la gaine Ø 25 du câble solaire, depuis le coffre du lit (côté est) vers l\'extérieur.',
        'Treillis soudé sur cales de 3 cm, puis 10 cm de béton à 300 kg réglé à +0,10 avec 1 % de pente vers la porte.',
        'Tirer à la règle, talocher, puis lisser quand le doigt marque à peine. Saupoudrer un peu de ciment sec.',
        'Dehors : monter le soubassement du caisson de la cheminée en B8 à plat (1,00 × 0,60).'
      ],
      controle: 'La règle de 2 m ne laisse pas plus de 5 mm de creux, et l\'eau versée part vers la porte.',
      attention: ['Idée : les empreintes de mains de Rayen et la date dans le béton frais, devant la porte.'],
      mats: ['cailloux', 'polyane', 'treillis', 'gaine', 'ciment'] },
    { n: 5, titre: 'Monter les murs en brique', duree: '2 à 4 jours', img: 'etape-murs.jpg',
      intro: 'Briques couchées (mur de 20 cm), coins d\'abord, poteaux coulés par tranches.',
      actions: [
        'Mouiller les briques. Premier rang parfaitement de niveau, trous à l\'horizontale, joints de ~1 cm.',
        'Monter les coins sur 3-4 rangs, puis tendre un cordeau. Joints décalés d\'une demi-brique.',
        'Poteaux : vide de 20 × 20 aux 4 coins, cadres HA6 tous les 15 cm, coulés tous les 5 ou 6 rangs.',
        'Porte : poser le dormant du menuisier, ou réserver 0,80 × 1,76 (11 rangs, le chaînage sert de linteau).',
        'Fenêtre (mur est) : 46 × 30, appui à ~0,96, petit linteau qui déborde de 20 cm.',
        'Baie de la cheminée (mur ouest) : 0,80 × 0,80 centrée à 1,15 m de la façade, linteau BA de 1,20 m. Noyer une épingle HA6 en U tous les 3 rangs de chaque côté.',
        'Grille d\'air basse 10 × 20 au 1er rang, mur ouest côté façade. Monter 11 rangs (≈ 1,76 m).'
      ],
      controle: 'À chaque rang : niveau en long et aplomb des coins à la règle de 2 m.',
      attention: ['Rien n\'est scellé dans le mur du jardin : la cabane est autoportante.'],
      mats: ['b12', 'ciment', 'sable', 'ha6', 'ha10', 'linteau'] },
    { n: 6, titre: 'Couler le chaînage haut', duree: '1 jour', attente: '7 jours', img: null,
      intro: 'La ceinture en béton armé tient tout. À l\'arrière, elle franchit 2,60 m sans mur dessous.',
      actions: [
        'Chaînage 20 × 20 sur les 4 côtés. La poutre arrière est posée contre le mur du jardin, avec 1 à 2 cm de polystyrène entre les deux.',
        'Coffrage étayé au-dessus de la porte et sous la poutre arrière.',
        'Ferraillage : 4 HA10 + cadres HA6 / 20 cm, barres retournées de 40 cm aux angles.',
        'Noyer des tiges filetées M12 tous les 60 cm sur les chaînages est et ouest (sablières).',
        'Laisser des attentes HA8 au milieu des chaînages nord et sud pour les rampants.',
        'Couler, dessus bien de niveau : 1,96 m au-dessus de la dalle (2,06 m du jardin).'
      ],
      controle: 'Chaînage horizontal, tiges filetées alignées et verticales.',
      attention: ['Profiter des 7 jours de cure pour construire la cheminée et préparer le solaire.'],
      mats: ['ha10', 'ha6', 'tiges', 'polystyrene', 'ciment'] },
    { n: 7, titre: 'Monter les deux pignons', duree: '1 jour', attente: '2 à 3 jours', img: null,
      intro: 'Deux petits triangles qui donnent la pente du toit et portent la faîtière.',
      actions: [
        'Pignons avant et arrière : triangles de 3,00 m de base et 0,40 m de haut (~15°), briques coupées à la disqueuse.',
        'Laisser au milieu l\'encoche de la panne faîtière (10 × 18 cm, à voir avec le menuisier).',
        'Fermer chaque pignon par un rampant en béton (10 × 15, 2 HA8).',
        'Le pignon arrière dépasse de 5 cm au-dessus de la future couverture : c\'est le relevé d\'étanchéité.',
        'Réserver la grille d\'air haute 10 × 20 dans le pignon avant.'
      ],
      controle: 'Les 2 sommets à la même hauteur et dans l\'axe. Toit fini ≈ 2,62 m : au niveau à eau, il reste au moins 10 cm sous les 2,80 m du mur.',
      attention: [], mats: ['b12', 'ha8'] },
    { n: 8, titre: 'Construire la cheminée en applique', duree: '3 à 4 jours', attente: '3 semaines avant le feu', img: 'detail-cheminee-exterieur.jpg',
      intro: 'Elle est indépendante : on peut la faire pendant la cure du chaînage, ou plus tard.',
      actions: [
        'Sole à 0,30 à cheval sur le mur ouest et le caisson. Au 1er rang, le canal de prise d\'air de 30 × 11, tout droit, couvert par la dallette béton.',
        'Foyer 50 × 40 × 40 en briques réfractaires + mortier réfractaire (joints 3-5 mm), 1 cm de laine de roche contre la brique ordinaire.',
        'Caisson de 1,00 × 0,60 en B8 posée à plat jusqu\'à ~1,40 m, accroché par les épingles HA6.',
        'Avaloir préfabriqué, puis pyramide en petites briques 6 trous vers le conduit.',
        'Souche ~0,55 × 0,55 : boisseaux 20 × 20 entourés de B8 en cloison, 1 à 2 cm de laine de roche entre les deux, jusqu\'à ~2,45 m.',
        'Chapeau aspirateur anti-refoulement inox avec pare-étincelles. Sceller la cornière qui servira de cadre à la porte vitrée.'
      ],
      controle: 'Sommet du chapeau à 2,70 m au maximum (10 cm sous le haut du mur). Sinon, recouper le dernier rang de B8.',
      attention: ['La souche ne dépasse jamais le haut du mur du jardin : c\'est pour les voisins.', 'Le caisson reste à ~35 cm du mur du jardin, rien n\'y est scellé.'],
      mats: ['refractaire', 'mortref', 'b8', 'petitesb', 'avaloir', 'conduit', 'chapeau', 'cornière', 'laine'] },
    { n: 9, titre: 'Faire poser le toit (menuisier)', duree: '1 à 2 jours', img: 'etape-toit.jpg',
      intro: 'Charpente, OSB et membrane alu. Le point le plus haut reste sous le mur du jardin.',
      actions: [
        'Sablières sur les tiges filetées, panne faîtière sur les 2 pignons, chevrons tous les 50 à 55 cm.',
        'Débords : 30 cm sur les côtés, 40 cm en façade. À l\'ouest, arrêter le débord à 10 cm de la souche (laine de roche).',
        'Isolant entre les chevrons et canisse ou jrid dessous (pas à moins de 50 cm au-dessus du feu).',
        'OSB 3 de 18 mm avec 2-3 mm de jeu, puis membrane alu auto-adhésive : pas de chalumeau sur l\'OSB.',
        'Bande de faîtage, rives avec goutte d\'eau, relevé collé sur le pignon arrière, couvre-joint côté mur du jardin.',
        'Solin alu + bavette autour de la souche, et tôle galvanisée sur 1 m autour.'
      ],
      controle: 'Arroser le toit au tuyau 10 minutes, puis chercher des traces d\'eau à l\'intérieur.',
      attention: ['Aucune traversée du toit : le conduit monte dehors.'],
      mats: ['osb', 'membrane', 'charpente', 'isolant', 'canisse', 'tole', 'solin'] },
    { n: 10, titre: 'Habiller la cheminée', duree: '1 jour', img: 'detail-cheminee-interieur.jpg',
      intro: 'C\'est là que la cabane devient rustique : pierre dehors et dedans.',
      actions: [
        'Dehors : pierre sur le caisson. Sur la souche (mur de 11 cm), Aatik ou fines plaquettes de pierre seulement.',
        'Dedans : entourage en pierre, âtre en pierre de 50 cm devant l\'ouverture.',
        'Poutre de manteau en vieux bois à ~1,10 m, au moins 30 cm au-dessus de l\'ouverture.'
      ],
      controle: 'Rien de combustible à moins de 30 cm de l\'ouverture.',
      attention: [], mats: ['pierres', 'manteau'] },
    { n: 11, titre: 'Poser porte, fenêtre et grilles', duree: '½ jour', img: null,
      intro: 'La porte s\'ouvre vers l\'extérieur et s\'ouvre toujours de l\'intérieur sans clé.',
      actions: [
        'Porte vers l\'extérieur, loquet qui s\'ouvre de l\'intérieur sans clé.',
        'Fenêtre avec volet et moustiquaire.',
        'Grilles d\'air basse et haute avec moustiquaire. On ne les bouche jamais.',
        'Grillage de la prise d\'air de la cheminée (dehors, vissé) et plaque coulissante (dedans).'
      ],
      controle: 'La porte s\'ouvre d\'une main depuis l\'intérieur, les grilles sont libres.',
      attention: [], mats: ['porte', 'fenetre', 'grilles', 'grillage'] },
    { n: 12, titre: 'Faire les enduits', duree: '3 à 4 jours', attente: '2 à 3 semaines avant de peindre', img: 'etape-enduit.jpg',
      intro: 'Dehors : Aatik Derbigum Blanc cassé en 2 passes, finition écrasée irrégulière. Dedans : enduit ciment + peinture.',
      actions: [
        'Brosser, mouiller la veille et le matin.',
        'Bande de treillis en fibre de verre (20 cm) sur toutes les jonctions brique / béton.',
        '1re passe de ~8 mm sans chercher la perfection, 2e passe humide sur humide, finition écrasée, angles arrondis à la main.',
        'Travailler à l\'ombre entre +5 et +35 °C, brumiser 2 à 3 jours.',
        'Dedans : gobetis, corps d\'enduit de 1,5 cm taloché irrégulier, puis blanc cassé mat après 2 à 3 semaines.'
      ],
      controle: 'Pas de fissure aux jonctions poteaux / briques après une semaine.',
      attention: ['Pas de chaux naturelle : c\'est l\'Aatik qui a été choisi.'],
      mats: ['aatik', 'treillisfv', 'peinture'] },
    { n: 13, titre: 'Installer le solaire et les LED', duree: '1 jour', img: 'solaire.jpg',
      intro: 'Du 12 V, sans danger pour un enfant. Le panneau est sur le toit de la maison, au soleil toute l\'année.',
      actions: [
        'Panneau de 100 W sur le toit de la maison, plein sud, incliné de 30 à 35°.',
        'Câble solaire de 6 mm² (~15 m) dans une gaine enterrée jusqu\'à la gaine de la dalle.',
        'Régulateur et batterie LiFePO4 12 V dans le coffre du lit, aéré, avec un fusible à la batterie.',
        'Ruban LED blanc chaud le long de la faîtière, liseuse au-dessus du lit, lanterne, interrupteur près de la porte, prise USB.'
      ],
      controle: 'Fusibles en place au panneau et à la batterie, la batterie est loin du feu.',
      attention: [], mats: ['panneau', 'regulateur', 'batterie', 'cable', 'led'] },
    { n: 14, titre: 'Aménager', duree: '3 jours', img: 'interieur.jpg',
      intro: 'Le coin nuit à l\'est, le feu à l\'ouest, la table basse mobile entre les deux.',
      actions: [
        'Banc-lit maçonné 1,80 × 0,70 × 0,45 le long du mur est, avec trappe en bois pour le coffre.',
        'Peindre ou cirer le sol couleur terre.',
        'Étagères sur le mur nord (pas à côté du feu), table basse, mergoum, coussins, lanternes.',
        'Détecteur de CO, détecteur de fumée, extincteur près de la porte, et les règles affichées.'
      ],
      controle: 'Rien d\'inflammable à moins de 1 m du foyer.',
      attention: [], mats: ['matelas', 'co', 'fumee', 'extincteur'] },
    { n: 15, titre: 'Allumer les premiers feux', duree: '5 à 7 soirées', img: 'detail-cheminee-interieur.jpg',
      intro: 'On sèche la maçonnerie doucement, et on vérifie le tirage.',
      actions: [
        'Attendre au moins 3 semaines après la fin de la cheminée.',
        'Petits feux de papier et de brindilles, un peu plus forts chaque jour, pendant 5 à 7 jours.',
        'Test du tirage : la fumée d\'une feuille enflammée doit être aspirée vers le fond et le haut.',
        'Si ça enfume : plaque d\'air grande ouverte, canal et grillage dégagés, puis réduire l\'ouverture de 5 à 10 cm, puis porte vitrée fermée. On ne rehausse jamais la souche.',
        'Tester le détecteur de CO.'
      ],
      controle: 'La fumée part entièrement dans le conduit, porte ouverte, par vent calme.',
      attention: [], mats: [] },
    { n: 16, titre: 'Première nuit de Rayen', duree: '1 soirée', img: 'soir-exterieur.jpg',
      intro: 'Un feu pour la soirée, puis on dort au chaud sous la laine, jamais avec des braises.',
      actions: [
        'Un feu pour la soirée, avec toi.',
        'Avant de dormir : braises et cendres dans le seau en métal à couvercle, dehors. Plaque d\'air fermée.',
        'Tester le détecteur de CO avant chaque nuit.'
      ],
      controle: 'Foyer vide et froid avant d\'éteindre la lumière.',
      attention: [], mats: [] }
  ];

  /* ---------- Matériaux (liste complète, quantités ~10 % de marge) ---------- */
  const materiaux = [
    { cat: 'Gros œuvre', items: [
      { id: 'b12', a: 'Brique de 12 (30 × 20 × 15)', q: '~335', p: '~270 DT', r: 'Murs, pignons, soubassement. Somacod 71 769 666', e: [5, 7] },
      { id: 'ciment', a: 'Ciment gris, sacs de 50 kg', q: '~31 sacs', p: '~440 DT', r: '~14,25 DT le sac. À acheter au fur et à mesure', e: [2, 3, 4, 5, 6] },
      { id: 'sable', a: 'Sable', q: '~2,5 m³', p: 'à chiffrer', r: 'Prix en forte hausse en 2026', e: [2, 5] },
      { id: 'gravier', a: 'Gravier concassé 5/15 ou 15/25', q: '~2,5 m³', p: 'à chiffrer', r: '', e: [2, 3] },
      { id: 'cailloux', a: 'Cailloux pour le hérisson', q: '~1 m³', p: 'à chiffrer', r: 'Ou de la récupération', e: [4] },
      { id: 'polyane', a: 'Film polyane épais', q: '4 × 3 m', p: '', r: 'Contre l\'humidité du sol', e: [4] },
      { id: 'polystyrene', a: 'Polystyrène 2 cm', q: '2 plaques', p: '', r: 'Joint contre le mur du jardin', e: [6] },
      { id: 'gaine', a: 'Gaine électrique Ø 25', q: '3 m', p: '', r: 'Passage du câble solaire dans la dalle', e: [4] },
      { id: 'linteau', a: 'Linteau de fenêtre (préfa ou 2 HA8 + mortier)', q: '1 × 0,90 m', p: '', r: '', e: [5] }
    ]},
    { cat: 'Fer', note: 'Tu en as déjà : compare avec ton stock.', items: [
      { id: 'ha10', a: 'HA10, barres de 12 m', q: '~13 barres', p: '', r: 'Semelles, poteaux, chaînage, semelle et linteau de la cheminée (≈ 145 m)', e: [3, 5, 6] },
      { id: 'ha8', a: 'HA8, barres de 12 m', q: '2 barres', p: '', r: 'Rampants des pignons, linteau de la fenêtre', e: [7] },
      { id: 'ha6', a: 'HA6, barres de 12 m', q: '~9 barres', p: '', r: 'Cadres et épingles (≈ 100 m)', e: [3, 5, 6] },
      { id: 'treillis', a: 'Treillis soudé', q: '1 panneau', p: '', r: '~2,6 × 1,8 utiles, ou HA6 en quadrillage de 20 cm', e: [4] },
      { id: 'fil', a: 'Fil à ligaturer', q: '2 à 3 kg', p: '', r: '', e: [3] },
      { id: 'cales', a: 'Cales béton', q: '~50', p: '', r: 'Le fer ne touche ni la terre ni le coffrage', e: [3] },
      { id: 'tiges', a: 'Tiges filetées M12 + écrous', q: '10 × 30 cm', p: '', r: 'Fixation des sablières', e: [6] }
    ]},
    { cat: 'Cheminée en applique', items: [
      { id: 'refractaire', a: 'Briques réfractaires 22 × 11 × 5,5', q: '~55', p: '', r: 'Sole et parois du foyer', e: [8] },
      { id: 'mortref', a: 'Mortier réfractaire', q: '1 seau de 10 à 25 kg', p: '', r: 'Joints fins', e: [8] },
      { id: 'avaloir', a: 'Avaloir préfabriqué', q: '1', p: '', r: 'Facilite beaucoup le tirage', e: [8] },
      { id: 'conduit', a: 'Boisseaux 20 × 20 ou tubage inox Ø 200', q: '~1 m', p: '', r: 'De ~1,40 m à ~2,45 m', e: [8] },
      { id: 'b8', a: 'Brique 8 trous (B8)', q: '~125', p: '~100 DT avec les petites', r: '~90 caisson (à plat) + ~35 souche (en cloison)', e: [4, 8] },
      { id: 'petitesb', a: 'Petite brique 6 trous', q: '~30', p: '', r: 'Pyramide au-dessus de l\'avaloir', e: [8] },
      { id: 'pleines', a: 'Briques pleines', q: '~35', p: '', r: 'Sole et bords du canal d\'air', e: [8] },
      { id: 'cornière', a: 'Cornière L 50 × 5', q: '~2 m', p: '', r: 'Tour de l\'ouverture, cadre de la porte vitrée', e: [8] },
      { id: 'portevitree', a: 'Porte vitrée en fonte 50 × 40', q: '1', p: '', r: 'Conseillée dès le départ', e: [8] },
      { id: 'chapeau', a: 'Chapeau aspirateur anti-refoulement inox', q: '1', p: '', r: 'Avec pare-étincelles. Sommet ≤ 2,70 m', e: [8] },
      { id: 'pierres', a: 'Pierres d\'habillage', q: '~2 à 3 m²', p: '', r: 'Du jardin, de récupération ou locales', e: [10] },
      { id: 'manteau', a: 'Poutre de manteau (vieux bois, palmier)', q: '1 × 1,0 m', p: '', r: '≥ 30 cm au-dessus de l\'ouverture', e: [10] },
      { id: 'grillage', a: 'Grillage de prise d\'air + plaque coulissante 3 mm', q: '1 + 1', p: '', r: 'Chez le ferronnier', e: [11] },
      { id: 'tole', a: 'Tôle galvanisée de protection', q: '~1 × 1 m', p: '', r: 'Autour de la souche', e: [9] },
      { id: 'laine', a: 'Laine de roche', q: '1 petit rouleau', p: '', r: 'Dilatation du foyer, jour avec le débord', e: [8, 9] },
      { id: 'solin', a: 'Solin alu', q: '1', p: '', r: 'Souche / débord du toit', e: [9] },
      { id: 'parefeu', a: 'Pare-feu, crémaillère, grille, trépied', q: '1 de chaque', p: '', r: 'Chez le ferronnier', e: [14] }
    ]},
    { cat: 'Toit (menuisier)', items: [
      { id: 'charpente', a: 'Sablières, faîtière, ~12 chevrons', q: '1 lot', p: '', r: 'Bois traité anti-termites', e: [9] },
      { id: 'osb', a: 'OSB 3, 18 mm', q: '~10 m²', p: '', r: '4 panneaux de 2,50 × 1,25', e: [9] },
      { id: 'membrane', a: 'Membrane bitumineuse autoprotégée ALU', q: '~11 m²', p: '', r: 'Auto-adhésive : pas de chalumeau sur l\'OSB', e: [9] },
      { id: 'bandealu', a: 'Bande alu adhésive', q: '1 rouleau', p: '', r: 'Relevé, couvre-joint, solin', e: [9] },
      { id: 'rive', a: 'Planches de rive', q: '~10 m', p: '', r: '', e: [9] },
      { id: 'isolant', a: 'Isolant', q: '~7 m²', p: '', r: 'Polystyrène ou laine de roche', e: [9] },
      { id: 'canisse', a: 'Canisse ou jrid (plafond)', q: '~7 m²', p: '', r: '', e: [9] }
    ]},
    { cat: 'Menuiserie (menuisier)', items: [
      { id: 'porte', a: 'Porte en planches 80 × 175 + dormant', q: '1', p: '', r: 'Vers l\'extérieur, pentures forgées', e: [11] },
      { id: 'fenetre', a: 'Fenêtre 46 × 30 + volet', q: '1', p: '', r: '', e: [11] },
      { id: 'table', a: 'Table basse ~80 × 50, h 35-40', q: '1', p: '', r: 'Zone en carreaux pour le chaud', e: [14] },
      { id: 'plateau', a: 'Plateau du lit à lattes 1,80 × 0,70 + trappe', q: '1', p: '', r: 'Le matelas respire', e: [14] },
      { id: 'etageres', a: 'Étagères en planches brutes', q: '3 × 0,80 m', p: '', r: '', e: [14] }
    ]},
    { cat: 'Finitions', items: [
      { id: 'aatik', a: 'Aatik Derbigum Blanc cassé 25 kg', q: '13 sacs', p: '~390 DT', r: '30 DT le sac. Demander à Espace 2F', e: [12] },
      { id: 'treillisfv', a: 'Treillis fibre de verre (bande 20 cm)', q: '1 rouleau 30-50 m', p: '', r: '', e: [12] },
      { id: 'peinture', a: 'Peinture intérieure blanc cassé mat', q: '5 L', p: '', r: '', e: [12] },
      { id: 'peintsol', a: 'Peinture sol ou cire', q: '2 L', p: '', r: 'Couleur terre', e: [14] },
      { id: 'grilles', a: 'Grilles d\'aération 10 × 20 + moustiquaire', q: '2', p: '', r: 'Jamais bouchées', e: [11] },
      { id: 'huile', a: 'Huile de lin ou lasure', q: '1 L', p: '', r: 'Porte, table, bois', e: [11] }
    ]},
    { cat: 'Solaire et éclairage', items: [
      { id: 'panneau', a: 'Panneau 12 V 100 W + supports', q: '1', p: '', r: 'Sur le toit de la maison', e: [13] },
      { id: 'regulateur', a: 'Régulateur 10 A (MPPT de préférence)', q: '1', p: '', r: '', e: [13] },
      { id: 'batterie', a: 'Batterie LiFePO4 12 V 30 Ah', q: '1', p: '', r: 'Dans le coffre du lit', e: [13] },
      { id: 'cable', a: 'Câble solaire PV 6 mm² + gaine', q: '~15 m', p: '', r: 'À ajuster à la vraie distance', e: [13] },
      { id: 'fusibles', a: 'Fusibles et porte-fusibles', q: '2', p: '', r: 'Batterie + panneau', e: [13] },
      { id: 'led', a: 'Ruban LED 12 V blanc chaud 2700 K + liseuse', q: '5 m + 1', p: '', r: '', e: [13] },
      { id: 'inter', a: 'Interrupteur, prise USB 12 V, câble 1,5 mm²', q: '1, 1, 15 m', p: '', r: '', e: [13] },
      { id: 'lanterne', a: 'Lanterne LED style ancien', q: '1 ou 2', p: '', r: '', e: [14] }
    ]},
    { cat: 'Sécurité', note: 'Non négociable.', items: [
      { id: 'co', a: 'Détecteur de monoxyde de carbone (CO)', q: '1', p: '', r: 'À hauteur de la tête du lit', e: [14] },
      { id: 'fumee', a: 'Détecteur de fumée', q: '1', p: '', r: 'Au plafond, au milieu', e: [14] },
      { id: 'extincteur', a: 'Extincteur poudre ABC 2 kg', q: '1', p: '', r: 'Près de la porte', e: [14] },
      { id: 'couvfeu', a: 'Couverture anti-feu', q: '1', p: '', r: '', e: [14] },
      { id: 'seau', a: 'Seau à cendres en métal + pelle, seau de sable', q: '1 + 1', p: '', r: '', e: [14] }
    ]},
    { cat: 'Couchage', items: [
      { id: 'matelas', a: 'Matelas mousse sur mesure 180 × 70 × 12', q: '1', p: '', r: '', e: [14] },
      { id: 'literie', a: 'Couvertures en laine, oreiller, moustiquaire', q: '', p: '', r: '', e: [14] },
      { id: 'mergoum', a: 'Mergoum ou kilim, coussins de sol', q: '', p: '', r: 'À plus de 1 m du feu', e: [14] }
    ]}
  ];

  /* ---------- Budget : seuls les prix connus sont chiffrés ---------- */
  const budgetConnu = [
    { id: 'b12', nom: 'Briques de 12', montant: 270, detail: '~335 × 0,8 DT · Medina Construction 2026' },
    { id: 'b8', nom: 'B8 et petites briques', montant: 100, detail: 'Caisson et souche · estimation' },
    { id: 'ciment', nom: 'Ciment gris', montant: 440, detail: '~31 sacs × 14,25 DT' },
    { id: 'aatik', nom: 'Aatik Blanc cassé', montant: 390, detail: '13 sacs × 30 DT' }
  ];
  const budgetAChiffrer = [
    { id: 'sable', nom: 'Sable, gravier, cailloux', detail: '~2,5 m³ + ~2,5 m³ + ~1 m³' },
    { id: 'fer', nom: 'Fer manquant', detail: 'Seulement ce qui manque par rapport à ton stock' },
    { id: 'chem', nom: 'Cheminée', detail: 'Réfractaires, mortier, avaloir, boisseaux, chapeau, porte vitrée, tôle, ferronnerie' },
    { id: 'pierre', nom: 'Pierres d\'habillage', detail: 'Ou récupération (0 DT)' },
    { id: 'toit', nom: 'Menuisier : toit', detail: 'Charpente, OSB, membrane alu, isolant, canisse' },
    { id: 'menu', nom: 'Menuisier : porte, fenêtre, table, lit', detail: 'Porte 80 × 175, fenêtre 46 × 30, table basse, plateau' },
    { id: 'sol', nom: 'Solaire', detail: 'Panneau 100 W, régulateur, LiFePO4 30 Ah, câble 6 mm², LED' },
    { id: 'secu', nom: 'Sécurité', detail: 'Détecteurs CO et fumée, extincteur, couverture anti-feu' },
    { id: 'fin', nom: 'Finitions', detail: 'Treillis, peintures, grilles, huile de lin' },
    { id: 'couch', nom: 'Matelas et literie', detail: 'Matelas sur mesure 180 × 70' },
    { id: 'outil', nom: 'Bétonnière et petits outils', detail: 'Location ou emprunt' }
  ];

  const dosages = [
    { usage: 'Béton armé (semelles, poteaux, chaînage)', ciment: '7 sacs', sable: '400 L', gravier: '800 L', eau: '~175 L' },
    { usage: 'Dalle', ciment: '6 sacs', sable: '400 L', gravier: '800 L', eau: '~160 L' },
    { usage: 'Béton de propreté', ciment: '3 sacs', sable: '400 L', gravier: '800 L', eau: '' },
    { usage: 'Mortier de pose des briques', ciment: '6 sacs', sable: '1 000 L', gravier: '', eau: 'selon consistance' },
    { usage: 'Enduit intérieur', ciment: '7 à 8 sacs', sable: '1 000 L', gravier: '', eau: '' }
  ];

  const regles = [
    'Le feu s\'allume avec un adulte, et il est surveillé tout le temps.',
    'Bois sec seulement. Jamais de charbon, de kanoun ni d\'essence.',
    'On ne dort jamais avec un feu ou des braises : tout part dans le seau en métal, dehors.',
    'Rien d\'inflammable à moins de 1 m du foyer.',
    'Le pare-feu est devant le foyer dès qu\'on ne cuisine pas.',
    'Mal de tête, nausée ou détecteur qui sonne : on sort tout de suite et on prévient.',
    'Une lampe de poche reste toujours au même endroit.'
  ];

  return { layers, steps, materiaux, budgetConnu, budgetAChiffrer, dosages, regles };
})();
