const mongoose = require("mongoose");

const ingredientSchema = new mongoose.Schema({
    name: {type: String, required: true, trim: true},
    measure: {type: String, trim: true, default: ""},
    checked: { type: Boolean, default: false }
}, {_id: false}
);

const recipeSchema = new mongoose.Schema({
    owner: {type: String, required: true, index: true},
    title: {type: String, required: true, trim: true},
    imageUrl: String, 
    instructions: {type: String, default: ""},
    ingredients:  [ingredientSchema],
    source: {type:String, enum: ["themealdb", "imported", "manual"], default: "manual"},
    sourceId: String,
    sourceUrl: String,
    youtubeUrl: String,
    category: String,
    area: String, 
    notes: {type: String, default: ""}
}, {timestamps: true});



module.exports = mongoose.model("Recipe", recipeSchema);