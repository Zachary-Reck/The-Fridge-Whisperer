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

module.exports = {parseIngredients, ingredientsToText};