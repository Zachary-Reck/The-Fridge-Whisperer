const BASE = "https://api.spoonacular.com";


function formatAmount(amount){
    return amount ? String(Number(amount.toFixed(2))) : "";
}

function capitalize(text){
    return text ? text[0].toUpperCase() + text.slice(1) : "";

}
    
function stripHtml(html) {
    return (html || "").replace(/<\/(li|p)>/gi, "\n").replace(/<[^>]+>/g, "").trim();
}



async function extractRecipe(url){
    const params = new URLSearchParams({url, forceExtraction: "true"});

    const response = await fetch(`${BASE}/recipes/extract?${params}`, {
        headers: {"x-api-key": process.env.SPOONACULAR_API_KEY}
    });

    if(response.status === 402){
        throw new Error("Daily import limit reached. Try again tomorrow.");
    }
    console.log("Spoonacular status:", response.status);
    if(!response.ok){
        throw new Error("Couldn't read a recipe from that page.");
    }

    const data = await response.json();

    const ingredients = (data.extendedIngredients || []).map(ing => ({
            measure: [formatAmount(ing.amount), ing.unit].filter(Boolean).join(" "),
            name: capitalize(ing.nameClean || ing.name || "")
        })).filter(ing => ing.name);
    
    const steps = (data.analyzedInstructions?.[0]?.steps || []).map(s => s.step);
    const instructions = steps.length > 0 ? steps.join("\n") : stripHtml(data.instructions);
    
    return {
        title: data.title || "",
        imageUrl: data.image || "",
        ingredients,
        instructions,
        sourceUrl: url
    };
    
}


module.exports = {extractRecipe};