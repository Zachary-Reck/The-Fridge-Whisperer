const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const ShoppingItem = require("../models/ShoppingItem");
const PantryItem = require("../models/PantryItem");
const Ingredient = require("../models/Ingredient");
const { ensureIngredientCache } = require("../helpers/mealdb");



router.post("/", async (req, res) => {
    const name = (req.body.name || "").trim();

    if(name){
        await ShoppingItem.updateOne(
            {owner: req.fridgeId, name},
            {$setOnInsert: {measure: req.body.measure, fromRecipe: req.body.recipeTitle || ""}},
            {upsert: true}
        );
    }

    if(mongoose.isValidObjectId(req.body.recipeId)){
        const anchor = /^ing-\d+$/.test(req.body.anchor) ? `#${req.body.anchor}` : "";
        return res.redirect(`/recipes/${req.body.recipeId}${anchor}`);
    }
    res.redirect("/shopping-list");


});


router.get("/", async (req, res) => {
    const items = await ShoppingItem.find({owner: req.fridgeId}).sort({createdAt:1});

    const groups = new Map();
    for(const item of items){
        const title = item.fromRecipe || "Other";
        if(!groups.has(title)){
            groups.set(title, []);
        } 
        groups.get(title).push(item);

    }

    const groupList = [...groups].map(([title, items]) => ({title, items})).sort((a, b) => (a.title === "Other") - (b.title === "Other"));

    const checkedCount = items.filter(item => item.checked).length;
    res.render("shoppingList", {groups: groupList, total: items.length, checkedCount});
});



router.post("/:id/check", async (req, res) => {
    if(mongoose.isValidObjectId(req.params.id)){
        await ShoppingItem.updateOne(
            {_id: req.params.id, owner: req.fridgeId},
            {checked: req.body?.checked === "on"}
        );
    }
    res.redirect(`/shopping-list#item-${req.params.id}`);
});


router.post("/:id/delete", async (req, res) => {

    if(mongoose.isValidObjectId(req.params.id)){
        await ShoppingItem.deleteOne({_id: req.params.id, owner: req.fridgeId});
    }
    res.redirect("/shopping-list");
});


router.post("/clear-checked", async (req, res) => {
    await ShoppingItem.deleteMany({owner: req.fridgeId, checked: true});
    res.redirect("/shopping-list");
});


router.post("/to-pantry", async (req, res) => {
    await ensureIngredientCache();

    const checkedItems = await ShoppingItem.find({owner: req.fridgeId, checked: true});
    const allIngredients = await Ingredient.find({}, "name imageUrl");
    const byName = new Map(allIngredients.map(ing => [ing.name.toLowerCase(), ing]));

    const movedIds = [];
    for(const item of checkedItems){
        const ingredient = byName.get(item.name.toLowerCase());
        if(!ingredient){
            console.log("Not a known ingredient, left on list:", item.name);
            continue;
        }

        await PantryItem.updateOne(
            {owner: req.fridgeId, name: ingredient.name},
            {$setOnInsert: {imageUrl: ingredient.imageUrl}},
            {upsert: true}


        );
        movedIds.push(item._id);
    }

    await ShoppingItem.deleteMany({_id: { $in: movedIds }, owner: req.fridgeId});
    res.redirect("/shopping-list");
});





















module.exports = router;