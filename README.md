# Arbre généalogique

Application Vite + React + TypeScript + Tailwind affichant un arbre généalogique à partir de fichiers JSON.

```sh
yarn          # installer les dépendances
yarn dev      # lancer en local (http://localhost:5173)
yarn build    # build de production dans dist/
```

## Utilisation

- **Glisser** pour déplacer l'arbre, **molette** ou boutons `+ / −` pour zoomer, `⤢` pour recadrer.
- **Cliquer** sur une personne ouvre sa fiche (parents, fratrie, unions, enfants).
- Le badge **↗** indique qu'une personne a d'autres proches non affichés : il recentre l'arbre sur elle.
- La recherche en haut à droite recentre l'arbre sur la personne choisie.

## Les données (`src/data/`)

Toutes les données sont dans trois fichiers JSON. Les modifications sont rechargées à chaud.
Les erreurs de cohérence (identifiant inconnu, doublon…) s'affichent dans un bandeau rouge.

### `settings.json`

```json
{ "title": "Famille Martin", "rootId": "p14" }
```

`rootId` : personne au centre de l'arbre à l'ouverture (vous, typiquement).

### `persons.json` — une entrée par personne

```json
{
  "id": "p02",
  "firstName": "Louise",
  "lastName": "Martin",
  "birthName": "Bernard",
  "gender": "female",
  "birth": { "date": "1908-07-21", "place": "Villeurbanne" },
  "death": { "date": "1990-01-15", "place": "Lyon" },
  "occupation": "Couturière",
  "notes": "Texte libre",
  "photo": "/photos/p02.jpg"
}
```

- `id` : identifiant unique, libre (`p01`, `louise-bernard`…).
- `gender` : `"male"` ou `"female"` (obligatoire, utilisé par la mise en page).
- Dates : `"AAAA"`, `"AAAA-MM"` ou `"AAAA-MM-JJ"`.
- `death` : `null` pour une personne vivante.
- `birthName`, `occupation`, `notes`, `photo` : facultatifs. Les photos se placent dans `public/photos/`.

### `families.json` — une entrée par couple

```json
{
  "id": "f05",
  "partners": ["p09", "p12"],
  "status": "divorced",
  "marriage": { "date": "1986-07-12", "place": "Lyon" },
  "children": ["p14", "p15"]
}
```

- `partners` : 1 ou 2 identifiants (1 seul si l'autre parent est inconnu).
- `status` : `"married"`, `"divorced"` ou `"partners"`.
- `children` : enfants du couple. Une personne ne peut être enfant que d'une seule famille.
- Les remariages se font avec plusieurs familles partageant un partenaire (voir `f05` / `f06`).
- Les frères, sœurs et demi-frères/sœurs sont déduits automatiquement.
