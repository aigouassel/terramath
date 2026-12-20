# @terramath/claude

Tout ce qui parle à Claude. C'est le **seul** package qui importe le SDK Anthropic : ni `apps/api` ni
`@terramath/domain` ne le font.

Le package exporte une seule classe, `ClaudeModule`, qui implémente les ports « IA » définis par le domaine
(`QuestionWriter`, `Tutor`). Sa structure, module par module, et les deux inversions de dépendance sont
décrites dans [Architecture](../../docs/architecture.md#terramathclaude--un-module-par-besoin-métier). Ce que
l'utilisateur en voit est dans [Quiz](../../docs/quiz.md).

```
src/claude-module.ts     la façade : une méthode par besoin métier
src/question-writing/    rédiger une question, la vérifier, lui trouver des références
src/tutoring/            répondre à un étudiant qui travaille un exercice
src/anthropic/           la passerelle sur le SDK, la vérification d'une clé, les erreurs, les prix
test/                    de quoi simuler les réponses d'Anthropic
```

## Générer une question

Le domaine décide de la politique (`packages/domain/src/quiz/` : quels domaines, combien d'essais) ; ce package
fait les appels. Pour une question à générer :

1. **Domaine et niveau choisis par le code**, pas par Claude : le plan du quiz les donne (`planQuiz`, dans
   le domaine).
2. **Rédaction** par Claude Opus 5.5 (effort `high`, sortie structurée), en évitant les énoncés que la banque
   contient déjà pour ce domaine et ce niveau.
3. **Vérification à l'aveugle** : dans une conversation neuve, Claude résout l'énoncé *sans voir* la solution,
   puis compare. En cas de désaccord, la question est régénérée (3 essais au plus, sinon échec `unverified`).
4. **Références** via `web_search` et `web_fetch` : seules les URL renvoyées par les serveurs d'Anthropic sont
   gardées. Une question sans référence reste publiée.

Pour un [exercice tiré sur une notion](../../docs/exercises.md#ce-que-fait-un-tirage), le `Slot` porte aussi le
titre de la notion (`notion`) : les trois étapes le nomment, et le rédacteur reçoit en plus la consigne que
l'exercice la travaille vraiment (la règle est dans [Exercices](../../docs/exercises.md#ce-que-fait-un-tirage)). Le domaine et le niveau sont alors ceux de la notion.

## Le tuteur

`ClaudeTutor` (Opus 5.5, effort `high`, sortie structurée `{ off_topic, reply }`) reçoit l'exercice avec sa
solution vérifiée et la séance jusqu'au dernier message de l'étudiant, et renvoie la réplique suivante. Ce
qu'il doit faire, et ne pas faire, est décrit dans [Tuteur conversationnel](../../docs/tutoring.md#ce-que-fait-le-tuteur).

- **La séance telle que Claude la lit** (`conversation`) : l'exercice ouvre le premier message, puis les tours
  alternent. Chaque message de l'étudiant est entre balises `<message>`. Une réplique passée est renvoyée sous
  la forme que Claude lui a donnée (la sortie structurée), en texte seul : la réflexion des tours précédents
  n'est jamais renvoyée, de la même façon à chaque tour.
- **Hors sujet** : `off_topic` à vrai, et le texte du modèle est ignoré ; la réplique est rendue sans texte,
  et c'est le web qui affiche le refus de l'app.
- **Aucune limite pour l'instant** : ni cache, ni plafond propre ([#96](https://github.com/aigouassel/terramath/issues/96)).

## Prix et consommation

Chaque réponse de Claude passe par la passerelle (`anthropic/gateway.ts`), qui la chiffre : tokens, recherches
web, coût en micro-dollars. Les prix par modèle sont dans `src/anthropic/pricing.ts`, **à mettre à jour si
Anthropic change ses prix** ; un coût déjà enregistré reste figé au prix du jour de l'appel.

## Clé de l'utilisateur

`ClaudeModule.verifyKey` dit si une clé est valide, refusée ou invérifiable, par `GET /v1/models`, sans
consommer de token. Le chiffrement et le stockage de la clé sont dans l'API
([Comptes](../../docs/accounts.md#clé-api-anthropic-byok)).

## Tests

```zsh
pnpm test --project claude
```

Rédaction, vérification à l'aveugle, références, correction, tuteur, vérification des clés, tarification. **Aucun test
n'appelle Anthropic** : les classes métier reçoivent une fausse passerelle, ou la vraie sur un `fetch` simulé
(`test/anthropic.ts`).
