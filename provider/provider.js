const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const server = express();

server.use(cors());
server.use(bodyParser.json());
server.use(bodyParser.urlencoded({ extended: true }));
server.use((_, res, next) => {
  res.header("Content-Type", "application/json; charset=utf-8");
  next();
});

// "In memory" data store
let dataStore = require("./data/orders.js");
let unauthenticated = false;
let forbidden = false;

server.get("/orders", (_, res) => {
  if (unauthenticated) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (forbidden) {
    return res.status(403).json({ error: "Forbidden" });
  }
  res.json(dataStore);
});

module.exports = {
  server,
  dataStore,
  setUnauthenticated: (value) => {
    unauthenticated = value;
  },
  setForbidden: (value) => {
    forbidden = value;
  },
};
