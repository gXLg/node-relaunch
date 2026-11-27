function readLine(socket) {
  return new Promise((resolve, reject) => {
    let buffer = "";

    function onData(data) {
      socket.pause();
      buffer += data.toString();

      const index = buffer.indexOf("\n");

      if (index === -1) {
        socket.resume();
        return;
      }

      socket.removeListener("data", onData);

      const line = buffer.slice(0, index);
      const remainder = buffer.slice(index + 1);

      if (remainder.length) {
        socket.unshift(Buffer.from(remainder));
      }

      socket.resume();
      resolve(line);
    }

    socket.on("data", onData);
    socket.once("error", reject);
    socket.once("close", () => reject(new Error("Socket closed")));
  });
}

module.exports = { readLine };
