import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './src/config/db.js';
import ordersRouter from './src/routes/orders.js';

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());
app.use('/api/orders', ordersRouter);

app.get('/', (_req, res) => res.send('Nice Crochet API — OK'));

const PORT = process.env.PORT || 4000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Serveur démarré sur le port ${PORT}`)))
  .catch((err) => {
    console.error('Échec de connexion à MongoDB :', err);
    process.exit(1);
  });
