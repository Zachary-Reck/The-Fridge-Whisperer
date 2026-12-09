const express = require("express");
const router = express.Router();
const Recipe = require("../models/Recipe");
const mongoose = require("mongoose");
const PantryItem = require("../models/PantryItem");

function parseIngredients(text){
    return (text || "").split("\n").map(line => line.trim()).filter(line => line !== "")
        .map(line => {
            if(line.includes("|")){
                const [measure, name] = line.split("|").map(part => part.trim());
                return {measure, name};
            }
            return {measure: "", name: line};
        }).filter(ing => ing.name);
}

function ingredientsToText(ingredients){
    return ingredients.map(ing => ing.measure ? `${ing.measure} | ${ing.name}` : ing.name).join("\n");
}

router.get("/", async (req, res) => {
    const recipes = await Recipe.find({owner: req.fridgeId}).sort({createdAt: -1});
    res.render("recipes", {recipes});
});


router.get("/new", (req, res) => {
    res.render("recipeForm", {
        cancelUrl: "/recipes",
        heading: "Add a recipe",
        action: "/recipes",
        recipe: {},
        ingredientsText: "",
        error: null
    });

});


router.post("/", async (req, res) => {
    const data = {
        owner: req.fridgeId,
        title: req.body.title,
        imageUrl: req.body.imageUrl,
        instructions: req.body.instructions,
        notes: req.body.notes,
        ingredients: parseIngredients(req.body.ingredients),
        source: "manual"

    };

    try{
        const recipe = await Recipe.create(data);
        res.redirect(`/recipes/${recipe._id}`);
    }catch(err){
        if(err.name !== "ValidationError") throw err; 
        res.status(400).render("recipeForm", {
            cancelUrl: "/recipes",
            heading: "Add a recipe",
            action: "/recipes",
            recipe: data, 
            ingredientsText: req.body.ingredients,
            error: "Every recipe needs a title."

        });
    }

});



router.get("/:id", async (req, res) => {

    if(!mongoose.isValidObjectId(req.params.id)){
        return res.status(404).send("Recipe not found");
    }

    const recipe = await Recipe.findOne({_id: req.params.id, owner: req.fridgeId });
    if(!recipe){
        return res.status(404).send("Recipe not found");
    }

    const pantryItems = await PantryItem.find({owner: req.fridgeId});
    const pantryNames = new Set(pantryItems.map(item => item.name.toLowerCase()));
    const ingredients = recipe.ingredients.map(ing => ({
        checked: ing.checked,
        measure: ing.measure,
        name: ing.name,
        inPantry: pantryNames.has(ing.name.toLowerCase())
    }));

    const haveCount = ingredients.filter(ing => ing.inPantry).length;
    res.render("recipeDetail", {recipe, ingredients, haveCount});

});


router.post("/:id/delete", async (req, res) => {
    if (mongoose.isValidObjectId(req.params.id)) {
        await Recipe.findOneAndDelete({ _id: req.params.id, owner: req.fridgeId });
    }
    res.redirect("/recipes");

});


router.get("/:id/edit", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).send("Recipe not found");
    }

    const recipe = await Recipe.findOne({ _id: req.params.id, owner: req.fridgeId });
    if (!recipe) {
        return res.status(404).send("Recipe not found");
    }

    res.render("recipeForm", {
        heading: "Edit recipe",
        action: `/recipes/${recipe._id}`,
        cancelUrl: `/recipes/${recipe._id}`,
        recipe,
        ingredientsText: ingredientsToText(recipe.ingredients),
        error: null
    });


});


router.post("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).send("Recipe not found");
    }

    const updates = {
        title:        req.body.title,
        imageUrl:     req.body.imageUrl,
        instructions: req.body.instructions,
        notes:        req.body.notes,
        ingredients:  parseIngredients(req.body.ingredients)
    };

    try {
        const recipe = await Recipe.findOneAndUpdate(
            { _id: req.params.id, owner: req.fridgeId }, updates, { runValidators: true }
        );
        if (!recipe) {
            return res.status(404).send("Recipe not found");
        }
        res.redirect(`/recipes/${req.params.id}`);
    } catch (err) {
        if (err.name !== "ValidationError") throw err;

        res.status(400).render("recipeForm", {
            heading: "Edit recipe",
            action: `/recipes/${req.params.id}`,
            cancelUrl: `/recipes/${req.params.id}`,
            recipe: updates,
            ingredientsText: req.body.ingredients,
            error: "Every recipe needs a title."
        });
    }
});

router.post("/:id/ingredients/:index", async (req, res) => {

    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).send("Recipe not found");
    }

    const recipe = await Recipe.findOne({ _id: req.params.id, owner: req.fridgeId });
    const index = Number(req.params.index);
    if (!recipe || !Number.isInteger(index) || !recipe.ingredients[index]) {
        return res.status(404).send("Ingredient not found");
    }

    recipe.ingredients[index].checked = req.body?.checked === "on";
    await recipe.save();
    res.redirect(`/recipes/${recipe._id}#ing-${index}`);
});




module.exports = router;