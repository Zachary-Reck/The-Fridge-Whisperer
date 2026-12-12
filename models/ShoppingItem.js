const mongoose = require("mongoose");

const shoppingItemSchema = new mongoose.Schema({
    owner: { type: String, required: true, index: true},
    name: { type: String, required: true, trim: true},
    measure: { type: String, trim: true, default: ""},
    fromRecipe: { type: String, default: ""},
    checked: { type: Boolean, default: false}
}, {timestamps: true});

shoppingItemSchema.index({owner: 1, name: 1}, {unique: true});

module.exports = mongoose.model("ShoppingItem", shoppingItemSchema);
