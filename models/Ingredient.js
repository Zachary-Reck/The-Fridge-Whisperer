const mongoose = require("mongoose");

const ingredientSchema = new mongoose.Schema({
    mealDbId: String,
    name: {type: String, required: true, unique: true},
    imageUrl: String,
    cachedAt: {type: Date, default: Date.now}

});

module.exports = mongoose.model("Ingredient", ingredientSchema);