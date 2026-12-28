// Devine la pièce d'après la forme de la référence constructeur.
// Beaucoup de marques rangent leurs pièces par numéro de famille ; ce n'est pas un catalogue complet.
const table = t => t.trim().split('\n').flatMap(l => { const [nom, codes] = l.split('|'); return codes.split(' ').map(c => [c, nom]); });
// Le code le plus long gagne.
const cherche = (t, s) => t.filter(([c]) => s.startsWith(c)).sort((a, b) => b[0].length - a[0].length)[0]?.[1];

const BOSCH = table(`
Alternateur|0120 0121 0122 0123 0124 0125
Démarreur|0001
Bobine d'allumage|0221
Bougie d'allumage|0241 0242
Bougie de préchauffage|0250
Sonde lambda|0258
Calculateur moteur|0261 028101
Capteur|0281002 0281006 0232 0261210 0261230 0261231
Débitmètre d'air|0280217 0280218
Injecteur|028015 0445110 0445115 0445116 0445117 0445120 0414720
Pompe haute pression|0445010 0445020
Rampe d'injection|0445214 0445224
Boîtier papillon|028075
Pompe à carburant|0580
Bloc ABS|0265
Moteur d'essuie-glace|0390`);
const VAG = table(`
Volant moteur|105266
Culasse|103351
Joint de culasse|103383
Arbre à cames|109101
Courroie de distribution|109119
Galet tendeur|109243
Pompe à huile|115105
Filtre à huile|115561 115562 115466
Radiateur|121251 121253
Pompe à eau|121011
Thermostat|121111
Vase d'expansion|121407
Ventilateur de radiateur|121203 121205 121207
Filtre à carburant|127400 127401 127434
Boîtier papillon|128063 133062
Boîtier de filtre à air|129607
Filtre à air|129620
Collecteur d'admission|129711 133201
Injecteur|130277 906031 906036
Pompe à injection|130755 130107
Vanne EGR|131501
Embrayage|141015 141025 141032
Pompe de direction assistée|145153 145154 145155 145157 422154 422155
Intercooler|145803 145805
Pompe à carburant|919050 919051 919087
Turbo|145701 145702 145703 145721 253010 253014 253016 253019 253056
Compresseur de climatisation|260803 260805 260859 820803 820805 820859
Condenseur de climatisation|820411 260401 260403
Ventilateur de chauffage|819015 819021 820015 820021
Boîte de vitesses|300 301
Triangle de suspension|407151 407152
Cardan|407271 407272 407451 407452 407763 407764
Ressort de suspension|411105 511115
Biellette de barre stabilisatrice|411315 411317
Amortisseur|413031 513045 512011 512013
Volant|419091
Crémaillère de direction|423051 423055
Roulement de roue|407621 498621 598611
Maître-cylindre|611019 611021
Servofrein|614105 614106 612105 612107
Bloc ABS|614095 614111 614117 614517 907379
Disque de frein|615301 615601
Étrier de frein|615123 615124 615423 615424
Plaquettes de frein|698151 698451
Jante|601025
Pare-chocs|807217 807221 807417 807421
Aile|821105 821106 821021 821022
Capot|823029 823031
Hayon|827023 827025
Portière|831055 831056 831051 831052
Serrure de porte|837015 837016 839015 839016
Lève-vitre|837461 837462 839461 839462
Calandre|853651 853653 853655
Rétroviseur|857501 857502 857507 857508
Rétroviseur intérieur|857511
Ceinture de sécurité|857705 857706 857805 857806
Airbag|880201 880204
Alternateur|903
Bobine d'allumage|905104 905110 905115 905715
Calculateur moteur|906016 906018 906021 906032 906056 907115 907309 907401
Démarreur|911
Compteur|920
Boîte à fusibles|937125
Phare|941003 941004 941005 941006 941015 941016 941029 941030 941031 941032 941751 941752 941753 941754
Antibrouillard|941699 941700 941701 941702
Feu arrière|945093 945094 945095 945096 945107 945108 945111 945112 945207 945208
Klaxon|951221 951223
Commodo|953502 953503 953513 953521
Moteur d'essuie-glace|955113 955119 955711
Moteur de lève-vitre|959801 959802 959811 959812
Commande de lève-vitre|959855 959857 959858
Autoradio|035186 035192 035195`);
const PSA = table(`
Alternateur|5705
Démarreur|5802
Pompe à eau|1201
Kit de distribution|0831
Filtre à huile|1109
Filtre à air|1444
Filtre à carburant|1906
Disque de frein|4246 4249
Plaquettes de frein|4252 4253 4254
Bobine d'allumage|5970
Bougie de préchauffage|5960
Vanne EGR|1628 1618
Turbo|0375
Injecteur|1980
Pompe de direction assistée|4007
Embrayage|2052
Radiateur|1330
Compresseur de climatisation|6453
Condenseur de climatisation|6455
Amortisseur|5202 5206
Ressort de suspension|5002
Triangle de suspension|3520 3521
Phare|6204 6205 6206
Feu arrière|6350 6351
Rétroviseur|8149
Bloc ABS|4541
Compteur|6103
Boîtier BSI|6580`);
const NISSAN = table(`
Alternateur|23100
Démarreur|23300
Phare avant droit|26010
Phare avant gauche|26060
Feu arrière droit|26550
Feu arrière gauche|26555
Compteur|24810
Disque de frein avant|40206
Disque de frein arrière|43206
Plaquettes de frein avant|41060
Plaquettes de frein arrière|44060
Rétroviseur droit|96301
Rétroviseur gauche|96302
Pompe à eau|21010
Radiateur|21410
Compresseur de climatisation|92600
Turbo|14411
Bloc ABS|47660
Bobine d'allumage|22448
Calculateur moteur|23710
Moteur d'essuie-glace|28800`);
const TOYOTA = table(`
Alternateur|27060
Démarreur|28100
Phare avant droit|81110 81130
Phare avant gauche|81150 81170
Feu arrière droit|81550
Feu arrière gauche|81560
Compteur|83800
Bloc ABS|44050
Compresseur de climatisation|88320
Turbo|17201
Radiateur|16400
Pompe à eau|16100
Injecteur|23670
Calculateur moteur|89661`);
const KIA = table(`
Alternateur|37300
Démarreur|36100
Phare avant gauche|92101
Phare avant droit|92102
Feu arrière gauche|92401
Feu arrière droit|92402
Compteur|94001 94003
Bloc ABS|58910 58920
Compresseur de climatisation|97701
Turbo|28231
Radiateur|25310
Pompe à eau|25100
Injecteur|33800
Bobine d'allumage|27301
Disque de frein avant|51712
Plaquettes de frein avant|58101`);
const FORD = table(`
Alternateur|10300
Démarreur|11000
Phare|13W029 13W030 13005 13006
Compteur|10849
Bloc ABS|2C405 2C346
Compresseur de climatisation|19D629
Turbo|6K682
Injecteur|9F593
Calculateur moteur|12A650
Radiateur|8005
Pompe à eau|8501 8591`);

export const propre = ref => ref.toUpperCase().replace(/[^A-Z0-9]/g, '');
export function devine(ref) {        // [{nom, marque}], le plus probable d'abord
  const c = propre(ref), r = [], ajoute = (nom, marque) => { if (nom && !r.some(x => x.nom === nom)) r.push({ nom, marque }); };
  if (/^0\d{9}$/.test(c)) ajoute(cherche(BOSCH, c), 'Bosch');
  if (/^[0-9][0-9A-Z]{2}\d{6}[A-Z]{0,2}$/.test(c)) ajoute(cherche(VAG, c.slice(3)), 'Volkswagen, Audi, Seat, Skoda');
  if (/^\d{4}[A-Z0-9]{2}$/.test(c)) ajoute(cherche(PSA, c), 'Peugeot, Citroën');
  const f = ref.toUpperCase().trim().split(/[\s-]+/);
  if (f.length === 3 && /^[A-Z0-9]{4}$/.test(f[0])) ajoute(FORD.find(([k]) => k === f[1])?.[1], 'Ford');
  if (/^\d{5}[A-Z0-9]{5}$/.test(c) && !/^0/.test(c)) {
    ajoute(cherche(NISSAN, c), /R$/.test(c) ? 'Renault, Dacia' : 'Renault, Nissan');
    if (!/R$/.test(c)) { ajoute(cherche(TOYOTA, c), 'Toyota'); ajoute(cherche(KIA, c), 'Hyundai, Kia'); }
  }
  return r;
}
