const mongoose = require("mongoose");

// Décrit les champs et les règles de validation d'un utilisateur.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Le nom est obligatoire."],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "L'adresse e-mail est obligatoire."],
      unique: true,
      lowercase: true,
      trim: true,
    },
    age: {
      type: Number,
      min: [0, "L'âge ne peut pas être négatif."],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
