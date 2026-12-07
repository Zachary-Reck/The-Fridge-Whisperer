const mongoose = require("mongoose");

const pantryItemSchema = new mongoose.Schema({
    owner: {type: String, required: true, index: true},
    name: {type: String, required: true},
    imageUrl: String,
    addedAt: {type: Date, default: Date.now}
});

pantryItemSchema.index({owner: 1, name: 1}, {unique: true});

module.exports = mongoose.model("PantryItem", pantryItemSchema);