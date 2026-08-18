import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    name: String,
    taille: String,
    couleur: String,
    notes: String,
    prix: Number,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    client: {
      nom: { type: String, required: true },
      tel: { type: String, required: true },
      ville: String,
      livraison: String,
      adresseLivraison: String,
      contactFin: String,
    },
    items: [itemSchema],
    total: { type: Number, required: true },
    acompte: { type: Number, required: true },

    // Suivi du paiement FedaPay
    statutPaiement: {
      type: String,
      enum: ['en_attente', 'approuve', 'refuse', 'annule'],
      default: 'en_attente',
    },
    kkiapayTransactionId: String,
    montantPaye: Number,
    modePaiement: String, // mtn_open, moov, carte, etc.
    referencePaiement: String,
    confirmedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
