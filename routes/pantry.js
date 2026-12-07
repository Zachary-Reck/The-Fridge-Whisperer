const express = require("express");
const router = express.Router();
const Ingredient = require("../models/Ingredient");
const PantryItem = require("../models/PantryItem");
const mongoose = require("mongoose");

const SEVEN_DAYS = 1000 * 60 * 60 * 24 * 7;

async function ensureIngredientCache(){
    const newest = await Ingredient.findOne().sort({cachedAt: -1});
     if (newest && Date.now() - newest.cachedAt < SEVEN_DAYS){
        return;
    }

    const response = await fetch("https://www.themealdb.com/api/json/v1/1/list.php?i=list");
    const data = await response.json();
    const docs = data.meals.map(m => ({
        mealDbId: m.idIngredient,
        name: m.strIngredient,
        imageUrl: m.strThumb ? m.strThumb.replace(".png", "-small.png") : null,
        cachedAt: new Date()
    }));
    await Ingredient.deleteMany({});
    await Ingredient.insertMany(docs);
    console.log(`Cached ${docs.length} ingredients from TheMealDB`);
}

function escapeRegex(text){
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

}

function pantryUrl(q, anchor = ""){
    return q ? `/pantry?q=${encodeURIComponent(q)}${anchor}` : `/pantry${anchor}`;
}


router.get("/", async (req, res) => {
    const q = (req.query.q || "").trim();

    const items = await PantryItem.find({owner: req.fridgeId}).sort({name:1});
    let results = [];

    if(q){
        await ensureIngredientCache();
        results = await Ingredient.find({name: {$regex: escapeRegex(q), $options: "i"}}).sort({name: 1}).limit(60);
    }

    const pantryNames = items.map(item => item.name);
    res.render("pantry", {items, results, q, pantryNames});

});

router.post("/", async (req, res) => {
    const ingredient = await Ingredient.findOne({name: req.body.name});
    if(ingredient){
        try{
            await PantryItem.create({
                owner: req.fridgeId,
                name: ingredient.name,
                imageUrl: ingredient.imageUrl
            });
        }catch(err){
            if(err.code !== 11000){
                throw err;
            }
        }
    }

    const q = req.body.q || "";
    const anchor = ingredient ? `#ing-${ingredient._id}` : "";
    res.redirect(pantryUrl(q, anchor));
});

router.post("/:id/delete", async (req, res) => {
    if(mongoose.isValidObjectId(req.params.id)){
        await PantryItem.findOneAndDelete({_id: req.params.id, owner: req.fridgeId});
    }

    const q = req.body.q || "";
    res.redirect(pantryUrl(q, "#pantry"));
});
module.exports = router;