const fs = require("fs");
if (!fs.existsSync("server/.env")) { fs.copyFileSync("server/.env.example", "server/.env"); console.log("Created server/.env. Open it and set your MySQL password."); }
else console.log("server/.env already exists.");
