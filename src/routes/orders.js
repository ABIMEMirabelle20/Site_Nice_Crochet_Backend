import { Router } from 'express';
import Order from '../models/Order.js';
import { kkiapayClient } from '../services/kkiapay.js';

const router = Router();

// Crée une commande "en attente" avant l'ouverture du widget Kkiapay.
// Le front récupère orderId et le transmet en "data" au widget, puis
// nous le renvoie au moment de la vérification.
router.post('/', async (req, res) => {
  try {
    const { client, items, total, acompte } = req.body;

    if (!client?.nom || !client?.tel || !Array.isArray(items) || !acompte) {
      return res.status(400).json({ error: 'Champs requis manquants' });
    }

    const order = await Order.create({
      client,
      items,
      total,
      acompte,
      statutPaiement: 'en_attente',
    });

    res.status(201).json({ orderId: order._id });
  } catch (err) {
    console.error('Erreur création commande :', err);
    res.status(500).json({ error: 'Impossible de créer la commande' });
  }
});

// Appelé par le front dès que le widget Kkiapay signale un succès côté client.
// C'est ICI que la vérification réelle a lieu : on interroge directement
// l'API Kkiapay avec la clé secrète pour confirmer le statut et le montant.
// On ne fait jamais confiance à la seule réponse du widget.
router.post('/:id/verify-kkiapay', async (req, res) => {
  try {
    const { transactionId } = req.body;
    if (!transactionId) return res.status(400).json({ error: 'transactionId manquant' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Commande introuvable' });

    const transaction = await kkiapayClient.verify(transactionId);

    if (transaction.status === 'SUCCESS' && Number(transaction.amount) >= order.acompte) {
      order.statutPaiement = 'approuve';
      order.kkiapayTransactionId = transactionId;
      order.montantPaye = transaction.amount;
      order.modePaiement = transaction.method || 'Mobile Money';
      order.referencePaiement = transactionId;
      order.confirmedAt = new Date();
      await order.save();
    } else if (transaction.status && transaction.status !== 'SUCCESS') {
      order.statutPaiement = 'refuse';
      await order.save();
    }
    // si le statut Kkiapay est encore intermédiaire (ex: PENDING), on ne
    // touche pas à la commande : le front reste sur "checking" et relance
    // /status en polling jusqu'à confirmation.

    res.json({ statutPaiement: order.statutPaiement });
  } catch (err) {
    console.error('Erreur vérification Kkiapay :', err);
    res.status(500).json({ error: 'Vérification impossible' });
  }
});

// Consulté par le front (en polling) après l'appel à verify-kkiapay.
router.get('/:id/status', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Commande introuvable' });

    res.json({
      statutPaiement: order.statutPaiement,
      montant: order.montantPaye,
      mode: order.modePaiement,
      reference: order.referencePaiement,
      confirmedAt: order.confirmedAt,
    });
  } catch (err) {
    res.status(400).json({ error: 'Identifiant de commande invalide' });
  }
});

export default router;
