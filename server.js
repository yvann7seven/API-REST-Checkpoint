const path = require("node:path");
const dotenv = require("dotenv");
const express = require("express");
const mongoose = require("mongoose");
const User = require("./models/User");

// Charge les paramètres locaux depuis le dossier config.
dotenv.config({ path: path.join(__dirname, "config", ".env") });

const app = express();
const editableFields = ["name", "email", "age"];

app.use(express.json({ strict: false }));

// GET /api/users : renvoie tous les utilisateurs.
app.get("/api/users", async (req, res) => {
  const users = await User.find();
  res.status(200).json(users);
});

// POST /api/users : valide et enregistre un nouvel utilisateur.
app.post("/api/users", async (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Le corps doit être un objet utilisateur." });
  }

  const user = await User.create(req.body);
  res.status(201).json(user);
});

// PUT /api/users/:id : modifie les champs autorisés d'un utilisateur.
app.put("/api/users/:id", async (req, res) => {
  const updates = Object.fromEntries(
    editableFields
      .filter((field) => Object.hasOwn(req.body ?? {}, field))
      .map((field) => [field, req.body[field]]),
  );

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "Aucun champ utilisateur à modifier." });
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    return res.status(404).json({ error: "Utilisateur introuvable." });
  }

  res.status(200).json(user);
});

// DELETE /api/users/:id : supprime l'utilisateur et renvoie le document supprimé.
app.delete("/api/users/:id", async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);

  if (!user) {
    return res.status(404).json({ error: "Utilisateur introuvable." });
  }

  res.status(200).json(user);
});

// Transforme les erreurs de validation et de base de données en réponses JSON.
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ error: error.message });
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Le corps JSON est invalide." });
  }

  if (error.code === 11000) {
    return res.status(409).json({ error: "Cette adresse e-mail existe déjà." });
  }

  console.error(error);
  res.status(error.status ?? 500).json({
    error: error.status ? error.message : "Une erreur interne est survenue.",
  });
});

// Démarre le serveur uniquement après la connexion à MongoDB.
async function startServer() {
  const { MONGODB_URI, PORT = 3000 } = process.env;

  if (!MONGODB_URI) {
    throw new Error("La variable MONGODB_URI doit être définie dans config/.env.");
  }

  await mongoose.connect(MONGODB_URI);
  app.listen(PORT, () => {
    console.log(`API disponible sur http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Impossible de démarrer l'API :", error);
    process.exitCode = 1;
  });
}

module.exports = app;
