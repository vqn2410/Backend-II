import app from './app.js';
import config from './config/index.js';
import connectDB from './config/database.js';

const PORT = config.port;

const start = async () => {
  // Conectar a la base de datos antes de exponer la API
  await connectDB();

  app.listen(PORT, () => {
    console.log(` Servidor activo en http://localhost:${PORT}`);
  });
};

start();
