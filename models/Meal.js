const mongoose = require("mongoose");

const mealSchema = new mongoose.Schema({
    mealId:       { type: String, required: true, unique: true },
    title:        String,
    imageUrl:     String,
    category:     String,
    area:         String,
    instructions: String,
    youtubeUrl:   String,
    sourceUrl:    String,
    ingredients:  [{_id: false, name: String, measure: String}],
    cachedAt:     {type: Date, default: Date.now}
});
module.exports = mongoose.model("Meal", mealSchema);