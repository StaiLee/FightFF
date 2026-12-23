<div align="center">

<img src="assets/banner.svg" alt="FightFF — versus fighting en pixel art, le Roi contre le Sorcier" width="100%"/>

<p><em>Le Roi contre le Sorcier : un prototype de versus fighting 2D en pixel art, deux joueurs sur le même clavier.</em></p>

<p>
  <img src="https://img.shields.io/badge/JavaScript-ES6%2B-A855F7?style=flat-square&logo=javascript&logoColor=white&labelColor=0D0D12" alt="JavaScript ES6+"/>
  <img src="https://img.shields.io/badge/Node.js-serveur-A855F7?style=flat-square&logo=nodedotjs&logoColor=white&labelColor=0D0D12" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Express-4.18-A855F7?style=flat-square&logo=express&logoColor=white&labelColor=0D0D12" alt="Express 4.18"/>
  <img src="https://img.shields.io/badge/Socket.IO-4.6-A855F7?style=flat-square&logo=socketdotio&logoColor=white&labelColor=0D0D12" alt="Socket.IO 4.6"/>
  <img src="https://img.shields.io/badge/Canvas-2D-A855F7?style=flat-square&labelColor=0D0D12" alt="Canvas 2D"/>
  <img src="https://img.shields.io/badge/versus-local_1v1-0D0D12?style=flat-square&logoColor=A855F7" alt="Versus local 1v1"/>
</p>

**Arena 1440 × 480 · 60 fps via `requestAnimationFrame` · 100 PV · 30 s par round · HTTP sur le port `1706`**

[Présentation](#sec-vision) · [Gameplay & contrôles](#sec-gameplay) · [Architecture](#sec-arch) · [Installation & lancement](#sec-run) · [Configuration](#sec-config) · [Arène & licences](#sec-assets) · [Limites connues](#sec-limits)

</div>

<a id="sec-vision"></a>
## ⚔️ Présentation

**FightFF** (`FFF` à l'écran) est un prototype de **jeu de combat 2D en vue de côté** développé en JavaScript navigateur pur sur un `<canvas>` 2D, accompagné d'un petit serveur **Express 4** qui sert les fichiers statiques et monte **Socket.IO 4**.

Deux combattants issus de packs de sprites médiévaux s'affrontent dans une arène forestière :

- **Joueur 1 — King** (`public/assets/King/`) : épée et couronne, couleurs de barre de vie bleues (`rgb(22, 72, 167)`).
- **Joueur 2 — Wizzard** (`public/assets/Wizzard/`) : sorcier au bâton (`Attack1.png` à 8 frames), barre de vie violette (`#663399`).

Ce qui le caractérise aujourd'hui, lu directement dans le code :

- **Versus 100 % local sur un seul clavier** — aucun réseau de jeu : le serveur Socket.IO se contente de journaliser l'identifiant de chaque socket qui se connecte, et la page HTML ne crée même pas de connexion `io()` active.
- **Moteur maison compact et lisible** — environ 600 lignes de HTML/CSS/JS réparties sur 5 fichiers logiques (`classes.js`, `utils.js`, `game.js`, `index.js`, `src/index.js`), sans framework front, sans bundler et sans étape de build.
- **Sprite-sheets animés par découpage de planches** — classes `Sprite` et `Fighter` (héritage ES6) qui découpent chaque planche horizontale en `framesMax` images et changent de planche selon l'état (`idle`, `run`, `jump`, `fall`, `attack`).

<a id="sec-gameplay"></a>
## 🕹️ Gameplay & contrôles

### Contrôles (clavier AZERTY pour le Joueur 1)

| Action | Joueur 1 — **King** | Joueur 2 — **Wizzard** |
|:---|:---|:---|
| Déplacement gauche | `Q` (`velocity.x = -3`) | `Flèche gauche` (`velocity.x = -3`) |
| Déplacement droite | `D` (`velocity.x = 3`) | `Flèche droite` (`velocity.x = 3`) |
| Saut | `Z` (`velocity.y = -8`) | `Flèche haut` (`velocity.y = -8`) |
| Attaque | `Espace` | `Flèche bas` |

> Le code compare directement `event.key` aux caractères minuscules `'q'`, `'d'`, `'z'` et `' '` : la disposition prévue est donc **AZERTY** pour le Joueur 1 (sur un clavier QWERTY, les touches physiques correspondantes seront `A`, `Q`, `W`).

### Règles et constantes du round

| Paramètre | Valeur dans le code | Emplacement |
|:---|:---|:---|
| Points de vie initiaux | `100` pour chaque combattant | `Fighter` (`classes.js`) |
| Dégâts par impact | `10` PV (`health -= 10`), un seul impact par coup | `game.js` (`isAttacking` remis à `false` au hit) |
| Durée de la fenêtre d'attaque | `100 ms` (`setTimeout` dans `Fighter.attack()`) | `classes.js` |
| Boîte de corps / boîte d'attaque | `50 × 150` px / `100 × 50` px, collision AABB (`rectangularCollision`) | `classes.js`, `utils.js` |
| Physique | `gravity = 0.2` par frame, sol logique à `position.y = 280` (seuil `canvas.height - 50`) | `game.js`, `classes.js` |
| Compte à rebours | `let timer = 30` décrémenté toutes les `1000 ms` (`setTimeout`) | `utils.js` |
| Condition de fin | `health <= 0` d'un combattant **ou** `timer === 0` | `game.js` (`animate()`), `utils.js` |
| Verdict affiché | `PLAYER 1 WINS`, `PLAYER 2 WINS` ou `DRAW` (égalité de PV, y compris double KO à `0`) dans `#displayText` | `determineWinner` (`utils.js`) |

Chaque frame de `animate()` redessine le fond (`Forest/Preview/bg1.png`), met à jour les deux `Fighter` (dessin + avancement des frames + gravité + position), applique le déplacement si la touche est pressée, choisit le sprite courant et met à jour la largeur en `%` des barres de vie dans le DOM.

<a id="sec-arch"></a>
## 🗺️ Architecture & pipeline

<div align="center"><img src="assets/pipeline.svg" alt="Pipeline FightFF : Express :1706, clavier des 2 joueurs, boucle animate Canvas, collisions AABB, HUD et verdict" width="100%"/></div>

### Les vrais modules et leur rôle

| Fichier | Rôle réel dans le projet |
|:---|:---|
| `src/index.js` | Point d'entrée serveur Node.js : `express()`, `createServer(app)`, `new Server(httpServer)` (Socket.IO), deux middlewares `express.static("assets")` et `express.static("public")`, log de `socket.id` sur `"connect"`, écoute HTTP sur le port `1706`. |
| `public/index.html` | Squelette de page : titre `FFF`, barres de vie `#playerHealth` / `#enemyHealth`, boîtier `#timer`, overlay `#displayText`, `<canvas>`, chargement de `socket.io.js` puis `assets/js/classes.js`, `assets/js/utils.js` et `game.js`. |
| `public/game.js` | Orchestrateur côté client : dimensions du canvas (`1440 × 480`), `gravity`, instanciation de `background` (`Sprite`) et de `player` / `enemy` (`Fighter` + table `sprites`), boucle `animate()` via `requestAnimationFrame`, gestion des états `keys` sur `keydown` / `keyup`, détection d'impact et déclenchement de `determineWinner`. |
| `public/assets/js/classes.js` | `Sprite` (chargement `Image`, découpage de planche, `draw()`, `animateFrame()`, `update()`) et `Fighter extends Sprite` (`attackBox`, `health = 100`, `framesHold = 30`, gravité et sol dans `update()`, fenêtre d'attaque de 100 ms, `switchSprite(sprite)` avec protection de la fin de l'animation d'attaque). |
| `public/assets/js/utils.js` | Fonctions pures ou DOM de fin de jeu : `rectangularCollision({rectangle1, rectangle2})` (test AABB de `attackBox` contre la boîte de corps adverse), `determineWinner({player, enemy, timerID})` et `decreaseTimer()` (`let timer = 30` global). |
| `public/index.js` | Petit script de connexion `io('ws://localhost:1706')` qui log `'connected'`. **Non chargé** par `public/index.html` dans l'état actuel du code. |

### Chargement des sprites

`Fighter` précharge une `Image` par état dans son constructeur (`sprites.idle.image`, `sprites.run.image`, etc.) et `switchSprite()` bascule `this.image` et `this.framesMax` sans interrompre une animation `attack` avant sa dernière frame. `Fighter` utilise `framesHold = 30` (une frame de sprite toutes les 30 frames de boucle), contre `5` pour le `Sprite` de décor.

<a id="sec-run"></a>
## 🚀 Installation & lancement

### Prérequis

- **Node.js** et **npm** (le `package.json` ne fixe pas de version minimale de `engines` ; `express ^4.18.2`, `socket.io ^4.6.1` et `nodemon ^2.0.22` sont les dépendances déclarées).
- Un **navigateur de bureau récent** avec un écran large (le canvas fait `1440` px de large avec une marge CSS fixe de `200px` à gauche — dézoomez à `67 %`–`80 %` si votre écran est plus étroit).

### Installation et démarrage

Depuis la **racine du dépôt** (important : les chemins `express.static("public")` sont relatifs au répertoire courant du processus Node) :

```bash
npm install          # ou : npm ci   (package-lock.json est présent)
npm run dev          # lance : nodemon src/index.js
```

Ouvrir ensuite dans le navigateur :

```text
http://localhost:1706
```

`npm run dev` est le **seul script npm** défini dans `package.json` (rechargement automatique du serveur via `nodemon`, uniquement côté serveur — rechargez la page manuellement après modification des fichiers de `public/`). Il n'y a ni script `start` séparé, ni script `test`, ni build de production.

### Partie à deux

Ouvrez la page sur le poste qui fait tourner le serveur, choisissez-vous côte King (`ZQSD` + `Espace`) ou côte Wizzard (flèches) et jouez sur le même clavier. Pour relancer un round après le verdict, **rechargez la page** (`F5`) : le code remet alors `timer`, `health` et les positions à zéro de partie.

<a id="sec-config"></a>
## ⚙️ Configuration & paramètres

Aucune variable d'environnement (`process.env`) n'est lue par le code de FightFF : tout se règle directement dans les constantes du code source.

| Paramètre | Valeur actuelle | Fichier à modifier pour l'ajuster |
|:---|:---|:---|
| Port d'écoute HTTP (et Socket.IO) | `1706` (en dur dans `httpServer.listen(1706)`) | `src/index.js` |
| URL du script client Socket.IO | `http://localhost:1706/socket.io/socket.io.js` (en dur) | `public/index.html` |
| URL de connexion Socket.IO du script non chargé | `'ws://localhost:1706'` | `public/index.js` |
| Gravité | `0.2` | `public/game.js` |
| Vitesse horizontale / impulsion de saut | `±3` px/frame · `-8` | `public/game.js` |
| Dégâts par attaque | `10` | `public/game.js` |
| Durée du round (`timer`) | `30` secondes (`10` est écrit en dur dans le HTML avant le premier tick JS) | `public/assets/js/utils.js` |
| Positions initiales & offsets de dessin | J1 `{x: 0, y: 0}` / offset `{x: 100, y: 100}` · J2 `{x: 400, y: 100}` / offset `{x: -450, y: 250}` · `scale: 2.5` | `public/game.js` |

> Pour jouer depuis un autre appareil du réseau local en simple affichage, l'URL `<script src="http://localhost:1706/socket.io/socket.io.js">` codée en dur pointerait vers la machine du client plutôt que vers le serveur — cela n'empêche toutefois pas `classes.js`, `utils.js` et `game.js` (chargés en chemins relatifs) de fonctionner, car le jeu ne dépend pas de Socket.IO.

<a id="sec-assets"></a>
## 🌲 Arène & packs graphiques

Le décor de fond utilisé par `game.js` est la planche `bg1.png` du pack Forest (1440 × 480 px, exactement la taille du canvas) :

<div align="center"><img src="public/assets/Forest/Preview/bg1.png" alt="Fond de l'arène Forest utilisé par FightFF" width="100%"/></div>

Les sprites inutilisés des packs (animations `Death`, `Take Hit`, attaques alternatives `Attack1`/`Attack3` du King, etc.) sont présents dans le dépôt mais ne sont pas encore branchés dans `Fighter.sprites`.

| Dossier dans `public/assets/` | Pack & auteur | Licence lue dans le fichier joint |
|:---|:---|:---|
| `King/` | **Medieval King Pack 2** — sprite-sheets du Roi (1280 × 111 en idle/run, 111 px de haut) | `License.txt` : **CC-0** (domaine public, usage commercial et non commercial autorisés) |
| `Wizzard/` | **Evil Wizard 2 Asset Pack** — sprite-sheets du Sorcier (2000 × 250 en idle/run) | `License.txt` : **CC-0** (domaine public, usage commercial et non commercial autorisés) |
| `Forest/` | **Free Pixel Art Forest** — décor de l'arène — **Eder Muniz** | `license.txt` : usage personnel et commercial et modifications autorisés, **crédit requis** pour les assets gratuits, **redistribution des fichiers comme asset interdite** (même modifiés) |
| `Hill/` | **Free Pixel Art Hill** — pack de décor alternatif non branché en jeu — **Eder Muniz** | `Lisense.txt` : usage et modification autorisés, **redistribution des fichiers interdite** |

<a id="sec-tree"></a>
## 🗂️ Arborescence du projet

```
.
├── package.json                         # name "fightff", script "dev": "nodemon src/index.js", deps express/socket.io/nodemon
├── package-lock.json                    # lockfile npm
├── README.md
├── assets/                              # SVG animés du README (non liés au jeu)
│   ├── banner.svg
│   └── pipeline.svg
├── src/
│   └── index.js                         # serveur Express + HTTP :1706 + Socket.IO (log des connexions)
└── public/                              # racine statique servie par Express
    ├── index.html                       # HUD (barres de vie, timer, displayText) + canvas + balises <script>
    ├── game.js                          # boucle animate(), combattants, entrées clavier, collisions
    ├── index.js                         # connexion Socket.IO de test — NON chargée par index.html
    └── assets/
        ├── js/
        │   ├── classes.js               # classes Sprite et Fighter
        │   └── utils.js                 # rectangularCollision, decreaseTimer, determineWinner
        ├── King/
        │   ├── Sprites/                 # Idle, Run, Jump, Fall, Attack, Attack1, Attack3, Take Hit, Death (.png)
        │   └── License.txt              # CC-0
        ├── Wizzard/
        │   ├── Sprites/                 # Idle, Run, Jump, Fall, Attack, Attack1, Take hit, Death (.png)
        │   └── License.txt              # CC-0
        ├── Forest/                      # pack décor Forest (PNG/, Preview/, PSD/, license.txt, readme.txt)
        └── Hill/                        # pack décor Hill (PNG/, PREVIEWS/, PSD/, Lisense.txt, readme.txt)
```

Le dossier `node_modules/` est également versionné dans le dépôt Git actuel ; un `npm ci` permet de le régénérer proprement depuis le lockfile.

<a id="sec-limits"></a>
## ⚠️ Limites connues du prototype & licence

Ce dépôt est un **prototype de gameplay en construction** (l'ancien `README.md` était vide). Les points suivants sont des constats factuels issus de la lecture du code, utiles avant de le faire évoluer :

- **Casse des fichiers `Idle.png` sur Linux** — `game.js` référence `./assets/King/Sprites/idle.png` et `./assets/Wizzard/Sprites/idle.png` (en minuscules), alors que les fichiers sur le disque s'appellent `Idle.png` (majuscule). Sur un système de fichiers sensible à la casse (ext4 Linux), ces deux images renvoient un `404` ; les autres états (`Run.png`, `Jump.png`, `Fall.png`, `Attack.png` / `Attack1.png`) correspondent à la casse réelle.
- **Socket.IO monté mais sans netcode** — le serveur ne fait que logger `socket.id` ; la page charge le client `socket.io.js` mais n'inclut pas `public/index.js` ; aucun événement `emit` de position, de coup ou d'état n'existe dans le code du jeu.
- **Hitbox d'attaque décalée par l'offset de rendu** — `Fighter` initialise `attackBox.offset` avec l'`offset` passé au constructeur (`{x: 100, y: 100}` pour King, `{x: -450, y: 250}` pour Wizzard) et calcule `attackBox.position.x = this.position.x + this.attackBox.offset.x`. L'attaque de Wizzard est donc évaluée 450 px à gauche de `position.x`, et `attackBox.position.y` écrase à chaque frame l'offset vertical avec `this.position.y`.
- **Calibrage visuel brut** — `scale = 2.5` avec des planches de hauteurs différentes (`111` px pour King, `250` px pour Wizzard) et des offsets différents donnent deux personnages de tailles et hauteurs de pieds inégales à l'écran ; `framesHold = 30` ralentit fortement les animations par rapport aux 30 secondes du timer.
- **Après la victoire** — `determineWinner` arrête le chrono et affiche le bandeau texte, mais `animate()` continue de tourner : les personnages restent déplaçables et les PV peuvent continuer de baisser derrière l'overlay (sans bouton « Rejouer » intégré).
- **Licence du code** — `package.json` déclare `"license": "MIT"`, mais **aucun fichier `LICENSE` n'est présent à la racine** du dépôt. Par ailleurs, la présence des fichiers bruts des packs **Forest** et **Hill** dans le dépôt public mérite attention au regard de leurs licences Eder Muniz qui interdisent la redistribution des fichiers d'assets.

<div align="center">
<br/>

**StaiLee** — créateur de projets et mythologies autonomes<br/>
<sub>FightFF · prototype versus fighting 2D Canvas · King vs Wizzard · port <code>:1706</code></sub>

</div>
