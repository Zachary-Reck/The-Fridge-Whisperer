const Ingredient = require("../models/Ingredient");
const Meal = require("../models/Meal");
const BASE = "https://www.themealdb.com/api/json/v1/1";
const THIRTY_DAYS = 1000 * 60 * 60 * 24 * 30;
const SEVEN_DAYS = 1000 * 60 * 60 * 24 * 7;
// Common ingredients people might forget to add or shouldnt cause meals to be excluded
const STAPLES = new Set(["salt", "pepper", "black pepper", "water", "olive oil", "vegetable oil", "sugar"]);

async function ensureIngredientCache(){
    const newest = await Ingredient.findOne().sort({cachedAt: -1});
     if (newest && Date.now() - newest.cachedAt < SEVEN_DAYS){
        return;
    }

    const response = await fetch(`${BASE}/list.php?i=list`);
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


async function getJson(url){
    const response = await fetch(url);
    if(!response.ok){
        throw new Error(`TheMealDB request failed: ${response.status}`);
    }
    return response.json();
}


async function mealsWithIngredient(name){
    const data = await getJson(`${BASE}/filter.php?i=${encodeURIComponent(name.replace(/ /g, "_"))}`);
    return data.meals || [];
}


function parseMeal(m){
    const ingredients = [];
    for(let i=1; i<=20; i++){
        const name = (m[`strIngredient${i}`] || "").trim();
        const measure = clearMeasure(m[`strMeasure${i}`]);
        
        if(name){
            ingredients.push({name, measure});
        }
    }
    return {
        mealId:       m.idMeal,
        title:        m.strMeal,
        imageUrl:     m.strMealThumb,
        category:     m.strCategory,
        area:         m.strArea,
        instructions: m.strInstructions,
        youtubeUrl:   m.strYoutube,
        sourceUrl:    m.strSource,
        ingredients
    };


}


async function getMeal(mealId){
    const cached = await Meal.findOne({mealId});
    if(cached && Date.now() - cached.cachedAt < THIRTY_DAYS){
        return cached;
    }


    const data = await getJson(`${BASE}/lookup.php?i=${encodeURIComponent(mealId)}`);
    if (!data.meals){
        return null
    };

    return Meal.findOneAndUpdate(
        {mealId},
        {...parseMeal(data.meals[0]), cachedAt: new Date()},
        {upsert: true, returnDocument: "after"}
    );
}

//Used for removing vauge language from ingredents list + shopping list
const VAGUE_MEASURES = new Set(["as required", "as needed", "to taste", "to serve", "to garnish", "for garnish", "garnish", "optional"]);


function clearMeasure(measure){
    const m = (measure || "").trim();
    return VAGUE_MEASURES.has(m.toLowerCase()) ? "" : m;
}



module.exports = {ensureIngredientCache, mealsWithIngredient, getMeal, STAPLES};







