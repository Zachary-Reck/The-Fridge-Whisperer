const express = require("express");
const router = express.Router();
const PantryItem = require("../models/PantryItem");
const Recipe = require("../models/Recipe");
const ShoppingItem = require("../models/ShoppingItem");
const { mealsWithIngredient, getMeal, STAPLES} = require("../helpers/mealdb");
const Meal = require("../models/Meal");


const MAX_NEW_LOOKUPS  = 40;


router.get("/", async (req, res) => {
    const pantryNames = await getPantryNames(req.fridgeId);
    if(pantryNames.size === 0){
        return res.render("cook", {pantryEmpty: true, ready: [], almost: [], remaining: 0, batchSize: MAX_NEW_LOOKUPS});
    }


     const mealLists = await Promise.all([...pantryNames].map(name => mealsWithIngredient(name)));

    const hits = new Map();
    for(const list of mealLists){
        for (const meal of list) {
            hits.set(meal.idMeal, (hits.get(meal.idMeal) || 0) + 1);
        }
    }

    const allIds = [...hits].sort((a, b) => b[1] - a[1]).map(([id]) => id);
    const cached = await Meal.find({mealId: {$in: allIds}});
    const cachedIds = new Set(cached.map(meal => meal.mealId));

    const toFetch = allIds.filter(id => !cachedIds.has(id)).slice(0, MAX_NEW_LOOKUPS);
    const fetched = (await Promise.all(toFetch.map(id => getMeal(id)))).filter(Boolean);

    const meals = [...cached, ...fetched];

    const remaining = allIds.length - cached.length - toFetch.length;

    const scored = meals.map(meal => ({
        meal,
        missing: findMissing(meal.ingredients, pantryNames),
        total: meal.ingredients.length
    }));

    scored.sort((a,b) => a.missing.length - b.missing.length || b.total - a.total);

    const ready = scored.filter(s => s.missing.length === 0);
    const almost = scored.filter(s => s.missing.length >= 1 && s.missing.length <= 3);

    
    res.render("cook", {pantryEmpty: false, ready, almost, remaining, batchSize: MAX_NEW_LOOKUPS});
});




async function getPantryNames(owner) {
    const pantry = await PantryItem.find({owner});
    return new Set(pantry.map(item => item.name.toLowerCase()));
}

function findMissing(ingredients, pantryNames) {
    return ingredients.filter(ing => {
        const name = ing.name.toLowerCase();
        return !pantryNames.has(name) && !STAPLES.has(name);
    });
}


function isMealId(id) {
    return /^\d+$/.test(id);
}

async function loadMeal(req, res, next) {
    const meal = isMealId(req.params.mealId) ? await getMeal(req.params.mealId) : null;
    if (!meal) {
        return res.status(404).send("Meal not found");
    }
    req.meal = meal;
    next();
}


router.get("/meal/:mealId", loadMeal, async (req, res) =>{
    const meal = req.meal;

    const pantryNames = await getPantryNames(req.fridgeId);
    const listItems = await ShoppingItem.find({owner: req.fridgeId});
    const listNames = new Set(listItems.map(item => item.name.toLowerCase()));
    const ingredients = meal.ingredients.map(ing => {
        const name = ing.name.toLowerCase();
        let status = "need";
        if(pantryNames.has(name)){
            status = "have";
        }else if(STAPLES.has(name)){
            status = "staple";
        }
        return {name: ing.name, measure: ing.measure, status, onList: listNames.has(name)};
    });

    const missing = ingredients.filter(ing => ing.status === "need");
    const notOnList = missing.filter(ing => !ing.onList).length;

    const saved = await Recipe.findOne({
        owner: req.fridgeId, 
        source: "themealdb",
        sourceId: meal.mealId

    });


    res.render("mealDetail", {
        meal,
        ingredients,
        missingCount: missing.length,
        notOnList,
        saved,
        added: req.query.added


    });


});


router.post("/meal/:mealId/save", loadMeal, async (req, res) => {
    const meal = req.meal;

    const existing = await Recipe.findOne({
        owner: req.fridgeId,
        source: "themealdb",
        sourceId: meal.mealId
    });

    if (existing) {
        return res.redirect(`/recipes/${existing._id}`);
    }

    const recipe = await Recipe.create({
        owner: req.fridgeId,
        title: meal.title,
        imageUrl: meal.imageUrl,
        instructions: meal.instructions,
        ingredients: meal.ingredients.map(ing => ({name: ing.name, measure: ing.measure})),
        source: "themealdb",
        sourceId: meal.mealId,
        sourceUrl: meal.sourceUrl,
        youtubeUrl: meal.youtubeUrl,
        category: meal.category,
        area: meal.area
    });

    res.redirect(`/recipes/${recipe._id}`);
});



router.post("/meal/:mealId/fetch-missing", loadMeal, async (req, res) => {
    const meal = req.meal;


    const pantryNames = await getPantryNames(req.fridgeId);
    const missing = findMissing(meal.ingredients, pantryNames);

    await Promise.all(missing.map(ing =>
        ShoppingItem.updateOne(
            {owner: req.fridgeId, name: ing.name},
            {$setOnInsert: {measure: ing.measure, fromRecipe: meal.title}},
            {upsert: true}
        )
    ));

    res.redirect(`/cook/meal/${meal.mealId}?added=${missing.length}`);
});







module.exports = router;