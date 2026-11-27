const net = require("node:net");

const { readLine } = require("./util.js");

async function runController() {
  const [port, token] = process.argv[3].split(":");
  const socket = net.createConnection({
    "host": "127.0.0.1",
    "port": Number(port),
    "allowHalfOpen": true
  });
  await new Promise((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("error", reject);
  });

  socket.write(`${token}\n`);
  const response = await readLine(socket);
  if (response !== "OK") {
    throw new Error("IPC authentication failed");
  }

  process.stdin.pipe(socket);
  socket.pipe(process.stdout);
  socket.once("end", () => process.stdin.destroy());

  await new Promise(resolve => {
    socket.once("close", resolve);
  });
}

module.exports = { runController };
