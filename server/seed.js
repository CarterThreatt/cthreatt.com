// Fills an empty database with the website's starting content (in starter-content.js):
// the portfolio, prices, services, process steps and questions.
// Run it one time with:  npm run seed
// It only fills a list that is empty, so running it again never replaces anything changed on the admin page.
// To start a list over, delete everything in it on the admin page first, then run this again.
require("dotenv").config();
const mongoose = require("mongoose");
const { projects, plans, services, steps, faqs } = require("./starter-content");

const run = async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("connected to mongodb");

    const db = mongoose.connection.db;
    const fill = async (name, items) => {
        const count = await db.collection(name).countDocuments();
        if (count > 0) {
            console.log(name + " already has " + count + ", left it alone");
            return;
        }
        await db.collection(name).insertMany(items);
        console.log("added " + items.length + " to " + name);
    };

    // these names match the collections mongoose makes for the models in index.js
    await fill("projects", projects);
    await fill("plans", plans);
    await fill("services", services);
    await fill("steps", steps);
    await fill("faqs", faqs);

    await mongoose.disconnect();
    console.log("done");
};

run();
