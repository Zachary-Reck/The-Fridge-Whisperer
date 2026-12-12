const express = require("express");
const router = express.Router();
const Recipe = require("../models/Recipe");
const {extractRecipe} = require("../helpers/spoonacular");
const {parseIngredients, ingredientsToText} = require("../helpers/text");

function isWebUrl(text) {
    try {
        const url = new URL(text);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}

function renderReview(res, recipe, ingredientsText, error = null){
    res.render("recipeForm", {
        heading: "Review your import",
        action: "/import/save",
        cancelUrl: "/import",
        recipe,
        ingredientsText,
        error
    });
}


router.get("/", (req, res) => {
    res.render("import", {url: "", error: null});

});

router.post("/", async (req, res) => {

    const url = (req.body.url || "").trim();

    if (!isWebUrl(url)){
        return res.status(400).render("import", { url, error: "Error with web address." });
    }

    let recipe;

    try{
        recipe = await extractRecipe(url);
    }catch (err){
        return res.status(502).render("import", { url, error: err.message });
    }

    if(!recipe.title || recipe.ingredients.length === 0){
        return res.render("import", { url, error: "Couldn't find recipe." });
    }
    renderReview(res, recipe, ingredientsToText(recipe.ingredients));

});




router.post("/save", async (req, res) => {
    const sourceUrl = isWebUrl(req.body.sourceUrl) ? req.body.sourceUrl : "";

    if(sourceUrl){
        const existing = await Recipe.findOne({owner: req.fridgeId, source: "imported", sourceUrl});
        if(existing){
            return res.redirect(`/recipes/${existing._id}`);
        }
    }

    const data = {
        owner:        req.fridgeId,
        title:        req.body.title,
        imageUrl:     req.body.imageUrl,
        instructions: req.body.instructions,
        notes:        req.body.notes,
        ingredients:  parseIngredients(req.body.ingredients),
        source:       "imported",
        sourceUrl
    };

    try {
        const recipe = await Recipe.create(data);
        res.redirect(`/recipes/${recipe._id}`);
    } catch (err) {
        if (err.name !== "ValidationError"){
            throw err;
        }
        res.status(400);
        renderReview(res, data, req.body.ingredients, "Every recipe needs a title.");
    }
});

module.exports = router;