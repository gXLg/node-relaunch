const net = require("node:net");
const crypto = require("node:crypto");
const { PassThrough } = require("node:stream");

const { readLine } = require("./util.js");

const CONNECTION_TIMEOUT = 30_000;

class IPCServer {
  constructor() {
    this.token = crypto.randomBytes(32).toString("hex");
    this.server = net.createServer({ allowHalfOpen: true });
  }

  async init() {
    const setup = new Promise((resolve, reject) => {
      this.server.once("listening", resolve);
      this.server.once("error", reject);
    });
    this.server.listen(0, "127.0.0.1");
    await setup;
    this.port = this.server.address().port;
  }

  async connectToTerminal(startTerminal) {
    const socketPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error("Terminal connection timed out"));
        this.server.close();
      }, CONNECTION_TIMEOUT);

      this.server.once("connection", async socket => {
        try {
          const receivedToken = await readLine(socket);
          if (receivedToken !== this.token) {
            socket.destroy();
            throw new Error("Invalid terminal authentication");
          }
          clearTimeout(timeout);
          socket.write("OK\n");
          resolve(socket);
        } catch (error) {
          clearTimeout(timeout);
          reject(error);
        }
      });
    });
    await startTerminal(this.port, this.token);
    this.socket = await socketPromise;
    this.socket.setNoDelay(true);
  }

  async connectToExecutor(startExecutor) {
    this.executor = await startExecutor();
    this.socket.pipe(this.executor.stdin);
    const output = new PassThrough();
    this.executor.stdout.pipe(output, { "end": false });
    this.executor.stderr.pipe(output, { "end": false });
    this.executor.once("close", () => output.end());
    output.pipe(this.socket, { "end": false });
    output.once("end", () => this.socket.end());
    this.socket.once("close", () => {
      if (this.executor.exitCode === null) {
        this.executor.kill("SIGTERM");
      }
    });
    this.executor.stdin.write("\n");
  }

  async join() {
    await new Promise((res, rej) => {
      this.executor.once("error", rej);
      this.executor.once("close", (code, signal) => res());
    });
    this.server.close();
  }
}

module.exports = { IPCServer };
