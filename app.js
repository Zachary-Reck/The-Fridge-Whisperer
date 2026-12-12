require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const cookieParser = require("cookie-parser");
const crypto = require("crypto");
const cookRouter = require("./routes/cook");
const pantryRouter = require("./routes/pantry");
const recipesRouter = require("./routes/recipes");
const shoppingRouter = require("./routes/shopping");
const importRouter = require("./routes/import");

const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "templates"));
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

app.use(express.urlencoded({extended: true}));


app.use(cookieParser());

app.use((req, res, next) => {
    let fridgeId = req.cookies.fridgeId;
    if(!fridgeId){
        fridgeId = crypto.randomUUID();
        res.cookie("fridgeId", fridgeId, {
            maxAge: 1000*60*60*24*365,
            httpOnly: true,
            sameSite: "lax"
        });
    }
    req.fridgeId = fridgeId;
    next();
});









mongoose
    .connect(process.env.MONGO_CONNECTION_STRING)
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.error("MongoDB connection error:", err.message));

app.get("/", (req, res)=>{
    res.render("index.ejs");
});



app.use("/pantry", pantryRouter);
app.use("/recipes", recipesRouter);
app.use("/shopping-list", shoppingRouter);
app.use("/cook", cookRouter);
app.use("/import", importRouter);





















app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});


