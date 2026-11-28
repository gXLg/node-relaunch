const { spawn } = require("child_process");

const readline = require("node:readline/promises");

const { IPCServer } = require("./lib/ipc.js");
const { runController } = require("./lib/controller.js");
const { escape, getTerminalSpawner } = require("./lib/terminal.js");

const SELF_ARGS = process.pkg ? [] : [process.argv[1]];

function launchTerminal(title, port, token) {
  const spawner = getTerminalSpawner(title);
  const [cmd, ...args] = spawner([process.execPath, ...SELF_ARGS, "--terminal", `${port}:${token}`]);
  console.log("$", escape([cmd, ...args]));
  //return;
  const terminal = spawn(
    cmd, args,
    {
      "detached": true, "stdio": "ignore",
      "env": { ...process.env, "PKG_EXECPATH": "" }
    }
  );
  terminal.unref();
  terminal.once("error", error => {
    console.error("Failed to launch terminal:", error);
  });
}

function launchExecutor() {
  const [cmd, ...args] = [process.execPath, ...SELF_ARGS, "--executor", ...process.argv.slice(2)];
  console.log("$", escape([cmd, ...args]));
  return spawn(cmd, args, {
    "stdio": ["pipe", "pipe", "pipe"],
    "env": { ...process.env, "PKG_EXECPATH": "" }
  });
}

async function executorWrapper(executor) {
  const input = readline.createInterface({
    "input": process.stdin,
    "output": process.stdout,
    "terminal": false
  });
  await input.question("");
  await executor(input, ...process.argv.slice(3));
  input.close();
}

async function relaunchInTerminal(terminalTitle, executor) {
  try {
    switch (process.argv[2]) {
      case "--executor":
        await executorWrapper(executor);
        break;

      case "--terminal":
        await runController();
        break;

      default:
        const server = new IPCServer();
        await server.init();
        console.log("## init");
        await server.connectToTerminal((p, t) => launchTerminal(terminalTitle, p, t));
        console.log("## terminal");
        await server.connectToExecutor(launchExecutor);
        console.log("## executor");
        await server.join();
        console.log("## finish");
        break;
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

module.exports = { relaunchInTerminal };
