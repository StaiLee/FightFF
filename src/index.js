const express = require('express');
const { createServer } = require("http");
const { Server } = require("socket.io");

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.use(express.static("assets"))
io.on("connect", (socket) => {
    console.log("socket", socket.id);
});



app.use(express.static("public"));

httpServer.listen(1706);