# Nice Crochet — Backend paiement (Kkiapay)

Mini-backend qui gère l'acompte de 50% via Kkiapay et vérifie réellement
le paiement (SDK serveur), sans dépendre d'une capture d'écran.

## Démarrage local

```
npm install
cp .env.example .env   # puis remplir les clés Kkiapay + MongoDB
npm run dev
```

## Déploiement

1. Créez une base MongoDB (MongoDB Atlas, gratuit) → collez l'URI dans `MONGODB_URI`.
2. Créez un compte marchand sur kkiapay.me → Dashboard > Développeurs > Clés API,
   récupérez `KKIAPAY_PUBLIC_KEY`, `KKIAPAY_PRIVATE_KEY`, `KKIAPAY_SECRET_KEY`.
   Restez en `KKIAPAY_SANDBOX=true` pour tester sans vrai argent.
3. Déployez ce dossier sur Render, Railway ou un VPS (process Node persistant).
4. Dans le frontend (Vercel), ajoutez les variables d'environnement :
   - `VITE_API_URL` = l'URL de ce backend
   - `VITE_KKIAPAY_PUBLIC_KEY` = votre clé publique Kkiapay
   - `VITE_KKIAPAY_SANDBOX` = `true` tant que vous testez

## Comment la vérification fonctionne

1. Le front crée une commande "en attente" (`POST /api/orders`) et ouvre le
   widget Kkiapay avec ce montant.
2. Le client paie via Mobile Money ou carte dans le widget.
3. Le widget déclenche `addSuccessListener` côté client avec un `transactionId`.
4. Le front envoie ce `transactionId` à `POST /api/orders/:id/verify-kkiapay`.
5. Le backend appelle `k.verify(transactionId)` avec la clé secrète Kkiapay —
   c'est cette réponse serveur, jamais le widget seul, qui fait foi.
6. Si le statut est `SUCCESS` et le montant suffisant, la commande passe à
   `approuve`. Le front lit ensuite `GET /api/orders/:id/status` pour confirmer.

## Endpoints

- `POST /api/orders` — crée une commande en attente, retourne `{ orderId }`
- `POST /api/orders/:id/verify-kkiapay` — vérifie une transaction via le SDK Kkiapay
- `GET /api/orders/:id/status` — consulté par le front pour savoir si le paiement est confirmé

## Aller plus loin (optionnel)

Kkiapay propose aussi un système de webhooks (en-tête de signature
`x-kkiapay-secret`) pour être notifié même si le client ferme la page avant
la fin de la vérification. Ce backend ne l'implémente pas encore — la
vérification actuelle (déclenchée par le widget) couvre déjà le cas normal.
Si vous voulez ce filet de sécurité supplémentaire, consultez la page
Webhook de votre dashboard Kkiapay pour récupérer le format exact des
événements avant de l'ajouter.
