const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let waitingUser = null;

io.on("connection", (socket) => {

    function findPartner() {
        if (waitingUser && waitingUser !== socket) {
            let partner = waitingUser;

            socket.partner = partner.id;
            partner.partner = socket.id;

            socket.emit("matched");
            partner.emit("matched");

            waitingUser = null;
        } else {
            waitingUser = socket;
        }
    }

    findPartner();

    socket.on("next", () => {
        if (socket.partner) {
            io.to(socket.partner).emit("partner-disconnected");

            let partnerSocket = io.sockets.sockets.get(socket.partner);
            if (partnerSocket) {
                partnerSocket.partner = null;
                findPartner.call(partnerSocket);
            }
        }

        socket.partner = null;
        findPartner();
    });

    socket.on("signal", (data) => {
        if (socket.partner) {
            io.to(socket.partner).emit("signal", data);
        }
    });

    socket.on("chat-message", (msg) => {
        if (socket.partner) {
            io.to(socket.partner).emit("chat-message", msg);
        }
    });

    socket.on("disconnect", () => {
        if (socket.partner) {
            io.to(socket.partner).emit("partner-disconnected");
        }

        if (waitingUser === socket) {
            waitingUser = null;
        }
    });
});

server.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});