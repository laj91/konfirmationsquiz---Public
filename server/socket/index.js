const { registerHostHandlers } = require("./hostHandlers");
const { registerRemoteHandlers } = require("./remoteHandlers");
const { registerGuestHandlers } = require("./guestHandlers");

function setupSocketHandlers(io, deps) {
  io.on("connection", (socket) => {
    console.log("Forbundet:", socket.id);

    const isAuthorizedHost = () => socket.id === deps.gameState.hostSocketId || socket.rooms.has("remote");

    registerHostHandlers({
      socket,
      io,
      isAuthorizedHost,
      deps,
    });

    registerRemoteHandlers({
      socket,
      io,
      deps,
    });

    registerGuestHandlers({
      socket,
      io,
      deps,
    });
  });
}

module.exports = { setupSocketHandlers };
